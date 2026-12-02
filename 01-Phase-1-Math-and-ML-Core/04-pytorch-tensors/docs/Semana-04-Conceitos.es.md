# Semana 4 — El Puente hacia los Tensors: PyTorch y Autograd

**Fase 1: Math Foundations y ML Core** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Cambiar NumPy por PyTorch entendiendo qué cambia de verdad: los tensors viven en un device (CPU o GPU), tienen un dtype explícito y cargan el historial de operaciones, lo que permite que autograd calcule automáticamente todos los gradients de la Semana 3. Al final tendrás el training loop canónico de cinco pasos en la punta de los dedos.

## Por qué esto importa para un AI Architect

Todo el ecosistema de open-weight LLMs (Hugging Face `transformers`, `peft`, vLLM) está construido sobre PyTorch tensors. Los errores de `device`, `dtype`, out-of-memory en la GPU y graphs que no se liberan son los problemas operativos más comunes en fine-tuning e inference. Saber leer el `shape`, el `dtype` y el `device` de un tensor resuelve la mitad de los stack traces que vas a encontrar.

## Conceptos

### 1. Tensor vs. NumPy array

> **En palabras simples.** Un **tensor** es una tabla de números con cualquier cantidad de dimensiones: una lista (1 dimensión), una planilla (2), una pila de planillas (3), y así sucesivamente. Es la misma idea del array de NumPy, con dos poderes más: puede vivir en la tarjeta gráfica (**GPU**), donde las cuentas son mucho más rápidas, y recuerda todas las operaciones hechas con él, lo que permite calcular gradients automáticamente.

| | `np.ndarray` | `torch.Tensor` |
|---|---|---|
| Dónde vive | RAM (CPU) | CPU o GPU (`.device`) |
| Differentiation | No | Sí (`requires_grad=True`) |
| Default float dtype | `float64` | `float32` |
| Conversión | `torch.from_numpy(a)` comparte memoria en la CPU | `t.numpy()` (solo CPU, sin grad); `t.cpu().numpy()` desde la GPU |

Tres atributos para mirar siempre que algo falle: `t.shape`, `t.dtype`, `t.device`.

`torch.from_numpy(a)` no copia: alterar el array altera el tensor. `torch.tensor(a)` copia.

> **En el mundo real.** Para entrenar un clasificador de imágenes en ImageNet, cada batch es un único tensor de shape `(256, 3, 224, 224)`: 256 imágenes, 3 canales de color, 224 × 224 píxeles. Son unos 38,5 millones de números en un solo objeto, procesados en una única llamada. Un batch de texto para un LLM es un tensor de shape `(batch, sequence_length)` con los IDs de los tokens. Todo dato, sea imagen, audio o texto, se convierte en tensor antes de entrar en una red.

### 2. dtype

> **En palabras simples.** El **dtype** es el tipo de número guardado en el tensor y define cuánta memoria ocupa cada número y con cuánta precisión. `float32` usa 4 bytes por número; `float16` usa 2 y guarda menos decimales. Es como elegir entre anotar un precio con centavos o redondeado: ocupa menos espacio y, para la mayoría de las cuentas, el resultado es el mismo. Con modelos de miles de millones de números, esa elección decide si el modelo cabe o no en la máquina.

| dtype | Bytes | Uso |
|---|---|---|
| `float32` | 4 | Estándar de entrenamiento |
| `float16` / `bfloat16` | 2 | Mixed precision e inference de LLMs |
| `int64` (`long`) | 8 | Token IDs y class labels (exigido por `CrossEntropyLoss` y `nn.Embedding`) |
| `bool` | 1 | Masks (attention mask, causal mask) |

`bfloat16` tiene el mismo rango de exponente que `float32` con menos precisión en la mantisa; es más estable que `float16` para entrenar, pero depende del soporte del hardware (GPUs más nuevas). En la T4 de Colab, usa `float16`.

Errores clásicos: pasar los labels como `float` a `CrossEntropyLoss`, o los índices como `int32` a `nn.Embedding`.

