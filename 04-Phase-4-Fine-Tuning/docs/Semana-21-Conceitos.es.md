# Semana 21 — Evaluando el Fine-Tuned Model

**Fase 4: Parameter-Efficient Fine-Tuning (PEFT)** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Evaluar un modelo ajustado como se evalúa cualquier cambio de arquitectura: frente a alternativas más baratas (zero-shot y few-shot), con task metrics, costo por solicitud, prueba out-of-distribution, verificación de forgetting y, por último, el merge del adapter para el deployment.

## Por qué esto importa para un AI Architect

"El fine-tuning mejoró la loss" no justifica poner un modelo en producción. La pregunta de arquitectura es: ¿la ganancia sobre un buen prompt paga el costo de entrenar, versionar, servir y mantener un modelo? ¿Y el modelo generaliza, o memorizó las plantillas del dataset?

## Conceptos

### 1. La escalera de alternativas

> **En palabras simples.** Antes de concluir que el fine-tuning valió la pena, hay que compararlo con las alternativas más baratas: el modelo original con un prompt simple, con un prompt bien trabajado, con ejemplos en el prompt, con RAG. Cada escalón cuesta más que el anterior. Si un escalón más bajo ya resuelve el problema, subir es un desperdicio.

Compara siempre, en orden de costo creciente:

1. **Zero-shot:** solo la instrucción.
2. **Few-shot (in-context learning):** instrucción + ejemplos en el prompt. Sin entrenamiento; paga input tokens en cada solicitud y depende de qué ejemplos se eligen.
3. **Fine-tuning:** costo de entrenamiento y de mantenimiento; prompt corto y comportamiento consistente.

El fine-tuning se justifica cuando gana en calidad **o** cuando entrega la misma calidad con menos tokens, menor latencia o un modelo más pequeño, con un volumen suficiente para pagar la inversión. Haz la cuenta del **break-even**: el costo de entrenar y mantener dividido por el ahorro por solicitud.

Costos que suelen olvidarse: reentrenar cuando el base model se actualiza o se descontinúa, mantener el dataset y operar el serving de un modelo propio.

