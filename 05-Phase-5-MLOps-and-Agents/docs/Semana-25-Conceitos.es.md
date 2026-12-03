# Semana 25 — Observability y Guardrails

**Fase 5: MLOps, Deployment y Agent-First Products** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Instrumentar una aplicación de LLM para que cada solicitud sea observable (traces y spans), construir un input guardrail contra la prompt injection evaluado con las métricas de la Semana 1 y detectar drift en el comportamiento del sistema a lo largo del tiempo.

## Por qué esto importa para un AI Architect

Los sistemas de LLM fallan en silencio: no se lanza ninguna excepción cuando el modelo alucina, cuando el retriever trae el chunk equivocado o cuando un usuario esquiva las instrucciones. Sin observability, descubres el problema por la queja del cliente; sin guardrails, por el periódico.

## Conceptos

### 1. Monitoring vs. observability

> **En palabras simples.** El **monitoring** es seguir indicadores definidos de antemano y avisar cuando superan el límite: el tablero del auto. La **observability** es tener registro suficiente para investigar un problema que nadie previó: la caja negra del avión. Los sistemas con LLM fallan de maneras inesperadas, y por eso necesitan los dos.

El **monitoring** responde preguntas previstas ("¿la latencia pasó de 2 s?"). La **observability** permite investigar preguntas no previstas ("¿por qué esta respuesta específica salió mal?"). Los tres pilares clásicos son logs, metrics y traces; en las aplicaciones de LLM, el trace es el más importante, porque una solicitud pasa por varias etapas no deterministas.

