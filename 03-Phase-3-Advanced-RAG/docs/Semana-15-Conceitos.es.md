# Semana 15 — Ranking Metrics: Recall@K, MRR y NDCG

**Fase 3: Advanced RAG, Search y Reranking** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Dominar las ranking metrics que se usan en search y recommendation: Precision@K, Recall@K, MRR, MAP y NDCG. Vas a implementarlas desde cero, compararlas en sistemas distintos y aprender a decir si una diferencia es real o ruido.

## Por qué esto importa para un AI Architect

Precision y recall (Semana 1) tratan el resultado como un conjunto. En la búsqueda, el **orden** importa: el usuario, o el LLM, mira el tope de la lista. Las ranking metrics son el idioma de los equipos de Search & Discovery y la base de cualquier decisión del tipo "¿vale la pena poner un reranker?" o "¿el embedding model nuevo es mejor?".

## Conceptos

### 1. Del conjunto a la lista ordenada

> **En palabras simples.** Evaluar una búsqueda no es solo preguntar si se encontraron los documentos correctos, sino **en qué posición** aparecieron. Las personas miran los primeros resultados y rara vez bajan por la página; un LLM recibe solo los primeros fragmentos. Un documento correcto en la posición 50 vale casi lo mismo que no haberlo encontrado. Por eso las métricas de ranking ponderan la posición.

| Métrica | Pregunta que responde | ¿Graded relevance? | ¿Rank-aware? |
|---|---|---|---|
| Precision@K | De los K mostrados, ¿cuántos son relevantes? | No | No (dentro del top-K) |
| Recall@K | De los relevantes que existen, ¿cuántos están en el top-K? | No | No (dentro del top-K) |
| Hit Rate@K | ¿Hay al menos un relevante en el top-K? | No | No |
| MRR | ¿En qué posición aparece el **primer** relevante? | No | Sí |
| MAP | Precision media a lo largo de todos los relevantes | No | Sí |
| NDCG@K | ¿Los **más** relevantes están en el tope? | **Sí** | Sí |

El ground truth son los **relevance judgments** (qrels): para cada query, qué documentos son relevantes y, opcionalmente, en qué grado.

