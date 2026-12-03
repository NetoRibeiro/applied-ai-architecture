# Semana 31 — RFCs, ADRs y Reproducibility con un Comando

**Fase 7: Governance y Engineering at Scale** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Practicar dos disciplinas de quien lidera técnicamente: documentar las decisiones de arquitectura de forma que sobrevivan a quien las tomó (RFCs y ADRs) y garantizar que cualquier persona del equipo reproduzca un resultado con un único comando.

## Por qué esto importa para un AI Architect

En el nivel Staff/Principal, el trabajo deja de ser "resolver" y pasa a ser "hacer que el equipo resuelva de la misma manera, siempre". Las decisiones no documentadas se vuelven a discutir cada seis meses. Los resultados no reproducibles no pueden auditarse, compararse ni merecer confianza. Los estándares escritos y los pipelines reproducibles son la forma en que la ingeniería escala más allá de una persona: es lo que las descripciones de puesto llaman "ser referente" e "institucionalizar".

## Conceptos

### 1. RFC y ADR: papeles distintos

> **En palabras simples.** Un **RFC** (*Request for Comments*) es una propuesta escrita, hecha **antes** de la decisión, para recibir críticas de quienes se verán afectados. Un **ADR** (*Architecture Decision Record*) es el registro corto de una decisión **ya tomada**: qué se decidió y por qué. El primero sirve para discutir; el segundo, para recordar. Juntos evitan que las decisiones queden solo en la memoria de las personas.

| | RFC (Request for Comments) / Design Doc | ADR (Architecture Decision Record) |
|---|---|---|
| Momento | **Antes** de la decisión | **Después** de la decisión |
| Finalidad | Proponer, recoger objeciones, alinear | Registrar qué se decidió y por qué |
| Tamaño | 2 a 10 páginas | 1 página |
| Vida | Se discute, se revisa, se aprueba o se rechaza | Inmutable; una decisión nueva **supersedes** la anterior |
| Lector | Pares y stakeholders, ahora | Quien entre al equipo dentro de dos años |

Flujo habitual: se debate un RFC; la conclusión se convierte en uno o más ADRs. Las decisiones pequeñas y reversibles no necesitan ninguno de los dos: el costo del proceso debe ser proporcional al costo de equivocarse (las "one-way doors" merecen un documento; las "two-way doors", no).

