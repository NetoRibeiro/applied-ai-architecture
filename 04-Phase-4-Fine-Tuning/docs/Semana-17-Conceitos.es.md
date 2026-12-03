# Semana 17 — Instruction Dataset Engineering (JSONL)

**Fase 4: Parameter-Efficient Fine-Tuning (PEFT)** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Convertir datos corporativos en bruto en un instruction dataset de alta calidad, en JSONL con chat format y validación por schema. Es el trabajo que más determina el resultado de un fine-tuning.

## Por qué esto importa para un AI Architect

En la práctica, la mayor parte del esfuerzo de un proyecto de fine-tuning son los datos. Un modelo ajustado reproduce fielmente lo que hay en el dataset: labels inconsistentes, duplicados, PII y formatos rotos incluidos. Y el leakage entre train y test produce métricas excelentes que desaparecen en producción. Decidir **si** el fine-tuning es la herramienta correcta también es responsabilidad del arquitecto.

## Conceptos

### 1. Cuándo el fine-tuning es la herramienta correcta

> **En palabras simples.** El **fine-tuning** cambia el comportamiento del modelo: el estilo, el formato, la forma de ejecutar una tarea. No es la mejor manera de darle información nueva al modelo; para eso está el RAG. El orden sensato es probar primero un buen prompt, después ejemplos en el prompt, después RAG, y solo entonces fine-tuning, cuando el problema sea de comportamiento y haya ejemplos de calidad.

| Necesidad | Primera opción |
|---|---|
| El modelo no conoce los hechos de la empresa | RAG |
| El modelo los conoce, pero no sigue el formato, el tono o la tarea | Prompt engineering / few-shot; después fine-tuning |
| Prompt demasiado largo o caro por solicitud | Fine-tuning (incorpora la instrucción en los pesos) |
| La latencia y el costo exigen un modelo pequeño | Fine-tuning de un small model (distillation) |
| Comportamiento consistente en una tarea acotada y de alto volumen | Fine-tuning |
| Structured output confiable | Fine-tuning y/o constrained decoding |

El fine-tuning enseña **comportamiento**, no hechos actualizables. El orden recomendado de inversión: prompt → few-shot → RAG → fine-tuning. Cada escalón solo se justifica cuando se midió el anterior y no alcanzó.

