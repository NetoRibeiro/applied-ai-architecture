# Semana 5 — El Training Loop: nn.Module, DataLoader y MLP

**Fase 2: Deep Learning y el Ecosistema Hugging Face** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Pasar de la regresión de una neurona a una red neuronal de verdad, organizando el código como lo organiza todo el ecosistema: `Dataset`, `DataLoader`, `nn.Module`, training loop y validation loop. Al final sabrás leer un par de curvas train/validation y decir qué está mal.

## Por qué esto importa para un AI Architect

El `Trainer` de Hugging Face, el `SFTTrainer` y cualquier script de fine-tuning son envoltorios alrededor de este mismo loop. Quien lo escribió a mano sabe leer una learning curve y decidir si el problema son los datos, la capacidad, la regularización o la learning rate. Y la cross-entropy loss de esta semana es la misma que se usa para entrenar LLMs.

## Conceptos

### 1. Por qué layers y non-linearities

> **En palabras simples.** Una **layer** es una etapa de cuentas que transforma los números de entrada. Apilar etapas que solo hacen cuentas "en línea recta" no sirve de nada: diez reglas pegadas siguen siendo una regla. La **activation function** (como `ReLU`) es un pequeño pliegue colocado entre las etapas, y con muchos pliegues la red consigue dibujar formas curvas y complicadas, como la frontera entre "gato" y "perro".

Apilar capas lineales sin activation colapsa en una única capa lineal: `W₂(W₁x) = (W₂W₁)x`. La **activation function** entre ellas es lo que permite aproximar fronteras curvas.

| Activation | Fórmula | Observación |
|---|---|---|
| `ReLU` | `max(0, x)` | Barata; no se satura del lado positivo; puede generar "dead neurons" |
| `GELU` | `x · Φ(x)` | Versión suave de ReLU; estándar en Transformers |
| `SiLU` / Swish | `x · sigmoid(x)` | Usada en varios LLMs recientes |
| `tanh`, `sigmoid` | — | Se saturan; sufren vanishing gradient en redes profundas |

Un **MLP** (multi-layer perceptron) es `Linear → activation → Linear → … → Linear`. El *universal approximation theorem* dice que un MLP con una hidden layer suficientemente ancha aproxima cualquier función continua; en la práctica, la profundidad es más eficiente que el ancho.

El bloque feed-forward dentro de cada capa de un Transformer es exactamente un MLP de dos capas.

> **En el mundo real.** El [paper de **AlexNet**](https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html) (2012) midió la diferencia: en una prueba con el dataset CIFAR-10, la red con `ReLU` llegó al 25% de error de entrenamiento **seis veces más rápido** que la misma red con `tanh`, la activación estándar hasta entonces. Los autores afirman que no habrían podido entrenar una red de ese tamaño con las activaciones tradicionales. Desde entonces, `ReLU` y sus variantes (`GELU`, `SiLU`) son el estándar.

### 2. `nn.Module`

> **En palabras simples.** Un `nn.Module` es un bloque de construcción. Cada bloque guarda sus números ajustables y sabe transformar una entrada en una salida; los bloques pequeños encajan para formar bloques más grandes, hasta convertirse en el modelo entero. La ventaja es el orden: se puede pedir la lista de todos los parámetros, mover todo a la GPU o guardar el modelo con un solo comando.

Una clase con `__init__` (declara las layers, cuyos pesos se convierten en `nn.Parameter` automáticamente) y `forward` (define el cálculo). Se llama `model(x)`, nunca `model.forward(x)`: el `__call__` ejecuta hooks además del forward.

- `model.parameters()`: iterador que se entrega al optimizer.
- `model.state_dict()`: diccionario nombre → tensor. Es lo que se guarda.
- `nn.Sequential`: atajo para pilas simples.
- `nn.ModuleList`: lista de módulos que PyTorch ve (una lista Python común no registra los parámetros).

> **En el mundo real.** `resnet50`, de la biblioteca `torchvision`, [uno de los modelos de visión más usados en la industria](https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.resnet50.html), es un `nn.Module` hecho de bloques repetidos (`Bottleneck`), cada uno compuesto de `Conv2d`, `BatchNorm2d` y `ReLU`. `sum(p.numel() for p in model.parameters())` devuelve unos **25,6 millones** de parámetros. Cambiar la última layer por una nueva, con el número de clases de tu problema, es una línea de código: así nace la mayor parte de los clasificadores de imágenes corporativos.

