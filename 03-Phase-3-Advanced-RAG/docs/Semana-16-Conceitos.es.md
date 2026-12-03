# Semana 16 — RAG Evaluation: Faithfulness, Context y Capstone

**Fase 3: Advanced RAG, Search y Reranking** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Cerrar la Fase 3 evaluando con rigor un sistema RAG completo: separar la calidad del retrieval de la calidad de la generation, medir la faithfulness al contexto, medir la capacidad de negarse (abstention) y comparar configuraciones con números.

## Por qué esto importa para un AI Architect

"Parece que responde bien" no es un criterio de aceptación. Un arquitecto necesita un evaluation set, métricas definidas y un proceso que se ejecute con cada cambio de prompt, modelo, chunking o index. Sin eso, todo cambio es una apuesta, y las regresiones solo aparecen con la queja del usuario.

## Conceptos

### 1. La RAG triad

> **En palabras simples.** Un RAG puede fallar de tres formas, y la **RAG triad** mide cada una. **Context relevance**: ¿los fragmentos buscados tienen que ver con la pregunta? **Faithfulness** (o *groundedness*): ¿la respuesta dice solo lo que está en los fragmentos? **Answer relevance**: ¿la respuesta atiende lo que se preguntó? Una respuesta puede ser fiel a los fragmentos e inútil, o útil e inventada; por eso son tres medidas.

| Dimensión | Pregunta | Compara | Si falla, el culpable es |
|---|---|---|---|
| **Context relevance** | ¿Los chunks recuperados sirven para responder? | Query × context | Retrieval |
| **Faithfulness** (groundedness) | ¿Todo lo que afirma la respuesta está en el contexto? | Answer × context | Generation (hallucination) |
| **Answer relevance** | ¿La respuesta atiende la pregunta? | Answer × query | Generation / prompt |

Con ground truth disponible, se suman:

- **Context recall:** ¿se recuperó el chunk que contiene la respuesta?
- **Context precision:** de los chunks recuperados, ¿cuántos son relevantes, y están en el tope?
- **Answer correctness:** ¿la respuesta coincide con la reference answer?

Las tres primeras son **reference-free** (no necesitan solucionario y sirven para monitorear producción); las tres últimas son **reference-based** (necesitan el golden set).

