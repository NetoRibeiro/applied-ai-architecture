# Semana 7 — Self-Attention desde Cero

**Fase 2: Deep Learning y el Ecosistema Hugging Face** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Implementar el mecanismo de attention del paper *Attention Is All You Need* línea por línea: scaled dot-product attention, causal mask, multi-head attention y positional encoding. Al final sabrás decir el shape de cada tensor dentro de una attention layer.

## Por qué esto importa para un AI Architect

La attention explica los límites prácticos de los LLMs: por qué el costo crece con el cuadrado del contexto, por qué existe un KV cache, por qué LoRA se aplica en `q_proj` y `v_proj`, por qué un modelo "pierde" información en el medio de un contexto largo y por qué encoders y decoders sirven para tareas distintas.

## Conceptos

### 1. El problema que resuelve la attention

> **En palabras simples.** Para entender una palabra, muchas veces hay que mirar otra que está lejos en la frase. Los modelos antiguos leían el texto en fila, pasando un resumen de palabra en palabra, y el comienzo se perdía antes de llegar al final. La **attention** permite que cada palabra consulte directamente a todas las demás y decida a cuáles prestar atención, sin intermediarios. Además de recordar mejor, esto puede calcularse de una sola vez, lo que aprovecha la GPU.

En el bigram model, cada token solo ve el anterior. Las RNNs y LSTMs ampliaron el contexto pasando un hidden state de token en token, pero con dos problemas: la información de los tokens lejanos se degrada en el camino, y el procesamiento es secuencial, sin paralelismo. La attention resuelve los dos: cada posición consulta **directamente** a todas las demás, en una única operación matricial paralelizable.

