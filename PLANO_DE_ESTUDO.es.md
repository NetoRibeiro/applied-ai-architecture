# Plan de estudio — Enterprise AI Architect

[Versão em português](PLANO_DE_ESTUDO.md)

Ruta completa de 32 semanas (unos 7 meses y medio a 14 horas por semana) para pasar de Ciencia de Datos a Arquitectura de IA Corporativa. Cada semana combina tres piezas:

1. **Fundamentos y lectura de conceptos:** un documento Markdown con los conceptos, las fórmulas, ejemplos numéricos, errores comunes, los puentes hacia GenAI, el material externo recomendado y preguntas de autoevaluación. El texto está en español; los términos técnicos y los nombres de funciones y bibliotecas quedan en inglés, como se usan en el mercado y en la documentación.
2. **Notebook de ejercicios para Google Colab:** código con fragmentos marcados `# [TU CÓDIGO AQUÍ]` para que los completes.
3. **Solucionario (notebook resuelto):** la misma secuencia, resuelta, para comparar después de intentarlo.

Los archivos en español llevan el sufijo `.es` junto al original en portugués (`Semana-NN-Conceitos.es.md`, `semana_NN_exercicio.es.ipynb`, `semana_NN_gabarito.es.ipynb`). El código de los notebooks es idéntico en los dos idiomas; cambian el texto, los comentarios y los mensajes impresos. Los nombres de variables y algunos datos de ejemplo conservan su forma original en portugués.

## Cómo usarlo

### Rutina semanal

| Cuándo | Qué | Tiempo |
|---|---|---|
| Sábado y domingo | Lectura de conceptos de la semana y el material externo que indica. Ni una línea de código. | ~4 h |
| De lunes a jueves | Notebook de ejercicios en Colab, dos o tres pasos por día. | ~2 h/día |
| Viernes | Terminar los pasos, comparar con el solucionario, escribir el entregable en `docs/`, commit y registro en el `LOGBOOK.md`. | ~2 h |

### El ciclo de cada semana

1. Lee `Semana-NN-Conceitos.es.md` y responde mentalmente las preguntas de autoevaluación.
2. Abre `semana_NN_exercicio.es.ipynb` en Colab y completa los fragmentos marcados, ejecutando las celdas en orden.
3. Solo después abre `semana_NN_gabarito.es.ipynb`. Compara las soluciones; las diferencias de estilo son normales, las diferencias de resultado merecen investigación.
4. Produce el **entregable** descrito al final de la lectura (una nota, tabla o documento en `docs/`).
5. Commit. En la última semana de cada fase, revisa el **checkpoint**.

### Abrir los notebooks en Colab

Los distintivos "Open in Colab" abren el archivo directamente desde GitHub (`NetoRibeiro/applied-ai-architecture`, rama `main`). Para guardar tu trabajo en tu propio repositorio: *Archivo → Guardar una copia en GitHub*.

La columna **Entorno** indica si la semana necesita GPU. Cuando indique T4, selecciona *Entorno de ejecución → Cambiar tipo de entorno de ejecución → T4 GPU* antes de ejecutar.

## Las siete fases (y la Fase 0, opcional)