> **En el mundo real.** [**Llama 2 7B**](https://arxiv.org/abs/2307.09288), de Meta, tiene unos 6,74 mil millones de parámetros. En `float32` eso son aproximadamente 27 GB solo de pesos; en `float16`, unos 13,5 GB. Por eso los pesos se distribuyen en 16 bits y el modelo cabe, por poco, en una GPU de 16 GB como la T4 de Colab. En 4 bits (Semana 20), baja a unos 4 GB y corre en una laptop.

### 3. Device

> **En palabras simples.** El **device** es donde vive el tensor: en la memoria común del equipo (**CPU**) o en la memoria de la tarjeta gráfica (**GPU**). La GPU es como una fábrica con miles de operarios haciendo cuentas simples al mismo tiempo, ideal para multiplicar tablas enormes. La regla práctica: todo lo que participa en una cuenta tiene que estar en el mismo lugar. Mezclar los dos es el error más común de quien empieza.

`x.to("cuda")` copia el tensor a la VRAM. Toda operación exige que los operandos estén en el mismo device; si no: `RuntimeError: Expected all tensors to be on the same device`. El patrón idiomático:

```python
device = "cuda" if torch.cuda.is_available() else "cpu"
model.to(device); x = x.to(device)
```

Fíjate en la asimetría: `model.to(device)` mueve el módulo in-place; `x.to(device)` devuelve un tensor nuevo y hay que reasignarlo.

Las GPUs ganan en operaciones grandes y paralelas (matrix multiplication). Con tensors pequeños, el overhead de la transferencia CPU→GPU supera la ganancia; por eso el notebook mide el punto de inflexión.

> **En el mundo real.** [**AlexNet**](https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html) (2012) se entrenó en **dos tarjetas GTX 580 de 3 GB**, tarjetas de videojuegos de la época, durante cinco a seis días. El modelo no cabía en una sola, y los autores dividieron la red entre las dos. El paper registra que el tamaño de la red quedó limitado por la memoria de GPU disponible. Fue el resultado que convenció al área de que las GPUs eran el camino, y la razón por la que `.to("cuda")` está en todo código de Deep Learning desde entonces.

### 4. Autograd: el computational graph dinámico

> **En palabras simples.** **Autograd** es el contador automático de PyTorch. Mientras haces las cuentas con los tensores, anota cada operación en un diagrama (el **computational graph**). Cuando pides `loss.backward()`, recorre ese diagrama de atrás hacia adelante y calcula por sí solo todos los gradients que, en la Semana 3, calculaste a mano. Tú describes la cuenta; él se encarga de la derivada.

Cuando un tensor tiene `requires_grad=True`, cada operación sobre él crea un nodo en el graph, registrado en `.grad_fn`. Los tensors que creas son **leaf tensors**; los resultados de operaciones son intermedios. `loss.backward()` recorre el graph de atrás hacia adelante aplicando la chain rule (reverse-mode automatic differentiation) y deposita el resultado en el atributo `.grad` de cada leaf.

El graph es **dinámico** (define-by-run): se reconstruye en cada forward pass, lo que permite `if`, loops y shapes variables en el modelo. Después del `backward()` se descarta.

Detalles que causan bugs:

- **Gradients accumulate.** `.backward()` **suma** en `.grad`. Hay que ponerlo a cero en cada step (`optimizer.zero_grad()`). Este comportamiento no es casual: es lo que permite el **gradient accumulation**, simular un batch grande sumando gradientes de varios batches pequeños antes de dar el step (útil cuando falta VRAM).
- **`torch.no_grad()`** desactiva el registro del graph: úsalo en evaluation e inference. Ahorra memoria y tiempo. `torch.inference_mode()` es la versión todavía más liviana.
- **`.item()`** extrae un número de Python de un tensor escalar. Guardar el tensor `loss` en una lista (`history.append(loss)`) mantiene vivo todo el graph y produce un memory leak lento; guarda `loss.item()`.
- **`.detach()`** devuelve un tensor que comparte los datos pero está fuera del graph.
- Las **in-place operations** sobre tensors que participan en el graph (`x += 1`, `x.relu_()`) pueden invalidar el cálculo del gradiente. Las actualizaciones de parámetros hechas a mano deben estar dentro de `torch.no_grad()`.

> **En el mundo real.** En enero de 2020, **OpenAI** [anunció que estandarizaba todo su desarrollo en PyTorch](https://openai.com/index/openai-pytorch/), citando la facilidad para probar ideas nuevas. Una parte central de esa facilidad es el autograd dinámico: el investigador escribe el modelo como código Python común, con `if` y `for`, y los gradients salen automáticamente. El diseño se describe en [*PyTorch: An Imperative Style, High-Performance Deep Learning Library*](https://arxiv.org/abs/1912.01703) (Paszke et al., 2019).

### 5. `nn.Module` y `nn.Parameter`

> **En palabras simples.** Un `nn.Module` es una pieza de modelo: una caja que guarda sus propios parámetros y sabe qué hacer con una entrada. Las piezas encajan dentro de piezas, como bloques de construcción, hasta formar el modelo completo. Un `nn.Parameter` es un número que el entrenamiento tiene permiso para ajustar. Organizar el modelo así permite pedir, en una línea, "dame todos los parámetros" o "mueve todo a la GPU".

`nn.Parameter` es un tensor con `requires_grad=True` que, cuando se asigna a un `nn.Module`, se registra automáticamente. Eso es lo que hace funcionar `model.parameters()`, `model.to(device)` y `model.state_dict()`.

`nn.Linear(in_features, out_features)` guarda `weight` con shape `(out, in)` y `bias` con shape `(out,)`, y calcula `x @ weight.T + bias`. La entrada debe tener la última dimensión igual a `in_features`: por eso el `unsqueeze(1)` del notebook, que convierte `(N,)` en `(N, 1)`.

> **En el mundo real.** `bert-base-uncased`, [uno de los modelos más descargados del Hugging Face Hub](https://huggingface.co/google-bert/bert-base-uncased), es un `nn.Module` compuesto de 12 bloques Transformer, cada uno hecho de módulos más pequeños (`nn.Linear`, `nn.LayerNorm`, `nn.Embedding`). La suma `sum(p.numel() for p in model.parameters())` devuelve unos **110 millones**, el número que aparece en el paper. Cualquier modelo de la biblioteca `transformers`, de DistilBERT a Llama, obedece a la misma estructura, y por eso el mismo código de entrenamiento sirve para todos.

### 6. El training loop canónico

> **En palabras simples.** El **training loop** es la rutina que se repite miles de veces para enseñarle al modelo, siempre en cinco pasos: el modelo da una respuesta tentativa (**forward**), se mide el error (**loss**), se borran las anotaciones de la ronda anterior (`zero_grad`), se calcula cuánto contribuyó cada parámetro al error (**backward**) y se ajusta cada parámetro un poco (`step`). Es como entrenar un lanzamiento: lanzar, ver dónde cayó, corregir el movimiento, repetir.

```python
pred = model(x)                  # 1. forward pass
loss = criterion(pred, y)        # 2. loss
optimizer.zero_grad()            # 3. pone a cero los gradients del step anterior
loss.backward()                  # 4. backward pass: calcula los gradients
optimizer.step()                 # 5. actualiza los pesos
```

Estos cinco pasos son los mismos para una linear regression y para el fine-tuning de un LLM de 8 mil millones de parámetros. El `Trainer` de Hugging Face es este loop con logging, checkpoints y schedules alrededor.

`torch.optim.SGD` implementa `θ ← θ − η∇L`; `Adam` y `AdamW` adaptan el step por parámetro (Semana 3).

> **En el mundo real.** El repositorio [**nanoGPT**](https://github.com/karpathy/nanoGPT), de Andrej Karpathy, reproduce GPT-2 (124 millones de parámetros) entrenando con el dataset OpenWebText, y el corazón de `train.py` son estos mismos cinco pasos, en unas pocas decenas de líneas. El README indica que el entrenamiento completo tarda unos cuatro días en ocho GPUs A100. El loop que escribes esta semana para una recta con dos parámetros es, en su estructura, el mismo que entrena un modelo de lenguaje.

### 7. Cronometrar en la GPU

> **En palabras simples.** Cuando Python envía una cuenta a la GPU, no espera el resultado: entrega el pedido y sigue adelante. Si miras el reloj justo después, habrás medido el tiempo de **hacer el pedido**, no el de **hacer la cuenta**. `torch.cuda.synchronize()` es la instrucción "espera a que la GPU termine", necesaria antes de cualquier medición de tiempo honesta.

Las llamadas CUDA son **asíncronas**: la función de Python retorna antes de que la GPU termine. Para medir el tiempo correctamente, llama a `torch.cuda.synchronize()` antes de leer el reloj. Haz también un **warm-up**: la primera llamada incluye la inicialización del contexto y la asignación de memoria.

> **En el mundo real.** [**MLPerf**](https://mlcommons.org/benchmarks/training/), el benchmark de la industria mantenido por el consorcio MLCommons y usado por NVIDIA, Google, Intel y otros para comparar hardware de IA, define reglas estrictas de medición justamente por esto. En MLPerf Training, lo que se mide es el tiempo total para entrenar un modelo hasta una calidad objetivo, de punta a punta, y no el tiempo de una operación aislada. Las mediciones ingenuas en GPU suelen errar por órdenes de magnitud.

### 8. Memoria de la GPU

> **En palabras simples.** La GPU tiene su propia memoria, la **VRAM**, mucho más pequeña que la del equipo, y todo tiene que caber en ella: los pesos del modelo, los datos del batch y todas las cuentas intermedias. Cuando no cabe, el programa se detiene con el error `CUDA out of memory`. Casi siempre la causa es una de cuatro: batch demasiado grande, textos demasiado largos, resultados viejos guardados sin necesidad, o evaluación hecha sin desactivar el cálculo de gradients.

- `torch.cuda.memory_allocated()`: memoria ocupada por tensors vivos.
- `torch.cuda.memory_reserved()`: memoria que el allocator de PyTorch reservó del driver (incluye caché). Es lo que muestra `nvidia-smi`.
- `torch.cuda.max_memory_allocated()`: el pico, el número que interesa para dimensionar.
- `del x; torch.cuda.empty_cache()`: libera la referencia y devuelve la caché al driver.

Un `CUDA out of memory` en entrenamiento viene, por orden de frecuencia, de: batch size, sequence length, guardar tensors con graph y no usar `no_grad` en la evaluation.

> **En el mundo real.** La GPU **T4** de Google Colab tiene 16 GB de VRAM. Un modelo de 7 mil millones de parámetros en `float16` ocupa unos 13,5 GB solo con los pesos, y deja poco más de 2 GB para todo lo demás. Alcanza para generar texto con un batch pequeño; no alcanza para entrenar. Es esa cuenta la que motiva las técnicas de la Fase 4: cargar el modelo en 4 bits (unos 4 GB) y entrenar solo un adapter pequeño, lo que hace posible el fine-tuning en la misma tarjeta.

### 9. Reproducibility

> **En palabras simples.** **Reproducibility** es poder repetir un experimento y obtener el mismo resultado. Entrenar un modelo implica varios sorteos: los pesos iniciales, el orden de los datos, lo que apaga el dropout. La **seed** es el número que fija esos sorteos, como acordar de antemano el resultado de todos los dados que se van a lanzar. Sin una seed fija, no se puede saber si una mejora vino de tu idea o de la suerte.

`torch.manual_seed(seed)` fija la generación de números aleatorios. Los resultados aún pueden diferir entre CPU y GPU y entre versiones, porque algunas operaciones CUDA no son deterministas por defecto. Para comparaciones rigurosas existe `torch.use_deterministic_algorithms(True)`, con un costo de velocidad.

> **En el mundo real.** El paper [*Deep Reinforcement Learning that Matters*](https://arxiv.org/abs/1709.06560) (Henderson et al., 2018) ejecutó los mismos algoritmos, con el mismo código y los mismos hiperparámetros, cambiando solo la seed, y mostró que dos grupos de cinco ejecuciones podían producir curvas de resultado tan distintas que parecían métodos diferentes. El trabajo ayudó a motivar el **reproducibility checklist** que la conferencia NeurIPS empezó a exigir a los autores a partir de 2019.

## Errores comunes

- Olvidar `optimizer.zero_grad()`: los gradients se acumulan y el entrenamiento diverge.
- Evaluar el modelo sin `torch.no_grad()`: funciona, pero gasta memoria inútilmente y puede causar OOM.
- `x.to(device)` sin reasignar.
- Acumular `loss` en lugar de `loss.item()`.
- Llamar `.numpy()` sobre un tensor en la GPU o con grad: usa `.detach().cpu().numpy()`.
- Medir tiempo de GPU sin `synchronize()` y concluir que la GPU es miles de veces más rápida.

## Lecturas y videos (fin de semana)

- PyTorch Tutorials, *Learn the Basics*: *Tensors*; *Automatic Differentiation with torch.autograd*; *Optimizing Model Parameters*.
- PyTorch documentation: *Autograd mechanics* (Notes); *CUDA semantics* (Notes); la página de `torch.Tensor`.
- PyTorch Tutorials: *Deep Learning with PyTorch: A 60 Minute Blitz*.
- Opcional: Andrej Karpathy, *micrograd* (repositorio): un autograd engine completo en 150 líneas, la mejor forma de entender lo que PyTorch hace por debajo.

## Preguntas de autoevaluación

1. ¿Qué pasa si olvidas `optimizer.zero_grad()`? ¿Y en qué situación es deseable acumular gradients?
2. ¿Por qué evaluar el modelo dentro de `with torch.no_grad():`?
3. Recibes `RuntimeError: Expected all tensors to be on the same device`. ¿Cuál es la causa y la corrección?
4. ¿Por qué `float32` y no `float64` es el estándar en Deep Learning? ¿Y por qué los LLMs usan `float16` o `bfloat16` en inference?
5. ¿Cuál es la diferencia entre `memory_allocated()` y lo que muestra `nvidia-smi`?
6. ¿Qué es un leaf tensor y dónde quedan guardados los gradients después de `backward()`?

## Preguntas del entrevistador

1. Estás entrenando un modelo en GPU y el uso de VRAM crece en cada batch hasta dar Out-of-Memory (OOM), aunque el batch size es fijo. ¿Qué errores comunes con tensors y autograd causan esa fuga —como acumular historial de gradiente en los logs u olvidar `torch.no_grad()`— y cómo la depuras?

## Entregable de la semana

Notebook resuelto, la comparación de tiempos CPU vs. GPU registrada en `docs/` y el **commit de cierre de la Fase 1**.

### Checkpoint de la Fase 1

Deberías poder, sin consultar: escribir la fórmula de la cosine similarity; explicar qué hace `loss.backward()`; escribir los cinco pasos del training loop; dibujar la confusion matrix y decir qué celda cuesta más en un caso de uso que elijas.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/notebooks/semana_04_exercicio.es.ipynb) · [`semana_04_exercicio.es.ipynb`](../notebooks/semana_04_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/04-pytorch-tensors/notebooks/semana_04_gabarito.es.ipynb) · [`semana_04_gabarito.es.ipynb`](../notebooks/semana_04_gabarito.es.ipynb) |

[← Semana 3](/01-Phase-1-Math-and-ML-Core/03-calculus-gradient/docs/Semana-03-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 5 →](/02-Phase-2-Deep-Learning/docs/Semana-05-Conceitos.es.md)
