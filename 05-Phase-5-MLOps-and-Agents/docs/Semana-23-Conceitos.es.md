# Semana 23 — Model Serving: Latency, Throughput y Batching

**Fase 5: MLOps, Deployment y Agent-First Products** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender qué determina la latencia y el throughput de un LLM en producción: time to first token, tokens per second, KV cache y batching. Medirás cada uno y simularás una cola de solicitudes para hacer capacity planning.

## Por qué esto importa para un AI Architect

Servir LLMs es un problema de colas sobre un recurso caro. Las preguntas que le llegan al arquitecto son: ¿cuántas GPUs necesito para N usuarios con un p95 por debajo de X segundos? ¿Conviene más un modelo grande o dos réplicas de uno más pequeño? ¿Self-hosting o API? Sin los conceptos de esta semana, la respuesta es una adivinanza.

## Conceptos

### 1. Las métricas de un servicio de LLM

> **En palabras simples.** Un servicio de LLM se mide con pocos números. El **TTFT** (*time to first token*) es el tiempo hasta que aparece la primera palabra, lo que el usuario percibe como rapidez. Los **tokens por segundo** son la velocidad con la que se escribe el texto. El **throughput** es cuántos pedidos atiende el sistema al mismo tiempo. Y los **percentiles** (p95, p99) muestran la experiencia de los usuarios con peor suerte, que el promedio esconde.

| Métrica | Significado | Depende sobre todo de |
|---|---|---|
| **TTFT** (time to first token) | Espera hasta que empieza la respuesta | Queue time + prompt length |
| **TPOT / ITL** (time per output token / inter-token latency) | Intervalo entre tokens | Modelo, hardware, batch |
| **TPS** (tokens per second) | Inverso del TPOT; por solicitud o agregado | Ídem |
| **End-to-end latency** | `TTFT + output tokens × TPOT` | Tamaño de la respuesta |
| **Throughput** | Tokens o solicitudes por segundo en el servidor | Batching |
| **p50 / p95 / p99** | Percentiles de latencia | Carga y variabilidad |

En un chat con streaming, el usuario percibe el TTFT y la fluidez; en batch processing importan el throughput y el costo por millón de tokens. Define el **SLO** (p. ej.: p95 de TTFT < 1 s) antes de dimensionar.

Siempre percentiles, nunca el promedio: la latencia de los LLMs tiene una cola larga, porque el tamaño de las respuestas varía mucho.

