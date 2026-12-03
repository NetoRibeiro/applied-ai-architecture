# Semana 26 — Agent-First Analytics: Structured Outputs para Agents

**Fase 5: MLOps, Deployment y Agent-First Products** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Diseñar productos analíticos cuyo consumidor es un AI agent, y no una persona mirando un dashboard: outputs en schemas rígidos, tools con contrato explícito, structured errors y un agent loop que valida y se recupera. Al final, automatizas parte de tu propio trabajo de Data Science.

## Por qué esto importa para un AI Architect

El análisis de datos está dejando de terminar en un gráfico. Cada vez más, un pipeline de GenAI llama a una función analítica, lee el resultado y decide el siguiente paso solo. Una tabla linda no sirve para eso; un objeto tipado, con unidades, incertidumbre y advertencias, sí. Diseñar "agent-first" es lo que distingue a un equipo de datos moderno, y es una habilidad de diseño de APIs tanto como de estadística.

## Conceptos

### 1. Human-first vs. agent-first

> **En palabras simples.** Las herramientas hechas para personas dependen de pantallas, mensajes libres y el sentido común de quien lee. Las herramientas hechas para **agents** (programas guiados por un LLM) necesitan otra cosa: entradas y salidas con formato exacto, descripciones claras de lo que hace cada operación y errores que expliquen qué corregir. **Agent-first** es diseñar pensando en ese lector que solo entiende lo que está escrito.

| | Para personas | Para agents |
|---|---|---|
| Formato | Tabla, gráfico, texto libre | JSON validado por schema |
| Ambigüedad | Tolerada (la persona interpreta) | Prohibida (el agent actúa sobre lo literal) |
| Unidades y definiciones | En el título del gráfico | En campos explícitos |
| Incertidumbre | "Parece significativo" | Confidence interval, p-value, sample size |
| Error | Mensaje en pantalla | Error object con código y acción sugerida |
| Decisión | Queda en manos de quien lee | Campo de recomendación con valores enumerados |
| Volumen | Todo lo que quepa en la pantalla | Lo mínimo necesario: la context window es un recurso escaso |

El análisis sigue siendo el mismo; cambia la interfaz.

