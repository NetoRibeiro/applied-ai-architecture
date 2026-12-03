# Semana 19 — Fine-Tuning con PEFT/LoRA

**Fase 4: Parameter-Efficient Fine-Tuning (PEFT)** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Hacer el primer fine-tuning de un open-weight LLM con la biblioteca PEFT: preparar los ejemplos con el chat template, aplicar label masking para que solo la respuesta cuente en la loss, configurar LoRA, entrenar, evaluar antes y después y guardar el adapter.

## Por qué esto importa para un AI Architect

Este es el procedimiento que adapta un modelo abierto al dominio de la empresa sin enviar datos a terceros. Los detalles de esta semana (label masking, EOS token, `target_modules`, padding) son exactamente los que hacen que un fine-tuning "corra sin errores y no funcione".

## Conceptos

### 1. Supervised Fine-Tuning (SFT)

> **En palabras simples.** El **Supervised Fine-Tuning** (SFT) es enseñar con el ejemplo: se le muestra al modelo una instrucción y la respuesta deseada, y se lo ajusta para producir esa respuesta. Técnicamente es el mismo entrenamiento de predecir el siguiente token, ahora sobre conversaciones elegidas. Es la etapa que convierte un modelo que solo continúa textos en un asistente que responde.

El objetivo es el mismo del pre-training: next-token prediction con cross-entropy. Lo que cambia son los datos (pares instrucción → respuesta) y la escala. Cada ejemplo se convierte en una única secuencia:

`[prompt formateado por el chat template] + [respuesta] + [EOS]`

El modelo se entrena para predecir el siguiente token en todas las posiciones, recibiendo siempre el prefijo correcto (**teacher forcing**).

