# Semana 24 — Experiment Tracking y Model Registry con MLflow

**Fase 5: MLOps, Deployment y Agent-First Products** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Volver rastreable el trabajo de modelado: registrar parameters, metrics, artifacts y models de cada ejecución con MLflow, comparar runs, promover un modelo en el Model Registry y cargarlo por un nombre estable.

## Por qué esto importa para un AI Architect

"¿Qué versión está en producción? ¿Con qué datos se entrenó? ¿Por qué reemplazamos la anterior?" Si la respuesta depende de la memoria de alguien o de un notebook perdido, no hay gobernanza. El experiment tracking y el model registry son la base de la auditoría, el rollback y la reproducibility, y son el primer escalón de madurez en MLOps.

## Conceptos

### 1. El problema

> **En palabras simples.** En un proyecto de machine learning, el código es la parte más pequeña. Hay datos que cambian, decenas de experimentos con ajustes distintos, modelos generados en fechas distintas. Sin registro, en pocas semanas nadie sabe decir qué combinación de datos, código y ajustes produjo el modelo que está en producción. El **experiment tracking** es la disciplina de anotarlo automáticamente.

El código de ML es una fracción pequeña de un sistema de ML. El resto son datos, configuración, infraestructura, monitoreo. El paper *Hidden Technical Debt in Machine Learning Systems* describe los costos ocultos: dependencias de datos sin versionar, configuración dispersa, experimentos irreproducibles, pipelines frágiles. MLOps es la disciplina que se ocupa de eso.

> **En el mundo real.** El paper [*Hidden Technical Debt in Machine Learning Systems*](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html) (Sculley et al., Google, 2015) trajo la figura más reproducida del área: una cajita llamada *ML code* rodeada de cajas mucho más grandes, de recolección de datos, verificación, configuración, monitoreo e infraestructura. Los autores, a partir de años de sistemas en producción en Google, argumentan que el costo de mantener un sistema de ML está casi todo fuera del modelo.

### 2. Los objetos de MLflow

> **En palabras simples.** **MLflow** organiza el trabajo en pocos conceptos. Un **experiment** es una carpeta para un problema. Cada **run** es un intento, con sus **parameters** (lo que se configuró), **metrics** (lo que se midió) y **artifacts** (los archivos generados, como el modelo y los gráficos). Con eso, cualquier intento puede encontrarse, compararse y repetirse.

| Objeto | Qué guarda |
|---|---|
| **Experiment** | Un conjunto de runs de un mismo problema |
| **Run** | Parameters, metrics, tags, artifacts y código de un intento |
| **Registered Model** | Un nombre estable (`detector-fraude`) con versiones numeradas |
| **Model Version** | Un modelo específico, vinculado al run que lo generó |
| **Alias** | Un puntero móvil a una versión (`@champion`, `@challenger`) |

Dos almacenamientos: el **backend store** (metadata: parámetros, métricas, registry; una base SQL) y el **artifact store** (archivos: modelos, figuras; filesystem u object storage como S3).