| Fase | Semanas | Objetivo |
|---|---|---|
| [0. Nivelación: Conocimientos Mínimos](00-Phase-0-Nivelamento/README.es.md) *(opcional)* | 0 | Si no estás seguro de aprovechar bien este curso, empieza por la Fase 0: Python, NumPy, pandas y el primer modelo con scikit-learn, con una prueba de nivelación a la entrada. |
| [1. Math Foundations y ML Core](01-Phase-1-Math-and-ML-Core/README.es.md) | 1–4 | Recalibrar el ML clásico y construir la base matemática (vectors, gradients, tensors) sobre la que se apoya todo lo demás. |
| [2. Deep Learning y el Ecosistema Hugging Face](02-Phase-2-Deep-Learning/README.es.md) | 5–10 | Abrir la black box: entrenar redes, implementar attention y un mini-GPT, y operar modelos reales con la biblioteca `transformers`. |
| [3. Advanced RAG, Search y Reranking](03-Phase-3-Advanced-RAG/README.es.md) | 11–16 | Diseñar y evaluar retrieval systems: embeddings, vector databases, hybrid search, reranking, ranking metrics y RAG evaluation. |
| [4. Parameter-Efficient Fine-Tuning (PEFT)](04-Phase-4-Fine-Tuning/README.es.md) | 17–22 | Adaptar open-weight models a un dominio: instruction dataset, LoRA, QLoRA, evaluation y preference alignment. |
| [5. MLOps, Deployment y Agent-First Products](05-Phase-5-MLOps-and-Agents/README.es.md) | 23–26 | Llevar a producción: model serving con latencia controlada, experiment tracking, observability, guardrails y análisis expuestos para agents. |
| [6. Causal Inference y Experimentation](06-Phase-6-Causal-Inference/README.es.md) | 27–30 | Demostrar impacto de negocio: experiments y métodos cuasi-experimentales en escenarios con network effects y spillover. |
| [7. Governance y Engineering at Scale](07-Phase-7-Governance-and-Scale/README.es.md) | 31–32 | Escalar en la organización: decisiones documentadas (RFCs, ADRs), reproducibility y la métrica correcta (OEC). |

```mermaid
flowchart LR
    F0[0. Nivelación, opcional] -.-> F1
    F1[1. Math y ML Core] --> F2[2. Deep Learning]
    F2 --> F3[3. RAG y Search]
    F2 --> F4[4. Fine-Tuning]
    F3 --> F5[5. MLOps y Agents]
    F4 --> F5
    F1 --> F6[6. Causal Inference]
    F5 --> F7[7. Governance]
    F6 --> F7
```

La Fase 6 depende solo de la Fase 1. Si una oportunidad laboral exige experimentación antes, puede adelantarse.

## Ruta de aprendizaje recomendada (4 ciclos e hitos integradores)

Para evitar la fatiga de 32 semanas lineales y consolidar la visión de arquitectura en producción, organiza la ejecución en **4 ciclos con hitos entregables**:

1. **Ciclo 1 — Base matemática, decisiones orientadas al costo y PyTorch (Semanas 1–4):**
   - *Foco:* cost-sensitive thresholding y calibración (Semana 1), geometría de embeddings y normalización L2 (Semana 2), estabilidad de gradientes (Semana 3) y Autograd/CUDA (Semana 4).
   - *Hito de salida:* un motor de búsqueda vectorial en NumPy + un estudio financiero del costo del error (`FP` vs `FN`) aplicado a guardrails y detección de alucinaciones.
2. **Ciclo 2 — Anatomía de los LLMs y ecosistema Hugging Face (Semanas 5–10):**
   - *Foco:* training loop, tokenización, Self-Attention (causal vs. bidireccional), Mini-GPT y fine-tuning de un encoder sin data leakage.
   - *Hito de salida:* poder mapear todos los shapes de una capa Transformer, explicar el crecimiento cuadrático del contexto/KV-cache y elegir entre Encoder y Decoder.
3. **Ciclo 3 — Especialización aplicada: RAG vs. Fine-Tuning (Semanas 11–22):**
   - *Rama 3A — Search y RAG avanzado (Semanas 11–16):* HNSW, Vector DBs con **Document-Level ACL / RLS**, parsing de documentos reales (tablas/PDFs), Hybrid Search (BM25 + Dense + RRF + Cross-Encoder), NDCG/MRR y Faithfulness.
   - *Rama 3B — PEFT y alineamiento (Semanas 17–22):* curaduría de JSONL sin leakage, LoRA desde cero, PEFT, QLoRA 4-bit, evaluación económica frente a *few-shot/RAG* y DPO.
   - *Hito de salida:* un ADR que compare *RAG vs. Fine-Tuning* sustentado en métricas medidas (NDCG, Faithfulness, latencia y costo de GPU).
