# Semana 9 — Hugging Face por Dentro: Tokenizers, Hidden States y Generation

**Fase 2: Deep Learning y el Ecosistema Hugging Face** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Abrir la caja de la biblioteca `transformers`: cargar un model y un tokenizer locales, inspeccionar tokens, hidden states y logits, y reproducir a mano lo que hace `generate()`. También vas a extraer sentence embeddings de un encoder con mean pooling, la pieza que alimenta toda la Fase 3.

## Por qué esto importa para un AI Architect

Quien solo conoce los LLMs a través de una API no puede diagnosticar un truncation silencioso, padding del lado equivocado, un chat template ausente o un out-of-memory en la GPU. Esos son los defectos reales en producción con open-weight models, y ninguno de ellos lanza una excepción: el modelo simplemente responde peor.

## Conceptos

### 1. El trío: config, tokenizer, model

> **En palabras simples.** Un modelo publicado viene en tres partes. El **config** es el plano: describe las medidas de la arquitectura. El **tokenizer** es el traductor entre texto y números. Los **weights** son los miles de millones de valores aprendidos en el entrenamiento. Las tres tienen que ser del mismo modelo, como llave, cerradura y puerta. La biblioteca `transformers` descarga y arma todo a partir del nombre del modelo.

Un repositorio en el Hugging Face Hub contiene:

- `config.json`: la arquitectura (las dimensiones que estimaste en la Semana 8).
- `tokenizer.json`, `tokenizer_config.json`, `special_tokens_map.json`: texto ↔ IDs, special tokens, chat template.
- `model.safetensors`: los pesos. `safetensors` es un formato seguro (no ejecuta código, a diferencia de pickle) y mapeable en memoria.
- `generation_config.json`: valores por defecto de `generate()` (temperature, top_p, EOS).

Las clases `Auto*` leen el config e instancian la arquitectura correcta:

| Clase | Salida | Uso |
|---|---|---|
| `AutoModel` | Hidden states | Embeddings |
| `AutoModelForCausalLM` | Logits del next token | Generación |
| `AutoModelForSequenceClassification` | Logits por clase | Clasificación, reranking, NLI |
| `AutoModelForTokenClassification` | Logits por token | NER |

`from_pretrained` descarga a una caché local (`~/.cache/huggingface`). Argumentos que usarás siempre: `torch_dtype` (o `dtype`), `device_map="auto"` (distribuye las layers entre GPU y CPU vía `accelerate`), `quantization_config` (Semana 20). Algunos modelos son **gated** y exigen aceptar la licencia y un access token; los de esta ruta no.

> **En el mundo real.** En el **Hugging Face Hub**, [la página](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct) de `Qwen/Qwen2.5-0.5B-Instruct`, usado en esta ruta, muestra exactamente esos archivos. El `config.json` indica `hidden_size: 896`, `num_hidden_layers: 24` y `vocab_size: 151936`; el `model.safetensors` pesa cerca de 1 GB. Una línea, `AutoModelForCausalLM.from_pretrained(...)`, lee el plano, construye la arquitectura y la llena con los pesos. El mismo comando funciona para cualquiera de los modelos del Hub.

### 2. Lo que devuelve el tokenizer

> **En palabras simples.** El tokenizer devuelve dos listas. La primera son los números de los tokens (`input_ids`). La segunda (`attention_mask`) marca qué posiciones son texto real y cuáles son relleno (**padding**), agregado para que todos los textos de un lote tengan la misma longitud. Los textos demasiado largos se cortan (**truncation**) sin aviso: el modelo ni se entera de que había más.

`tokenizer(texts, padding=True, truncation=True, max_length=..., return_tensors="pt")` devuelve un `BatchEncoding` con:

- `input_ids`: los token IDs, shape `(B, T)`.
- `attention_mask`: 1 = token real, 0 = padding.

**Padding side:**

- **Encoders:** padding a la derecha.
- **Decoders en generación:** padding a la **izquierda** (`tokenizer.padding_side = "left"`). El modelo genera a partir de la última posición; si es un `<pad>`, la continuación sale degradada, sin ningún error.

Muchos decoders no tienen `pad_token`; la convención es `tokenizer.pad_token = tokenizer.eos_token`.

**Truncation:** el texto más allá de `max_length` (o del `model_max_length`) se corta. En los embedding models, eso significa que el final de un documento largo simplemente no entra en el vector.

