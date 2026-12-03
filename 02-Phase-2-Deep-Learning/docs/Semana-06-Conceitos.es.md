# Semana 6 — Tokenization, Embeddings y un Bigram Language Model

**Fase 2: Deep Learning y el Ecosistema Hugging Face** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender cómo el texto se convierte en números (tokenization), cómo los números se convierten en vectores con significado (embeddings) y qué significa "language model": una función que predice el next token. Entrenarás el language model más simple posible, un bigram model, y medirás su calidad con cross-entropy y perplexity.

## Por qué esto importa para un AI Architect

El costo, la latencia y la context window de un LLM se miden en tokens, no en palabras. Los embeddings son la materia prima del RAG. Y la loss que vas a minimizar aquí, next-token cross-entropy, es literalmente la misma del pre-training y del fine-tuning de cualquier LLM. Entender este objetivo explica tanto la fluidez como la hallucination: el modelo se entrena para producir la continuación **plausible**, no la verdadera.

## Conceptos

### 1. Tokenization

> **En palabras simples.** **Tokenization** es cortar el texto en pedazos que el modelo conoce y cambiar cada pedazo por un número. Los pedazos (**tokens**) no son letras ni palabras enteras: son fragmentos frecuentes. Las palabras comunes se convierten en un solo token; las raras se arman con varios, como piezas de construcción. El modelo nunca ve letras, solo la secuencia de números. Por tokens se mide el tamaño de un texto, el límite de memoria del modelo y el precio que se cobra.

| Granularidad | Vocabulary size | Secuencias | Problema |
|---|---|---|---|
| Character-level | ~100 | Muy largas | Cada token lleva poco sentido |
| Word-level | Enorme y abierto | Cortas | Out-of-vocabulary (OOV) |
| **Subword** (BPE, WordPiece, SentencePiece/Unigram) | 30 mil a 250 mil | Medias | Es el estándar de los LLMs |

**Byte-Pair Encoding (BPE)** empieza con caracteres (o bytes) y fusiona repetidamente el par adyacente más frecuente en el corpus de entrenamiento, hasta alcanzar el vocabulary size deseado. Las palabras comunes se convierten en un token; las raras, en pedazos. El byte-level BPE (de GPT-2 en adelante) garantiza que cualquier string sea representable, sin token `<unk>`.

**WordPiece** (BERT) es parecido, con un criterio de fusión basado en likelihood y el marcador `##` para la continuación. **SentencePiece** trata el espacio como un carácter (`▁`) y no depende de una pretokenización por palabras, lo que ayuda en idiomas sin espacios.

Consecuencias prácticas:

- Regla práctica en inglés: 1 token ≈ 4 caracteres ≈ 0,75 palabras. En español la proporción es peor (más tokens por palabra), porque la mayoría de los tokenizers se entrenó con predominio del inglés. Eso entra en la cuenta del costo y de la context window.
- El tokenizer es parte del modelo. Usar un tokenizer distinto del usado en el entrenamiento produce basura.
- La aritmética, contar letras y manipular strings son difíciles para los LLMs en parte porque el modelo no ve caracteres, ve tokens.

**Special tokens:** `<bos>`/`<s>` (begin of sequence), `<eos>`/`</s>` (end of sequence), `<pad>`, y los marcadores de rol de los chat templates. El modelo solo aprende a dejar de generar si vio `<eos>` en el entrenamiento (Semana 19).

Esta semana usamos character-level para mantener todo visible.

> **En el mundo real.** **GPT-2** usa un vocabulario de 50.257 tokens, creado con **Byte-Pair Encoding** a partir de su corpus de entrenamiento. La [regla práctica divulgada por OpenAI](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens) para el inglés es que 1 token equivale a unos 4 caracteres, o 100 tokens a unas 75 palabras. En español la cuenta empeora, porque el vocabulario se armó con predominio del inglés: la misma frase traducida suele consumir más tokens. Se puede verificar con la biblioteca `tiktoken`.

### 2. Embedding: una lookup table entrenable