4. **Ciclo 4 — Producción, FinOps, impacto causal y gobernanza (Semanas 23–32):**
   - *Bloque operativo (Semanas 23–26):* serving, KV-cache y batching, enrutamiento de modelos (FinOps), MLflow, spans de OpenTelemetry, guardrails calibrados, evaluación de trayectorias de agents y structured outputs.
   - *Bloque causal (Semanas 27–30):* A/B por cluster contra el spillover, CUPED, SRM, DiD, PSM, IV (con la *exclusion restriction* argumentada) y Synthetic Control. *(Puede adelantarse justo después del Ciclo 1).*
   - *Bloque de gobernanza y capstone (Semanas 31–32):* ADRs, RFCs, reproducibilidad con un comando, definición del OEC (evitando métricas proxy engañosas) y el **proyecto final que integra pipeline, observability, seguridad y medición de impacto**.

## Cronograma semana a semana

### Fase 0 — Nivelación: Conocimientos Mínimos (opcional)

Si no estás seguro de aprovechar bien este curso, empieza por la Fase 0. No cambia el orden de la trilha: quien ya tiene la base pasa directamente a la Fase 1.

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 0 | Nivelación: Python, pandas y el Primer Modelo ([prueba de nivelación](00-Phase-0-Nivelamento/notebooks/teste_nivelamento.es.ipynb)) | [lectura](00-Phase-0-Nivelamento/docs/Semana-00-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/00-Phase-0-Nivelamento/notebooks/semana_00_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/00-Phase-0-Nivelamento/notebooks/semana_00_gabarito.es.ipynb) | CPU |

### Fase 1 — Math Foundations y ML Core

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 1 | Scikit-Learn Pipelines y la Accuracy Paradox | [lectura](01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/docs/Semana-01-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/notebooks/semana_01_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/notebooks/semana_01_gabarito.es.ipynb) | CPU |
| 2 | La Geometría de los Datos: Linear Algebra con NumPy | [lectura](01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/docs/Semana-02-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/notebooks/semana_02_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/notebooks/semana_02_gabarito.es.ipynb) | CPU |
| 3 | El Motor del Aprendizaje: Calculus y Gradient Descent | [lectura](01-Phase-1-Math-and-ML-Core/03-calculus-gradient/docs/Semana-03-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/03-calculus-gradient/notebooks/semana_03_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/03-calculus-gradient/notebooks/semana_03_gabarito.es.ipynb) | CPU |
| 4 | El Puente hacia los Tensors: PyTorch y Autograd | [lectura](01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/docs/Semana-04-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/notebooks/semana_04_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/notebooks/semana_04_gabarito.es.ipynb) | T4 |

### Fase 2 — Deep Learning y el Ecosistema Hugging Face

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 5 | El Training Loop: nn.Module, DataLoader y MLP | [lectura](02-Phase-2-Deep-Learning/docs/Semana-05-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_05_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_05_gabarito.es.ipynb) | CPU |
| 6 | Tokenization, Embeddings y un Bigram Language Model | [lectura](02-Phase-2-Deep-Learning/docs/Semana-06-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_06_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_06_gabarito.es.ipynb) | CPU |
| 7 | Self-Attention desde Cero | [lectura](02-Phase-2-Deep-Learning/docs/Semana-07-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_07_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_07_gabarito.es.ipynb) | CPU |
| 8 | Construyendo un Mini-GPT | [lectura](02-Phase-2-Deep-Learning/docs/Semana-08-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_08_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_08_gabarito.es.ipynb) | T4 |
| 9 | Hugging Face por Dentro: Tokenizers, Hidden States y Generation | [lectura](02-Phase-2-Deep-Learning/docs/Semana-09-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_09_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_09_gabarito.es.ipynb) | T4 |
| 10 | Proyecto: Fine-Tuning de un Encoder con Training Loop Manual | [lectura](02-Phase-2-Deep-Learning/docs/Semana-10-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_10_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_10_gabarito.es.ipynb) | T4 |

