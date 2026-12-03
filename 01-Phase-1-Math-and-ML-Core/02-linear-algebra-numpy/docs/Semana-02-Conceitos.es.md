# Semana 2 — La Geometría de los Datos: Linear Algebra con NumPy

**Fase 1: Math Foundations y ML Core** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender geométricamente vectors, dot product y matrix multiplication, y reconocer en ellos la mecánica exacta de los embeddings y del vector search. Al final habrás escrito una mini vector database en NumPy y sabrás leer y depurar shapes, la habilidad más usada en Deep Learning.

## Por qué esto importa para un AI Architect

Todo sistema RAG se reduce a una pregunta: "¿qué vectores están más cerca de este vector?". Las decisiones de arquitectura (distance metric, normalización, dimensión del embedding, tipo de index) son decisiones de álgebra lineal. Y cada capa de una red neuronal, incluida la attention de un Transformer, es una secuencia de matrix multiplications. Sin la intuición geométrica, esas decisiones se vuelven prueba y error.

## Conceptos

### 1. Vector: punto y flecha a la vez

> **En palabras simples.** Un **vector** es una lista ordenada de números que describe algo. Una dirección en el mapa es un vector de dos números (latitud y longitud). Un **embedding** es el mismo principio aplicado al significado: un modelo convierte una palabra o frase en una lista de cientos de números, y esa lista funciona como la "dirección" del texto en un mapa de ideas. Los textos que quieren decir cosas parecidas reciben direcciones vecinas.

Un vector de `d` números es un punto en un espacio de `d` dimensiones y también una flecha desde el origen hasta él. Un text embedding es eso: una frase convertida en un punto en 384, 768 o 1.536 dimensiones, y las frases de sentido parecido caen en puntos cercanos. "Cercano" es lo que esta semana define con precisión.

