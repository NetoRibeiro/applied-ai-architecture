# Applied AI Architecture (Enterprise AI Architect — Foundations)

[Versão em português](README.md)

Repositorio abierto de ingeniería aplicada y ruta de estudio de **32 semanas (4 ciclos)** para pasar de Ciencia de Datos e Ingeniería de Software a **Arquitectura de IA Corporativa**: desde la matemática detrás de los LLMs hasta RAG avanzado, fine-tuning (LoRA/QLoRA/DPO), MLOps, FinOps, inferencia causal y gobernanza en producción.

Este proyecto cumple dos funciones a la vez:
1. **Material abierto para que cualquier persona estudie y practique:** notebooks gratuitos en Google Colab (CPU/T4), lecturas de conceptos completas y un **sitio web interactivo (Workbench)** con simuladores matemáticos, comparador *Ejercicios vs. Solucionario*, plantillas de ADR/RFC y un **LogBook paso a paso**.
2. **Estructura de portafolio de ingeniería aplicada:** un espacio listo para documentar entregables reales (`docs/`), decisiones de arquitectura (ADRs/RFCs), métricas medidas y la evolución semanal en el `LOGBOOK.md`.

> **Idiomas:** todo el contenido está en portugués y en español. Los archivos en español llevan el sufijo `.es` junto al original (`Semana-NN-Conceitos.es.md`, `semana_NN_exercicio.es.ipynb`), y el sitio web tiene la versión en español bajo `/es/`. Los términos técnicos y los nombres de funciones y bibliotecas quedan en inglés.

