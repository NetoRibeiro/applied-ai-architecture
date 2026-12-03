# Semana 11 — Embeddings y Semantic Search (Exact vs. HNSW)

**Fase 3: Advanced RAG, Search y Reranking** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Usar un embedding model real para semantic search y entender qué cambia cuando la base crece: la exact search se vuelve cara y entran los índices de Approximate Nearest Neighbor (ANN), en especial HNSW. Vas a medir el tradeoff entre recall, latencia y memoria.

## Por qué esto importa para un AI Architect

La calidad de un RAG está limitada por lo que trae el retriever: el LLM no responde con lo que no recibió. Y el costo de infraestructura de un RAG está dominado por el vector index. Elegir el embedding model, la dimensión, la similarity metric y los parámetros del index es la primera decisión de arquitectura de cualquier sistema de búsqueda, y la más cara de revertir.

## Conceptos

### 1. Bi-encoder

> **En palabras simples.** Un **bi-encoder** convierte cada texto, por separado, en una lista de números (el **embedding**), de modo que los textos con significado parecido queden cerca en un mapa. La pregunta y los documentos se convierten por separado; por eso los documentos pueden procesarse una sola vez, por adelantado. Buscar pasa a ser encontrar los puntos del mapa más cercanos a la pregunta, aunque no use las mismas palabras que el documento.

Un embedding model codifica la query y el documento **por separado** en el mismo vector space. Los documentos se codifican una vez, en la ingesta (offline); en query time solo la pregunta pasa por el modelo. Eso es lo que hace escalable la búsqueda: comparar con un millón de documentos es una matrix multiplication, no un millón de forwards. El contraste es el cross-encoder (Semana 14).