### Fase 3 — Advanced RAG, Search y Reranking

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 11 | Embeddings y Semantic Search (Exact vs. HNSW) | [lectura](03-Phase-3-Advanced-RAG/docs/Semana-11-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_11_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_11_gabarito.es.ipynb) | T4 |
| 12 | Vector Databases: Qdrant, pgvector y Metadata Filtering | [lectura](03-Phase-3-Advanced-RAG/docs/Semana-12-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_12_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_12_gabarito.es.ipynb) | CPU |
| 13 | Chunking y el Primer RAG Pipeline | [lectura](03-Phase-3-Advanced-RAG/docs/Semana-13-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_13_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_13_gabarito.es.ipynb) | T4 |
| 14 | Hybrid Search y Multi-Stage Reranking | [lectura](03-Phase-3-Advanced-RAG/docs/Semana-14-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_14_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_14_gabarito.es.ipynb) | T4 |
| 15 | Ranking Metrics: Recall@K, MRR y NDCG | [lectura](03-Phase-3-Advanced-RAG/docs/Semana-15-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_15_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_15_gabarito.es.ipynb) | CPU |
| 16 | RAG Evaluation: Faithfulness, Context y Capstone | [lectura](03-Phase-3-Advanced-RAG/docs/Semana-16-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_16_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_16_gabarito.es.ipynb) | T4 |

### Fase 4 — Parameter-Efficient Fine-Tuning (PEFT)

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 17 | Instruction Dataset Engineering (JSONL) | [lectura](04-Phase-4-Fine-Tuning/docs/Semana-17-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_17_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_17_gabarito.es.ipynb) | CPU |
| 18 | LoRA desde Cero: la Matemática del Low Rank | [lectura](04-Phase-4-Fine-Tuning/docs/Semana-18-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_18_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_18_gabarito.es.ipynb) | CPU |
| 19 | Fine-Tuning con PEFT/LoRA | [lectura](04-Phase-4-Fine-Tuning/docs/Semana-19-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_19_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_19_gabarito.es.ipynb) | T4 |
| 20 | QLoRA: 4-bit Quantization | [lectura](04-Phase-4-Fine-Tuning/docs/Semana-20-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_20_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_20_gabarito.es.ipynb) | T4 |
| 21 | Evaluando el Fine-Tuned Model | [lectura](04-Phase-4-Fine-Tuning/docs/Semana-21-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_21_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_21_gabarito.es.ipynb) | T4 |
| 22 | Preference Alignment: DPO desde Cero | [lectura](04-Phase-4-Fine-Tuning/docs/Semana-22-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_22_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_22_gabarito.es.ipynb) | T4 |

### Fase 5 — MLOps, Deployment y Agent-First Products

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 23 | Model Serving: Latency, Throughput y Batching | [lectura](05-Phase-5-MLOps-and-Agents/docs/Semana-23-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_23_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_23_gabarito.es.ipynb) | T4 |
| 24 | Experiment Tracking y Model Registry con MLflow | [lectura](05-Phase-5-MLOps-and-Agents/docs/Semana-24-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_24_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_24_gabarito.es.ipynb) | CPU |
| 25 | Observability y Guardrails | [lectura](05-Phase-5-MLOps-and-Agents/docs/Semana-25-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_25_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_25_gabarito.es.ipynb) | CPU |
| 26 | Agent-First Analytics: Structured Outputs para Agents | [lectura](05-Phase-5-MLOps-and-Agents/docs/Semana-26-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_26_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_26_gabarito.es.ipynb) | CPU |

### Fase 6 — Causal Inference y Experimentation

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 27 | A/B Tests, Statistical Power y Spillover en Redes | [lectura](06-Phase-6-Causal-Inference/docs/Semana-27-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_27_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_27_gabarito.es.ipynb) | CPU |
| 28 | Difference-in-Differences (DiD) | [lectura](06-Phase-6-Causal-Inference/docs/Semana-28-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_28_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_28_gabarito.es.ipynb) | CPU |
| 29 | Propensity Score Matching e Instrumental Variables | [lectura](06-Phase-6-Causal-Inference/docs/Semana-29-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_29_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_29_gabarito.es.ipynb) | CPU |
| 30 | Synthetic Control | [lectura](06-Phase-6-Causal-Inference/docs/Semana-30-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_30_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_30_gabarito.es.ipynb) | CPU |

