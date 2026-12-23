# Semana 30 — Synthetic Control

**Fase 6: Causal Inference y Experimentation** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Medir el efecto de una intervención cuando existe **una única** unidad tratada (un país, una ciudad, un producto) y ningún grupo de control natural. El Synthetic Control Method (método del control sintético) construye ese control como una combinación ponderada de unidades no tratadas y ofrece inferencia mediante placebo tests.

## Por qué esto importa para un AI Architect

Lanzamientos por mercado, cambios de precio en un país, una feature activada para un único cliente grande: son decisiones con `N = 1`. No hay A/B posible, ni un DiD confiable con un solo control. El synthetic control es el método estándar para estos casos en economía y, cada vez más, en tecnología (geo experiments, lanzamientos regionales, medición de marketing).

## Conceptos

### 1. La idea

> **En palabras simples.** Cuando el evento afecta a una única unidad, como un país, un estado o una tienda, no existe un grupo de control natural. El **synthetic control** fabrica uno: combina varias unidades no afectadas, con pesos, de modo que la mezcla reproduzca la trayectoria de la unidad afectada antes del evento. Después del evento, la diferencia entre la unidad real y su versión sintética es el efecto estimado.

No existe "otro país igual a España". Pero tal vez `0,5 × Italia + 0,4 × Portugal + 0,1 × Brasil` haya acompañado a España de cerca durante todo el período anterior al lanzamiento. Si esa combinación reproduce bien el pasado, es una estimación razonable de lo que España habría hecho **sin** la intervención: el counterfactual.

`efecto(t) = Y_treated(t) − Σⱼ wⱼ · Y_donorⱼ(t)`, para `t` en el post-period.

El conjunto de unidades no tratadas disponibles es el **donor pool**.

