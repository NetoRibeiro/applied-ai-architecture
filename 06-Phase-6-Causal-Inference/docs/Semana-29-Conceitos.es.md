# Semana 29 — Propensity Score Matching e Instrumental Variables

**Fase 6: Causal Inference y Experimentation** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Estimar efectos causales en observational data, cuando las personas **eligen** recibir el tratamiento. Dos herramientas: Propensity Score Matching (PSM), para cuando los confounders están observados, e Instrumental Variables (IV), para cuando no lo están.

## Por qué esto importa para un AI Architect

"Los usuarios que usan la feature de IA retienen un 30% más" es la frase más común y más engañosa de las presentaciones de producto: quien adopta la feature ya era distinto. Saber separar el efecto de la feature del perfil de quien la elige evita inversiones basadas en correlaciones, y es lo que se espera de alguien de nivel sénior en un equipo de datos.

## Conceptos

### 1. Confounding y selection bias

> **En palabras simples.** El **confounding** ocurre cuando una tercera característica influye tanto en quién recibe el tratamiento como en el resultado. Si quienes toman cierto remedio son, en promedio, más ricos y más sanos, comparar a quien lo toma con quien no lo toma mezcla el efecto del remedio con el de la riqueza. El **selection bias** es el problema general: los grupos ya eran distintos antes de cualquier tratamiento.

Un **confounder** es una variable que afecta tanto la probabilidad de recibir el tratamiento como el outcome. Las personas preocupadas por su salud descargan el personal trainer de IA **y** tienen el colesterol más bajo, con o sin la app.

`diferencia observada = efecto causal + selection bias`

Un **DAG** (directed acyclic graph) vuelve explícitas las suposiciones: `health_consciousness → uses_app`, `health_consciousness → cholesterol`, `uses_app → cholesterol`. El camino que pasa por el confounder es un **backdoor path**; ajustar por el confounder lo cierra.

No toda variable debe controlarse:

- **Confounder** (causa común): contrólalo.
- **Mediator** (está en el camino causal, p. ej.: "horas de ejercicio después de instalar la app"): no lo controles, o eliminas parte del efecto.
- **Collider** (efecto común del tratamiento y del outcome): no lo controles, o **creas** una asociación espuria.

Regla práctica: usa solo covariables medidas **antes** del tratamiento.

