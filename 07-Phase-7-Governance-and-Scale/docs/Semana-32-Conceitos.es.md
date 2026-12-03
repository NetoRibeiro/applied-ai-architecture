# Semana 32 — OEC: la Métrica Correcta y el Capstone Final

**Fase 7: Governance y Engineering at Scale** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Aprender a definir el **OEC** (Overall Evaluation Criterion): la métrica única, medible en el corto plazo, que predice el valor de largo plazo y con la que se deciden los experimentos. Demostrarás con datos que una métrica fácil puede ser un misleading proxy y construirás una métrica mejor. La semana cierra el curso con el proyecto final.

## Por qué esto importa para un AI Architect

Los sistemas de IA optimizan lo que se les manda optimizar. Un recommender entrenado para clics entrega clics, incluidos los que destruyen la confianza del usuario. La decisión de mayor palanca de un líder técnico de datos no es el modelo: es la métrica. Y convencer al directorio de cambiar la métrica fácil por la correcta exige evidencia, no opinión.

## Conceptos

### 1. Qué es un OEC

> **En palabras simples.** El **OEC** (*Overall Evaluation Criterion*) es la medida única, acordada de antemano, con la que se juzgan los experimentos. Sin ella, cada equipo elige la métrica que favorece su idea, y toda prueba se vuelve un éxito. Un buen OEC puede medirse en pocas semanas y, al mismo tiempo, indica lo que la empresa quiere lograr en años.

Una medida cuantitativa del objetivo del experimento que sea:

- **Measurable in the short term** (dentro de la duración de una prueba, de 1 a 4 semanas);
- **Predictive of long-term value** (retention, LTV, ingresos a 12 meses);
- **Sensitive** (se mueve cuando el producto cambia de verdad; con una varianza lo bastante baja para detectar efectos);
- **Hard to game** (mejorarla sin mejorar el producto debe ser difícil);
- **Single** (una decisión no puede depender de elegir, después, cuál de veinte métricas mirar);
- **Understandable** (las personas tienen que entender qué están optimizando).

Conceptos vecinos: la **North Star metric** orienta la estrategia de la empresa; el OEC es su traducción operativa para las decisiones de los experimentos.