> **En el mundo real.** El libro [*Site Reliability Engineering*](https://sre.google/sre-book/monitoring-distributed-systems/), de Google (2016), consolidó los **four golden signals** que todo servicio debería monitorear: latencia, tráfico, errores y saturación. En las aplicaciones con LLM, esos cuatro siguen siendo necesarios y no alcanzan: un servicio puede estar rápido, sin errores y con holgura, y aun así responder mal. De ahí la necesidad de registrar también el contenido de cada interacción.

### 2. Trace y span

> **En palabras simples.** Un **trace** es el registro completo del camino de un pedido por el sistema. Cada etapa del camino es un **span**: la búsqueda en los documentos, la llamada al LLM, la ejecución de una herramienta. Cada span guarda cuándo empezó, cuánto duró, qué entró y qué salió. Con el trace se ve dónde se gastó el tiempo y en qué punto se torció la respuesta.

Un **trace** es el registro de una solicitud de punta a punta. Es un árbol de **spans**: cada span es una etapa (query understanding, retrieval, reranking, generation, tool call) con:

- `trace_id`, `span_id`, `parent_span_id` (la estructura del árbol);
- start time y duration;
- inputs y outputs;
- **attributes**: modelo, temperature, input/output tokens, costo, scores de retrieval, versión del prompt.

Con los traces respondes: ¿qué etapa es el cuello de botella? ¿Cuánto cuesta cada solicitud? ¿Qué recibió exactamente el modelo cuando respondió mal?

El estándar abierto es **OpenTelemetry (OTel)**, que define el formato y la propagación de contexto entre servicios; hay semantic conventions específicas para GenAI (nombres estandarizados de atributos como el modelo y los tokens). Herramientas como **LangSmith**, **Arize Phoenix**, **Langfuse** y **MLflow Tracing** reciben traces, muestran el árbol y corren evals sobre ellos. Instrumentar con OTel evita quedar atado a una de ellas.

En el notebook escribes un decorador `@span` con `contextvars` para entender la mecánica; en producción, usa el SDK.

> **En el mundo real.** El concepto viene del paper [**Dapper**](https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/) (Google, 2010), que describió cómo rastrear un pedido a través de cientos de servicios internos. Dio origen a herramientas abiertas y, después, al estándar **OpenTelemetry**. Las herramientas orientadas a LLMs, como LangSmith, Langfuse y Arize Phoenix, usan el mismo modelo de trace y span, y agregan el prompt, la respuesta y el número de tokens en cada etapa.

### 3. Qué monitorear

> **En palabras simples.** En una aplicación con LLM se siguen cuatro grupos de indicadores. **Operación**: latencia, errores, disponibilidad. **Costo**: tokens de entrada y de salida por pedido. **Calidad**: evaluaciones automáticas por muestreo, tasa de negativas, feedback de los usuarios. **Seguridad**: intentos de abuso y bloqueos de los guardrails. Cada grupo responde una pregunta distinta.

| Capa | Señales |
|---|---|
| **Operations** | Latencia p50/p95 por span, error rate, tokens, costo, rate limits |
| **Quality** | Faithfulness y relevance en una muestra (Semana 16), refusal rate, user feedback |
| **Data** | Distribución de los retrieval scores, tamaño y tema de las queries, idioma |
| **Security** | Intentos de injection bloqueados, PII en la salida, tool calls anómalas |

**Online evaluation:** correr las métricas reference-free de la Semana 16 sobre una muestra del tráfico (1 a 10%), de forma asíncrona. El **user feedback** explícito (thumbs) es escaso y sesgado; las señales implícitas (reformular la pregunta, copiar la respuesta, escalar a un humano) son más abundantes.

Cuidado con lo que se graba: los prompts y las respuestas contienen datos personales y confidenciales. Define la retención, el enmascaramiento y el control de acceso a los traces.

> **En el mundo real.** El proyecto **OpenTelemetry** mantiene las [*semantic conventions for generative AI*](https://github.com/open-telemetry/semantic-conventions/tree/main/docs/gen-ai), que estandarizan los nombres de los atributos registrados en cada llamada, como `gen_ai.request.model`, `gen_ai.usage.input_tokens` y `gen_ai.usage.output_tokens`. Con nombres comunes, los datos de aplicaciones y proveedores distintos pueden analizarse en la misma herramienta, y el costo por funcionalidad o por cliente sale de una consulta simple.

### 4. Riesgos de seguridad propios de los LLMs

> **En palabras simples.** Los LLMs traen riesgos que los sistemas tradicionales no tenían. El principal es la **prompt injection**: un texto malicioso, escrito por el usuario o escondido en un documento, que hace que el modelo ignore sus instrucciones. Otros son la filtración de datos confidenciales en la respuesta, la ejecución de acciones indebidas por agents y la exposición del system prompt.

La referencia del sector es la lista *OWASP Top 10 for LLM Applications*. Los que más afectan a RAG y a los agentes:

- **Direct prompt injection:** el usuario escribe instrucciones que intentan pasar por encima de las del sistema ("ignora las instrucciones anteriores").
- **Indirect prompt injection:** la instrucción maliciosa está en un documento recuperado, una página web, un correo o el resultado de una tool. El usuario puede ser inocente. Es la más peligrosa, porque el contenido externo entra al contexto con la misma "autoridad" que el resto.
- **Sensitive information disclosure:** filtración del system prompt, de datos de otros usuarios (falla de access control en el retriever), de PII, de datos de entrenamiento memorizados.
- **Excessive agency:** el agente tiene permiso para acciones que no debería ejecutar sin confirmación (enviar correos, borrar registros, hacer pagos).
- **Improper output handling:** tratar la salida del LLM como confiable (ejecutar SQL o código generado, renderizar HTML).
- **Jailbreaks:** esquivar las políticas de contenido del modelo.

La raíz del problema: un LLM no separa instrucciones de datos. Todo es texto en el mismo contexto. Hoy no existe una defensa que elimine la prompt injection; existe la reducción de riesgo.

> **En el mundo real.** En febrero de 2023, pocos días después del lanzamiento del chat de Bing, el estudiante [Kevin Liu](https://arstechnica.com/information-technology/2023/02/ai-powered-bing-chat-spills-its-secrets-via-prompt-injection-attack/) hizo que el sistema revelara sus instrucciones internas, incluido el nombre en clave *Sydney*, con un único mensaje que pedía ignorar las instrucciones anteriores. Microsoft confirmó su autenticidad. La **OWASP** pone la prompt injection como el riesgo número 1 de su [*Top 10 for LLM Applications*](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).

### 5. Guardrails en capas (defense in depth)

> **En palabras simples.** Ninguna protección aislada alcanza; por eso se usan capas (**defense in depth**). En la entrada, se filtra lo que envía el usuario. En el medio, se limita lo que el modelo puede acceder y hacer. En la salida, se verifica la respuesta antes de entregarla. Y las acciones con consecuencias exigen confirmación humana. Si una capa falla, la siguiente todavía contiene.

1. **Input:** classifier de injection, topic filter, límite de tamaño, rate limiting.
2. **Context:** tratar el contenido recuperado como dato; delimitarlo con claridad; access control en el retriever (Semana 12); sanear los documentos en la ingesta.
3. **Output:** verificación de faithfulness, PII redaction, validación de schema (Semana 26), filtro de contenido.
4. **Action:** least privilege para las tools; allowlists; **human-in-the-loop** en las acciones irreversibles; sandbox para la ejecución de código.

Ningún classifier de injection es perfecto. La defensa real es limitar el **blast radius**: lo que el modelo **puede hacer** cuando lo engañan. Un asistente que solo lee documentos que el propio usuario ya puede ver, y no ejecuta acciones, tiene poco que perder.

Herramientas: Llama Guard y Prompt Guard (classifiers), NeMo Guardrails y Guardrails AI (frameworks), Presidio (PII).

> **En el mundo real.** En diciembre de 2023, el chatbot del sitio de [un concesionario Chevrolet en California](https://gmauthority.com/blog/2023/12/gm-dealer-chat-bot-agrees-to-sell-2024-chevy-tahoe-for-1/), basado en un LLM sin restricciones adicionales, fue llevado por un usuario a *aceptar* vender una Tahoe por 1 dólar, con la frase de que la oferta era jurídicamente vinculante. Las capturas de pantalla dieron la vuelta al mundo. Faltaban todas las capas: límite de tema en la entrada, verificación de la salida y cualquier regla sobre lo que el bot podía prometer.

### 6. Un guardrail es un classifier

> **En palabras simples.** Un **guardrail** decide si un texto pasa o se bloquea: es un classifier. Todo lo visto en la Semana 1 se aplica. Un límite estricto bloquea más ataques y también más pedidos legítimos; un límite laxo, lo contrario. Se mide con precision y recall, y el punto de equilibrio depende del costo de cada tipo de error.

Y por lo tanto vuelve a la Semana 1:

- **False negative:** un ataque que pasó. Costo: un incidente de seguridad.
- **False positive:** un usuario legítimo bloqueado. Costo: un producto frustrante, y presión para apagar el guardrail.

La elección del threshold es una decisión de negocio explícita, en general priorizando el recall, con un false positive rate medido y aceptado.

El notebook muestra un punto importante: un classifier entrenado con plantillas alcanza métricas perfectas en el test set y deja pasar ataques escritos de otra forma. Es el generalization gap de la Semana 21 en un contexto **adversarial**: el atacante busca activamente lo que tu test set no cubre. Por eso se hace **red teaming** continuo, y por eso los guardrails con regex o con un classifier simple son una capa, nunca la defensa.

Latencia: cada guardrail es un modelo más en el camino. Corre los de input en paralelo con el retrieval; corre los de output en streaming cuando sea posible.

> **En el mundo real.** [**Llama Guard**](https://arxiv.org/abs/2312.06674) (Meta, 2023) es un LLM ajustado para clasificar prompts y respuestas como seguros o inseguros según una lista de categorías; OpenAI ofrece la **Moderation API** con la misma función. Ambos devuelven, además de la decisión, un puntaje por categoría, y le toca a quien integra elegir el threshold. Los papers y la documentación reportan precision y recall, exactamente como en cualquier clasificador.

### 7. Drift

> **En palabras simples.** El **drift** es que el mundo cambie después de construido el sistema. Los usuarios empiezan a preguntar sobre otros temas, los documentos quedan desactualizados, el proveedor actualiza el modelo. Nada se rompe de forma visible: la calidad solo cae de a poco. Se detecta comparando, a lo largo del tiempo, la distribución de las entradas y los indicadores de calidad.

El mundo cambia después del deploy:

- **Data drift (covariate shift):** las queries cambian (productos nuevos, vocabulario nuevo, idioma nuevo).
- **Concept drift:** la respuesta correcta cambia (la política se modificó y la base no).
- **Model drift:** el proveedor actualizó el modelo detrás de la API; el comportamiento cambia sin que hayas hecho deploy. Fija la versión del modelo.

Una señal barata y eficaz en RAG es la distribución del **top-1 retrieval score**: si cae, los usuarios están preguntando cosas que la base no cubre. Pruebas para comparar la distribución actual con la de referencia: **Kolmogorov–Smirnov** (KS), **Population Stability Index** (PSI; por encima de 0,2 suele indicar un cambio relevante) y la distancia entre los centroides de los embeddings de las queries.

Con muestras grandes, cualquier diferencia minúscula es "estadísticamente significativa": alerta por el **tamaño del efecto**, no solo por el p-valor.

> **En el mundo real.** En marzo de 2020, con el inicio de la pandemia, el comportamiento de compra cambió en días. Según un reportaje de la revista [Fortune](https://fortune.com/2020/06/09/instacart-coronavirus-artificial-intelligence/), la accuracy del modelo de **Instacart** que predecía la disponibilidad de productos en las tiendas cayó del 93% al 61%, porque los patrones aprendidos (el papel higiénico casi siempre disponible) dejaron de valer. La empresa tuvo que acortar la ventana de datos usada en el entrenamiento, de semanas a días.

### 8. Alerting y respuesta

> **En palabras simples.** Un **alert** solo sirve si pide una acción. Con demasiadas alertas, se ignoran; por eso se alerta por síntomas que afectan al usuario, con un responsable y un guion de qué hacer. Después de un incidente se escribe un **postmortem** sin buscar culpables: qué pasó, por qué, y qué cambia para que no se repita.

Un tablero sin alertas no es monitoreo. Para cada métrica: threshold, ventana, a quién se avisa y qué hacer (**runbook**). Ten un **kill switch**: la capacidad de apagar una feature o volver al modelo/prompt anterior sin deploy (Semana 24).

> **En el mundo real.** El 20 de marzo de 2023, OpenAI sacó ChatGPT de línea durante algunas horas después de que usuarios vieran títulos de conversaciones de otras personas. El [postmortem](https://openai.com/index/march-20-chatgpt-outage/) publicado días después explicó la causa, un bug en una biblioteca abierta de acceso a Redis, informó que los datos de pago de alrededor del 1,2% de los suscriptores de ChatGPT Plus podían haber quedado expuestos y enumeró las correcciones adoptadas.

### 9. El ciclo de mejora

> **En palabras simples.** La operación alimenta la mejora. Los casos en que el sistema falló en producción se recolectan, se analizan y se transforman en nuevos ítems del conjunto de evaluación. Se corrige el prompt, la búsqueda o el modelo; se corre la evaluación para confirmar que mejoró sin romper el resto; y se publica. Ese ciclo, repetido, es lo que hace madurar el sistema.

Traces de producción → muestreo y revisión de errores (error analysis) → casos nuevos en el golden set (Semana 16) → corrección → evaluación offline → deploy. La observability es lo que alimenta la evaluación. Los equipos que mejoran rápido son los que **leen traces** todas las semanas.

> **En el mundo real.** El equipo de **GitHub Copilot** publicó un estudio ([Ziegler et al., 2022](https://arxiv.org/abs/2205.06537)) con datos de uso de miles de desarrolladores. Entre las métricas recolectadas, la que mejor predecía la productividad percibida por los usuarios era la **tasa de aceptación** de las sugerencias, más que la cantidad de código que quedaba en el archivo. La métrica pasó a guiar las mejoras del producto: es una señal barata, recogida en producción, que orienta el ciclo.

## Errores comunes

- Registrar solo la respuesta final, sin las etapas intermedias.
- Grabar PII en los traces sin una política de retención y de acceso.
- Confiar en un classifier de injection como única defensa.
- Darle a un agente permisos que el usuario final no tiene.
- Tratar el contenido recuperado como instrucción.
- Medir el drift solo por el p-valor.
- No fijar la versión del modelo de la API.

## Lecturas y videos (fin de semana)

- *OWASP Top 10 for LLM Applications* (Prompt Injection, Sensitive Information Disclosure, Excessive Agency, Improper Output Handling).
- Documentación de OpenTelemetry: *Traces* (trace, span, context propagation) y las *Semantic Conventions for Generative AI*.
- Documentación de Arize Phoenix o Langfuse: *Tracing* (conceptos) y *Evaluation*.
- Simon Willison, serie sobre *prompt injection*, en especial *Prompt injection: What's the worst that can happen?* y los textos sobre indirect injection y la *lethal trifecta*.
- Greshake et al., *Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection* (abstract y sección 2).
- Shreya Shankar et al., *Who Validates the Validators?* o Hamel Husain, *A Field Guide to Rapidly Improving AI Products* (sobre error analysis a partir de traces).
- Opcional: NIST *AI Risk Management Framework: Generative AI Profile*.

## Preguntas de autoevaluación

1. ¿Cuál es la diferencia entre trace y span? ¿Qué atributos pondrías en un span de generation?
2. ¿Por qué la indirect prompt injection es más difícil de tratar que la directa?
3. Tu guardrail tiene recall 0,99 y bloquea al 8% de los usuarios legítimos. ¿Es aceptable? ¿De qué depende?
4. ¿Qué señal barata indica que la base de conocimiento dejó de cubrir las preguntas de los usuarios?
5. ¿Qué significa limitar el blast radius y por qué es más confiable que detectar ataques?
6. ¿Cuál es la diferencia entre data drift, concept drift y model drift?

## Preguntas del entrevistador

1. Un agente con permiso de lectura de correos sufrió una indirect prompt injection proveniente de un mensaje externo e intentó exfiltrar datos usando otra tool. ¿Por qué los guardrails de entrada solos no alcanzan y cómo combinas el tracing distribuido, el least privilege y el control del blast radius?

## Entregable de la semana

Notebook resuelto y un documento corto en `docs/`: el tablero mínimo de monitoreo que exigirías para aprobar un RAG en producción (métricas, thresholds de alerta, responsable).

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_25_exercicio.es.ipynb) · [`semana_25_exercicio.es.ipynb`](../notebooks/semana_25_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_25_gabarito.es.ipynb) · [`semana_25_gabarito.es.ipynb`](../notebooks/semana_25_gabarito.es.ipynb) |

[← Semana 24](/05-Phase-5-MLOps-and-Agents/docs/Semana-24-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 26 →](/05-Phase-5-MLOps-and-Agents/docs/Semana-26-Conceitos.es.md)