### 3. `Dataset` y `DataLoader`

> **En palabras simples.** El `Dataset` es el archivo: sabe cuántos ejemplos hay y cómo buscar el ejemplo número tal. El `DataLoader` es el mesero: va al archivo, arma bandejas con varios ejemplos (los **batches**), mezcla el orden y entrega una bandeja por vez al modelo. Separar las dos cosas permite cambiar la fuente de datos sin tocar el entrenamiento.

`Dataset` responde "¿cuál es el ejemplo `i`?" (`__len__`, `__getitem__`). `DataLoader` arma batches, baraja y paraleliza la lectura.

Argumentos que importan: `batch_size`; `shuffle=True` en el entrenamiento (y `False` en la validation); `num_workers` para cargar en paralelo; `pin_memory=True` acelera la copia a la GPU; `drop_last=True` descarta el último batch incompleto; `collate_fn` define cómo los ejemplos individuales se convierten en un batch (escribirás una en la Semana 10 para hacer dynamic padding).

Separar los datos del modelo es lo que permite cambiar un CSV por un corpus de 100 GB sin tocar el loop.

> **En el mundo real.** El conjunto de entrenamiento de **ImageNet** tiene 1,28 millones de fotos y ocupa más de 130 GB en disco: no cabe en la memoria de una máquina común. `torchvision.datasets.ImageFolder` (un `Dataset`) [lee cada foto del disco solo cuando se la pide](https://docs.pytorch.org/vision/stable/generated/torchvision.datasets.ImageFolder.html), y el `DataLoader`, con varios `num_workers`, carga y redimensiona las imágenes en paralelo mientras la GPU entrena. Sin esa división del trabajo, la GPU pasaría la mayor parte del tiempo esperando datos.

### 4. Logits, softmax y cross-entropy

> **En palabras simples.** La red termina con una lista de puntajes, uno por cada opción posible: los **logits**. La función **softmax** convierte esos puntajes en porcentajes que suman 100%. La **cross-entropy** mide cuánto se sorprendió el modelo con la respuesta correcta: si le daba un 90% de probabilidad, el castigo es pequeño; si le daba un 1%, es enorme. Equivocarse con convicción sale caro.

La última layer produce **logits**: números reales sin restricción, uno por clase. `softmax` los convierte en probabilidades:

`pᵢ = exp(zᵢ) / Σⱼ exp(zⱼ)`

La **cross-entropy loss** es `−log p(clase correcta)`. Si el modelo da probabilidad 0,9 a la clase correcta, la loss es 0,105; si da 0,01, es 4,6. Equivocarse con confianza sale caro.

`nn.CrossEntropyLoss` recibe **logits crudos** y el índice de la clase (`long`). Internamente aplica `log_softmax` de forma numéricamente estable (el truco log-sum-exp). Aplicar `softmax` antes de pasar a la loss es un bug común: el modelo entrena, pero mal.

Para dos clases, `nn.BCEWithLogitsLoss` hace lo mismo con un único logit y `sigmoid`.

**Sanity check de la loss inicial:** con `C` clases y pesos aleatorios, el modelo adivina de forma uniforme y la loss debe empezar cerca de `ln(C)`. Para 2 clases, 0,693; para un vocabulario de 50.000 tokens, 10,8. Si el primer valor está muy lejos de eso, hay un bug en la inicialización o en los labels.

En un language model, las "clases" son los tokens del vocabulario y la misma loss se aplica en cada posición de la secuencia.

> **En el mundo real.** **GPT-2** elige la siguiente palabra entre 50.257 tokens: es una clasificación con 50.257 clases, repetida en cada posición del texto. Antes de cualquier entrenamiento, el modelo adivina al azar y la cross-entropy ronda `ln(50257) ≈ 10,8`. El [README de nanoGPT](https://github.com/karpathy/nanoGPT) usa exactamente ese número para verificar que el código está bien; al final del entrenamiento en OpenWebText, la loss baja a cerca de 2,85.

### 5. `model.train()` vs. `model.eval()`

> **En palabras simples.** Algunas piezas de la red se comportan de una manera durante el entrenamiento y de otra al usarla. El **dropout**, por ejemplo, apaga neuronas al azar en el entrenamiento para que la red no dependa de ninguna; a la hora del examen, todas tienen que estar encendidas. `model.train()` y `model.eval()` son el interruptor entre los dos modos. Olvidar cambiar el interruptor produce resultados peores e inestables, sin ningún mensaje de error.

- `model.train()`: activa `Dropout` y la actualización de las estadísticas de `BatchNorm`.
- `model.eval()`: desactiva ambos. Combínalo con `torch.no_grad()` para no construir el graph.

Son cosas distintas: `eval()` cambia el **comportamiento** de las layers; `no_grad()` desactiva el **registro de gradientes**. Olvidar `eval()` es un bug clásico: las métricas de validation salen ruidosas y peores sin motivo aparente.

> **En el mundo real.** [**AlexNet**](https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html) usó un dropout del 50% en las dos primeras capas densas, y el paper registra que, sin él, la red sufría un overfitting sustancial. En el test, todas las neuronas quedan activas y las salidas se ajustan para compensar. Es la razón histórica de que todo framework tenga un modo de entrenamiento y uno de evaluación. El mismo interruptor controla `BatchNorm`, presente en casi todos los modelos de visión.

### 6. Train, validation y test

> **En palabras simples.** Los datos se dividen en tres partes con papeles distintos. **Train** es el material de estudio. **Validation** es el simulacro, que se usa para ajustar la forma de estudiar. **Test** es el examen final, que se hace una sola vez. Si ajustas el método mirando el examen final una y otra vez, deja de medir lo que sabes y pasa a medir cuánto te adaptaste a él.

- **Train:** ajusta los pesos.
- **Validation:** elige hiperparámetros, número de epochs y threshold. El modelo nunca entrena con él, pero tú decides con base en él.
- **Test:** se usa una sola vez, al final. Cualquier decisión tomada mirando el test set lo convierte en validation.

> **En el mundo real.** En series temporales, la división tiene que respetar el orden del tiempo. En el texto que abre la serie sobre forecasting de Uber ([*Forecasting at Uber: An Introduction*](https://www.uber.com/mx/en/blog/forecasting-introduction/), Smyl y Bell, 2018), la regla es que el entrenamiento no puede mezclar datos de antes y de después del período de test. Uber usa dos formas de **backtesting**. En el **sliding window**, una ventana de entrenamiento de tamaño fijo avanza en el tiempo, y cada ventana de test viene justo después. En el **expanding window**, el entrenamiento crece en cada ronda y el test mantiene su tamaño, lo que funciona mejor cuando hay poco historial. El texto recomienda además comparar cada modelo con una predicción ingenua, como repetir el valor de la misma hora de la semana anterior. La empresa construyó un framework propio para ejecutar esos backtests en paralelo, Omphalos.

### 7. Leer learning curves

> **En palabras simples.** Las **learning curves** son dos gráficos lado a lado: el error en los datos de estudio y el error en el simulacro, a lo largo del entrenamiento. Si los dos son altos, el modelo todavía no aprendió (**underfitting**). Si el error de estudio baja y el del simulacro sube, el modelo está memorizando en lugar de entender (**overfitting**). Leer ese par de curvas es el análisis de sangre de cualquier entrenamiento.

| Train loss | Validation loss | Diagnóstico | Acción |
|---|---|---|---|
| Alta | Alta | **Underfitting** | Modelo más grande, más epochs, otra LR |
| Baja | Baja también | Saludable | Sigue |
| Baja | Deja de bajar y sube | **Overfitting** | Regularización, más datos, early stopping |
| Oscila mucho | Oscila mucho | LR alta o batch pequeño | Reduce la LR |

El espacio entre las dos curvas es el **generalization gap**. Es el **bias-variance tradeoff** en forma visual: el underfitting es bias alto; el overfitting es variance alta.

> **En el mundo real.** En las competencias de **Kaggle**, el test set se divide en una parte pública, cuyo ranking todos ven durante la competencia, y una parte privada, que se revela solo al final. Es común que equipos en lo alto del ranking público caigan decenas o cientos de posiciones en el privado (el *shake-up*): ajustaron el modelo al ranking visible. Es la misma curva de validación subiendo, a escala de competencia.

### 8. Regularization

> **En palabras simples.** **Regularization** es el conjunto de frenos que impiden que el modelo memorice. El **weight decay** tira de los números internos hacia cero y desalienta soluciones exageradas. El **dropout** apaga partes de la red al azar y fuerza la redundancia. El **early stopping** detiene el entrenamiento cuando el simulacro deja de mejorar. Todos cambian un poco de rendimiento en el material de estudio por más rendimiento con datos nuevos.

- **Weight decay:** penaliza los pesos grandes y los tira hacia cero en cada step. En `AdamW` se aplica desacoplado del gradiente (valor típico: 0,01).
- **Dropout:** pone a cero al azar una fracción `p` de las activaciones durante el entrenamiento, forzando la redundancia. En inference se desactiva.
- **Early stopping:** se detiene cuando la validation loss deja de mejorar durante `patience` epochs y restaura el mejor checkpoint.
- **Data augmentation** y **más datos:** lo que mejor funciona, cuando está disponible.

En el fine-tuning de LLMs, el overfitting aparece como el modelo memorizando el instruction dataset: train loss cerca de cero y respuestas que solo funcionan para los ejemplos vistos.

> **En el mundo real.** La receta de fine-tuning publicada con **BERT** ([Devlin et al., 2018](https://arxiv.org/abs/1810.04805)) usa un dropout de 0,1 en todas las capas y weight decay de 0,01, con solo 2 a 4 epochs. Son valores pequeños, y deliberados: el modelo tiene 110 millones de parámetros y muchos datasets de fine-tuning tienen pocos miles de ejemplos, una proporción en la que memorizar sería trivial. Esos mismos valores siguen siendo el estándar de la biblioteca `transformers`.

### 9. Initialization

> **En palabras simples.** Antes del entrenamiento, los números internos de la red se sortean. El tamaño de ese sorteo importa: valores demasiado grandes hacen que la señal crezca sin control de capa en capa; demasiado pequeños hacen que la señal desaparezca. Una buena **initialization** calibra el sorteo para que la señal atraviese toda la red con una intensidad estable, como ajustar el volumen de cada etapa de una cadena de amplificadores.

Los pesos empiezan aleatorios, pero la escala importa: demasiado grande y las activaciones explotan; demasiado pequeña y los gradientes desaparecen. `nn.Linear` usa Kaiming initialization por defecto, calibrada para mantener estable la varianza de las activaciones entre layers. Fija `torch.manual_seed` para comparar experimentos.

> **En el mundo real.** El paper [*Delving Deep into Rectifiers*](https://arxiv.org/abs/1502.01852) (He et al., Microsoft, 2015) propuso la **Kaiming initialization**, calibrada para redes con `ReLU`. Una red de 30 capas que no convergía con la inicialización anterior pasó a entrenar con normalidad. El modelo resultante alcanzó 4,94% de error top-5 en ImageNet, el primer resultado publicado por debajo de la estimación de error humano en la tarea (5,1%). Es la inicialización por defecto de `nn.Linear` y `nn.Conv2d` en PyTorch.

### 10. Una guía de debugging

> **En palabras simples.** Cuando un entrenamiento no funciona, la causa puede ser el modelo, los datos, la loss o los ajustes, y no hay mensaje de error que diga cuál. La prueba más útil es intentar que la red **memorice un único batch** de pocos ejemplos. Si ni siquiera lo consigue, hay un defecto en el código, y no sirve de nada tocar ajustes finos. Primero se demuestra que la máquina funciona; después se calibra.

La práctica más valiosa del texto de Karpathy: antes de entrenar de verdad, intenta hacer **overfit a single batch**. Toma 8 ejemplos y entrena hasta que la loss llegue a cero. Si no llega, hay un bug en el modelo, en la loss o en los datos, y no sirve mirar hiperparámetros. Solo después escala.

> **En el mundo real.** El texto [*A Recipe for Training Neural Networks*](https://karpathy.github.io/2019/04/25/recipe/) (2019), de Andrej Karpathy, entonces director de IA de Tesla, describe este procedimiento paso a paso y probablemente sea la guía de depuración más citada del área. La observación central: las redes neuronales "fallan en silencio". Un bug rara vez genera una excepción; solo hace que el modelo entrene un poco peor. Por eso el orden recomendado es empezar simple, verificar cada etapa y solo entonces aumentar la complejidad.

### 11. Guardar y cargar

> **En palabras simples.** Guardar un modelo es guardar en un archivo todos los números que aprendió (el `state_dict`), como guardar la partida de un juego. Para usarlo después, se arma la misma estructura vacía y se cargan los números. Guardar solo los números, y no el programa entero, hace que el archivo sea portátil y más seguro.

```python
torch.save(model.state_dict(), "model.pt")
model = MLP(); model.load_state_dict(torch.load("model.pt", map_location=device))
```

Guarda el `state_dict`, no el objeto del modelo (que depende del código de la clase vía pickle). El ecosistema Hugging Face usa el formato `safetensors`, que es seguro contra la ejecución de código y más rápido de cargar.

> **En el mundo real.** El **Hugging Face Hub** aloja más de un millón de modelos públicos. El formato antiguo de los archivos, basado en `pickle`, permite que un archivo malicioso ejecute código en la máquina de quien lo carga. Por eso Hugging Face creó el formato **safetensors**, que guarda solo tensores, [pasó una auditoría de seguridad independiente en 2023](https://huggingface.co/blog/safetensors-security-audit) y se convirtió en el estándar de la biblioteca `transformers`.

## Errores comunes

- Aplicar `softmax` antes de `CrossEntropyLoss`.
- Labels con dtype `float` o shape `(N, 1)` en lugar de `long` y `(N,)`.
- Olvidar `model.eval()` en la validation o `model.train()` al volver al entrenamiento.
- `shuffle=False` en el entrenamiento.
- Guardar las layers en una lista Python en lugar de `nn.ModuleList`: los parámetros no se entrenan y no aparece ningún error.
- Ajustar hiperparámetros mirando el test set.

## Lecturas y videos (fin de semana)

- PyTorch Tutorials, *Learn the Basics*: *Datasets & DataLoaders*; *Build the Neural Network*; *Save and Load the Model*.
- 3Blue1Brown, *Neural Networks*, Chapter 1 (*But what is a neural network?*).
- Andrej Karpathy, *A Recipe for Training Neural Networks*. Léelo entero; es la mejor guía práctica de debugging de entrenamiento.
- Stanford CS231n notes: *Neural Networks Part 1: Setting up the Architecture* y *Part 3: Learning and Evaluation*.
- Opcional: Srivastava et al., *Dropout: A Simple Way to Prevent Neural Networks from Overfitting* (abstract y sección 1).

## Preguntas de autoevaluación

1. ¿Por qué `CrossEntropyLoss` recibe logits y no probabilidades?
2. ¿Cuál es la diferencia entre `model.eval()` y `torch.no_grad()`?
3. La train loss baja y la validation loss sube a partir de la epoch 20. Menciona tres acciones posibles.
4. ¿Para qué sirve intentar "overfit a single batch" antes de entrenar de verdad?
5. ¿Cuál debería ser la loss inicial de un clasificador de 10 clases? ¿Y la de un language model con un vocabulario de 32.000 tokens?
6. ¿Por qué el test set solo puede usarse una vez?

## Preguntas del entrevistador

1. Al poner tu modelo PyTorch en inferencia, las predicciones para el mismo input varían entre llamadas y la accuracy cayó respecto de la validación. ¿Qué faltó configurar probablemente entre entrenamiento y evaluación (`model.eval()`, `torch.no_grad()`, BatchNorm, Dropout) y cómo blindas el pipeline contra eso?

## Entregable de la semana

Notebook resuelto con las curvas train/validation de dos modelos (sin y con regularization) y dos frases de diagnóstico.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_05_exercicio.es.ipynb) · [`semana_05_exercicio.es.ipynb`](../notebooks/semana_05_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_05_gabarito.es.ipynb) · [`semana_05_gabarito.es.ipynb`](../notebooks/semana_05_gabarito.es.ipynb) |

[← Semana 4](/01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/docs/Semana-04-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 6 →](/02-Phase-2-Deep-Learning/docs/Semana-06-Conceitos.es.md)