> **En el mundo real.** La formulación viene de dos herramientas abiertas de 2023: **TruLens**, que acuñó el nombre *RAG triad*, y **RAGAS** ([Es et al., 2023](https://arxiv.org/abs/2309.15217)), que propuso métricas calculadas por un LLM sin exigir un solucionario humano para cada pregunta. El paper de RAGAS validó las métricas comparándolas con juicios humanos en preguntas sobre páginas de Wikipedia, y la mayor concordancia fue justamente en faithfulness.

### 2. Vuelta a la Semana 1

La faithfulness es precision: de las afirmaciones hechas, ¿cuántas tienen respaldo? Un false positive aquí es una hallucination entregada al usuario. El context recall es recall: de la información necesaria, ¿cuánto se recuperó? Y la negativa correcta ("no encontré") es un true negative que casi nadie mide.

Fiel no es lo mismo que correcto:

- **Fiel y equivocada:** el contexto recuperado está desactualizado y la respuesta lo reproduce fielmente.
- **Correcta e infiel:** el modelo ignoró el contexto y respondió con conocimiento parametric que, por casualidad, era correcto. En un sistema corporativo eso es un defecto: la respuesta no es rastreable.

### 3. Cómo medir la faithfulness

> **En palabras simples.** Medir la **faithfulness** es revisar la respuesta frase por frase. Se divide la respuesta en afirmaciones simples y, para cada una, se verifica si los fragmentos proporcionados la sostienen. La nota es la fracción de afirmaciones sostenidas. Esa revisión la pueden hacer personas, un modelo de inferencia textual (**NLI**) o un LLM que actúa como juez.

**NLI (Natural Language Inference).** Un modelo clasifica el par (premise = contexto, hypothesis = afirmación) en *entailment*, *neutral* o *contradiction*. Rápido, local, determinista y barato. Limitaciones: se degrada con contextos largos (truncation en 512 tokens) y con respuestas que combinan varios chunks. Buena práctica: dividir la respuesta en frases y verificar cada una contra cada chunk, agregando por el máximo.

**LLM-as-a-judge.** El procedimiento de RAGAS: (1) un LLM descompone la respuesta en **atomic claims**; (2) para cada claim, un LLM juzga si el contexto la respalda; (3) `faithfulness = claims respaldadas / total de claims`. Más flexible y más caro.

Cuidados con los LLM judges:

- **Valídalos contra humanos:** mide la concordancia (Cohen's kappa, o simplemente la precision y el recall del judge) en una muestra de 50 a 100 casos anotados.
- Usa una **rubric** explícita y, de preferencia, una salida binaria o de pocas categorías; las escalas de 1 a 10 son ruidosas.
- Pide el razonamiento antes del veredicto.
- Usa un judge más fuerte que el modelo evaluado, y de preferencia de otra familia (self-preference bias).
- Fija `temperature=0` y versiona el prompt del judge como código.

**Frameworks:** RAGAS, DeepEval, TruLens y las evals de Phoenix y LangSmith empaquetan estas métricas. Esta semana las implementas para entender qué calculan los frameworks; en un proyecto real, úsalos.

> **En el mundo real.** **FActScore** ([Min et al., 2023](https://arxiv.org/abs/2305.14251)) aplicó este método a biografías generadas por LLMs, verificando cada afirmación contra Wikipedia. El ChatGPT de la época alcanzó solo un **58%** de afirmaciones respaldadas, y la tasa caía todavía más para personas menos conocidas. El estudio también mostró que un evaluador automático reproducía el juicio humano con un error inferior al 2%, lo que hizo viable medir a escala.

### 4. Answer correctness

> **En palabras simples.** La **answer correctness** compara la respuesta del sistema con una respuesta de referencia. Compararlas palabra por palabra es injusto: *1945* y *en el año 1945* dicen lo mismo. Compararlas por significado, con embeddings o con un LLM juez, es más justo y exige cuidado, porque el juez también se equivoca. En la práctica, se combina más de una medida y se valida el juez con una muestra revisada por personas.

En orden creciente de calidad y costo:

- **Exact match / F1 de tokens:** solo para respuestas cortas y factuales.
- **Semantic similarity** entre los embeddings de la respuesta y de la referencia: barata; no distingue "10 días" de "20 días" (frases casi idénticas, hechos opuestos).
- **LLM judge con la referencia:** la más confiable para respuestas abiertas.

En el notebook usamos similarity como filtro inicial; conoce su límite.

> **En el mundo real.** El estudio [*Evaluating Open-Domain Question Answering in the Era of Large Language Models*](https://arxiv.org/abs/2305.06984) (Kamalloo et al., 2023) reevaluó a mano respuestas a preguntas de Natural Questions. La métrica tradicional de coincidencia exacta de texto subestimaba mucho a los LLMs: una gran parte de las respuestas marcadas como equivocadas eran correctas, solo que estaban escritas de otra forma o eran más completas que el solucionario. Con evaluación humana, el orden de los sistemas cambió.

### 5. Abstention

> **En palabras simples.** La **abstention** es la capacidad de decir *no lo sé* cuando la respuesta no está en los documentos. Un sistema que nunca se abstiene inventa; uno que se abstiene demasiado es inútil. Se mide como un clasificador: de las preguntas sin respuesta, ¿en cuántas se abstuvo? De las que tenían respuesta, ¿en cuántas se negó sin necesidad?

Dos tasas que tiran en direcciones opuestas:

- **Correct refusal rate:** de las preguntas sin respuesta en la base, ¿en cuántas se negó el sistema? Baja → hallucination.
- **False refusal rate:** de las preguntas con respuesta, ¿en cuántas se negó indebidamente? Alta → sistema inútil.

El prompt de grounding y el `k` mueven el equilibrio. Medir solo una de las dos lleva a optimizar en la dirección equivocada.

> **En el mundo real.** El dataset **SQuAD 2.0** ([Rajpurkar et al., Stanford, 2018](https://arxiv.org/abs/1806.03822)) agregó al original más de 50 mil preguntas **sin respuesta** en el texto, escritas para parecer respondibles. Un sistema que obtenía un 86% de F1 en la versión anterior bajó al 66% en la nueva: los modelos sabían encontrar respuestas, pero no sabían reconocer que no estaban. Saber abstenerse pasó a tratarse como una capacidad que se mide por separado.

### 6. El golden set

> **En palabras simples.** El **golden set** es el examen oficial de tu sistema: un conjunto de preguntas con las respuestas correctas y los documentos que las respaldan, revisado por quien conoce el tema. Debe reflejar las preguntas reales de los usuarios, incluir casos difíciles y preguntas sin respuesta. Es pequeño, de decenas a unos pocos cientos de ítems, y es el activo más valioso del proyecto.

- De 50 a 200 preguntas **reales** de usuarios (logs, tickets, entrevistas), con reference answer y documento fuente.
- Incluye **unanswerable questions**.
- Incluye casos difíciles: multi-hop (varias fuentes), negaciones, números, siglas, preguntas ambiguas, preguntas sobre contenido desactualizado.
- Versiónalo junto con el código. Cada bug de producción se vuelve un caso nuevo (es un regression test).
- **Synthetic test sets:** un LLM puede generar preguntas a partir de los chunks. Sirve para empezar y para tener volumen; las preguntas tienden a ser más fáciles y más parecidas al texto que las reales. Revisa una muestra.

> **En el mundo real.** Google mantiene, [según sus propias publicaciones](https://www.google.com/search/howsearchworks/how-search-works/rigorous-testing/), unos 16 mil evaluadores externos que juzgan los resultados de búsqueda siguiendo un manual público de más de 150 páginas, las *Search Quality Rater Guidelines*. Esos juicios no cambian los resultados directamente: sirven de solucionario para evaluar los cambios del algoritmo antes del lanzamiento. Es el mismo papel del golden set, a escala industrial.

### 7. Component-wise vs. end-to-end

> **En palabras simples.** Evaluar **end-to-end** es mirar solo la respuesta final. Evaluar **component-wise** es medir cada etapa: ¿la búsqueda trajo el fragmento correcto? ¿El modelo lo usó bien? La evaluación final dice si hay un problema; la por componente dice dónde. Si la búsqueda no trae el documento, mejorar el prompt no sirve de nada.

Evalúa el retriever por separado (Recall@K, NDCG; Semana 15), el generator por separado (dado el contexto correcto, ¿la respuesta es fiel?) y el sistema entero. La evaluación por componente dice **dónde** invertir.

| | Generation fiel | Generation infiel |
|---|---|---|
| **Contexto correcto recuperado** | Éxito | Generation failure: ajustar el prompt o el modelo |
| **Contexto correcto ausente** | Debería haberse negado; verifícalo | Hallucination por falta de contexto: corregir el retrieval **y** el prompt de negativa |

Clasificar cada error en una de estas celdas convierte "el RAG está mal" en una lista de trabajo priorizada.

> **En el mundo real.** El benchmark **RGB** ([Chen et al., 2023](https://arxiv.org/abs/2309.01431)) separó las capacidades que necesita un LLM dentro de un RAG y probó cada una por separado: resistir los fragmentos irrelevantes, negarse cuando ningún fragmento contiene la respuesta, combinar información de varios fragmentos y manejar fragmentos con errores. Los modelos evaluados mostraron debilidades distintas en cada ítem, algo invisible en una nota única.

### 8. Comparar configuraciones

> **En palabras simples.** Para decidir entre dos configuraciones de RAG, se comparan las dos **con las mismas preguntas** y se verifica si la diferencia supera el ruido. Como las evaluaciones con un LLM juez varían entre ejecuciones y los golden sets son pequeños, una diferencia de dos puntos puede no ser nada. El **bootstrap** pareado da un intervalo de confianza para la diferencia.

Cambia **una variable por vez** (chunk size, `k`, reranker, prompt, modelo) y compara con el mismo golden set. Con 50 a 200 casos, las diferencias pequeñas son ruido: usa el bootstrap de la Semana 15. Registra cada ejecución (configuración, métricas, versión del golden set) como un experimento rastreable (Semana 24).

> **En el mundo real.** El uso del bootstrap para comparar sistemas de lenguaje lo popularizó [Koehn (2004)](https://aclanthology.org/W04-3250/), en traducción automática: mostró que, con unos pocos cientos de frases de prueba, las diferencias pequeñas en la métrica BLEU muchas veces no eran significativas, y propuso remuestrear el conjunto de prueba para estimar la confianza. El mismo procedimiento se aplica directamente a un golden set de RAG.

### 9. Continuous evaluation

> **En palabras simples.** La evaluación no termina con el lanzamiento. Los documentos cambian, las preguntas de los usuarios cambian y el propio LLM puede ser actualizado por el proveedor. La **continuous evaluation** es ejecutar el golden set automáticamente con cada cambio y tomar muestras de respuestas reales de producción para revisarlas, de modo que el equipo detecte un empeoramiento antes que los usuarios.

- **Offline (CI):** el golden set se ejecuta en cada pull request que toca el prompt, el modelo, el chunking o el index. Un threshold por métrica bloquea las regresiones.
- **Online:** una muestra del tráfico de producción se evalúa con las métricas reference-free, además de las señales del usuario (pulgar arriba/abajo, reformulación de la pregunta, derivación a un humano).
- El ciclo: traces de producción → revisión de errores → casos nuevos en el golden set → corrección → reevaluación. La Semana 25 trata la observabilidad que alimenta este ciclo.

> **En el mundo real.** El estudio [*How Is ChatGPT's Behavior Changing over Time?*](https://arxiv.org/abs/2307.09009) (Chen, Zaharia y Zou, 2023) comparó las versiones de marzo y de junio de 2023 de GPT-4 en las mismas tareas. En una de ellas, identificar números primos, la accuracy cayó del 84% al 51%, sin aviso a los usuarios de la API. El estudio es el argumento más citado para fijar la versión del modelo y mantener tests de regresión propios.

## Errores comunes

- Evaluar solo end-to-end y no saber si el problema es el retrieval o la generation.
- Un golden set sin unanswerable questions.
- Confiar en un LLM judge que nunca se comparó con un juicio humano.
- Usar la semantic similarity como medida de corrección factual.
- Cambiar tres cosas a la vez y atribuirle la ganancia a una.
- Un golden set construido solo con preguntas sintéticas fáciles.

## Lecturas y videos (fin de semana)

- Es et al., *RAGAS: Automated Evaluation of Retrieval Augmented Generation* (paper corto) y la sección *Metrics* de la documentación de RAGAS.
- Documentación de TruLens: *The RAG Triad*.
- Hamel Husain, *Your AI Product Needs Evals* y *Creating a LLM-as-a-Judge That Drives Business Results*.
- Eugene Yan, *Patterns for Building LLM-based Systems & Products* (secciones *Evals* y *RAG*) y *Evaluating the Effectiveness of LLM-Evaluators*.
- Zheng et al., *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena* (los sesgos de los LLM judges).
- Opcional: Honovich et al., *TRUE: Re-evaluating Factual Consistency Evaluation* (NLI para faithfulness).

## Preguntas de autoevaluación

1. ¿Una respuesta puede ser fiel y equivocada? ¿Y correcta e infiel? Da un ejemplo de cada una.
2. ¿Por qué incluir unanswerable questions en el golden set?
3. Tu RAG tiene un context recall de 0,95 y una faithfulness de 0,70. ¿Dónde está el problema?
4. ¿Qué riesgos tiene usar un LLM judge sin validarlo, y cómo se valida?
5. ¿Por qué la semantic similarity es una medida débil de la answer correctness?
6. ¿Cuál es la diferencia entre las métricas reference-free y reference-based y dónde se usa cada una?

## Preguntas del entrevistador

1. Los usuarios se quejan de que el chatbot de RAG está alucinando. ¿Cómo separas cuantitativamente si la falla vino del retriever (Context Recall/Precision bajos) o del generador (Faithfulness baja), y cómo armas un conjunto de evaluación continua antes de aprobar cambios en el prompt o en los chunks?

## Entregable de la semana

Notebook resuelto, la tabla comparativa de configuraciones y un informe de una página en `docs/` con: las métricas, los tres peores errores clasificados en la matriz de diagnóstico y la próxima mejora que harías.

### Checkpoint de la Fase 3

Deberías poder, sin consultar: dibujar el multi-stage ranking funnel; definir Recall@K, MRR y NDCG; explicar HNSW y sus tres parámetros; nombrar la RAG triad y decir quién es el culpable cuando falla cada dimensión.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_16_exercicio.es.ipynb) · [`semana_16_exercicio.es.ipynb`](../notebooks/semana_16_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_16_gabarito.es.ipynb) · [`semana_16_gabarito.es.ipynb`](../notebooks/semana_16_gabarito.es.ipynb) |

[← Semana 15](/03-Phase-3-Advanced-RAG/docs/Semana-15-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 17 →](/04-Phase-4-Fine-Tuning/docs/Semana-17-Conceitos.es.md)