> **En el mundo real.** MLflow fue [lanzado por Databricks en 2018](https://www.databricks.com/blog/2018/06/05/introducing-mlflow-an-open-source-machine-learning-platform.html) como proyecto abierto, justamente para ofrecer a cualquier empresa lo que los grandes tenían internamente (como FBLearner, de Meta, y Michelangelo, de Uber). Hoy forma parte de la Linux Foundation, tiene decenas de millones de descargas mensuales y las principales nubes lo ofrecen como servicio gestionado. Su API se volvió un estándar de facto para el registro de experimentos.

### 3. Qué registrar en cada run

> **En palabras simples.** En cada run se registra lo necesario para reproducirlo y entenderlo: los hyperparameters, la versión del código, la versión de los datos, la **seed** del sorteo, las métricas a lo largo del entrenamiento y al final, y el entorno (versiones de las bibliotecas). La regla práctica: si alguien pregunta dentro de seis meses cómo se hizo este modelo, el run responde solo.

- **Parameters:** hyperparameters, base model, versión del dataset, seed. Son valores de entrada, inmutables en el run.
- **Metrics:** las de negocio (recall, precision, costo; Semana 1), no solo la loss. Pueden tener un `step`, lo que genera curvas (loss por epoch).
- **Artifacts:** confusion matrix, informe, muestras de errores, el modelo.
- **Tags:** git commit, autor, motivo del run, ticket.
- **Dataset:** hash o versión, y de dónde vino (`mlflow.log_input`).
- **Model signature e input example:** el contrato del modelo (columnas, tipos, shapes). Con signature, MLflow valida el input en inference y rechaza los schemas equivocados.

Regla: si la información haría falta para rehacer o explicar el resultado dentro de seis meses, entra.

`mlflow.autolog()` captura automáticamente parámetros y métricas de varias bibliotecas (scikit-learn, PyTorch Lightning, `transformers`). Es un buen comienzo; registra explícitamente lo que es específico de tu negocio.

> **En el mundo real.** El paper [*Deep Reinforcement Learning that Matters*](https://arxiv.org/abs/1709.06560) (Henderson et al., 2018) mostró por qué la seed entra en la lista: el mismo algoritmo, con el mismo código y los mismos hyperparameters, produjo resultados estadísticamente distintos al correrse con dos conjuntos diferentes de seeds. Las diferencias anunciadas entre algoritmos en varios papers eran menores que esa variación. Sin registrar la seed y repetir runs, no se sabe qué es ganancia y qué es suerte.

### 4. Model flavors y `pyfunc`

> **En palabras simples.** Los modelos se hacen con bibliotecas distintas, y cada una guarda a su manera. Un **flavor** de MLflow es el formato de empaquetado de cada biblioteca. `pyfunc` es el formato universal: cualquier modelo, de cualquier biblioteca, se expone con la misma función `predict`. Quien va a usar el modelo no necesita saber cómo se construyó.

MLflow guarda los modelos en **flavors** (`mlflow.sklearn`, `mlflow.pytorch`, `mlflow.transformers`). Todo modelo también se expone por el flavor genérico **`pyfunc`**, con un método `predict` uniforme: el código de serving no necesita saber de qué biblioteca vino el modelo. Junto al modelo quedan el `MLmodel` (metadata), `conda.yaml` / `requirements.txt` (entorno) y la signature.

Atención a la serialización: los formatos basados en pickle ejecutan código al cargarse; carga solo modelos de origen confiable. En las versiones recientes, MLflow es más restrictivo por defecto con los modelos de scikit-learn; en el notebook indicamos el formato explícitamente.

> **En el mundo real.** Esa interfaz común es lo que permite a plataformas como **Databricks Model Serving**, **Amazon SageMaker** y **Azure Machine Learning** desplegar como servicio web un modelo [registrado en MLflow](https://mlflow.org/docs/latest/models/) sin código específico para cada biblioteca. El paquete incluye, además de los pesos, la lista de dependencias y la firma de entrada y salida, lo que evita el problema clásico del modelo que solo funciona en la máquina de quien lo entrenó.

### 5. Tracking en el fine-tuning de LLMs

> **En palabras simples.** En el fine-tuning de LLMs hay más cosas que registrar: el modelo base y su versión, la configuración de LoRA, el chat template, la versión del dataset, las curvas de loss y ejemplos de respuestas generadas antes y después. Guardar ejemplos de texto es tan importante como guardar números: muchos problemas solo se ven leyendo.

La misma idea, otros campos:

- **Parameters:** base model y revision, `r`, `lora_alpha`, `target_modules`, learning rate, epochs, max length, versión del instruction dataset, quantization.
- **Metrics:** train/validation loss por step; parse rate y accuracy por campo; resultado OOD (Semana 21); pico de VRAM; tiempo de entrenamiento.
- **Artifacts:** el adapter, el model card, muestras de generación antes y después.

Para las aplicaciones de GenAI, MLflow también registra **prompts** como artefactos versionados y **traces** (Semana 25). Weights & Biases es la alternativa más usada, con los mismos conceptos.

> **En el mundo real.** El `Trainer` de la biblioteca `transformers` trae la integración lista: con `report_to="mlflow"`, cada entrenamiento registra automáticamente los hyperparameters y las curvas de loss de entrenamiento y evaluación. Desde la versión 2.x, MLflow también tiene funciones específicas para LLMs, como el registro de prompts y la evaluación de respuestas generadas (`mlflow.evaluate`), acompañando el cambio en el tipo de modelo que entrenan las empresas.

### 6. Comparar runs

> **En palabras simples.** Comparar runs es poner los intentos lado a lado y preguntar qué cambió y qué efecto tuvo. Para que la comparación sea justa, solo debe cambiar una cosa a la vez, el conjunto de evaluación debe ser el mismo, y las diferencias pequeñas deben confirmarse repitiendo el entrenamiento. La interfaz de MLflow lo facilita, pero la disciplina es de quien conduce los experimentos.

`mlflow.search_runs(order_by=["metrics.custo ASC"])` devuelve un DataFrame. Compara por la métrica de **negocio** definida antes del experimento, no por la que quedó más linda después. Los runs de un hyperparameter sweep pueden agruparse como child runs (`nested=True`) de un parent run.

> **En el mundo real.** El estudio [*Are GANs Created Equal?*](https://arxiv.org/abs/1711.10337) (Lucic et al., Google Brain, 2018) comparó varios algoritmos de generación de imágenes que sus papers presentaban como avances. Dándoles a todos el mismo presupuesto de búsqueda de hyperparameters y varias seeds, la mayoría alcanzó resultados parecidos a los del método original. Buena parte de las mejoras publicadas venía de más intentos de ajuste, no del algoritmo. Solo una comparación controlada lo reveló.

### 7. Model Registry y el ciclo de promoción

> **En palabras simples.** El **Model Registry** es el catálogo oficial de los modelos de la empresa. Cada modelo tiene versiones numeradas y un estado: en evaluación, en producción, retirado. Promover una versión a producción pasa a ser un acto registrado, con responsable y fecha, y volver a la versión anterior es inmediato. El sistema que usa el modelo pide lo que está en producción, sin conocer el archivo.

1. Un run bueno genera una **version** del registered model.
2. La candidata recibe el alias `@challenger` y pasa por validación: métricas en el test set, prueba OOD, chequeo de fairness y de latencia, revisión humana.
3. Aprobada, recibe el alias `@champion`. El servicio de inference siempre carga `models:/nombre@champion`.
4. El **rollback** es mover el alias hacia atrás: ningún cambio de código, ningún redeploy.

Separar "qué versión" (alias, en el registry) de "cómo cargar" (código) es lo que permite promover y revertir con seguridad. Los antiguos stages (`Staging`, `Production`) se reemplazaron por aliases y tags, que son más flexibles.

Las estrategias de rollout que se apoyan en esto: **shadow deployment** (el challenger recibe el tráfico en paralelo, sin responderle al usuario), **canary** (una fracción pequeña del tráfico) y **A/B test** (Fase 6).

> **En el mundo real.** Uber describió en 2017 su plataforma [**Michelangelo**](https://www.uber.com/blog/michelangelo-machine-learning-platform/), creada después de que los equipos empezaron a tener dificultades para saber qué modelos estaban en producción y cómo se habían generado. La plataforma guarda cada modelo entrenado como un objeto versionado, con datos, configuración y métricas, y permite desplegarlo y revertirlo de forma estandarizada. El relato inspiró los registros de modelos de las herramientas abiertas, incluido el de MLflow.

### 8. Lineage y auditoría

> **En palabras simples.** El **lineage** es el árbol genealógico de un modelo: de qué datos vino, con qué código, por qué run, quién lo aprobó y dónde se está usando. Sirve para responder preguntas de auditoría (¿por qué el modelo tomó esta decisión?) y de operación (si este dataset tenía un error, ¿qué modelos quedaron afectados?).

A partir de una versión en producción, debe ser posible llegar al run, y del run a los parámetros, al hash del dataset y al commit del código. Esa cadena es el **lineage**. Es lo que le responde a un auditor y lo que permite investigar un incidente ("¿el modelo empezó a fallar después de qué cambio?").

> **En el mundo real.** En los Estados Unidos, la norma [**SR 11-7**](https://www.federalreserve.gov/boarddocs/srletters/2011/sr1107.htm) de la Reserva Federal (2011) exige a los bancos documentación, validación independiente e inventario de todos los modelos usados en decisiones. En la Unión Europea, el **AI Act** ([Reglamento 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)) exige, para los sistemas de alto riesgo, documentación técnica y registros automáticos de funcionamiento. En los sectores regulados, el lineage es un requisito legal, no una buena práctica opcional.

### 9. Reproducibility

> **En palabras simples.** La **reproducibility** es poder obtener otra vez el mismo resultado. Depende de fijar todo lo que influye en el entrenamiento: código, datos, versiones de las bibliotecas, seeds y configuración. Aun así, en GPU puede haber pequeñas diferencias numéricas. El objetivo práctico es que los resultados sean equivalentes y que cualquier persona del equipo pueda rehacer el entrenamiento.

Un run es reproducible cuando se conocen: el código (commit), los datos (versión o hash), la configuración (parámetros), el entorno (versiones de las bibliotecas) y las seeds. MLflow guarda los cuatro últimos si los registras; la Semana 31 cierra el tema con la reproducción mediante un comando.

> **En el mundo real.** En 2019, la conferencia **NeurIPS** introdujo un checklist de reproducibility y empezó a incentivar el envío de código con los papers. El informe de los organizadores ([Pineau et al., 2021](https://arxiv.org/abs/2003.12206)) registra que la proporción de papers aceptados con código subió de menos de la mitad, en 2018, a casi el 75%, en 2019. El mismo informe describe un desafío en el que voluntarios intentaron reproducir papers aceptados, con éxito solo parcial en muchos casos.

### 10. Niveles de madurez en MLOps

> **En palabras simples.** Las empresas pasan por etapas en la forma de operar modelos. Al principio todo es manual: se entrena en un notebook y se copia el archivo. Después, el entrenamiento se vuelve un pipeline automatizado. En la etapa avanzada, los cambios en el código o en los datos disparan entrenamiento, pruebas y despliegue automáticos, con monitoreo. Saber en qué etapa está el equipo orienta la próxima inversión.

- **Level 0:** proceso manual, notebooks, deploy esporádico.
- **Level 1:** pipeline de entrenamiento automatizado, continuous training, tracking y registry.
- **Level 2:** CI/CD completo para los pipelines, pruebas automatizadas de datos y de modelo, monitoreo que dispara el reentrenamiento.

Esta semana cubre lo necesario para salir del nivel 0.

> **En el mundo real.** La referencia más usada es el documento de **Google Cloud** [*MLOps: Continuous delivery and automation pipelines in machine learning*](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning), que define tres niveles: 0 (proceso manual), 1 (pipeline de entrenamiento automatizado) y 2 (CI/CD completo). Microsoft publica un modelo equivalente con cinco niveles. Ambos parten de la misma constatación: la mayoría de las organizaciones empieza en el nivel más bajo y debería avanzar un escalón a la vez.

### 11. Dónde queda el servidor

> **En palabras simples.** MLflow necesita un lugar donde guardar los registros y los archivos. Puede ser una carpeta local, suficiente para estudiar; un servidor del equipo, con base de datos y almacenamiento compartido; o un servicio gestionado en la nube, que no requiere administración. La elección define quién puede ver los experimentos y si sobreviven al fin de una sesión.

Localmente, un archivo SQLite y una carpeta de artifacts. En equipo, un tracking server con base de datos y object storage, o un servicio gestionado (Databricks, Azure ML, SageMaker). La API de tracking es la misma; solo cambia la URI.

> **En el mundo real.** En **Google Colab**, el disco se borra cuando termina la sesión, y los runs grabados localmente se pierden, a menos que se guarden en Google Drive o se envíen a un servidor remoto. En el uso corporativo, MLflow lo ofrece como servicio gestionado Databricks y, desde 2024, Amazon SageMaker, con control de acceso integrado. En todos los casos el código cambia en una línea: `mlflow.set_tracking_uri(...)`.

## Errores comunes

- Registrar solo la loss y no la métrica de negocio.
- No registrar la versión o el hash de los datos.
- Cargar el modelo por un número de versión fijo en el código de serving.
- Promover un modelo sin validarlo fuera del conjunto en el que se eligió.
- Registrar todo en un único experiment sin tags, lo que vuelve imposible la búsqueda.
- Elegir el mejor run mirando el test set una y otra vez (el test set se vuelve validation).
- Guardar credenciales o datos sensibles como parameters o artifacts.

## Lecturas y videos (fin de semana)

- Documentación de MLflow: *Tracking* (conceptos y quickstart); *Models* (flavors, signature); *Model Registry* (versions, aliases, tags).
- Sculley et al., *Hidden Technical Debt in Machine Learning Systems*.
- Google Cloud, *MLOps: Continuous delivery and automation pipelines in machine learning* (los niveles 0, 1 y 2).
- Breck et al., *The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction*.
- Chip Huyen, *Designing Machine Learning Systems*, capítulos sobre model development y deployment (si tienes el libro).
- Opcional: documentación de MLflow, *MLflow for GenAI* (prompt registry, tracing, evaluation).

## Preguntas de autoevaluación

1. ¿Cuál es la diferencia entre un run y una model version?
2. ¿Por qué el servicio debe cargar el modelo por alias y no por número de versión?
3. Enumera cinco cosas necesarias para reproducir un entrenamiento.
4. ¿Qué registrarías en un run de fine-tuning con LoRA?
5. ¿Para qué sirve la model signature?
6. ¿Cuál es la diferencia entre shadow deployment y canary?

## Preguntas del entrevistador

1. Un modelo en producción empezó a degradarse después de un deploy el viernes y el equipo no sabe exactamente qué dataset, hiperparámetro o commit generó esa versión. ¿Cómo estructuras MLflow Tracking, el Model Registry con aliases y rollbacks seguros con canary o shadow deployment?

## Entregable de la semana

Notebook resuelto y una captura (o tabla exportada) de la comparación de runs en `docs/`, con la justificación de la versión promovida.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_24_exercicio.es.ipynb) · [`semana_24_exercicio.es.ipynb`](../notebooks/semana_24_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/05-Phase-5-MLOps-and-Agents/notebooks/semana_24_gabarito.es.ipynb) · [`semana_24_gabarito.es.ipynb`](../notebooks/semana_24_gabarito.es.ipynb) |

[← Semana 23](/05-Phase-5-MLOps-and-Agents/docs/Semana-23-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 25 →](/05-Phase-5-MLOps-and-Agents/docs/Semana-25-Conceitos.es.md)
