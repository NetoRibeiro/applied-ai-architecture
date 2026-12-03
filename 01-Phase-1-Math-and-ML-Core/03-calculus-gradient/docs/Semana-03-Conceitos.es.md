# Semana 3 — El Motor del Aprendizaje: Calculus y Gradient Descent

**Fase 1: Math Foundations y ML Core** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender la derivative como instrucción de ajuste, el gradient descent como algoritmo de aprendizaje y la chain rule como el mecanismo que hace posible el backpropagation. Al final habrás entrenado un modelo calculando cada gradient a mano y sabrás diagnosticar una loss curve.

## Por qué esto importa para un AI Architect

Fine-tuning es gradient descent. Cuando un entrenamiento de LoRA diverge, se estanca u "olvida" lo que sabía, el diagnóstico está en cuatro cosas que vas a manipular esta semana: la loss function, el gradient, la learning rate y el batch size. Los mismos nombres aparecen como hiperparámetros en cualquier `TrainingArguments` de Hugging Face.

## Conceptos

### 1. Loss function

> **En palabras simples.** La **loss function** es la nota del modelo, pero al revés: cuanto más alta, peor. Resume en un único número cuán lejos están las predicciones de las respuestas correctas. Entrenar un modelo es, literalmente, buscar los ajustes internos que dejan ese número lo más bajo posible. El **Mean Squared Error** eleva cada error al cuadrado antes de promediar, lo que hace que los errores grandes pesen mucho más que los pequeños.

Un número que mide cuán equivocado está el modelo; entrenar es minimizarlo. Para regresión, el **Mean Squared Error (MSE)**:

`L(w, b) = (1/N) Σ (ŷᵢ − yᵢ)²`, con `ŷᵢ = w·xᵢ + b`

Para clasificación, y para los language models, se usa **cross-entropy** (Semana 5). La loss tiene que ser diferenciable respecto de los parámetros; por eso no se entrena directamente con accuracy, que es una función escalonada.