> **En el mundo real.** Durante años, estudios observacionales, como el *Nurses' Health Study*, indicaron que la terapia de reemplazo hormonal reducía las enfermedades cardíacas en las mujeres. En 2002, el experimento aleatorizado [**Women's Health Initiative**](https://doi.org/10.1001/jama.288.3.321), con más de 16 mil participantes, se interrumpió antes de lo previsto: la terapia aumentaba el riesgo. Las mujeres que optaban por la terapia eran más sanas y tenían más acceso a la atención médica; el beneficio aparente venía de esa diferencia.

### 2. Las hipótesis de identificación

> **En palabras simples.** Para estimar un efecto causal sin sorteo hay que suponer dos cosas. Primero, que se observaron todas las características que influyen en el tratamiento y en el resultado (**unconfoundedness**). Segundo, que para cada perfil de persona existen tratados y no tratados (**overlap**). La primera no puede probarse con los datos; depende de conocer bien el proceso.

Para estimar el efecto con datos observacionales ajustando por las covariables `X`:

- **Unconfoundedness / ignorability (selection on observables):** dado `X`, el tratamiento es "como si" estuviera sorteado. Todos los confounders están en `X`. **No es testeable.**
- **Overlap / positivity (common support):** para todo perfil `X`, hay probabilidad de ser tratado y de no serlo. Es verificable.

> **En el mundo real.** [LaLonde (1986)](https://www.jstor.org/stable/1806062) hizo la prueba más conocida de estas hipótesis. Partió de un experimento aleatorizado de capacitación laboral, con efecto conocido, reemplazó el grupo de control sorteado por personas de encuestas nacionales y aplicó los métodos estadísticos de la época. Las estimaciones se apartaron mucho del valor experimental, algunas con el signo opuesto. El paper sacudió la confianza en los métodos observacionales y motivó dos décadas de investigación.

### 3. Propensity score

> **En palabras simples.** El **propensity score** es la probabilidad de que una persona reciba el tratamiento, calculada a partir de sus características. Resume decenas de variables en un número. Dos personas con el mismo score, una tratada y otra no, son comparables: es como si, entre ellas, el tratamiento se hubiera decidido por sorteo.

`e(X) = P(T = 1 | X)`: la probabilidad de recibir el tratamiento dadas las características. Resultado central (Rosenbaum & Rubin): si la unconfoundedness vale dado `X`, también vale dado `e(X)`. Comparar unidades con el **mismo** propensity score equivale a comparar unidades sorteadas. Un problema de muchas dimensiones se reduce a una.

El propensity score es un **balancing score**: su propósito es equilibrar las covariables entre los grupos, no predecir bien el tratamiento. Un modelo de propensity con un AUC altísimo es una mala noticia: significa poca superposición.

> **En el mundo real.** [Dehejia y Wahba (1999)](https://doi.org/10.1080/01621459.1999.10473858) volvieron a los datos de LaLonde usando el propensity score, concepto propuesto por [Rosenbaum y Rubin](https://doi.org/10.1093/biomet/70.1.41) en 1983. Restringiendo la comparación a personas con scores parecidos, obtuvieron estimaciones cercanas al resultado experimental, de unos 1.800 dólares de aumento anual del ingreso. El resultado rehabilitó los métodos observacionales, con la salvedad, muy discutida después, de que depende de las variables disponibles.

### 4. PSM paso a paso

> **En palabras simples.** En el **propensity score matching**, para cada persona tratada se busca una no tratada con un score parecido, formando pares. Se descartan las que quedan sin par. Después se comprueba si los dos grupos quedaron de verdad parecidos en cada característica (**balance**). Recién entonces se comparan los resultados. La etapa de comprobación es la que distingue un análisis serio.

1. **Estimar** `e(X)` con logistic regression (u otro classifier), usando características previas al tratamiento.
2. **Verificar el overlap:** histogramas del score por grupo. Donde solo hay tratados (o solo controles), no existe comparación posible; recorta esas regiones (trimming).
3. **Matching:** para cada tratado, el control con el score más cercano (nearest neighbor), dentro de un **caliper** (tolerancia; regla común: 0,2 desviaciones estándar del logit del score). Opciones: 1:1 o 1:k; con o sin reposición.
4. **Chequear el balance:** la **SMD (standardized mean difference)** de cada covariable debe caer por debajo de 0,1 en valor absoluto. Usa la SMD, no p-values (que dependen del tamaño de la muestra). Un "love plot" muestra el antes y el después.
5. **Estimar:** la diferencia media del outcome entre los pares. Esto estima el **ATT**.

Si no se alcanza el balance, vuelve al paso 1 y mejora el modelo de propensity (interacciones, términos no lineales). El outcome solo debe mirarse después de que el balance sea aceptable: es el equivalente observacional de pre-registrar el análisis.

> **En el mundo real.** El estudio de [Connors et al.](https://doi.org/10.1001/jama.1996.03540110043030) (JAMA, 1996) aplicó el método a 5.735 pacientes de terapia intensiva para evaluar el cateterismo cardíaco derecho, un procedimiento muy usado y nunca probado en un experimento. Comparando pacientes con una probabilidad parecida de recibir el catéter, el procedimiento apareció asociado a una **mayor** mortalidad a los 30 días. El resultado impulsó la realización de experimentos aleatorizados, que no encontraron el beneficio que se suponía.

### 5. Alternativas al matching

> **En palabras simples.** Hay otras formas de usar el propensity score además de formar pares. La **inverse probability weighting** les da más peso a las personas que recibieron un tratamiento improbable para su perfil. Los métodos **doubly robust** combinan el score con un modelo del resultado y aciertan si al menos uno de los dos es correcto. En general, aprovechan mejor los datos que el matching.

- **IPW (Inverse Probability Weighting):** pondera cada tratado por `1/e(X)` y cada control por `1/(1 − e(X))`, creando una pseudo-población en la que el tratamiento no depende de `X`. Estima el ATE. Es sensible a los scores cercanos a 0 o 1 (pesos enormes); se usan truncamiento o pesos estabilizados.
- **Regression adjustment:** modelar el outcome en función de `T` y `X`.
- **Doubly robust (AIPW):** combina un modelo de outcome con uno de propensity; es consistente si **al menos uno** de los dos es correcto. Es la recomendación actual.
- **Double Machine Learning** y **meta-learners** (S-, T-, X-learner): extienden la idea a modelos flexibles y a efectos heterogéneos (CATE / uplift modeling).

> **En el mundo real.** El paper [*Why Propensity Scores Should Not Be Used for Matching*](https://doi.org/10.1017/pan.2019.11) (King y Nielsen, 2019) mostró, con simulaciones y datos reales, que formar pares por el score puede aumentar el desequilibrio entre los grupos y la dependencia de las elecciones del analista, sobre todo cuando se descartan muchas observaciones. Los autores recomiendan otras formas de matching o el uso del score como peso. El paper cambió la recomendación estándar en varias áreas.

### 6. El límite: unobserved confounding

> **En palabras simples.** Todos estos métodos solo corrigen diferencias **observadas**. Si existe un factor importante que no se midió, como la motivación o la gravedad de la enfermedad, ningún ajuste lo resuelve. Lo que se puede hacer es una **sensitivity analysis**: calcular qué tan fuerte tendría que ser un factor oculto para anular el resultado. Si tuviera que ser inverosímilmente fuerte, la conclusión se sostiene.

El PSM solo corrige lo que se **midió**. Si la motivación de la persona no está en los datos y afecta todo, el sesgo sigue ahí, y ningún diagnóstico de balance lo revela. El Paso 9 del notebook lo demuestra: balance perfecto en las covariables observadas, estimación equivocada.

Qué hacer: **sensitivity analysis** (¿qué tan fuerte tendría que ser un confounder oculto para anular el resultado? Rosenbaum bounds, E-value), buscar proxies del confounder o cambiar de estrategia de identificación.

> **En el mundo real.** En los años cincuenta, críticos como el estadístico Ronald Fisher decían que la asociación entre el cigarrillo y el cáncer de pulmón podía venir de un factor genético oculto. [Cornfield y colegas (1959)](https://doi.org/10.1093/jnci/22.1.173) respondieron con una cuenta: para explicar un riesgo nueve veces mayor entre los fumadores, ese factor tendría que ser al menos nueve veces más común entre los fumadores que entre los no fumadores. Ningún candidato se acercaba. Fue la primera sensitivity analysis formal.

### 7. Instrumental variables

> **En palabras simples.** Una **instrumental variable** es algo que empuja a las personas hacia el tratamiento por un motivo sin relación con el resultado, como un sorteo o una regla arbitraria. Comparando a quienes recibieron el empujón con quienes no, se mide el efecto del tratamiento sin la contaminación de las elecciones personales. Es un sorteo prestado de la naturaleza o de una regla.

Cuando hay un confounder oculto, se busca un **instrument** `Z`: una variable que

1. **Relevance:** afecta la probabilidad de recibir el tratamiento. (Testeable: un first stage fuerte.)
2. **Exclusion restriction:** solo afecta el outcome **a través** del tratamiento. (No testeable: es un argumento.)
3. **Independence (exogeneity):** no está relacionada con los confounders ocultos. (Idealmente, está sorteada o es "as good as random".)

Para la interpretación como LATE se agrega la **monotonicity**: el instrumento no hace que nadie cambie en el sentido contrario (no defiers).

Ejemplo: la distancia del escritorio a la sala de capacitación. Quien se sienta cerca hace más el curso de IA (relevance); la distancia no cambia el salario por otra vía (exclusion) y no tiene relación con la motivación (independence).

> **En el mundo real.** [Angrist (1990)](https://www.jstor.org/stable/2006669) usó el sorteo de reclutamiento para la Guerra de Vietnam, que definía el orden de convocatoria por la fecha de nacimiento. La fecha sorteada influía en la probabilidad de servir y no tenía ninguna relación con la capacidad de ganar dinero. Con ese instrumento, estimó que, a principios de los años ochenta, los veteranos blancos ganaban alrededor de un 15% menos de lo que habrían ganado sin haber servido.

### 8. 2SLS y el Wald estimator

> **En palabras simples.** El cálculo con un instrumento es una división. En el numerador, cuánto cambia el resultado entre quienes recibieron el empujón y quienes no. En el denominador, cuánto aumentó el empujón la adhesión al tratamiento. El **2SLS** lo hace en dos regresiones encadenadas. Si el empujón cambia poco la adhesión (**weak instrument**), la división es por un número chico, y el resultado se vuelve inestable.

**Two-Stage Least Squares:**

1. **First stage:** `T ~ Z`. Guarda el tratamiento predicho `T̂`. Contiene solo la variación del tratamiento causada por el instrumento, libre del confounder.
2. **Second stage:** `Y ~ T̂`. El coeficiente es el efecto causal.

Con un instrumento binario, esto se reduce al **Wald estimator**:

`efecto = (E[Y | Z=1] − E[Y | Z=0]) / (E[T | Z=1] − E[T | Z=0])`

El numerador es la **reduced form** (efecto del instrumento sobre el outcome, también llamado intention-to-treat); el denominador es el first stage.

Cuidados:

- **Weak instrument:** si el first stage es débil (F-statistic por debajo de ~10, según la regla clásica), el denominador queda cerca de cero, la estimación es inestable y está sesgada en la dirección del OLS. El notebook muestra la explosión.
- **LATE (Local Average Treatment Effect):** el IV estima el efecto en los **compliers**, aquellos cuya decisión cambia por el instrumento. No es el efecto en quienes harían el curso de todos modos (always-takers) ni en quienes nunca lo harían (never-takers). Otro instrumento puede dar otro número, y los dos estar bien.
- Los errores estándar del segundo paso hecho "a mano" están mal; usa una biblioteca (`linearmodels.IV2SLS`).
- El IV cambia sesgo por varianza: los intervalos son bastante más anchos que los del OLS.

> **En el mundo real.** [Angrist y Krueger (1991)](https://doi.org/10.2307/2937954) usaron el trimestre de nacimiento como instrumento para la escolaridad: por las reglas escolares estadounidenses, quien nace a principios del año puede abandonar la escuela con menos tiempo de estudio. Estimaron un retorno de alrededor del 7,5% de ingreso por año de escuela. [Bound, Jaeger y Baker (1995)](https://doi.org/10.1080/01621459.1995.10476536) mostraron después que el instrumento era débil, y que eso podía sesgar el resultado aun con cientos de miles de observaciones.

### 9. Instrumentos en productos digitales

> **En palabras simples.** En los productos digitales, los instrumentos abundan: todo A/B test es un sorteo. Si una prueba sorteó quién recibía un incentivo para usar una funcionalidad, el sorteo sirve de instrumento para medir el efecto de **usar** la funcionalidad, y no solo el de recibir el incentivo. Eso responde preguntas que la prueba original no hacía.

El mejor instrumento es un sorteo que controlas: un **encouragement design**. Se sortea quién recibe un banner, un correo o un descuento que invita a usar la feature. La invitación es el instrumento (relevante y aleatoria por construcción); la adopción es el tratamiento. Es la forma estándar de medir el efecto de las features opt-in, y el caso de **non-compliance** en los A/B tests: no todos los asignados al tratamiento lo usan.

Otras fuentes de instrumentos: la asignación aleatoria de agentes o revisores (judge / examiner designs), las fallas técnicas aleatorias, las reglas de elegibilidad con un corte arbitrario (lo que lleva al **Regression Discontinuity Design**, un pariente cercano).

> **En el mundo real.** [Peysakhovich y Eckles (2018)](https://arxiv.org/abs/1701.01140), entonces en **Facebook**, propusieron usar el acervo de miles de A/B tests ya realizados como un conjunto de instrumentos: cada prueba desplaza un poco ciertos comportamientos de los usuarios, y la combinación de todas permite estimar el efecto de esos comportamientos sobre resultados de largo plazo. El trabajo muestra cómo el historial de experimentos de una empresa puede reutilizarse para preguntas nuevas.

## Errores comunes

- Controlar por variables medidas después del tratamiento.
- Evaluar el propensity model por la accuracy en lugar del balance.
- Ignorar las regiones sin overlap.
- Chequear el balance con p-values.
- Presentar el PSM como prueba de causalidad sin discutir los confounders no observados.
- Usar un instrumento débil.
- Defender un instrumento solo por la relevance, sin argumentar la exclusion restriction.
- Interpretar el LATE como el efecto para toda la población.

## Lecturas y videos (fin de semana)

- Matheus Facure, *Causal Inference for the Brave and True*: Chapters *Graphical Causal Models*, *Propensity Score*, *Doubly Robust Estimation*, *Instrumental Variables* y *Non Compliance and LATE*.
- Scott Cunningham, *Causal Inference: The Mixtape*: Chapters *Directed Acyclic Graphs*, *Matching and Subclassification* e *Instrumental Variables*.
- Angrist & Pischke, *Mastering 'Metrics*, Chapter 3 (Instrumental Variables).
- Austin, *An Introduction to Propensity Score Methods for Reducing the Effects of Confounding in Observational Studies*.
- King & Nielsen, *Why Propensity Scores Should Not Be Used for Matching* (para conocer la crítica).
- Cinelli, Forney & Pearl, *A Crash Course in Good and Bad Controls*.
- Bibliotecas: `DoWhy`, `EconML`, `causalml`, `linearmodels`.

## Preguntas de autoevaluación

1. ¿Por qué comparar usuarios y no usuarios de una feature suele sobreestimar su efecto?
2. El balance después del matching quedó perfecto. ¿Eso garantiza una estimación sin sesgo?
3. ¿Cuáles son las condiciones de un instrumento y cuál de ellas es testeable?
4. ¿Por qué el IV estima un efecto "local"? ¿Quiénes son los compliers?
5. ¿Cuál es la diferencia entre confounder, mediator y collider, y cuál de ellos controlas?
6. ¿Cómo mide un encouragement design el efecto de una feature opt-in?

## Preguntas del entrevistador

1. Los usuarios que activan el copiloto de IA retienen un 30% más, pero la feature es opt-in y los power users ya retienen más naturalmente. ¿Cuándo resuelve el Propensity Score Matching ese sesgo de selección, dónde falla con los confounders no observados y cómo estima el efecto causal un encouragement design con Instrumental Variables?

## Entregable de la semana

Notebook resuelto y una nota en `docs/`: una afirmación correlacional que ya hayas escuchado sobre una feature, los confounders probables y un instrumento o encouragement design que propondrías.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_29_exercicio.es.ipynb) · [`semana_29_exercicio.es.ipynb`](../notebooks/semana_29_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_29_gabarito.es.ipynb) · [`semana_29_gabarito.es.ipynb`](../notebooks/semana_29_gabarito.es.ipynb) |

[← Semana 28](/06-Phase-6-Causal-Inference/docs/Semana-28-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 30 →](/06-Phase-6-Causal-Inference/docs/Semana-30-Conceitos.es.md)
