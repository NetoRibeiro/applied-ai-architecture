# Semana 14 — Hybrid Search y Multi-Stage Reranking

**Fase 3: Advanced RAG, Search y Reranking** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Construir el embudo de búsqueda moderno en tres etapas: query understanding, hybrid retrieval (lexical BM25 + dense) y reranking con cross-encoder. Es la arquitectura de referencia de los sistemas de Search & Discovery y de los recommender systems.

## Por qué esto importa para un AI Architect

El dense retrieval solo se equivoca con códigos, siglas y nombres propios; la lexical search sola se equivoca con paráfrasis. En producción, casi todo sistema serio es híbrido y tiene reranking. Saber cuánta latencia y costo agrega cada etapa, y cuánta calidad devuelve, es el trabajo central de quien diseña búsqueda y recomendación.

## Conceptos

### 1. El multi-stage ranking funnel

> **En palabras simples.** Un buen sistema de búsqueda trabaja por etapas, como un proceso de selección. La primera etapa es rápida y poco exigente: reduce millones de documentos a unos cientos de candidatos. La segunda es lenta y rigurosa: examina solo esos candidatos y elige los mejores. Usar el evaluador caro en todo sería inviable; usar solo el barato daría resultados mediocres.

| Stage | Entrada → salida | Técnica | Optimiza |
|---|---|---|---|
| 1. Query understanding | Texto → intent, filtros, query reescrita | Classifier, reglas, LLM | Dirigir la búsqueda |
| 2. Retrieval (candidate generation) | Millones → cientos | BM25 + bi-encoder + fusion | **Recall** y velocidad |
| 3. Reranking | Cientos → decenas ordenadas | Cross-encoder, learning-to-rank | **Precision** en el tope |
| 4. Business rules / re-ranking final | Lista → lista final | Diversity, freshness, permisos | Producto |

Cada stage es más caro por ítem y ve menos ítems que el anterior. Un error de recall en el stage 2 es irrecuperable: el reranker solo reordena lo que recibió. La misma estructura vale para los recommender systems (candidate generation → ranking → re-ranking).