[![Empezar por la Semana 1](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/notebooks/semana_01_exercicio.es.ipynb)

## Portafolio de entregables y decisiones de arquitectura

Quien use este repositorio (como referencia de estudio o como fork personal) puede registrar aquí los principales hitos prácticos completados a lo largo de los 4 ciclos:

| Ciclo | Entregable clave | Foco técnico | Estado |
|---|---|---|---|
| **Ciclo 1 (Sem. 1–4)** | Análisis financiero del *threshold* + mini vector DB en NumPy | Cost-sensitive ML (`FP` vs `FN`), Cosine Similarity, Gradient Descent, Autograd | `[ ]` En curso |
| **Ciclo 2 (Sem. 5–10)** | Mini-GPT desde cero + fine-tuning de un encoder sin *data leakage* | Training loop, Self-Attention causal/bidireccional, Hugging Face `transformers` | `[ ]` Por empezar |
| **Ciclo 3A (Sem. 11–16)** | Pipeline de Hybrid Search (BM25 + Dense + Reranker) evaluado | Vector DB con ACL/RLS, Recall@K, MRR, NDCG y Faithfulness | `[ ]` Por empezar |
| **Ciclo 3B (Sem. 17–22)** | ADR *RAG vs. Fine-Tuning* con QLoRA 4-bit y DPO | JSONL curation, LoRA desde cero, PEFT, trade-off costo × calidad | `[ ]` Por empezar |
| **Ciclo 4 (Sem. 23–32)** | Proyecto final + ADRs/RFCs + experimento y OEC | Serving/KV-cache, FinOps, OpenTelemetry, Guardrails, Causal Inference | `[ ]` Por empezar |

## Cómo usar el sitio web interactivo (Workbench)

Además de navegar por los archivos en GitHub y ejecutar los notebooks en Google Colab, puedes iniciar la aplicación web local (Node.js + React + Express):

```bash
npm install
npm run dev
```

El servidor arranca en el puerto `3000` (versión en español en `http://localhost:3000/es/`) y ofrece estas áreas integradas:

- **Currículo:** matriz visual de las 32 semanas, filtros por los 4 ciclos de la ruta y búsqueda de texto completo en las lecturas.
- **Lectura y notebooks:** lector editorial de los `Semana-NN-Conceitos.es.md` con comparador celda por celda (`# [TU CÓDIGO AQUÍ]` vs. solucionario) y enlaces directos a Colab.
- **Labs interactivos:** 5 simuladores en el navegador que reproducen la matemática de los notebooks (Threshold y costo, Vectores y Cosine Similarity, Gradient Descent, Recall@K/MRR/NDCG y LLM Serving/KV-Cache).
- **LogBook:** control de los **6 pasos semanales** en las 32 semanas (192 pasos), registro de horas, entregables, bloqueos, diario cronológico de comandos y exportación directa a `LOGBOOK.md` y a checklist.
- **Gobernanza:** editores Markdown con vista previa en vivo basados en las plantillas oficiales de ADR y RFC de la Fase 7, sincronizados en la nube.
- **Cuenta y control de acceso:** inicio de sesión con Google (Firebase Auth), persistencia por usuario en Firestore y panel de administración para aprobar, suspender o gestionar roles de acceso.

### Deploy con Docker en una VPS / EasyPanel (y configuración para forks)

Como `firebase-applet-config.json`, `firestore.rules` y `.env` están en el `.gitignore`, el build de Docker funciona aunque esos archivos no estén en el repositorio. Para habilitar el inicio de sesión con Google y la base Firestore en tu VPS/EasyPanel:

**Opción A — EasyPanel (variables de entorno en runtime):**
1. Conecta el repositorio usando el `Dockerfile`.
2. En la pestaña **Environment / .env** de EasyPanel, agrega:
   ```env
   FIREBASE_CONFIG_JSON={"projectId":"...","appId":"...","apiKey":"...","authDomain":"...","firestoreDatabaseId":"(default)"}
   ```
3. Publica las reglas de `firestore.rules.example` en el proyecto de Firebase y agrega el dominio de EasyPanel en **Firebase Console → Authentication → Settings → Authorized domains**.
4. Define el primer admin: entra al sitio una vez con Google, abre **Firebase Console → Firestore → `users/{tu uid}`** y cambia `role` a `"admin"` y `status` a `"approved"`. Quién es admin queda solo en Firestore; ningún e-mail va al código ni a las variables de entorno. Después, los demás admins se promueven desde el panel del sitio.

**Opción B — Docker Compose directamente en la VPS:**
```bash
cp .env.example .env
cp firebase-applet-config.example.json firebase-applet-config.json
cp firestore.rules.example firestore.rules
docker compose up -d --build
```

## Para quién es

- Data scientists, data analysts y data engineers que quieren trabajar con LLMs más allá de la llamada a una API.
- Personas de software que quieren la base de ML y de evaluación que les falta para diseñar sistemas de IA.
- Quien ya usa RAG o fine-tuning y quiere entender qué pasa por debajo.

### Lo que necesitas saber antes

| Requisito previo | Nivel |
|---|---|
| Python | Cómodo con funciones, clases, listas y diccionarios |
| pandas y NumPy | Uso básico |
| Machine Learning clásico | Ya entrenaste un modelo con scikit-learn y sabes qué es un train/test split |
| Matemática | Nivel de secundaria; la Fase 1 reconstruye álgebra lineal y cálculo desde cero |
| Inglés | Lectura técnica (los términos y las referencias están en inglés) |

¿No sabes si tienes el nivel? Haz la [prueba de nivelación](00-Phase-0-Nivelamento/notebooks/teste_nivelamento.es.ipynb) (unos 45 minutos, autocorregida). Si algún punto está flojo, la [Fase 0 de nivelación](00-Phase-0-Nivelamento/README.es.md), opcional, repasa Python, pandas, NumPy y el primer modelo con scikit-learn antes de la Semana 1. Si nunca programaste, empieza por un curso introductorio de Python; la lectura de la Semana 0 indica dos gratuitos.

### Lo que necesitas tener

- Una cuenta de Google, para usar [Google Colab](https://colab.research.google.com/). Los notebooks están dimensionados para la GPU T4 del plan gratuito; Colab Pro solo hace más cómodas las semanas de fine-tuning.
- Una cuenta de GitHub, para guardar tu progreso (recomendado).
- Unas **14 horas por semana**. A otro ritmo la ruta funciona igual: solo lleva más o menos tiempo.

No se necesita ninguna API key. Todos los modelos usados son abiertos y se descargan directamente del Hugging Face Hub.

## Cómo empezar

### 1. Haz un fork

Haz clic en **Fork** en la parte superior de esta página. El fork es tu cuaderno de estudio: en él guardas los notebooks resueltos y escribes los entregables de cada semana.

Si solo quieres probar, salta este paso y abre los notebooks directamente con los distintivos "Open in Colab".

### 2. Lee el plan

El [**PLANO_DE_ESTUDO.es.md**](PLANO_DE_ESTUDO.es.md) tiene el cronograma de las 32 semanas, con enlaces a la lectura y a los notebooks de cada una.

### 3. Abre la Semana 1

- Lectura: [Semana 1 — Scikit-Learn Pipelines y la Accuracy Paradox](01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/docs/Semana-01-Conceitos.es.md)
- Notebook: usa el distintivo al inicio de esta página.

### 4. Guarda tu trabajo

En Colab: **Archivo → Guardar una copia en GitHub** y elige tu fork. Los distintivos "Open in Colab" dentro de los notebooks apuntan a este repositorio original; para reabrir **tu** versión, usa **Archivo → Abrir cuaderno → GitHub** en Colab y selecciona tu fork.

## Cómo funciona cada semana

Cada semana tiene tres piezas:

| Pieza | Archivo | Para qué |
|---|---|---|
| Lectura de conceptos | `docs/Semana-NN-Conceitos.es.md` | Conceptos, fórmulas, ejemplos numéricos, errores comunes, referencias y preguntas de autoevaluación |
| Notebook de ejercicios | `notebooks/semana_NN_exercicio.es.ipynb` | Código con fragmentos marcados `# [TU CÓDIGO AQUÍ]` para que los completes |
| Solucionario (notebook resuelto) | `notebooks/semana_NN_gabarito.es.ipynb` | La misma secuencia resuelta, para comparar **después** de intentarlo |

El ciclo:

1. **Lee** la lectura de conceptos y el material externo que indica. Sin código.
2. **Responde** las preguntas de autoevaluación, de preferencia por escrito.
3. **Resuelve** el notebook de ejercicios, ejecutando las celdas en orden.
4. **Compara** con el solucionario. Las diferencias de estilo son normales; las diferencias de resultado merecen investigación.
5. **Escribe** el entregable de la semana (una nota, tabla o documento corto en `docs/`).
6. **Haz commit** en tu fork y marca la semana como completada.

### Rutina sugerida

| Cuándo | Qué | Tiempo |
|---|---|---|
| Sábado y domingo | Lectura de conceptos y material externo | ~4 h |
| De lunes a jueves | Notebook de ejercicios, dos o tres pasos por día | ~2 h/día |
| Viernes | Terminar, comparar con el solucionario, entregable y commit | ~2 h |

### Reglas que marcan la diferencia

- **Inténtalo antes de mirar el solucionario.** Trabarse veinte minutos en un ejercicio enseña más que leer la solución en dos.
- **No te saltes el entregable.** Escribir la conclusión con tus palabras es lo que fija el contenido, y los entregables se convierten en portafolio.
- **No te saltes la Fase 1**, aunque parezca básica. Las fases siguientes dan por sabidos el dot product, el gradient descent y el training loop.
- **Respeta los checkpoints.** La última lectura de cada fase lista lo que debes poder explicar sin consultar. Si no puedes, vuelve atrás antes de avanzar.

## La ruta

| Fase | Semanas | Lo que construyes |
|---|---|---|
| [0. Nivelación: Conocimientos Mínimos](00-Phase-0-Nivelamento/README.es.md) *(opcional)* | 0 | Si no estás seguro de aprovechar bien este curso, empieza por la Fase 0: prueba de nivelación, Python, pandas y el primer modelo |
| [1. Math Foundations y ML Core](01-Phase-1-Math-and-ML-Core/README.es.md) | 1–4 | Pipeline con análisis de costo por threshold; mini vector database en NumPy; gradient descent a mano; training loop en PyTorch |
| [2. Deep Learning y el Ecosistema Hugging Face](02-Phase-2-Deep-Learning/README.es.md) | 5–10 | MLP, bigram language model, self-attention desde cero, un mini-GPT y el fine-tuning de un encoder |
| [3. Advanced RAG, Search y Reranking](03-Phase-3-Advanced-RAG/README.es.md) | 11–16 | Semantic search con HNSW, vector database con filtros, RAG pipeline, hybrid search con reranking y evaluación con NDCG y faithfulness |
| [4. Parameter-Efficient Fine-Tuning](04-Phase-4-Fine-Tuning/README.es.md) | 17–22 | Instruction dataset, LoRA desde cero, fine-tuning con PEFT, QLoRA, evaluación frente a few-shot y DPO |
| [5. MLOps, Deployment y Agent-First Products](05-Phase-5-MLOps-and-Agents/README.es.md) | 23–26 | Capacity planning de un servicio de LLM, experiment tracking con MLflow, tracing y guardrails, tools para agents |
| [6. Causal Inference y Experimentation](06-Phase-6-Causal-Inference/README.es.md) | 27–30 | A/B tests con spillover, Difference-in-Differences, Propensity Score Matching, Instrumental Variables y Synthetic Control |
| [7. Governance y Engineering at Scale](07-Phase-7-Governance-and-Scale/README.es.md) | 31–32 | ADR y RFC, reproducción con un comando, un OEC validado y el proyecto final |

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

### Organización recomendada en 4 ciclos (hitos integradores)

Para evitar la fatiga de 32 semanas lineales y consolidar la visión de arquitectura en producción, la ruta se organiza en **4 ciclos con hitos entregables** (detallados en el [`PLANO_DE_ESTUDO.es.md`](PLANO_DE_ESTUDO.es.md)):

| Ciclo | Semanas | Foco e hito integrador |
|---|---|---|
| **Ciclo 1 — Base matemática y PyTorch** | 1–4 | Cost-sensitive thresholding y calibración, geometría vectorial y normalización L2, estabilidad de gradientes y Autograd/CUDA. **Hito:** motor de búsqueda vectorial en NumPy + estudio financiero del costo del error (`FP` vs `FN`). |
| **Ciclo 2 — Anatomía de los LLMs** | 5–10 | Training loop, tokenización, Self-Attention (causal vs. bidireccional), Mini-GPT y fine-tuning de un encoder sin data leakage. **Hito:** mapear todos los shapes del Transformer y decidir entre Encoder y Decoder. |
| **Ciclo 3 — RAG y PEFT (especialización)** | 11–22 | **Rama 3A (11–16):** HNSW, Vector DBs con **Document-Level ACL / RLS**, parsing real de PDFs/tablas, Hybrid Search + Reranking, NDCG y Faithfulness. **Rama 3B (17–22):** JSONL sin leakage, LoRA, QLoRA, evaluación económica vs. few-shot/RAG y DPO. **Hito:** un ADR que compare *RAG vs. Fine-Tuning* con métricas medidas. |
| **Ciclo 4 — Producción, FinOps, causalidad y gobernanza** | 23–32 | Serving/KV-cache, enrutamiento de modelos (FinOps), MLflow, spans de OpenTelemetry, guardrails calibrados, evaluación de trayectorias de agents, A/B por cluster/CUPED/DiD/PSM/IV/Synthetic Control, ADRs/RFCs y OEC. *(La Fase 6 — Semanas 27–30 — puede adelantarse justo después del Ciclo 1)*. **Hito:** capstone final reproducible de principio a fin. |

### Atajos posibles

El orden recomendado sigue los ciclos de arriba. Si tu objetivo inmediato es más acotado:

| Objetivo | Camino mínimo |
|---|---|
| Construir y evaluar RAG | Fase 1 → Semanas 6, 7 y 9 → Fase 3 |
| Fine-tuning de open-weight models | Fases 1 y 2 → Fase 4 |
| Experimentación y causal inference | Semana 1 → Fase 6 → Semana 32 |
| Llevar un sistema de LLM a producción | Fases 1 a 3 → Fase 5 → Fase 7 |

El proyecto final, descrito en la [lectura de la Semana 32](07-Phase-7-Governance-and-Scale/docs/Semana-32-Conceitos.es.md), reúne todas las fases en un sistema pequeño y documentado.

## Estructura del repositorio

```
applied-ai-architecture/
├── README.md / README.es.md     # esta guía
├── PLANO_DE_ESTUDO(.es).md      # cronograma de referencia de las 32 semanas y 4 ciclos
├── LOGBOOK(.es).md              # registro cronológico de comandos y estudio
├── server.ts                    # servidor Express + API del currículo/notebooks
├── src/                         # aplicación web interactiva (React + TypeScript + Tailwind)
├── 00-Phase-0-Nivelamento/      # opcional: prueba de nivelación y Semana 0
├── 01-Phase-1-Math-and-ML-Core/
│   ├── README.md / README.es.md # índice de la fase
│   └── 01-sklearn-pipelines/    # en la Fase 1, una subcarpeta por semana
│       ├── docs/                # lectura de conceptos y tus entregables
│       └── notebooks/           # ejercicios y solucionario (.ipynb y .es.ipynb)
├── 02-Phase-2-Deep-Learning/    # de la Fase 2 a la 7, docs/ y notebooks/ directamente en la fase
│   ├── README.md
│   ├── docs/
│   └── notebooks/
├── ...
└── 07-Phase-7-Governance-and-Scale/
    └── docs/templates/          # plantillas de ADR y de RFC
```

## Stack

| Área | Herramientas |
|---|---|
| Base | Python, NumPy, pandas, scikit-learn, SciPy, statsmodels |
| Deep Learning | PyTorch, Hugging Face `transformers`, `peft`, `bitsandbytes` |
| Retrieval | `sentence-transformers`, FAISS, Qdrant, pgvector, `rank_bm25` |
| MLOps | MLflow, Pydantic |
| Modelos | Qwen2.5 (0.5B y 1.5B), DistilGPT-2, DistilBERT, MiniLM multilingual |
| Workbench web | Node.js 22, Express, React, TypeScript, Tailwind CSS |

Cada notebook instala, en la primera celda, lo que no viene en Colab.

## Seguimiento del progreso

- **Con el LogBook interactivo (sitio web):** marca cada uno de los 6 pasos semanales (*Lectura*, *Autoevaluación*, *Ejercicios*, *Solucionario*, *Entregable*, *Commit*), registra horas y bloqueos y exporta tu `LOGBOOK.md` o tu checklist en Markdown con un clic.
- **Directamente en GitHub:** usa la checklist al final del [PLANO_DE_ESTUDO.es.md](PLANO_DE_ESTUDO.es.md), marca cada semana con `[x]` y registra tus sesiones en el [LOGBOOK.es.md](LOGBOOK.es.md).
- Haz un commit por cada semana completada. El historial del fork se convierte en la evidencia de tu recorrido.

## Preguntas frecuentes

**¿Necesito Colab Pro?**
No. Los notebooks están dimensionados para la GPU T4 del plan gratuito. El límite de uso de ese plan puede interrumpir sesiones largas en las Semanas 19 a 22; en esos casos, basta con retomar más tarde.

**¿Cuánto tiempo lleva?**
Unos siete meses y medio a 14 horas por semana. Con 7 horas por semana, el doble.

**¿Puedo ejecutarlo en mi computadora?**
Sí. Las semanas marcadas como CPU en el plan funcionan en cualquier máquina con Python. Para las marcadas como T4, lo recomendable es una GPU con 8 GB o más de VRAM.

**Una celda dio error. ¿Y ahora?**
Primero verifica que ejecutaste las celdas en orden y, en las semanas con GPU, que el entorno está en T4. Las bibliotecas de este ecosistema cambian rápido; el [PLANO_DE_ESTUDO.es.md](PLANO_DE_ESTUDO.es.md) indica qué notebooks se ejecutaron de principio a fin y cuáles solo pudieron validarse con modelos sustitutos. Si el error persiste, abre un issue con la semana, la celda y el mensaje.

**¿Por qué algunos nombres de variables y datos de ejemplo están en portugués?**
La ruta se escribió originalmente en portugués. El código de los notebooks en español es idéntico al original para que las dos versiones se mantengan sincronizadas; se tradujeron los textos, los comentarios y los mensajes, y cuando un dato en portugués importa para el ejercicio, el notebook lo explica.

**¿Por qué los términos técnicos están en inglés?**
Porque así aparecen en la documentación, en los papers, en las ofertas de empleo y en el día a día. Aprender el término original evita tener que traducirlo de vuelta después.

## Cómo contribuir

Las correcciones y mejoras son bienvenidas:

- **Issues:** error en un notebook, explicación confusa, enlace roto, sugerencia de contenido o de traducción.
- **Pull requests:** correcciones puntuales. Para cambios mayores, abre antes un issue para alinear.

## Licencia y créditos

Distribuido bajo la licencia [Apache 2.0](LICENSE). Úsalo, adáptalo, haz un fork para tu propio portafolio y compártelo con la comunidad, manteniendo el aviso de licencia.

---

*Currículo base creado por Neto Ribeiro ([`NetoRibeiro/applied-ai-architecture`](https://github.com/NetoRibeiro/applied-ai-architecture) · [LinkedIn](https://www.linkedin.com/in/netoribeiro/)), ampliado con el Workbench web interactivo, el LogBook de 6 pasos, la revisión de la ruta en 4 ciclos y la versión en español, para estudio abierto y portafolio aplicado.*
