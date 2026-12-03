# Semana 10 — Proyecto: Fine-Tuning de un Encoder con Training Loop Manual

**Fase 2: Deep Learning y el Ecosistema Hugging Face** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Cerrar la Fase 2 con un proyecto completo: fine-tuning de un encoder preentrenado para text classification, escribiendo el loop a mano (sin `Trainer`) y aplicando las técnicas que usa cualquier entrenamiento de Transformer: AdamW, warmup, mixed precision, gradient clipping, dynamic padding y evaluación con las métricas de la Semana 1.

## Por qué esto importa para un AI Architect

No todo problema pide un LLM generador. Intent classifiers, query routers, prompt injection detectors, PII detectors y rerankers son encoders ajustados: cuestan una fracción, responden en milisegundos y tienen un comportamiento predecible. Saber cuándo un encoder de 100M de parámetros resuelve el problema es una decisión de arquitectura que ahorra mucho dinero y latencia.

## Conceptos

### 1. Transfer learning

> **En palabras simples.** **Transfer learning** es aprovechar lo que un modelo ya aprendió en una tarea genérica para resolver una tarea específica. Un modelo que leyó miles de millones de frases ya sabe gramática y vocabulario; para enseñarle a clasificar tickets no hace falta empezar desde cero, basta un ajuste fino con pocos ejemplos (**fine-tuning**). Es la diferencia entre formar a un profesional desde la cuna y entrenar a alguien que ya tiene título.

El modelo preentrenado ya sabe representar el lenguaje. El fine-tuning agrega un **classification head** (una layer lineal, a veces con dropout, sobre el vector de la frase) y ajusta los pesos con una learning rate baja, durante pocas epochs. Con unos pocos miles de ejemplos ya se obtiene un buen resultado, porque solo hay que aprender la tarea, no la lengua.

El aviso `Some weights of ... were not initialized from the model checkpoint` al cargar `AutoModelForSequenceClassification` es esperable: es el head nuevo, que empieza aleatorio.

Tres regímenes:

- **Feature extraction:** el encoder queda frozen; se entrena solo el head. Rápido, menos preciso.
- **Full fine-tuning:** se actualizan todos los pesos. Es lo que hacemos aquí.
- **PEFT** (LoRA y similares): el encoder queda frozen y se entrenan adapters. Fase 4.