> **En el mundo real.** El [**Netflix Prize**](https://en.wikipedia.org/wiki/Netflix_Prize) definió todo el problema con una loss: el **RMSE** (la raíz del MSE) entre las notas previstas y las notas reales de los usuarios, en una escala de 1 a 5 estrellas. El sistema de la propia Netflix, Cinematch, tenía un RMSE de alrededor de 0,95. El premio de US$ 1 millón iría a quien redujera ese número un 10%, y se pagó en 2009 al equipo BellKor's Pragmatic Chaos, después de casi tres años de competencia. Miles de equipos optimizaron el mismo número.

### 2. Derivative y gradient

> **En palabras simples.** La **derivative** responde a una pregunta de sensibilidad: "si giro esta perilla un poquito, ¿el error sube o baja, y cuánto?". Un modelo tiene muchas perillas (los **parámetros**). El **gradient** es la lista con la respuesta para todas las perillas a la vez: una flecha que apunta en la dirección en que el error más crece. Para mejorar el modelo, se camina en el sentido contrario a la flecha.

`dL/dw` responde: "si aumento `w` un poquito, ¿cuánto cambia `L`?". Un signo positivo significa que aumentar `w` empeora la loss; por lo tanto, debemos disminuir `w`.

El **gradient** `∇L` es el vector con las partial derivatives respecto de todos los parámetros. Apunta en la dirección en que la loss **crece** más rápido; caminamos en el sentido opuesto.

Derivando el MSE lineal con la chain rule (el `2` viene de la potencia, el `xᵢ` viene de `∂ŷ/∂w`):

- `∂L/∂w = (2/N) Σ (ŷᵢ − yᵢ) · xᵢ`
- `∂L/∂b = (2/N) Σ (ŷᵢ − yᵢ)`

Lectura intuitiva: el gradiente respecto de `w` es el error medio ponderado por la entrada. Los ejemplos con `x` grande y error grande empujan `w` con más fuerza.

> **En el mundo real.** **AlexNet** ([Krizhevsky, Sutskever y Hinton, 2012](https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html)), la red que inició la era actual del Deep Learning al ganar la competencia ImageNet, tiene unos **60 millones de parámetros**. En cada paso del entrenamiento se calcula el gradient: 60 millones de números, uno por parámetro, que dicen hacia qué lado ajustarlo. Hacerlo millones de veces, sobre 1,2 millones de imágenes, solo se volvió viable con GPUs; fue esa combinación la que bajó el error de la competencia de cerca del 26% a cerca del 15% en un año.

### 3. Gradient descent

> **En palabras simples.** **Gradient descent** es bajar una montaña con niebla: no ves el valle, pero sientes la pendiente bajo los pies y das un paso cuesta abajo, una y otra vez. La **learning rate** es el tamaño del paso. Pasos minúsculos llegan al valle, pero tardan una eternidad; pasos enormes te hacen saltar por encima del valle y subir por el otro lado, cada vez más lejos. Es el ajuste más importante de cualquier entrenamiento.

`θ ← θ − η · ∇L(θ)`

`η` (eta) es la **learning rate (LR)**, el hiperparámetro más importante de cualquier entrenamiento.

| LR | Efecto en la loss curve |
|---|---|
| Muy pequeña | Baja, pero demasiado despacio; parece estancada |
| Adecuada | Bajada suave y rápida |
| Grande | Oscila alrededor del mínimo |
| Muy grande | Diverge: la loss crece hasta `inf` o `nan` |

Para una loss cuadrática existe un límite exacto: el entrenamiento solo converge si `η < 2 / λ_max`, donde `λ_max` es la mayor curvatura de la loss surface. En el notebook, con `x` entre −3 y 3, ese límite queda alrededor de 0,33: por eso `lr=0.3` oscila y `lr=0.36` diverge.

**Órdenes de magnitud para recordar:** entrenamiento desde cero con Adam, `1e-3` (0,001); full fine-tuning de un Transformer, `1e-5` (0,00001) a `5e-5` (0,00005); LoRA, `1e-4` (0,0001) a `3e-4` (0,0003).

> **En el mundo real.** En el entrenamiento de **ResNet** en ImageNet ([He et al., 2015](https://arxiv.org/abs/1512.03385)), la receta publicada fue: learning rate inicial de 0,1, **dividida por 10 cada vez que el error de validación dejaba de bajar**. En el gráfico de entrenamiento del paper, cada división aparece como un escalón en el que el error cae de golpe. Pasos grandes al principio para avanzar rápido, pasos pequeños al final para asentarse en el fondo del valle. Esa idea, el **learning rate schedule**, se usa hasta hoy en prácticamente cualquier entrenamiento.

### 4. Batch, mini-batch y stochastic gradient descent

> **En palabras simples.** Calcular el gradient con todos los datos en cada paso sería como consultar a todos los votantes del país antes de cada pequeña decisión. El **mini-batch** es la encuesta por muestreo: se sortea un grupo pequeño de ejemplos (el **batch**), se calcula la dirección con él y se da el paso. La dirección es un poco imprecisa, pero se pueden dar miles de pasos en el tiempo de uno. Una **epoch** es una pasada completa por todos los datos; un **step** es un único paso.

| Variante | Datos por step | Característica |
|---|---|---|
| Batch GD | Todos | Gradiente exacto; inviable en datasets grandes |
| SGD | 1 ejemplo | Barato y muy ruidoso |
| **Mini-batch SGD** | Un batch (8 a 512) | El estándar; ruido moderado, paralelizable en GPU |

Vocabulario: un **step** (o iteration) es una actualización de pesos; una **epoch** es una pasada completa por el dataset. Con 10.000 ejemplos y batch size 32, una epoch tiene 313 steps.

El ruido del mini-batch no es solo un costo: ayuda a escapar de regiones malas y funciona como regularización. El batch size y la learning rate están ligados: un batch más grande produce un gradiente menos ruidoso y suele permitir (y pedir) una LR mayor.

> **En el mundo real.** El conjunto de entrenamiento de **ImageNet** tiene 1.281.167 imágenes. [ResNet](https://arxiv.org/abs/1512.03385) se entrenó con un **batch size de 256**: cada epoch tiene, por lo tanto, unos 5.000 steps (1.281.167 ÷ 256), y el entrenamiento completo usó alrededor de 600 mil steps. Si cada step exigiera mirar las 1,28 millones de imágenes, el mismo entrenamiento tardaría miles de veces más. Todos los LLMs actuales se entrenan así, con batches de secuencias de texto.

### 5. Optimizers: más allá del SGD

> **En palabras simples.** Un **optimizer** es la regla que decide cómo dar el paso a partir del gradient. El **SGD** simple da el paso directamente en la dirección indicada. El **momentum** agrega inercia, como una pelota que gana velocidad en la bajada y no cambia de rumbo con cada piedrita. **Adam** va más allá y ajusta el tamaño del paso por separado para cada parámetro, con pasos más grandes donde el terreno es plano y más pequeños donde es empinado. **AdamW** es Adam con una corrección y es el estándar en modelos de lenguaje.

- **Momentum:** acumula una media móvil de los gradientes, como una pelota que gana inercia. Atraviesa valles estrechos con menos oscilación.
- **Adam:** mantiene, por parámetro, medias móviles del gradiente y del gradiente al cuadrado, y normaliza el step con ellas. Cada parámetro obtiene una LR efectiva propia. Es poco sensible a la escala del gradiente, lo que lo convierte en el estándar.
- **AdamW:** Adam con weight decay aplicado correctamente (desacoplado del gradiente). Es el optimizer de prácticamente todos los Transformers.

Dos complementos que usarás a partir de la Semana 10: **learning rate schedule** (warmup seguido de decay) y **gradient clipping** (limitar la norma del gradiente para evitar un step catastrófico).

> **En el mundo real.** **BERT** ([Devlin et al., Google, 2018](https://arxiv.org/abs/1810.04805)) se preentrenó con Adam, learning rate de 1e-4 (0,0001), weight decay de 0,01 y **warmup** en los primeros 10.000 steps, durante 1 millón de steps en total. Esos valores se volvieron el punto de partida de toda una generación de modelos. El propio paper de Adam ([Kingma y Ba, 2014](https://arxiv.org/abs/1412.6980)) sugiere los valores por defecto que encuentras en cualquier biblioteca: learning rate de 0,001, `beta1 = 0.9` y `beta2 = 0.999`.

### 6. Chain rule y backpropagation

> **En palabras simples.** Una red neuronal es una línea de montaje: la entrada pasa por varias etapas hasta convertirse en la respuesta. Cuando la respuesta sale mal, hay que saber cuánto contribuyó cada etapa al error. La **chain rule** es la regla matemática que permite repartir la "culpa" de atrás hacia adelante, etapa por etapa. **Backpropagation** es ese reparto hecho de forma organizada: una pasada hacia adelante calcula la respuesta, una pasada hacia atrás distribuye la responsabilidad del error a cada parámetro.

Si `L` depende de `ŷ`, y `ŷ` depende de `w`, entonces `dL/dw = dL/dŷ · dŷ/dw`. Una red neuronal es una composición de funciones, `L(f₃(f₂(f₁(x))))`, y el gradiente respecto de un peso del comienzo es el producto de las derivadas locales de todas las funciones en el camino hasta la loss.

**Backpropagation** es la chain rule aplicada de forma eficiente: un **forward pass** calcula y guarda los valores intermedios; un **backward pass** recorre el **computational graph** de la salida a la entrada, y cada nodo multiplica el gradiente que recibe (upstream gradient) por su derivada local. El costo del backward es del mismo orden que el del forward, sin importar el número de parámetros. Eso es lo que hace viable entrenar miles de millones de ellos.

En el Paso 9 del notebook haces ese recorrido a mano para `ŷ = w₂ · tanh(w₁x + b₁) + b₂`.

> **En el mundo real.** En 1989, Yann LeCun y colegas, en los Bell Labs, entrenaron con backpropagation una red para leer **códigos postales manuscritos** en sobres reales del Servicio Postal de EE. UU. ([*Backpropagation Applied to Handwritten Zip Code Recognition*](https://doi.org/10.1162/neco.1989.1.4.541)). Fue una de las primeras aplicaciones prácticas del método, propuesto en su forma moderna por [Rumelhart, Hinton y Williams](https://doi.org/10.1038/323533a0) en 1986. La línea de redes que salió de ese trabajo llegó a leer una parte relevante de los cheques depositados en bancos estadounidenses en los años noventa.

### 7. Vanishing y exploding gradients

> **En palabras simples.** En el reparto de atrás hacia adelante, la "culpa" se multiplica en cada etapa. Si cada multiplicación reduce un poco el valor, después de muchas etapas llega a cero y las primeras capas dejan de aprender: es el **vanishing gradient**. Si cada multiplicación lo aumenta, el valor explota y el entrenamiento se rompe: es el **exploding gradient**. Es el mismo efecto del interés compuesto, hacia abajo o hacia arriba. Durante años esto impidió entrenar redes profundas.

Como el gradiente es un **producto** de muchos términos, en redes profundas puede encogerse hasta cero (vanishing: las primeras capas dejan de aprender) o crecer sin límite (exploding: la loss se vuelve `nan`). `tanh` y `sigmoid` se saturan y tienen derivada cercana a cero en los extremos, lo que agrava el vanishing. Las soluciones que hicieron posible el Deep Learning moderno: `ReLU` y sus variantes, **residual connections**, normalization layers e inicialización cuidadosa. Las encontrarás ensambladas en el bloque Transformer (Semana 8).

> **En el mundo real.** El paper de **ResNet** ([He et al., Microsoft Research, 2015](https://arxiv.org/abs/1512.03385)) mostró el problema con datos: en el dataset CIFAR-10, una red común de 56 capas tenía un error **mayor** que una de 20, incluso en el entrenamiento. La solución fue la **residual connection**, un atajo que deja que la señal salte capas y llegue intacta al inicio de la red. Con eso entrenaron redes de 152 capas y ganaron la competencia ImageNet de 2015 con 3,57% de error top-5. Todos los Transformers usan el mismo atajo.

### 8. Convexidad

> **En palabras simples.** Una función **convex** tiene forma de cuenco: hay un único punto más bajo y, bajando desde cualquier lugar, se llega a él. La loss de una red neuronal es una cordillera, con muchos valles distintos: según dónde empieces (los pesos iniciales, sorteados por la **seed**), terminas en un valle diferente. En la práctica, la mayoría de los valles son buenos, pero esto explica por qué entrenar dos veces el mismo modelo da resultados ligeramente distintos.

La loss de la regresión lineal es **convex**: tiene un único mínimo global, y el gradient descent lo encuentra. La loss de una red neuronal es non-convex, llena de local minima y saddle points. En la práctica esto molesta menos de lo que se pensaba: en alta dimensión, la mayoría de los mínimos locales tiene una loss parecida y el ruido del SGD ayuda a salir de los saddle points. Pero explica por qué seeds distintas dan resultados ligeramente distintos.

> **En el mundo real.** El estudio [*Fine-Tuning Pretrained Language Models: Weight Initializations, Data Orders, and Early Stopping*](https://arxiv.org/abs/2002.06305) (Dodge et al., 2020) hizo el fine-tuning de BERT cientos de veces en tareas del benchmark GLUE, cambiando **solo la seed**. En los datasets pequeños, la diferencia entre la mejor y la peor ejecución fue de varios puntos de accuracy, suficiente para separar un resultado mediocre de uno que parecía estado del arte. La conclusión práctica: reporta la media de varias seeds, no la mejor ejecución.

### 9. Por qué importa el feature scaling (conexión con la Semana 1)

> **En palabras simples.** Si una columna de los datos tiene valores en los millones y otra en las décimas, el terreno que el gradient descent debe bajar deja de ser un cuenco redondo y se vuelve un cañón estrecho y largo. El paso que sirve para una dirección es demasiado grande para la otra, y el entrenamiento zigzaguea de una pared a la otra. Estandarizar los datos redondea el terreno y deja la bajada directa.

Si una feature vale millones y otra décimas, la loss surface se vuelve un valle estrecho: curvatura enorme en una dirección y mínima en la otra. La LR tiene que ser pequeña por la primera y queda demasiado lenta para la segunda. Estandarizar redondea el valle. El número que mide ese desequilibrio es el **condition number** de la matriz de curvatura.

> **En el mundo real.** El paper de **Batch Normalization** ([Ioffe y Szegedy, Google, 2015](https://arxiv.org/abs/1502.03167)) llevó la idea dentro de la red: en lugar de estandarizar solo los datos de entrada, se estandariza la señal entre capas, en cada batch. Aplicada a un modelo de clasificación de imágenes en ImageNet, la técnica alcanzó la misma accuracy con **14 veces menos steps de entrenamiento**. Las variantes usadas en los LLMs (`LayerNorm`, `RMSNorm`) descienden directamente de esa idea.

### 10. Gradient checking

> **En palabras simples.** ¿Cómo saber si la fórmula del gradient que programaste está bien? El **gradient checking** es la prueba de fuego: se mueve un parámetro un poquito hacia arriba y hacia abajo, se mide cuánto cambió el error y se compara con lo que predecía la fórmula. Si los dos números coinciden, la fórmula está bien. Es demasiado lento para entrenar, pero es la mejor prueba que existe para este tipo de código.

Una derivada puede aproximarse con finite differences: `(L(θ + ε) − L(θ − ε)) / 2ε`. Comparar el gradiente analítico con el numérico es la forma clásica de probar una implementación de backprop. Es demasiado lento para entrenar, pero es el mejor test unitario que existe para código de gradientes.

> **En el mundo real.** **PyTorch** usa exactamente este método para probarse. La función `torch.autograd.gradcheck` compara, por diferencias finitas, el gradient calculado por autograd con el gradient numérico, y la suite de tests de la biblioteca la aplica a sus operaciones matemáticas. A quien escribe una operación nueva con backward propio (`torch.autograd.Function`), la [documentación](https://docs.pytorch.org/docs/stable/notes/extending.html) le indica validarla con `gradcheck` antes de usarla.

## Errores comunes

- Loss `nan`: casi siempre una LR demasiado alta o datos sin normalizar. Reduce la LR 10× antes de cualquier otra cosa.
- Loss quieta desde el primer step: LR demasiado baja, el gradiente no llega a los parámetros o hay un bug en los labels.
- Confundir epoch con step al comparar experimentos con batch sizes distintos.
- Olvidar barajar los datos en cada epoch con mini-batch SGD.

## Lecturas y videos (fin de semana)

- 3Blue1Brown, *Essence of Calculus*: Chapter 1 (*The essence of calculus*), 2 (*The paradox of the derivative*), 3 (*Derivative formulas through geometry*) y 4 (*Visualizing the chain rule and product rule*).
- 3Blue1Brown, *Neural Networks*: Chapter 2 (*Gradient descent, how neural networks learn*), 3 (*What is backpropagation really doing?*) y 4 (*Backpropagation calculus*).
- Andrej Karpathy, *The spelled-out intro to neural networks and backpropagation: building micrograd*. Vale las dos horas y media.
- Sebastian Ruder, *An overview of gradient descent optimization algorithms* (secciones sobre Momentum, Adam y AdamW).
- Opcional: Stanford CS231n notes, *Optimization* y *Backpropagation, Intuitions*.

## Preguntas de autoevaluación

1. El gradient respecto de `w` es positivo. ¿Aumentas o disminuyes `w`? ¿Por qué?
2. La loss se volvió `nan` en la epoch 3. ¿Qué es lo primero que pruebas?
3. ¿Cuál es la diferencia entre una epoch y un step? ¿Cuántos steps tiene una epoch con 50.000 ejemplos y batch size 64?
4. Explica la chain rule usando `L = (w·x + b − y)²`.
5. ¿Por qué el backward pass cuesta aproximadamente lo mismo que el forward pass?
6. ¿Qué hace Adam de distinto al SGD y por qué eso lo vuelve menos sensible a la escala de las features?

## Preguntas del entrevistador

1. Durante el entrenamiento de un modelo, la loss de entrenamiento oscila violentamente en las primeras épocas y después se vuelve `NaN`. ¿Qué hipótesis investigas primero (learning rate, escala de las features, gradient explosion) y cómo ajustas el loop de optimización?

## Entregable de la semana

Notebook resuelto y un gráfico de loss curves para al menos tres learning rates, con una frase que explique cada curva.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/03-calculus-gradient/notebooks/semana_03_exercicio.es.ipynb) · [`semana_03_exercicio.es.ipynb`](../notebooks/semana_03_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/03-calculus-gradient/notebooks/semana_03_gabarito.es.ipynb) · [`semana_03_gabarito.es.ipynb`](../notebooks/semana_03_gabarito.es.ipynb) |

[← Semana 2](/01-Phase-1-Math-and-ML-Core/02-linear-algebra-numpy/docs/Semana-02-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 4 →](/01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/docs/Semana-04-Conceitos.es.md)
