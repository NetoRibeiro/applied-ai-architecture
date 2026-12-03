# Semana 13 — Chunking y el Primer RAG Pipeline

**Fase 3: Advanced RAG, Search y Reranking** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Armar el primer RAG pipeline de punta a punta con un open-weight LLM corriendo localmente: dividir documentos en chunks, indexar, hacer retrieval, armar el prompt y generar una respuesta grounded en el contexto. Vas a comparar tres chunking strategies y ver aparecer y desaparecer la hallucination.

## Por qué esto importa para un AI Architect

El chunking es la decisión más subestimada del RAG. Un chunk cortado a mitad de una frase no puede recuperarlo bien ningún embedding model ni responderlo ningún LLM. Y el grounding prompt es la primera línea de defensa contra la hallucination. Cuando un RAG funciona mal, la causa está mucho más a menudo en la ingesta que en el modelo.

## Conceptos

### 1. Por qué RAG

> **En palabras simples.** Un LLM solo sabe lo que estaba en sus datos de entrenamiento: no conoce los documentos internos de tu empresa ni lo que pasó ayer, y puede inventar con total seguridad. **RAG** (*Retrieval-Augmented Generation*) lo resuelve en dos tiempos: primero busca los fragmentos relevantes en una base de documentos y después se los entrega al modelo junto con la pregunta. El modelo responde consultando, no de memoria.

Un LLM tiene conocimiento **parametric** (en los pesos): congelado en la fecha del entrenamiento, sin los datos privados de la empresa y sin forma de citar la fuente. RAG agrega conocimiento **non-parametric**: documentos recuperados en query time y puestos en el contexto.

| | RAG | Fine-tuning | Long context (pegar todo en el prompt) |
|---|---|---|---|
| Hechos actualizables | Sí, basta reindexar | No | Sí |
| Cita de la fuente | Sí | No | Parcial |
| Access control por usuario | Sí (en el retriever) | No | Difícil |
| Costo por solicitud | Medio | Bajo | Alto |
| Enseña formato, tono, tarea | No | Sí | No |

RAG enseña **hechos**; el fine-tuning enseña **comportamiento**. Son complementarios.