> **En el mundo real.** El paper **ULMFiT** ([Howard y Ruder, 2018](https://arxiv.org/abs/1801.06146)) midió la ganancia: en clasificación de textos, un modelo preentrenado y ajustado con solo **100 ejemplos etiquetados** igualó el desempeño de un modelo entrenado desde cero con cien veces más datos. Meses después, BERT consolidó la práctica. Desde entonces, entrenar un modelo de lenguaje desde cero para una tarea de negocio prácticamente dejó de tener sentido.

### 2. Hyperparameters típicos de fine-tuning

> **En palabras simples.** En el fine-tuning, los ajustes son delicados porque el modelo ya sabe mucho y la meta es agregar sin estropear. Por eso los pasos son muy pequeños (learning rate baja), el entrenamiento es corto (pocas epochs) y los lotes son modestos. Usar los ajustes de un entrenamiento desde cero en un modelo preentrenado es como reformar una casa con dinamita.

| Ítem | Punto de partida | Observación |
|---|---|---|
| Optimizer | AdamW | `weight_decay=0.01` |
| Learning rate | 2e-5 (0,00002) a 5e-5 (0,00005) | ~100× menor que al entrenar desde cero |
| Epochs | 2 a 4 | Más que eso tiende al overfitting |
| Batch size | 16 a 32 | Limitado por la VRAM |
| Warmup | 5 a 10% de los steps | Protege los pesos preentrenados |
| Max sequence length | Según el p95–p99 del dataset | El costo crece con `T²` |
| Gradient clipping | Norma máxima 1,0 | Estabilidad |

La LR es el hiperparámetro más sensible. Demasiado alta destruye el pre-training; demasiado baja no aprende la tarea en pocas epochs.

> **En el mundo real.** El [paper de **BERT**](https://arxiv.org/abs/1810.04805) recomienda una grilla pequeña de valores para prácticamente cualquier tarea: batch size de 16 o 32, learning rate de 5e-5 (0,00005), 3e-5 (0,00003) o 2e-5 (0,00002), y de 2 a 4 epochs. Los autores cuentan que probar esas pocas combinaciones bastó para obtener los resultados publicados en once tareas distintas. Esa grilla sigue siendo el punto de partida recomendado para el fine-tuning de encoders.

### 3. Learning rate schedule

> **En palabras simples.** Un **learning rate schedule** es un plan para el tamaño del paso a lo largo del entrenamiento. El más común empieza casi detenido, acelera de a poco (**warmup**) y después desacelera hasta detenerse. El warmup existe porque, al principio, la parte nueva del modelo todavía está desajustada y produce correcciones bruscas; con pasos pequeños, no dañan lo que ya estaba aprendido.

El **linear warmup** sube la LR de 0 al valor objetivo en los primeros steps; después decae (lineal o cosine) hasta cero. Al inicio, el head recién creado produce gradientes grandes y ruidosos, y las estadísticas de Adam todavía no se estabilizaron; con la LR completa, esos gradientes dañarían los pesos preentrenados. `get_linear_schedule_with_warmup` devuelve un scheduler cuyo `.step()` se llama **en cada training step**, después de `optimizer.step()`.

> **En el mundo real.** El paper original del Transformer, [*Attention Is All You Need*](https://arxiv.org/abs/1706.03762) (2017), ya usaba warmup: la learning rate crecía linealmente durante los primeros **4.000 steps** y después disminuía. Los autores y trabajos posteriores observaron que, sin eso, el entrenamiento divergía con frecuencia al inicio. La práctica se mantuvo en prácticamente todos los modelos siguientes, de BERT a los LLMs actuales.

### 4. Mixed precision (AMP)

> **En palabras simples.** **Mixed precision** es hacer la mayor parte de las cuentas con números de menor precisión (16 bits en lugar de 32). Las cuentas son más rápidas y ocupan la mitad de la memoria, y el resultado final casi no cambia. Un mecanismo auxiliar, el `GradScaler`, evita que los valores muy pequeños se redondeen a cero en el camino.

`torch.autocast` ejecuta la mayor parte de las operaciones en `float16`, lo que reduce la memoria y el tiempo casi a la mitad en GPUs con tensor cores. Los pesos siguen en `float32`.

El riesgo es el **underflow**: los gradientes pequeños se vuelven cero en fp16. El `GradScaler` multiplica la loss por un factor grande antes del `backward()` y deshace la escala antes de `optimizer.step()`. La secuencia correcta:

```python
with torch.autocast(device_type="cuda", dtype=torch.float16):
    loss = model(**batch).loss
optimizer.zero_grad()
scaler.scale(loss).backward()
scaler.unscale_(optimizer)                         # necesario antes del clipping
torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
scaler.step(optimizer); scaler.update(); scheduler.step()
```

Con `bfloat16` (GPUs más nuevas) el scaler no hace falta.

> **En el mundo real.** [**NVIDIA**](https://docs.nvidia.com/deeplearning/performance/mixed-precision-training/index.html) reporta ganancias de hasta cerca de tres veces en la velocidad de entrenamiento con mixed precision en GPUs con *tensor cores*, como la V100 y la T4, sin pérdida de accuracy en una serie de modelos de visión y de lenguaje. En la práctica, es un cambio de pocas líneas de código (`torch.autocast`) que permite entrenar con lotes más grandes o modelos más grandes en el mismo equipo. Hoy es estándar en prácticamente cualquier entrenamiento en GPU.

### 5. Dynamic padding y la `collate_fn`

> **En palabras simples.** Los textos de un lote tienen longitudes distintas y hay que igualarlos con relleno. El **dynamic padding** es rellenar cada lote solo hasta el tamaño de su texto más largo, en lugar de rellenar todos hasta el máximo permitido. Como el modelo también gasta cuentas en el relleno, el ahorro es grande cuando la mayoría de los textos son cortos.

En lugar de rellenar todo hasta `max_length`, la `collate_fn` hace el padding de cada batch solo hasta la secuencia más larga de ese batch (`padding=True`, que equivale a `"longest"`). Como el costo de la attention es cuadrático en `T`, eso reduce mucho el tiempo cuando los textos tienen tamaños variados. Un refinamiento es el **length bucketing**: agrupar ejemplos de tamaño parecido en el mismo batch.

> **En el mundo real.** En el dataset **SST-2** (frases de críticas de cine, parte del benchmark GLUE), las frases tienen en promedio unas 20 palabras, mientras que BERT acepta hasta 512 tokens. Rellenar todo hasta 512 significaría gastar más del 90% de las cuentas en relleno. El `DataCollatorWithPadding` de la biblioteca `transformers` [implementa el dynamic padding](https://huggingface.co/docs/transformers/main_classes/data_collator) y es lo que usan por defecto los scripts de ejemplo oficiales.

### 6. Gradient accumulation

> **En palabras simples.** A veces la GPU no admite el tamaño de lote deseado. El **gradient accumulation** lo resuelve sumando las correcciones de varios lotes pequeños antes de aplicar un único ajuste, lo que equivale a un lote grande procesado en cuotas. Se cambia memoria por tiempo: el resultado es prácticamente el mismo, solo que tarda más.

Si la VRAM solo admite batch 8 y quieres el efecto de batch 32, acumula los gradientes de 4 batches antes de llamar a `optimizer.step()` (dividiendo la loss por 4). Es el `gradient_accumulation_steps` del `Trainer`. El **effective batch size** es el producto de los dos.

> **En el mundo real.** El [repositorio oficial de **BERT**](https://github.com/google-research/bert), de Google, tiene una sección dedicada a los errores de falta de memoria: el fine-tuning de BERT-large con los ajustes del paper no cabía en una GPU de 12 GB. Entre las salidas que se discuten están reducir la longitud máxima de los textos, reducir el lote y acumular gradients. La opción `gradient_accumulation_steps` del `Trainer` existe para eso y es rutina en el fine-tuning de LLMs en una sola GPU.

### 7. Catastrophic forgetting

> **En palabras simples.** El **catastrophic forgetting** es lo que ocurre cuando un modelo, al aprender algo nuevo, borra lo que sabía antes. A diferencia de una persona, una red neuronal no acumula conocimiento de forma natural: los mismos números internos se reutilizan y se sobrescriben. Un fine-tuning agresivo puede enseñar la tarea nueva y destruir la competencia general del modelo.

Una LR alta o un entrenamiento largo hacen que el modelo pierda el conocimiento general del pre-training. Síntoma: la train loss baja rápido y la validation empeora, o el modelo pasa a predecir una sola clase. Es la motivación de LoRA (Fase 4): congelar los pesos originales y entrenar solo un adapter. Técnicas intermedias: layer-wise learning rate decay y congelar las primeras layers.

> **En el mundo real.** En 2017, investigadores de **DeepMind** ([Kirkpatrick et al.](https://arxiv.org/abs/1612.00796)) mostraron el efecto con juegos de Atari: una red entrenada en un juego y después en otro olvidaba casi todo del primero. Propusieron la técnica *Elastic Weight Consolidation*, que protege los parámetros más importantes para las tareas antiguas. En los LLMs, la respuesta más usada es otra: congelar el modelo y entrenar solo un pequeño módulo adicional (LoRA, Fase 4).

### 8. Evaluation

> **En palabras simples.** Evaluar un modelo ajustado es medir, con datos que nunca vio, cuánto acierta y, sobre todo, **cómo** se equivoca. Un solo número (accuracy) esconde demasiado: hay que mirar clase por clase y ver cuáles se confunden entre sí. También es prudente repetir el entrenamiento algunas veces, porque en datasets pequeños el resultado varía con el sorteo inicial.

La accuracy sola no alcanza (Semana 1). Usa `classification_report` por clase y la confusion matrix para ver qué clases confunde el modelo. En datasets pequeños, el resultado varía con la seed: reporta la media y la desviación de tres a cinco seeds antes de afirmar que una configuración es mejor.

Separa validation de test: las epochs, la LR y el early stopping se eligen en validation.

> **En el mundo real.** El benchmark [**GLUE**](https://arxiv.org/abs/1804.07461) (2018) reúne nueve tareas de comprensión de texto y reporta una métrica adecuada para cada una: accuracy en algunas, F1 en las de clases desbalanceadas, correlación en las de puntaje continuo. BERT elevó el puntaje medio de GLUE a 80,5, un salto de 7,7 puntos sobre el mejor resultado anterior. Tener un conjunto fijo de tareas y métricas fue lo que permitió comparar modelos de forma justa en ese período.

### 9. Inference y costo

> **En palabras simples.** Una vez entrenado, lo que importa es cuánto cuesta usar el modelo: cuánto tarda en responder y cuántas respuestas entrega por segundo. Los modelos más pequeños responden más rápido y corren en máquinas más baratas. Muchas veces conviene cambiar un poco de calidad por un modelo varias veces más liviano.

Mide la latencia con batch (throughput) y sin batch (latencia por solicitud). Un DistilBERT clasifica cientos de textos por segundo en una T4 y corre bien en CPU. Para producción, las rutas de optimización son: exportar a ONNX, quantization int8 y distillation a un modelo todavía más pequeño.

> **En el mundo real.** **DistilBERT** ([Sanh et al., Hugging Face, 2019](https://arxiv.org/abs/1910.01108)) se creó con **knowledge distillation**: un modelo pequeño entrenado para imitar a BERT. El resultado es un 40% más pequeño, un 60% más rápido y conserva el 97% del desempeño del original en las tareas de GLUE. Es uno de los modelos más usados en producción para clasificar texto justamente porque corre bien incluso en CPU, y es el que ajustas en el notebook de esta semana.

### 10. ¿Encoder ajustado o LLM con prompt?

> **En palabras simples.** Para clasificar textos hay dos caminos. Un modelo pequeño, entrenado para esa tarea, es rápido, barato y predecible, pero exige ejemplos etiquetados. Un LLM con un buen prompt no exige entrenamiento y se adapta a los cambios, pero cuesta más y responde más despacio. La elección depende del volumen, de la urgencia y de cuántos ejemplos haya.

| Criterio | Encoder fine-tuned | LLM zero/few-shot |
|---|---|---|
| Datos etiquetados | Los necesita (cientos a miles) | No los necesita |
| Latencia | Milisegundos | Cientos de ms a segundos |
| Costo por solicitud | Muy bajo | Alto |
| Consistencia | Alta, determinista | Variable |
| Cambio de clases | Exige reentrenar | Se cambia el prompt |
| Explicación en texto | No | Sí |

Camino habitual: empezar con un LLM few-shot para validar el problema y generar etiquetas, y destilar a un encoder cuando el volumen lo justifique.

> **En el mundo real.** El filtro de spam de **Gmail** bloquea, [según Google](https://safety.google/products/gmail/), más del 99,9% del spam y del phishing, lo que representa miles de millones de mensajes no deseados por día. Con ese volumen, y con respuesta exigida en milisegundos, usar un LLM generador para cada correo sería inviable en costo y en tiempo: el trabajo lo hacen clasificadores especializados. Es el caso típico en que un modelo pequeño y ajustado es la arquitectura correcta.

### 11. El `Trainer`

> **En palabras simples.** El `Trainer` es la versión lista del loop de entrenamiento. En lugar de escribir cada paso, completas una ficha de configuración (tasa de aprendizaje, número de epochs, tamaño del lote) y él ejecuta, registra las métricas y guarda los resultados. Después de haber escrito el loop a mano, cada campo de la ficha deja de ser un misterio.

Todo lo de esta semana cabe en `TrainingArguments(learning_rate=..., num_train_epochs=..., warmup_ratio=..., fp16=True, per_device_train_batch_size=..., weight_decay=..., eval_strategy="epoch")` más un `DataCollatorWithPadding`. Después de escribir el loop a mano, cada argumento tiene un significado concreto.

> **En el mundo real.** El repositorio de la biblioteca `transformers` incluye el [script de ejemplo](https://github.com/huggingface/transformers/blob/v4.46.0/examples/pytorch/text-classification/run_glue.py) `run_glue.py`, construido sobre el `Trainer`. Con un comando, hace el fine-tuning de BERT en cualquier tarea de GLUE; en la tarea MRPC (detectar si dos frases son paráfrasis, unos 3.700 ejemplos de entrenamiento), el proceso tarda pocos minutos en una GPU. Es el camino que usa la mayoría de los equipos en el día a día, y sus argumentos corresponden a lo que implementaste esta semana.

## Errores comunes

- LR de entrenamiento desde cero (`1e-3`, o 0,001) en fine-tuning: el modelo colapsa a una clase.
- Llamar a `scheduler.step()` una vez por epoch en lugar de una vez por step.
- Hacer clipping sin `scaler.unscale_()` con AMP: el clip actúa sobre gradientes escalados.
- `padding="max_length"` sin necesidad.
- Olvidar `model.eval()` en la evaluación (el dropout queda activo).
- Sacar conclusiones a partir de una única seed.

## Lecturas y videos (fin de semana)

- Hugging Face *LLM Course*, capítulo *Fine-tuning a pretrained model*: *Processing the data* (dynamic padding) y *A full training loop*.
- Devlin et al., *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding* (Sections 1, 3 y 4.1).
- Sanh et al., *DistilBERT, a distilled version of BERT* (abstract y sección 2), sobre knowledge distillation.
- Documentación de PyTorch: *Automatic Mixed Precision package* y el recipe *Automatic Mixed Precision*.
- Sun et al., *How to Fine-Tune BERT for Text Classification?* (secciones sobre learning rate y catastrophic forgetting).
- Documentación de `transformers`: *Trainer* y *Data collator*.

## Preguntas de autoevaluación

1. ¿Por qué la learning rate de fine-tuning es mucho menor que la del entrenamiento desde cero?
2. ¿Qué protege el warmup?
3. ¿Qué es el dynamic padding y por qué acelera el entrenamiento?
4. ¿Para qué sirve el `GradScaler` y por qué `unscale_` va antes del gradient clipping?
5. ¿En qué situaciones elegirías un encoder ajustado en lugar de un LLM con prompt?
6. ¿Cómo simular un batch size de 64 en una GPU que solo admite 16?

## Preguntas del entrevistador

1. Necesitamos clasificar 50 mil tickets por día en 12 categorías con una latencia máxima de 20 ms y un costo predecible. ¿Cuándo tiene más sentido hacer fine-tuning de un encoder compacto en lugar de llamar a un LLM generativo por API, y qué cuidados tomas en el training loop manual (warmup, gradient clipping, early stopping)?

## Entregable de la semana

Notebook resuelto, el classification report y un párrafo: "¿en qué parte de un sistema RAG corporativo usaría este clasificador?".

### Checkpoint de la Fase 2

Deberías poder, sin consultar: dibujar un Transformer block; explicar Q, K y V; escribir los cinco pasos del training loop; estimar la memoria de un modelo a partir del número de parámetros; decir por qué los decoders usan left padding.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_10_exercicio.es.ipynb) · [`semana_10_exercicio.es.ipynb`](../notebooks/semana_10_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_10_gabarito.es.ipynb) · [`semana_10_gabarito.es.ipynb`](../notebooks/semana_10_gabarito.es.ipynb) |

[← Semana 9](/02-Phase-2-Deep-Learning/docs/Semana-09-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 11 →](/03-Phase-3-Advanced-RAG/docs/Semana-11-Conceitos.es.md)
