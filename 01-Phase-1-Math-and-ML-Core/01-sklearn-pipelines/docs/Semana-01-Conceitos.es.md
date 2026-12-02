# Semana 1 — Scikit-Learn Pipelines y la Accuracy Paradox

**Fase 1: Math Foundations y ML Core** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Recalibrar lo que ya dominas de ML clásico (preprocesamiento, `Pipeline`, métricas de clasificación) y releer cada punto con la mirada de quien va a evaluar LLMs y sistemas RAG. Al final deberías poder mirar una confusion matrix y traducir cada celda en costo de negocio, elegir un threshold con argumentos y explicar por qué accuracy es la métrica equivocada para casi cualquier problema real.

## Por qué esto importa para un AI Architect

Evaluar un LLM es, en el fondo, un problema de clasificación con clases desbalanceadas: la mayoría de las respuestas son correctas, y lo que interesa es la minoría equivocada. Hallucination detection, prompt injection guardrails, retrieval relevance y routing son todos clasificadores binarios o multiclase. Quien no domina precision y recall en un problema tabular no puede defender un criterio de evaluación ante la dirección, ni discutir de igual a igual con un equipo de Search.

## Conceptos

### 1. Feature encoding: lo que el modelo realmente ve

> **En palabras simples.** Un modelo solo hace cuentas con números. **Feature encoding** es la traducción de categorías (color, ciudad, tipo de tienda) a números. La traducción ingenua, numerar las categorías (**label encoding**), crea sin querer una jerarquía: si Manzana es 0 y Naranja es 2, el modelo entiende que Naranja "vale más". El **one-hot encoding** evita esto dando a cada categoría su propia columna de sí/no, como un formulario con una casilla para cada opción. El **embedding** es el paso siguiente: en lugar de casillas aisladas, cada categoría recibe una pequeña lista de números que el modelo aprende, y las categorías que se comportan de forma parecida terminan con listas parecidas.

**Label encoding** (`Manzana=0, Banana=1, Naranja=2`) introduce un orden y una distancia que no existen: para el modelo, Naranja está "el doble de lejos" de Manzana que Banana. Los tree-based models lo toleran, porque solo hacen splits (`x <= 0.5`). Los modelos basados en álgebra lineal (linear/logistic regression, neural networks) multiplican el valor por un peso y, por lo tanto, tratan el orden como información.

**One-hot encoding** crea un vector por categoría con un único `1`. Todos los vectores son ortogonales entre sí (dot product igual a cero): ninguna categoría está más cerca de otra. El costo es la dimensionalidad: 50 mil categorías se convierten en 50 mil columnas dispersas.

**El puente hacia los embeddings.** Un embedding resuelve el problema del one-hot a propósito: en lugar de 50 mil dimensiones ortogonales, cada categoría (o token) recibe un vector denso de, digamos, 768 dimensiones, y el entrenamiento aprende cuáles deben quedar cerca. Matemáticamente, una `nn.Embedding` es una capa lineal aplicada a un vector one-hot. Lo verás en código en la Semana 6.

Qué usar en datos tabulares: `OneHotEncoder` para baja cardinalidad; `OrdinalEncoder` solo cuando el orden es real (bajo/medio/alto); target encoding o embeddings para alta cardinalidad, con doble cuidado con el leakage.