**Special tokens:** `tokenizer(text)` agrega BOS/CLS/SEP según el modelo (`add_special_tokens=True`). Al tokenizar un prompt ya formateado por un chat template, usa `add_special_tokens=False` para no duplicar el BOS.

> **En el mundo real.** **BERT** acepta como máximo 512 tokens. En aplicaciones reales con documentos largos (contratos, historias clínicas, artículos), todo lo que pasa de ese límite lo descarta el tokenizer por defecto, y el modelo clasifica o indexa el documento basándose solo en el inicio. Es una fuente clásica de malos resultados que nadie nota, porque no aparece ningún error. Por eso los sistemas de búsqueda dividen antes los documentos en fragmentos (Semana 13).

### 3. Model outputs

> **En palabras simples.** Además de la respuesta final, el modelo puede entregar lo que "pensó" en cada piso: los **hidden states**, la representación del texto al salir de cada bloque. Los primeros pisos captan aspectos más superficiales, como la categoría gramatical; los últimos, el significado y la tarea. Mirar esos estados intermedios es como ver los borradores de quien está resolviendo un problema.

Los modelos devuelven un objeto con campos con nombre:

- `logits`: `(B, T, V)` en un causal LM.
- `hidden_states` (con `output_hidden_states=True`): tupla de `N + 1` tensors `(B, T, d)`: la salida de los embeddings y la de cada block.
- `attentions` (con `output_attentions=True`): los attention weights por layer.
- `past_key_values`: el KV cache.
- `loss`: cuando se pasan `labels`.

Las layers inferiores codifican más sintaxis y forma; las superiores, más semántica y la tarea. El último hidden state es el que alimenta el LM head.