> **En el mundo real.** El paper **Dense Passage Retrieval** ([Karpukhin et al., Facebook AI, 2020](https://arxiv.org/abs/2004.04906)) aplicó un bi-encoder a 21 millones de fragmentos de Wikipedia. En el dataset Natural Questions, formado por preguntas reales hechas a Google, el fragmento con la respuesta estaba entre los 20 primeros resultados en el 78,4% de los casos, contra el 59,1% de BM25, la búsqueda por palabras clave. Fue el resultado que puso la búsqueda por embeddings en el centro de los sistemas de preguntas y respuestas.

### 2. Cómo se entrenan los embedding models

> **En palabras simples.** Un embedding model aprende por comparación (**contrastive learning**). Recibe pares que deberían quedar juntos, como una pregunta y su respuesta, y muchos textos sin relación. El entrenamiento acerca los pares verdaderos en el mapa y aleja los demás. Después de ver millones de pares, el modelo organiza el mapa por significado.

Por **contrastive learning**: el modelo recibe pares (query, documento relevante) y se entrena para acercar los positivos y alejar los negativos. Con **in-batch negatives**, los otros documentos del mismo batch sirven de negativos. Los **hard negatives** (documentos parecidos, pero no relevantes) son lo que más mejora la calidad.

Consecuencias prácticas:

- El modelo aprende la noción de similitud **de los datos de entrenamiento**. Un modelo entrenado con preguntas y respuestas de la web puede funcionar mal con contratos jurídicos o códigos de producto.
- La similarity metric correcta (cosine o dot product) es la usada en el entrenamiento.
- Algunos modelos son **asimétricos** y exigen prefijos o instrucciones distintas para la query y para el documento (`query:` / `passage:`). Omitirlos degrada el retrieval sin error.

> **En el mundo real.** `all-MiniLM-L6-v2`, [uno de los embedding models más descargados del Hugging Face Hub](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), se entrenó con más de **mil millones de pares** de frases reunidos de fuentes públicas: preguntas y respuestas de Reddit y Stack Exchange, títulos y resúmenes de artículos científicos, preguntas duplicadas de Quora, entre otras. Nadie etiquetó esos pares a mano: ya existían en la estructura de los sitios. La técnica central es usar los otros ejemplos del mismo batch como negativos (**in-batch negatives**).

### 3. Cómo elegir un embedding model

> **En palabras simples.** No existe un embedding model mejor para todo. Un modelo excelente en inglés puede ser flojo en español; uno bueno con frases cortas puede fallar con documentos largos; uno más grande cuesta más memoria y tiempo. La elección parte de los rankings públicos para armar una lista corta y termina con una prueba en tus propios datos, que es la única que decide.

| Criterio | Qué mirar |
|---|---|
| Idioma | Modelos multilingual para español; desempeño por idioma en MTEB |
| Dimension | 384 a 1.024 es lo habitual; más dimensión = más memoria y latencia |
| Max sequence length | 256 a 8.192 tokens; el texto que pasa de ahí se trunca en silencio |
| Simetría | ¿Exige prefijos de query/passage? |
| Dominio | Evalúa con **tus** datos; el leaderboard es un filtro, no una decisión |
| Licencia y hosting | Open y local vs. API de pago; confidencialidad de los datos |
| Matryoshka | Algunos modelos permiten truncar el vector (p. ej., 768 → 256) con poca pérdida |

**MTEB** (Massive Text Embedding Benchmark) compara modelos en retrieval, clustering, classification y otras tareas. Mira la columna de Retrieval y los datasets en tu idioma.

Cambiar de embedding model obliga a **re-embed toda la base**: los vectores de modelos distintos no son comparables.

> **En el mundo real.** El benchmark **MTEB** ([Muennighoff et al., 2022](https://arxiv.org/abs/2210.07316)) evaluó decenas de modelos en 8 tipos de tarea y 58 datasets, en más de cien idiomas. La conclusión principal del paper es que ningún modelo gana en todas las tareas: el mejor en búsqueda no es el mejor en clustering ni en clasificación. El leaderboard público de MTEB se volvió la referencia inicial para elegir modelos, con la salvedad de que la posición en el ranking no garantiza el resultado en tu dominio.

### 4. Exact search (flat index)

> **En palabras simples.** La **exact search** compara la pregunta con todos los vectores guardados, uno por uno, y devuelve los más cercanos. El resultado siempre es el correcto, y el costo crece en la misma proporción que el acervo. Para algunos miles o cientos de miles de documentos es lo bastante rápida y no necesita ninguna estructura sofisticada. También sirve de solucionario para medir cuánto se equivocan los métodos aproximados.

Comparar la query con los `N` vectores: `O(N · d)`. Recall perfecto por definición. Viable hasta algunos cientos de miles de vectores, y más con GPU. Empieza siempre por ella: es el **ground truth** contra el que se mide cualquier ANN index. En FAISS: `IndexFlatIP` (inner product) e `IndexFlatL2`.

> **En el mundo real.** La biblioteca **FAISS**, de Meta, descrita en el paper [*Billion-scale similarity search with GPUs*](https://arxiv.org/abs/1702.08734) (Johnson, Douze y Jégou, 2017), llama a este index `IndexFlat`. La documentación lo recomienda como punto de partida y como referencia de calidad. Una cuenta con datos reales: 1 millón de vectores de 384 dimensiones (el tamaño de `all-MiniLM-L6-v2`) ocupan cerca de 1,5 GB, y una búsqueda exacta sobre ese volumen tarda decenas de milisegundos en una CPU moderna.

### 5. HNSW (Hierarchical Navigable Small World)

> **En palabras simples.** **HNSW** es un index que organiza los vectores en una red de vecinos con varios niveles, como un sistema de carreteras: autopistas con pocas salidas en el nivel de arriba y calles locales abajo. La búsqueda empieza por las autopistas, llega rápido a la región correcta y recién entonces recorre las calles. Así visita una fracción mínima de los vectores y casi siempre encuentra los mismos resultados que la búsqueda exacta.

Un graph en capas. La capa inferior contiene todos los vectores, cada uno conectado con sus vecinos cercanos. Cada capa superior contiene un subconjunto aleatorio cada vez más pequeño, con conexiones "largas". La búsqueda empieza arriba, avanza de forma golosa hacia el vecino más cercano a la query, baja de capa y repite, refinando. Es la misma idea de una skip list aplicada a un graph de vecindad.

| Parámetro | Qué controla | Efecto de aumentarlo |
|---|---|---|
| `M` | Conexiones por nodo | Más recall y más memoria |
| `efConstruction` | Amplitud de la búsqueda al construir | Mejor graph, indexación más lenta |
| `efSearch` | Candidatos que se mantienen en la búsqueda | Más recall, más latencia; **se ajusta sin reindexar** |

Características operativas: búsqueda en tiempo aproximadamente logarítmico; el graph vive en RAM; las inserciones son baratas; los borrados son costosos (en general se marcan y se limpian después). Es el index por defecto de pgvector, Qdrant, Weaviate, Milvus y OpenSearch.

> **En el mundo real.** El algoritmo lo publicaron [Malkov y Yashunin (2016)](https://arxiv.org/abs/1603.09320) y se convirtió en el index por defecto de casi todo el mercado: se usa en **Lucene** (y, por lo tanto, en Elasticsearch y OpenSearch), en **Qdrant**, en **Weaviate** y, desde la versión 0.5.0 (2023), en **pgvector**. En el comparativo público **ANN-Benchmarks**, las implementaciones de HNSW aparecen de forma consistente entre las mejores en la relación entre recall y consultas por segundo.

### 6. Otras familias de index

> **En palabras simples.** Hay otras formas de acelerar la búsqueda. **IVF** divide los vectores en barrios y solo busca en los barrios más cercanos a la pregunta. **Product Quantization** guarda una versión comprimida de cada vector, que ocupa mucha menos memoria a costa de algo de precisión. Los índices en disco mantienen la mayor parte de los datos en el SSD. Cada familia intercambia memoria, velocidad y exactitud de una forma distinta.

- **IVF (Inverted File):** agrupa los vectores en `nlist` celdas con k-means; la búsqueda examina solo las `nprobe` celdas más cercanas. Menos memoria que HNSW; exige entrenar el index.
- **Product Quantization (PQ):** divide cada vector en subvectores y reemplaza cada uno por el ID del centroide más cercano. Compresión de 10× a 100×, con pérdida.
- **Scalar quantization:** `float32` → `int8` (4× más pequeño) con poca pérdida. **Binary quantization:** 1 bit por dimensión (32× más pequeño), para un primer filtrado.
- **DiskANN:** graph en SSD, para bases que no caben en RAM.

Combinación habitual: buscar en vectores comprimidos y hacer **rescoring** de los mejores candidatos con los vectores originales.

> **En el mundo real.** [**DiskANN**](https://papers.nips.cc/paper/2019/hash/09853c7fb1d3f8ee67a61b6bf4a7f8e6-Abstract.html) (Microsoft Research, NeurIPS 2019) mostró que es posible indexar **mil millones de vectores** en una sola máquina con 64 GB de RAM, manteniendo el grafo en SSD y solo vectores comprimidos en memoria, con un recall superior al 95% y una latencia de pocos milisegundos. Antes, un acervo de ese tamaño exigía un clúster con cientos de gigabytes de RAM. La técnica se usa en productos de búsqueda de Microsoft.

### 7. El triángulo recall × latency × memory

> **En palabras simples.** En la búsqueda vectorial, tres cosas compiten entre sí: la calidad del resultado (**recall**), la rapidez de la respuesta (**latency**) y la memoria ocupada. Mejorar una suele empeorar otra. Los parámetros del index, como `ef_search` en HNSW, son las perillas que mueven el sistema dentro de ese triángulo. No existe una configuración óptima universal: existe la adecuada a tu requisito.

No hay un index mejor en todo. La pregunta de arquitectura es: ¿cuál es el recall mínimo aceptable, y cuál es el menor costo que lo entrega?

Atención al vocabulario: aquí, el **recall@k del index** es la fracción de los verdaderos `k` vecinos más cercanos (según la exact search) que devolvió el ANN. No es el recall de relevancia de la Semana 15. Son dos fuentes de error distintas:

1. El embedding model no pone el documento correcto entre los vecinos (error del modelo).
2. El index no devuelve los verdaderos vecinos (error del index).

Antes de cambiar de modelo, ejecuta la misma query con exact search. Si el resultado mejora, el problema es el index.

> **En el mundo real.** El proyecto [**ANN-Benchmarks**](https://arxiv.org/abs/1807.05614) (Aumüller, Bernhardsson y Faithfull) publica, para decenas de bibliotecas y datasets reales, gráficos de recall contra consultas por segundo. En todas las curvas se ve la misma forma: pasar del 90% al 99% de recall cuesta una gran caída de velocidad, muchas veces de varias veces. Es la evidencia empírica de que los últimos puntos de recall son los más caros y de que el objetivo hay que decidirlo con el negocio.

### 8. Dimensionar la memoria

> **En palabras simples.** La memoria de un index vectorial se calcula con una multiplicación: número de vectores × número de dimensiones × 4 bytes, más un agregado por la estructura del index. Duplicar las dimensiones duplica la cuenta. Hacer ese cálculo antes de elegir el modelo y la base de datos evita sorpresas de costo después.

Vectores `float32`: `N × d × 4` bytes. El graph HNSW agrega unos `N × M × 2 × 4` bytes.

| N | d | Vectores | Graph (M=32) |
|---|---|---|---|
| 1M | 768 | 3,1 GB | 0,26 GB |
| 10M | 768 | 30,7 GB | 2,6 GB |
| 100M | 1.024 | 410 GB | 25,6 GB |

A partir de decenas de millones, la quantization y el sharding dejan de ser opcionales.

> **En el mundo real.** [OpenAI ofrece](https://openai.com/index/new-embedding-models-and-api-updates/) `text-embedding-3-small`, con 1.536 dimensiones, y `text-embedding-3-large`, con 3.072. Para 1 millón de documentos, son unos 6 GB contra 12 GB solo de vectores, antes del index. Los dos modelos aceptan el parámetro `dimensions`, que acorta el vector con poca pérdida de calidad, una técnica conocida como [**Matryoshka Representation Learning**](https://arxiv.org/abs/2205.13147). La elección de la dimensión es, en la práctica, una decisión de costo de infraestructura.

### 9. Semantic vs. lexical

> **En palabras simples.** La **semantic search** encuentra textos por el significado, aunque usen palabras distintas: *coche* encuentra *automóvil*. La **lexical search** encuentra textos por las palabras exactas y es imbatible para códigos de producto, siglas y nombres propios, que la búsqueda semántica suele confundir. Las dos fallan en situaciones opuestas; por eso los mejores sistemas combinan ambas.

El dense retrieval capta paráfrasis y sinónimos ("descanso anual" → "vacaciones") y funciona entre idiomas. A cambio, es flojo en **exact match**: códigos, siglas, números de expediente, nombres propios raros. El notebook muestra los dos lados; la solución es la hybrid search (Semana 14).

> **En el mundo real.** El benchmark **BEIR** ([Thakur et al., 2021](https://arxiv.org/abs/2104.08663)) probó modelos de búsqueda en 18 datasets de dominios variados, sin entrenamiento específico en cada uno. El resultado sorprendió: BM25, una técnica lexical de los años noventa, superó a varios modelos de embeddings en buena parte de los datasets. Los modelos densos entrenados en un dominio perdían desempeño al cambiar de tema. El estudio es el principal argumento empírico a favor de la búsqueda híbrida (Semana 14).

## Errores comunes

- Elegir el modelo por el primer puesto del leaderboard sin evaluarlo con tus propios datos.
- Indexar documentos más largos que el `max_seq_length` y no notar la truncation.
- Olvidar los prefijos de query/passage en modelos asimétricos.
- Usar L2 en un index cuyos vectores no están normalizados cuando el modelo espera cosine.
- Ajustar `efSearch` sin medir el recall contra la exact search.
- Mezclar en la misma collection vectores de versiones distintas del embedding model.

## Lecturas y videos (fin de semana)

- Documentación de Sentence-Transformers: *Semantic Search*; *Pretrained Models*; *Training Overview* (para la loss contrastiva).
- Malkov & Yashunin, *Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs* (Introduction y Section 3).
- Pinecone Learn, *Faiss: The Missing Manual* (capítulos sobre HNSW, IVF y Product Quantization).
- Muennighoff et al., *MTEB: Massive Text Embedding Benchmark* (abstract y la descripción de las tasks) y el MTEB Leaderboard.
- Karpukhin et al., *Dense Passage Retrieval for Open-Domain Question Answering* (abstract y sección 3), sobre bi-encoders e in-batch negatives.
- FAISS wiki: *Guidelines to choose an index*.

## Preguntas de autoevaluación

1. ¿Por qué un bi-encoder escala y un cross-encoder no?
2. ¿Qué parámetro de HNSW ajustas en producción sin reconstruir el index?
3. Estima la memoria para 5 millones de vectores de 1.024 dimensiones en `float32`. ¿Y en `int8`?
4. Tu RAG trajo un documento equivocado. ¿Cómo distingues una falla del embedding model de una falla del index?
5. ¿Qué son los hard negatives y por qué importan en el entrenamiento de embedding models?
6. ¿Por qué cambiar de embedding model exige reindexar todo?

## Preguntas del entrevistador

1. Tu base vectorial creció de 20 mil a 20 millones de documentos y la búsqueda exacta superó el SLA de latencia. Al migrar a un índice HNSW, ¿qué parámetros (`M`, `ef_construction`, `ef_search`) ajustas para equilibrar recall, latencia y consumo de RAM?

## Entregable de la semana

Notebook resuelto y el gráfico recall × latency de HNSW con tu elección de `efSearch` justificada en una frase.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_11_exercicio.es.ipynb) · [`semana_11_exercicio.es.ipynb`](../notebooks/semana_11_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_11_gabarito.es.ipynb) · [`semana_11_gabarito.es.ipynb`](../notebooks/semana_11_gabarito.es.ipynb) |

[← Semana 10](/02-Phase-2-Deep-Learning/docs/Semana-10-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 12 →](/03-Phase-3-Advanced-RAG/docs/Semana-12-Conceitos.es.md)