> **En el mundo real.** El método nació en el estudio de [Abadie y Gardeazabal (2003)](https://doi.org/10.1257/000282803321455188) sobre el costo económico del terrorismo en el País Vasco. Como ninguna región española era comparable, construyeron un País Vasco sintético, combinando principalmente Cataluña y Madrid, que acompañaba al original hasta fines de los años sesenta. Después de la escalada de la violencia, el PIB per cápita real quedó alrededor de un 10% por debajo del sintético.

### 2. Los pesos

> **En palabras simples.** Los **pesos** dicen cuánto entra cada unidad de comparación en la mezcla. Los elige un algoritmo para que la mezcla se parezca lo más posible a la unidad tratada antes del evento. No pueden ser negativos y suman el 100%. Como son explícitos, cualquiera puede ver de qué está hecho el control y discrepar con la receta.

Se eligen los pesos `w` que minimizan la distancia entre la unidad tratada y la combinación de los donors **en el pre-period**, con dos restricciones:

- `wⱼ ≥ 0` (sin pesos negativos);
- `Σ wⱼ = 1`.

Las restricciones hacen del sintético una **convex combination** de unidades reales: una interpolación, nunca una extrapolación. Sin ellas, el problema se vuelve una regresión común, que puede usar pesos negativos y extrapolar fuera de lo que sostienen los datos.

Efecto colateral útil: la solución tiende a ser **sparse** (pocos donors con peso positivo), lo que vuelve el resultado interpretable y auditable ("la España sintética es mitad Italia").

En el método original, la optimización también empareja **covariates** (predictores del outcome), con una matriz `V` que pondera la importancia de cada predictor. En la práctica, emparejar los outcomes del pre-period suele bastar, y es lo que hace el notebook con `scipy.optimize.minimize` (SLSQP).

> **En el mundo real.** En el estudio de la **Proposition 99**, que aumentó el impuesto a los cigarrillos en California en 1988 ([Abadie, Diamond y Hainmueller, 2010](https://doi.org/10.1198/jasa.2009.ap08746)), la California sintética está compuesta por cinco estados: Utah, Nevada, Montana, Colorado y Connecticut. Los otros 33 estados candidatos recibieron peso cero. En el año 2000, el consumo per cápita en la California real estaba unos 26 paquetes por debajo del de la sintética.

### 3. Por qué funciona: el modelo de factores

> **En palabras simples.** La lógica del método es esta: si la mezcla acompañó a la unidad tratada durante muchos años antes del evento, es probable que responda de la misma forma a las mismas fuerzas ocultas, como los ciclos económicos, las modas y las tendencias. No hace falta identificar esas fuerzas: basta con que la mezcla las haya reproducido durante el tiempo suficiente. Cuanto más largo y fiel sea el período anterior, más convincente es el argumento.

Supón que el outcome de cada unidad lo generan algunos factores latentes comunes (tendencia global, estacionalidad, ciclo económico), con sensibilidades (loadings) distintas por unidad. Si una combinación de donors reproduce la unidad tratada durante un pre-period largo, solo puede hacerlo por tener loadings parecidos, y entonces seguirá acompañándola en el post-period, incluso frente a shocks comunes.

Esto también explica una observación del notebook: los pesos no son únicos. Con muchos donors correlacionados, varias combinaciones reproducen el pre-period igual de bien. Lo que se evalúa es la calidad del ajuste, no la identidad de los donors.

> **En el mundo real.** En el estudio sobre la reunificación alemana ([Abadie, Diamond y Hainmueller, 2015](https://doi.org/10.1111/ajps.12116)), la Alemania Occidental sintética, formada principalmente por Austria, Estados Unidos, Japón, Suiza y los Países Bajos, reproduce el PIB per cápita alemán durante tres décadas, de 1960 a 1990. Después de la reunificación, la serie real pasa a quedar por debajo de la sintética, con una diferencia media de unos 1.600 dólares por persona al año hasta 2003.

### 4. Relación con el DiD

> **En palabras simples.** El DiD supone que los grupos habrían seguido en paralelo y les da el mismo peso a todas las unidades de control. El synthetic control elige los pesos para que la trayectoria anterior coincida, sin suponer paralelismo. Uno es más simple y exige la hipótesis; el otro es más flexible y exige un historial largo. Los métodos recientes combinan las dos ideas.

El DiD usa un control (o el promedio simple de varios) y supone parallel trends. El synthetic control **elige** la combinación que mejor satisface esa hipótesis en el pasado, y permite que los factores no observados tengan efectos que varían en el tiempo. Es una generalización guiada por los datos, en la que el control se elige con un procedimiento transparente en lugar de la intuición del analista.

> **En el mundo real.** El paper [*Synthetic Difference-in-Differences*](https://arxiv.org/abs/1812.09970) (Arkhangelsky et al., 2021) propuso esa combinación y la puso a prueba reanalizando los mismos datos de la Proposition 99. El estimador usa pesos para las unidades, como el synthetic control, y también para los períodos, y permite una diferencia constante de nivel, como el DiD. En las simulaciones con datos reales, resultó más robusto que los dos métodos originales.

### 5. Pre-treatment fit

> **En palabras simples.** La primera prueba de un synthetic control es visual: antes del evento, la línea sintética tiene que ir pegada a la línea real (**pre-treatment fit**). Si las dos ya divergían antes, la diferencia posterior no significa nada. Un mal ajuste indica que no existe una combinación de unidades capaz de imitar a la unidad tratada, y que el método no se aplica al caso.

El **RMSPE** (root mean squared prediction error) en el pre-period mide la calidad del sintético. Si no reproduce el pasado, no hay por qué confiar en él para el futuro. Regla: mira el gráfico del pre-period antes de mirar el efecto.

Buena práctica: reservar la parte final del pre-period como **validation** (ajustar los pesos en una parte y verificar el ajuste en la otra), para detectar el overfitting.

> **En el mundo real.** Abadie, en su [artículo de revisión de 2021](https://doi.org/10.1257/jel.20191450) en el *Journal of Economic Literature*, es explícito: el método no debe usarse cuando el ajuste anterior al evento es malo o cuando el período anterior es corto. En el caso de California, la serie sintética acompaña a la real durante casi veinte años, de 1970 a 1988, y esa adherencia visible es el principal argumento de credibilidad del estudio.

### 6. Inferencia por placebo

> **En palabras simples.** Con una única unidad tratada, las pruebas estadísticas habituales no funcionan. La alternativa es el **placebo test**: se aplica el mismo método a cada unidad no tratada, fingiendo que sufrió el evento. Si la unidad verdadera muestra un efecto mucho mayor que los placebos, es improbable que sea una coincidencia. Si varios placebos muestran efectos parecidos, el resultado no se sostiene.

Con una unidad tratada, no hay un error estándar clásico. Se usa una prueba de permutación.

**In-space placebo:**

1. Aplica el mismo procedimiento a cada donor, fingiendo que fue el tratado.
2. Para cada unidad, calcula la razón `RMSPE post / RMSPE pre`. La razón corrige el hecho de que algunas unidades tienen un mal ajuste desde el principio.
3. Si la razón de la unidad realmente tratada es la mayor (o una de las mayores), el efecto es inusual. `p-value = posición en el ranking / número de unidades`.

Con 15 donors, el menor p-value posible es `1/16 ≈ 0,063`. Pocos donors limitan la inferencia: no es posible obtener "p < 0,05" con menos de 20 unidades. Es una limitación honesta del diseño con `N = 1`.

**In-time placebo (backdating):** fingir que la intervención ocurrió antes; el efecto estimado en el intervalo falso debe ser nulo.

**Leave-one-out:** quitar un donor por vez y verificar si el resultado depende de un único país.

> **En el mundo real.** En el [estudio de la Proposition 99](https://doi.org/10.1198/jasa.2009.ap08746), el procedimiento se repitió para los 38 estados de control. Entre los que tenían un buen ajuste antes de 1988, ninguno presentó una caída comparable a la de California. La razón entre el desvío después y el desvío antes del evento fue la mayor justamente en California: la probabilidad de que eso ocurra por azar es de 1 en 39, alrededor de 0,026.

### 7. Requisitos y cuidados

> **En palabras simples.** El método tiene requisitos. Hace falta un historial largo antes del evento; unidades de comparación que no hayan sido afectadas, ni por el evento ni por shocks propios; y que la unidad tratada no sea tan extrema que ninguna mezcla la alcance. También hay que evitar probar muchas recetas y elegir la que da el resultado deseado.

- **Pre-period largo:** decenas de períodos. Con un pre-period corto y muchos donors, se ajusta ruido.
- **Donor pool limpio:** las unidades también afectadas por la intervención (spillover) o por grandes shocks propios en el período no pueden ser donors. El notebook muestra el sesgo: aproximadamente `peso × contaminación`.
- **Convex hull:** si la unidad tratada es más grande (o más chica) que todos los donors, ningún promedio ponderado la reproduce. Trabajar con la métrica normalizada (per cápita, índice) suele resolverlo.
- **Sin anticipación:** si los usuarios reaccionaron antes de la fecha oficial, mueve la fecha de la intervención hacia atrás.
- **Idiosyncratic shocks:** un evento que afecte solo a la unidad tratada en el post-period se confunde con el efecto. Ningún método lo resuelve; registra qué más pasó en el período.
- **No elijas los donors mirando el resultado.** Define el donor pool y la especificación antes.

> **En el mundo real.** [Born, Müller, Schularick y Sedláček (2019)](https://doi.org/10.1093/ej/uez020) aplicaron el método al referéndum del Brexit, de 2016, construyendo un Reino Unido sintético a partir de otras economías avanzadas. Estimaron que, a fines de 2018, el PIB británico estaba entre un 1,7% y un 2,5% por debajo de lo que habría estado sin el resultado del referéndum. El caso muestra el método en uso para un evento nacional único, y los autores discuten el riesgo de que los países donantes también se hayan visto afectados.

### 8. Extensiones

> **En palabras simples.** Hay variantes del método. El **augmented synthetic control** corrige el resultado cuando el ajuste anterior no es perfecto. Las versiones **bayesianas** usan un modelo de series temporales para predecir la trayectoria sin el evento y dan un rango de incertidumbre. También hay versiones para varias unidades tratadas al mismo tiempo.

- **Augmented Synthetic Control:** corrige el sesgo cuando el ajuste en el pre-period es imperfecto, con un modelo de outcome.
- **Synthetic DiD:** combina pesos de unidad (como el SC) y de tiempo, con un efecto fijo de unidad (como el DiD). Más robusto cuando hay varias unidades tratadas.
- **Generalized SC / matrix completion:** estiman el modelo de factores directamente.
- **Bayesian Structural Time Series (CausalImpact):** modela la serie tratada en función de las series de control y da intervalos de credibilidad. Popular en marketing y producto.
- **Geo experiments:** cuando es posible **elegir** qué regiones tratar, se combina el diseño experimental (sortear o emparejar regiones) con el análisis por synthetic control. Siempre que puedas elegir, sortea.

> **En el mundo real.** **Google** publicó el método **CausalImpact** ([Brodersen et al., 2015](https://doi.org/10.1214/14-AOAS788)) y el paquete abierto del mismo nombre. Usa un modelo bayesiano de series temporales, alimentado por series de control, para estimar lo que habría pasado sin la intervención, por ejemplo el efecto de una campaña publicitaria en un país sobre los clics. Es una de las herramientas más usadas en las empresas para medir efectos sin A/B test.

### 9. Qué método cuándo: resumen de la Fase 6

| Situación | Método | Hipótesis clave (no testeable) |
|---|---|---|
| Controlas la asignación, usuarios independientes | A/B test | SUTVA |
| Controlas la asignación, los usuarios interactúan | Cluster-randomized / switchback | Sin interference entre clusters |
| Tratamiento por grupo/región, con un control comparable y un panel | DiD | Parallel trends |
| Adopción voluntaria, confounders medidos | PSM / IPW / doubly robust | Unconfoundedness |
| Adopción voluntaria, confounder oculto, existe un instrumento | IV / encouragement design | Exclusion restriction |
| Una única unidad tratada, serie larga, varios donors | Synthetic control | El sintético seguiría acompañando |

El orden de preferencia es el de la tabla: cuanto más abajo, más depende la conclusión de hipótesis que los datos no pueden confirmar. Experimento siempre que sea posible.

## Errores comunes

- Mirar el efecto sin verificar el pre-treatment fit.
- Un pre-period corto con muchos donors.
- Incluir donors contaminados por la intervención.
- Elegir el donor pool después de ver el resultado.
- Reportar un efecto sin placebo tests.
- Esperar p < 0,05 con diez donors.
- Usar la métrica en nivel cuando la unidad tratada está fuera de la envolvente de los donors.

## Lecturas y videos (fin de semana)

- Matheus Facure, *Causal Inference for the Brave and True*: Chapters *Synthetic Control* y *Synthetic Difference-in-Differences*.
- Abadie, Diamond & Hainmueller, *Synthetic Control Methods for Comparative Case Studies: Estimating the Effect of California's Tobacco Control Program* (Introduction, Sections 2 y 3).
- Abadie, *Using Synthetic Controls: Feasibility, Data Requirements, and Methodological Aspects* (la guía práctica; léela entera).
- Brodersen et al., *Inferring causal impact using Bayesian structural time-series models* (CausalImpact; abstract e introducción).
- Arkhangelsky et al., *Synthetic Difference-in-Differences* (abstract y figura 1).
- Scott Cunningham, *Causal Inference: The Mixtape*, Chapter *Synthetic Control*.
- Bibliotecas: `pysyncon`, `SyntheticControlMethods`, `causalimpact`, `CausalPy`.

## Preguntas de autoevaluación

1. ¿Por qué los pesos están restringidos a ser no negativos y sumar 1?
2. ¿Qué informa el RMSPE del pre-period?
3. ¿Cómo se obtiene un p-value con una única unidad tratada? ¿Cuál es el menor valor posible con 12 donors?
4. ¿Por qué un país vecino que recibió parte de la campaña no puede ser donor?
5. ¿En qué generaliza el synthetic control al DiD?
6. ¿Por qué los pesos encontrados pueden diferir de los "verdaderos" sin que el resultado esté mal?

## Preguntas del entrevistador

1. Necesitas medir el impacto de un cambio regulatorio o de un lanzamiento aplicado a un único país entero (una sola unidad tratada). ¿Cómo construye el Synthetic Control Method el contrafactual a partir de los donors, cómo evalúas el ajuste con el RMSPE previo a la intervención y cómo calculas la significancia con pruebas placebo?

## Entregable de la semana

Notebook resuelto y un informe corto en `docs/`: gráfico treated × synthetic, pesos, efecto estimado, placebo p-value e hipótesis.

### Checkpoint de la Fase 6

Deberías poder, sin consultar: explicar por qué la randomization identifica la causalidad; decir cuándo usar A/B por cluster, DiD, PSM, IV y synthetic control; nombrar la hipótesis no testeable de cada método; describir cómo el spillover sesga una prueba.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_30_exercicio.es.ipynb) · [`semana_30_exercicio.es.ipynb`](../notebooks/semana_30_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_30_gabarito.es.ipynb) · [`semana_30_gabarito.es.ipynb`](../notebooks/semana_30_gabarito.es.ipynb) |

[← Semana 29](/06-Phase-6-Causal-Inference/docs/Semana-29-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 31 →](/07-Phase-7-Governance-and-Scale/docs/Semana-31-Conceitos.es.md)
