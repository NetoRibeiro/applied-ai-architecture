# Semana 28 — Difference-in-Differences (DiD)

**Fase 6: Causal Inference y Experimentation** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Estimar el efecto de una intervención cuando no hay sorteo, usando Difference-in-Differences (DiD, o diferencias en diferencias): comparar el cambio en el grupo tratado con el cambio en el grupo de control. Aplicarás el método, pondrás a prueba su hipótesis central (parallel trends) y verás qué le hace el spillover a la estimación.

## Por qué esto importa para un AI Architect

Muchos lanzamientos de IA no pueden probarse con A/B: la feature entra por región, por cliente o para todos a la vez. El DiD es el método quasi-experimental más usado en esos casos y el primero que va a pedir un directorio para "probar el impacto". Saber cuándo vale, y cuándo no, evita atribuirle a la IA lo que fue estacionalidad.

## Conceptos

### 1. La idea

> **En palabras simples.** Cuando no es posible sortear, se pueden comparar cambios. **Difference-in-Differences** observa dos grupos antes y después de un evento que afectó solo a uno de ellos. Se calcula cuánto cambió cada grupo y se resta un cambio del otro. Lo que queda es el efecto del evento, ya descontado lo que habría pasado de todos modos.

Dos grupos (treated y control), dos períodos (pre y post). El grupo de control aporta el **counterfactual de la tendencia**: lo que le habría pasado al tratado sin la intervención.

| | Pre | Post | Diferencia |
|---|---|---|---|
| Treated (São Paulo, SP) | `Ȳ_T,pre` | `Ȳ_T,post` | `Δ_T` |
| Control (Río de Janeiro, RJ) | `Ȳ_C,pre` | `Ȳ_C,post` | `Δ_C` |

`DiD = Δ_T − Δ_C`

La primera diferencia (en el tiempo) elimina todo lo que es fijo en cada grupo: SP siempre vende más que RJ. La segunda (entre grupos) elimina lo que cambió igual para todos: estacionalidad, inflación, una campaña nacional.

Por qué fallan las comparaciones ingenuas:

- **Before/after en SP:** le atribuye a la intervención toda la tendencia y la estacionalidad.
- **SP vs. RJ en el post:** le atribuye a la intervención la diferencia de nivel que ya existía.

El DiD estima el **ATT** (Average Treatment effect on the Treated): el efecto en SP, no el que tendría en otras ciudades.