> **En el mundo real.** El estudio **Medprompt** ([Nori et al., Microsoft, 2023](https://arxiv.org/abs/2311.16452)) mostró la fuerza de los escalones bajos: GPT-4, sin ningún fine-tuning, usando solo técnicas de prompt (elección dinámica de ejemplos, razonamiento paso a paso y votación entre respuestas), superó en el benchmark de preguntas médicas MedQA a modelos ajustados especialmente para medicina, con más del 90% de aciertos. Un prompt bien hecho es una baseline seria.

### 2. Métricas por tipo de tarea

> **En palabras simples.** Cada tipo de tarea pide una métrica. Para la clasificación y la extracción hay una respuesta correcta y se pueden contar los aciertos. Para el texto libre, como los resúmenes, contar las palabras en común con una referencia dice poco: dos buenos resúmenes pueden no compartir casi ninguna palabra. En esos casos se usa la evaluación humana o un LLM como juez, con criterios escritos.

| Tarea | Métricas |
|---|---|
| Classification / structured extraction | Parse rate (output válido), accuracy por campo, classification report, exact match |
| Generation con referencia | ROUGE, BLEU, BERTScore, embedding similarity (débiles; úsalas como filtro) |
| Open-ended generation | Human evaluation, LLM-as-a-judge con rubric, pairwise comparison |
| Language modeling | Loss / perplexity en held-out data |

Sobre las métricas de overlap: **ROUGE** mide la superposición de n-grams con la referencia, con énfasis en el recall (resumen); **BLEU**, con énfasis en la precision (traducción). Ambas castigan las paráfrasis correctas y premian las copias equivocadas. **BERTScore** compara embeddings de tokens y tolera la paráfrasis. Ninguna verifica hechos.

Para el structured output, el **parse rate** es la primera métrica: un modelo que acierta el contenido y rompe el formato rompe el sistema que lo consume (Semana 26). Después vienen la validez contra el schema y la accuracy por campo. El exact match del objeto entero es la más estricta.

> **En el mundo real.** El estudio [*To Ship or Not to Ship*](https://arxiv.org/abs/2107.10821) (Kocmi et al., Microsoft, 2021) comparó métricas automáticas de traducción con juicios humanos en miles de pares de sistemas. La métrica tradicional **BLEU**, basada en palabras en común, fue la que menos coincidió con los humanos a la hora de decidir qué sistema era mejor; las métricas basadas en modelos, como COMET, coincidieron mucho más. Los autores recomendaron abandonar BLEU como criterio de decisión.

### 3. Pairwise comparison

> **En palabras simples.** Ponerle una nota absoluta a una respuesta es difícil; decir cuál de dos respuestas es mejor es fácil. La **pairwise comparison** muestra las respuestas de dos modelos a la misma entrada, sin identificar cuál es cuál, y pregunta cuál es mejor. Sumando muchas comparaciones, se obtiene una tasa de victorias o un ranking.

Para la generación abierta, pedirle a un evaluador (humano o LLM) que elija entre la respuesta A y la B es más confiable que pedirle una nota absoluta. El **win rate** entre dos modelos, con las posiciones A/B barajadas para evitar el position bias, es una métrica simple y sensible. Es también el formato de datos que alimenta DPO (Semana 22).

> **En el mundo real.** [**Chatbot Arena**](https://arxiv.org/abs/2403.04132), creada por el grupo LMSYS de Berkeley en 2023, funciona así: el visitante hace una pregunta, recibe las respuestas de dos modelos anónimos y vota. Con millones de votos acumulados, se calcula un ranking al estilo **Elo**, el sistema del ajedrez. Se volvió una de las referencias más consultadas para comparar LLMs, justamente porque se basa en preferencias humanas y no en pruebas de opción múltiple.

### 4. In-distribution vs. out-of-distribution

> **En palabras simples.** Los datos **in-distribution** se parecen a los del entrenamiento; los **out-of-distribution** son distintos: otro período, otro tipo de cliente, otra forma de escribir. Un modelo ajustado suele ir muy bien con los primeros y peor con los segundos. Como el mundo real siempre trae casos nuevos, hay que probar con los dos.

El test set de la Semana 17 viene de las mismas plantillas del entrenamiento: mide el **mejor caso**. Un conjunto **out-of-distribution (OOD)**, con frases escritas de otra forma, por otra persona, en otra fecha, mide lo que va a pasar en producción. El **generalization gap** entre los dos es la medida de cuánto memorizó el modelo.

En el notebook, espera ver que un campo generaliza mejor que el otro: aquel cuya pista en el entrenamiento era una frase fija (la prioridad ligada a expresiones de urgencia específicas) tiende a romperse cuando la frase cambia. Eso es **shortcut learning**: el modelo aprendió la correlación superficial, no el concepto.

Cómo reducir el gap: más diversidad en el dataset (paráfrasis, varios autores), datos reales en lugar de plantillas, y regularization.

> **En el mundo real.** El estudio [*Do ImageNet Classifiers Generalize to ImageNet?*](https://arxiv.org/abs/1902.10811) (Recht et al., 2019) construyó un test set nuevo siguiendo con todo cuidado el mismo proceso que el original. Aun así, todos los modelos probados perdieron de 11 a 14 puntos porcentuales de accuracy. Pequeñas diferencias en la recolección de los datos, imperceptibles para las personas, bastaron. La caída fuera de la distribución de entrenamiento es la regla, no la excepción.

### 5. Robustness

> **En palabras simples.** La **robustness** es que el modelo siga funcionando cuando la entrada cambia de forma irrelevante: un error de tipeo, otro orden de las frases, mayúsculas, una instrucción reformulada. Los modelos ajustados pueden volverse frágiles por haber visto siempre el mismo formato. La prueba consiste en perturbar las entradas y ver si la respuesta se mantiene.

Además del OOD, conviene probar: errores de tipeo, textos muy cortos y muy largos, otro idioma, entradas vacías o fuera de alcance (¿el modelo debería negarse o devolver una categoría "otros"?), y **adversarial inputs** (el texto del ticket contiene instrucciones). Un extractor ajustado sigue siendo un LLM y sigue siendo susceptible a la prompt injection.

> **En el mundo real.** El paper [**CheckList**](https://arxiv.org/abs/2005.04118) (Ribeiro et al., mejor paper de ACL 2020) aplicó pruebas de este tipo a servicios comerciales de análisis de sentimiento de Microsoft, Google y Amazon, y a modelos de investigación de punta. Todos fallaron en casos elementales, como frases con negación (*no es un mal vuelo*) o el simple cambio de un nombre de persona o de lugar, pese a sus notas altas en los benchmarks.

### 6. Forgetting

> **En palabras simples.** Al aprender la tarea nueva, el modelo puede empeorar en lo que hacía bien antes: responder preguntas generales, seguir instrucciones fuera del dominio, escribir en otro idioma. Para detectar ese **forgetting**, se guarda un pequeño conjunto de tareas generales y se mide el modelo con él antes y después del fine-tuning.

Verifica si el modelo ajustado sigue respondiendo bien los pedidos generales. Con LoRA el riesgo es menor y, con el adapter separado, basta con desactivarlo (`with model.disable_adapter():`). En los modelos fusionados y en el full fine-tuning es una prueba obligatoria. Para el uso en producción, ejecuta un pequeño benchmark general antes y después.

Cuando el modelo ajustado se usa **solo** para la tarea acotada, algo de forgetting es aceptable. Cuando reemplaza al modelo general, no.

> **En el mundo real.** El estudio [*An Empirical Study of Catastrophic Forgetting in Large Language Models During Continual Fine-tuning*](https://arxiv.org/abs/2308.08747) (Luo et al., 2023) ajustó varios LLMs abiertos en secuencias de tareas y midió el conocimiento general, el razonamiento y la comprensión lectora después de cada etapa. El olvido apareció en todos los modelos probados y, en los experimentos, tendió a ser más severo en los modelos más grandes de la misma familia.

### 7. Costo por solicitud

> **En palabras simples.** Un modelo ajustado tiene un costo por uso que debe entrar en la cuenta: el tiempo de GPU, si lo aloja la empresa, o el precio por token, si lo aloja el proveedor. A cambio, suele permitir prompts más cortos, sin largas instrucciones ni ejemplos. La comparación justa es el costo total por solicitud, de los dos lados.

`costo ≈ input tokens × precio_in + output tokens × precio_out`

`latencia ≈ TTFT (crece con el input) + output tokens ÷ tokens por segundo`

Un few-shot con diez ejemplos puede multiplicar por diez los input tokens. El **prompt caching** (reaprovechar el procesamiento de un prefijo fijo) reduce ese costo en los servidores que lo soportan, y cambia la cuenta a favor del few-shot. Un modelo ajustado puede prescindir del system prompt largo y de los ejemplos.

> **En el mundo real.** En la tabla de precios de OpenAI de 2024, usar un `gpt-4o-mini` ajustado costaba el **doble** por token que el modelo estándar (0,30 contra 0,15 dólares por millón de tokens de entrada). El fine-tuning solo se pagaba si el prompt se acortaba a menos de la mitad o si permitía reemplazar un modelo más grande y más caro. Los valores cambian, pero la estructura de la cuenta se mantiene.

### 8. Significancia

> **En palabras simples.** Si el modelo ajustado acertó el 84% y la baseline el 81% en 200 ejemplos, la diferencia puede ser casualidad. Una prueba de **significancia** o un intervalo de confianza muestra si la ganancia se sostiene. Con conjuntos de prueba pequeños, solo las diferencias grandes son confiables. Es mejor saberlo antes de anunciar la mejora.

Con 40 a 200 ejemplos de test, las diferencias de pocos puntos son ruido. Usa el bootstrap (Semana 15) o, para tasas, un intervalo de confianza binomial. Entrena con dos o tres seeds si el resultado es decisivo.

> **En el mundo real.** El paper [*With Little Power Comes Great Responsibility*](https://arxiv.org/abs/2010.06595) (Card et al., 2020) analizó la literatura de procesamiento del lenguaje y concluyó que muchos experimentos tienen conjuntos de prueba demasiado pequeños para detectar las mejoras que anuncian. En tareas populares del benchmark GLUE, por ejemplo, las diferencias típicas de un punto estaban por debajo de lo que el tamaño del test permitía distinguir con seguridad.

### 9. Merge y deployment

> **En palabras simples.** Para poner en uso el modelo ajustado hay dos opciones. Fusionar el adaptador en el modelo base genera un modelo único, simple de servir. Mantener el adaptador separado permite que un solo modelo base atienda varias tareas, cargando el adaptador de cada una según el pedido. La segunda opción ahorra mucha GPU cuando hay varios ajustes.

`merge_and_unload()` incorpora el adapter a los pesos y devuelve un modelo común, que puede guardarse, cuantizarse (Semana 20) y servirse como cualquier otro (Semana 23).

| | Adapter separado | Merged |
|---|---|---|
| Latencia | Pequeño overhead (o ninguno, si el servidor hace el merge en memoria) | Igual a la base |
| Varias especializaciones | Una base, varios adapters | Un modelo completo por tarea |
| Storage | Megabytes | Gigabytes |
| Quantization para el serving | Depende del servidor | Directa |

Confirma siempre que el modelo fusionado produce la misma salida que la base + el adapter, como hace el notebook.

> **En el mundo real.** El proyecto [**LoRA Land**](https://arxiv.org/abs/2405.00732) (Predibase, 2024) publicó más de 25 adaptadores de Mistral 7B, cada uno ajustado para una tarea, todos servidos desde **una sola GPU** con un único modelo base. Según los autores, varios de ellos superaban a GPT-4 en su tarea. Los servidores de inference como vLLM ofrecen el mismo recurso: el adaptador se elige por solicitud.

### 10. Model card y registro

> **En palabras simples.** El **model card** es la ficha técnica del modelo: para qué sirve, con qué datos se entrenó, cómo se evaluó, cuáles son sus límites conocidos y para qué no debe usarse. Junto con el registro de la versión de los datos y del código, es lo que permite que otra persona confíe en el modelo, lo reproduzca y sepa cuándo no usarlo.

Guarda junto al modelo: el base model y su versión, la versión del dataset, los hyperparameters, las métricas in-distribution y OOD, la comparación con zero-shot y few-shot, el uso previsto, los usos fuera de alcance, y las limitaciones y riesgos conocidos. Es el contenido de un **model card** y la entrada del Model Registry (Semana 24). Un auditor, o tú mismo dentro de seis meses, debería poder responder "¿por qué este modelo está en producción?" leyendo ese documento.

> **En el mundo real.** El concepto viene del paper [*Model Cards for Model Reporting*](https://arxiv.org/abs/1810.03993) (Mitchell et al., Google, 2019), que propuso reportar el desempeño del modelo separado por grupos relevantes, y no solo la media. En el **Hugging Face Hub**, el model card es el `README.md` de cada repositorio, con campos estandarizados. La documentación técnica que exige el **EU AI Act** para los sistemas de alto riesgo cubre, en buena parte, los mismos ítems.

### 11. Regression testing

> **En palabras simples.** El **regression testing** es mantener un conjunto fijo de casos que el modelo tiene que seguir acertando y ejecutarlo con cada versión nueva. Un ajuste que mejora la media puede romper casos que antes funcionaban. Sin esta prueba, la rotura solo aparece cuando un usuario se queja.

El conjunto de evaluación de esta semana se vuelve una prueba automática: cada nueva versión del modelo (nuevo dataset, nuevo base model, nueva quantization) tiene que igualar o superar a la anterior en las mismas métricas antes de promoverse. Es el equivalente, para modelos, del golden set del RAG (Semana 16).

> **En el mundo real.** En marzo de 2023, OpenAI abrió el código de [**OpenAI Evals**](https://github.com/openai/evals), el framework que usa internamente para verificar si una nueva versión de un modelo retrocedió en tareas conocidas, e invitó a la comunidad a contribuir con casos de prueba. La motivación declarada fue que, sin evaluaciones escritas, es muy difícil saber si un cambio de modelo o de prompt mejoró o empeoró una aplicación.

## Errores comunes

- Comparar el modelo ajustado solo con la base en zero-shot, sin un few-shot bien hecho.
- Evaluar solo in-distribution.
- Reportar ROUGE como si midiera la corrección.
- Ignorar el parse rate.
- No verificar la equivalencia entre el modelo fusionado y la base + el adapter.
- Comparar costos sin considerar el prompt caching ni el volumen.
- Promover un modelo sin model card.

## Lecturas y videos (fin de semana)

- Documentación de Hugging Face PEFT: *Merging adapters* / `merge_and_unload` y *Model merging*.
- Mitchell et al., *Model Cards for Model Reporting* (Sections 1 a 4) y los *Model Cards* del Hugging Face Hub.
- Hamel Husain, *Your AI Product Needs Evals* (relectura, ahora pensando en modelos ajustados).
- Geirhos et al., *Shortcut Learning in Deep Neural Networks* (abstract y figuras).
- Lin, *ROUGE: A Package for Automatic Evaluation of Summaries* y Zhang et al., *BERTScore* (abstracts), para saber qué miden esas métricas.
- Documentación de Hugging Face `evaluate` (ROUGE, exact match).
- Opcional: Ribeiro et al., *Beyond Accuracy: Behavioral Testing of NLP Models with CheckList*.

## Preguntas de autoevaluación

1. ¿En qué escenario el few-shot es una mejor opción que el fine-tuning?
2. El test set da 98% y el conjunto OOD da 70%. ¿Qué indica eso y qué harías?
3. ¿Por qué el parse rate va antes que la accuracy?
4. ¿Cuándo mantener el adapter separado en lugar de fusionarlo?
5. ¿Por qué ROUGE y BLEU son medidas débiles de calidad para respuestas abiertas?
6. ¿Cómo calcularías el break-even de un proyecto de fine-tuning?

## Preguntas del entrevistador

1. Antes de aprobar un modelo fine-tuned para producción, tienes que justificarle la inversión al CTO. ¿Cómo diseñas el benchmark contra zero-shot/few-shot de modelos frontier, calculas el break-even considerando entrenamiento + serving y lo validas contra regresiones en tareas generales?

## Entregable de la semana

Notebook resuelto y un `MODEL_CARD.md` en `docs/` con la tabla comparativa (zero-shot, few-shot, fine-tuned), el costo en tokens, el resultado out-of-distribution y las limitaciones.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_21_exercicio.es.ipynb) · [`semana_21_exercicio.es.ipynb`](../notebooks/semana_21_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_21_gabarito.es.ipynb) · [`semana_21_gabarito.es.ipynb`](../notebooks/semana_21_gabarito.es.ipynb) |

[← Semana 20](/04-Phase-4-Fine-Tuning/docs/Semana-20-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 22 →](/04-Phase-4-Fine-Tuning/docs/Semana-22-Conceitos.es.md)