> **En el mundo real.** Los RFCs existen desde 1969, cuando Steve Crocker escribió el [RFC 1](https://www.rfc-editor.org/rfc/rfc1) para documentar la red que llegaría a ser internet; el protocolo HTTP y el correo electrónico se definieron así. El ADR lo propuso Michael Nygard en 2011, [en un texto corto de blog](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions), y lo adoptaron organizaciones como GitHub y el gobierno británico (GOV.UK). El radar tecnológico de Thoughtworks lo clasifica como una práctica a adoptar.

### 2. Estructura de un ADR

> **En palabras simples.** Un ADR tiene pocas secciones. **Context**: la situación y las fuerzas en juego. **Decision**: lo que se decidió, en una frase afirmativa. **Consequences**: qué se vuelve más fácil y qué más difícil a partir de ahora. Y un **status**: propuesto, aceptado o reemplazado. Cabe en una página, y no se edita después: si la decisión cambia, se escribe un nuevo ADR que reemplaza al anterior.

1. **Title y número:** `ADR-0007: Usar pgvector como vector database`. El título contiene la decisión.
2. **Status:** proposed, accepted, deprecated, superseded by ADR-00XX.
3. **Context:** el problema, las fuerzas en juego, las restricciones. Hechos y mediciones, no opiniones.
4. **Options considered:** con pros y contras. Incluye "no hacer nada".
5. **Decision:** en voz activa. "Usaremos…"
6. **Consequences:** qué se vuelve más fácil, qué más difícil, qué pasa a ser obligatorio. Incluye las negativas: un ADR sin consecuencias negativas no fue pensado.
7. **Review trigger:** qué evidencia haría reabrir la decisión ("si superamos los 50 millones de vectores o el p95 excede los 200 ms").

Los ADRs viven en el repositorio, en Markdown, versionados con el código (`docs/adr/0007-usar-pgvector.md`). El conjunto forma el **decision log** del sistema. Hay plantillas listas en [`templates/`](./templates/); el formato MADR es una variante popular.

> **En el mundo real.** El formato original de Nygard tiene exactamente esas partes: título, estado, contexto, decisión y consecuencias, en archivos de texto numerados y guardados en el mismo repositorio que el código. **AWS**, en sus [guías de arquitectura](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/introduction.html), recomienda el proceso y relata su uso en proyectos con cientos de decisiones registradas. La ganancia más citada está en la llegada de nuevos integrantes, que logran entender por qué el sistema es como es.

### 3. Estructura de un RFC

> **En palabras simples.** Un RFC es más largo y lleva al lector a través del razonamiento: cuál es el problema, por qué resolverlo ahora, cuál es la propuesta, qué alternativas se consideraron y por qué se descartaron, cuáles son los riesgos y qué sigue abierto. La sección de alternativas es la más importante: muestra que la elección fue pensada.

Summary; motivation y problem statement; goals y **non-goals**; propuesta detallada; alternatives considered; risks y mitigations; rollout plan y rollback plan; success metrics; open questions.

Los **non-goals** son la sección más útil: delimitan el debate y evitan el scope creep. Las **alternatives** muestran que la propuesta no fue la primera idea que apareció.

Un buen RFC se escribe para ser **criticado**: lo bastante específico como para que alguien señale dónde está mal. El proceso importa tanto como el documento: un plazo definido para los comentarios, revisores con nombre y un responsable claro de la decisión final (el consenso total no es requisito; "disagree and commit" es legítimo).

> **En el mundo real.** El lenguaje **Rust** adopta desde 2014 [un proceso público de RFCs](https://github.com/rust-lang/rfcs) para cualquier cambio relevante. La plantilla exige secciones fijas: *Summary*, *Motivation*, explicación para los usuarios, explicación técnica, *Drawbacks*, *Rationale and alternatives* y *Unresolved questions*. Hay miles de propuestas archivadas en GitHub, aceptadas y rechazadas, con toda la discusión, lo que las vuelve un buen material de estudio sobre cómo argumentar técnicamente.

### 4. Escribir para ser leído

> **En palabras simples.** Un documento técnico solo funciona si se lee. Eso pide la conclusión al principio, frases directas, un tema por párrafo, números en lugar de adjetivos y términos definidos la primera vez que aparecen. Quien lee es alguien ocupado, que no participó de las conversaciones: el texto debe bastar por sí solo.

- La conclusión primero (el resumen cabe en cinco frases).
- Un documento, una decisión.
- Números en lugar de adjetivos: "p95 de 180 ms con 2M de vectores", no "rápido".
- Diagramas para la arquitectura (C4 model: context, container, component); Mermaid funciona directamente en GitHub.
- Di lo que **no** sabes.

> **En el mundo real.** En **Amazon**, las reuniones de decisión no usan diapositivas desde 2004, cuando Jeff Bezos las reemplazó por memorandos narrativos de hasta seis páginas. Cada reunión empieza con todos leyendo el documento en silencio. Bezos justificó la regla en [cartas y entrevistas](https://www.aboutamazon.com/news/company-news/2017-letter-to-shareholders): escribir en prosa obliga al autor a explicitar el razonamiento y las relaciones entre las ideas, algo que una lista de viñetas permite esconder.

### 5. Decisiones defendibles

> **En palabras simples.** Una decisión defendible no es la que salió bien: es la que se tomó bien con la información disponible. Para eso se registran los criterios, las alternativas, la evidencia y lo que haría cambiar de opinión al equipo. También conviene distinguir las decisiones reversibles, que pueden tomarse rápido, de las irreversibles, que merecen más análisis.

Una decisión de arquitectura se defiende con:

- **Criterios explícitos y ponderados**, definidos antes de puntuar las opciones (decision matrix).
- **Evidencia medida:** un benchmark o proof of concept con tus datos vale más que diez artículos de blog.
- **Sensitivity analysis:** ¿la decisión cambia si los pesos cambian un poco? Si la opción solo gana con un conjunto muy específico de pesos, es frágil, y eso debe constar en el documento.
- **Costo de reversión:** cuánto cuesta cambiar de opinión dentro de un año.

El notebook implementa la matriz, perturba los pesos con una distribución de Dirichlet y calcula en qué punto se invierte la decisión. Ese punto alimenta directamente el review trigger del ADR.

Una salvedad honesta: una decision matrix organiza el razonamiento, no lo reemplaza. Las notas de 1 a 5 son juicios; la transparencia sobre ellas es lo que vuelve la decisión impugnable y, por eso, confiable.

> **En el mundo real.** En la [carta a los accionistas de Amazon de 2015](https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm), Bezos distinguió las decisiones de **tipo 1**, puertas de una sola dirección, difíciles o imposibles de revertir, de las de **tipo 2**, puertas de doble dirección, en las que se puede volver atrás. Según él, las grandes empresas tienden a aplicarles a todas las decisiones el proceso pesado del tipo 1, y el resultado es la lentitud. La clasificación entró en el vocabulario de la ingeniería de software.

### 6. Estandarización: el ejemplo de los A/B tests

> **En palabras simples.** Si cada equipo hace los experimentos a su manera, los resultados no son comparables ni confiables. Estandarizar es definir en un documento común cómo calcular el tamaño de la muestra, qué verificaciones son obligatorias, qué métricas siguen todos, cómo reportar el resultado. El estándar reduce los errores y libera a las personas para pensar en lo que es específico de cada prueba.

Un RFC típico de un equipo de datos maduro: "Cómo estandarizaremos los experimentos". Define la randomization unit por tipo de producto, la primary metric y los guardrails (Semana 32), el cálculo del sample size, la duración mínima, las verificaciones obligatorias (SRM, A/A), los criterios de decisión, el tratamiento de las multiple comparisons y el formato del informe.

La tool `revisar_experimento` de la Semana 26 es la versión ejecutable de ese estándar. Ese es el camino de la institucionalización: **documento → checklist → automatización**. Un estándar que depende de que las personas lo recuerden no es un estándar.

> **En el mundo real.** Kohavi y Thomke relataron en la [*Harvard Business Review*](https://hbr.org/2017/09/the-surprising-power-of-online-experiments) (2017) que empresas como Microsoft, Amazon, Booking y Google realizan, cada una, más de **10 mil** experimentos controlados por año. A esa escala, solo funciona con una plataforma común, como ExP de Microsoft, que impone el mismo método a todos: sorteo, verificaciones automáticas y un informe estándar.

### 7. Los cinco pilares de la reproducibility

> **En palabras simples.** Para que un resultado pueda rehacerse, cinco cosas tienen que estar bajo control: el **código**, los **datos**, el **entorno** (versiones de las bibliotecas), la **configuración** (los ajustes usados) y la **aleatoriedad** (las seeds). Si una de ellas no quedó registrada, el resultado se vuelve un hecho único, que nadie puede verificar.

| Pilar | Cómo fijarlo |
|---|---|
| **Code** | Git commit registrado en el run; working tree limpia |
| **Data** | Versión o hash del conjunto exacto (DVC, Delta Lake time travel, lakeFS, snapshot inmutable) |
| **Configuration** | Archivo versionado y validado (Pydantic, Hydra); nada de parámetros escritos a mano |
| **Environment** | Versiones bloqueadas (lockfile con `uv` o `pip-tools`; imagen Docker con digest) |
| **Randomness** | Seeds fijadas y registradas, en **todos** los puntos de aleatoriedad |

Dos niveles de exigencia: **repeatability** (misma persona, mismo entorno, mismo resultado) y **reproducibility** (otra persona, otro entorno, mismo resultado). El segundo es el que importa para un equipo.

Fuentes comunes de no determinismo: split y shuffle sin seed; el orden de iteración de los sets y de los archivos en disco; operaciones de GPU no deterministas; el paralelismo; versiones distintas de las bibliotecas numéricas; y datos que cambiaron en la fuente sin que nadie lo notara.

> **En el mundo real.** En 2010, los economistas Reinhart y Rogoff publicaron un estudio muy influyente según el cual los países con deuda pública superior al 90% del PIB crecían mucho menos. En 2013, [un estudiante de posgrado](https://doi.org/10.1093/cje/bet075), al intentar reproducir el resultado con la planilla original, encontró un error de fórmula en Excel que dejaba a cinco países fuera del promedio, además de otras elecciones discutibles. Corregido, el crecimiento medio pasaba de -0,1% a 2,2%.

### 8. Reproducir con un comando

> **En palabras simples.** La prueba definitiva de reproducibility es que alguien de afuera obtenga el mismo resultado con **un único comando**, en una máquina limpia. Eso exige que la instalación de las dependencias, la obtención de los datos, el entrenamiento y la evaluación estén automatizados y documentados. Si hacen falta instrucciones orales del autor, el trabajo no es reproducible.

El objetivo es: `make reproduce` (o `python train.py --config config.json`, `dvc repro`, `mlflow run .`) en una máquina limpia produce las mismas métricas.

En la práctica eso exige:

- un **entry point** único, sin pasos manuales en un notebook;
- un **manifest** grabado en cada ejecución, con los cinco pilares, las métricas y un hash de las predicciones;
- una **prueba automática en CI** que vuelve a ejecutar un caso pequeño y lo compara con el manifest.

Que sea idéntico bit a bit no siempre es posible en GPU; se define una tolerancia para las métricas. En los pipelines con LLMs, fija `temperature=0`, la versión exacta del modelo y del prompt, y ten presente que las APIs externas no garantizan el determinismo aun así: guarda los outputs.

Los notebooks son excelentes para explorar y malos para reproducir (estado oculto, celdas fuera de orden). Lo que va a producción o a un informe oficial debe salir de un script o pipeline versionado.

> **En el mundo real.** El sitio **Papers with Code** creó en 2020 [un checklist de cinco ítems](https://github.com/paperswithcode/releasing-research-code) para repositorios de investigación (dependencias, código de entrenamiento, código de evaluación, modelos preentrenados y un README con resultados y comandos), que la NeurIPS adoptó como recomendación oficial. Un análisis de los repositorios de la conferencia mostró que los que cumplían los cinco ítems tenían una mediana de unas 200 estrellas en GitHub, contra menos de 2 de los que no cumplían ninguno.

### 9. Gobernanza de modelos

> **En palabras simples.** La **gobernanza de modelos** es el conjunto de reglas sobre quién puede poner un modelo en uso, con qué verificaciones, quién responde por él y cómo se lo sigue y se lo retira. Incluye el inventario de los modelos, la clasificación por riesgo, la aprobación antes del uso, el monitoreo y la pista de auditoría. El rigor es proporcional al daño que puede causar un error.

Juntando las piezas del curso, el registro mínimo para un modelo en producción: model card (Semana 21), dataset card (Semana 17), run y versión en el registry con lineage (Semana 24), informe de evaluación con golden set (Semanas 16 y 21), ADRs de las decisiones estructurales y el manifest de reproducción. Regulaciones como el EU AI Act y frameworks como el NIST AI RMF piden exactamente este tipo de documentación para los sistemas de mayor riesgo. Quien ya trabaja así no tiene que correr cuando llega la auditoría.

> **En el mundo real.** En los Países Bajos, la autoridad fiscal usó durante años un sistema de puntuación de riesgo para identificar fraudes en las ayudas para guarderías. Alrededor de 26 mil familias fueron [acusadas indebidamente](https://www.amnesty.org/en/documents/eur35/4686/2021/en/) y obligadas a devolver sumas altas; la nacionalidad era uno de los factores considerados. Sin supervisión ni posibilidad efectiva de impugnación, el error duró años. En enero de 2021, el gobierno neerlandés renunció a causa del escándalo.

## Errores comunes

- Un ADR que registra la decisión y omite las alternativas y las consecuencias negativas.
- Editar un ADR aceptado en lugar de crear uno nuevo que lo reemplace.
- Un RFC sin non-goals y sin plazo para los comentarios.
- Definir los pesos de la decision matrix después de puntuar las opciones.
- Fijar la seed en un lugar y olvidar los otros.
- Un `requirements.txt` sin versiones.
- "Funciona en mi máquina": no haber probado nunca la reproducción en un entorno limpio.
- Documentación que nadie logra encontrar (fuera del repositorio, sin índice).

## Lecturas y videos (fin de semana)

- Michael Nygard, *Documenting Architecture Decisions* (el texto que dio origen a los ADRs).
- `adr.github.io`: plantillas (MADR) y ejemplos; y *Architecture Decision Records* en el ThoughtWorks Technology Radar.
- Gergely Orosz (The Pragmatic Engineer), *Companies Using RFCs or Design Docs and Examples of These* y *Software Engineering RFC and Design Doc Examples and Templates*.
- *Design Docs at Google* (Malte Ubl).
- Documentación de MLflow: *MLflow Projects*; documentación de DVC: *Get Started: Data Pipelines*.
- Pineau et al., *Improving Reproducibility in Machine Learning Research* y el *ML Reproducibility Checklist*.
- Will Larson, *Staff Engineer*: capítulos *Writing engineering strategy* y *Create technical quality*.
- Opcional: Tanya Reilly, *The Staff Engineer's Path*, capítulos sobre big-picture thinking.

## Preguntas de autoevaluación

1. ¿Cuál es la diferencia de finalidad entre un RFC y un ADR?
2. ¿Por qué un ADR aceptado no se edita, sino que se supersede?
3. ¿Qué es un review trigger y por qué incluirlo?
4. Nombra los cinco pilares de la reproducibility y cómo fijar cada uno.
5. ¿Qué le agrega una sensitivity analysis a una decision matrix?
6. ¿Por qué los notebooks dificultan la reproducción y qué usar en su lugar?

## Preguntas del entrevistador

1. Un ingeniero sénior dejó el equipo y nadie logra reproducir los resultados del modelo principal ni entender por qué se eligió cierta base de datos vectorial hace seis meses. ¿Cómo estructuras los RFCs, los ADRs inmutables con review triggers y los pipelines reproducibles con un único comando?

## Entregable de la semana

Notebook resuelto; un ADR real en `docs/` (sugerencia: la elección del vector database de la Semana 12, con tus pesos); y un RFC de dos páginas: "Cómo estandarizaremos los A/B tests".

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_31_exercicio.es.ipynb) · [`semana_31_exercicio.es.ipynb`](../notebooks/semana_31_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_31_gabarito.es.ipynb) · [`semana_31_gabarito.es.ipynb`](../notebooks/semana_31_gabarito.es.ipynb) |

[← Semana 30](/06-Phase-6-Causal-Inference/docs/Semana-30-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 32 →](/07-Phase-7-Governance-and-Scale/docs/Semana-32-Conceitos.es.md)