> **En el mundo real.** En la competencia de Kaggle **Rossmann Store Sales** (2015), el objetivo era predecir las ventas diarias de 1.115 farmacias en Alemania. En lugar de one-hot para tienda, día de la semana y estado, Guo y Berkhahn entrenaron **entity embeddings** para cada variable categórica y quedaron en 3.er lugar con poca ingeniería manual de features. El resultado más citado del paper ([*Entity Embeddings of Categorical Variables*](https://arxiv.org/abs/1604.06737)): los embeddings aprendidos para los estados alemanes, dibujados en dos dimensiones, reproducen aproximadamente el mapa de Alemania. Nadie le informó la geografía al modelo; surgió del patrón de ventas.

### 2. Feature scaling

> **En palabras simples.** **Feature scaling** es poner todas las columnas en la misma regla. Imagina comparar dos casas sumando "número de habitaciones" (3 o 4) con "precio" (800.000 o 900.000): el precio domina la cuenta solo porque sus números son más grandes, no porque importe más. El `StandardScaler` reescribe cada columna como "cuántas desviaciones por encima o por debajo de la media", de modo que todas parten con el mismo peso.

- `StandardScaler`: `z = (x − μ) / σ`. Centra en 0, desviación 1. Estándar para modelos entrenados con gradient descent.
- `MinMaxScaler`: comprime en `[0, 1]`. Sensible a outliers (un valor extremo aplasta a todos los demás).
- `RobustScaler`: usa mediana e IQR; preferible con outliers fuertes.

Por qué importa: en modelos entrenados por gradiente, features en escalas muy distintas dejan la loss surface alargada como un valle estrecho. El gradiente es enorme en una dirección y minúsculo en la otra, y ninguna learning rate sirve para las dos (lo vas a provocar en la Semana 3). Los tree-based models son invariantes a la escala; por eso el `RandomForestClassifier` del lab funcionaría sin el scaler. Está en el `Pipeline` porque lo que importa es el hábito, para cuando el estimador sea una red neuronal.

En Deep Learning la misma idea reaparece dentro de la red, como `LayerNorm` y `BatchNorm`.

> **En el mundo real.** El dataset **Wine** (178 vinos italianos, 13 medidas químicas), incluido en scikit-learn, tiene una columna, `proline`, con valores en las centenas hasta cerca de 1.680, mientras otras, como `hue`, rondan 1. El ejemplo oficial [*Importance of Feature Scaling*](https://scikit-learn.org/stable/auto_examples/preprocessing/plot_scaling_importance.html) muestra el efecto: sin scaling, el PCA produce un primer componente que es prácticamente solo `proline`, y un clasificador entrenado sobre él funciona mal; con `StandardScaler`, las tres variedades de vino se separan con claridad y la accuracy sube de forma notable. Mismos datos, mismo modelo; solo cambió la regla.

### 3. Data leakage y el papel del `Pipeline`

> **En palabras simples.** **Data leakage** es cuando el modelo, durante el entrenamiento, tiene acceso a una información que no existirá al usarlo de verdad. Es como estudiar para el examen con el solucionario en la mano: la nota del simulacro sale excelente y no dice nada de lo que el alumno sabe. El peligro es que el leakage no da error; solo produce métricas demasiado buenas. El `Pipeline` es la disciplina que impide la forma más común: garantiza que toda estadística (media, desviación, vocabulario) se calcule solo con los datos de entrenamiento.

Leakage es cualquier información del conjunto de test (o del futuro) que llega al entrenamiento. El caso más común y más sutil:

```python
X_scaled = StandardScaler().fit_transform(X)        # MAL: media y desviación calculadas con el test incluido
X_train, X_test = train_test_split(X_scaled, ...)
```

La corrección es el orden: primero el split, `fit` solo en el entrenamiento, `transform` en el test. El `Pipeline` de scikit-learn lo garantiza por construcción, incluso dentro de `cross_val_score` y `GridSearchCV`, donde el error manual es casi inevitable. Otras formas de leakage: features que solo existen después del evento (p. ej., "fecha del chargeback" en un modelo de fraude), duplicados entre entrenamiento y test, y selección de features hecha sobre el dataset completo.

Síntoma típico: métricas offline excelentes que se desploman en producción. Verás el mismo problema en fine-tuning (Semana 17), con ejemplos casi idénticos en train y test.

> **En el mundo real.** En la **KDD Cup 2008**, la tarea era detectar cáncer de mama en datos de mamografía de Siemens. El equipo ganador (IBM Research) descubrió que el **número de identificación del paciente** predecía la enfermedad: en el rango de IDs de 0 a 20.000, el 36% de los pacientes tenía cáncer; en el rango de 100.000 a 500.000, solo el 1%. La explicación probable es que los datos venían de instituciones distintas, unas de cribado y otras de tratamiento, cada una con su rango de IDs. El ID no tiene relación médica con la enfermedad y no ayudaría con un paciente nuevo. El caso se analiza en [*Leakage in Data Mining*](https://doi.org/10.1145/2020408.2020496) (Kaufman, Rosset y Perlich).

### 4. The accuracy paradox

> **En palabras simples.** **Accuracy** es el porcentaje de aciertos. Parece la medida obvia, y engaña siempre que uno de los resultados es raro. Un detector de incendios que nunca suena acierta el 99,9% de los días, porque casi nunca hay incendio, y es inútil justo el día que importa. Esa es la **accuracy paradox**: en problemas desbalanceados, el modelo que no hace nada parece excelente. Por eso, el primer paso siempre es calcular la accuracy de ese modelo perezoso (el **baseline**).

Con 0,5% de fraudes, el modelo que responde siempre "no es fraude" alcanza 99,5% de accuracy y cero utilidad. La accuracy está dominada por la majority class. Calcula siempre ese **baseline trivial** antes de celebrar cualquier número.

**Puente GenAI:** un asistente que responde bien 95 veces e inventa una cláusula contractual 5 veces tiene 95% de "accuracy" y es imposible de llevar a producción. La pregunta correcta no es "cuántas acertó", sino "cuáles falló y cuánto cuesta cada error".

> **En el mundo real.** El dataset público [**Credit Card Fraud Detection**](https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud) (Kaggle, del grupo de ML de la Université Libre de Bruxelles) contiene 284.807 transacciones reales de tarjetas europeas en dos días de septiembre de 2013. Solo **492 son fraudes: 0,172%**. Un modelo que responde "no es fraude" para todo alcanza **99,83% de accuracy** y deja pasar las 492. Por eso la propia descripción del dataset recomienda evaluar por el área bajo la Precision-Recall curve, y no por accuracy.

### 5. Confusion matrix y las métricas derivadas

> **En palabras simples.** La **confusion matrix** es una tabla de cuatro casillas que separa aciertos y errores por tipo. Piensa en un examen médico: puede acertar diciendo "enfermo" (**true positive**), acertar diciendo "sano" (**true negative**), alarmar a una persona sana (**false positive**) o dar el alta a una persona enferma (**false negative**). **Precision** responde: "cuando el examen dice enfermo, ¿cuántas veces acierta?". **Recall** responde: "de todos los enfermos, ¿cuántos encontró el examen?". Las dos medidas tiran en direcciones opuestas, y el **F1-score** es un resumen que solo es alto cuando las dos lo son.

|  | Predicted Negative | Predicted Positive |
|---|---|---|
| **Actual Negative** | TN | FP (false alarm, Type I error) |
| **Actual Positive** | FN (miss, Type II error) | TP |

- **Precision** = TP / (TP + FP). De las veces que el modelo dijo "positivo", ¿cuántas eran verdad?
- **Recall** (sensitivity, true positive rate) = TP / (TP + FN). De los positivos reales, ¿cuántos encontró el modelo?
- **Specificity** = TN / (TN + FP). **False positive rate** = 1 − specificity.
- **F1-score** = 2 · P · R / (P + R), la media armónica. Con P = 1,0 y R = 0,1, la media aritmética daría 0,55; el F1 da 0,18. La media armónica castiga el desequilibrio.
- **Fβ**: generalización en la que β > 1 da más peso al recall (F2 para detección de fraude o seguridad) y β < 1 da más peso a la precision.

Ejemplo numérico: 20.000 transacciones, 100 fraudes. El modelo marca 80 como fraude, de las cuales 60 lo son de verdad. TP = 60, FP = 20, FN = 40, TN = 19.880. Precision = 60/80 = 0,75. Recall = 60/100 = 0,60. Accuracy = 19.940/20.000 = 0,997. La accuracy no deja ver que el 40% de los fraudes pasó.

En el `classification_report`, fíjate en tres líneas: las métricas **por clase** (la de la minority class es la que interesa), `macro avg` (media simple entre clases, las trata a todas por igual) y `weighted avg` (ponderada por el support, vuelve a estar dominada por la majority class).

| Error | ML clásico | LLM / RAG |
|---|---|---|
| False Positive | Un correo legítimo va a spam | El modelo cita un documento que no dice eso (citation hallucination) |
| False Negative | Fraude aprobado | El guardrail deja pasar una prompt injection |

**Regla del arquitecto:** elige la métrica por el error más caro. Un FP caro (jurisprudencia inventada para un abogado) pide precision. Un FN caro (fuga de datos) pide recall.

> **En el mundo real.** El dataset [**Breast Cancer Wisconsin (Diagnostic)**](https://archive.ics.uci.edu/dataset/17/breast+cancer+wisconsin+diagnostic), incluido en scikit-learn, tiene 569 biopsias reales con 30 medidas de núcleos celulares: 212 malignas y 357 benignas. Un clasificador simple supera el 95% de accuracy, pero el número que mira un médico es otro: cuántos de los 212 tumores malignos se clasificaron como benignos (false negatives). Dos modelos con la misma accuracy pueden diferir justamente ahí, uno equivocándose hacia la falsa alarma (biopsia extra) y otro hacia la omisión (cáncer sin tratar). Es un buen dataset para repetir el lab de esta semana.

### 6. Decision threshold, PR curve y ROC curve

> **En palabras simples.** El modelo no responde "sí" o "no"; responde con una probabilidad, como "73% de probabilidad". El **threshold** es la nota de corte que convierte ese número en decisión. Bajar el corte hace que el modelo diga "sí" con más facilidad: encuentra más casos reales (sube el recall) y da más falsas alarmas (baja la precision). Subirlo hace lo contrario. No existe un corte correcto en abstracto; existe el corte adecuado al costo de cada error. La **Precision-Recall curve** es el gráfico que muestra todos los intercambios posibles para que elijas.

`predict()` aplica un threshold de 0,5 sobre `predict_proba()`. Ese 0,5 no tiene nada de especial: es una decisión de negocio que nadie tomó. Bajar el threshold aumenta el recall y reduce la precision; subirlo hace lo inverso. No se reentrena nada.

- **Precision-Recall curve:** todos los pares (recall, precision) posibles al variar el threshold. El resumen en un número es la **average precision (PR-AUC)**.
- **ROC curve:** true positive rate × false positive rate. El **ROC-AUC** es la probabilidad de que el modelo dé un score mayor a un positivo aleatorio que a un negativo aleatorio.

Con clases muy desbalanceadas la ROC engaña: como TN es enorme, el false positive rate queda minúsculo aun con miles de false positives, y la curva parece excelente. La PR curve no usa TN y muestra el problema. Usa PR cuando la clase positiva es rara y es la que importa.

> **En el mundo real.** En 2016, Google publicó en JAMA ([Gulshan et al.](https://doi.org/10.1001/jama.2016.17216)) un modelo entrenado con 128.175 imágenes de retina para detectar retinopatía diabética. El **mismo modelo** se reportó con dos thresholds, en el conjunto de validación EyePACS-1. En el punto de alta especificidad: sensitivity (recall) de 90,3% y specificity de 98,1%, adecuado para confirmar casos con pocas falsas alarmas. En el punto de alta sensibilidad: sensitivity de 97,5% y specificity de 93,4%, adecuado para cribado, cuando perder a un enfermo es el peor error. No se reentrenó nada entre uno y otro; solo cambió la nota de corte.

### 7. Cost-sensitive learning

> **En palabras simples.** No todos los errores cuestan lo mismo. **Cost-sensitive learning** es tenerlo en cuenta de forma explícita: en lugar de pedirle al modelo "equivócate lo menos posible", se le pide "gasta lo menos posible", asignando un precio a cada tipo de error. Hay tres formas: mover el threshold, dar más peso a los errores de la clase rara durante el entrenamiento (`class_weight`) o cambiar la proporción de las clases en los datos (**resampling**). **Calibration** es la garantía de que, cuando el modelo dice 80%, acierta cerca del 80% de las veces; sin eso, la cuenta de costos no cierra.

Tres palancas para lidiar con el desbalance, de la más barata a la más invasiva:

1. **Mover el threshold** con base en una matriz de costos (`costo = FN · c_fn + FP · c_fp`). Es lo que hace el Paso 8 del notebook.
2. **`class_weight="balanced"`**: pondera los errores de la minority class en la loss de forma inversamente proporcional a su frecuencia. No altera los datos.
3. **Resampling** (oversampling, SMOTE, undersampling): altera la distribución de entrenamiento y, con ella, las probabilidades predichas, que dejan de estar calibradas.

**Calibration:** un modelo está calibrado cuando, entre los casos en los que dice 0,8, cerca del 80% son positivos. Los thresholds basados en costos solo tienen sentido con probabilidades calibradas (`CalibratedClassifierCV`, reliability diagram).

> **En el mundo real.** La **KDD Cup 1998** usó datos reales de una organización de veteranos de EE. UU.: unas 95 mil personas que podían recibir una carta pidiendo una donación. Enviar cada carta costaba **US$ 0,68**; solo cerca del 5% respondía, con donaciones de montos variados. Un clasificador que maximiza accuracy concluye "nadie dona" y no envía nada. La formulación correcta, usada en los trabajos de [Zadrozny y Elkan](https://doi.org/10.1145/502512.502540) sobre este dataset, es enviar la carta cuando `probabilidad de donar × monto esperado de la donación > 0,68`. La decisión depende de probabilidades calibradas y de costos, no de acertar la clase.

## Errores comunes

- Reportar accuracy sin el baseline de la majority class.
- Hacer `fit` del scaler (o de cualquier transformador) antes del split.
- Olvidar `stratify=y` en el `train_test_split` con clases raras: el test puede quedar con poquísimos positivos.
- Elegir el threshold mirando el test set. El threshold es un hiperparámetro: elígelo en validation y repórtalo en test.
- Leer el `weighted avg` del report y concluir que el modelo va bien.

## Lecturas y videos (fin de semana)

- scikit-learn User Guide: *Pipelines and composite estimators*; *Metrics and scoring: classification metrics*; *Common pitfalls and recommended practices* (sección sobre data leakage).
- Google Machine Learning Crash Course: módulo *Classification* (thresholding, confusion matrix, precision/recall, ROC y AUC).
- Saito & Rehmsmeier, *The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets* (lee el abstract y las figuras).
- scikit-learn User Guide: *Probability calibration*.

## Preguntas de autoevaluación

1. ¿Por qué ajustar el `StandardScaler` antes del `train_test_split` es un error, aunque el resultado numérico cambie poco?
2. En un detector de prompt injection, ¿qué métrica maximizas y cuál es el costo de hacerlo?
3. ¿Qué pasa con precision y recall cuando el threshold baja de 0,5 a 0,1?
4. ¿Por qué el F1 usa media armónica y no aritmética?
5. Un modelo tiene un ROC-AUC de 0,98 en un dataset con 0,1% de positivos. ¿Por qué eso puede ser poco informativo?
6. ¿Cuál es la diferencia entre `macro avg` y `weighted avg`, y cuál de las dos esconde el problema de la minority class?

## Preguntas del entrevistador

1. En producción, tu clasificador de fraude tiene un ROC-AUC de 0,97, pero el equipo de riesgo se queja de que fraudes reales están pasando y clientes legítimos están siendo bloqueados. ¿Cómo investigas este problema, qué curva o métrica eliges para renegociar el threshold con el negocio y cómo garantizas que no hubo data leakage en el pipeline?

## Entregable de la semana

Notebook resuelto en GitHub y un párrafo en `docs/impacto-de-negocio.md` que describa, para el modelo de fraude, cuánto cuesta cada false positive y cada false negative, qué threshold recomendarías y cómo el mismo análisis se aplica a un hallucination detector en un sistema RAG.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/notebooks/semana_01_exercicio.es.ipynb) · [`semana_01_exercicio.es.ipynb`](../notebooks/semana_01_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/notebooks/semana_01_gabarito.es.ipynb) · [`semana_01_gabarito.es.ipynb`](../notebooks/semana_01_gabarito.es.ipynb) |

[Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 2 →](/01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/docs/Semana-02-Conceitos.es.md)