> **En el mundo real.** El estudio [*Fine-Tuning or Retrieval?*](https://arxiv.org/abs/2312.05934) (Ovadia et al., Microsoft, 2023) comparó las dos formas de darles conocimiento nuevo a los LLMs, en temas como anatomía, astronomía y eventos recientes. El RAG superó de forma consistente al fine-tuning hecho con los mismos textos, tanto para conocimiento que el modelo ya había visto como para conocimiento inédito. La conclusión de los autores: para los hechos, buscar funciona mejor que entrenar.

### 2. Formatos de dataset

> **En palabras simples.** El dataset de fine-tuning es una colección de ejemplos del comportamiento deseado, en un formato estandarizado. Los dos más comunes son el de **instruction** (instrucción, entrada opcional y respuesta) y el de **chat** (lista de mensajes con roles: sistema, usuario, asistente). El formato tiene que ser el mismo que verá el modelo en uso.

**Chat format (messages)**, el estándar actual, en JSONL (un objeto JSON por línea):

```json
{"messages": [
  {"role": "system", "content": "Eres un clasificador de tickets..."},
  {"role": "user", "content": "No puedo entrar en SAP..."},
  {"role": "assistant", "content": "{\"categoria\": \"acesso\", \"prioridade\": \"alta\", ...}"}
]}
```

El chat template del tokenizer (Semana 9) convierte esto en el texto exacto que ve el modelo. Otros formatos que vas a encontrar: **Alpaca** (`instruction`, `input`, `output`), **ShareGPT** (`conversations` con `from`/`value`) y **completion** (`prompt`, `completion`). Todos se pueden convertir a messages.

Regla de oro: el formato de entrenamiento debe ser idéntico al de inference, incluido el system prompt. Entrenar con un system prompt e inferir con otro (o sin él) degrada el resultado.

Por qué JSONL y no un único JSON: es streamable, appendable, y una línea corrupta no invalida el archivo.

> **En el mundo real.** El dataset [**Alpaca**](https://crfm.stanford.edu/2023/03/13/alpaca.html) (Stanford, 2023) fijó el formato `instruction` / `input` / `output` con 52 mil ejemplos y se volvió el modelo de cientos de datasets posteriores. Las APIs de fine-tuning de OpenAI y la mayoría de las herramientas actuales usan, en cambio, archivos **JSONL** en los que cada línea contiene una lista `messages`, en el mismo formato que una llamada de chat. Convertir entre los dos es una de las primeras tareas de cualquier proyecto.

### 3. Las etapas del pipeline

> **En palabras simples.** Preparar datos es una secuencia de etapas: recolectar, limpiar, quitar duplicados, estandarizar el formato, filtrar los ejemplos malos, dividir en entrenamiento y prueba, y registrar lo que se hizo. Cada etapa descarta ejemplos, y conviene saber cuántos y por qué. El resultado del fine-tuning depende más de esta preparación que de cualquier ajuste del entrenamiento.

1. **Collection y audit:** de dónde vienen los datos, quién puede usarlos (licencia, consentimiento, política interna), qué PII contienen.
2. **Cleaning:** normalizar los espacios, el encoding (Unicode NFC/NFKC) y los labels; quitar vacíos y basura de plantillas.
3. **PII redaction:** enmascarar correos, teléfonos, documentos, nombres. Una regex cubre los patrones estructurados; los nombres y las direcciones piden NER (p. ej., Microsoft Presidio). Un modelo ajustado puede **memorizar y reproducir** datos personales del entrenamiento (training data extraction).
4. **Deduplication:** exacta (hash del texto normalizado) y **near-duplicate** (MinHash/LSH, o cosine entre embeddings por encima de un threshold).
5. **Schema validation:** cada target debe ser un objeto válido (Pydantic). Los ejemplos inválidos le enseñan al modelo a producir salidas inválidas.
6. **Split** train/validation/test: después de deduplicar, y sin leakage.
7. **Statistics:** class balance y distribución del token length.
8. **Dataset card:** origen, tratamiento, limitaciones, versión.

> **En el mundo real.** Poco después del lanzamiento de Alpaca, la comunidad notó problemas en el dataset original: respuestas vacías, instrucciones imposibles de cumplir (como comentar una imagen inexistente), cálculos equivocados y respuestas inventadas. Voluntarios publicaron [**alpaca-cleaned**](https://github.com/gururise/AlpacaDataCleaned), una versión corregida, y los modelos entrenados con ella pasaron a comportarse mejor. El episodio mostró que incluso un dataset famoso necesita limpieza.

### 4. Train/test leakage

> **En palabras simples.** El **leakage** ocurre cuando ejemplos del test, o versiones casi idénticas, también están en el entrenamiento. El modelo parece excelente porque ya vio las respuestas. En texto, el riesgo es alto: la misma pregunta aparece reformulada, el mismo documento genera varios ejemplos. La división debe hacerse por grupo (por documento, cliente o tema), después de quitar los duplicados.

Si el mismo ticket, o una variación mínima, aparece en los dos conjuntos, el test set mide memorización. Reglas:

- Deduplicar **antes** de dividir.
- **Group split:** agrupar por entidad (cliente, documento de origen, plantilla) y mantener el grupo entero en un solo conjunto (`GroupShuffleSplit`).
- **Temporal split** con datos fechados: entrenar con el pasado, probar con el futuro.
- Mantener un conjunto **out-of-distribution** escrito de otra forma, por otra persona (Semana 21).

El notebook muestra el problema: aun sin duplicados exactos, la mayoría de los ejemplos de test tiene un "casi gemelo" en el entrenamiento, generado con la misma plantilla.

> **En el mundo real.** El estudio [*Question and Answer Test-Train Overlap in Open-Domain Question Answering Datasets*](https://arxiv.org/abs/2008.02637) (Lewis et al., 2020) examinó tres benchmarks populares y encontró que del 60% al 70% de las respuestas del test también aparecían en el entrenamiento, y cerca del 30% de las preguntas del test tenían una paráfrasis casi idéntica en el entrenamiento. En los casos sin superposición, el desempeño de los modelos se desplomaba: buena parte de la nota venía de la memorización.

### 5. Quality over quantity

> **En palabras simples.** Pocos ejemplos excelentes enseñan más que muchos ejemplos mediocres. El modelo imita lo que ve: si parte de los datos tiene respuestas descuidadas, aprende descuido. Mil ejemplos revisados, variados y consistentes suelen superar a cien mil recolectados sin criterio. El tiempo dedicado a leer y corregir los datos es la inversión más rentable del proyecto.

Unos cientos a pocos miles de ejemplos limpios y consistentes suelen superar a decenas de miles ruidosos. Señales de problema:

- **Label inconsistency:** dos personas etiquetarían el mismo ejemplo de formas distintas. Mide el inter-annotator agreement en una muestra y escribe annotation guidelines.
- **Unsupported targets:** el target contiene información que no está en el input. Eso le enseña al modelo a inventar.
- **Class imbalance:** una clase domina y el modelo aprende a predecirla siempre.
- **Low diversity:** todos los ejemplos siguen el mismo patrón de frase; el modelo aprende el patrón, no la tarea.
- **Formato inconsistente** del target (a veces JSON con espacios, a veces sin ellos; claves en orden variable).

Órdenes de magnitud: clasificación y extracción simples, de 200 a 1.000 ejemplos; cambio de estilo o de formato, de 500 a 2.000; tareas complejas de dominio, algunos miles. Más importante que el número es cubrir los casos difíciles y los de borde.

> **En el mundo real.** El paper **LIMA** ([*Less Is More for Alignment*](https://arxiv.org/abs/2305.11206), Zhou et al., Meta, 2023) hizo el fine-tuning de un modelo LLaMA de 65 mil millones de parámetros con solo **1.000** pares de pregunta y respuesta, elegidos y escritos con cuidado. En la evaluación humana, las respuestas del modelo se consideraron equivalentes o preferibles a las de GPT-4 en el 43% de los casos. Duplicar la cantidad de datos sin aumentar la diversidad y la calidad no mejoró el resultado.

### 6. Token length

> **En palabras simples.** Cada ejemplo tiene una longitud en tokens, y el entrenamiento trabaja con un límite. Los ejemplos más largos que el límite se cortan, y el corte suele afectar justo el final, donde está la respuesta. Antes de entrenar, se mide la distribución de las longitudes y se elige un límite que cubra casi todos los ejemplos sin desperdiciar memoria.

El `max_length` define la memoria (crece con `T²` en la attention) y el tiempo de entrenamiento. Mira la distribución con el **tokenizer del modelo objetivo**: si el p99 es de 256 tokens, entrenar con `max_length=2048` desperdicia recursos; si el 20% de los ejemplos se trunca, el modelo aprende respuestas cortadas, y puede no ver nunca el EOS token.

En el notebook estimamos con `caracteres / 3,5` para no depender de una descarga; en un proyecto real, tokeniza de verdad.

> **En el mundo real.** El script de [**Alpaca-LoRA**](https://github.com/tloen/alpaca-lora), uno de los repositorios de fine-tuning más copiados de 2023, venía con `cutoff_len=256` por defecto, adecuado para los ejemplos cortos de Alpaca. Mucha gente reutilizó el script con datos propios más largos, sin cambiar el valor, y entrenó modelos con las respuestas cortadas a la mitad. El síntoma típico era un modelo que dejaba de responder a mitad de la frase.

### 7. Structured targets

> **En palabras simples.** Cuando la salida del modelo la va a leer un programa, tiene que seguir un formato exacto, como **JSON** con campos definidos. En el dataset, eso significa respuestas siempre en el mismo formato, validadas con un **schema** antes del entrenamiento. Un solo ejemplo fuera del patrón le enseña al modelo que el patrón es opcional.

Cuando el output es JSON:

- Serializa siempre de la misma forma (mismo orden de claves, mismo espaciado). `model_dump_json()` de Pydantic lo garantiza.
- Usa valores enumerados (`Literal`) en lugar de texto libre para las categorías.
- Valida el 100% de los targets antes de entrenar.
- El mismo schema se usará en la evaluación (Semana 21) y lo usará el consumidor del output (Semana 26).

> **En el mundo real.** Al lanzar la función [**Structured Outputs**](https://openai.com/index/introducing-structured-outputs-in-the-api/) (agosto de 2024), OpenAI publicó una evaluación con schemas JSON complejos: `gpt-4-0613` producía salidas conformes en menos del 40% de los casos; un modelo más nuevo, entrenado para seguir schemas, llegaba al 93%; y solo la combinación con **constrained decoding** alcanzaba el 100%. El entrenamiento mejora mucho la adherencia al formato, pero la garantía viene de la restricción en la generación.

### 8. Synthetic data y distillation

> **En palabras simples.** Los **synthetic data** son ejemplos de entrenamiento escritos por un modelo en lugar de personas. Un modelo grande genera preguntas y respuestas, y se entrena un modelo pequeño con ellas: eso es **distillation**. Es rápido y barato, pero se heredan los errores y el estilo del modelo profesor, y por eso el material generado hay que filtrarlo y revisarlo por muestreo.

Los LLMs más grandes pueden generar o ampliar datasets: un **teacher model** etiqueta datos reales sin etiquetar, o genera ejemplos a partir de seeds, y un **student model** pequeño se entrena con ellos. Funciona y hoy es una práctica común. Cuidados:

- Revisa muestras a mano; filtra con un judge o con reglas.
- Mide la diversidad (los ejemplos sintéticos tienden a parecerse entre sí).
- No evalúes con datos generados por el mismo proceso del entrenamiento: el test set debe ser real.
- Revisa los términos de uso del teacher model en cuanto a entrenar otros modelos con sus outputs.

> **En el mundo real.** El método **Self-Instruct** ([Wang et al., 2022](https://arxiv.org/abs/2212.10560)) partió de 175 tareas escritas por personas y usó un LLM para generar decenas de miles de instrucciones y respuestas nuevas, filtrando las repetidas. Alpaca aplicó la misma idea con un modelo de OpenAI y produjo sus 52 mil ejemplos por menos de 500 dólares. Los propios autores de Self-Instruct estimaron, por muestreo, que cerca de la mitad de los ejemplos generados tenía algún defecto.

### 9. Versioning

> **En palabras simples.** Un dataset cambia a lo largo del proyecto: los ejemplos se corrigen, se agregan, se quitan. El **versioning** es registrar cada versión de forma que se sepa exactamente con qué datos se entrenó cada modelo. Sin eso, no se puede reproducir un resultado ni explicar por qué el modelo nuevo se comporta distinto del anterior.

El dataset es código: versiónalo (DVC, Hugging Face Datasets con revisions, Delta Lake, o al menos un hash del archivo). Registra la versión del dataset en cada training run (Semana 24). Sin eso, no se puede explicar por qué el modelo de marzo se comporta distinto del de febrero.

> **En el mundo real.** En el **Hugging Face Hub**, [cada dataset es un repositorio Git](https://huggingface.co/docs/datasets/loading): todo cambio genera un commit con un identificador único, y `load_dataset(..., revision="<hash>")` carga exactamente esa versión. El caso de Alpaca ilustra la utilidad: existen la versión original y varias versiones limpias, con resultados distintos, y un model card que dice solo *entrenado con Alpaca* no permite saber cuál se usó.

## Errores comunes

- Hacer fine-tuning para "enseñar hechos" que cambian cada semana.
- Dividir antes de deduplicar.
- Un system prompt de entrenamiento distinto del de producción.
- Targets con formato inconsistente.
- Estimar el token length con otro tokenizer.
- No quitar la PII y descubrir después que el modelo la reproduce.
- Evaluar el modelo con datos sintéticos del mismo generador.

## Lecturas y videos (fin de semana)

- Documentación de `transformers`: *Chat templates* (sección sobre el uso en el entrenamiento).
- Documentación de Pydantic: *Models*, *Fields* y *Validators*.
- Gebru et al., *Datasheets for Datasets* (lee la lista de preguntas) y los *Dataset Cards* del Hugging Face Hub.
- OpenAI o Anthropic, guías de *fine-tuning best practices / data preparation*: las recomendaciones de formato, volumen y calidad se transfieren a los modelos abiertos.
- Carlini et al., *Extracting Training Data from Large Language Models* (abstract), sobre memorización.
- Northcutt et al., *Pervasive Label Errors in Test Sets Destabilize Machine Learning Benchmarks* (abstract), sobre label noise.
- Opcional: documentación de Microsoft Presidio (PII detection).

## Preguntas de autoevaluación

1. Un stakeholder pide fine-tuning para que el modelo "sepa los precios actuales". ¿Qué le respondes?
2. ¿Por qué deduplicar antes de dividir en train y test? ¿Qué es un group split?
3. ¿Qué riesgo tiene no hacer PII redaction en los datos de entrenamiento?
4. ¿Cómo eliges el `max_length` del entrenamiento?
5. ¿Por qué la serialización del target JSON tiene que ser consistente?
6. ¿Qué cuidados hay que tener al usar synthetic data generados por un teacher model?

## Preguntas del entrevistador

1. Tu equipo recolectó 100 mil logs reales de atención para hacer fine-tuning, pero el modelo ajustado empeoró respecto del modelo base. ¿Cómo auditas la calidad, la deduplicación, el balance de instrucciones y la fuga entrenamiento/prueba en ese dataset JSONL antes de empezar a entrenar?

## Entregable de la semana

Notebook resuelto, los archivos `train.jsonl`, `val.jsonl`, `test.jsonl` y un `DATASET_CARD.md` breve.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_17_exercicio.es.ipynb) · [`semana_17_exercicio.es.ipynb`](../notebooks/semana_17_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_17_gabarito.es.ipynb) · [`semana_17_gabarito.es.ipynb`](../notebooks/semana_17_gabarito.es.ipynb) |

[← Semana 16](/03-Phase-3-Advanced-RAG/docs/Semana-16-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 18 →](/04-Phase-4-Fine-Tuning/docs/Semana-18-Conceitos.es.md)
