# Semana 0 — Nivelación: Python, pandas y el Primer Modelo

**Fase 1: Math Foundations y ML Core** · Lectura de conceptos (fin de semana, sin código) · términos técnicos mantenidos en inglés · semana opcional

## Objetivo

Darle a quien viene de fuera del área de datos lo mínimo que la Semana 1 supone: leer y escribir Python como lo usan los notebooks, manipular una tabla con pandas, hacer cálculos con NumPy y entrenar y evaluar un primer modelo con scikit-learn. Al final deberías saber qué son las features y el target, por qué los datos se dividen en entrenamiento y prueba, qué es el overfitting y por qué todo resultado debe compararse con un baseline.

**¿Esta semana es para ti?** Haz antes la [prueba de nivelación](../notebooks/teste_nivelamento.es.ipynb) (unos 45 minutos). Si aciertas 7 u 8 de las 8 tareas, pasa directamente a la Semana 1. Si aciertas de 4 a 6, lee las secciones de esta semana relacionadas con las tareas que fallaste y haz los pasos correspondientes del notebook. Con 3 o menos, haz la semana completa; si nunca programaste, reserva antes algunas semanas para un curso introductorio de Python (mira *Lecturas y videos*), porque esta semana repasa, no enseña desde cero.

## Por qué esto importa para un AI Architect

Un AI Architect no necesita ser el mejor programador del equipo, pero sí leer el código que el equipo escribe, ejecutar un experimento para resolver una duda y darse cuenta de cuándo un número es demasiado bueno para ser verdad. Casi todo el ecosistema de IA (PyTorch, Hugging Face, LangChain, las SDKs de los proveedores de LLM) es Python, y casi toda evaluación de modelos empieza con una tabla en pandas y termina en una métrica de scikit-learn. Las ideas de esta semana (separar entrenamiento de prueba, comparar con un baseline, desconfiar de resultados perfectos) son las mismas que, en la Fase 3, decidirán si un sistema RAG está listo para producción.

## Conceptos

### 1. El Python que usa la trilha

> **En palabras simples.** No necesitas saber todo Python. Los notebooks usan un subconjunto pequeño: guardar valores en variables, agrupar valores en **listas** y **diccionarios**, repetir una operación con un `for`, decidir con un `if` y empaquetar un cálculo en una **función** para reutilizarlo. Quien domina esas cinco piezas puede leer la mayoría de las celdas de la trilha.

Las estructuras que aparecen todo el tiempo (los nombres de variables están en portugués, como en los notebooks):

```python
precos = [19.9, 5.5, 42.0]                     # list: secuencia ordenada, acceso por posición
precos[0]                                      # 19.9 (la cuenta empieza en 0)
estoque = {"caneta": 120, "caderno": 35}       # dict: pares clave → valor
estoque["caderno"]                             # 35

def total_com_desconto(valores, desconto=0.1): # función con parámetro opcional
    return sum(valores) * (1 - desconto)

total_com_desconto(precos)                     # 60.66
print(f"Total: {total_com_desconto(precos):.2f}")  # f-string: texto con valores formateados
```

Dos construcciones compactas aparecen mucho en código de ML y conviene reconocerlas:

- **List comprehension:** `[p * 2 for p in precos if p > 10]` crea una lista nueva a partir de otra, con filtro opcional. Se lee "p por 2, para cada p en precos, si p es mayor que 10".
- **Dict comprehension:** `{nome: qtd for nome, qtd in estoque.items() if qtd < 50}` hace lo mismo con diccionarios.

Otros detalles que causan errores al principio: la indentación define los bloques (no hay llaves), `=` asigna y `==` compara, y un índice negativo cuenta desde el final (`precos[-1]` es el último elemento).