> **En el mundo real.** El paper [**SWE-agent**](https://arxiv.org/abs/2405.15793) (Yang et al., Princeton, 2024) acuñó el término *agent-computer interface*. Los autores mostraron que darle al LLM una terminal común funcionaba mal; al crear comandos propios para el agent, como abrir un archivo mostrando solo una ventana de líneas y editar con verificación de sintaxis, la tasa de resolución de problemas reales de GitHub (benchmark SWE-bench) subió de forma notable, con el mismo modelo.

### 2. Los schemas como contrato

> **En palabras simples.** Un **schema** es la descripción formal de un dato: qué campos existen, de qué tipo es cada uno, cuáles son obligatorios, qué valores se aceptan. Funciona como un contrato entre quien envía y quien recibe. Si el dato no sigue el contrato, se rechaza en la entrada, con una explicación, en lugar de causar un error oscuro más adelante.

Con Pydantic, el schema es código: tipos, valores permitidos (`Literal`, `Enum`), límites (`Field(ge=0, le=1)`) y descriptions. `model_json_schema()` exporta el **JSON Schema**, que es exactamente lo que usan las APIs de tool calling / function calling y el protocolo MCP para describirle tools a un LLM.

Buenas prácticas:

- Un campo, un significado. Nada de `resultado: str` con tres cosas adentro.
- Enumerar las decisiones: `Literal["lancar", "nao_lancar", "continuar_teste"]`, no texto libre.
- Nombres autoexplicativos y con unidad: `latencia_p95_ms`, no `lat`.
- `description` en cada campo: el modelo la lee.
- Metadata: `schema_version`, período de los datos, definición de la métrica.
- `warnings`: lo que un analista experimentado comentaría junto al número (sample ratio mismatch, muestra pequeña, datos incompletos).
- Campos opcionales explícitos (`Optional`) en lugar de strings vacíos o `-1`.

**Schema evolution:** los agentes y los pipelines dependen del contrato. Agregar campos opcionales es compatible; renombrar o eliminar exige una versión nueva.

> **En el mundo real.** Cuando OpenAI lanzó el [**function calling**](https://openai.com/index/function-calling-and-other-api-updates/), en junio de 2023, eligió **JSON Schema** para describir los parámetros de cada función, el mismo estándar que ya usaba la especificación OpenAPI para describir APIs web. Los demás proveedores siguieron el mismo camino. En la práctica, bibliotecas como **Pydantic** generan el schema a partir de clases Python y validan la respuesta del modelo con el mismo código.

### 3. Anatomía de una tool

> **En palabras simples.** Una **tool** es una función que el modelo puede pedir que se ejecute. Tiene un nombre, una descripción en lenguaje natural, los parámetros con sus tipos y el formato del resultado. El modelo lee la descripción para decidir cuándo y cómo usar la tool; por eso se escribe con el cuidado de un buen prompt, con ejemplos y límites.

Nombre, description, input schema, output schema y la función. La description es parte del prompt: es por ella que el modelo decide **cuándo** y **cómo** usar la tool.

Una buena description dice qué hace la tool, cuándo usarla y cuándo **no** usarla, el formato de los argumentos con un ejemplo (p. ej.: "tasa entre 0 y 1; envía 0.05 para 5%") y lo que devuelve.

Propiedades deseables de la función: determinista; **idempotent** (llamarla dos veces no causa daño); rápida; sin side effects no declarados; con paginación o límite de tamaño en el output. Las tools de escritura (que modifican el mundo) merecen una separación clara de las de lectura, y confirmación humana.

Granularidad: pocas tools de alto nivel, alineadas con tareas ("analizar un A/B test"), funcionan mejor que muchas tools de bajo nivel que el agent tiene que encadenar ("sumar", "dividir", "calcular z").

> **En el mundo real.** En el texto [*Building Effective Agents*](https://www.anthropic.com/research/building-effective-agents) (2024), Anthropic cuenta que, al construir su agent para SWE-bench, dedicó más tiempo a optimizar las tools que el prompt general. Un ejemplo: el modelo se equivocaba al usar rutas de archivo relativas después de cambiar de directorio; la corrección fue exigir rutas absolutas en la definición de la tool, y el error desapareció. El arreglo estaba en la interfaz, no en el modelo.

### 4. Structured errors

> **En palabras simples.** Cuando una tool falla, el mensaje de error es la única pista que tiene el agent para corregirse. Un error vago, como *falla en la operación*, lleva a intentos a ciegas. Un **structured error** informa el tipo de error, el campo con problemas, el valor recibido, lo que se esperaba y si vale la pena reintentar.

```json
{"ok": false, "erro": "ARGUMENTO_INVALIDO",
 "detalhe": "taxa_base: Input should be less than 1",
 "sugestao": "Envía la tasa entre 0 y 1 (0.05 para 5%)."}
```

Esto le permite al agent corregirse en el paso siguiente. Un stack trace de Python, no. Distingue los errores **recuperables** (argumento inválido: reintenta) de los **no recuperables** (sin permiso: detente e informa).

> **En el mundo real.** La API de [**Stripe**](https://docs.stripe.com/api/errors) es la referencia citada con más frecuencia: cada error trae `type`, `code`, `param` (el campo que causó el problema), un mensaje legible y un enlace a la documentación. La misma idea la estandarizó la IETF en la **RFC 9457** ([*Problem Details for HTTP APIs*](https://www.rfc-editor.org/rfc/rfc9457)). Las APIs con errores en ese formato, hechas para desarrolladores humanos, resultaron también las más fáciles de usar por agents.

### 5. Tool calling

> **En palabras simples.** En el **tool calling**, el modelo no ejecuta nada. Recibe la lista de tools disponibles y, cuando lo considera necesario, responde con un pedido estructurado: llama a esta función con estos argumentos. El programa que lo rodea valida el pedido, ejecuta la función y le devuelve el resultado al modelo, que entonces continúa. El control queda siempre en el programa.

El flujo estandarizado por las APIs de LLM:

1. La aplicación envía los mensajes y la lista de tools (nombre, description, JSON Schema de los parámetros).
2. El modelo responde con texto **o** con un pedido de tool call: nombre y argumentos en JSON.
3. La aplicación **valida** los argumentos, ejecuta la función y devuelve el resultado como un mensaje de rol `tool`.
4. El modelo continúa, y puede pedir otra tool o dar la respuesta final.

El modelo nunca ejecuta nada: pide. Quien ejecuta, y por lo tanto quien es responsable de validar y autorizar, es la aplicación.

> **En el mundo real.** El [**Berkeley Function-Calling Leaderboard**](https://gorilla.cs.berkeley.edu/leaderboard.html) (BFCL), del proyecto Gorilla, evalúa los modelos en esta habilidad con miles de funciones reales, en varios lenguajes y escenarios, incluidos casos en los que no se debe llamar a ninguna función. Los resultados muestran grandes diferencias entre modelos y un error recurrente: llamar a una función cuando debería responder directamente o pedir la información que falta.

### 6. El agent loop

> **En palabras simples.** El **agent loop** es el ciclo básico de un agent: el modelo piensa, pide una acción, recibe el resultado, vuelve a pensar, y repite hasta concluir la tarea o llegar a un límite. Es simple de programar. La dificultad está en evitar que los errores se acumulen a lo largo de los pasos, y por eso hay un límite de iteraciones, validación en cada paso y registro de todo.

Un agent es un LLM en loop con tools: observa, decide, actúa, observa el resultado, repite, hasta concluir o llegar a un límite. El patrón **ReAct** (reason + act) intercala razonamiento y acción.

Controles obligatorios: `max_steps`; timeout y presupuesto de tokens; validación de toda salida del modelo (el LLM output es input no confiable); logging de cada paso como span (Semana 25); least privilege (Semana 25).

**Workflows vs. agents.** Un **workflow** tiene el camino definido en el código (prompt chaining, routing, parallelization), con el LLM en pasos específicos. Un **agent** decide el camino. Los workflows son más predecibles, baratos y testeables; usa agents cuando el camino realmente no puede preverse. La mayoría de los problemas corporativos se resuelven con workflows.

> **En el mundo real.** El benchmark **SWE-bench** ([Jimenez et al., 2023](https://arxiv.org/abs/2310.06770)) pide que el sistema resuelva problemas reales de repositorios Python en GitHub. En la publicación original, el mejor modelo, usado con búsqueda simple y sin loop de acciones, resolvió apenas el **1,96%** de los casos. Poco más de un año después, los agents que ejecutan, prueban y corrigen en ciclo superaban la mitad en la versión verificada del benchmark. El salto vino del loop y de las tools, tanto como de los modelos.

### 7. Structured output de los LLMs

> **En palabras simples.** Para que un programa consuma la respuesta de un LLM, tiene que venir en un formato exacto. Pedirlo en el prompt ayuda y no garantiza. El **constrained decoding** lo garantiza: en cada token, el sistema solo permite que el modelo elija entre las opciones que mantienen la salida válida según el schema. El resultado es siempre un JSON bien formado, con los campos correctos.

Tres niveles de garantía:

1. **Prompting:** pedir JSON y cruzar los dedos. Frágil.
2. **Validate and retry:** validar con Pydantic y, si hay error, devolverle el mensaje de error al modelo para un nuevo intento. Robusto, con un costo extra de tokens. Bibliotecas como `instructor` implementan el patrón.
3. **Constrained decoding (grammar / schema-guided):** en cada token, el servidor enmascara los logits de los tokens que volverían inválida la salida. La salida es sintácticamente válida por construcción. Disponible en vLLM, llama.cpp, Outlines y en las APIs comerciales ("structured outputs").

El constrained decoding garantiza la **sintaxis**, no la **semántica**: el JSON es válido, el valor puede estar mal. El fine-tuning (Fase 4) eleva el parse rate y la corrección al mismo tiempo.

> **En el mundo real.** La biblioteca abierta **Outlines** ([Willard y Louf, 2023](https://arxiv.org/abs/2307.09702)) mostró cómo hacerlo con eficiencia: convierte el schema en una máquina de estados y, en cada paso, anula la probabilidad de los tokens inválidos. **llama.cpp** ofrece la misma función mediante gramáticas, y las APIs comerciales la incorporaron en 2024 con el nombre de *structured outputs*. La validación con Pydantic sigue siendo necesaria para las reglas que el schema no expresa.

### 8. MCP (Model Context Protocol)

> **En palabras simples.** El **MCP** (*Model Context Protocol*) es un estándar abierto para conectar aplicaciones de IA con herramientas y fuentes de datos. Antes, cada integración se hacía a medida para cada aplicación. Con el protocolo, una herramienta se expone una sola vez, mediante un **MCP server**, y cualquier aplicación compatible puede usarla. La comparación habitual es con el conector USB.

Un protocolo abierto que estandariza cómo las aplicaciones de LLM descubren y llaman tools, leen resources y usan prompts de servidores externos. Un equipo de datos puede exponer sus herramientas analíticas como un **MCP server**, y cualquier cliente compatible (asistentes, IDEs, agents) pasa a usarlas sin una integración específica. Para un producto analítico agent-first, es el canal de distribución natural. Trata un MCP server como cualquier API: autenticación, autorización por usuario, rate limiting, auditoría.

> **En el mundo real.** El protocolo fue [publicado por Anthropic en noviembre de 2024](https://www.anthropic.com/news/model-context-protocol) como estándar abierto. En 2025, OpenAI y Google anunciaron soporte en sus productos, e IDEs como VS Code y Cursor empezaron a aceptar MCP servers. Surgieron miles de servidores públicos, para GitHub, bases de datos, Slack y sistemas de archivos. El mismo servidor que escribes en el notebook de esta semana puede usarse desde varios clientes distintos.

### 9. Evaluar herramientas y agents

> **En palabras simples.** Evaluar un agent es distinto de evaluar una respuesta. Importa si la tarea se completó, y también por qué camino: cuántos pasos, qué tools, cuánto costó, si violó alguna regla. Y importa la **consistencia**: un agent que acierta en un intento y falla en el siguiente, en la misma tarea, no es confiable. Por eso cada tarea se repite varias veces.

- **Tool-level:** pruebas unitarias de la función y del schema.
- **Tool selection accuracy:** dado un pedido, ¿el modelo elige la tool correcta con los argumentos correctos?
- **Task success rate:** ¿se alcanzó el objetivo final?
- **Trajectory:** cuántos pasos, cuántos errores recuperados, cuánto costó.

Un golden set de tareas, con el resultado esperado, cumple aquí el papel que el golden set de preguntas cumple en el RAG.

> **En el mundo real.** El benchmark [**τ-bench**](https://arxiv.org/abs/2406.12045) (Sierra, 2024) simula la atención al cliente en el comercio minorista y en aerolíneas, con reglas de negocio que respetar, e introdujo la métrica **pass^k**: la tasa de tareas resueltas en **todos** los `k` intentos. Los mejores modelos de la época resolvían menos de la mitad de las tareas en un intento, y la tasa caía por debajo del 25% cuando se exigían ocho aciertos seguidos en el dominio minorista.

### 10. AI-powered workflows para Data Science

> **En palabras simples.** Los agents también cambian el trabajo de quien hace ciencia de datos: un asistente puede explorar un dataset, escribir y correr código, entrenar modelos y redactar el informe. El papel de la persona se desplaza a definir el problema, proveer buenas herramientas y, sobre todo, **verificar**: comprobar que no hubo leakage, que la métrica es la correcta, que la conclusión se sostiene.

Tareas que los agents ya asumen bien, con revisión humana:

- **Experiment design review:** tamaño de muestra, duración, unidad de aleatorización, número de métricas primarias, riesgo de spillover (la tool `revisar_experimento` del notebook).
- **Code review** de análisis: leakage, comparaciones múltiples, joins que duplican filas.
- **Documentación:** generar el informe de la prueba a partir de los resultados estructurados.
- **Metric anomaly triage:** investigar caídas en las métricas descomponiendo por dimensión.
- **Text-to-SQL** sobre una semantic layer con métricas definidas.

El patrón es siempre el mismo: **las tools deterministas hacen la cuenta; el LLM orquesta y redacta.** Nunca le pidas al LLM que calcule un p-value de memoria.

> **En el mundo real.** El benchmark [**MLE-bench**](https://arxiv.org/abs/2410.07095) (OpenAI, 2024) reúne 75 competencias reales de Kaggle y le pide a un agent que lo haga todo solo: entender el problema, preparar los datos, entrenar y enviar las predicciones. La mejor configuración probada logró un resultado equivalente a una medalla en alrededor del **17%** de las competencias. Es un desempeño notable y, al mismo tiempo, la medida de cuánto juicio humano todavía hace falta en el resto.

## Errores comunes

- Devolver texto libre o una tabla formateada como output de una tool.
- Descriptions vagas ("analiza datos").
- Confiar en los argumentos generados por el modelo sin validarlos.
- Un agent loop sin `max_steps`.
- Dejar que el LLM haga aritmética en lugar de llamar a una función.
- Demasiadas tools, con responsabilidades superpuestas.
- Outputs enormes que consumen la context window.
- Tools de escritura sin confirmación ni idempotency.

## Lecturas y videos (fin de semana)

- Documentación de Pydantic: *JSON Schema* y *Fields*.
- Anthropic, *Building effective agents* y *Writing effective tools for agents* (engineering blog).
- Especificación de *Model Context Protocol*: overview y la sección *Tools*.
- Documentación de vLLM, *Structured Outputs*, o documentación de Outlines.
- Yao et al., *ReAct: Synergizing Reasoning and Acting in Language Models* (abstract y figura 1).
- Willard & Louf, *Efficient Guided Generation for Large Language Models* (la base del constrained decoding; abstract).
- Documentación de OpenAI o de Anthropic: *Function calling / Tool use* (el flujo de mensajes).
- Opcional: Jason Liu, documentación de `instructor` (*validate and retry*).

## Preguntas de autoevaluación

1. ¿Por qué `recomendacao: str` es peor que `recomendacao: Literal[...]` para un consumidor agent?
2. ¿Qué debe contener un error para que un agent pueda corregirse?
3. ¿Por qué la description de una tool forma parte del prompt?
4. ¿Cuáles son los tres niveles de garantía del structured output y qué no garantiza el constrained decoding?
5. ¿Cuál es la diferencia entre workflow y agent, y cuándo preferir cada uno?
6. En el tool calling, ¿quién ejecuta la función y por qué eso importa para la seguridad?

## Preguntas del entrevistador

1. Un agente autónomo llama a una tool de analytics, recibe un error genérico HTTP 500 o un JSON malformado y entra en un loop infinito gastando tokens. ¿Cómo diseñas schemas rígidos (constrained decoding), errores accionables para la autocorrección y decides cuándo preferir un workflow determinista a un agent?

## Entregable de la semana

Notebook resuelto y, en `docs/`, la especificación de una tool analítica de tu contexto de trabajo: nombre, description, input schema, output schema y tres errores posibles.

### Checkpoint de la Fase 5

Deberías poder, sin consultar: definir el TTFT y explicar el continuous batching; describir el ciclo champion/challenger; dibujar un trace de RAG con sus spans; enumerar las cuatro capas de guardrails; especificar una tool agent-first.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_26_exercicio.es.ipynb) · [`semana_26_exercicio.es.ipynb`](../notebooks/semana_26_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_26_gabarito.es.ipynb) · [`semana_26_gabarito.es.ipynb`](../notebooks/semana_26_gabarito.es.ipynb) |

[← Semana 25](/05-Phase-5-MLOps-and-Agents/docs/Semana-25-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 27 →](/06-Phase-6-Causal-Inference/docs/Semana-27-Conceitos.es.md)