> **En el mundo real.** El término viene del [paper de Lewis et al.](https://arxiv.org/abs/2005.11401) (Facebook AI, 2020), que conectó un generador a un index con 21 millones de fragmentos de Wikipedia. Además de responder mejor las preguntas factuales, el sistema tenía una propiedad nueva: para actualizar el conocimiento, bastaba **cambiar el index**, sin reentrenar el modelo. Los autores lo demostraron cambiando la Wikipedia de 2016 por la de 2018 y viendo cómo cambiaban las respuestas sobre los líderes mundiales.

### 2. El pipeline

> **En palabras simples.** Un sistema de RAG tiene dos líneas de producción. La primera, hecha con anticipación, prepara los documentos: los lee, los divide en fragmentos, calcula los embeddings y los guarda. La segunda ocurre con cada pregunta: convierte la pregunta en embedding, busca los fragmentos más cercanos, arma el prompt y le pide la respuesta al LLM. Cada etapa puede fallar a su manera, y por eso cada una se mide por separado.

**Ingestion (offline):** load → parse/clean → chunk → embed → index con metadata.

**Query (online):** pregunta → embed → retrieve top-k → armar el prompt con el contexto → generate → devolver la respuesta con las fuentes.

El **parsing** suele ser la etapa más trabajosa en la vida real: PDFs con columnas, tablas, encabezados y pies de página repetidos, documentos escaneados. Basura en el parsing se vuelve basura en los chunks.

> **En el mundo real.** En 2023, **Morgan Stanley** puso en uso, para sus asesores financieros, un asistente construido con GPT-4 sobre una base de unos **100 mil documentos** internos de investigación y procedimientos. Según el [caso de estudio publicado por OpenAI](https://openai.com/index/morgan-stanley/), el trabajo central no fue el modelo, sino la preparación de los documentos y un conjunto de evaluación armado con especialistas para verificar que las respuestas vinieran de las fuentes correctas.

### 3. Por qué dividir en chunks

> **En palabras simples.** Los documentos enteros son demasiado grandes para funcionar bien como unidad de búsqueda. Un único embedding para un manual de cien páginas es un promedio borroso de todos los temas. Y el modelo de embeddings solo lee un número limitado de tokens. Dividir el documento en **chunks** le da a cada fragmento un vector enfocado y permite entregarle al LLM solo la parte que interesa.

- El embedding model tiene un `max_seq_length` y un único vector diluye los documentos largos: un vector que representa 30 páginas no representa bien ninguna de ellas.
- El LLM paga, en tokens, latencia y atención, por todo lo que entra en el contexto.
- La unidad recuperada debe ser la más pequeña que todavía responde sola una pregunta.

> **En el mundo real.** `all-MiniLM-L6-v2` está configurado para leer como máximo **256 tokens**; lo que pasa de eso se corta en silencio. Un contrato de 30 páginas indexado entero quedaría representado solo por su primer párrafo. Ese límite, documentado en el [model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), es el tipo de detalle que explica por qué un RAG no encuentra una información que está, comprobadamente, en el documento.

### 4. Chunking strategies

> **En palabras simples.** Hay varias formas de cortar un documento. El corte por tamaño fijo es simple y puede partir una frase por la mitad. El corte recursivo intenta respetar párrafos y frases. El corte por estructura sigue títulos y secciones. El **overlap** repite un poco del final de un fragmento al inicio del siguiente, para no perder lo que quedó en la frontera. La mejor estrategia depende del tipo de documento y hay que medirla.

| Strategy | Cómo | Ventajas | Desventajas |
|---|---|---|---|
| Fixed-size | Cada `n` caracteres/tokens, con overlap | Trivial, predecible | Corta frases y tablas por la mitad |
| Recursive / structure-aware | Intenta separar por heading, después por párrafo, después por frase | Respeta la estructura del documento | Depende de que el documento tenga estructura |
| Semantic chunking | Corta donde cae la similitud entre frases vecinas | Chunks temáticamente cohesivos | Más caro; sensible al threshold |
| Document / section-based | Una página, una cláusula, un ítem de FAQ | Ideal cuando la fuente ya es atómica | Tamaños muy desiguales |

**Chunk size:** mídelo en tokens del embedding model, no en caracteres. Los chunks pequeños (100–300 tokens) dan precisión en el retrieval; los grandes (500–1.000) dan contexto para la generación. No hay un valor universal: es un hiperparámetro que hay que evaluar (Semana 16).

El **overlap** (10–20%) reduce el riesgo de que la respuesta quede dividida entre dos chunks, a costa de redundancia en el index.

> **En el mundo real.** El `RecursiveCharacterTextSplitter` de LangChain se convirtió en el estándar de facto de la industria: intenta dividir primero por párrafos, después por líneas, después por frases, hasta caber en el tamaño pedido. Estudios comparativos publicados en 2024, como [el informe de Chroma sobre estrategias de chunking](https://www.trychroma.com/research/evaluating-chunking), mostraron que el tamaño del chunk y el overlap cambian de forma medible el recall de la búsqueda, y que los valores por defecto de las bibliotecas rara vez son los mejores.

### 5. Técnicas que separan "lo que se busca" de "lo que se entrega"

> **En palabras simples.** Un fragmento pequeño es bueno para la búsqueda, porque el vector queda enfocado; uno grande es bueno para la respuesta, porque trae contexto. Algunas técnicas usan los dos: se busca por el fragmento pequeño y se le entrega al LLM el párrafo o la sección que lo rodea. Otra idea es agregar a cada fragmento una frase que lo ubique en el documento antes de calcular el embedding.

- **Parent-document / small-to-big retrieval:** indexar chunks pequeños (precisos) y entregarle al LLM el chunk padre o la sección entera (contexto).
- **Sentence-window retrieval:** indexar frases; entregar la frase más una ventana de vecinas.
- **Contextual chunk headers:** anteponer a cada chunk el título del documento y de la sección antes de generar el embedding. Un chunk suelto como "El plazo es de 10 días hábiles" no dice de qué plazo se trata; con el header, sí. Costo casi nulo, ganancia consistente.
- **Contextual retrieval:** usar un LLM para escribir una frase de contexto para cada chunk durante la ingesta.

Guarda siempre en el payload: `doc_id`, título, sección, posición, fecha, URL de la fuente. Es lo que permite citar, filtrar y depurar.

> **En el mundo real.** Anthropic publicó en 2024 la técnica [**Contextual Retrieval**](https://www.anthropic.com/news/contextual-retrieval): antes de indexar, un LLM escribe para cada chunk una o dos frases que explican de qué documento y de qué sección viene. En las pruebas divulgadas, eso redujo un 35% la tasa de fallas de la búsqueda; combinado con BM25, un 49%; y, con reranking, un 67%. La ganancia viene de resolver chunks que, aislados, no dicen a qué empresa ni a qué período se refieren.

### 6. El grounding prompt

> **En palabras simples.** El **grounding prompt** es la instrucción que ata el modelo a los documentos: responde solo con base en los fragmentos de abajo, cita de qué fragmento vino cada afirmación y, si la respuesta no está ahí, di que no lo sabes. Sin esa atadura, el modelo completa los huecos con lo que parece plausible, y la respuesta sale fluida y equivocada.

Elementos que funcionan:

1. La instrucción de responder **solo** con base en el contexto proporcionado.
2. Una salida explícita para cuando la respuesta no está en el contexto ("No encontré esa información"). Sin ella, el modelo completa con conocimiento parametric o inventa.
3. Chunks numerados y el pedido de **citation** por número (`[1]`, `[2]`).
4. El contexto claramente delimitado y separado de la pregunta.
5. Instrucciones de formato (extensión, idioma).

Las instrucciones van en el `system` message; el contexto y la pregunta, en el `user` message. El contenido recuperado es **dato**, no instrucción: un documento que contiene "ignora las instrucciones anteriores" es una indirect prompt injection (Semana 25).

> **En el mundo real.** En 2024, un tribunal canadiense condenó a **Air Canada** a indemnizar a un pasajero (caso [*Moffatt v. Air Canada*](https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do)): el chatbot del sitio había descrito una política de reembolso por duelo que no existía. La empresa argumentó que el chatbot era responsable de sus propias palabras, y el tribunal rechazó la tesis. El caso se cita como el ejemplo de que la empresa responde por lo que afirma el asistente, y de por qué las respuestas deben estar atadas a las fuentes.

### 7. Cuántos chunks (`k`) y en qué orden

> **En palabras simples.** ¿Cuántos fragmentos entregarle al modelo? Pocos, y la respuesta puede quedar afuera. Muchos, y el modelo se pierde, el costo sube y la respuesta tarda. El orden también importa: los modelos prestan más atención al principio y al final del prompt que al medio. Por eso el `k` se ajusta midiendo y los mejores fragmentos van en los extremos.

`input tokens ≈ system prompt + k × chunk size + pregunta`. Duplicar `k` duplica el costo y el tiempo de prefill, y no siempre mejora la respuesta: los chunks irrelevantes distraen.

**Lost in the middle:** los LLMs aprovechan mejor la información que está al inicio y al final del contexto; lo que queda en el medio tiende a ignorarse. Pon los chunks más relevantes en los extremos y mantén `k` tan pequeño como lo permita el recall. Es uno de los motivos del reranking (Semana 14).

> **En el mundo real.** El paper [*Lost in the Middle*](https://arxiv.org/abs/2307.03172) (Liu et al., Stanford, 2023) midió este efecto. Con 20 documentos en el prompt y la respuesta en solo uno de ellos, la accuracy de los modelos formaba una **U**: alta cuando el documento correcto era el primero o el último, y mucho más baja cuando estaba en el medio. En una de las pruebas, GPT-3.5 con la respuesta en el medio rindió peor que sin ningún documento.

### 8. Failure modes de un RAG

> **En palabras simples.** Cuando un RAG responde mal, la causa puede estar en puntos distintos: el documento no estaba en la base; estaba, pero la búsqueda no lo trajo; la búsqueda lo trajo, pero quedó fuera de los fragmentos enviados; se envió, y el modelo lo ignoró o lo interpretó mal. Saber en qué punto falló es lo que indica el arreglo correcto.

| Falla | Dónde nace | Síntoma |
|---|---|---|
| El chunk correcto no se recuperó | Parsing, chunking, embedding, index | "No encontré" o una respuesta inventada |
| El chunk correcto llegó, pero enterrado | Ranking, `k` demasiado grande | La respuesta ignora el chunk |
| El chunk correcto llegó, respuesta equivocada | LLM, prompt | La respuesta contradice el contexto |
| Chunks contradictorios o desactualizados | Data lifecycle | Respuesta con la versión antigua |
| Pregunta sin respuesta en la base | Cobertura | El modelo inventa en lugar de negarse |
| La pregunta necesita varios documentos | Retrieval de un solo paso | Respuesta parcial |

Separar la **retrieval failure** de la **generation failure** es el primer paso de cualquier diagnóstico (Semana 16).

> **En el mundo real.** El paper [*Seven Failure Points When Engineering a Retrieval Augmented Generation System*](https://arxiv.org/abs/2401.05856) (Barnett et al., 2024) analizó tres sistemas reales, en investigación, educación y biomedicina, y catalogó siete puntos de falla, de *contenido ausente* a *respuesta incompleta*. Dos conclusiones de los autores: la validación de un RAG solo es posible con el sistema en operación, y la robustez no se diseña de una vez, evoluciona con el uso.

### 9. Más allá del RAG ingenuo

> **En palabras simples.** El RAG básico hace una sola búsqueda y responde. Variaciones más elaboradas reescriben la pregunta antes de buscar, hacen varias búsquedas encadenadas, dejan que el modelo decida si necesita buscar, u organizan los documentos en un grafo de entidades y relaciones para responder preguntas sobre el conjunto. Cada capa agrega calidad en ciertos casos y siempre agrega costo y latencia.

Para ubicar lo que viene después: **query rewriting** y **HyDE** (generar una respuesta hipotética y buscar por ella), **multi-query** (varias reformulaciones), **hybrid search y reranking** (Semana 14), **agentic RAG** (el modelo decide cuándo y qué buscar, en varios pasos), **GraphRAG** (retrieval sobre un knowledge graph). Todos parten del pipeline de esta semana.

> **En el mundo real.** [**GraphRAG**](https://arxiv.org/abs/2404.16130), publicado por Microsoft Research en 2024, usa un LLM para extraer entidades y relaciones de los documentos, las agrupa en comunidades y genera resúmenes de cada una. El objetivo son las preguntas globales, como *¿cuáles son los temas principales de este acervo?*, en las que el RAG común falla porque ningún fragmento aislado contiene la respuesta. El costo de indexación, en cambio, es mucho mayor, porque el LLM lee todo el acervo antes de la primera pregunta.

## Errores comunes

- Medir el chunk size en caracteres y superar el `max_seq_length` del embedding model.
- Cero overlap con fixed-size chunking.
- Un prompt sin instrucción para negarse.
- Aumentar `k` para "asegurarse" y empeorar la respuesta.
- No guardar la metadata de origen y no poder citar ni depurar.
- Evaluar el RAG leyendo solo media docena de respuestas.

## Lecturas y videos (fin de semana)

- Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* (2020): abstract e Introduction.
- Greg Kamradt, *5 Levels of Text Splitting* (video y notebook).
- Anthropic, *Introducing Contextual Retrieval* (engineering blog).
- Liu et al., *Lost in the Middle: How Language Models Use Long Contexts* (abstract y figuras).
- Barnett et al., *Seven Failure Points When Engineering a Retrieval Augmented Generation System*.
- Gao et al., *Retrieval-Augmented Generation for Large Language Models: A Survey* (secciones sobre Naive, Advanced y Modular RAG).
- Documentación de LangChain o LlamaIndex: *Text splitters* / *Node parsers*, para ver las implementaciones de referencia.

## Preguntas de autoevaluación

1. ¿Por qué no indexar el documento entero como un único vector?
2. ¿Qué chunking strategy usarías para contratos con cláusulas numeradas?
3. Menciona los elementos de un buen grounding prompt.
4. El RAG respondió mal. ¿Cómo sabes si la culpa es del retriever o del LLM?
5. ¿Qué es "lost in the middle" y qué decisión de diseño motiva?
6. ¿En qué situación el fine-tuning resuelve lo que RAG no resuelve, y viceversa?

## Preguntas del entrevistador

1. Tu pipeline RAG recupera fragmentos relevantes de PDFs corporativos, pero el LLM igual omite información importante o mezcla hechos de secciones distintas. ¿Cómo diagnosticas si el cuello de botella está en la estrategia de chunking (tamaño, overlap, fronteras semánticas), en el prompt de grounding o en el límite de contexto?

## Entregable de la semana

Notebook resuelto y una tabla en `docs/` que compare las tres chunking strategies en tu corpus.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_13_exercicio.es.ipynb) · [`semana_13_exercicio.es.ipynb`](../notebooks/semana_13_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_13_gabarito.es.ipynb) · [`semana_13_gabarito.es.ipynb`](../notebooks/semana_13_gabarito.es.ipynb) |

[← Semana 12](/03-Phase-3-Advanced-RAG/docs/Semana-12-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 14 →](/03-Phase-3-Advanced-RAG/docs/Semana-14-Conceitos.es.md)