> **En el mundo real.** [Kohavi y colegas relatan](https://doi.org/10.1145/2339530.2339653) un caso de **Bing**: un defecto en el algoritmo de ranking empeoró los resultados de búsqueda. Los usuarios, sin encontrar lo que buscaban, hicieron más consultas y cliquearon más anuncios: las consultas por usuario subieron un 10% y los ingresos por usuario, un 30%. Si el criterio hubieran sido las consultas o los ingresos de corto plazo, el defecto se habría aprobado. El OEC de Bing pasó a basarse en las sesiones por usuario.

### 2. La taxonomía de métricas

> **En palabras simples.** Las métricas cumplen papeles distintos. Las **goal metrics** representan el objetivo final y cambian despacio. Las **driver metrics** son indicadores de corto plazo que anticipan el objetivo. Las **guardrail metrics** son límites que no pueden violarse. Las **debug metrics** ayudan a entender qué pasó. Confundir los papeles lleva a optimizar lo equivocado.

| Tipo | Papel | Ejemplo |
|---|---|---|
| **Goal / success metrics** | Lo que la empresa realmente quiere; lentas y ruidosas | Retention a 90 días, LTV |
| **Driver / surrogate metrics** | Se mueven rápido y anticipan el goal | Sesiones exitosas, regreso en 7 días |
| **Guardrail metrics** | No deben empeorar | Latencia, error rate, reclamos, costo |
| **Diagnostic / debug metrics** | Explican por qué se movió el OEC | Embudo por etapa, métricas por segmento |

El OEC se construye a partir de las driver metrics, se valida contra las goal metrics y se protege con guardrails.

> **En el mundo real.** El framework **HEART**, publicado por investigadores de Google ([Rodden, Hutchinson y Fu, 2010](https://doi.org/10.1145/1753326.1753687)), organiza las métricas de experiencia del usuario en cinco categorías: *Happiness*, *Engagement*, *Adoption*, *Retention* y *Task success*, cada una desglosada en objetivos, señales y métricas. Creado para los equipos de producto del propio Google, se convirtió en una referencia para abandonar el hábito de medir solo page views.

### 3. El misleading proxy

> **En palabras simples.** Un **proxy** es una métrica fácil de medir que se usa en lugar del objetivo verdadero, que es difícil de medir. El riesgo es que el proxy pueda aumentar sin que el objetivo mejore, o incluso mientras empeora. Cuando una medida se convierte en meta, las personas y los algoritmos encuentran formas de aumentarla que nadie pretendía.

Clics, tiempo de pantalla, mensajes enviados al chatbot: fáciles de medir, fáciles de mover y solo **correlacionados** con el valor. Bajo optimización, la correlación se rompe.

**Goodhart's law:** cuando una medida se vuelve objetivo, deja de ser una buena medida. La **Campbell's law** dice lo mismo sobre los indicadores sociales. El mecanismo: las personas (y los modelos) encuentran las formas más baratas de mover el número, y las más baratas rara vez son las que crean valor.

Ejemplos conocidos:

- **Bing, queries per user:** un bug que empeoró los resultados aumentó las consultas y los ingresos por usuario en el corto plazo, porque la gente tenía que volver a buscar. La métrica correcta pasó a ser **sessions per user** (el usuario vuelve) y el éxito por sesión.
- **Clickbait:** los títulos sensacionalistas aumentan el CTR y reducen la retention.
- **Engagement / time spent:** optimizar el tiempo de pantalla favorece el contenido que atrapa, no el que satisface.
- **Chatbot, messages per session:** un asistente que responde de forma incompleta genera más mensajes.
- **Support, ticket deflection:** un bot que dificulta hablar con un humano "reduce los tickets" y aumenta el churn.

En GenAI el riesgo es mayor, porque el modelo es un optimizador eficiente: lo que esté en la reward function, lo encuentra.

> **En el mundo real.** En 2025, Airbnb explicó cómo mide el valor de cada anuncio ([*How Airbnb measures listing lifetime value*](https://airbnb.tech/ai-ml/how-airbnb-measures-listing-lifetime-value/), Sanchez-Martinez et al.). La métrica fácil es el **baseline LTV**: las reservas que debería recibir un anuncio en los próximos 365 días, predichas por un modelo LightGBM a partir del precio, la ubicación, la disponibilidad y la antigüedad del anfitrión. Pero parte de esas reservas es **cannibalization**, porque el huésped habría reservado otro anuncio de todos modos. El valor real para la plataforma es el **incremental LTV**, que descuenta esas reservas. Para juzgar una campaña de marketing, Airbnb descuenta además lo que el anuncio habría recibido sin ella. Como no existe una etiqueta para lo que "habría pasado", la incrementalidad se estima con un modelo de oferta y demanda, y es alta donde hay mucha demanda y pocos anuncios. Quien mide solo el baseline LTV le acredita a la campaña reservas que solo cambiaron de anuncio.

### 4. Cómo construir un OEC

> **En palabras simples.** Construir un OEC es traducir el objetivo de largo plazo en algo medible en semanas. Se enumeran las señales de corto plazo ligadas al objetivo, se verifica con datos históricos cuáles realmente lo anticipan y se combinan esas señales en una medida, con pesos explícitos. También se incluye el costo de lo que se quiere evitar. El resultado se revisa periódicamente.

1. **Define el long-term outcome** que importa.
2. **Reúne experimentos pasados** en los que se midieron tanto las métricas de corto plazo como el outcome de largo plazo. Ese acervo (experiment repository, parte de la "institutional memory") es un activo; si no lo tienes, empieza a guardarlo ahora, manteniendo **holdout groups** de larga duración.
3. **Ajusta un surrogate index:** un modelo que prediga el efecto de largo plazo a partir de los efectos de corto plazo.
4. **Valida out-of-sample:** en los experimentos que no entraron en el ajuste, ¿el OEC acierta el **signo** del efecto de largo plazo? Es lo que importa para decidir.
5. **Simplifica** a una fórmula que las personas entiendan y no puedan manipular trivialmente: una combinación ponderada de pocas métricas.
6. **Reevalúa periódicamente:** el producto cambia y la relación entre los proxies y el valor cambia con él.

La hipótesis detrás del surrogate index (surrogacy): el tratamiento afecta el outcome de largo plazo **solo a través** de las métricas de corto plazo incluidas. Si un cambio afecta la retention por un canal que ningún proxy capta, el índice se equivoca. Por eso la validación out-of-sample y los guardrails son obligatorios.

> **En el mundo real.** En **Amazon**, el OEC inicial del sistema de correos promocionales eran los ingresos generados por los clics. Con ese criterio, mandar más correos siempre parecía bueno. El equipo incluyó entonces en el cálculo el valor perdido con cada cliente que cancelaba la suscripción y dejaba de recibir cualquier oferta futura. Con el nuevo criterio, más de la mitad de las campañas, antes consideradas positivas, pasó a tener valor negativo, según el [relato de Kohavi](https://experimentguide.com/).

### 5. Guardrail metrics

> **En palabras simples.** Las **guardrail metrics** son las métricas que un experimento no puede empeorar, aunque mejore el objetivo principal: tiempo de carga, tasa de errores, reclamos, costo. Protegen contra las ganancias obtenidas a costa de algo importante. Se define de antemano cuánto empeoramiento es tolerable; por encima de eso, el cambio no se lanza.

Métricas que no se quiere mejorar, solo **no empeorar**. Un experimento que gana en el OEC y viola un guardrail no se lanza.

- **Organizational guardrails:** latencia, error rate, crashes, costo por solicitud, ingresos, cancelaciones, reclamos.
- **Trust-related guardrails:** SRM y otras verificaciones de validez del experimento (Semana 27).
- **En IA generativa:** hallucination rate, false refusal rate, incidentes de seguridad, costo en tokens, latencia p95.

Como el objetivo es mostrar que **no empeoró**, la prueba adecuada es de **non-inferiority**, con un margen tolerable definido antes: la ausencia de una diferencia significativa en una prueba underpowered no prueba la seguridad.

> **En el mundo real.** La latencia es el guardrail más conocido. [Experimentos de **Bing**](https://doi.org/10.1145/2487575.2488217), en los que el tiempo de respuesta se aumentó a propósito, mostraron que cada 100 milisegundos de más costaban alrededor del 0,6% de los ingresos. Con ese número, cualquier funcionalidad nueva pasó a evaluarse también por el retraso que causaba: la ganancia tenía que superar el costo. Un ingeniero que hiciera el servidor 10 ms más rápido pagaba su propio salario anual.

### 6. La decisión como clasificación

> **En palabras simples.** Decidir lanzar o no lanzar es una clasificación, con dos errores posibles: lanzar algo que no funciona y dejar de lanzar algo que funciona. Como la mayoría de las ideas no funciona, una parte relevante de los resultados positivos es falsa, aun con los criterios estadísticos habituales. Es la misma lógica de la precision de la Semana 1, aplicada a las decisiones de producto.

Lanzar o no lanzar es una clasificación (Semana 1). Una mala métrica de decisión produce false positives (lanza lo que perjudica) y false negatives (descarta lo que ayudaría). Compara las métricas por la precision y el recall de las **decisiones** que generan, y por el valor de largo plazo acumulado. Es lo que hace el notebook, y es el argumento más convincente para un directorio: no "la métrica es teóricamente mejor", sino "con ella habríamos dejado de lanzar 78 cambios perjudiciales".

> **En el mundo real.** [Kohavi, Deng y Vermeer (2022)](https://doi.org/10.1145/3534678.3539160) hicieron la cuenta con tasas de éxito reales. Cuando solo el 8% de las ideas probadas son de verdad buenas, como se reportó para la búsqueda de Airbnb, alrededor del **26%** de los resultados estadísticamente significativos son falsos positivos, y no el 5% que muchos suponen. La recomendación de los autores es repetir los experimentos con resultados sorprendentes o exigir un criterio más estricto.

### 7. El efecto de segundo orden

> **En palabras simples.** Un cambio puede tener un efecto inmediato positivo y un efecto tardío negativo. Más anuncios aumentan los ingresos hoy y le enseñan al usuario a ignorar los anuncios mañana. Las notificaciones insistentes aumentan los accesos esta semana y las cancelaciones el mes siguiente. Los experimentos cortos captan el primer efecto; para ver el segundo, hay que mantener un grupo de control durante más tiempo.

La métrica no solo decide qué experimentos se lanzan; decide **qué experimentos propone el equipo**. Un equipo evaluado por clics aprende a producir cambios que generan clics. En un año, el portafolio de ideas cambia. El Paso 9 del notebook lo simula: es el costo real de un mal OEC y la razón por la que es una decisión de liderazgo, no de análisis.

> **En el mundo real.** En 2025, Meta describió cómo maneja este problema en la app de Facebook ([*How data scientists lead and drive impact at Meta*](https://medium.com/@AnalyticsAtMeta/how-data-scientists-lead-and-drive-impact-at-meta-6b5b896821b2), Distin y Wei). Mostrar más sugerencias de amistad (*People You May Know*) significa mostrar menos sugerencias de grupos (*Groups You Should Join*), y las dos elecciones tienen efectos en cadena. Con menos amigos, cada publicación recibe menos interacciones y el usuario tiende a publicar menos. Con menos miembros, los grupos desaniman a los administradores que los cuidan. Un A/B test solo observa el primer paso de esas cadenas. Por eso, a partir de años de experimentos, los data scientists de Meta estimaron los efectos indirectos (más amigos generan más publicaciones, que generan más interacciones, que generan más publicaciones) y los sumaron a los efectos observados en una métrica única, el **Facebook Ecosystem Score**. Los cambios de producto pasaron a juzgarse por su impacto de largo plazo en toda la red, y no solo por el efecto directo.

### 8. Sensibilidad y varianza

> **En palabras simples.** Una buena métrica tiene que ser **sensible**: moverse cuando el producto de verdad mejora o empeora. Las métricas muy ruidosas o muy lentas no distinguen una buena idea de una mala a tiempo. La sensibilidad se evalúa con experimentos pasados de resultado conocido: ¿la métrica habría señalado la dirección correcta? ¿Con qué frecuencia?

Un OEC perfecto que nunca alcanza la significancia es inútil. Técnicas: variance reduction (CUPED, Semana 27), winsorization o capping de outliers, métricas de tasa en lugar de totales, y la elección de componentes con mejor signal-to-noise. Hay un tradeoff entre la fidelidad al largo plazo (métricas lentas y ruidosas) y la sensibilidad (métricas rápidas y, a veces, engañosas); el OEC es el punto de equilibrio elegido conscientemente.

> **En el mundo real.** Deng y Shi, de Microsoft, describieron este proceso en el paper [*Data-Driven Metric Development for Online Controlled Experiments*](https://doi.org/10.1145/2939672.2939700) (2016). Usaron el acervo de experimentos anteriores de Bing como solucionario y evaluaron cada métrica candidata por dos propiedades: la dirección (¿se mueve hacia el lado correcto cuando el cambio es reconocidamente bueno?) y la sensibilidad (¿con qué frecuencia detecta el efecto?).

### 9. Convencer a la organización

> **En palabras simples.** Adoptar decisiones basadas en experimentos es un cambio de cultura, no solo de herramienta. La opinión de la persona de mayor rango deja de ser el criterio, y eso encuentra resistencia. Lo que convence son los casos concretos: una idea en la que nadie apostaba y que dio un gran resultado, o una idea querida que los datos mostraron perjudicial.

- Muestra **casos concretos** en los que la métrica actual y el outcome de largo plazo divergieron.
- **Cuantifica:** "si hubiéramos decidido las últimas 40 pruebas por el OEC, la retention acumulada sería X puntos mayor".
- Propón una **transición**, no una ruptura: reportar las dos métricas durante un trimestre.
- Alinea los **incentivos**: si el bono del equipo es por clics, ningún documento cambia el comportamiento.
- Formaliza la fórmula y su validación en un RFC (Semana 31), con revisión periódica.

> **En el mundo real.** En la campaña presidencial de Barack Obama de 2008, [Dan Siroker](https://www.optimizely.com/field-notes/articles/how-obama-raised-60-million-by-running-a-simple-experiment) probó combinaciones de imagen y de botón en la página de registro. El equipo prefería un video; la combinación ganadora fue una foto familiar con el botón *Learn More*, con una tasa de registro alrededor de un 40% mayor. La campaña estimó en 60 millones de dólares las donaciones adicionales. El caso se usa hasta hoy para mostrar que la intuición de los expertos se equivoca.

## Errores comunes

- Elegir la métrica que es fácil de mover y llamarla éxito.
- Veinte "primary metrics" y la elección hecha después del resultado.
- Un OEC sin guardrails.
- Validar el surrogate index en los mismos experimentos usados para ajustarlo.
- Concluir que un guardrail "no empeoró" a partir de una prueba sin power.
- Una fórmula tan compleja que nadie entiende qué está optimizando.
- No reevaluar nunca los pesos.
- Ignorar que la métrica moldea las ideas que genera el equipo.

## Lecturas y videos (fin de semana)

- Kohavi, Tang & Xu, *Trustworthy Online Controlled Experiments*: Chapters *Organizational Metrics*, *Metrics for Experimentation and the Overall Evaluation Criterion* y *Speed Matters* (un caso de estudio de guardrail).
- Athey et al., *The Surrogate Index: Combining Short-Term Proxies to Estimate Long-Term Treatment Effects More Rapidly and Precisely* (abstract e introducción).
- Kohavi et al., *Online Controlled Experiments at Large Scale* y *Seven Rules of Thumb for Web Site Experimenters* (el caso de Bing).
- Netflix Technology Blog, serie sobre experimentación y *proxy metrics*; Spotify Engineering, textos sobre guardrail metrics y non-inferiority.
- Hohnhold, O'Brien & Tang, *Focusing on the Long-term: It's Good for Users and Business* (Google; ads blindness).
- Opcional: Thomas & Uminsky, *Reliance on Metrics is a Fundamental Challenge for AI*.

## Preguntas de autoevaluación

1. Enumera las propiedades de un buen OEC.
2. Da un ejemplo, de tu contexto, de una métrica que subiría si el producto empeorara.
3. ¿Cuál es la diferencia entre un OEC y una guardrail metric? ¿Por qué los guardrails piden una prueba de non-inferiority?
4. ¿Cómo validarías que un OEC predice el largo plazo?
5. ¿Cuál es la hipótesis detrás de un surrogate index y cómo puede fallar?
6. ¿Por qué un mal OEC causa daño aunque todos los experimentos se analicen correctamente?

## Preguntas del entrevistador

1. En una búsqueda con IA, un experimento aumentó el número de clics y el tiempo de sesión de los usuarios, y el equipo quiere aprobar el cambio. ¿Por qué esa métrica puede estar escondiendo un empeoramiento de la experiencia, y cómo defines un OEC (Overall Evaluation Criterion) combinado con guardrail metrics para las decisiones ejecutivas?

## Entregable de la semana

Notebook resuelto y un memorando de una página para el directorio: "Por qué dejaremos de decidir los experimentos por clics", con los números de la simulación adaptados a tu contexto.

---

## Proyecto final del curso

Un sistema pequeño y completo, documentado como lo documentarías en el trabajo. Sugerencia de alcance:

1. **Knowledge base** de un dominio a tu elección (de 50 a 200 documentos reales y públicos).
2. **RAG pipeline** con chunking justificado, hybrid search y reranking (Fase 3).
3. **Golden set** de 50 preguntas, incluidas unanswerable questions, e informe de evaluación con Recall@K, NDCG, faithfulness y refusal rates (Semanas 15 y 16).
4. **Un componente fine-tuned** con LoRA: query router, structured extractor o el propio generator (Fase 4), comparado con zero-shot y few-shot.
5. **Interfaz agent-first:** la búsqueda expuesta como tool con input y output schemas (Semana 26).
6. **Observability:** traces por etapa y un input guardrail con un threshold justificado (Semana 25).
7. **Experiment plan:** cómo medirías el impacto en producción, con randomization unit, OEC y guardrails (Fase 6 y esta semana).
8. **Documentos:** un ADR, un model card y un manifest de reproducción (Semanas 21 y 31).

### Checklist final: lo que un AI Architect debe poder explicar

- [ ] Por qué la accuracy engaña y cómo elegir entre precision y recall según el costo del error.
- [ ] Qué mide el dot product y por qué los vector databases normalizan los embeddings.
- [ ] Qué calcula `loss.backward()` y qué controla la learning rate.
- [ ] Cómo funciona un Transformer block y por qué el costo de la attention es cuadrático.
- [ ] El multi-stage ranking funnel y la métrica correcta para cada stage.
- [ ] La RAG triad y cómo separar una retrieval failure de una generation failure.
- [ ] La fórmula de LoRA, qué cuantiza QLoRA y cuándo el fine-tuning no es la respuesta.
- [ ] Qué determina la latency y el throughput de un LLM y cómo hacer capacity planning.
- [ ] Cómo diseñar un output analítico para que lo consuma un agent.
- [ ] Cuándo usar A/B, cluster randomization, DiD, PSM, IV y synthetic control, y la hipótesis frágil de cada uno.
- [ ] Cómo escribir un ADR y volver reproducible un resultado con un comando.
- [ ] Cómo definir y defender un OEC.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_32_exercicio.es.ipynb) · [`semana_32_exercicio.es.ipynb`](../notebooks/semana_32_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_32_gabarito.es.ipynb) · [`semana_32_gabarito.es.ipynb`](../notebooks/semana_32_gabarito.es.ipynb) |

[← Semana 31](/07-Phase-7-Governance-and-Scale/docs/Semana-31-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md)