> **En el mundo real.** Un estudio de seguimiento ocular de [Joachims et al.](https://doi.org/10.1145/1076034.1076063) (Cornell, 2005) con resultados de Google mostró que los usuarios miran y hacen clic de forma desproporcionada en los primeros resultados. Cuando los investigadores invirtieron el orden en secreto, poniendo los peores resultados arriba, la gente siguió haciendo clic en los primeros. La posición influye en el clic casi tanto como la relevancia, un fenómeno conocido como **position bias**.

### 2. Precision@K y Recall@K

> **En palabras simples.** **Precision@K** responde: de los `K` primeros resultados, ¿cuántos sirven? **Recall@K** responde: de todo lo que servía, ¿cuánto apareció entre los `K` primeros? La primera mide la limpieza de la lista; la segunda, la cobertura. En RAG, el recall de la búsqueda es un techo: lo que no se recuperó no puede usarse en la respuesta.

`Precision@K = (relevantes en el top-K) / K`

`Recall@K = (relevantes en el top-K) / (total de relevantes)`

Recall@K es la métrica del **retrieval stage**: si el documento correcto no está entre los candidatos, ningún reranker ni LLM lo recupera después. En RAG, `K` es el número de chunks que se entregan al stage siguiente.

Cuidado con el techo: si una query tiene 20 relevantes, el Recall@5 máximo es 0,25; si tiene 1 relevante, la Precision@10 máxima es 0,1. Compara siempre con el máximo alcanzable.

> **En el mundo real.** El [paper de **DPR**](https://arxiv.org/abs/2004.04906) reporta justamente esta métrica: en Natural Questions, el fragmento con la respuesta estaba entre los 20 primeros en el 78,4% de las preguntas y entre los 100 primeros en el 85,4%. La diferencia muestra el trade-off de ingeniería: buscar 100 fragmentos en lugar de 20 recupera más respuestas, pero multiplica por cinco lo que tienen que procesar las etapas siguientes.

### 3. MRR (Mean Reciprocal Rank)

> **En palabras simples.** El **MRR** (*Mean Reciprocal Rank*) mide en qué posición aparece el **primer** resultado correcto. Si está en el 1.er lugar, vale 1; en el 2.º, vale 1/2; en el 10.º, vale 1/10. Se promedia sobre muchas preguntas. Es la métrica correcta cuando basta con un buen resultado, como en preguntas con una única respuesta.

Para cada query, `RR = 1 / rank del primer relevante` (0 si no aparece). El MRR es la media sobre las queries.

Ejemplo: tres queries con el primer relevante en las posiciones 1, 4 y "no encontrado" → `(1 + 0,25 + 0) / 3 = 0,417`.

Indicado cuando existe **una** respuesta correcta: factoid QA, navigational queries, autocomplete. Ignora todo lo que viene después del primer acierto. La caída es brusca en el tope: de la posición 1 a la 2 se pierde la mitad.

> **En el mundo real.** El MRR se introdujo en la pista de *question answering* de [**TREC-8**](https://trec.nist.gov/pubs/trec8/papers/qa_report.pdf) (1999) y es la métrica oficial del leaderboard de passage ranking de **MS MARCO** (MRR@10), construido con preguntas reales de Bing, cada una con, normalmente, un único fragmento marcado como relevante. Como solo hay una respuesta marcada por pregunta, medir la posición del primer acierto es la elección natural.

### 4. MAP (Mean Average Precision)

> **En palabras simples.** El **MAP** (*Mean Average Precision*) evalúa la lista entera cuando hay varios documentos correctos: premia a los sistemas que ponen a **todos** lo más arriba posible. Para cada pregunta, calcula la precision en cada acierto encontrado y la promedia; después, promedia entre las preguntas. Es una nota única para la calidad general del ordenamiento.

Para cada query, la **Average Precision** es la media de las Precision@k calculadas en cada posición `k` donde hay un documento relevante. El MAP es la media entre las queries. Considera todos los relevantes y el orden, pero solo con relevancia binaria. Era el estándar en IR académico antes del NDCG.

> **En el mundo real.** El MAP fue durante décadas la métrica principal de las evaluaciones de **TREC**, la serie de conferencias del NIST que desde 1992 estandariza la evaluación de sistemas de búsqueda. La [herramienta](https://github.com/usnistgov/trec_eval) `trec_eval`, que se sigue usando en investigación, lo calcula por defecto. Es adecuado para escenarios como la búsqueda jurídica o de patentes, en los que el usuario quiere encontrar todos los documentos pertinentes, no solo uno.

### 5. NDCG (Normalized Discounted Cumulative Gain)

> **En palabras simples.** El **NDCG** maneja la relevancia por grados: un resultado puede ser perfecto, bueno, aceptable o inútil. La métrica suma los puntos de cada resultado con un descuento que crece con la posición y divide por el máximo que alcanzaría el ordenamiento ideal. El resultado va de 0 a 1 y permite comparar preguntas distintas.

Tres ideas en secuencia:

1. **Gain:** cada resultado tiene un grado `rel` (0 = irrelevante, 1 = relacionado, 2 = respuesta exacta).
2. **Discount:** la ganancia vale menos cuanto más abajo en la lista. `DCG@K = Σᵢ relᵢ / log₂(i + 1)`, con `i` empezando en 1.
3. **Normalization:** se divide por el DCG del ordenamiento ideal (`IDCG@K`), para que el resultado quede entre 0 y 1 y sea comparable entre queries con distinto número de relevantes.

`NDCG@K = DCG@K / IDCG@K`

Ejemplo: un ranking con grados `[0, 2, 0, 1, 0]`. `DCG = 0/1 + 2/1,585 + 0/2 + 1/2,322 + 0 = 1,693`. Ideal `[2, 1, 0, 0, 0]`: `IDCG = 2/1 + 1/1,585 = 2,631`. `NDCG@5 = 0,643`.

Dos convenciones de gain, y es obligatorio decir cuál se usa:

- **Linear:** `rel` (es la de `sklearn.metrics.ndcg_score`).
- **Exponential:** `2^rel − 1`, que premia mucho más los grados altos (común en web search y learning-to-rank).

> **En el mundo real.** Propuesto por [Järvelin y Kekäläinen (2002)](https://doi.org/10.1145/582415.582418), el NDCG es la métrica principal del benchmark **BEIR** (nDCG@10) y del leaderboard de retrieval de MTEB. También fue la métrica de los grandes desafíos de ranking con datos de buscadores comerciales, como el de Yahoo! en 2010, cuyos juicios tenían cinco grados de relevancia, de *malo* a *perfecto*, asignados por evaluadores profesionales.

### 6. Qué métrica para qué sistema

> **En palabras simples.** Cada métrica corresponde a una necesidad. Si basta con una respuesta correcta, MRR. Si hay que encontrar todo, recall y MAP. Si la relevancia tiene grados y el orden del tope importa, NDCG. En RAG, lo que más pesa es el Recall@K de la búsqueda, porque el LLM puede ignorar los fragmentos malos, pero no puede usar un fragmento que no recibió.

| Sistema | Métrica principal | Motivo |
|---|---|---|
| Retriever de RAG | Recall@K | El LLM solo usa lo que le llega |
| Reranker | NDCG@K, MRR | El orden en el tope |
| QA con una respuesta | MRR, Hit Rate@K | Solo cuenta el primer acierto |
| E-commerce, recommendation | NDCG@K | Graded relevance, varios ítems buenos |
| Recommender (complementarios) | Coverage, diversity, novelty | La relevancia no lo es todo |

El `K` no es arbitrario: debe reflejar lo que ve el consumidor. Diez resultados en una página web; de 3 a 5 chunks en el contexto de un LLM.

> **En el mundo real.** El **Netflix Prize** (2006–2009) premiaba la reducción del error al predecir notas (RMSE). Años después, Netflix [escribió en su blog técnico](https://netflixtechblog.com/netflix-recommendations-beyond-the-5-stars-part-1-55838468f429) que dejó de tratar la recomendación como predicción de notas y pasó a tratarla como un problema de ranking: lo que importa es qué títulos aparecen en las primeras posiciones de cada fila, y eso se mide con métricas de ranking, no con RMSE. La métrica elegida define el producto que se construye.

### 7. De dónde salen los relevance labels

> **En palabras simples.** Para calcular cualquier métrica hay que saber qué documentos son relevantes para cada pregunta: los **relevance labels**. Pueden venir de evaluadores humanos (caro y confiable), de los clics de los usuarios (abundante y sesgado) o de un LLM que actúa como juez (barato, pero exige validación). Como nadie juzga todos los documentos, los labels siempre son incompletos.

- **Human annotation:** cara y lenta; es el gold standard. Empieza con 50 a 200 queries **reales**. Mide el inter-annotator agreement: si dos anotadores discrepan mucho, la definición de relevancia es vaga.
- **Implicit feedback** (clics, dwell time, compras): abundante y sesgado. **Position bias:** el primer resultado recibe clics por ser el primero. **Presentation bias** y **selection bias:** solo hay feedback sobre lo que se mostró. Corregirlo exige modelos de clic o aleatorización parcial (interleaving).
- **LLM-as-a-judge:** barato y escalable; exige validación contra una muestra anotada por humanos y una rúbrica clara.
- **Pooling:** como es imposible juzgar todo el corpus, se juzgan los primeros resultados de varios sistemas. Los documentos que ningún sistema recuperó quedan sin juicio y se tratan como irrelevantes, lo que perjudica a los sistemas nuevos que encuentran documentos distintos.

> **En el mundo real.** **TREC** resuelve la falta de completitud con **pooling**: solo los primeros resultados de cada sistema participante los juzgan humanos. **MS MARCO**, en cambio, tiene en promedio cerca de un fragmento marcado como relevante por pregunta, aunque existan otros correctos. Un estudio de 2021 ([Arabzadeh et al.](https://arxiv.org/abs/2109.00062)) mostró que, con frecuencia, los evaluadores preferían el primer resultado de los mejores sistemas al fragmento marcado como correcto: el sistema era castigado por acertar.

### 8. Statistical significance

> **En palabras simples.** Si el sistema A sacó 0,71 y el B 0,73, ¿B es mejor? Depende de cuántas preguntas se probaron y de cuánto varían los resultados entre ellas. Una prueba de **statistical significance** estima la probabilidad de que la diferencia sea casualidad. Con pocas preguntas, las diferencias pequeñas no significan nada, y cambiar de sistema por ellas es tirar una moneda.

Con 50 queries, una diferencia de 0,02 en NDCG puede ser suerte. Las métricas varían mucho de una query a otra.

El **paired bootstrap** remuestrea las queries con reposición miles de veces y calcula la diferencia entre los dos sistemas en cada remuestra; si el intervalo del 95% no incluye el cero, la diferencia es confiable. "Paired" porque los dos sistemas se evalúan con las mismas queries, lo que elimina la varianza entre queries. Alternativas: paired t-test y randomization test.

Reporta siempre el intervalo, no solo la media. Y mira la distribución: una media igual puede esconder un sistema que mejoró 30 queries y destruyó 5.

> **En el mundo real.** Las evaluaciones de **TREC** usan tradicionalmente conjuntos de 50 consultas, un número respaldado por estudios de Voorhees y Buckley sobre la estabilidad de las comparaciones. [Smucker, Allan y Carterette (2007)](https://doi.org/10.1145/1321440.1321528) compararon pruebas de significancia con datos de TREC y recomendaron la prueba de aleatorización, el bootstrap y la prueba t pareada, desaconsejando pruebas más débiles. La práctica consolidada es comparar siempre los sistemas **pregunta por pregunta**.

### 9. Offline vs. online

> **En palabras simples.** La evaluación **offline** usa un conjunto fijo de preguntas con solucionario: es rápida, repetible y barata, pero solo mide lo que cubre el solucionario. La evaluación **online** observa a usuarios reales: mide lo que importa, pero es lenta y arriesgada. Las dos se complementan: la offline filtra las ideas malas; la online confirma las buenas.

Una mejora de NDCG offline es una **hipótesis**. La confirmación viene de un experimento con usuarios (Fase 6): click-through rate, time to success, query reformulation rate, abandonment, conversión. Offline y online divergen cuando los labels están desactualizados, cuando el position bias contaminó los datos o cuando la métrica offline no capta lo que el usuario valora. El **interleaving** (mezclar los resultados de dos rankers en la misma página) es una forma sensible de comparar online con poco tráfico.

> **En el mundo real.** Netflix [describió en su blog técnico](https://netflixtechblog.com/interleaving-in-online-experiments-at-netflix-a04ee392ec55) (2017) el uso del **interleaving**: en lugar de mostrar el ranking A a un grupo y el B a otro, se mezclan los dos en la misma pantalla y se observa de cuál vienen los títulos que se ven. Según la empresa, el método identifica el mejor algoritmo con más de **cien veces menos usuarios** que un A/B test tradicional, lo que permite probar muchas más ideas antes del A/B definitivo.

### 10. Error analysis

> **En palabras simples.** Un número medio dice que el sistema se equivoca, no por qué. El **error analysis** es abrir los casos en los que la búsqueda falló, leer las preguntas y los resultados, y agrupar los errores por causa: términos técnicos no reconocidos, preguntas ambiguas, documento ausente de la base, solucionario equivocado. Es lo que convierte una métrica en una lista de arreglos.

Las métricas agregadas dicen **cuánto**; el análisis por query dice **por qué**. Segmenta por tipo de query (head vs. tail, con código vs. en lenguaje natural, corta vs. larga) y lee las peores. De esa lectura salen las mejoras.

> **En el mundo real.** En el benchmark [**BEIR**](https://arxiv.org/abs/2104.08663), el análisis de los errores reveló un sesgo de los propios datos: como los documentos relevantes de varios datasets se habían encontrado originalmente con búsquedas por palabras, los sistemas lexicales llevaban ventaja, y los modelos densos eran castigados por encontrar documentos correctos que nadie había etiquetado. Solo la lectura de los casos, no la métrica agregada, mostró que parte de la diferencia era un defecto del solucionario.

## Errores comunes

- Reportar el NDCG sin decir el `K` ni la convención de gain.
- Comparar sistemas con conjuntos de queries distintos.
- Tratar los documentos sin juicio como irrelevantes sin darse cuenta.
- Sacar conclusiones de una diferencia de medias sin un intervalo de confianza.
- Usar los clics crudos como relevance labels.
- Optimizar el MRR en un producto en el que el usuario quiere varios resultados.

## Lecturas y videos (fin de semana)

- Manning, Raghavan & Schütze, *Introduction to Information Retrieval*, Chapter 8 (*Evaluation in information retrieval*). Disponible en línea.
- Järvelin & Kekäläinen, *Cumulated Gain-Based Evaluation of IR Techniques* (el paper del NDCG; Introduction y Section 2).
- Sakai, *Statistical Reform in Information Retrieval?* o Smucker et al., *A Comparison of Statistical Significance Tests for Information Retrieval Evaluation*.
- Joachims et al., *Accurately Interpreting Clickthrough Data as Implicit Feedback* (position bias).
- BEIR y MTEB: qué métricas reportan (NDCG@10, Recall@100) y por qué.
- Herramientas: `pytrec_eval` y `ranx`, bibliotecas de referencia para estas métricas.

## Preguntas de autoevaluación

1. Dos sistemas tienen el mismo Recall@10. ¿Cómo puede uno ser mucho mejor que el otro?
2. Calcula el MRR de tres queries cuyos primeros relevantes están en las posiciones 1, 4 y "no encontrado".
3. ¿Por qué el NDCG necesita la normalización por el ideal?
4. ¿Por qué los clics son labels sesgados?
5. ¿Cuál es la diferencia entre linear y exponential gain y cuándo tiene sentido la segunda?
6. ¿Por qué el bootstrap debe ser pareado?

## Preguntas del entrevistador

1. Probaste dos retrievers: el Sistema A tiene un `Recall@10` de 0,92 y un `MRR` de 0,41; el Sistema B tiene un `Recall@10` de 0,85 y un `MRR` de 0,78. ¿Cuál eliges para alimentar un RAG con una ventana de contexto corta y por qué ayuda `NDCG@K` cuando hay varios documentos con relevancia graduada?

## Entregable de la semana

Notebook resuelto y, en `docs/`, una tabla que compare tres sistemas con el intervalo de confianza de la diferencia entre los dos mejores.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_15_exercicio.es.ipynb) · [`semana_15_exercicio.es.ipynb`](../notebooks/semana_15_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_15_gabarito.es.ipynb) · [`semana_15_gabarito.es.ipynb`](../notebooks/semana_15_gabarito.es.ipynb) |

[← Semana 14](/03-Phase-3-Advanced-RAG/docs/Semana-14-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 16 →](/03-Phase-3-Advanced-RAG/docs/Semana-16-Conceitos.es.md)