### Fase 7 — Governance y Engineering at Scale

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 31 | RFCs, ADRs y Reproducibility con un Comando | [lectura](07-Phase-7-Governance-and-Scale/docs/Semana-31-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_31_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_31_gabarito.es.ipynb) | CPU |
| 32 | OEC: la Métrica Correcta y el Capstone Final | [lectura](07-Phase-7-Governance-and-Scale/docs/Semana-32-Conceitos.es.md) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_32_exercicio.es.ipynb) | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/07-Phase-7-Governance-and-Scale/notebooks/semana_32_gabarito.es.ipynb) | CPU |

## De dónde salió cada idea del borrador original

| Idea | Dónde está |
|---|---|
| Guía de la Fase 1 (sklearn, álgebra lineal, cálculo, PyTorch) | Semanas 1 a 4, manteniendo los temas y los pasos del borrador |
| Laboratorio de fraude con `class_weight` | Semana 1, ampliado con el umbral de decisión y el costo de negocio |
| Search, Recommendation y Reranking (NDCG, MRR, Recall@K, embudo multietapa) | Semana 14 (embudo, BM25, RRF, cross-encoder, comprensión de la consulta) y Semana 15 (métricas) |
| Agent-First Analytics y AI Workflows | Semana 26 |
| A/B tests en redes y aleatorización por cluster | Semana 27 |
| Diff-in-Diff con spillover (SP × RJ) | Semana 28 |
| Propensity Score Matching (app de fitness) e Instrumental Variables (distancia al gimnasio) | Semana 29 |
| Synthetic Control (lanzamiento en España) | Semana 30 |
| RFCs, ADRs y reproducibilidad con MLflow | Semana 24 (MLflow y Model Registry) y Semana 31 (ADR, RFC, un comando) |
| El OEC y la proxy engañosa | Semana 32 |

En el borrador, la gobernanza aparecía como "Fase 7" sin una Fase 6; la Inferencia Causal ocupó ese lugar.

## Modelos y bibliotecas utilizados

Todos abiertos y sin necesidad de API key ni de aceptar licencias:

| Uso | Modelo |
|---|---|
| Generación y fine-tuning | `Qwen/Qwen2.5-0.5B-Instruct`, `Qwen/Qwen2.5-1.5B-Instruct`, `distilgpt2` |
| Embeddings (multilingües) | `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` |
| Reranking | `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1` |
| Fidelidad (NLI) | `MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7` |
| Clasificación | `distilbert-base-uncased` |

Los modelos de embeddings, reranking y NLI son multilingües y funcionan tanto en portugués como en español.

Bibliotecas: NumPy, pandas, scikit-learn, PyTorch, `transformers`, `peft`, `bitsandbytes`, `sentence-transformers`, FAISS, Qdrant, `rank_bm25`, MLflow, Pydantic, statsmodels, SciPy. Cada notebook instala en la primera celda lo que no viene en Colab.

Para cambiar a un modelo mayor (por ejemplo, cuando tengas una A100), modifica la constante `MODELO` al inicio del notebook.

## Estado de validación de los notebooks

- **Ejecutados de principio a fin** (solucionario, versión en portugués): Semana 0 y la prueba de nivelación (resuelta), Semanas 1 a 8, 12 (salvo la celda opcional de pgvector), 15, 17, 18, 24 a 32.
- **Ejecutados con modelos mínimos sustitutos**, lo que valida el código pero no la calidad de los resultados: Semanas 9, 11, 13, 14, 16, 19, 21, 22 y 23. En la primera ejecución real en la T4, los tiempos y los números serán distintos de los esperados en un modelo de juguete; si alguna celda falla por un cambio de versión de una biblioteca, el ajuste suele ser puntual.
- **Solo verificación de sintaxis:** Semana 10 (depende de la descarga del dataset AG News) y la Parte B de la Semana 20 (QLoRA con `bitsandbytes`, que exige una GPU CUDA).
- **Versión en español:** los notebooks `.es.ipynb` tienen exactamente el mismo código que los originales (verificado token por token, sin contar strings ni comentarios, con `npm run check:i18n`). Solo cambian textos y mensajes, así que el estado de validación de arriba vale para los dos idiomas.

