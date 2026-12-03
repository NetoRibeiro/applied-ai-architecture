# Semana 18 — LoRA desde Cero: la Matemática del Low Rank

**Fase 4: Parameter-Efficient Fine-Tuning (PEFT)** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender LoRA (Low-Rank Adaptation) por la matemática y por el código: por qué una actualización de pesos puede representarse con dos matrices pequeñas, cómo eso reduce los trainable parameters en órdenes de magnitud y por qué el adapter puede fusionarse con el modelo sin costo de inference.

## Por qué esto importa para un AI Architect

LoRA es lo que hace viable el fine-tuning de LLMs en una sola GPU y lo que permite mantener decenas de especializaciones de un mismo base model como archivos de pocos megabytes. Las decisiones de `r`, `lora_alpha` y `target_modules` son tuyas; la biblioteca no las toma por ti. Y la arquitectura "un base model, muchos adapters" cambia la forma de diseñar el serving multi-tenant.

## Conceptos

### 1. El problema del full fine-tuning

> **En palabras simples.** En el **full fine-tuning** se ajustan todos los miles de millones de parámetros del modelo. Eso exige mucha memoria de GPU y, peor, produce una copia completa del modelo por cada tarea o cliente. Con diez clientes, son diez modelos enteros que guardar y servir. El costo de almacenamiento y de operación crece rápido.

Ajustar todos los pesos de un modelo de 7B exige memoria para los pesos, los gradients y los optimizer states (Adam guarda dos valores extra por parámetro): varias veces el tamaño del modelo. Produce una copia completa de decenas de gigabytes por tarea. Y tocarlo todo favorece el catastrophic forgetting (Semana 10).

**PEFT (Parameter-Efficient Fine-Tuning)** es la familia de técnicas que congela el base model y entrena un número pequeño de parámetros nuevos. LoRA es la más usada.