> **En el mundo real.** La attention nació en la traducción automática ([Bahdanau, Cho y Bengio, 2014](https://arxiv.org/abs/1409.0473)): los sistemas de la época comprimían la frase entera en un único vector y empeoraban mucho con frases largas. En 2016, **Google Translate** adoptó un sistema neuronal con attention ([GNMT](https://arxiv.org/abs/1609.08144)), y Google reportó una reducción del 55% al 85% en los errores de traducción en varios pares de idiomas respecto del sistema anterior, basado en frases.

### 2. Query, Key y Value

> **En palabras simples.** La attention funciona como una búsqueda. Cada palabra emite una pregunta (**query**: "¿qué estoy buscando?"), una etiqueta (**key**: "¿qué tengo para ofrecer?") y un contenido (**value**: "¿qué entrego si me eligen?"). Se compara la pregunta de una palabra con las etiquetas de todas las demás; las que coinciden más aportan más de su contenido. Es una biblioteca en la que todos los libros responden a la vez, cada uno en la medida en que es relevante.

Cada token genera tres vectores, mediante tres linear projections aprendidas (`W_Q`, `W_K`, `W_V`):

- **Query (q):** "¿qué estoy buscando?"
- **Key (k):** "¿qué ofrezco?"
- **Value (v):** "¿qué entrego si me eligen?"

La afinidad entre la posición `i` y la posición `j` es el dot product `qᵢ · kⱼ` (Semana 2). Es un soft lookup en un diccionario: en lugar de recuperar un único value por la key exacta, se recupera una media ponderada de todos los values, con pesos dados por la similitud entre la query y las keys. Es, literalmente, un vector search hecho dentro del modelo, en cada layer.

> **En el mundo real.** [El texto de Google que presentó el **Transformer** al público](https://research.google/blog/transformer-a-novel-neural-network-architecture-for-language-understanding/) (2017) usa la frase *"The animal didn't cross the street because it was too tired"*. Al procesar la palabra *it*, el modelo concentra la attention en *animal*. Si se cambia el final por *"because it was too wide"*, la attention de *it* pasa a *street*. Resolver a quién se refiere el pronombre es justo el tipo de problema en el que fallaban los traductores automáticos anteriores.

### 3. Scaled dot-product attention

> **En palabras simples.** La cuenta de la attention tiene tres pasos: medir la afinidad entre cada par de palabras (con un dot product), convertir las afinidades en pesos que suman 100% y hacer una media ponderada de los contenidos. Como cada palabra se compara con todas las demás, el trabajo crece con el **cuadrado** del tamaño del texto: un texto el doble de largo exige cuatro veces más cuentas.

`Attention(Q, K, V) = softmax(Q Kᵀ / √d_k) · V`

Paso a paso, con los shapes para un batch `B`, una secuencia `T` y una head dimension `d_k`:

1. `Q Kᵀ` → `(B, T, T)`: la matriz de attention scores. La fila `i` contiene la afinidad del token `i` con cada token `j`.
2. Dividir por `√d_k`: sin esto, la varianza del dot product crece con la dimensión, los scores se vuelven grandes, el softmax se satura en un único token y los gradientes quedan minúsculos.
3. `softmax` en cada fila → attention weights que suman 1.
4. Multiplicar por `V` → `(B, T, d_k)`: cada token recibe la media ponderada de los values.

**Complejidad:** `O(T²)` en tiempo y memoria. Duplicar el contexto cuadruplica la attention matrix. Es la razón de fondo de los límites de context window y del costo de los prompts largos.

> **En el mundo real.** **GPT-2** acepta 1.024 tokens: cada cabeza de attention arma una tabla de 1.024 × 1.024, cerca de un millón de afinidades. Un modelo con contexto de 128 mil tokens, calculado de la misma forma, necesitaría una tabla con más de 16 mil millones de entradas por cabeza, por capa. Ese crecimiento cuadrático explica por qué los contextos largos son caros y por qué existen técnicas como [**Flash Attention**](https://arxiv.org/abs/2205.14135), que evita guardar la tabla entera en memoria.

### 4. Self-attention, cross-attention y masks

> **En palabras simples.** Una **mask** es una venda en los ojos. Un modelo que genera texto no puede espiar las palabras futuras durante el entrenamiento, porque copiaría la respuesta; la **causal mask** garantiza que cada palabra solo vea las anteriores. Los modelos hechos para comprender un texto ya escrito no necesitan esa venda y miran hacia los dos lados. Esa es la diferencia de fondo entre un **decoder** (genera) y un **encoder** (comprende).

- **Self-attention:** Q, K y V vienen de la misma secuencia.
- **Cross-attention:** Q viene de una secuencia y K, V de otra (el decoder consultando al encoder en modelos de traducción; el texto consultando una imagen en modelos multimodales).

**Causal mask.** Un modelo generador no puede mirar el futuro, porque copiaría la respuesta durante el entrenamiento. Antes del softmax, las posiciones `j > i` reciben `−∞`, lo que anula sus pesos. La attention matrix queda lower-triangular. En PyTorch: `scores.masked_fill(mask == 0, float("-inf"))`.

**Padding mask.** En batches con secuencias de tamaños distintos, los tokens de padding también se enmascaran para que no reciban attention. Es la `attention_mask` que devuelve el tokenizer.

| | Encoder (BERT) | Decoder (GPT, Llama) |
|---|---|---|
| Mask | Solo padding: attention bidireccional | Causal + padding |
| Cada token ve | Pasado y futuro | Solo el pasado |
| Sirve para | Representar texto (embeddings, clasificación) | Generar texto |

> **En el mundo real.** [**BERT**](https://arxiv.org/abs/1810.04805) (2018) y [**GPT**](https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf) (2018) son casi la misma arquitectura con masks distintas. BERT se entrena escondiendo el 15% de las palabras de una frase y pidiendo al modelo que las adivine mirando el contexto de ambos lados; por eso es bueno para clasificar y buscar. GPT solo mira hacia atrás y se entrena para continuar el texto; por eso es bueno para escribir. Una única decisión de enmascaramiento separó las dos familias de modelos.

### 5. Multi-head attention

> **En palabras simples.** En lugar de una única attention, el modelo usa varias en paralelo, las **heads**. Cada una puede especializarse en un tipo de relación: una vincula el verbo con su objeto, otra el pronombre con aquello a lo que se refiere, otra presta atención a la palabra vecina. Es como tener varios lectores analizando la misma frase, cada uno con una pregunta distinta, y después juntar sus notas.

En lugar de una attention de dimensión `d`, se usan `h` attentions paralelas (heads), cada una de dimensión `d/h`, con sus propias proyecciones. Las salidas se concatenan y pasan por una proyección final (`o_proj`).

Cada head puede especializarse en un tipo de relación: sintaxis, coreference, posición relativa, copia de tokens. El costo total es prácticamente el mismo que el de una head grande.

En la implementación eficiente, una única layer lineal produce Q, K y V para todas las heads, y un `view` + `transpose` reorganiza `(B, T, d)` en `(B, h, T, d/h)`. `F.scaled_dot_product_attention` usa por debajo implementaciones optimizadas (Flash Attention cuando está disponible).

Nombres que verás en `named_modules()` de modelos reales: `q_proj`, `k_proj`, `v_proj`, `o_proj`. Esos son los `target_modules` de LoRA.

> **En el mundo real.** El estudio [*What Does BERT Look At?*](https://arxiv.org/abs/1906.04341) (Clark et al., Stanford, 2019) examinó las 144 attention heads de BERT y encontró especialistas: una head que vincula los verbos con sus objetos directos y otra que vincula los pronombres posesivos con el sustantivo correspondiente, con un acierto muy por encima del azar, sin que el modelo hubiera recibido nunca clases de gramática. Las funciones surgieron solas de la tarea de predecir palabras escondidas.

### 6. Positional information

> **En palabras simples.** La attention, por sí sola, trata la frase como una bolsa de palabras: no sabe cuál vino antes. "El perro mordió al hombre" y "el hombre mordió al perro" parecerían iguales. La **positional information** es un sello de posición que se agrega a cada palabra. Hay varias formas de sellar; la más usada hoy, **RoPE**, registra la distancia relativa entre las palabras, y no la posición absoluta.

La self-attention es **permutation-equivariant**: barajar los tokens de entrada solo baraja la salida. Sin información de posición, "el perro mordió al hombre" y "el hombre mordió al perro" serían indistinguibles. Soluciones:

- **Sinusoidal positional encoding** (paper original): senos y cosenos de distintas frecuencias sumados al token embedding. Sin parámetros; posiciones cercanas tienen vectores parecidos.
- **Learned absolute positions** (GPT-2, BERT): un `nn.Embedding(max_len, d)`. Simple, pero no extrapola más allá de `max_len`.
- **RoPE, Rotary Position Embedding** (Llama, Qwen, Gemma, Mistral): rota los vectores de query y key en un ángulo proporcional a la posición, de modo que el dot product dependa de la distancia **relativa** entre tokens. Es el estándar actual y generaliza mejor a contextos largos.
- **ALiBi** y relative position bias: suman un sesgo a los attention scores en función de la distancia.

> **En el mundo real.** **GPT-2** aprende un vector para cada posición, de 1 a 1.024. La consecuencia es un límite rígido: no existe un vector para la posición 1.025, y el modelo simplemente no puede leer más allá. Modelos como **Llama**, **Mistral** y **Qwen** adoptaron RoPE ([Su et al., 2021](https://arxiv.org/abs/2104.09864)), que codifica distancias relativas y se comporta mejor con textos largos, uno de los factores que hicieron posibles los contextos de decenas o cientos de miles de tokens.

### 7. Lo que la attention no hace sola

> **En palabras simples.** La attention mueve información entre las palabras, pero no la procesa a fondo: la junta y la redistribuye. El trabajo de transformar y de consultar el conocimiento guardado queda a cargo de otra pieza, que viene justo después, una pequeña red (**MLP**, o **feed-forward**) aplicada a cada palabra por separado. Una reúne los datos; la otra piensa sobre ellos.

La attention mueve información entre posiciones, pero es una operación esencialmente lineal sobre los values. El procesamiento no lineal de cada posición queda a cargo del feed-forward (MLP) que viene después. El bloque completo, con residual connections y normalization, es el tema de la Semana 8.

> **En el mundo real.** El estudio [*Locating and Editing Factual Associations in GPT*](https://arxiv.org/abs/2202.05262) (Meng et al., 2022), conocido como **ROME**, investigó dónde guarda el modelo hechos como "la Torre Eiffel está en París". La respuesta: principalmente en las capas MLP del medio de la red, no en la attention. Los autores lograron cambiar un único hecho modificando los pesos de una de esas capas, y el modelo empezó a responder de forma coherente como si la torre estuviera en otra ciudad.

### 8. Conexiones con las próximas fases

- **KV cache (Semana 23):** durante la generación, las keys y values de los tokens anteriores no cambian; guardarlos evita recalcular todo el prefijo en cada token nuevo.
- **LoRA (Semana 18):** los adapters se insertan en las projection matrices de la attention.
- **"Lost in the middle" (Semana 13):** los modelos tienden a aprovechar mejor la información del inicio y del final del contexto.
- **Bi-encoder vs. cross-encoder (Semana 14):** en el cross-encoder, la query y el documento entran juntos y la attention opera entre los tokens de ambos; por eso es más preciso y más caro.
- **Interpretability:** los attention weights son útiles para inspeccionar, pero no son una explicación fiel del razonamiento del modelo. Úsalos como pista, no como prueba.

## Errores comunes

- Olvidar la causal mask en un decoder: la loss de entrenamiento se desploma y el modelo no genera nada útil.
- Aplicar la mask después del softmax en lugar de antes.
- Equivocarse con `transpose(-2, -1)` y errar los shapes de `Q Kᵀ`.
- Olvidar `contiguous()` antes de `view` al juntar las heads.
- Tratar la `attention_mask` como opcional en batches con padding.

## Lecturas y videos (fin de semana)

- Vaswani et al., *Attention Is All You Need* (2017): Sections 3.1 a 3.5.
- Jay Alammar, *The Illustrated Transformer*.
- 3Blue1Brown, *Neural Networks*: Chapter 5 (*Transformers, the tech behind LLMs*) y Chapter 6 (*Attention in transformers, step-by-step*).
- Andrej Karpathy, *Let's build GPT: from scratch, in code, spelled out* (primera mitad, hasta self-attention).
- Harvard NLP, *The Annotated Transformer* (el paper implementado línea por línea en PyTorch).
- Opcional: Su et al., *RoFormer: Enhanced Transformer with Rotary Position Embedding* (abstract y sección 3).

## Preguntas de autoevaluación

1. ¿Cuál es el shape de `Q Kᵀ` para un batch `B`, una secuencia `T` y una dimensión `d`?
2. ¿Por qué dividir por `√d_k`?
3. ¿Qué pasa si entrenas un generador sin causal mask?
4. ¿Por qué el costo de la attention es cuadrático respecto del tamaño del contexto?
5. ¿Cuál es la diferencia entre self-attention y cross-attention? Da un ejemplo de uso de cada una.
6. ¿Por qué RoPE reemplazó a las learned absolute positions en los LLMs actuales?

## Preguntas del entrevistador

1. ¿Por qué el costo de memoria y cómputo del self-attention crece de forma cuadrática (`O(n^2)`) con el tamaño de la secuencia, por qué dividimos el dot product por `sqrt(d_k)` antes del softmax y cómo garantiza la causal mask que el modelo no haga trampa durante el entrenamiento?

## Entregable de la semana

Notebook resuelto y un attention heatmap comentado en `docs/`.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_07_exercicio.es.ipynb) · [`semana_07_exercicio.es.ipynb`](../notebooks/semana_07_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_07_gabarito.es.ipynb) · [`semana_07_gabarito.es.ipynb`](../notebooks/semana_07_gabarito.es.ipynb) |

[← Semana 6](/02-Phase-2-Deep-Learning/docs/Semana-06-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 8 →](/02-Phase-2-Deep-Learning/docs/Semana-08-Conceitos.es.md)
