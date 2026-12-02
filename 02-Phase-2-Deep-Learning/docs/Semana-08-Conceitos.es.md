# Semana 8 — Construyendo un Mini-GPT

**Fase 2: Deep Learning y el Ecosistema Hugging Face** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Juntar las piezas de las Semanas 6 y 7 en un Transformer decoder completo (un GPT en miniatura), entrenarlo y generar texto. Después de esta semana, la arquitectura de un Llama o un Qwen deja de ser una black box: cambia la escala, no la estructura.

## Por qué esto importa para un AI Architect

Leer un `config.json` (`hidden_size`, `num_hidden_layers`, `num_attention_heads`, `intermediate_size`, `max_position_embeddings`, `vocab_size`) y estimar parámetros, memoria y costo es rutina para quien elige modelos. Y saber dónde están las matrices de cada block es requisito previo para LoRA, quantization y para entender qué optimiza un inference server.

## Conceptos

### 1. El Transformer block

> **En palabras simples.** El **Transformer block** es la unidad que se repite para formar el modelo. Cada bloque hace dos cosas seguidas: primero las palabras intercambian información entre sí (attention), después cada palabra procesa lo que recibió (MLP). Un modelo de lenguaje es una pila de decenas de estos bloques idénticos; en cada piso, la representación del texto se refina un poco más.

Cada block tiene dos sublayers, cada una envuelta en una residual connection:

```
x = x + Attention(Norm(x))      # comunicación entre tokens
x = x + MLP(Norm(x))            # procesamiento de cada token
```

- **Attention** mueve información entre posiciones.
- **MLP (feed-forward network, FFN)** procesa cada posición por separado: expande a `4·d` (`intermediate_size`), aplica `GELU` y vuelve a `d`. Ahí está la mayor parte de los parámetros y, según la investigación en interpretability, buena parte del conocimiento factual queda guardada ahí.