> **En el mundo real.** En 2023, Databricks les pidió a más de 5.000 empleados que escribieran pares de instrucción y respuesta en categorías como resumen, extracción y brainstorming. El resultado, el dataset [**databricks-dolly-15k**](https://www.databricks.com/blog/2023/04/12/dolly-first-open-commercially-viable-instruction-tuned-llm), con unos 15 mil ejemplos, se usó para hacer el SFT de un modelo abierto de 2019. El modelo resultante, Dolly, pasó a seguir instrucciones de forma reconocible, lo que mostró que el comportamiento de asistente viene más de los datos de SFT que del tamaño del modelo.

### 2. Label masking

> **En palabras simples.** Durante el entrenamiento, el modelo ve la conversación entera, pero solo debe ser evaluado por la parte que le toca escribir: la respuesta. El **label masking** es marcar los tokens de la instrucción para que no entren en el cálculo del error. Sin eso, el modelo gasta esfuerzo aprendiendo a reproducir preguntas, lo que no sirve para nada.

No queremos enseñarle al modelo a escribir el system prompt ni la pregunta del usuario: solo la respuesta. El tensor `labels` recibe `-100` en las posiciones del prompt; `-100` es el `ignore_index` por defecto de la cross-entropy de PyTorch, y esas posiciones no entran en la loss. El padding también recibe `-100`.

```
input_ids: [system ... user ... <assistant>] [respuesta ... <eos>]
labels:    [-100  ...  -100  ...  -100     ] [respuesta ... <eos>]
```

Los modelos de Hugging Face hacen internamente el shift de una posición: se pasa `labels` con la misma alineación que `input_ids`.

Entrenar sin masking (loss sobre la secuencia entera) también funciona, pero desperdicia capacidad en aprender a reproducir prompts y diluye la señal cuando el prompt es largo y la respuesta corta. En la biblioteca TRL esto lo hace un data collator "completion only".

> **En el mundo real.** En la biblioteca `transformers`, la convención es el valor **-100**: toda posición de `labels` con ese número la ignora la cross-entropy. El repositorio Alpaca-LoRA exponía la decisión como la opción `train_on_inputs`, y [la biblioteca TRL ofrece un collator dedicado](https://huggingface.co/docs/trl/sft_trainer) a entrenar solo con la respuesta. En datasets con instrucciones largas y respuestas cortas, la diferencia de calidad entre enmascarar y no enmascarar se nota.

### 3. El EOS token

> **En palabras simples.** El **EOS token** es el punto final que el modelo aprende a escribir cuando termina la respuesta. Si no aparece al final de los ejemplos de entrenamiento, el modelo nunca aprende a detenerse: responde y sigue escribiendo, inventando nuevas preguntas y respuestas hasta llegar al límite de tamaño.

Si la respuesta de entrenamiento no termina con el token de fin de turno, el modelo nunca aprende a detenerse y genera hasta `max_new_tokens`. Es el defecto más común en los fine-tunings caseros. En los modelos con ChatML, el token de fin de turno es `<|im_end|>`; revisa `tokenizer.eos_token` y el chat template de tu modelo.

Una prueba simple, que está en el notebook: genera con un `max_new_tokens` alto y mira si la respuesta termina sola.

> **En el mundo real.** En el lanzamiento de [**Llama 3**](https://www.llama.com/docs/model-cards-and-prompt-formats/meta-llama-3/) (abril de 2024), muchos usuarios vieron que el modelo respondía y seguía generando texto indefinidamente. La causa: el modelo cierra cada turno con el token `<|eot_id|>`, distinto del EOS configurado por defecto, y varias herramientas no lo reconocían como señal de parada. La corrección fue incluir ese token en la lista de terminadores. Un solo token mal configurado volvía inutilizable a un modelo excelente.

### 4. Padding

> **En palabras simples.** Para formar un batch, los textos más cortos reciben relleno (**padding**). Hay que decidir de qué lado. En el entrenamiento, el relleno va a la derecha. En la generación, va a la izquierda, porque el modelo continúa el texto a partir del último token, y ese token no puede ser relleno. Algunos modelos ni siquiera tienen un token de padding definido, y hay que elegir uno.

- **En el entrenamiento:** right padding, con `-100` en los labels del padding y `0` en la `attention_mask`.
- **En la generación por batch:** left padding (Semana 9).
- Si el modelo no tiene `pad_token`, se usa el EOS como pad. En ese caso es esencial enmascarar el padding en los labels; si no, el modelo aprende a emitir EOS en secuencia.

> **En el mundo real.** Los tokenizers de la familia **Llama** se distribuyen sin `pad_token`, y el primer intento de armar un batch produce un error. La solución más común, definir el padding como el propio EOS, funciona, pero exige cuidado con el enmascaramiento de los labels. La documentación de `transformers` [incluye una advertencia específica](https://huggingface.co/docs/transformers/llm_tutorial): en los modelos decoder-only, generar con padding a la derecha produce resultados equivocados sin ningún mensaje de error.

### 5. Configurar PEFT

> **En palabras simples.** Configurar **PEFT** es decirle a la biblioteca dónde poner los adaptadores y de qué tamaño. Se indican el rank, el alpha, el dropout y los nombres de las capas que recibirán el ajuste. La biblioteca congela el modelo original, inserta los adaptadores e informa cuántos parámetros se entrenarán, normalmente menos del 1% del total.

```python
config = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05,
                    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
                    task_type="CAUSAL_LM")
model = get_peft_model(base_model, config)
model.print_trainable_parameters()
```

`get_peft_model` congela el base model y envuelve las layers elegidas con LoRA. `print_trainable_parameters()` es el primer sanity check: espera algo entre el 0,1% y el 2%.

Otros campos útiles: `bias="none"`; `modules_to_save` (layers que se entrenan enteras, como los embeddings cuando se agregan tokens nuevos); `use_dora=True`; `target_modules="all-linear"`.

> **En el mundo real.** El paper de **QLoRA** ([Dettmers et al., 2023](https://arxiv.org/abs/2305.14314)) investigó dónde poner los adaptadores y llegó a una conclusión que se volvió estándar: aplicar LoRA solo a las matrices de query y value de la attention, como en el paper original, no alcanzaba para igualar el full fine-tuning; había que aplicarlo a **todas las capas lineales** de los bloques. El número de capas adaptadas pesó más que el valor del rank.

### 6. Hyperparameters de partida

> **En palabras simples.** Los valores iniciales de un fine-tuning con LoRA son conocidos: una learning rate bastante más alta que la del full fine-tuning (porque solo se entrenan los adaptadores, que empiezan desde cero), pocas epochs y un warmup corto. Son puntos de partida probados por mucha gente, que se ajustan según las curvas de tu entrenamiento.

| Ítem | Valor |
|---|---|
| Learning rate | 2e-4 (0,0002), con warmup corto y cosine o linear decay en entrenamientos largos |
| Epochs | 1 a 3 |
| Effective batch size | 8 a 32 (`per_device_batch_size × gradient_accumulation_steps`) |
| Max length | Según el p99 del dataset (Semana 17) |
| Precision | Mixed precision (fp16 en la T4; bf16 en GPUs más nuevas) |
| Gradient clipping | 1,0 |
| Optimizer | AdamW |

En el notebook el modelo se carga en fp32 y el forward corre con `torch.autocast`: es la combinación estable en la T4. Cargar en fp16 puro y entrenar sin autocast lleva a gradientes `nan`.

Para caber en poca VRAM: reducir el batch size y compensar con gradient accumulation; `model.gradient_checkpointing_enable()` (recalcula las activations en el backward a cambio de memoria, ~20–30% más lento); reducir `max_length`; QLoRA (Semana 20).

> **En el mundo real.** La receta del [paper de **QLoRA**](https://arxiv.org/abs/2305.14314) es la más reproducida: learning rate de `2e-4` (0,0002) para modelos de hasta 13 mil millones de parámetros y de `1e-4` (0,0001) para los más grandes, rank 64, alpha 16, dropout de 0,1 en los modelos más pequeños y schedule constante. Esos números aparecen, con pequeñas variaciones, en prácticamente todo tutorial y script de fine-tuning de LLMs abiertos publicado desde entonces.

### 7. Leer el entrenamiento

> **En palabras simples.** Durante el entrenamiento se siguen dos curvas: el error en los datos de entrenamiento y el error en datos separados para evaluación. La señal de alarma es que el error de entrenamiento siga bajando mientras el de evaluación sube: el modelo empezó a memorizar. En el fine-tuning de LLMs eso puede pasar muy pronto, a veces ya en la segunda pasada por los datos.

| Train loss | Validation loss | Diagnóstico |
|---|---|---|
| Baja | La acompaña | Saludable |
| Llega casi a cero | Sube | Memorización: reduce las epochs, aumenta el dropout o los datos |
| No baja | No baja | LR, `target_modules` equivocados o todos los labels enmascarados |
| `nan` | — | Precisión (fp16 sin autocast), LR alta, ejemplo vacío |

La loss sola no alcanza: evalúa la **tarea** (¿JSON válido? ¿campos correctos?), antes y después. La loss puede bajar porque el modelo aprende el formato mientras sigue equivocando el contenido.

Una loss inicial muy alta en un modelo preentrenado es señal de un chat template equivocado: el modelo está viendo un formato que nunca vio.

> **En el mundo real.** [Jeremy Howard y Jonathan Whitaker](https://www.fast.ai/posts/2023-09-04-learning-jumps/) (fast.ai, 2023) contaron un patrón curioso en el fine-tuning de LLMs: la curva de entrenamiento bajaba en **escalones**, con una caída brusca justo al inicio de cada epoch. La investigación indicó que el modelo memorizaba ejemplos vistos una sola vez. La recomendación práctica es desconfiar de más de una o dos epochs y mirar siempre la curva de evaluación, no la de entrenamiento.

### 8. Qué se guarda

> **En palabras simples.** Al terminar el entrenamiento con LoRA, lo que se guarda no es el modelo entero: son solo los adaptadores, un archivo pequeño, y un archivo de configuración que dice a qué modelo base pertenecen. Para usarlo, se carga el modelo base y, encima, el adaptador. El adaptador solo no sirve para nada.

`model.save_pretrained("adapter")` graba solo `adapter_model.safetensors` y `adapter_config.json`: megabytes. Para usarlo:

```python
base = AutoModelForCausalLM.from_pretrained(BASE)
model = PeftModel.from_pretrained(base, "adapter")
```

El `adapter_config.json` registra el `base_model_name_or_path`. El adapter solo es válido para ese modelo exacto. Guarda el tokenizer junto con él si agregaste tokens o cambiaste el chat template.

> **En el mundo real.** [**Guanaco**](https://huggingface.co/timdettmers/guanaco-7b), el modelo publicado junto con el paper de QLoRA, se distribuyó exactamente así: un repositorio en el Hugging Face Hub con el `adapter_model` y el `adapter_config.json`, que apunta al modelo LLaMA base. Para la versión de 7 mil millones de parámetros, el adaptador pesa unos pocos cientos de megabytes, contra más de 13 GB del modelo base. Por eso el Hub puede alojar miles de variaciones del mismo modelo.

### 9. `Trainer` y `SFTTrainer`

> **En palabras simples.** El `Trainer` es el loop de entrenamiento genérico de Hugging Face. El `SFTTrainer`, de la biblioteca TRL, es una versión especializada en el fine-tuning de conversaciones: aplica el chat template, arma los labels e integra PEFT con pocas líneas. Ahorra trabajo, pero es importante saber qué hace por debajo, que es lo que implementas esta semana.

En los proyectos reales se usa el `Trainer` de `transformers` o el `SFTTrainer` de la biblioteca TRL, que recibe un dataset en formato `messages`, aplica el chat template, hace el masking y se encarga del logging, los checkpoints, la evaluation y los schedules. Cada argumento de `TrainingArguments` corresponde a algo que escribiste a mano esta semana y en la Semana 10. Herramientas como Unsloth y Axolotl son capas de conveniencia y optimización sobre los mismos conceptos.

> **En el mundo real.** La mayor parte de las [guías oficiales de fine-tuning](https://huggingface.co/docs/trl/sft_trainer) publicadas para modelos abiertos, como las de Hugging Face para las familias Llama, Mistral y Gemma, usa el `SFTTrainer`. El beneficio es la estandarización; el riesgo conocido es que los valores por defecto cambian entre versiones de la biblioteca, por ejemplo en el manejo del chat template y del EOS. Fijar las versiones en el `requirements.txt` evita que el mismo script produzca modelos distintos.

### 10. Antes y después

> **En palabras simples.** La forma más directa de saber si el fine-tuning funcionó es comparar el modelo antes y después, con las mismas entradas, que no estaban en el entrenamiento. Se miran los ejemplos lado a lado y se mide lo que importa para la tarea: formato correcto, campos correctos, tono adecuado. Si el modelo ajustado no es claramente mejor que el original con un buen prompt, el fine-tuning no se justificó.

La comparación honesta es con el mismo prompt, el mismo conjunto de validation y las mismas métricas de la tarea, antes y después. Y la comparación que justifica el proyecto es con un zero-shot y un few-shot bien hechos (Semana 21): un fine-tuning que solo empata con un buen prompt no se paga.

> **En el mundo real.** La [demostración original de **Alpaca**](https://crfm.stanford.edu/2023/03/13/alpaca.html) fue exactamente esta comparación: el LLaMA de 7 mil millones de parámetros, sin ajustar, tendía a continuar el texto de la instrucción en lugar de obedecerla; después del fine-tuning con 52 mil ejemplos (unas tres horas en ocho GPUs, por menos de 100 dólares, según los autores), pasaba a responder de forma parecida a un modelo comercial de la época en evaluaciones ciegas preliminares.

## Errores comunes

- Olvidar el EOS al final de la respuesta de entrenamiento.
- No enmascarar el padding en los labels cuando `pad_token = eos_token`.
- Formatear el entrenamiento con un chat template e inferir con otro, o con un system prompt distinto.
- Tokenizar el prompt ya formateado con `add_special_tokens=True` y duplicar el BOS.
- `target_modules` que no existen en la arquitectura.
- Truncar los ejemplos en `max_length` y cortar la respuesta (y el EOS).
- Evaluar solo por la loss.

## Lecturas y videos (fin de semana)

- Documentación de Hugging Face PEFT: *Quicktour*; *LoRA* (conceptual guide y developer guide); *Troubleshooting*.
- Documentación de TRL: *SFTTrainer* (léela para reconocer los mismos pasos en forma de configuración, incluido el entrenamiento solo con las completions).
- Hugging Face *LLM Course*: capítulo sobre *Supervised Fine-Tuning* / instruction tuning y chat templates.
- Philipp Schmid, *How to Fine-Tune Open LLMs* (guía práctica actualizada cada año).
- Documentación de `transformers`: *Trainer* y la sección *Gradient checkpointing* de *Methods and tools for efficient training on a single GPU*.
- Opcional: Maxime Labonne, *Fine-Tune Your Own Llama Model* (LLM Course en GitHub).

## Preguntas de autoevaluación

1. ¿Para qué sirve el valor `-100` en `labels`?
2. El modelo ajustado no deja de generar. ¿Cuál es la causa más probable?
3. ¿Cómo descubres los nombres correctos para `target_modules`?
4. ¿Qué hay exactamente dentro del archivo del adapter?
5. ¿Por qué cargar en fp32 y usar autocast, en lugar de cargar en fp16, en la T4?
6. La loss inicial de un modelo preentrenado salió muy alta. ¿Qué verificas primero?

## Preguntas del entrevistador

1. Durante el fine-tuning instruccional con LoRA, olvidaste aplicar label masking a los tokens del system prompt y de la pregunta del usuario. ¿Qué impacto tiene eso en la loss, en el comportamiento del modelo en inferencia y en el riesgo de memorización?

## Entregable de la semana

Notebook resuelto, el adapter guardado y una tabla antes/después (JSON válido, categoría correcta, prioridad correcta) en `docs/`.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_19_exercicio.es.ipynb) · [`semana_19_exercicio.es.ipynb`](../notebooks/semana_19_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_19_gabarito.es.ipynb) · [`semana_19_gabarito.es.ipynb`](../notebooks/semana_19_gabarito.es.ipynb) |

[← Semana 18](/04-Phase-4-Fine-Tuning/docs/Semana-18-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 20 →](/04-Phase-4-Fine-Tuning/docs/Semana-20-Conceitos.es.md)