> **En el mundo real.** En el informe [**Octoverse 2024**](https://github.blog/news-insights/octoverse/octoverse-2024/), GitHub informó que Python superó a JavaScript y se convirtió en el lenguaje más popular de la plataforma, impulsado en buena parte por proyectos de IA y de ciencia de datos. Es también el lenguaje de los notebooks Jupyter, el formato que usa esta trilha.

### 2. NumPy: cálculos con tablas de números enteras de una vez

> **En palabras simples.** Un **array** de NumPy es una lista de números que sabe hacer cálculos en bloque. En lugar de sumar dos precios cada vez dentro de un `for`, escribes `a + b` y NumPy suma todos los pares de una vez, en código optimizado. Este estilo se llama **vectorización** y es la base de todo lo que viene después: una red neuronal es, en el fondo, una secuencia de cálculos con arrays enormes.

```python
import numpy as np
a = np.array([1.0, 2.0, 3.0])
a * 10              # array([10., 20., 30.]) — sin for
a.mean(), a.sum()   # 2.0, 6.0
M = np.array([[1, 2, 3], [4, 5, 6]])
M.shape             # (2, 3): 2 filas, 3 columnas
M.mean(axis=0)      # media de cada columna: array([2.5, 3.5, 4.5])
M.mean(axis=1)      # media de cada fila:    array([2., 5.])
M[:, 0]             # la primera columna entera: array([1, 4])
```

Tres ideas para recordar:

- **`shape`** es lo primero que hay que mirar cuando algo sale mal. Buena parte de los errores en ML es una matriz con la forma cambiada.
- **`axis`** dice en qué dirección "camina" el cálculo: `axis=0` recorre las filas y devuelve un valor por columna; `axis=1` devuelve un valor por fila.
- **Las comparaciones se vuelven máscaras:** `a > 1.5` devuelve `array([False, True, True])`, y `a[a > 1.5]` filtra. Sumar una máscara cuenta los `True`: `(a > 1.5).sum()` es 2.

> **En el mundo real.** El artículo [*Array programming with NumPy*](https://pmc.ncbi.nlm.nih.gov/articles/PMC7759461/) (Harris et al., *Nature*, 2020) registra que, en astronomía, NumPy formó parte del conjunto de software usado en el descubrimiento de las ondas gravitacionales y en la primera imagen de un agujero negro, obtenida por el Event Horizon Telescope. La misma biblioteca que usas para sacar la media de tres números está debajo de pandas y de scikit-learn, y PyTorch convierte sus arrays en tensors con una línea (Semana 4).

### 3. pandas: la hoja de cálculo programable

> **En palabras simples.** Un **DataFrame** de pandas es una hoja de cálculo dentro de Python: filas, columnas con nombre y un tipo por columna. Todo lo que harías con filtros, tablas dinámicas y "buscar vacíos" en Excel tiene un comando equivalente, con la ventaja de que el paso a paso queda escrito y puede repetirse mañana con un archivo nuevo.

Las operaciones que resuelven la mayor parte del trabajo (`loja` = tienda, `preco` = precio, `qtd` = cantidad, `receita` = ingresos):

| Tarea | Comando |
|---|---|
| Ver las primeras filas y los tipos | `df.head()`, `df.info()`, `df.describe()` |
| Seleccionar columnas | `df["preco"]`, `df[["loja", "preco"]]` |
| Filtrar filas | `df[df["preco"] > 100]`, `df[(df["loja"] == "A") & (df["qtd"] > 0)]` |
| Crear una columna | `df["receita"] = df["preco"] * df["qtd"]` |
| Agrupar y resumir | `df.groupby("loja")["receita"].sum()` |
| Contar categorías | `df["loja"].value_counts()` |
| Valores ausentes | `df.isna().sum()`, `df["preco"].fillna(df["preco"].median())`, `df.dropna()` |

Cuidados de quien empieza: en filtros con más de una condición usa `&` y `|` (no `and`/`or`) y pon cada condición entre paréntesis; `groupby` no modifica el DataFrame, devuelve un resultado nuevo; y la mayoría de los métodos devuelve una copia, así que hay que guardar el resultado (`df = df.dropna()`).

**Los valores ausentes merecen una decisión, no un reflejo.** Borrar las filas con `NaN` es simple, pero puede descartar justamente los casos interesantes (por ejemplo, clientes que no informaron sus ingresos). Rellenar con la mediana mantiene las filas, pero inventa un valor. En la Semana 1 verás que esta decisión también debe respetar la separación entre entrenamiento y prueba.

> **En el mundo real.** Según la [página oficial del proyecto](https://pandas.pydata.org/about/), el desarrollo de pandas empezó en 2008 en la gestora AQR Capital Management, con Wes McKinney, y el código se abrió a fines de 2009. Nació para analizar datos financieros y hoy es la herramienta estándar para tablas en Python. El libro del autor, [*Python for Data Analysis*](https://wesmckinney.com/book/), tiene una edición gratuita en línea.

### 4. Qué es un modelo de Machine Learning

> **En palabras simples.** Un modelo de **machine learning supervisado** aprende a responder una pregunta mirando muchos ejemplos ya respondidos. La información que le das en cada ejemplo son las **features** (tamaño del inmueble, barrio, número de habitaciones); la respuesta que debe aprender es el **target** (el precio). Si la respuesta es una categoría ("¿va a cancelar o no?"), el problema es de **clasificación**; si es un número ("¿cuánto va a costar?"), es de **regresión**.

Por convención, las features van en una matriz `X` (una fila por ejemplo, una columna por feature) y el target en un vector `y` (un valor por ejemplo). Entrenar es ajustar los parámetros internos del modelo para que, dado `X`, produzca algo cercano a `y`. Lo que cambia entre algoritmos es la forma del modelo:

- **Logistic regression:** suma ponderada de las features pasada por una función que devuelve una probabilidad entre 0 y 1. Simple, rápida y fácil de explicar.
- **Decision tree:** una secuencia de preguntas del tipo "¿la feature 3 es menor que 0,5?", aprendidas de los datos. Fácil de leer, pero, sin límite de profundidad, memoriza el entrenamiento (sección 5).
- **Random forest** y **gradient boosting:** muchos árboles combinados. Verás el random forest en la Semana 1.

No todo problema es supervisado. Agrupar clientes parecidos sin ninguna etiqueta previa es **unsupervised learning** (clustering); la trilha usa esta idea más adelante, al comparar embeddings por cercanía.

> **En el mundo real.** El dataset **Iris**, publicado por el estadístico Ronald Fisher en 1936, tiene 150 flores de tres especies, con cuatro medidas cada una (largo y ancho del sépalo y del pétalo). Las cuatro medidas son las features; la especie es el target. Casi noventa años después, todavía viene incluido en scikit-learn (`load_iris`) y es el primer ejemplo de clasificación de muchos cursos.

### 5. Entrenamiento, prueba y overfitting

> **En palabras simples.** Evaluar un modelo con los mismos ejemplos que usó para aprender es como tomar un examen con las mismas preguntas de los ejercicios: un alumno que memorizó las respuestas saca 10 sin haber aprendido nada. Por eso separamos una parte de los datos, el **test set**, que el modelo nunca ve durante el entrenamiento. Cuando un modelo va muy bien en el entrenamiento y mal en la prueba, memorizó en lugar de aprender. Eso se llama **overfitting**.

El flujo mínimo:

```python
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y)
```

- `test_size=0.2` reserva un 20% para prueba.
- `random_state=42` fija el sorteo, para que el resultado sea el mismo en cada ejecución (el número en sí no importa).
- `stratify=y` mantiene igual la proporción de clases en los dos lados. Con clases raras, sin esto la prueba puede quedarse casi sin ejemplos de la clase que interesa.

La señal de overfitting es la **distancia** entre la métrica en entrenamiento y en prueba. Un decision tree sin límite de profundidad suele acertar el 100% del entrenamiento; si acierta el 90% de la prueba, memorizó 10 puntos porcentuales de ruido. Limitar la complejidad (por ejemplo, `max_depth=3`) reduce el desempeño en entrenamiento y, con frecuencia, lo mejora en prueba. Lo opuesto, un modelo demasiado simple que va mal en los dos, se llama **underfitting**.

El test set solo vale mientras se use una vez. Si pruebas veinte variaciones y te quedas con la mejor en la prueba, la prueba pasó a formar parte del entrenamiento. Para elegir entre variaciones se usa una tercera parte, el **validation set**, o **cross-validation**; los dos aparecen en la Semana 1.

> **En el mundo real.** En el **Netflix Prize** (2006–2009), que pagó US$ 1 millón a quien mejorara en un 10% el sistema de recomendación de Netflix, las calificaciones ocultas se dividieron en dos mitades. El ranking público mostraba el resultado en una mitad (*quiz set*); el ganador se decidió con la otra (*test set*), que nadie veía. La regla existía justamente para que los equipos no ajustaran sus modelos al ranking: el test set de verdad es el que nadie puede consultar.

### 6. `fit`, `predict` y el baseline

> **En palabras simples.** En scikit-learn todos los modelos funcionan igual: creas el objeto, llamas a **`fit`** con los datos de entrenamiento para que aprenda y llamas a **`predict`** con datos nuevos para que responda. Antes de celebrar cualquier resultado, compáralo con un **baseline**: el modelo más tonto posible, como "responder siempre la clase más común". Si tu modelo no le gana con holgura, no aprendió nada útil.

```python
from sklearn.dummy import DummyClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import accuracy_score

baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
arvore = DecisionTreeClassifier(max_depth=3, random_state=42).fit(X_train, y_train)

accuracy_score(y_test, baseline.predict(X_test))
accuracy_score(y_test, arvore.predict(X_test))
```

Esta interfaz común es una de las razones del éxito de scikit-learn: cambiar el algoritmo es cambiar una línea. Fíjate en que `fit` solo recibe datos de entrenamiento; cualquier llamada a `fit` con datos de prueba es una filtración de información (**data leakage**, tema central de la Semana 1).

> **En el mundo real.** El dataset **Breast Cancer Wisconsin (Diagnostic)**, incluido en scikit-learn (`load_breast_cancer`) y usado en el notebook de esta semana, tiene 569 biopsias: 357 benignas y 212 malignas. Un "modelo" que responde siempre "benigno" acierta 357/569, o **62,7%**, sin mirar ninguna medida. Ese es el número que cualquier modelo real debe superar, y muestra por qué una accuracy del 63% no significa nada por sí sola.

### 7. Accuracy y la primera mirada a los errores

> **En palabras simples.** **Accuracy** es el porcentaje de respuestas correctas. Es la métrica más intuitiva y un buen punto de partida, pero trata todos los errores como iguales. En una biopsia, decir "maligno" para un tumor benigno (un susto y un examen más) y decir "benigno" para uno maligno (un cáncer sin tratar) cuentan igual para la accuracy. Para ver la diferencia hay que separar los errores por tipo.

La forma más simple de separar los errores es contar, en la prueba, cuántos casos de cada clase real recibieron cada respuesta. Con pandas:

```python
pd.crosstab(y_test, y_pred, rownames=["real"], colnames=["previsto"])
```

Esa tabla de conteos es la **confusion matrix**. En la Semana 1 le darás nombre a cada celda, derivarás de ella precision y recall y convertirás cada tipo de error en costo de negocio. Esta semana basta con poder responder: "de los casos realmente positivos, ¿cuántos dejó pasar el modelo?".

Un detalle que engaña a mucha gente: en `load_breast_cancer`, el código `0` es **maligno** y `1` es **benigno** (`data.target_names` muestra el orden). Revisa siempre qué significa cada código antes de interpretar una tabla.

### 8. Trabajar en un notebook de Colab

> **En palabras simples.** Un notebook es un documento con bloques de texto y bloques de código (las **celdas**) que ejecutas de uno en uno. Python guarda en memoria todo lo que ya se ejecutó, en el orden en que lo ejecutaste, no en el orden en que las celdas aparecen en pantalla. Casi todo error raro de principiante viene de ahí.

Reglas prácticas para los notebooks de la trilha:

- Ejecuta las celdas **de arriba abajo**. Si saltas una, las siguientes pueden fallar con `NameError` (variable que todavía no existe).
- Si algo se vuelve inexplicable, usa *Entorno de ejecución → Reiniciar sesión y ejecutar todo*. Eso recrea el estado desde cero.
- `Shift+Enter` ejecuta la celda y pasa a la siguiente.
- Las líneas que empiezan con `!` son comandos de terminal (por ejemplo, `!pip install ...`), no Python.
- Lee el mensaje de error **de abajo hacia arriba**: la última línea dice el tipo de error y, normalmente, la causa. Las líneas de arriba muestran el camino hasta él.
- Los fragmentos `# [TU CÓDIGO AQUÍ]` son el ejercicio. Inténtalo antes de abrir el solucionario; trabarse 15 minutos en un paso es parte del aprendizaje, trabarse una hora no.

## Errores comunes

- Evaluar el modelo con los mismos datos usados en el entrenamiento y concluir que es excelente.
- Celebrar una accuracy sin calcular el baseline de la clase más común.
- Olvidar `stratify=y` en `train_test_split` cuando una de las clases es rara.
- Borrar todas las filas con valores ausentes sin mirar cuántas son y de quién son.
- Interpretar los códigos del target sin revisar qué significa cada número (`target_names`).
- Ejecutar celdas fuera de orden y después no entender el error.

## Lecturas y videos (fin de semana)

- Si nunca programaste: el curso [*Python*](https://www.kaggle.com/learn/python) de Kaggle Learn (gratuito, en inglés, unas 5 horas) o el libro *Think Python*, de Allen Downey, capítulos 1 a 11 (hay [traducción al portugués](https://penseallen.github.io/PensePython2e/) y ediciones en español publicadas).
- Kaggle Learn: [*Pandas*](https://www.kaggle.com/learn/pandas) e [*Intro to Machine Learning*](https://www.kaggle.com/learn/intro-to-machine-learning). Son cortos y cubren exactamente lo que la Semana 1 supone.
- NumPy: [*NumPy: the absolute basics for beginners*](https://numpy.org/doc/stable/user/absolute_beginners.html), en la documentación oficial.
- pandas: [*10 minutes to pandas*](https://pandas.pydata.org/docs/user_guide/10min.html), en la documentación oficial.
- scikit-learn: [*Getting Started*](https://scikit-learn.org/stable/getting_started.html), una página que presenta `fit`, `predict`, `Pipeline` y evaluación.
- Google Machine Learning Crash Course: módulos *Introduction to ML* y *Datasets, generalization, and overfitting*.

## Preguntas de autoevaluación

1. ¿Cuál es la diferencia entre una lista y un diccionario, y cuándo usarías cada uno?
2. En un array con `shape` `(100, 5)`, ¿qué devuelve `.mean(axis=0)` y cuál es su `shape`?
3. ¿Cómo filtrarías, en un DataFrame, las ventas de la tienda "A" con un valor por encima de 100?
4. En un modelo que predice si un cliente va a cancelar la suscripción, ¿qué son las features y qué es el target? ¿Es clasificación o regresión?
5. Un modelo acierta el 100% en entrenamiento y el 81% en prueba. Otro acierta el 90% en entrenamiento y el 88% en prueba. ¿Cuál llevarías adelante y por qué?
6. ¿Por qué un modelo con un 95% de accuracy puede ser inútil?

## Entregable de la semana

Notebook resuelto en tu fork y un párrafo en `docs/primeiro-modelo.md` explicando, para alguien que no es del área, el resultado de los Pasos 8 a 10: cuánto acierta el baseline, cuánto acierta el mejor modelo, cuántos tumores malignos clasificó como benignos y por qué ese último número importa más que la accuracy.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Prueba de nivelación | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/00-nivelamento/notebooks/teste_nivelamento.es.ipynb) · [`teste_nivelamento.es.ipynb`](../notebooks/teste_nivelamento.es.ipynb) |
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/00-nivelamento/notebooks/semana_00_exercicio.es.ipynb) · [`semana_00_exercicio.es.ipynb`](../notebooks/semana_00_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/00-nivelamento/notebooks/semana_00_gabarito.es.ipynb) · [`semana_00_gabarito.es.ipynb`](../notebooks/semana_00_gabarito.es.ipynb) |

[Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 1 →](/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/docs/Semana-01-Conceitos.es.md)