> **En palabras simples.** Un **embedding** es un diccionario en el que la definición de cada token no es un texto, sino una lista de números. Al principio esas listas se sortean. Durante el entrenamiento, el modelo va ajustando cada lista de modo que los tokens usados en situaciones parecidas terminen con listas parecidas. El significado no se programa: aparece porque ayuda a predecir la palabra siguiente.

`nn.Embedding(V, d)` es una matriz `V × d`. Pasarle el token de índice `i` devuelve la fila `i`. Matemáticamente equivale a multiplicar un vector one-hot por la matriz (conexión directa con la Semana 1), sin desperdiciar memoria ni tiempo.

Las filas empiezan aleatorias. El entrenamiento las mueve de modo que los tokens usados en contextos parecidos queden cerca: es la **distributional hypothesis** ("you shall know a word by the company it keeps"). Nadie etiqueta el significado; surge de la tarea de predecir el siguiente token.

Atención a la distinción que será importante en la Fase 3: la embedding table de un LLM produce **static token embeddings** (un vector por token, independiente del contexto). Los vectores que se usan en RAG son **contextual sentence embeddings**, la salida de un encoder entero después de varias layers de attention.

> **En el mundo real.** En [**GPT-2 small**](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf), la tabla de embeddings tiene 50.257 filas (una por token) y 768 columnas: unos **38,6 millones** de números, casi un tercio de los 124 millones de parámetros del modelo. Cada vez que escribes un prompt, el primer paso es una simple consulta a esa tabla, token por token. La misma tabla se reutiliza al final del modelo para convertir el resultado de vuelta en tokens.

### 3. Language model

> **En palabras simples.** Un **language model** es un sistema que, dado el inicio de un texto, calcula la probabilidad de cada palabra posible a continuación. Es el autocompletado del celular llevado al extremo. Para escribir un texto largo, repite la operación: predice una palabra, la agrega al texto, predice la siguiente. Todo chatbot actual es, por debajo, esa máquina de predecir la continuación.

Dado un contexto, producir una distribución de probabilidad sobre el next token. Por la chain rule de la probabilidad, la probabilidad de una secuencia se factoriza en:

`P(x₁ … x_T) = Π P(xₜ | x₁ … xₜ₋₁)`

Un modelo que hace esto es **autoregressive**. El **bigram model** aproxima usando solo el token anterior: `P(xₜ | xₜ₋₁)`. Un GPT usa todos los anteriores, vía attention. La arquitectura cambia; el objetivo es el mismo.