> **En el mundo real.** El paper [*Deep Neural Networks for YouTube Recommendations*](https://doi.org/10.1145/2959100.2959190) (Covington et al., 2016) describe exactamente esta arquitectura: una red de **candidate generation** reduce un acervo de millones de videos a algunos cientos, y una red de **ranking**, con mucha más información sobre cada video y sobre el usuario, ordena esos pocos. El diseño en embudo se volvió el estándar de los sistemas de recomendación y de búsqueda a gran escala.

### 2. BM25

> **En palabras simples.** **BM25** es la fórmula clásica de búsqueda por palabras. Le da más puntos a un documento cuando aparecen en él las palabras de la pregunta, con tres refinamientos: las palabras raras valen más que las comunes, repetir la misma palabra muchas veces rinde cada vez menos, y los documentos largos no llevan ventaja solo por ser largos. No entiende sinónimos, pero es rápida, barata y difícil de superar en términos exactos.

Una función de scoring lexical, evolución de TF-IDF. Para cada término de la query presente en el documento:

`score = IDF(t) · [ tf · (k₁ + 1) ] / [ tf + k₁ · (1 − b + b · |d| / avgdl) ]`

- **IDF (inverse document frequency):** rareza del término en el corpus. "VPN-4031" vale mucho más que "de".
- **TF con saturation (`k₁`, típicamente de 1,2 a 2,0):** la décima aparición de un término agrega poco. Con `k₁ = 0`, la frecuencia se ignora.
- **Length normalization (`b`, típicamente 0,75):** los documentos largos no ganan solo por ser largos. `b = 0` desactiva la normalización.

La estructura de datos detrás es el **inverted index** (término → lista de documentos), lo que hace la búsqueda muy rápida.

Fortalezas: exact match, códigos, nombres, números, términos raros; cero entrenamiento; interpretable. Debilidad: **vocabulary mismatch** (sinónimos y paráfrasis). La calidad depende de la **analysis chain**: tokenization, lowercasing, stemming, stopwords, y es específica de cada idioma. Para el español, un analyzer con stemming y eliminación de tildes marca la diferencia.

El **learned sparse retrieval** (SPLADE y similares) es el punto medio: un modelo neuronal produce vectores dispersos sobre el vocabulario, con expansión de términos aprendida, y sigue usando inverted index.

> **En el mundo real.** La fórmula nació en el sistema Okapi, en las conferencias TREC de los años noventa, y sigue en uso: es la función de relevancia por defecto de **Lucene** desde la versión 6 y de **Elasticsearch** [desde la 5.0 (2016)](https://www.elastic.co/blog/elasticsearch-5-0-0-released), donde reemplazó a TF-IDF. Es decir, la mayor parte de las cajas de búsqueda de sitios y sistemas corporativos que usas a diario ordena los resultados con BM25.

### 3. Hybrid search y fusion

> **En palabras simples.** La **hybrid search** ejecuta dos búsquedas, una por palabras y otra por significado, y junta las listas. La forma más usada de juntarlas, **Reciprocal Rank Fusion**, ignora los puntajes, que no son comparables, y mira solo las posiciones: un documento bien ubicado en las dos listas sube; uno que aparece en una sola queda en el medio.

Los scores de BM25 (sin límite superior) y de cosine (entre −1 y 1) están en escalas incomparables. Dos formas de combinarlos:

**Reciprocal Rank Fusion (RRF)** ignora los scores y usa solo las posiciones:

`RRF(d) = Σ_rankings 1 / (k + rank_r(d))`, con `k = 60` por convención.

Un documento bien ubicado en cualquiera de las listas sube; uno bien ubicado en las dos sube más. No tiene parámetros que ajustar, es robusto a los outliers y difícil de superar. El `k` suaviza la diferencia entre las primeras posiciones.

**Weighted score fusion:** normalizar los scores (min-max o z-score) y combinarlos con un peso `α`: `α · dense + (1 − α) · sparse`. Permite calibrar, pero exige datos etiquetados para ajustar `α` y es sensible a la normalización.

La búsqueda híbrida suele ser la opción más **robusta**, no necesariamente la mejor en cada tipo de query. La robustez es lo que se quiere en producción.

> **En el mundo real.** **RRF** lo propusieron [Cormack, Clarke y Büttcher](https://doi.org/10.1145/1571941.1572114) (SIGIR 2009), en un paper de dos páginas que mostró que esta cuenta simple, con la constante `k = 60`, superaba a métodos de fusión más complejos en los datos de TREC. Quince años después, es la forma de búsqueda híbrida que ofrecen de fábrica Elasticsearch, OpenSearch, Azure AI Search y Qdrant, casi siempre con el mismo valor por defecto de 60.

### 4. Cross-encoder (reranker)

> **En palabras simples.** Un **cross-encoder** lee la pregunta y el documento juntos, palabra por palabra, y da un puntaje de relevancia. Es mucho más preciso que comparar dos embeddings calculados por separado, y mucho más lento, porque no se puede preparar nada por adelantado. Por eso se usa como **reranker**: reordena solo las decenas de candidatos que trajo la primera etapa.

| | Bi-encoder | Cross-encoder |
|---|---|---|
| Entrada | Query y documento por separado | Par `(query, documento)` concatenado |
| Interacción | Solo en el dot product final | Full attention entre todos los tokens de los dos |
| Calidad | Buena | Mucho mejor |
| Costo | Documentos precalculados | Un forward por par, en query time |
| Uso | Recuperar entre millones | Reordenar de 20 a 200 candidatos |

El cross-encoder es un `AutoModelForSequenceClassification` con un único logit de relevancia, entrenado con datasets como MS MARCO (mMARCO para las versiones multilingual). Como no hay vector precalculable, el costo es lineal en el número de candidatos: es la principal palanca de latencia del embudo.

La **late interaction (ColBERT)** es el punto medio: guarda un vector por token y calcula la relevancia con MaxSim. Más precisa que un bi-encoder, más barata que un cross-encoder, con un index mucho más grande.

Los LLMs también se usan como rerankers (pointwise o listwise), con mayor costo y latencia.

> **En el mundo real.** El paper [*Passage Re-ranking with BERT*](https://arxiv.org/abs/1901.04085) (Nogueira y Cho, 2019) aplicó un cross-encoder para reordenar los 1.000 primeros resultados de BM25 en el dataset **MS MARCO**, con preguntas reales de Bing. El MRR@10 pasó de cerca de 0,17 a cerca de 0,36, más del doble, y el método tomó el primer puesto del leaderboard. Desde entonces, agregar un reranker es la mejora con el retorno más predecible en un pipeline de búsqueda.

### 5. Query understanding

> **En palabras simples.** La pregunta del usuario no siempre es una buena consulta: puede ser corta, vaga o usar términos que los documentos no usan. **Query understanding** es tratar la pregunta antes de buscar: reescribirla, ampliarla con sinónimos, dividirla en subpreguntas o extraer de ella los filtros (*facturas de 2023* se vuelve un filtro de año).

- **Intent / domain classification:** elegir el index o aplicar un metadata filter (Semana 12). Puede ser el classifier de la Semana 10.
- **Query rewriting y expansion:** corregir, expandir siglas, resolver la correferencia en conversaciones ("¿y para Brasil?"), generar variaciones (multi-query). **HyDE:** generar una respuesta hipotética y buscar por ella.
- **Filter extraction (self-querying):** "contratos de 2024" → `year = 2024`.
- **Routing:** decidir si la pregunta necesita vector search, SQL, una API o nada.

Todo componente aquí es un classifier o un extractor, y falla como tal. Cuando el router se equivoca de dominio con un hard filter, la query pierde todo el recall. Mitigaciones: confidence threshold, buscar en los top-2 dominios, fallback sin filtro, o usar el dominio como **boost** en lugar de filtro.

> **En el mundo real.** La técnica **HyDE** (*Hypothetical Document Embeddings*, [Gao et al., 2022](https://arxiv.org/abs/2212.10496)) le pide a un LLM que escriba una respuesta hipotética a la pregunta, aunque sea imprecisa, y usa el embedding de esa respuesta para buscar. La lógica es que una respuesta se parece más a los documentos que una pregunta. En los experimentos del paper, el método mejoró la búsqueda sin ningún dato etiquetado en varios datasets e idiomas.

### 6. Latency budget

> **En palabras simples.** Cada etapa de la búsqueda consume tiempo, y la suma tiene que caber en lo que el usuario tolera. El **latency budget** es el reparto de ese tiempo total entre las etapas: tantos milisegundos para la búsqueda, tantos para el reranker, tantos para el LLM. Es el que define cuántos candidatos puede examinar el reranker y de qué tamaño puede ser el modelo.

Un presupuesto típico de 300 ms puede dividirse así: query understanding 20 ms, retrieval 30 ms, reranking 150 ms, margen 100 ms. El reranker domina. Palancas: número de candidatos, `max_length` de los pares, batching en la GPU, un reranker más pequeño o distilled, y caché.

La curva "candidatos × calidad" se aplana rápido: a partir de cierto punto, más candidatos cuestan latencia y no traen ganancia. El notebook mide ese punto.

> **En el mundo real.** Dos [relatos de ingeniería](http://glinden.blogspot.com/2006/11/marissa-mayer-at-web-20.html) muy citados dieron origen a esta disciplina: en Amazon, experimentos internos indicaron que cada 100 ms de demora costaba cerca del 1% de las ventas; en Google, una prueba que aumentó medio segundo el tiempo de respuesta redujo el tráfico cerca de un 20%. Los números son de los años 2000, pero el principio se mantiene: la velocidad es parte de la calidad percibida.

### 7. Después del ranking

> **En palabras simples.** Después de ordenar, todavía hay trabajo: quitar resultados casi idénticos, garantizar variedad para que los primeros lugares no digan todos lo mismo, aplicar reglas de negocio y cortar la lista en el tamaño correcto. Para un RAG, esto evita gastar el espacio del prompt en cinco fragmentos que repiten la misma información.

- **Diversity:** evitar diez resultados casi idénticos. **MMR (Maximal Marginal Relevance)** equilibra relevancia y novedad.
- **Freshness** y **authority:** boosts por fecha y por fuente.
- **Deduplication** de chunks superpuestos.
- En recommender systems: exploration, fairness, reglas de negocio.

> **En el mundo real.** La técnica clásica es la **Maximal Marginal Relevance** ([Carbonell y Goldstein, 1998](https://doi.org/10.1145/290941.291025)), que elige cada resultado siguiente equilibrando la relevancia para la pregunta y la novedad respecto de lo ya elegido. Creada para resúmenes y búsqueda de noticias, hoy está integrada en bibliotecas como LangChain y en vector databases como Qdrant, justamente para diversificar los chunks enviados al LLM.

### 8. Learning to rank, en una frase

> **En palabras simples.** **Learning to rank** es entrenar un modelo para ordenar resultados usando ejemplos de buenos y malos ordenamientos. En lugar de una fórmula fija, el modelo aprende a combinar decenas de señales: el puntaje de BM25, la similitud semántica, la fecha, la popularidad, los clics anteriores.

Cuando hay datos de interacción (clics, compras), se entrena un ranker con features de la query, del ítem y del usuario (LambdaMART, gradient-boosted trees, redes neuronales), optimizando directamente NDCG. Es el estándar en e-commerce y feeds. Las métricas para evaluarlo son el tema de la semana que viene.

> **En el mundo real.** En 2010, el [**Yahoo! Learning to Rank Challenge**](https://proceedings.mlr.press/v14/chapelle11a.html) distribuyó datos reales de su buscador, con cientos de señales por cada par de consulta y documento. El equipo ganador, de Microsoft Research, usó **LambdaMART**, basado en gradient boosted trees. Las variaciones de ese método (disponibles en XGBoost y LightGBM) siguen siendo el estándar para ranking con muchas señales tabulares en buscadores y tiendas en línea.

## Errores comunes

- Sumar scores de BM25 y de cosine sin normalizar.
- BM25 con una tokenization ingenua en español (sin tratar las tildes, sin stemming).
- Pasarle demasiados candidatos al reranker y superar la latencia.
- Truncar el documento en el par `(query, doc)` y cortar justo el fragmento relevante.
- Un hard filter basado en un router sin fallback.
- Evaluar el reranker con queries en las que el retrieval ya no trajo el documento correcto.

## Lecturas y videos (fin de semana)

- Robertson & Zaragoza, *The Probabilistic Relevance Framework: BM25 and Beyond* (secciones introductorias) o la serie *Practical BM25* del blog de Elastic.
- Cormack, Clarke & Buettcher, *Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods* (paper corto).
- Documentación de Sentence-Transformers: *Cross-Encoders* y *Retrieve & Re-Rank*.
- Nogueira & Cho, *Passage Re-ranking with BERT* (abstract y sección 3).
- Khattab & Zaharia, *ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT* (abstract y figura 1).
- Thakur et al., *BEIR: A Heterogeneous Benchmark for Zero-shot Evaluation of Information Retrieval Models* (la conclusión de que BM25 es un baseline fuerte fuera del dominio).
- Opcional: Covington et al., *Deep Neural Networks for YouTube Recommendations*, para el embudo en recommender systems.

## Preguntas de autoevaluación

1. ¿En qué tipo de query gana BM25 al dense retrieval?
2. ¿Por qué RRF usa posiciones y no scores?
3. ¿Por qué no usar el cross-encoder directamente sobre toda la base?
4. Tu presupuesto es de 200 ms y el reranker tarda 4 ms por par. ¿Cuántos candidatos caben?
5. ¿Qué controlan los parámetros `k₁` y `b` de BM25?
6. El router de dominio se equivoca el 10% de las veces. ¿Qué mecanismos pondrías para limitar el daño?

## Preguntas del entrevistador

1. Los usuarios buscan códigos de error exactos y SKUs en el RAG y la búsqueda puramente densa devuelve documentos conceptualmente parecidos, pero equivocados. ¿Cómo diseñas un embudo híbrido (BM25 + dense retrieval + RRF + cross-encoder reranker) manteniendo la latencia dentro del SLA?

## Entregable de la semana

Notebook resuelto y un diagrama (Mermaid o imagen) del embudo con la latencia medida en cada stage, en `docs/`.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_14_exercicio.es.ipynb) · [`semana_14_exercicio.es.ipynb`](../notebooks/semana_14_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_14_gabarito.es.ipynb) · [`semana_14_gabarito.es.ipynb`](../notebooks/semana_14_gabarito.es.ipynb) |

[← Semana 13](/03-Phase-3-Advanced-RAG/docs/Semana-13-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 15 →](/03-Phase-3-Advanced-RAG/docs/Semana-15-Conceitos.es.md)