> **En el mundo real.** **GPT-2 small** apila 12 bloques; [**GPT-3**](https://arxiv.org/abs/2005.14165) (2020), 96 bloques, con 175 mil millones de parámetros. La estructura de cada bloque es esencialmente la misma en ambos. La diferencia de capacidad entre un modelo que completa frases y uno que escribe ensayos vino de repetir más veces el mismo bloque, hacerlo más ancho y entrenarlo con más datos, no de una arquitectura nueva.

### 2. Residual connections y el residual stream

> **En palabras simples.** Una **residual connection** es un atajo: la entrada de cada etapa se suma a su salida, de modo que la información original nunca se pierde, aunque la etapa haga poco. Puedes imaginar una cinta transportadora que atraviesa toda la fábrica; cada estación toma lo que necesita de la cinta y devuelve su contribución. Esa cinta es el **residual stream**, y es lo que permite entrenar redes muy profundas.

`x + f(x)` crea un camino directo para el gradiente desde la salida hasta la entrada. Sin esto, las redes con decenas de layers no entrenan (vanishing gradient, Semana 3).

Una forma útil de pensarlo: existe un **residual stream** de dimensión `d` que atraviesa todo el modelo. Cada sublayer **lee** de él, calcula algo y **escribe** de vuelta sumando. El token embedding es la primera escritura; el LM head lee el resultado final. Esto explica por qué técnicas como LoRA funcionan sumando pequeñas actualizaciones y por qué se pueden inspeccionar los hidden states de layers intermedias.

> **En el mundo real.** La técnica [**logit lens**](https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens) (2020) explota esa cinta: aplicando la última etapa de GPT-2 al contenido de capas intermedias, se puede leer la "apuesta parcial" del modelo en cada piso. Lo que se observa es la predicción formándose poco a poco: en las primeras capas, una apuesta vaga; en las últimas, la palabra final. Solo es posible porque todas las capas escriben en el mismo espacio compartido. La técnica es la base de buena parte de la investigación en interpretabilidad.

### 3. Normalization

> **En palabras simples.** La **normalization** es un regulador de volumen puesto entre las etapas. Sin él, los números podrían crecer o encogerse sin control de capa en capa, y el entrenamiento se volvería inestable. La `LayerNorm` reajusta los valores de cada palabra a un rango estándar antes de entregarlos a la etapa siguiente.

`LayerNorm` normaliza cada vector a media 0 y varianza 1, con ganancia y bias aprendidos. A diferencia de `BatchNorm`, no depende del batch, lo que es esencial para secuencias de tamaños variables.

- **Post-norm** (paper original): `x = Norm(x + f(x))`. Inestable en redes profundas; exige un warmup cuidadoso.
- **Pre-norm** (de GPT-2 en adelante): `x = x + f(Norm(x))`. El residual stream nunca se normaliza directamente; entrenamiento más estable. Es el estándar.
- **RMSNorm** (Llama, Qwen, Gemma): solo divide por la root mean square, sin centrar. Más barato e igual de eficaz.

> **En el mundo real.** **GPT-2** cambió la posición de la normalización respecto del Transformer original: pasó a aplicarla **antes** de cada subcapa (**pre-norm**), lo que hizo más estable el entrenamiento de modelos profundos y se volvió estándar. La familia **Llama** fue más allá y cambió la `LayerNorm` por [**RMSNorm**](https://arxiv.org/abs/1910.07467), una versión simplificada que hace menos cuentas con el mismo efecto práctico. Son detalles pequeños que aparecen en cualquier `config.json` actual.

### 4. El modelo completo

> **En palabras simples.** El recorrido completo de un texto dentro del modelo: los tokens se convierten en vectores (embedding), reciben el sello de posición, atraviesan la pila de bloques y, al final, una última etapa (el **LM head**) convierte el resultado en un puntaje para cada token del vocabulario. El puntaje más alto indica la continuación más probable.

```
token IDs → token embedding (+ position) → [Block] × N → final Norm → LM head (Linear d → V) → logits
```

El **LM head** suele compartir pesos con la embedding table (**weight tying**): la misma matriz `V × d` que convierte un token en vector se usa, transpuesta, para convertir un vector en logits. Ahorra `V·d` parámetros, que en modelos pequeños son una fracción grande.

> **En el mundo real.** En **GPT-2**, la tabla que convierte tokens en vectores a la entrada es la misma que se usa, al revés, para convertir vectores en tokens a la salida. Ese reaprovechamiento, llamado **weight tying** ([Press y Wolf, 2017](https://arxiv.org/abs/1608.05859)), ahorra 38,6 millones de parámetros en el modelo de 124 millones y mejora la calidad. Es una de las razones por las que los modelos pequeños pueden tener vocabularios grandes.

### 5. Contar parámetros

> **En palabras simples.** El tamaño de un modelo es el número de **parámetros**, los valores que se ajustan en el entrenamiento. Se puede estimar con tres datos: el ancho de los vectores, el número de bloques y el tamaño del vocabulario. La cuenta muestra dónde está el peso: duplicar el ancho cuadruplica los parámetros; duplicar el número de bloques solo los duplica. Con el total, se estima cuánta memoria exige el modelo.

Para una dimensión `d`, `N` layers y un vocabulario `V` (ignorando bias y normas):

- Embeddings: `V · d` (una vez, con weight tying)
- Por block: attention `≈ 4d²` (Q, K, V, O) + MLP `≈ 8d²` (`d → 4d → d`) = `≈ 12d²`
- Total `≈ V·d + 12·N·d²`

GPT-2 small: `d=768, N=12, V=50257` → 38,6M + 85M ≈ 124M. Coincide.

La fórmula supone `intermediate_size = 4d`. Los modelos recientes varían: usan una activation con gate (SwiGLU, tres matrices en el MLP) y un `intermediate_size` distinto. Revísalo en el `config.json`. La regla general sigue valiendo: los parámetros crecen **linealmente con `N`** y **cuadráticamente con `d`**.

Memoria de los pesos: `parámetros × bytes por parámetro` (4 en fp32, 2 en fp16, cerca de 0,5 en 4-bit).

> **En el mundo real.** Cuando OpenAI lanzó **GPT-2**, el modelo más pequeño se anunció con 117 millones de parámetros. La cuenta estaba mal: el número real es **124 millones**, y la propia OpenAI [corrigió la información](https://github.com/openai/gpt-2) después. La fórmula de esta semana (`V·d + 12·N·d²`, con 50.257 tokens, ancho 768 y 12 bloques) da 124 millones. Es un buen ejemplo de por qué conviene saber hacer la cuenta en lugar de confiar en el número del anuncio.

### 6. Hyperparameters y lo que cuesta cada uno

> **En palabras simples.** Los **hyperparameters** de arquitectura son las medidas del modelo, definidas antes del entrenamiento: el ancho de los vectores, el número de bloques, el número de heads y el tamaño máximo del texto. Cada una compra un tipo de capacidad y cobra un precio distinto en memoria y en tiempo. Elegir un modelo es, en buena parte, leer esas medidas.

| Hyperparameter | Efecto | Costo |
|---|---|---|
| `n_embd` / `hidden_size` (d) | Capacidad por token | Los parámetros crecen con `d²` |
| `n_layer` | Profundidad del procesamiento | Lineal en parámetros y en tiempo |
| `n_head` | Diversidad de relaciones | Casi gratis |
| `block_size` / context length | Cuánto ve el modelo | La memoria de attention crece con `T²` |
| `vocab_size` | Granularidad de los tokens | `V·d` parámetros; softmax más caro |

> **En el mundo real.** La familia [**GPT-2**](https://github.com/openai/gpt-2) se publicó en cuatro tamaños, variando solo estas medidas: *small* (12 bloques, ancho 768, 124 millones de parámetros), *medium* (24 bloques, 1.024, 355 millones), *large* (36 bloques, 1.280, 774 millones) y *XL* (48 bloques, 1.600, 1,5 mil millones). Misma arquitectura, mismo código, mismos datos. La calidad del texto generado mejora de forma visible en cada escalón.

### 7. Variantes que encontrarás en los modelos actuales

> **En palabras simples.** La receta del Transformer de 2017 fue recibiendo ajustes. Los modelos actuales cambiaron algunas piezas por versiones más eficientes: otra forma de marcar posiciones (**RoPE**), otra función de activación (**SwiGLU**), otra normalización (**RMSNorm**) y una attention que reaprovecha parte de las cuentas (**Grouped-Query Attention**). El diseño general, una pila de bloques alrededor de una cinta, sigue siendo el mismo.

- **RoPE** en lugar de learned positions (Semana 7).
- **SwiGLU** en lugar de `GELU` en el MLP.
- **Grouped-Query Attention (GQA):** varias query heads comparten las mismas key/value heads, lo que reduce el tamaño del KV cache.
- **Flash Attention:** implementación que evita materializar la attention matrix entera; la misma matemática, mucha menos memoria.

La estructura de blocks con residual stream es la misma en todos.

> **En el mundo real.** **Llama 2** ([Meta, 2023](https://arxiv.org/abs/2307.09288)) y [**Mistral 7B**](https://arxiv.org/abs/2310.06825) (2023) adoptan este conjunto: pre-norm con RMSNorm, SwiGLU y RoPE; Mistral 7B y las versiones más grandes de Llama usan además Grouped-Query Attention, que reduce la memoria gastada durante la generación. Al abrir el `config.json` de casi cualquier modelo abierto lanzado desde entonces, encuentras las mismas elecciones. Conocer este "paquete estándar" permite leer un modelo nuevo en minutos.

### 8. Detalles de entrenamiento que marcan la diferencia

> **En palabras simples.** Entrenar un Transformer exige algunos cuidados además del loop básico: empezar con pasos pequeños e ir aumentándolos (**warmup**), reducir el paso poco a poco hasta el final (**decay**), impedir pasos exageradamente grandes (**gradient clipping**) y sortear los valores iniciales en una escala adecuada. Sin ellos, es común que el entrenamiento se descontrole en los primeros minutos.

- **Initialization:** pesos con desviación 0,02. Con weight tying e inicialización estándar `N(0, 1)`, los logits iniciales quedan enormes y la loss empieza en decenas en lugar de `ln(V)`. Es el sanity check de la Semana 5 en acción.
- **Gradient clipping** (`clip_grad_norm_`, norma máxima 1,0): evita que un batch malo destruya el modelo.
- **AdamW** con weight decay y, en entrenamientos largos, **warmup** seguido de cosine decay.
- **Train vs. validation loss:** con un corpus pequeño, el mini-GPT memoriza rápido; la validation loss muestra cuándo.

> **En el mundo real.** El paper de **GPT-3** ([Brown et al., 2020](https://arxiv.org/abs/2005.14165)) enumera la receta usada en todos los tamaños del modelo: optimizador Adam, gradient clipping con norma máxima 1,0, warmup al inicio y decaimiento de la learning rate en forma de coseno, además de weight decay. Son prácticamente los mismos elementos que configuras en el notebook de esta semana y, más adelante, en el fine-tuning. La receta cambió muy poco desde entonces.

### 9. Generation

> **En palabras simples.** El modelo solo ve una ventana limitada de texto, la **context window**. Todo lo que queda fuera de ella simplemente no existe para él. En una conversación larga, los primeros mensajes salen de la ventana y se olvidan, salvo que el sistema los resuma o los vuelva a buscar. El tamaño de esa ventana es una de las especificaciones más importantes de un modelo.

El modelo solo ve los últimos `block_size` tokens: `idx[:, -block_size:]`. Lo que queda atrás se olvida. En los LLMs reales, superar la context window da error o un truncamiento silencioso, según el servidor.

Sin KV cache (como en el notebook), cada token nuevo vuelve a procesar la secuencia entera: generar `n` tokens cuesta `O(n²)` forwards de token. El cache lo resuelve (Semana 23).

> **En el mundo real.** **GPT-2** ve 1.024 tokens. El modelo de ChatGPT en su lanzamiento, GPT-3.5, trabajaba con unos 4 mil tokens, algo así como seis páginas de texto. Los modelos actuales ofrecen de 128 mil a más de un millón. Ese crecimiento cambió lo que se puede construir: de "responder una pregunta corta" a "analizar un contrato entero". Pero el costo crece a la par, y por eso RAG (Fase 3) sigue siendo necesario.

### 10. Encoder, decoder, encoder-decoder

> **En palabras simples.** Hay tres familias de Transformer. El **encoder** lee el texto entero, mirando hacia ambos lados, y produce una representación: sirve para clasificar y para buscar. El **decoder** lee solo hacia atrás y escribe la continuación: sirve para generar. El **encoder-decoder** combina los dos: un lado lee y el otro escribe, como en la traducción. La elección depende de si necesitas entender o producir texto.

| Familia | Mask | Objetivo de pre-training | Ejemplos | Uso |
|---|---|---|---|---|
| Encoder-only | Bidireccional | Masked language modeling (MLM) | BERT, RoBERTa, modelos de embedding | Clasificación, retrieval, reranking, NER |
| Decoder-only | Causal | Next-token prediction | GPT, Llama, Qwen, Gemma, Mistral | Generación; hoy, casi todo |
| Encoder-decoder | Ambas + cross-attention | Denoising / seq2seq | T5, BART | Traducción, resumen |

El decoder-only se impuso porque una única arquitectura y un único objetivo escalan bien y cubren cualquier tarea formulada como texto. Los encoders siguen siendo la elección correcta cuando se quiere un vector o una clase, a un costo mucho menor.

> **En el mundo real.** En octubre de 2019, **Google** [anunció que había empezado a usar **BERT**](https://blog.google/products-and-platforms/products/search/search-language-understanding-bert/), un encoder, para interpretar las búsquedas, y que el cambio afectaba a cerca de 1 de cada 10 consultas en inglés en EE. UU. El ejemplo divulgado: en *"2019 brazil traveler to usa need a visa"*, el sistema anterior ignoraba la palabra *to* y devolvía resultados sobre estadounidenses que viajaban a Brasil; con BERT, pasó a entender la dirección del viaje.

### 11. Scaling

> **En palabras simples.** **Scaling** es la observación de que los modelos de lenguaje mejoran de forma predecible cuando se aumentan, juntos, tres recursos: el tamaño del modelo, la cantidad de datos y la potencia de cómputo. No basta con aumentar uno solo. Un modelo enorme con pocos datos es un desperdicio; hay una proporción correcta entre los tres.

En la práctica: más parámetros, más datos y más compute mejoran la loss de forma predecible (**scaling laws**). Para un arquitecto, la consecuencia es saber que modelos más pequeños, bien ajustados a una tarea acotada (Fase 4), muchas veces igualan a modelos grandes genéricos en esa tarea, por una fracción del costo.

> **En el mundo real.** El paper **Chinchilla** ([Hoffmann et al., DeepMind, 2022](https://arxiv.org/abs/2203.15556)) puso a prueba esa proporción. Con el mismo presupuesto de cómputo del modelo Gopher, de 280 mil millones de parámetros, entrenó un modelo cuatro veces más pequeño (70 mil millones) con cuatro veces más datos (1,4 billones de tokens). El modelo más pequeño ganó en prácticamente todas las evaluaciones. La conclusión cambió la práctica de la industria: muchos modelos grandes de la época estaban subentrenados.

## Errores comunes

- Loss inicial muy por encima de `ln(V)`: initialization o weight tying.
- Olvidar recortar el contexto a `block_size` en la generación (error de índice en el position embedding).
- Estimar la memoria solo por los pesos, ignorando las activations y el KV cache.
- Suponer `intermediate_size = 4d` sin revisar el `config.json`.
- Comparar el "tamaño" de los modelos solo por el número de parámetros, ignorando el context length y el vocabulario.

## Lecturas y videos (fin de semana)

- Andrej Karpathy, *Let's build GPT: from scratch, in code, spelled out* (segunda mitad) y el repositorio `nanoGPT`.
- Jay Alammar, *The Illustrated GPT-2*.
- 3Blue1Brown, *Neural Networks*, Chapter 7 (*How might LLMs store facts*), sobre el papel del MLP.
- Elhage et al., *A Mathematical Framework for Transformer Circuits* (sección sobre el residual stream), para la visión de lectura y escritura.
- Radford et al., *Language Models are Unsupervised Multitask Learners* (GPT-2 paper), Section 2.
- Opcional: Touvron et al., *LLaMA: Open and Efficient Foundation Language Models*, Section 2 (pre-norm, SwiGLU, RoPE).

## Preguntas de autoevaluación

1. ¿Qué sublayer intercambia información entre tokens y cuál no?
2. ¿Qué pasa con el entrenamiento si eliminas las residual connections de un modelo de 12 layers?
3. Estima los parámetros de un modelo con `d=2048`, `N=24`, `V=32000`. ¿Cuánto ocupa en fp16?
4. ¿Por qué un embedding model suele ser un encoder y un chatbot un decoder?
5. ¿Qué es el weight tying y por qué afecta a la loss inicial?
6. ¿Cuál es la diferencia entre pre-norm y post-norm?

## Preguntas del entrevistador

1. Al analizar un Transformer decoder en producción, ¿qué mecanismos (residual connections, LayerNorm previa a la atención y weight tying) evitan el colapso de los gradientes y reducen el tamaño del modelo? ¿Cómo afectan el tamaño de la ventana de contexto y el número de heads al presupuesto de VRAM?

## Entregable de la semana

Notebook resuelto, la loss curve y una muestra de texto de tu mini-GPT comparada con la del bigram de la Semana 6.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_08_exercicio.es.ipynb) · [`semana_08_exercicio.es.ipynb`](../notebooks/semana_08_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/02-Phase-2-Deep-Learning/notebooks/semana_08_gabarito.es.ipynb) · [`semana_08_gabarito.es.ipynb`](../notebooks/semana_08_gabarito.es.ipynb) |

[← Semana 7](/02-Phase-2-Deep-Learning/docs/Semana-07-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 9 →](/02-Phase-2-Deep-Learning/docs/Semana-09-Conceitos.es.md)