> **En el mundo real.** En 2013, Google publicó los vectores [**word2vec**](https://code.google.com/archive/p/word2vec/) entrenados con unos 100 mil millones de palabras de Google News: 3 millones de palabras y expresiones, cada una con 300 números. Se hizo famosa la prueba de aritmética: `vector("king") − vector("man") + vector("woman")` da un punto cuyo vecino más cercano es `vector("queen")`. La relación hombre/mujer se convirtió en una dirección del espacio, sin que nadie la programara. Esos vectores todavía se pueden descargar y explorar con la biblioteca `gensim`.

### 2. Norm: la longitud

> **En palabras simples.** La **norm** es la longitud de un vector, la distancia del punto al origen, calculada con el teorema de Pitágoras extendido a muchas dimensiones. **Normalizar** es estirar o encoger el vector hasta que tenga longitud 1, sin cambiar hacia dónde apunta. Sirve para comparar solo la dirección: dos textos sobre el mismo tema, uno corto y otro largo, deben considerarse parecidos pese a su distinto tamaño.

La **L2 norm** (norma euclidiana): `‖a‖ = sqrt(a₁² + a₂² + … + a_d²)`. Dividir un vector por su propia norma genera un **unit vector** (longitud 1), que conserva la dirección y descarta la magnitud. Esa operación es la **L2 normalization**, y es lo que hace `normalize_embeddings=True` en `sentence-transformers`.

También existe la L1 norm (suma de los valores absolutos), que aparece en regularización (Lasso) y en sparse retrieval.

> **En el mundo real.** La [documentación de la API de embeddings](https://developers.openai.com/api/docs/guides/embeddings) de **OpenAI** indica que los vectores ya se entregan normalizados, con longitud 1. La consecuencia práctica, descrita en la propia documentación: la cosine similarity puede calcularse solo con el dot product, que es más rápido, y el ranking por cosine y por Euclidean distance es idéntico. La mayoría de los modelos de `sentence-transformers` ofrece lo mismo con `normalize_embeddings=True`.

### 3. Dot product: la operación central

> **En palabras simples.** El **dot product** es una cuenta simple: se multiplican los números de las dos listas, posición por posición, y se suma todo. El resultado es un único número que mide cuánto "coinciden" los dos vectores. Es alto cuando los dos tienen valores grandes en las mismas posiciones, cercano a cero cuando no tienen relación y negativo cuando apuntan en sentidos opuestos. Casi todo lo que hace una red neuronal por dentro es una secuencia de dot products.

`a · b = Σ aᵢ bᵢ = ‖a‖ ‖b‖ cos(θ)`

Las dos formas son lo mismo. La primera es cómo se calcula; la segunda, lo que significa: cuánto apunta un vector en la dirección del otro, ponderado por las longitudes.

- `a · b > 0`: apuntan hacia el mismo lado.
- `a · b = 0`: son **orthogonal** (independientes). Dos vectores one-hot distintos siempre dan cero.
- `a · b < 0`: apuntan hacia lados opuestos.

Otra lectura útil: `a · b` es la longitud de la **projection** de `a` sobre `b`, multiplicada por la longitud de `b`. "Cuánto de `b` hay en `a`."

El dot product está en todas partes: una neurona calcula `w · x + b`; la attention calcula `q · k` para cada par de tokens; un retriever calcula `query · doc` para cada documento.

> **En el mundo real.** En el **Netflix Prize** (2006–2009; unos 100 millones de valoraciones de 480 mil usuarios sobre 17.770 películas), la técnica central de los equipos ganadores fue la **matrix factorization**: cada usuario y cada película recibe un vector de algunas decenas de números, y la nota prevista es el **dot product** entre el vector del usuario y el de la película. Si una posición del vector representa algo como "gusto por la acción", el usuario con un valor alto ahí y la película con un valor alto ahí producen una nota alta. El método se describe en [*Matrix Factorization Techniques for Recommender Systems*](https://doi.org/10.1109/MC.2009.263) (Koren, Bell y Volinsky, 2009).

### 4. Cosine similarity

> **En palabras simples.** La **cosine similarity** mide el ángulo entre dos vectores, ignorando la longitud. El resultado va de 1 (misma dirección: mismo tema) a 0 (sin relación) y a −1 (direcciones opuestas). Es como comparar hacia dónde caminan dos personas, sin fijarse en la velocidad de cada una. Es la medida estándar de semejanza entre textos.

`cos(θ) = (a · b) / (‖a‖ ‖b‖)`

Es el dot product sin el efecto de la longitud. Va de −1 a 1. **Si los vectores ya están normalizados, la cosine similarity y el dot product son idénticos**, y por eso casi todas las vector databases normalizan en la ingesta y usan inner product, que es más barato (una multiplicación menos y ninguna división).

Ejemplo numérico: `a = [3, 4]`, `b = [4, 3]`. `a · b = 12 + 12 = 24`. `‖a‖ = ‖b‖ = 5`. `cos = 24 / 25 = 0,96`.

> **En el mundo real.** El sistema de recomendación "los clientes que compraron este artículo también compraron" de **Amazon**, descrito por Linden, Smith y York en 2003 ([*Amazon.com Recommendations: Item-to-Item Collaborative Filtering*](https://doi.org/10.1109/MIC.2003.1167344)), representa cada producto como un vector con una posición por cliente (compró o no compró) y mide la semejanza entre dos productos con la **cosine similarity** de esos vectores. Como la tabla de productos parecidos se calcula offline, la recomendación en la página es una simple consulta, lo que permitió escalar a decenas de millones de clientes.

### 5. Las tres métricas y cuándo coinciden

> **En palabras simples.** Hay tres formas comunes de medir si dos vectores están "cerca": **dot product** (coincidencia, sensible a la longitud), **cosine similarity** (solo el ángulo) y **Euclidean distance** (la distancia en línea recta entre los dos puntos). Cuando todos los vectores tienen longitud 1, las tres ordenan los resultados exactamente igual, y la elección pasa a ser de velocidad. Cuando no, cada una responde a una pregunta distinta, y usar la equivocada empeora la búsqueda sin avisar.

| Métrica | Fórmula | ¿Sensible a la magnitud? | Uso típico |
|---|---|---|---|
| Dot product (inner product) | `a · b` | Sí | Embeddings normalizados; recommender systems (magnitud ≈ popularidad) |
| Cosine similarity | `a · b / (‖a‖‖b‖)` | No | Semantic similarity de texto |
| Euclidean distance (L2) | `‖a − b‖` | Sí | Clustering, k-means |

Para unit vectors vale la identidad `‖a − b‖² = 2 − 2(a · b)`. Consecuencia práctica: con embeddings normalizados, ordenar por menor L2, mayor cosine o mayor dot product da **el mismo ranking**. La elección de la métrica en la vector database pasa a ser una cuestión de costo, no de calidad. Sin normalización, las tres divergen, y usar una métrica distinta de aquella con la que se entrenó el embedding model degrada el retrieval sin dar error.

> **En el mundo real.** **Spotify** creó y liberó la biblioteca [**Annoy**](https://github.com/spotify/annoy) (*Approximate Nearest Neighbors Oh Yeah*) para recomendar música: cada canción y cada usuario es un vector, y recomendar es buscar los vectores vecinos. La biblioteca obliga a declarar la métrica al crear el índice (`angular`, `euclidean` o `dot`), justamente porque el resultado cambia. La métrica `angular` de Annoy es la Euclidean distance entre vectores normalizados, una aplicación directa de la identidad que verificas en el Paso 8 del notebook.

### 6. Matrix: transformación y pila de vectores

> **En palabras simples.** Una **matrix** es una tabla de números y tiene dos usos. En el primero, es una máquina de transformar: multiplicar un vector por una matriz gira, estira o aplana ese vector (es lo que hace cada capa de una red neuronal). En el segundo, es una pila de vectores: cada fila es un documento, y multiplicar la matriz por una pregunta calcula, de una sola vez, la semejanza de la pregunta con todos los documentos.

**Como transformación:** multiplicar un vector por una matriz lo gira, lo estira, lo refleja o lo proyecta. Las columnas de la matriz dicen a dónde van los vectores de la base. Una capa de red neuronal es eso: `y = Wx + b`, una linear transformation seguida de un desplazamiento.

**Como pila:** una matriz `N × d` son `N` embeddings apilados. `M @ q` calcula, de una vez, el dot product de la query `q` con los `N` documentos. Un exact vector search es una única matrix multiplication seguida de un `argsort`.

**Matrix multiplication** `A @ B`: el elemento `(i, j)` del resultado es el dot product de la fila `i` de `A` con la columna `j` de `B`. Por eso el número de columnas de `A` debe ser igual al número de filas de `B`. Componer dos transformaciones es multiplicar las matrices, y el orden importa (`A @ B ≠ B @ A` en general).

> **En el mundo real.** El **PageRank**, el algoritmo que dio origen a Google ([Brin y Page, 1998](https://doi.org/10.1016/S0169-7552(98)00110-X)), trata la web entera como una matriz gigante en la que cada posición dice si la página A enlaza a la página B. La importancia de todas las páginas se obtiene multiplicando repetidamente esa matriz por un vector de puntuaciones, hasta que los números dejan de cambiar (*power iteration*). Una sola operación, **matrix × vector**, repetida algunas decenas de veces, ordenaba cientos de millones de páginas.

### 7. Shapes, axes y broadcasting

> **En palabras simples.** El **shape** es el formato de una tabla de números: cuántas filas, cuántas columnas y, a veces, más dimensiones. Toda operación entre tablas exige formatos compatibles, como piezas que encajan. **Broadcasting** es el atajo con el que NumPy "repite" automáticamente la tabla más pequeña para que coincida con la más grande, por ejemplo restar la misma lista de medias a todas las filas. **Vectorization** es hacer la cuenta sobre la tabla entera de una vez, en lugar de fila por fila, lo que es de decenas a cientos de veces más rápido.

Regla de shapes: `(N, d) @ (d,) → (N,)`. `(N, d) @ (d, M) → (N, M)`. `(B, T, d) @ (d, k) → (B, T, k)`.

`axis` indica la dimensión que **desaparece** en la operación: en una matriz `(N, d)`, `sum(axis=0)` devuelve `(d,)` y `sum(axis=1)` devuelve `(N,)`. `keepdims=True` mantiene la dimensión con tamaño 1, lo que es necesario para que el broadcasting funcione en la normalización: `M / np.linalg.norm(M, axis=1, keepdims=True)`.

**Broadcasting:** NumPy alinea los shapes por la derecha; las dimensiones de tamaño 1 (o ausentes) se estiran. `(N, d) − (d,)` resta el vector a cada fila. `(N, 1) * (1, M)` produce `(N, M)`. Es poderoso y es el origen de bugs silenciosos: `(N,) − (N, 1)` produce una matriz `(N, N)` sin ningún error.

**Vectorization:** reemplazar loops de Python por operaciones de array. La ganancia viene de que el loop pasa a correr en C/BLAS con instrucciones SIMD y sin el overhead del intérprete. Diferencias de 50 a 1.000 veces son normales.

> **En el mundo real.** El dataset [**MNIST**](http://yann.lecun.com/exdb/mnist/) (dígitos manuscritos recogidos por el NIST y organizados por LeCun, Cortes y Burges) tiene 60.000 imágenes de entrenamiento de 28 × 28 píxeles. En NumPy, eso es un único array de shape `(60000, 28, 28)`. La preparación clásica cabe en dos líneas sin ningún loop: `X.reshape(60000, 784)` convierte cada imagen en un vector, y `(X - X.mean(axis=0)) / 255` resta a cada una de las 60.000 imágenes la "imagen media", de shape `(784,)`, por broadcasting.

### 8. Rank, en una frase

> **En palabras simples.** El **rank** de una tabla dice cuánta información realmente independiente contiene. Una planilla con 100 columnas en la que 97 son combinaciones de las otras 3 tiene rank 3: en el fondo, bastan tres columnas y una receta para reconstruir el resto. Las tablas de **low rank** pueden guardarse de forma mucho más compacta. Esta idea es la base de la compresión y, más adelante en la ruta, de LoRA.

El **rank** de una matriz es el número de direcciones independientes que contiene. Una matriz `d × k` de rank `r` puede escribirse como el producto de una `d × r` por una `r × k`. Guárdalo: es la idea entera detrás de LoRA (Semana 18).

> **En el mundo real.** La técnica **Latent Semantic Analysis** ([Deerwester et al., 1990](https://doi.org/10.1002/(SICI)1097-4571(199009)41:6%3C391::AID-ASI1%3E3.0.CO;2-9)) aplica esto al texto. Se arma una matriz enorme de palabras × documentos y se usa la SVD para aproximarla con una de **low rank**, normalmente de 100 a 300 dimensiones. El efecto secundario útil: palabras distintas que aparecen en los mismos contextos ("coche" y "automóvil") terminan cerca en el espacio reducido, y una búsqueda por una encuentra documentos que solo usan la otra. Fue uno de los primeros sistemas de búsqueda semántica y un antepasado directo de los embeddings.

### 9. The curse of dimensionality

> **En palabras simples.** En espacios de cientos de dimensiones, la intuición cotidiana falla: puntos sorteados al azar quedan todos más o menos a la misma distancia entre sí, y "el más cercano" casi no se distingue del "más lejano". Esa es la **curse of dimensionality**. Los embeddings funcionan a pesar de ella porque no son puntos al azar: el entrenamiento organiza el espacio. La consecuencia práctica es que un número de semejanza no tiene un significado universal; cada modelo tiene su escala, y la nota de corte se debe medir para cada uno.

En alta dimensión, los puntos aleatorios quedan casi a la misma distancia entre sí y casi ortogonales: el cosine entre dos vectores aleatorios en `d` dimensiones tiene media 0 y desviación aproximada de `1/√d`. En 768 dimensiones, eso da cerca de 0,036.

Dos consecuencias prácticas. Primero, un cosine de 0,35 entre dos frases, que parece bajo, está a casi diez desviaciones estándar del azar: es una señal fuerte. Los scores de similitud no tienen una escala universal; cada embedding model tiene la suya, y los thresholds se deben calibrar por modelo. Segundo, los embeddings funcionan porque **no** son aleatorios: el entrenamiento concentra el significado en un subespacio de dimensión efectiva mucho menor que `d`.

> **En el mundo real.** **FaceNet** ([Schroff, Kalenichenko y Philbin, Google, 2015](https://arxiv.org/abs/1503.03832)) convierte la foto de un rostro en un vector de 128 números. Dos fotos se consideran de la misma persona cuando la distancia entre los vectores queda por debajo de un **threshold** que los autores eligieron midiendo en datos reales, no por intuición. Con eso, el modelo alcanzó 99,63% de accuracy en el benchmark *Labeled Faces in the Wild*. El valor de ese threshold solo sirve para ese modelo; otro modelo de reconocimiento facial necesita el suyo.

## Errores comunes

- Comparar embeddings no normalizados con dot product cuando el modelo se entrenó para cosine.
- Olvidar `keepdims=True` al normalizar filas y obtener un error de broadcasting (o, peor, un resultado equivocado sin error).
- Confundir `*` (elemento a elemento) con `@` (matrix multiplication).
- Mezclar `float64` (estándar de NumPy) con `float32` (estándar de los embeddings y de PyTorch): duplica la memoria y reduce la velocidad.
- Usar un threshold de similitud copiado de otro embedding model.

## Lecturas y videos (fin de semana)

- 3Blue1Brown, *Essence of Linear Algebra*: Chapter 1 (*Vectors*), 2 (*Linear combinations, span, and basis vectors*), 3 (*Linear transformations and matrices*), 4 (*Matrix multiplication as composition*), 7 (*Inverse matrices, column space and null space*, para el rank) y 9 (*Dot products and duality*).
- NumPy documentation: *NumPy: the absolute basics for beginners* y *Broadcasting*.
- Jay Alammar, *The Illustrated Word2vec*, para ver word vectors en la práctica.
- Opcional: Gilbert Strang, *Introduction to Linear Algebra* (MIT OCW 18.06), Lectures 1 y 2.

## Preguntas de autoevaluación

1. Dos vectores tienen un dot product de 50. ¿Se puede decir si son semejantes? ¿Qué falta saber?
2. ¿Por qué `M @ q` es mucho más rápido que un loop de Python sobre las filas de `M`?
3. Si todos los embeddings están normalizados, ¿ordenar por Euclidean distance y por cosine similarity da el mismo ranking? Demuéstralo con la identidad.
4. ¿Cuál es el shape de `A @ B` si `A` es `(32, 128)` y `B` es `(128, 10)`? ¿Y el de `A.sum(axis=1, keepdims=True)`?
5. En un embedding de 1.024 dimensiones, ¿cuál es la desviación aproximada del cosine entre vectores aleatorios? ¿Qué dice eso de un score de 0,2?

## Preguntas del entrevistador

1. En un sistema de búsqueda semántica con 5 millones de embeddings de 1.536 dimensiones en float32, ¿cuánta RAM necesitas solo para guardar los vectores y cómo decides entre usar cosine similarity, dot product normalizado o reducción de dimensionalidad sin destruir el ranking?

## Entregable de la semana

Notebook resuelto y una nota breve en `docs/` que explique, con tus palabras, por qué las vector databases normalizan los embeddings y qué pasa si la métrica del index no es la del embedding model.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/notebooks/semana_02_exercicio.es.ipynb) · [`semana_02_exercicio.es.ipynb`](../notebooks/semana_02_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/notebooks/semana_02_gabarito.es.ipynb) · [`semana_02_gabarito.es.ipynb`](../notebooks/semana_02_gabarito.es.ipynb) |

[← Semana 1](/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/docs/Semana-01-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 3 →](/01-Phase-1-Math-and-ML-Core/03-calculus-gradient/docs/Semana-03-Conceitos.es.md)