> **En el mundo real.** Sitios independientes como [**Artificial Analysis**](https://artificialanalysis.ai/) miden continuamente estos números para las APIs comerciales y los publican lado a lado: TTFT, tokens por segundo y precio por millón de tokens de cada modelo en cada proveedor. Las diferencias son grandes: el mismo modelo abierto puede ser varias veces más rápido en un proveedor que en otro, según el hardware y el servidor de inference que usen.

### 2. Prefill y decode

> **En palabras simples.** Una respuesta tiene dos fases. En el **prefill**, el modelo lee todo el prompt de una vez, en paralelo: es rápido por token. En el **decode**, escribe la respuesta un token a la vez, y cada token exige una pasada completa por el modelo: es lento por token. Por eso un prompt largo cuesta poco tiempo y una respuesta larga cuesta mucho.

- **Prefill (prompt processing):** todo el prompt se procesa en paralelo, en un solo forward. El costo es proporcional al input; es **compute-bound**.
- **Decode:** cada output token exige un forward. Es secuencial, domina el tiempo en las respuestas largas y es **memory-bandwidth-bound**: en cada token, todos los pesos del modelo se leen de la memoria.

Consecuencia: los output tokens son mucho más caros en tiempo que los input tokens. Por eso también las APIs cobran más por el output.

> **En el mundo real.** La diferencia aparece en las tablas de precios: las APIs cobran los tokens de salida bastante más caros que los de entrada. En 2024, GPT-4o costaba 2,50 dólares por millón de tokens de entrada y 10 dólares por millón de salida; Claude 3.5 Sonnet, 3 y 15 dólares. La razón de 4 a 5 veces refleja el costo computacional real de generar en lugar de leer.

### 3. KV cache

> **En palabras simples.** Al escribir cada token nuevo, el modelo tendría que releer todo el texto anterior. El **KV cache** guarda los resultados intermedios ya calculados para los tokens anteriores, de modo que solo se procesa el token nuevo. Se cambia memoria por velocidad: la generación se vuelve mucho más rápida, y cada conversación en curso ocupa espacio en la GPU.

En la generación, las keys y values de attention de los tokens ya procesados no cambian (Semana 7). Guardarlos evita reprocesar todo el prefijo en cada token nuevo: el costo por token deja de crecer con la longitud de la secuencia.

El precio es la VRAM: `2 × n_layers × n_kv_heads × head_dim × tokens × bytes`, por secuencia. Para un modelo de 7B con un contexto de 8k en fp16, cada secuencia ocupa de 1 GB (con GQA) a 4 GB (sin GQA). Es el KV cache, no los pesos, lo que limita cuántas solicitudes simultáneas caben en la GPU. Grouped-Query Attention (Semana 8) existe para reducirlo.

**Prefix / prompt caching:** reutilizar el KV cache de un prefijo común (system prompt, few-shot examples, documento largo) entre solicitudes. Reduce mucho el TTFT y el costo cuando el prefijo es estable.

> **En el mundo real.** Las APIs convirtieron este mecanismo en una función comercial, el [**prompt caching**](https://claude.com/resources/articles/prompt-caching). Al lanzarlo en 2024, Anthropic informó que la parte del prompt ya guardada en caché se cobra al 10% del precio normal de entrada, y que la latencia de los prompts largos podía caer hasta un 85%. Para las aplicaciones que repiten un contexto grande, como un manual o un código fuente, el ahorro es directo.

### 4. Batching

> **En palabras simples.** El **batching** es procesar varios pedidos juntos, aprovechando que la GPU hace muchas cuentas en paralelo. El **continuous batching** va más allá: en lugar de esperar a que termine un lote entero, el servidor mete pedidos nuevos apenas termina una respuesta, en cada token generado. La GPU queda siempre ocupada, y nadie espera por los pedidos más lentos de los demás.

Una GPU procesa varias secuencias en el mismo forward casi por el costo de una, hasta saturarse.

- **No batching:** una solicitud a la vez. Throughput mínimo.
- **Static batching:** espera a juntar `B` solicitudes o a que venza un timeout. Aumenta el throughput; todas esperan a que termine la más larga, y la GPU procesa padding.
- **Dynamic batching:** arma batches con lo que llegó en una ventana corta de tiempo (Triton).
- **Continuous batching (iteration-level scheduling):** en cada decode step, las solicitudes que terminaron salen del batch y entran otras nuevas. Sin esperar un batch lleno y sin padding desperdiciado. Es lo que hacen vLLM y TGI, y la razón por la que entregan varias veces el throughput de un loop ingenuo.

El tradeoff fundamental: los batches más grandes aumentan el throughput del servidor y la latencia de cada solicitud.

> **En el mundo real.** [Una prueba publicada por Anyscale en 2023](https://www.anyscale.com/blog/continuous-batching-llm-inference) comparó formas de servir el mismo modelo en la misma GPU. Con continuous batching en **vLLM**, el throughput llegó a ser **23 veces** mayor que procesando un pedido a la vez, con una latencia mediana menor. La técnica viene del [sistema Orca](https://www.usenix.org/conference/osdi22/presentation/yu) (OSDI 2022) y hoy está en todos los servidores de inference relevantes.

### 5. Un poco de queueing theory

> **En palabras simples.** Cuando los pedidos llegan más rápido de lo que el sistema atiende, se forma una cola. La **queueing theory** muestra algo poco intuitivo: el tiempo de espera no crece de a poco, se dispara cuando el sistema se acerca al límite. Al 70% de ocupación, todo fluye; al 95%, la espera se vuelve varias veces mayor. Por eso se planifica con holgura.

Utilización `ρ = arrival rate / service rate`. En una cola simple, el tiempo de espera crece como `ρ / (1 − ρ)`: al 50% de utilización la espera es igual al tiempo de servicio; al 90%, nueve veces; cerca del 100%, explota. El gráfico de p95 × carga del notebook es esa curva (el "hockey stick").

Las reglas que salen de ahí: dimensiona para el **pico**, no para el promedio; mantén holgura (operar al 60–70% de la capacidad); y mide con **load testing**, porque las llegadas reales vienen en ráfagas.

> **En el mundo real.** El artículo [*The Tail at Scale*](https://doi.org/10.1145/2408776.2408794) (Dean y Barroso, Google, 2013) dio el ejemplo que se volvió referencia: si un servidor es lento solo el 1% de las veces y un pedido depende de 100 servidores, el **63%** de los pedidos será lento. Las latencias raras en un componente se vuelven comunes en el sistema. De ahí la práctica de seguir el p99, y no el promedio, en cualquier servicio.

### 6. Inference engines

> **En palabras simples.** Un **inference engine** es el programa especializado en servir el modelo: administra la memoria de la GPU, agrupa los pedidos, mantiene los cachés y expone una API. La diferencia entre un buen engine y el código de un notebook puede ser de diez veces o más en capacidad, con el mismo modelo y la misma GPU.

| Engine | Uso típico |
|---|---|
| **vLLM** | Servidor de GPU de alto throughput; OpenAI-compatible API; continuous batching; PagedAttention; soporta LoRA adapters y structured outputs |
| **TGI** (Text Generation Inference) | Servidor de producción de Hugging Face |
| **NVIDIA Triton** (con TensorRT-LLM o vLLM backend) | Plataforma multi-model y multi-framework; común en entornos corporativos |
| **llama.cpp / Ollama** | CPU, laptops y una sola GPU; formato GGUF |
| **SGLang**, **LMDeploy** | Alternativas de alto rendimiento |

**PagedAttention** (vLLM) asigna el KV cache en bloques, como las páginas de la memoria virtual, lo que evita la fragmentación y la reserva anticipada. Es lo que permite muchas secuencias simultáneas.

Levantar un modelo: `vllm serve <model> --max-model-len 4096`; el cliente habla con `http://host:8000/v1` usando el SDK de OpenAI.

> **En el mundo real.** **vLLM** nació de un paper de Berkeley ([Kwon et al., SOSP 2023](https://arxiv.org/abs/2309.06180)) que introdujo **PagedAttention**: la memoria del KV cache pasa a administrarse en páginas, como la memoria virtual de un sistema operativo, lo que elimina el desperdicio. El paper reportó un throughput de 2 a 4 veces mayor que los sistemas de referencia de la época, con la misma latencia. Se convirtió en el servidor abierto más usado para LLMs en GPU.

### 7. Otras optimizaciones

> **En palabras simples.** Hay otras formas de acelerar. El **speculative decoding** usa un modelo pequeño para adelantar varios tokens, que el modelo grande solo verifica. La **quantization** reduce la memoria. El **prompt caching** evita reprocesar lo que se repite. El **streaming** no acelera nada, pero muestra el texto mientras se escribe, y la espera parece menor.

Quantization (Semana 20); Flash Attention; compilación con TensorRT; **speculative decoding** (un modelo pequeño propone varios tokens y el grande los verifica en un solo forward); multi-GPU por tensor parallelism; y, a nivel de la aplicación, limitar `max_tokens`, acortar los prompts, response caching y semantic caching.

> **En el mundo real.** El paper [*Fast Inference from Transformers via Speculative Decoding*](https://arxiv.org/abs/2211.17192) (Leviathan et al., Google, 2023) demostró una aceleración de 2 a 3 veces en un modelo T5 grande, con una propiedad importante: la salida sigue exactamente la misma distribución del modelo original. Es decir, se gana velocidad sin perder calidad. Google informó después el uso de la técnica en productos de búsqueda.

### 8. Capacity planning

> **En palabras simples.** El **capacity planning** es calcular cuántas GPUs se necesitan para atender la demanda prevista dentro de la latencia prometida. Se parte de los números: cuántos pedidos por segundo en el pico, cuántos tokens por pedido, cuántos tokens por segundo entrega cada GPU. Se agrega holgura para los picos y las fallas. Quedarse corto genera colas; pasarse genera costo ocioso.

1. Estima la carga: solicitudes por segundo en el pico, input y output tokens promedio y en el p95.
2. Mide el throughput de una réplica (tokens/s) en el nivel de concurrencia que respeta el SLO.
3. `réplicas ≈ (req/s × output tokens por req) ÷ throughput por réplica`, con una holgura del 30 al 50%.
4. Valida con un load test (herramientas: GenAI-Perf, `llmperf`, Locust, k6) usando una distribución realista de tamaños.
5. Planifica el **autoscaling** con base en el queue length o en las solicitudes en curso, recordando el **cold start**: cargar un modelo lleva de decenas de segundos a minutos.

> **En el mundo real.** En los primeros meses de 2023, ChatGPT mostraba con frecuencia el mensaje *ChatGPT is at capacity right now*. Un [informe del banco UBS](https://www.reuters.com/technology/chatgpt-sets-record-fastest-growing-user-base-analyst-note-2023-02-01/) estimó que el servicio había llegado a 100 millones de usuarios en unos dos meses, un crecimiento que ningún plan de capacidad preveía. Aun con el apoyo de Microsoft, la oferta de GPUs no acompañó la demanda, y OpenAI llegó a pausar las nuevas suscripciones pagas a fines de ese año.

### 9. Self-hosting vs. API

> **En palabras simples.** Usar la **API** de un proveedor es pagar por token: sin costo fijo, fácil para empezar, el precio acompaña el uso. El **self-hosting** es mantener GPUs propias: un costo fijo alto, más control sobre los datos y el modelo, y un costo por token menor solo si el volumen es grande y constante. La cuenta depende del volumen, y debe incluir a las personas que operan el sistema.

| | API gestionada | Self-hosted |
|---|---|---|
| Costo | Por token; cero cuando está ocioso | Por GPU-hora; alto cuando está ocioso |
| Break-even | Bajo volumen | Alto volumen con utilización constante |
| Datos | Salen del entorno | Se quedan en el entorno |
| Control | Modelo y versión del proveedor | Total (adapters, quantization, versión fija) |
| Operación | Ninguna | Equipo, on-call, upgrades |

Costo por millón de tokens en self-hosting: `precio de la GPU por hora ÷ (tokens/s × 3600) × 10⁶`, dividido por la utilización real. Una GPU ociosa la mitad del tiempo duplica el costo efectivo.

> **En el mundo real.** Una cuenta con [precios públicos](https://aws.amazon.com/ec2/instance-types/g5/): una instancia `g5.xlarge` de AWS, con una GPU A10G de 24 GB, costaba alrededor de 1 dólar por hora bajo demanda, o aproximadamente 730 dólares por mes encendida de forma continua, **atienda un pedido o un millón**. Con poco tráfico, la API sale mucho más barata. Solo con la GPU ocupada la mayor parte del tiempo el costo por token del self-hosting se acerca al de un proveedor.

### 10. Routing y model cascades

> **En palabras simples.** No toda pregunta necesita el modelo más caro. El **routing** es enviar cada pedido al modelo adecuado: las preguntas simples van a un modelo pequeño y barato, las difíciles a uno grande. En una **cascade**, se prueba primero el modelo barato y solo se recurre al caro si la primera respuesta no inspira confianza.

No toda solicitud necesita el modelo más grande. Un **router** envía lo fácil a un modelo pequeño y lo difícil al grande; una **cascade** prueba el pequeño y escala si la confianza es baja. El classifier de la Semana 10 y el modelo ajustado de la Fase 4 son piezas de ese diseño.

> **En el mundo real.** El paper **FrugalGPT** ([Chen, Zaharia y Zou, Stanford, 2023](https://arxiv.org/abs/2305.05176)) probó cascadas con APIs comerciales reales. En varios datasets, la cascada igualó el desempeño de GPT-4 con una reducción de costo de hasta el **98%**, porque la mayor parte de las preguntas la resolvían modelos más baratos. En algunos casos la combinación superó a GPT-4 solo, porque los modelos se equivocan en preguntas distintas.

## Errores comunes

- Dimensionar por la carga y la latencia promedio.
- Medir el throughput con una solicitud a la vez y extrapolar.
- Ignorar el KV cache al calcular cuántas solicitudes caben en la GPU.
- No limitar `max_tokens` y dejar que una solicitud ocupe la GPU durante minutos.
- Olvidar el left padding en el batch manual.
- Comparar self-hosting y API suponiendo un 100% de utilización.
- Autoscaling sin considerar el cold start.

## Lecturas y videos (fin de semana)

- Documentación de vLLM: *Quickstart*, *OpenAI-Compatible Server* y *Optimization and Tuning*.
- Kwon et al., *Efficient Memory Management for Large Language Model Serving with PagedAttention* (abstract y Sections 1–3).
- Anyscale, *How continuous batching enables 23x throughput in LLM inference while reducing p50 latency*.
- Yu et al., *Orca: A Distributed Serving System for Transformer-Based Generative Models* (el origen del iteration-level scheduling; abstract).
- NVIDIA, *LLM Inference Benchmarking: Fundamental Concepts* (definiciones de TTFT, ITL, TPS).
- Documentación de `transformers`: *Best practices for generation with cache*.
- Databricks, *LLM Inference Performance Engineering: Best Practices*.

## Preguntas de autoevaluación

1. ¿Por qué el TTFT crece con el tamaño del prompt y el TPOT (con caché) casi no?
2. ¿Qué cambia el KV cache por qué? ¿Por qué limita la concurrencia?
3. ¿Qué ventaja tiene el continuous batching sobre el static?
4. 20 req/s en el pico, 300 output tokens por solicitud, 2.500 tokens/s por réplica. ¿Cuántas réplicas?
5. ¿Por qué la latencia explota cuando la utilización se acerca al 100%?
6. ¿En qué condiciones el self-hosting sale más barato que una API?

## Preguntas del entrevistador

1. Tu servicio de LLM tiene un TTFT (Time to First Token) de 4 segundos en el pico de tráfico con static batching, aun sin saturar la memoria de la GPU. ¿Cómo resuelven el cuello de botella el continuous batching, el KV cache con paginación y la separación de capacidad entre prefill y decode?

## Entregable de la semana

Notebook resuelto y una página en `docs/` con el capacity planning de un servicio hipotético (carga, SLO, réplicas, costo mensual estimado).

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_23_exercicio.es.ipynb) · [`semana_23_exercicio.es.ipynb`](../notebooks/semana_23_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_23_gabarito.es.ipynb) · [`semana_23_gabarito.es.ipynb`](../notebooks/semana_23_gabarito.es.ipynb) |

[← Semana 22](/04-Phase-4-Fine-Tuning/docs/Semana-22-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 24 →](/05-Phase-5-MLOps-and-Agents/docs/Semana-24-Conceitos.es.md)
