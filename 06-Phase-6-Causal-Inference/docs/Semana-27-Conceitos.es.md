# Semana 27 — A/B Tests, Statistical Power y Spillover en Redes

**Fase 6: Causal Inference y Experimentation** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Dominar el randomized controlled trial (A/B test) como gold standard de la causalidad: hipótesis, sample size, análisis y los errores clásicos. Después, ver ese patrón fallar en productos con interacción entre usuarios (interference / spillover) y corregirlo con cluster randomization.

## Por qué esto importa para un AI Architect

Un modelo con mejores métricas offline solo vale dinero si cambia el comportamiento de los usuarios, y eso se prueba con un experimento. En los productos con network effects (compartir, colaborar, marketplaces), el A/B test ingenuo se equivoca en la medida, y quien firma la arquitectura de experimentación tiene que saber por qué.

## Conceptos

### 1. Potential outcomes y el problema fundamental

> **En palabras simples.** Para saber el efecto de una acción sobre una persona, habría que ver dos mundos: aquel en que recibió la acción y aquel en que no. Solo uno de ellos ocurre. Ese es el **problema fundamental** de la inferencia causal. La salida es comparar grupos: si las personas se reparten por sorteo, los grupos son parecidos en todo, y la diferencia entre ellos puede atribuirse a la acción.

Para cada usuario existen dos resultados potenciales: `Y(1)` con la feature e `Y(0)` sin ella. El efecto causal individual es `Y(1) − Y(0)`. El **fundamental problem of causal inference**: nunca observamos los dos para la misma persona. Lo que falta es el **counterfactual**.

Comparar a quien usa con quien no usa mezcla el efecto con el **selection bias**: `diferencia observada = efecto causal + diferencia previa entre los grupos`.

La **randomization** lo resuelve en promedio: los grupos sorteados son iguales, en expectativa, en todo, observable o no, salvo en el tratamiento. La diferencia de medias estima el **ATE (Average Treatment Effect)**.