## Convenciones del repositorio

```
NN-Phase-N-.../
├── README.md / README.es.md           # índice de la fase
├── docs/
│   ├── Semana-NN-Conceitos.md         # lectura de conceptos (portugués)
│   ├── Semana-NN-Conceitos.es.md      # lectura de conceptos (español)
│   └── (tus entregables)
└── notebooks/
    ├── semana_NN_exercicio.ipynb / .es.ipynb
    └── semana_NN_gabarito.ipynb  / .es.ipynb
```

En la Fase 1, `docs/` y `notebooks/` están dentro de la subcarpeta de cada semana. Las plantillas de ADR y RFC están en `07-Phase-7-Governance-and-Scale/docs/templates/` (`ADR-template.es.md`, `RFC-template.es.md`).

## Seguimiento

- [ ] Semana 0 (opcional) — Nivelación: Python, pandas y el Primer Modelo
- [ ] Semana 1 — Scikit-Learn Pipelines y la Accuracy Paradox
- [ ] Semana 2 — La Geometría de los Datos: Linear Algebra con NumPy
- [ ] Semana 3 — El Motor del Aprendizaje: Calculus y Gradient Descent
- [ ] Semana 4 — El Puente hacia los Tensors: PyTorch y Autograd
- [ ] Semana 5 — El Training Loop: nn.Module, DataLoader y MLP
- [ ] Semana 6 — Tokenization, Embeddings y un Bigram Language Model
- [ ] Semana 7 — Self-Attention desde Cero
- [ ] Semana 8 — Construyendo un Mini-GPT
- [ ] Semana 9 — Hugging Face por Dentro: Tokenizers, Hidden States y Generation
- [ ] Semana 10 — Proyecto: Fine-Tuning de un Encoder con Training Loop Manual
- [ ] Semana 11 — Embeddings y Semantic Search (Exact vs. HNSW)
- [ ] Semana 12 — Vector Databases: Qdrant, pgvector y Metadata Filtering
- [ ] Semana 13 — Chunking y el Primer RAG Pipeline
- [ ] Semana 14 — Hybrid Search y Multi-Stage Reranking
- [ ] Semana 15 — Ranking Metrics: Recall@K, MRR y NDCG
- [ ] Semana 16 — RAG Evaluation: Faithfulness, Context y Capstone
- [ ] Semana 17 — Instruction Dataset Engineering (JSONL)
- [ ] Semana 18 — LoRA desde Cero: la Matemática del Low Rank
- [ ] Semana 19 — Fine-Tuning con PEFT/LoRA
- [ ] Semana 20 — QLoRA: 4-bit Quantization
- [ ] Semana 21 — Evaluando el Fine-Tuned Model
- [ ] Semana 22 — Preference Alignment: DPO desde Cero
- [ ] Semana 23 — Model Serving: Latency, Throughput y Batching
- [ ] Semana 24 — Experiment Tracking y Model Registry con MLflow
- [ ] Semana 25 — Observability y Guardrails
- [ ] Semana 26 — Agent-First Analytics: Structured Outputs para Agents
- [ ] Semana 27 — A/B Tests, Statistical Power y Spillover en Redes
- [ ] Semana 28 — Difference-in-Differences (DiD)
- [ ] Semana 29 — Propensity Score Matching e Instrumental Variables
- [ ] Semana 30 — Synthetic Control
- [ ] Semana 31 — RFCs, ADRs y Reproducibility con un Comando
- [ ] Semana 32 — OEC: la Métrica Correcta y el Capstone Final
- [ ] Proyecto final (descrito en la lectura de la Semana 32)