> **En el mundo real.** El [**Smart Compose**](https://arxiv.org/abs/1906.00080) de Gmail, lanzado en 2018, es un language model que sugiere el final de la frase mientras escribes. Google informó que la función ahorra a los usuarios escribir más de mil millones de caracteres por semana. El desafío de ingeniería descrito por el equipo no fue solo la calidad: la sugerencia tiene que aparecer en menos de 100 milisegundos, o llega después de que la persona ya escribió la palabra.

### 4. Loss y perplexity

> **En palabras simples.** La **loss** de un language model mide la sorpresa: cuánto, en promedio, se sorprende el modelo con la palabra que realmente viene después. La **perplexity** traduce eso a algo más intuitivo: entre cuántas opciones duda el modelo en cada palabra. Una perplexity de 100 significa dudar entre cien alternativas; de 10, entre diez. Cuanto más baja, mejor conoce el modelo la lengua.

- **Cross-entropy:** `−log P(token correcto)`, en promedio sobre todas las posiciones. Se mide en nats (log natural).
- **Sanity check:** un modelo que adivina de forma uniforme entre `V` tokens tiene loss `ln(V)`. Para 65 caracteres, 4,17.
- **Perplexity** = `exp(loss)`. Se lee como "entre cuántas opciones igualmente probables duda el modelo, en promedio". Loss 1,5 → perplexity 4,5.

La perplexity solo es comparable entre modelos con el **mismo tokenizer** y el mismo dataset de evaluación. Un modelo con tokens más grandes tendrá una perplexity por token más alta sin ser peor.

> **En el mundo real.** El [paper de **GPT-2**](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) (2019) usó la perplexity para mostrar que el modelo generalizaba: sin ningún entrenamiento específico, superó el mejor resultado publicado hasta entonces en varios benchmarks clásicos de modelado de lenguaje. En Penn Treebank, por ejemplo, la perplexity bajó del rango de 47 al de 35. Fue una de las primeras señales de que un único modelo grande, entrenado con texto genérico, podía superar a modelos hechos a medida.

### 5. El formato de los datos de entrenamiento

> **En palabras simples.** Para enseñarle a un language model no hace falta que nadie etiquete nada: el propio texto es el solucionario. Se toma un fragmento, se esconde la continuación y se le pide al modelo que la adivine, una palabra por vez. Cada fragmento de mil palabras rinde mil ejercicios de "¿cuál es la siguiente?". Por eso se puede entrenar con cantidades de texto que ningún equipo podría etiquetar a mano.

De un texto largo se sortean ventanas de `T` tokens (`block_size` o context length). La entrada es `x = tokens[i : i+T]` y el target es la misma ventana desplazada una posición, `y = tokens[i+1 : i+T+1]`. Cada ventana genera `T` ejemplos de entrenamiento de una vez: predecir el token 2 a partir del 1, el 3 a partir del 1–2, y así sucesivamente. Esto se llama **teacher forcing**: en el entrenamiento el modelo siempre recibe el contexto correcto, no sus propias predicciones.

Shapes: `x` e `y` son `(B, T)`; los logits son `(B, T, V)`. Para `F.cross_entropy`, se aplanan a `(B·T, V)` y `(B·T,)`.

> **En el mundo real.** **GPT-2** se entrenó con [WebText](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf), unos 8 millones de páginas (40 GB de texto) recolectadas a partir de enlaces bien valorados en Reddit, en ventanas de hasta 1.024 tokens. Ningún humano anotó ese material: la tarea "predice el siguiente token" extrae el ejercicio del propio texto. Esta forma de aprender, llamada **self-supervised learning**, es lo que hizo viable entrenar con internet entera.

### 6. Generation: decoding autorregresivo

> **En palabras simples.** A la hora de escribir, el modelo tiene una lista de candidatos con sus probabilidades y tiene que elegir uno. Elegir siempre el más probable da un texto correcto y repetitivo. Sortear según las probabilidades da variedad. La **temperature** es la perilla que regula ese sorteo: baja, el modelo es conservador y predecible; alta, es creativo y se equivoca más.

Predecir → elegir un token → agregarlo al contexto → repetir.

- **Greedy:** siempre el `argmax`. Determinista, tiende a la repetición.
- **Sampling con temperature:** divide los logits por `T` antes del softmax. `T < 1` concentra la distribución (texto conservador); `T > 1` la aplana (texto creativo y más propenso a errores); `T → 0` equivale a greedy.
- **Top-k** y **top-p (nucleus):** restringen el sampling a los tokens más probables (Semana 9).

`torch.multinomial(probs, 1)` sortea un índice según las probabilidades.

> **En el mundo real.** En las APIs comerciales de LLM, la `temperature` es un parámetro expuesto al desarrollador, normalmente entre 0 y 2. La práctica consolidada es usar valores cercanos a cero cuando la respuesta debe ser reproducible (extracción de datos, clasificación, generación de código, evaluación automática) y valores más altos para brainstorming y escritura creativa. Muchos problemas de "el modelo responde distinto cada vez" en producción se resuelven ajustando ese único número.

### 7. Lo que aprende la tabla del bigram

> **En palabras simples.** El **bigram model** es el language model más simple que existe: para predecir la siguiente letra, mira solo la letra actual. Una vez entrenado, es una tabla de "qué suele venir después de qué": después de `q` viene `u`. Acierta combinaciones cortas y no consigue formar una frase, porque no recuerda nada más allá de la última letra. Es el punto de partida para entender por qué los modelos necesitan más contexto.

La matriz `V × V` entrenada converge a las frecuencias condicionales del corpus: la fila del token `q` concentra la probabilidad en `u`. Es el mismo resultado que se obtendría contando pares y normalizando; el entrenamiento por gradiente es solo otra forma de llegar ahí. La ventaja es que el enfoque por gradiente escala a modelos en los que contar es imposible.

El límite del bigram es el contexto de un token: no tiene cómo mantener la concordancia, cerrar comillas o recordar el tema. Extender el contexto contando (n-grams) explota combinatoriamente. La solución es la attention, la semana que viene.

> **En el mundo real.** La serie [*makemore*](https://github.com/karpathy/makemore), de Andrej Karpathy, entrena exactamente este modelo con un archivo de unos 32 mil nombres propios en inglés y genera nombres nuevos que suenan plausibles. El ejercicio muestra que la tabla aprendida por gradient descent es prácticamente idéntica a la obtenida simplemente **contando** los pares de letras del archivo. A partir de ahí, la serie va agregando contexto paso a paso hasta llegar al Transformer, el mismo camino de esta fase.

## Errores comunes

- Tokenizar con un tokenizer y ejecutar con el modelo de otro.
- Olvidar el desplazamiento de una posición entre `x` e `y` (el modelo aprende a copiar la entrada y la loss llega a cero).
- Comparar perplexity entre modelos con tokenizers distintos.
- Estimar el costo de una API contando palabras en lugar de tokens.
- Dividir train/validation barajando caracteres o ventanas superpuestas: se filtra información. Divide por posición en el texto.

## Lecturas y videos (fin de semana)

- Andrej Karpathy, *The spelled-out intro to language modeling: building makemore* (Part 1, bigrams). El notebook de esta semana sigue la misma línea.
- Hugging Face *LLM Course*, capítulo *The 🤗 Tokenizers library*: secciones *Byte-Pair Encoding tokenization*, *WordPiece tokenization* y *Unigram tokenization*.
- Andrej Karpathy, *Let's build the GPT Tokenizer*.
- Jay Alammar, *The Illustrated Word2vec*.
- Opcional: Bengio et al., *A Neural Probabilistic Language Model* (2003), el artículo que introdujo los embeddings aprendidos para language modeling.
- Herramienta: el *Tokenizer Playground* de Hugging Face o `tiktoken`, para ver cómo se parten las frases en español.

## Preguntas de autoevaluación

1. ¿Por qué `nn.Embedding` es equivalente a un one-hot seguido de una layer lineal sin bias?
2. Vocabulario de 65 caracteres. ¿Cuál es la loss esperada antes del entrenamiento? ¿Y la perplexity?
3. ¿Qué hace la temperature con la distribución de probabilidad? ¿Qué pasa con `T → 0`?
4. ¿Por qué un bigram model nunca va a escribir una frase coherente, por mucho que entrene?
5. ¿Cuál es la diferencia entre el token embedding de un LLM y el sentence embedding que se usa en RAG?
6. ¿Por qué un texto en español cuesta más tokens que su equivalente en inglés?

## Preguntas del entrevistador

1. ¿Por qué el mismo prompt en español consume bastantes más tokens —y cuesta más y es más lento— en un modelo entrenado mayoritariamente en inglés? ¿Cómo impacta el comportamiento del tokenizer (BPE) en el contexto, la latencia y la calidad en dominios técnicos?

## Entregable de la semana

Notebook resuelto y muestras generadas con tres temperatures, con una frase que las compare.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_06_exercicio.es.ipynb) · [`semana_06_exercicio.es.ipynb`](../notebooks/semana_06_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_06_gabarito.es.ipynb) · [`semana_06_gabarito.es.ipynb`](../notebooks/semana_06_gabarito.es.ipynb) |

[← Semana 5](/02-Phase-2-Deep-Learning/docs/Semana-05-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 7 →](/02-Phase-2-Deep-Learning/docs/Semana-07-Conceitos.es.md)