> **En el mundo real.** En abril de 1992, Nueva Jersey subió el salario mínimo de 4,25 a 5,05 dólares; la vecina Pensilvania, no. [Card y Krueger (1994)](https://www.nber.org/papers/w4509) entrevistaron a 410 restaurantes de comida rápida a ambos lados de la frontera, antes y después. La teoría preveía una caída del empleo en Nueva Jersey; la comparación de los cambios no la encontró. El estudio cambió el debate económico y contribuyó al Nobel de David Card, en 2021.

### 2. La hipótesis: parallel trends

> **En palabras simples.** El método depende de una hipótesis: sin el evento, los dos grupos habrían seguido trayectorias paralelas (**parallel trends**). No hace falta que estuvieran en el mismo nivel, solo que evolucionaran de la misma manera. Esto no puede probarse, pero puede examinarse: si, en los períodos anteriores al evento, las dos curvas ya iban juntas, la hipótesis gana credibilidad.

Sin la intervención, el tratado y el control habrían evolucionado en paralelo. Los **niveles** pueden ser distintos; las **tendencias**, no. Es una hipótesis sobre el counterfactual y, por lo tanto, no puede probarse. Puede **volverse plausible**:

- **Gráfico de las series en el pre-period:** ¿van juntas? Es el primer diagnóstico y el más importante.
- **Placebo test (en el tiempo):** usando solo el pre-period, finge que la intervención ocurrió antes. El "efecto" estimado debe ser cero.
- **Placebo outcome:** aplica el DiD a una métrica que la intervención no podría afectar.
- **Event study:** estima un efecto para cada período relativo a la intervención. Los coeficientes de los **leads** (antes) deben quedar alrededor de cero; los de los **lags** (después) muestran la dinámica del efecto.

Advertencia importante: que las tendencias hayan sido paralelas en el pasado no garantiza que seguirían siéndolo. Y un pre-trend test "no significativo" puede ser solo falta de power. La hipótesis también depende de la escala: paralelas en nivel no son paralelas en log.

> **En el mundo real.** Los estudios sobre la expansión de Medicaid en EE. UU. en 2014, adoptada por algunos estados y rechazada por otros, muestran la práctica actual. [Miller, Johnson y Wherry (2021)](https://doi.org/10.1093/qje/qjab004), al estimar el efecto sobre la mortalidad de los adultos de bajos ingresos, presentan un gráfico con los coeficientes de cada año: en los años anteriores a la expansión, la diferencia entre los grupos de estados queda cerca de cero; después, la mortalidad cae en los estados que expandieron.

### 3. El DiD como regresión

> **En palabras simples.** El DiD puede calcularse con una regresión. Se incluyen tres términos: pertenecer al grupo tratado, estar en el período posterior y la combinación de los dos. El coeficiente de la combinación es el efecto. La ventaja de la regresión es que permite agregar otros factores, manejar muchos grupos y períodos y obtener el margen de error directamente.

`Y = β₀ + β₁·treated + β₂·post + β₃·(treated × post) + ε`

- `β₀`: nivel del control en el pre.
- `β₁`: diferencia de nivel entre los grupos.
- `β₂`: cambio común en el tiempo.
- `β₃`: la estimación DiD.

En `statsmodels`: `smf.ols("y ~ treated * post", df)`.

Con varios grupos y períodos se usa **Two-Way Fixed Effects (TWFE)**: `Y_it = α_i + λ_t + β·D_it + ε_it`, con un efecto fijo por unidad (`α_i`, absorbe todo lo que es constante en la unidad) y uno por período (`λ_t`, absorbe los shocks comunes).

> **En el mundo real.** El estudio de [Autor (2003)](https://doi.org/10.1086/344122) sobre el crecimiento del trabajo temporal en EE. UU. es la referencia de cómo presentarlo. Para medir el efecto de decisiones judiciales estatales que dificultaron los despidos, incluyó en la regresión términos para los años anteriores y posteriores a cada decisión. El gráfico resultante, con efecto nulo antes y creciente después, se volvió el modelo del **event study** que hoy se usa en prácticamente todo trabajo con DiD.

### 4. Standard errors

> **En palabras simples.** El margen de error de un DiD es fácil de subestimar. Las observaciones del mismo grupo a lo largo del tiempo se parecen mucho entre sí, y tratarlas como independientes hace que el resultado parezca más preciso de lo que es. La corrección es calcular los **standard errors** agrupados por unidad (**clustered**), por ejemplo por estado o por tienda.

Las observaciones de la misma unidad a lo largo del tiempo están correlacionadas (**serial correlation**). El OLS común trata cada fila como independiente y produce errores estándar demasiado pequeños: el resultado clásico es que un DiD con errores ingenuos "encuentra" efectos en placebos con una frecuencia muy por encima del 5%.

Usa **cluster-robust standard errors** agrupados en la unidad en la que varía el tratamiento (la tienda, la ciudad). Con pocos clusters tratados (una o dos ciudades), incluso eso es frágil: la inferencia por placebo/permutación y el synthetic control (Semana 30) son más honestos.

> **En el mundo real.** El paper [*How Much Should We Trust Differences-in-Differences Estimates?*](https://doi.org/10.1162/003355304772839588) (Bertrand, Duflo y Mullainathan, 2004) hizo una prueba simple: les asignó leyes ficticias, sorteadas, a estados estadounidenses y estimó su efecto sobre los salarios reales. Con los errores estándar habituales, las leyes inexistentes aparecían como significativas hasta en el **45%** de los casos, cuando lo esperado era el 5%. Desde entonces, agrupar los errores por unidad es obligatorio.

### 5. Amenazas a la identificación

> **En palabras simples.** El DiD falla cuando algo además del evento afecta a los grupos de forma distinta. Ejemplos: otro acontecimiento en la misma época; el grupo tratado se eligió justamente por estar en un momento atípico; las personas cambiaron de grupo por causa del evento; o se anticiparon al evento y cambiaron su comportamiento antes. Cada amenaza debe discutirse abiertamente.

| Amenaza | Ejemplo | Efecto |
|---|---|---|
| Non-parallel trends | SP ya crecía más rápido | Sesgo de signo impredecible |
| Concurrent shock | Un competidor cierra en SP la misma semana | Le atribuye al tratamiento lo que es del shock |
| Anticipation | Los usuarios cambian su comportamiento antes del lanzamiento | Contamina el pre-period |
| **Spillover** | La campaña de la IA en SP se viraliza y atrae compradores de RJ | El control también queda tratado: **subestima** |
| Composition change | Entran al grupo tratado usuarios nuevos y distintos | Mezcla el efecto con la selección |
| Ashenfelter's dip | La unidad se eligió para el tratamiento **porque** iba mal | La regression to the mean se convierte en "efecto" |

La última es común en las empresas: los pilotos se lanzan en la tienda o el equipo con peor desempeño, que mejoraría de todos modos.

> **En el mundo real.** [Ashenfelter (1978)](https://doi.org/10.2307/1924332), al evaluar programas de capacitación laboral, notó que los ingresos de los participantes **caían** poco antes de entrar al programa: las personas se inscribían después de perder el empleo. Como los ingresos tenderían a recuperarse de cualquier modo, comparar el antes y el después exageraba el efecto de la capacitación. El fenómeno se conoció como **Ashenfelter's dip** y es el ejemplo estándar de selección por un momento atípico.

### 6. Cómo manejar el spillover

> **En palabras simples.** El **spillover** es que el tratamiento se filtre al grupo de control. Si una promoción en una ciudad atrae clientes de la ciudad vecina, la vecina deja de ser una buena comparación: también quedó afectada. Las salidas son elegir controles más lejanos, excluir una zona de transición o medir la filtración como parte del resultado.

- Elegir un control **lejano** de la fuente de contaminación (otra región sin contacto con la campaña).
- Usar un tercer grupo: comparar el control contaminado con un control limpio **mide el spillover** (el notebook lo hace con RJ vs. BH).
- Excluir la zona de frontera (donut design).
- Reportar la estimación con el control contaminado como **lower bound** del efecto.

Cuando el spillover es positivo (el control se beneficia), el impacto total en el negocio es **mayor** que el DiD: el efecto directo más la ganancia indirecta en el control. Vale la pena reportar los dos.

> **En el mundo real.** En el estudio *Worms* ([Miguel y Kremer, 2004](https://doi.org/10.1111/j.1468-0262.2004.00481.x)), escuelas de Kenia recibieron tratamiento contra los parásitos intestinales en fases sorteadas. Los autores mostraron que el tratamiento reducía la transmisión también para los niños no tratados de la misma escuela y de escuelas cercanas. Los estudios anteriores, que sorteaban niños dentro de la misma escuela, habían subestimado el beneficio, justamente porque el grupo de control también mejoraba.

### 7. Staggered adoption

> **En palabras simples.** Muchas veces el tratamiento no llega a todos al mismo tiempo: una funcionalidad se libera por regiones, una ley la adoptan los estados en años distintos (**staggered adoption**). La regresión tradicional, en esos casos, termina usando unidades ya tratadas como control de las tratadas después, y el resultado puede salir distorsionado. Los métodos recientes hacen solo las comparaciones válidas.

Cuando las unidades adoptan el tratamiento en fechas distintas y el efecto varía en el tiempo o entre unidades, el TWFE tradicional usa unidades **ya tratadas** como control de unidades tratadas después ("forbidden comparisons") y puede dar pesos negativos e incluso el signo invertido (la descomposición de Goodman-Bacon lo muestra).

Los estimadores modernos tratan el caso: **Callaway & Sant'Anna**, **Sun & Abraham**, **de Chaisemartin & D'Haultfœuille**, **Borusyak et al.** La idea común es comparar cada cohorte de adopción solo con unidades todavía no tratadas (o nunca tratadas). Ten presente que el problema existe antes de aplicar la receta simple a un rollout gradual.

> **En el mundo real.** [Goodman-Bacon (2021)](https://doi.org/10.1016/j.jeconom.2021.03.014) demostró que la estimación tradicional es un promedio ponderado de todas las comparaciones posibles entre grupos, incluidas las problemáticas, y lo ilustró con las leyes de divorcio unilateral adoptadas por los estados estadounidenses en años distintos. El mismo año, [Callaway y Sant'Anna](https://doi.org/10.1016/j.jeconom.2020.12.001) publicaron un estimador que usa solo controles todavía no tratados. Los dos papers cambiaron la práctica del área y tienen implementaciones abiertas en R y Python.

### 8. Extensiones

> **En palabras simples.** El DiD tiene extensiones. La **triple difference** agrega una tercera comparación, con un subgrupo que no debería verse afectado, para descontar los shocks que golpearon al grupo tratado por otras razones. El **synthetic DiD** combina el método con la construcción de un grupo de comparación ponderado. El **event study** muestra el efecto período a período.

- **Triple differences (DDD):** agrega una tercera dimensión (p. ej.: una categoría de producto no afectada) para eliminar los shocks específicos del grupo tratado.
- **DiD con covariables** y **doubly robust DiD:** vuelven las parallel trends condicionales a características observadas.
- **Synthetic DiD:** combina el DiD con los pesos del synthetic control.

> **En el mundo real.** La triple difference la popularizó [Gruber (1994)](https://www.jstor.org/stable/2118071), al estudiar leyes estatales estadounidenses que obligaron a los seguros de salud a cubrir los gastos de maternidad. Comparó estados con y sin la ley, antes y después, y además a las mujeres casadas en edad fértil con trabajadores no afectados por la ley. La tercera comparación mostró que el costo del beneficio se trasladó a los salarios del grupo beneficiado.

### 9. Cómo comunicar

> **En palabras simples.** Un resultado de DiD convence cuando se presenta con transparencia: el gráfico de las dos trayectorias, la hipótesis dicha en palabras simples, la evidencia de que las tendencias eran paralelas, el efecto con su margen de error y las pruebas de robustez. Quien lee debe poder ver el resultado en el gráfico antes de ver la tabla.

Un resultado de DiD para el directorio debe contener: la estimación con intervalo; el gráfico de las series; el resultado del placebo; la hipótesis de parallel trends dicha con todas las letras; y las amenazas consideradas. "La feature generó +8, IC [7,6; 8,3], suponiendo que SP habría seguido la tendencia de BH" es una frase honesta. "La feature generó +8" no lo es.

> **En el mundo real.** Cuando la Academia Sueca [le explicó al público](https://www.nobelprize.org/prizes/economic-sciences/2021/popular-information/) el Nobel de Economía de 2021, usó el estudio del salario mínimo de Card y Krueger con un único gráfico: dos líneas, Nueva Jersey y Pensilvania, antes y después del aumento. El material muestra que un resultado causal sólido puede comunicarse a quien no es especialista con una figura y una frase sobre lo que habría pasado sin el cambio.

## Errores comunes

- Before/after sin grupo de control.
- No mirar el gráfico del pre-period.
- Errores estándar sin cluster.
- Elegir el grupo de control después de ver cuál da el mejor resultado.
- Usar como control una unidad expuesta al tratamiento.
- Aplicar un TWFE simple a una adopción escalonada con efectos heterogéneos.
- Ignorar que la unidad tratada se eligió por su mal desempeño.

## Lecturas y videos (fin de semana)

- Matheus Facure, *Causal Inference for the Brave and True*: Chapters *Difference-in-Differences*, *Panel Data and Fixed Effects* y *The Difference-in-Differences Saga* (staggered adoption).
- Scott Cunningham, *Causal Inference: The Mixtape*, Chapter *Difference-in-Differences* (disponible online).
- Card & Krueger (1994), *Minimum Wages and Employment*: lee un resumen; es el ejemplo canónico.
- Bertrand, Duflo & Mullainathan, *How Much Should We Trust Differences-in-Differences Estimates?* (abstract e introducción), sobre la serial correlation.
- Goodman-Bacon, *Difference-in-Differences with Variation in Treatment Timing* (abstract y figuras).
- Roth et al., *What's Trending in Difference-in-Differences? A Synthesis of the Recent Econometrics Literature* (una guía de la literatura reciente).

## Preguntas de autoevaluación

1. ¿Qué elimina cada una de las dos diferencias?
2. ¿Las parallel trends exigen que los grupos tengan el mismo nivel? Explica.
3. ¿Cómo aumenta un placebo test la confianza en la estimación? ¿Qué no garantiza?
4. ¿El spillover hacia el grupo de control sobreestima o subestima el efecto? ¿Por qué?
5. ¿Por qué los errores estándar tienen que ser clustered?
6. ¿Cuál es el problema del TWFE en la staggered adoption?

## Preguntas del entrevistador

1. La empresa lanzó una funcionalidad de IA en solo tres estados sin un sorteo previo, y un colega compara el antes y el después solo en esos estados para declarar el éxito. ¿Cómo usas Difference-in-Differences para corregir las tendencias temporales, cómo pruebas las parallel trends y cómo evitas el sesgo en la adopción escalonada (staggered adoption)?

## Entregable de la semana

Notebook resuelto y un párrafo en `docs/`, escrito para un director: cuál fue el efecto del lanzamiento, con qué margen, y qué hipótesis sostienen el número.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_28_exercicio.es.ipynb) · [`semana_28_exercicio.es.ipynb`](../notebooks/semana_28_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_28_gabarito.es.ipynb) · [`semana_28_gabarito.es.ipynb`](../notebooks/semana_28_gabarito.es.ipynb) |

[← Semana 27](/06-Phase-6-Causal-Inference/docs/Semana-27-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 29 →](/06-Phase-6-Causal-Inference/docs/Semana-29-Conceitos.es.md)