> **En el mundo real.** El paper de **LoRA** ([Hu et al., Microsoft, 2021](https://arxiv.org/abs/2106.09685)) da la dimensión del problema con el GPT-3 de 175 mil millones de parámetros: cada versión ajustada con full fine-tuning generaba un checkpoint de unos **350 GB**. Con LoRA, lo que se guarda por tarea baja a unos **35 MB**, diez mil veces menos. Para quien ofrece modelos personalizados a muchos clientes, es la diferencia entre un servicio inviable y uno viable.

### 2. El rank de una matriz

> **En palabras simples.** El **rank** de una tabla de números dice cuánta información independiente contiene realmente. Una tabla enorme puede tener un rank bajo si sus filas son combinaciones de unos pocos patrones básicos. En ese caso, puede reconstruirse a partir de dos tablas mucho más pequeñas, lo que ahorra mucho espacio.

El **rank** es el número de direcciones independientes que contiene una matriz. Una matriz `d × k` de rank `r` puede escribirse como el producto de una `d × r` por una `r × k`. Si `r` es pequeño, eso es mucho más compacto: `r(d + k)` números en lugar de `d · k`.

La **SVD (Singular Value Decomposition)**, `W = U Σ Vᵀ`, ordena las direcciones por importancia: los singular values de `Σ` dicen cuánta "energía" hay en cada una. Conservar solo los `r` mayores da la mejor aproximación posible de rank `r` (teorema de Eckart–Young). Muchas matrices del mundo real tienen pocos singular values grandes: son **aproximadamente low-rank**.

> **En el mundo real.** El trabajo clásico **Eigenfaces** ([Turk y Pentland, MIT, 1991](https://doi.org/10.1162/jocn.1991.3.1.71)) lo mostró con fotos de rostros: cada imagen tenía decenas de miles de píxeles, pero podía describirse con buena fidelidad combinando unas pocas decenas de rostros base. La variación real entre rostros ocupaba un espacio de dimensión mucho menor que el número de píxeles. Es la misma idea de baja dimensión efectiva que explota LoRA en los ajustes de un modelo.

### 3. La hipótesis de LoRA

> **En palabras simples.** La hipótesis de **LoRA** es que el cambio necesario para adaptar un modelo a una tarea es simple: tiene un rank bajo. Entonces, en lugar de modificar la tabla original de pesos, que queda congelada, se entrenan dos tablas pequeñas cuyo producto representa el ajuste. El modelo original queda intacto, y el ajuste es un accesorio liviano colocado al lado.

Los pesos de un modelo preentrenado **no** son low-rank. La hipótesis es sobre el **cambio**: el `ΔW` necesario para adaptar el modelo a una tarea nueva tiene un **low intrinsic rank**. Entonces, en lugar de aprender `ΔW` entero:

`W' = W + ΔW = W + (α / r) · B · A`

- `W` (`d × k`): pesos originales, **frozen**.
- `A` (`r × k`): inicializada con valores aleatorios pequeños (Kaiming).
- `B` (`d × r`): inicializada con **ceros**, para que `ΔW = 0` al principio y el modelo empiece idéntico al original. Si las dos empezaran en cero, el gradiente de ambas sería cero y no se entrenaría nada.
- `α / r`: scaling factor.

En el forward: `h = W x + (α / r) · B (A x)`. Solo `A` y `B` reciben gradiente.

> **En el mundo real.** La base empírica es el paper [*Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning*](https://arxiv.org/abs/2012.13255) (Aghajanyan et al., Facebook, 2020). Los autores mostraron que un modelo RoBERTa alcanzaba el 90% del desempeño del fine-tuning completo en la tarea MRPC entrenando solo **200 parámetros**, proyectados aleatoriamente sobre los millones del modelo. Si tan pocos grados de libertad alcanzan, el ajuste no necesita tocarlo todo.

### 4. El ahorro

> **En palabras simples.** El ahorro de LoRA aparece en tres lugares. En el entrenamiento, solo se ajustan las tablas pequeñas, lo que reduce la memoria necesaria. En el almacenamiento, se guarda un archivo de megabytes en lugar de gigabytes. En la operación, un único modelo base puede servir varios ajustes distintos, cambiando solo el accesorio.

Para una layer `4096 × 4096`: el full fine-tuning entrena 16,8 millones de parámetros; LoRA con `r = 8` entrena `8 × (4096 + 4096) = 65.536`, o el 0,4%. En el modelo entero, es común entrenar menos del 1% de los parámetros.

Ganancias concretas:

- **Memoria de entrenamiento:** solo los adapters tienen gradients y optimizer states. (El forward sigue pasando por todo el modelo, así que las activations siguen ocupando memoria.)
- **Storage:** adapters de megabytes en lugar de checkpoints de gigabytes.
- **Menos forgetting:** los pesos originales quedan intactos; desactivar el adapter devuelve el base model.
- **Multi-task serving:** un base model en memoria, con adapters intercambiados por solicitud.

> **En el mundo real.** En el ecosistema de **Stable Diffusion**, cualquier usuario lo ve: un checkpoint completo del modelo ocupa varios gigabytes, mientras que un LoRA que enseña un estilo o un personaje suele pesar de unas pocas decenas a poco más de cien megabytes. Sitios como Civitai alojan decenas de miles de estos archivos, y los usuarios combinan varios sobre el mismo modelo base, algo impracticable con modelos completos.

### 5. Hyperparameters

> **En palabras simples.** Los principales ajustes de LoRA son tres. El **rank** (`r`) define el tamaño de las tablas pequeñas, es decir, la capacidad del ajuste. El **alpha** regula la fuerza con que se aplica el ajuste. Los **target modules** definen en qué partes del modelo se coloca. Aumentar todo no siempre mejora: un ajuste demasiado grande para pocos datos memoriza.

| Hyperparameter | Papel | Punto de partida |
|---|---|---|
| `r` | Capacidad del adapter | 8 a 16; súbelo si la tarea es compleja o está lejos del pre-training |
| `lora_alpha` | Escala de la actualización | `2 × r` es una convención común |
| `target_modules` | En qué matrices insertarlo | `q_proj`, `v_proj` (mínimo); incluir `k_proj`, `o_proj` y las del MLP (`gate_proj`, `up_proj`, `down_proj`) aumenta la capacidad |
| `lora_dropout` | Regularización | 0,05 |
| Learning rate | Mayor que en el full fine-tuning | 1e-4 (0,0001) a 3e-4 (0,0003) |

Sobre `alpha`: lo que importa es la razón `α / r`. Mantener `alpha` fijo y aumentar `r` reduce la escala efectiva; de ahí la convención de escalar los dos juntos. En la práctica, `alpha` funciona como un multiplicador de la learning rate del adapter.

Sobre `r`: hay rendimientos decrecientes. Duplicar `r` duplica los parámetros y rara vez duplica la ganancia; un `r` demasiado alto con un dataset pequeño favorece el overfitting. El notebook traza esa curva.

Sobre `target_modules`: el paper original mostró que adaptar más matrices con un `r` menor suele ser mejor que adaptar pocas con un `r` grande. Los nombres dependen de la arquitectura: inspecciona `model.named_modules()`.

> **En el mundo real.** El [paper de LoRA](https://arxiv.org/abs/2106.09685) probó estos ajustes en GPT-3. Dos resultados orientan la práctica hasta hoy: los ranks muy bajos, de 1 a 8, ya daban resultados competitivos en las tareas evaluadas; y, con el mismo número de parámetros, era mejor aplicar un rank pequeño a **dos** matrices de la attention (query y value) que un rank grande a una sola. Repartir el ajuste vale más que concentrarlo.

### 6. Merging

> **En palabras simples.** El **merging** es sumar el ajuste de LoRA de vuelta a los pesos originales, produciendo un único modelo. Después, el modelo corre exactamente a la velocidad del original, sin ninguna pieza adicional. La desventaja es perder la flexibilidad de cambiar de ajuste; por eso hay quien mantiene los adaptadores separados y los carga bajo demanda.

Después del entrenamiento, se calcula `W' = W + (α / r) B A` una sola vez y se descarta el adapter. El modelo fusionado tiene exactamente la misma arquitectura y latencia que el original: **zero inference overhead**. En PEFT: `merge_and_unload()`.

Alternativa: mantener el adapter separado y cargarlo en runtime, lo que permite cambiar de especialización sin recargar el base model. Servidores como vLLM soportan varios LoRA adapters sobre el mismo modelo.

> **En el mundo real.** Esta propiedad es uno de los argumentos centrales del [paper de LoRA](https://arxiv.org/abs/2106.09685) frente a la técnica anterior, los **adapter layers**: como estos agregaban capas al modelo, la latencia de inference aumentaba, y el paper midió incrementos de hasta el 20% o el 30% en escenarios con batch pequeño. LoRA, una vez sumado a los pesos, tiene una latencia adicional igual a cero, lo que fue decisivo para su adopción en producción.

### 7. Limitaciones

> **En palabras simples.** LoRA no equivale al full fine-tuning en todos los casos. Cuando la tarea exige aprender mucho contenido nuevo, lejano de lo que el modelo ya sabe, un ajuste de rank bajo puede no tener capacidad suficiente. A cambio, por tocar menos el modelo, conserva mejor lo que el modelo ya sabía.

- Las tareas muy alejadas del pre-training (una lengua nueva, un dominio con vocabulario propio) pueden necesitar un `r` alto o full fine-tuning.
- El adapter solo sirve para el **mismo** base model en el que se entrenó.
- No reduce el costo del forward pass en el entrenamiento, solo el del backward y del optimizer.
- La interacción entre varios adapters combinados no está garantizada.

> **En el mundo real.** El paper [*LoRA Learns Less and Forgets Less*](https://arxiv.org/abs/2405.09673) (Biderman et al., 2024) comparó los dos métodos en programación y matemáticas, con conjuntos de datos grandes. Con los ranks habituales, LoRA quedó de forma consistente por debajo del full fine-tuning en el dominio nuevo. En cambio, conservó mejor el desempeño del modelo en tareas fuera de ese dominio. El título resume el trade-off: aprende menos y olvida menos.

### 8. Variantes que vas a encontrar

> **En palabras simples.** Después de LoRA surgieron variantes que ajustan la receta. **QLoRA** aplica LoRA sobre un modelo comprimido para que quepa en GPUs más pequeñas. **DoRA** separa la dirección y la intensidad del ajuste. **rsLoRA** corrige la escala para ranks altos. **AdaLoRA** reparte el rank de forma desigual entre las capas. Todas mantienen la idea de congelar el modelo y entrenar un accesorio pequeño.

- **QLoRA:** LoRA sobre un base model cuantizado en 4-bit (Semana 20).
- **DoRA (Weight-Decomposed LoRA):** separa la magnitud y la dirección de los pesos; suele ganar algo de calidad con el mismo `r`.
- **rsLoRA:** escala por `α / √r`, más estable con un `r` alto.
- **AdaLoRA:** reparte el rank entre las layers de forma adaptativa.
- **LoRA+:** learning rates distintas para `A` y `B`.
- Otras técnicas PEFT, hoy menos usadas: **adapters** (layers pequeñas insertadas en serie, con latencia extra), **prefix tuning** y **prompt tuning** (vectores entrenables en el input), **IA³** (vectores de escala).

> **En el mundo real.** **DoRA** ([Liu et al., NVIDIA, 2024](https://arxiv.org/abs/2402.09353)) reportó ganancias consistentes sobre LoRA con el mismo número de parámetros, en tareas de lenguaje y de visión, y fue aceptado con distinción en ICML 2024. La biblioteca `peft`, de Hugging Face, lo incorporó como una opción de una línea (`use_dora=True`), igual que rsLoRA. En la práctica, probar una variante cuesta cambiar un parámetro de configuración.

### 9. Lo que demuestra el notebook

Con un MLP preentrenado en dígitos y una tarea nueva (dígitos rotados), verás que: LoRA con cerca del 5% de los parámetros recupera la mayor parte de la accuracy del full fine-tuning; la curva accuracy × rank se aplana; el modelo fusionado produce salidas idénticas; y los singular values del `ΔW` del full fine-tuning decaen rápido, que es la evidencia empírica de la hipótesis de low rank.

## Errores comunes

- Inicializar `B` con valores no nulos (el modelo ya empieza alterado) o `A` y `B` con ceros (no se entrena nada).
- Cambiar `r` sin ajustar `lora_alpha`.
- Olvidar congelar el base model: se vuelve full fine-tuning sin querer.
- `target_modules` con nombres de otra arquitectura (PEFT avisa, pero lee el mensaje).
- Aplicar un adapter a un base model distinto (otra versión u otra quantization) y esperar el mismo resultado.
- La learning rate del full fine-tuning (`2e-5`, o 0,00002) en LoRA: aprende demasiado despacio.

## Lecturas y videos (fin de semana)

- Hu et al., *LoRA: Low-Rank Adaptation of Large Language Models* (2021): Sections 1, 2, 4 y 7 (el análisis de qué matrices adaptar y con qué rank).
- Aghajanyan et al., *Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning* (abstract), la base teórica de la hipótesis.
- 3Blue1Brown, *Essence of Linear Algebra*, Chapter 7 (*Inverse matrices, column space and null space*), para la intuición del rank.
- Documentación de Hugging Face PEFT: conceptual guide *LoRA* y *Adapters*.
- Sebastian Raschka, *Practical Tips for Finetuning LLMs Using LoRA* e *Improving LoRA: Implementing Weight-Decomposed Low-Rank Adaptation (DoRA) from Scratch*.
- Opcional: Liu et al., *DoRA: Weight-Decomposed Low-Rank Adaptation* (abstract y figura 1).

## Preguntas de autoevaluación

1. ¿Por qué `B` se inicializa con ceros y `A` no?
2. ¿Cuántos trainable parameters tiene un LoRA de `r = 16` sobre una layer `2048 × 2048`?
3. ¿Qué hace el merging y por qué elimina la latencia extra?
4. ¿En qué situación aumentarías `r`? ¿Y en cuál preferirías el full fine-tuning?
5. ¿Qué papel cumple `lora_alpha` y por qué suele acompañar a `r`?
6. ¿LoRA reduce la memoria del forward pass en el entrenamiento? Explícalo.

## Preguntas del entrevistador

1. Explica en la pizarra por qué descomponer `ΔW = B · A` en LoRA reduce drásticamente la memoria del optimizador, qué papel cumple el factor de escala `α / r` en la estabilidad del entrenamiento y cómo eliges el rank `r` y los módulos objetivo (`q_proj`, `v_proj`, MLP) en la práctica.

## Entregable de la semana

Notebook resuelto y el gráfico accuracy × rank, con una frase sobre el punto de rendimientos decrecientes.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_18_exercicio.es.ipynb) · [`semana_18_exercicio.es.ipynb`](../notebooks/semana_18_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_18_gabarito.es.ipynb) · [`semana_18_gabarito.es.ipynb`](../notebooks/semana_18_gabarito.es.ipynb) |

[← Semana 17](/04-Phase-4-Fine-Tuning/docs/Semana-17-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 19 →](/04-Phase-4-Fine-Tuning/docs/Semana-19-Conceitos.es.md)