> **En el mundo real.** El estudio [*BERT Rediscovers the Classical NLP Pipeline*](https://arxiv.org/abs/1905.05950) (Tenney, Das y Pavlick, Google, 2019) midió en qué capa de BERT aparece cada tipo de información lingüística. El resultado sigue el orden de los antiguos sistemas hechos a mano: primero las categorías de palabras, después la estructura sintáctica, después los roles semánticos y la correferencia. El modelo reconstruyó por su cuenta las etapas que los lingüistas computacionales programaban una por una.

### 4. De hidden states a sentence embedding

> **En palabras simples.** El modelo produce un vector por cada token, pero para comparar frases hace falta un vector por frase. El **pooling** es la forma de resumir: la más común, **mean pooling**, promedia los vectores de todos los tokens, ignorando el relleno. El resultado es la "dirección" de la frase entera en el mapa de significados.

Un encoder devuelve un vector por token. Para tener un vector por frase:

- **Mean pooling:** media de los vectores de los tokens reales. La `attention_mask` es indispensable: sin ella, el padding entra en la media y el embedding de una frase cambia según el tamaño del batch.

  ```python
  mask = attention_mask.unsqueeze(-1).float()
  emb = (last_hidden_state * mask).sum(1) / mask.sum(1)
  ```
- **CLS pooling:** el vector del primer token (`[CLS]`).
- **Last-token pooling:** el vector del último token, usado en embedding models basados en decoders.

El método correcto es el que se usó en el entrenamiento del modelo; figura en el model card. Después, L2 normalization (Semana 2) y comparación por dot product. La biblioteca `sentence-transformers` envuelve todo esto en `model.encode()`.

> **En el mundo real.** El paper **Sentence-BERT** ([Reimers y Gurevych, 2019](https://arxiv.org/abs/1908.10084)) dio el ejemplo que convirtió la técnica en estándar. Para encontrar el par más parecido entre 10.000 frases, el BERT original necesita analizar cada par junto: unos 50 millones de comparaciones, o **65 horas** de procesamiento. Con un vector por frase, calculado una sola vez, la misma búsqueda tarda unos **5 segundos**. Esa diferencia es la que hace viable la búsqueda semántica.

### 5. Decoding strategies

> **En palabras simples.** Una **decoding strategy** es la regla para elegir la siguiente palabra a partir de las probabilidades calculadas por el modelo. **Greedy** toma siempre la más probable. **Top-k** sortea solo entre las `k` mejores. **Top-p** sortea entre las mejores que, juntas, suman cierta probabilidad. Cada regla cambia el carácter del texto: más seguro y repetitivo, o más variado y arriesgado.

| Estrategia | Cómo funciona | Cuándo usarla |
|---|---|---|
| Greedy (`do_sample=False`) | Siempre el token más probable | Extracción, JSON, tareas deterministas |
| Temperature | Divide los logits por `T` | Control general de la variabilidad |
| Top-k | Muestrea solo entre los `k` más probables | Corta la cola |
| Top-p (nucleus) | Muestrea del menor conjunto con probabilidad acumulada ≥ `p` | Estándar en chat |
| Beam search (`num_beams`) | Mantiene las `b` mejores secuencias | Traducción, resumen |
| `repetition_penalty` | Penaliza los tokens ya generados | Reduce los loops |

Top-p se adapta a la forma de la distribución (pocos candidatos cuando el modelo está seguro, muchos cuando no); top-k usa un número fijo. `temperature` solo tiene efecto con `do_sample=True`.

**Stopping:** `max_new_tokens` (límite de tokens generados), `eos_token_id` y stop strings. `max_length` incluye el prompt, lo que confunde; prefiere `max_new_tokens`.

`generate()` devuelve prompt + continuación. Para aislar la respuesta: `out[0, inputs["input_ids"].shape[1]:]`.

> **En el mundo real.** El paper [*The Curious Case of Neural Text Degeneration*](https://arxiv.org/abs/1904.09751) (Holtzman et al., 2019) mostró que elegir siempre la continuación más probable hace que GPT-2 entre en bucles, repitiendo la misma frase indefinidamente, y que sortear libremente produce texto incoherente. Los autores propusieron el **nucleus sampling** (top-p), que sortea solo en el núcleo de palabras probables. Es el método estándar de las interfaces de chat desde entonces.

### 6. Chat templates

> **En palabras simples.** Los modelos de conversación se entrenaron con un formato exacto de guion, con marcas que indican quién habla: sistema, usuario o asistente. El **chat template** es el molde que pone tu conversación en ese formato. Cada familia de modelos tiene el suyo. Si el molde está mal, el modelo recibe un texto en un formato que nunca vio y responde mal, sin dar error.

Los instruct models se entrenaron con marcadores de rol específicos (`system`, `user`, `assistant`). Cada familia tiene su formato (ChatML con `<|im_start|>`, el formato de Llama, el de Gemma). El template es un Jinja template guardado en el tokenizer:

```python
prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
```

`add_generation_prompt=True` agrega el encabezado del turno del assistant, señalando que le toca responder al modelo. Usar el template equivocado, o concatenar strings a mano, es una de las mayores causas de "el modelo abierto es malo".

> **En el mundo real.** **Llama 2** espera los mensajes entre los marcadores `[INST]` y `[/INST]`; los modelos con formato **ChatML**, como Qwen, usan `<|im_start|>` y `<|im_end|>`. En 2023, [Hugging Face empezó a guardar el template dentro del propio tokenizer](https://huggingface.co/blog/chat-templates) (`apply_chat_template`), y justificó el cambio con lo que llamó errores silenciosos: muchos reportes de "este modelo abierto es malo" eran, en realidad, prompts armados con el formato de otro modelo.

### 7. Precisión y memoria de la GPU

> **En palabras simples.** La memoria que ocupa un modelo es el número de parámetros multiplicado por el tamaño de cada uno. Guardar cada número con la mitad de precisión (16 bits en lugar de 32) reduce la memoria a la mitad, con una pérdida de calidad casi imperceptible. Es una cuenta simple que decide en qué equipo corre el modelo y cuánto cuesta mantenerlo en marcha.

Memoria de los pesos ≈ `parámetros × bytes por parámetro`:

| Precisión | Bytes | Modelo de 7B |
|---|---|---|
| `float32` | 4 | ~28 GB |
| `float16` / `bfloat16` | 2 | ~14 GB |
| 8-bit | 1 | ~7 GB |
| 4-bit | ~0,5 | ~4 a 5 GB |

A esto se suman las activations y el KV cache, que crecen con el batch size y el contexto. `model.get_memory_footprint()` informa el tamaño cargado.

> **En el mundo real.** [**Mistral 7B**](https://arxiv.org/abs/2310.06825) tiene unos 7,2 mil millones de parámetros. En 32 bits serían unos 29 GB; en 16 bits, la forma en que se distribuye, cerca de 14,5 GB, lo que cabe en una sola GPU de 16 GB. En 4 bits baja a unos 4 a 5 GB y corre en una laptop común. La misma cuenta, hecha antes de la compra, evita descubrir después que el modelo elegido no cabe en el hardware disponible.

### 8. `pipeline`

> **En palabras simples.** El `pipeline` es el modo automático de la biblioteca: indicas la tarea y el texto, y él se encarga de convertir el texto en números, ejecutar el modelo y traducir el resultado. Es excelente para experimentar en minutos. Para un sistema de verdad, se suele abrir el capó y controlar cada etapa, porque ahí se ajustan la velocidad, la memoria y la calidad.

`pipeline("text-generation", model=...)` es el atajo de alto nivel: tokeniza, ejecuta y decodifica. Es excelente para prototipos. En producción y en evaluación, trabajar directamente con el tokenizer y el model da control sobre el batching, el padding, el dtype y la memoria. La lista de tasks soportadas cambia entre versiones de la biblioteca.

> **En el mundo real.** `pipeline("sentiment-analysis")`, sin nada más, descarga por defecto `distilbert-base-uncased-finetuned-sst-2-english`, [un modelo entrenado con críticas de cine](https://huggingface.co/distilbert/distilbert-base-uncased-finetuned-sst-2-english) (dataset SST-2) con cerca de 91% de accuracy. En tres líneas de código se tiene un clasificador de sentimiento funcionando. El mismo ejemplo muestra el límite: es un modelo en inglés, de un dominio específico; aplicarlo a reseñas de clientes en español exige otro modelo o fine-tuning.

## Errores comunes

- Padding a la derecha en generación por batch con un decoder.
- Mean pooling sin `attention_mask`.
- Armar el prompt de un instruct model sin el chat template.
- Duplicar el BOS al tokenizar un prompt ya formateado.
- Usar `max_length` creyendo que es el límite de tokens generados.
- Ignorar el aviso de truncation e indexar documentos más largos que el `max_seq_length` del embedding model.
- Olvidar `model.eval()` y `torch.no_grad()` en inference.

## Lecturas y videos (fin de semana)

- Hugging Face *LLM Course*: capítulos *Transformer models* y *Using 🤗 Transformers* (*Behind the pipeline*, *Models*, *Tokenizers*, *Handling multiple sequences*).
- Documentación de `transformers`: *Generation strategies*; *Chat templates*; *Padding and truncation*.
- Jay Alammar, *The Illustrated BERT, ELMo, and co.*
- Reimers & Gurevych, *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks* (abstract y sección 3), para el origen del mean pooling en sentence embeddings.
- Holtzman et al., *The Curious Case of Neural Text Degeneration* (nucleus sampling): abstract y figuras.

## Preguntas de autoevaluación

1. ¿Para qué sirve la `attention_mask` en el mean pooling?
2. ¿Por qué los decoders usan left padding en la generación por batch?
3. ¿Cuánta memoria de GPU ocupan los pesos de un modelo de 3B de parámetros en fp16?
4. ¿Cuál es la diferencia entre top-k y top-p?
5. ¿Qué agrega `add_generation_prompt=True` y qué pasa sin él?
6. ¿Por qué `safetensors` reemplazó a los archivos `.bin` basados en pickle?

## Preguntas del entrevistador

1. Un asistente de soporte al cliente usa un LLM con `temperature=0.9` y `top_p=0.95` y está inventando políticas de reembolso, mientras que otro flujo de generación creativa quedó repetitivo con greedy decoding. ¿Cómo explicas la relación entre `logits`, `temperature`, `top-k` y `top-p`, y qué configuración recomiendas para cada caso?

## Entregable de la semana

Notebook resuelto y una tabla en `docs/` con el mismo prompt generado con cuatro configuraciones de decoding.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_09_exercicio.es.ipynb) · [`semana_09_exercicio.es.ipynb`](../notebooks/semana_09_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_09_gabarito.es.ipynb) · [`semana_09_gabarito.es.ipynb`](../notebooks/semana_09_gabarito.es.ipynb) |

[← Semana 8](/02-Phase-2-Deep-Learning/docs/Semana-08-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 10 →](/02-Phase-2-Deep-Learning/docs/Semana-10-Conceitos.es.md)