> **En el mundo real.** La [prueba de la vacuna Salk](https://pmc.ncbi.nlm.nih.gov/articles/PMC1114166/) contra la poliomielitis, en 1954, es el ejemplo clásico. En la parte aleatorizada del estudio, unos 400 mil niños fueron sorteados entre vacuna y placebo, sin que ellos ni los médicos supieran quién recibió qué. La tasa de polio fue de 28 por 100 mil entre los vacunados y de 71 por 100 mil en el grupo placebo. Como el sorteo igualó los grupos, la diferencia solo podía venir de la vacuna.

### 2. Anatomía de un A/B test

> **En palabras simples.** Un **A/B test** es un experimento con sorteo aplicado a un producto. Los usuarios se dividen al azar en dos grupos: uno ve la versión actual (**control**), el otro ve la versión nueva (**treatment**). Se define de antemano qué métrica se va a comparar y durante cuánto tiempo. Al final, la diferencia en la métrica entre los grupos es la estimación del efecto del cambio.

1. **Hipótesis y primary metric** definidas antes (una sola; ver OEC, Semana 32), más las guardrail metrics.
2. **Randomization unit:** user, session, device, cluster. La **analysis unit** debe ser la misma (o más agregada). Aleatorizar por usuario y analizar por page view viola la independencia y genera intervalos demasiado estrechos.
3. **Sample size**, a partir de: baseline rate, MDE (minimum detectable effect), significance level `α` y power `1 − β`.
4. **Ejecución** por un tiempo fijo, cubriendo al menos un ciclo semanal completo.
5. **Análisis:** estimación del efecto con confidence interval.

Pre-registrar estos ítems (en un documento, antes de encender la prueba) es lo que impide elegir el análisis después de ver los datos.

> **En el mundo real.** En 2016, Netflix contó cómo elige la imagen de portada de cada título ([*The Power of a Picture*](https://about.netflix.com/en/news/the-power-of-a-picture), Nick Nelson). Una investigación de la empresa en 2014 concluyó que la portada era lo que más influía en la decisión de mirar. Ocupaba más del 82% de la atención de quienes navegaban el catálogo, y cada título recibía, en promedio, 1,8 segundos de consideración. Netflix empezó entonces a probar varias imágenes para muchos títulos y a adoptar la que generaba más engagement. Los rostros con emociones complejas les ganaron a las expresiones neutras, y las imágenes de villanos llegaron a superar a todas las otras opciones. La imagen ganadora también cambiaba de país en país. En cambio, las imágenes con más de tres personas perdían bastante, porque un elenco entero resulta confuso en tamaño pequeño. Según la empresa, las mejores portadas aumentaron de forma significativa las horas vistas, pero el texto no dice cuánto.

### 3. Errores, power y sample size

> **En palabras simples.** Una prueba puede equivocarse de dos formas: señalar un efecto que no existe (**false positive**) o dejar pasar un efecto que existe (**false negative**). El **power** es la probabilidad de detectar un efecto real de cierto tamaño. Depende del número de usuarios: los efectos pequeños exigen muestras enormes. Por eso el **sample size** se calcula antes de que empiece la prueba.

| | El efecto no existe (H₀ verdadera) | El efecto existe |
|---|---|---|
| La prueba rechaza H₀ | False positive (Type I, tasa `α`) | Acierto (power `1 − β`) |
| La prueba no rechaza | Acierto | False negative (Type II, tasa `β`) |

Es la confusion matrix de la Semana 1 aplicada a las decisiones.

Para dos proporciones:

`n por grupo ≈ (z_{1−α/2} + z_{1−β})² · [p₁(1−p₁) + p₂(1−p₂)] / (p₂ − p₁)²`

El `n` crece con el **inverso del cuadrado** del efecto: detectar un efecto dos veces más chico exige cuatro veces más muestra. Con un baseline del 5%, detectar +10% relativo pide unos 31 mil usuarios por grupo; +2% relativo, 750 mil.

Una prueba **underpowered** que "no dio significativa" no prueba que la feature no funcione. Y, cuando una prueba underpowered da significativa, el efecto estimado tiende a estar inflado (winner's curse).

> **En el mundo real.** El paper [*A/B Testing Intuition Busters*](https://doi.org/10.1145/3534678.3539160) (Kohavi, Deng y Vermeer, 2022) analiza ejemplos publicados de pruebas con muestras demasiado pequeñas. En uno de ellos, el power estimado era de apenas el 3%. En esa situación, un resultado estadísticamente significativo casi con seguridad exagera el efecto real, y hasta puede tener el signo invertido: es la llamada maldición del ganador. Una prueba sin power no es solo inconclusa: engaña.

### 4. Interpretar el resultado

> **En palabras simples.** El resultado de una prueba es una estimación con margen de error, no una certeza. El **confidence interval** muestra el rango de efectos compatibles con los datos. Si el rango incluye el cero, no se puede afirmar que hubo efecto. Y un resultado demasiado bueno para ser cierto suele ser un error de medición: hay que investigarlo antes de festejarlo.

- **p-value:** la probabilidad de observar una diferencia tan grande como la observada **si no hubiera efecto**. No es la probabilidad de que la hipótesis sea verdadera.
- **Confidence interval:** el rango de efectos compatibles con los datos. Repórtalo siempre: "+0,5 pp, IC 95% [+0,1; +0,9]" dice mucho más que "p = 0,02".
- **Statistical vs. practical significance:** con una muestra enorme, un efecto irrelevante es significativo. Compara el intervalo con el MDE de negocio.

> **En el mundo real.** En **Microsoft**, según los [datos publicados por Kohavi y colegas](https://ai.stanford.edu/~ronnyk/ExPThinkWeek2009Public.pdf), solo alrededor de un tercio de las ideas probadas mejora la métrica que pretendía mejorar; un tercio no tiene efecto detectable y un tercio empeora. En productos ya muy optimizados, como Bing, la tasa de éxito es todavía menor. Sin experimento, la empresa habría lanzado las tres categorías con la misma confianza.

### 5. Trampas clásicas

> **En palabras simples.** Hay errores clásicos que invalidan una prueba. El **peeking** es mirar el resultado todos los días y detenerse apenas parezca bueno: eso multiplica los falsos positivos. El **sample ratio mismatch** es que los grupos no tengan el tamaño esperado, señal de un defecto en el sorteo o en la recolección. Otros son cambiar la métrica después de ver los datos y cerrar la prueba antes de completar una semana.

- **Peeking:** mirar el p-value todos los días y detenerse en el primer "significativo". Con 20 miradas, el false positive rate pasa del 5% a más del 25% (el notebook lo simula). Soluciones: duración fija, o **sequential testing** (group sequential, mSPRT / always-valid p-values), que ajusta los límites para permitir el monitoreo continuo.
- **SRM (Sample Ratio Mismatch):** el sorteo era 50/50 y llegaron 50.000 vs. 48.700 usuarios. Una prueba chi-square lo detecta. El SRM indica un bug en la asignación, en el logging o en filtros posteriores a la aleatorización; el resultado de la prueba **no es confiable**, en ninguna dirección.
- **Multiple comparisons:** veinte métricas (o veinte segmentos) al 5% dan, en promedio, un "significativo" por azar. Correcciones: Bonferroni (conservadora), Benjamini–Hochberg (controla el false discovery rate).
- **Novelty y primacy effects:** la ganancia de los primeros días desaparece, o el efecto tarda en aparecer.
- **Simpson's paradox:** el efecto agregado tiene el signo opuesto al de cada segmento cuando la composición de los grupos difiere.
- **Twyman's law:** todo resultado que parece interesante o sorprendente probablemente está mal. Verifícalo antes de festejar.

Los **A/A tests** (dos grupos con la misma experiencia) validan la plataforma: el p-value debe distribuirse uniformemente y el false positive rate debe quedar en `α`.

> **En el mundo real.** Un estudio de Microsoft ([Fabijan et al., KDD 2019](https://doi.org/10.1145/3292500.3330722)) verificó que alrededor del **6%** de los experimentos de la empresa presentaban sample ratio mismatch, y que, en esos casos, las conclusiones con frecuencia eran erróneas, a veces con el signo invertido. Las causas iban desde filtros de bots aplicados de forma desigual hasta fallas en el registro de eventos. Las grandes plataformas de experimentación pasaron a chequearlo automáticamente antes de mostrar cualquier resultado.

### 6. Variance reduction

> **En palabras simples.** Parte de la variación de una métrica no tiene relación con el experimento: hay usuarios que siempre compran mucho y otros que casi nunca compran. La **variance reduction** usa el comportamiento de cada usuario **antes** de la prueba para descontar esa diferencia predecible. Con menos ruido, el mismo efecto se detecta con menos usuarios o en menos tiempo.

**CUPED** usa la métrica del propio usuario en el período anterior a la prueba como covariable para eliminar varianza. Reduce el sample size necesario entre un 30 y un 50% en las métricas con fuerte correlación temporal, sin introducir sesgo. Es estándar en las plataformas maduras.

> **En el mundo real.** La técnica **CUPED** la publicaron investigadores de Microsoft ([Deng, Xu, Kohavi y Walker, 2013](https://doi.org/10.1145/2433396.2433413)). Aplicada a métricas de Bing, redujo la varianza en alrededor del **50%**, lo que equivale a obtener el mismo poder estadístico con la mitad de los usuarios o en la mitad del tiempo. Se convirtió en una función estándar de las plataformas de experimentación de empresas como Netflix, Airbnb y Booking.

### 7. SUTVA e interference

> **En palabras simples.** Un A/B test supone que lo que le pasa a un usuario no afecta a los demás (**SUTVA**). En muchos productos eso es falso: en un marketplace, si el grupo de prueba compra más, queda menos stock para el grupo de control; en una red social, la novedad se propaga entre amigos. Esa **interference** contamina la comparación y suele exagerar el efecto.

El análisis estándar asume **SUTVA** (Stable Unit Treatment Value Assumption): el resultado de un usuario no depende del tratamiento de los demás. En los productos sociales eso es falso: el usuario tratado crea un álbum con la IA e invita a un usuario del control, cuya experiencia cambia. Eso es **interference** o **spillover**, y **contamina el control**.

Consecuencia típica: el control mejora "de rebote", la diferencia entre grupos se achica y la prueba **subestima** el efecto de lanzar para todos. En los marketplaces el signo puede ser el opuesto: tratamiento y control compiten por el mismo stock (conductores, anuncios), y la prueba **sobreestima**.

Hay dos efectos distintos: el **direct effect** (tener la feature) y el **total effect** de lanzar para todos (directo + spillover). El A/B por usuario estima algo cercano al primero; la decisión de lanzamiento necesita el segundo.

> **En el mundo real.** Blake y Coey, de **eBay**, describieron el problema en [*Why Marketplace Experimentation Is Harder than It Seems*](https://doi.org/10.1145/2600057.2602837) (2014). En una prueba que afectaba las pujas en subastas, los compradores de los dos grupos se disputaban los mismos artículos: cuando los del grupo de prueba pujaban más alto, ganaban subastas que los del control habrían ganado. La comparación simple entre los grupos sobreestimaba de forma sustancial el efecto real.

### 8. Cluster-randomized trials

> **En palabras simples.** Cuando los usuarios se influyen entre sí, la solución es sortear **grupos** en lugar de individuos: ciudades, tiendas, cursos, comunidades. Todos los de un grupo reciben el mismo tratamiento, y la interferencia queda contenida dentro de él. El costo es estadístico: lo que cuenta son los grupos, no las personas, y hacen falta muchos grupos para tener precisión.

Se sortean grupos enteros (familias, equipos, ciudades, comunidades del grafo social): todos los miembros de un cluster reciben el mismo tratamiento. La interference queda contenida dentro de los clusters.

El precio:

- La unidad de análisis pasa a ser el **cluster**. Los usuarios del mismo cluster están correlacionados; tratarlos como independientes produce intervalos demasiado estrechos. Usa **cluster-robust standard errors** o analiza las medias por cluster.
- **Design effect:** `DEFF = 1 + (m − 1) · ICC`, donde `m` es el tamaño medio del cluster e `ICC` la intraclass correlation. El **effective sample size** es `N / DEFF`. Con `m = 5` e `ICC = 0,2`, `DEFF = 1,8`: casi la mitad de la muestra se "pierde".
- Menos unidades independientes, y por lo tanto menos power. Es el tradeoff entre **bias** (individual) y **variance** (cluster).

Variantes:

- **Graph cluster randomization:** particionar el grafo social en comunidades y sortear comunidades.
- **Switchback experiments:** alternar tratamiento y control en el tiempo para una región entera (marketplaces, logística, pricing).
- **Geo experiments:** sortear ciudades o regiones.
- **Ego-cluster / exposure-based designs:** medir el efecto en función de la fracción de vecinos tratados.

> **En el mundo real.** **Google** publicó la metodología de sus **geo experiments** ([Vaver y Koehler, 2011](https://research.google/pubs/measuring-ad-effectiveness-using-geo-experiments/)) para medir el efecto real de la publicidad: regiones geográficas enteras se sortean para tener los anuncios encendidos o apagados, y se comparan las ventas. Sortear usuarios no funcionaría, porque la misma persona ve anuncios en varios dispositivos y compra en la tienda física. Es el diseño estándar para medir el marketing.

### 9. Experimentación en productos de IA

> **En palabras simples.** Probar productos de IA trae dificultades adicionales. Las respuestas varían en cada ejecución, lo que aumenta el ruido. La calidad es difícil de resumir en un número. Los efectos pueden tardar: la novedad encanta al principio, o el usuario tarda en confiar. Y el costo y la latencia cambian junto con la calidad, de modo que se observan varias métricas al mismo tiempo.

Particularidades: la unidad suele ser el usuario (no la solicitud), porque la experiencia con un asistente es acumulativa; las respuestas no deterministas aumentan la varianza; las métricas de calidad (satisfacción, resolución) son lentas y ruidosas, lo que empuja a usar proxies (Semana 32); y el costo y la latencia entran como guardrail metrics.

> **En el mundo real.** Un experimento controlado sobre **GitHub Copilot** ([Peng et al., 2023](https://arxiv.org/abs/2302.06590)) reclutó a 95 desarrolladores y sorteó a la mitad para usar el asistente en la tarea de implementar un servidor HTTP en JavaScript. El grupo con Copilot terminó la tarea un **55,8%** más rápido. Es uno de los pocos resultados causales, y no solo anécdotas, sobre el efecto de los asistentes de código, y también un recordatorio de sus límites: una sola tarea, de corta duración.

## Errores comunes

- Detener la prueba cuando "dio significativa".
- Ignorar un SRM porque el resultado gustó.
- Aleatorizar por sesión en un producto con estado por usuario.
- Analizar por evento cuando la aleatorización fue por usuario.
- Buscar el segmento en el que "funcionó" después de la prueba.
- Concluir "no funciona" a partir de una prueba underpowered.
- Usar un A/B por usuario en un producto con interacción social y reportar el resultado como el efecto del lanzamiento.

## Lecturas y videos (fin de semana)

- Kohavi, Tang & Xu, *Trustworthy Online Controlled Experiments*: Chapters 1 a 3, *Sample Ratio Mismatch*, *Variance Estimation and Improved Sensitivity* y *Leakage and Interference between Variants*.
- Matheus Facure, *Causal Inference for the Brave and True*: Chapters 1 (*Introduction to Causality*), 2 (*Randomised Experiments*) y 3 (*Stats Review*).
- Evan Miller, *How Not To Run an A/B Test*.
- Deng et al., *Improving the Sensitivity of Online Controlled Experiments by Utilizing Pre-Experiment Data* (CUPED; abstract y sección 3).
- Blogs de ingeniería: LinkedIn, *Detecting Network Effects: Randomizing Over Randomized Experiments*; Lyft, *Experimentation in a Ridesharing Marketplace*; DoorDash, *Switchback Tests*.
- Ugander et al., *Graph Cluster Randomization: Network Exposure to Multiple Universes* (abstract).

## Preguntas de autoevaluación

1. ¿Por qué la randomization elimina confounders que ni siquiera conoces?
2. ¿Qué pasa con el false positive rate cuando se espía la prueba todos los días?
3. En un producto con compartir, ¿el A/B por usuario sobreestima o subestima el efecto del lanzamiento total? ¿Y en un marketplace con stock limitado?
4. Con clusters de 5 personas e ICC de 0,2, ¿cuál es el design effect?
5. ¿Qué es el SRM y por qué invalida la prueba aun cuando el resultado es positivo?
6. ¿Qué significa un p-value de 0,03, y qué no significa?

## Preguntas del entrevistador

1. Corriste una prueba A/B aleatorizada por usuario en un marketplace y la nueva feature mostró +6% de conversión, pero en el lanzamiento global al 100% la ganancia cayó a +1%. ¿Cómo explicas ese fenómeno (spillover / canibalización), cómo chequeas el Sample Ratio Mismatch (SRM) y cuándo pasas a cluster randomization?

## Entregable de la semana

Notebook resuelto y una nota en `docs/`: para un producto con interacción social que conozcas, cuál sería la randomization unit correcta y por qué.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_27_exercicio.es.ipynb) · [`semana_27_exercicio.es.ipynb`](../notebooks/semana_27_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/06-Phase-6-Causal-Inference/notebooks/semana_27_gabarito.es.ipynb) · [`semana_27_gabarito.es.ipynb`](../notebooks/semana_27_gabarito.es.ipynb) |

[← Semana 26](/05-Phase-5-MLOps-and-Agents/docs/Semana-26-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 28 →](/06-Phase-6-Causal-Inference/docs/Semana-28-Conceitos.es.md)
