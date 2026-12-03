# Semana 20 — QLoRA: 4-bit Quantization

**Fase 4: Parameter-Efficient Fine-Tuning (PEFT)** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender la quantization (representar los pesos con menos bits) y aplicar QLoRA: cargar el base model en 4-bit y entrenar LoRA adapters sobre él. Es la técnica que permite ajustar modelos de varios miles de millones de parámetros en una sola GPU común.

## Por qué esto importa para un AI Architect

La VRAM es el recurso más caro y más disputado de un proyecto de LLM. La quantization decide qué modelo cabe en qué hardware, tanto en el entrenamiento como en la inference, y el tradeoff entre bits y calidad es una decisión de costo que te toca justificar con mediciones.

## Conceptos

### 1. Qué es cuantizar

> **En palabras simples.** **Cuantizar** es guardar cada número del modelo con menos precisión, como redondear los precios a la unidad más cercana en lugar de anotar los centavos. En lugar de 16 o 32 bits por parámetro, se usan 8 o 4. El modelo ocupa una fracción de la memoria y pierde un poco de calidad, en general mucho menos de lo que uno imaginaría.

Mapear números de punto flotante de 32 o 16 bits a un conjunto pequeño de niveles. Con 4 bits hay solo `2⁴ = 16` valores posibles por peso. Se guarda el índice del nivel y, por bloque de pesos, las constantes para reconstruir el valor (`scale` y, a veces, `zero_point`).

Quantization uniforme (affine): `q = round(x / scale) + zero_point` y, de vuelta, `x̂ = (q − zero_point) · scale`. La diferencia `x − x̂` es el **quantization error**.

| Precisión | Bytes por parámetro | Modelo de 7B |
|---|---|---|
| fp32 | 4 | ~28 GB |
| fp16 / bf16 | 2 | ~14 GB |
| int8 | 1 | ~7 GB |
| 4-bit | ~0,5 | ~4 a 5 GB |

Granularidad: las constantes pueden ser por tensor, por canal o por bloque de pesos. Los bloques más pequeños se equivocan menos y gastan más en constantes.

> **En el mundo real.** En marzo de 2023, pocos días después de la filtración de los pesos de LLaMA, Georgi Gerganov publicó [**llama.cpp**](https://github.com/ggml-org/llama.cpp), que ejecutaba el modelo de 7 mil millones de parámetros cuantizado en 4 bits en una MacBook común, ocupando unos 4 GB. Hasta entonces, ejecutar un LLM exigía una GPU de servidor. Fue la quantization la que abrió el camino a los modelos locales, y el proyecto se convirtió en la base de herramientas como Ollama.

### 2. Uniform vs. NF4

> **En palabras simples.** La quantization **uniform** divide el rango de valores en escalones iguales. Pero los pesos de una red no se distribuyen de forma pareja: la mayoría está cerca de cero y pocos están en los extremos. **NF4** pone más escalones donde hay más valores, cerca del cero, y menos en los extremos. Con los mismos 4 bits, el error de redondeo es menor.

- **Uniform:** niveles igualmente espaciados entre el mínimo y el máximo. Un solo outlier estira el rango y desperdicia niveles en regiones donde casi no hay pesos.
- **NF4 (4-bit NormalFloat):** los pesos de las redes neuronales siguen aproximadamente una distribución normal centrada en cero. NF4 ubica los 16 niveles en los **quantiles** de esa distribución: más niveles cerca de cero, donde están casi todos los pesos. Cada nivel se usa con una frecuencia parecida, lo que es la asignación óptima en términos de información.

El notebook implementa las dos y muestra el error y el histograma de uso de los niveles.

> **En el mundo real.** [**NF4**](https://arxiv.org/abs/2305.14314) (*4-bit NormalFloat*) se propuso en el paper de QLoRA a partir de la observación de que los pesos de las redes preentrenadas siguen aproximadamente una distribución normal. En los experimentos de los autores, NF4 obtuvo mejores resultados que los formatos de 4 bits con escalones uniformes en todas las comparaciones. Es la opción `bnb_4bit_quant_type="nf4"` de la biblioteca `bitsandbytes`.

### 3. PTQ y QAT

> **En palabras simples.** Hay dos momentos para cuantizar. **PTQ** (*post-training quantization*) comprime un modelo ya entrenado: es rápido y no exige reentrenar. **QAT** (*quantization-aware training*) simula la compresión durante el entrenamiento, para que el modelo aprenda a convivir con ella: da mejores resultados con precisiones muy bajas, y cuesta un entrenamiento completo.

- **Post-Training Quantization (PTQ):** cuantiza un modelo ya entrenado. Puede usar un pequeño calibration set para elegir las constantes. Es el caso de bitsandbytes, GPTQ, AWQ y GGUF.
- **Quantization-Aware Training (QAT):** simula la quantization durante el entrenamiento para que el modelo aprenda a tolerarla. Mejor calidad, mucho más caro.

Lo que importa al final no es el error en cada peso, sino el error en la **salida** de la layer (`W x`). Métodos como GPTQ y AWQ minimizan ese error usando datos de calibración, y por eso conservan más calidad que el redondeo simple.

> **En el mundo real.** El paper de [Jacob et al.](https://arxiv.org/abs/1712.05877) (Google, 2018) introdujo el QAT usado en **TensorFlow Lite**, que permitió ejecutar modelos de visión como MobileNet en celulares usando solo aritmética de enteros de 8 bits, con una pérdida pequeña de accuracy. En los LLMs, el costo de reentrenar hizo predominar el PTQ: métodos como **GPTQ** y **AWQ** cuantizan un modelo de miles de millones de parámetros en pocas horas, usando una pequeña muestra de textos para la calibración.

### 4. Los tres ingredientes de QLoRA

> **En palabras simples.** **QLoRA** combina tres ideas para entrenar modelos grandes en GPUs modestas: guardar el modelo base en 4 bits con NF4; comprimir también las constantes de la propia quantization (**double quantization**); y usar la memoria común del equipo como reserva cuando la de la GPU llega al límite (**paged optimizers**). Sobre ese modelo comprimido y congelado se entrenan adaptadores LoRA con precisión normal.

1. **Base model en 4-bit NF4, frozen.** Los pesos cuantizados no reciben gradiente.
2. **Double quantization:** las propias constantes de escala se cuantizan, lo que ahorra unos 0,4 bits por parámetro.
3. **LoRA adapters con mayor precisión:** solo ellos se entrenan. En el forward, cada bloque se descuantiza al **compute dtype** (`bnb_4bit_compute_dtype`: fp16 o bf16), se multiplica y se suma a la salida del adapter.

El paper también introduce los paged optimizers para absorber los picos de memoria. El resultado reportado: una calidad equivalente a la del fine-tuning en 16 bits, con una fracción de la memoria.

El gradiente pasa **a través** de los pesos cuantizados (participan en el forward), pero solo se actualizan `A` y `B`. En cierto sentido, el adapter aprende también a compensar el quantization error del base model.

> **En el mundo real.** El paper ([Dettmers et al., 2023](https://arxiv.org/abs/2305.14314)) mostró el fine-tuning de un modelo de **65 mil millones** de parámetros en una sola GPU de 48 GB; el full fine-tuning en 16 bits exigiría más de 780 GB. El modelo resultante, **Guanaco**, entrenado en 24 horas, alcanzó el 99,3% del desempeño de ChatGPT en el benchmark Vicuna. El fine-tuning de modelos grandes dejó de ser exclusivo de quien tenía un clúster.

### 5. Configuración típica

> **En palabras simples.** La configuración habitual de QLoRA cabe en cuatro líneas: cargar en 4 bits, usar el formato NF4, activar la double quantization y hacer las cuentas en 16 bits (`bfloat16`). Este último punto importa: los pesos se guardan en 4 bits, pero cada cálculo se hace con más precisión, lo que mantiene estable el entrenamiento.

```python
bnb = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                         bnb_4bit_use_double_quant=True,
                         bnb_4bit_compute_dtype=torch.float16)
model = AutoModelForCausalLM.from_pretrained(MODEL, quantization_config=bnb, device_map={"": 0})
model = prepare_model_for_kbit_training(model)
model = get_peft_model(model, LoraConfig(...))
```

`prepare_model_for_kbit_training` congela el base model, convierte algunas layers (como las de normalization) a fp32 por estabilidad y activa el gradient checkpointing. `bitsandbytes` exige una GPU CUDA.

> **En el mundo real.** Los [números del paper](https://arxiv.org/abs/2305.14314) ayudan a entender cada línea. La **double quantization** ahorra en promedio unos 0,37 bits por parámetro, lo que parece poco y representa aproximadamente 3 GB en un modelo de 65 mil millones de parámetros. Es la diferencia entre caber y no caber en una GPU de 48 GB. Esta configuración (`BitsAndBytesConfig`) se reproduce casi sin cambios en los notebooks de fine-tuning de Colab.

### 6. Costos y cuidados

> **En palabras simples.** QLoRA ahorra memoria y cobra en otros puntos. El entrenamiento es más lento, porque los pesos se convierten en cada cálculo. La calidad del modelo base baja un poco. Y unir el adaptador al modelo base exige cuidado: se entrenó sobre la versión comprimida, y sumarlo a la versión de precisión completa da un resultado ligeramente distinto del que se evaluó.

- **Velocidad:** entrenar sobre una base cuantizada es **más lento** por step (hay dequantization en cada forward). Se gana memoria, no tiempo.
- **Memoria de entrenamiento ≠ memoria de los pesos:** las activations y los gradients crecen con el batch size y la sequence length. Combínalo con gradient checkpointing y gradient accumulation.
- **Merging:** fusionar un adapter directamente en una base de 4-bit degrada la calidad, porque la suma tiene que volver a cuantizarse. El camino recomendado: recargar la base en fp16, aplicar el adapter, `merge_and_unload()`, y luego cuantizar el modelo final al formato de serving.
- **Train/serve mismatch:** un adapter entrenado sobre la base en 4-bit y servido sobre la base en fp16 (o con otra quantization) se comporta de forma ligeramente distinta. Mídelo.

> **En el mundo real.** La documentación de las bibliotecas `peft` y `bitsandbytes` registra estas limitaciones, y los relatos de quienes entrenan confirman que un paso de entrenamiento en 4 bits suele ser bastante más lento que su equivalente en 16 bits en la misma GPU. De ahí la recomendación práctica: usar QLoRA cuando el modelo **no cabe** de otra forma; si cabe en 16 bits, el LoRA común entrena más rápido.

### 7. Quantization para inference

> **En palabras simples.** Cuantizar para **inference** es comprimir el modelo final para servirlo con menos memoria y, muchas veces, más velocidad. Hay varios formatos, cada uno ligado a un tipo de servidor: **GGUF** para CPU y computadoras personales, **AWQ** y **GPTQ** para GPU. El nivel de compresión se elige según el equipo y la pérdida de calidad aceptable.

| Formato | Ecosistema | Uso |
|---|---|---|
| **GGUF** | llama.cpp, Ollama, LM Studio | CPU y GPU; laptops y servidores pequeños |
| **AWQ**, **GPTQ** | vLLM, TGI | Servidores de GPU de alto rendimiento |
| **bitsandbytes** | `transformers` | Experimentación y QLoRA |
| **EXL2** | ExLlamaV2 | GPU única, bitrate flexible |

La nomenclatura GGUF (`Q4_K_M`, `Q5_K_M`, `Q8_0`) indica los bits y la variante: `K` son los esquemas mixtos que les dan más bits a las layers más sensibles; `S`/`M`/`L` indican el tamaño.

Reglas prácticas, que hay que confirmar en tu tarea:

- 8-bit es casi indistinguible de fp16.
- 4-bit conserva la mayor parte de la calidad y es el punto de equilibrio habitual.
- Por debajo de 4 bits la caída se acelera.
- **Un modelo más grande en 4-bit suele superar a un modelo más pequeño en fp16 con la misma memoria.**
- Las tareas de razonamiento largo, matemáticas y structured output son más sensibles que la conversación.

La quantization siempre reduce la memoria; la latencia solo mejora si el hardware y el runtime tienen kernels optimizados para el formato.

> **En el mundo real.** [**Ollama**](https://github.com/ollama/ollama), la herramienta más popular para ejecutar LLMs localmente, distribuye por defecto versiones en 4 bits en formato GGUF: al descargar un modelo de 7 u 8 mil millones de parámetros, el archivo pesa unos 4 a 5 GB en lugar de los 15 GB originales. Los sufijos en el nombre de los archivos, como `Q4_K_M` o `Q8_0`, indican el nivel de compresión elegido.

### 8. Cómo evaluar el impacto

> **En palabras simples.** El efecto de la quantization solo se conoce midiendo. Se compara el modelo original con el cuantizado en las mismas tareas: la perplexity, la accuracy en tu tarea, el consumo de memoria y la velocidad. En general, 8 bits casi no cambian nada, 4 bits cuestan poco, y por debajo de eso la calidad cae rápido. Pero depende del modelo y de la tarea.

La perplexity sobre un texto de referencia es el filtro inicial; la decisión sale de las métricas de la tarea (Semana 21) medidas en el modelo cuantizado que **se va a servir**, no en el modelo de entrenamiento.

> **En el mundo real.** El estudio [*The Case for 4-bit Precision*](https://arxiv.org/abs/2212.09720) (Dettmers y Zettlemoyer, 2022) ejecutó más de 35 mil experimentos con varias familias de modelos y concluyó que, para un presupuesto fijo de memoria, **4 bits** es casi siempre el punto óptimo: conviene más usar un modelo más grande en 4 bits que uno más pequeño en 8 o 16. Es la regla que orienta la elección de modelos para hardware limitado.

## Errores comunes

- Esperar que QLoRA acelere el entrenamiento.
- Fusionar el adapter en la base de 4-bit.
- Evaluar en fp16 y servir en 4-bit sin medir la diferencia.
- Olvidar `prepare_model_for_kbit_training`.
- Un `bnb_4bit_compute_dtype` en fp32 sin necesidad (lento) o en bf16 en una GPU sin soporte.
- Comparar quantizations por la perplexity e ignorar la métrica de la tarea.

## Lecturas y videos (fin de semana)

- Dettmers et al., *QLoRA: Efficient Finetuning of Quantized LLMs* (2023): Sections 1 a 3.
- Documentación de `transformers`: *Quantization* → *bitsandbytes*, y la visión general que compara los métodos.
- Blog de Hugging Face: *Making LLMs even more accessible with bitsandbytes, 4-bit quantization and QLoRA*.
- Maarten Grootendorst, *A Visual Guide to Quantization*.
- Frantar et al., *GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers* y Lin et al., *AWQ: Activation-aware Weight Quantization* (abstracts).
- Documentación de llama.cpp: la tabla de quantization types de GGUF.
- Opcional: Jacob et al., *Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference* (la referencia clásica de affine quantization y QAT).

## Preguntas de autoevaluación

1. ¿Por qué NF4 se equivoca menos que la uniform quantization con los pesos de las redes neuronales?
2. En QLoRA, ¿qué se entrena y con qué precisión? ¿Qué es el compute dtype?
3. ¿Por qué no se recomienda fusionar el adapter directamente en la base de 4-bit?
4. ¿Un modelo de 13B cabe en una GPU de 16 GB para inference? ¿Con qué precisión?
5. ¿Cuál es la diferencia entre PTQ y QAT?
6. Con 12 GB de VRAM, ¿elegirías un modelo de 7B en fp16 o uno de 13B en 4-bit? ¿Cómo decidirías?

## Preguntas del entrevistador

1. Necesitas hacer el fine-tuning de un modelo de 7B a 14B parámetros en una sola GPU de 16 GB o 24 GB sin degradar la calidad. ¿Cómo funciona en QLoRA la quantization NF4 con double quantization y paged optimizers, y cuándo el ahorro de memoria trae una pérdida de precisión inaceptable?

## Entregable de la semana

Notebook resuelto y una tabla en `docs/`: memoria y accuracy de la tarea para la base fp32 + LoRA (Semana 19) y la base 4-bit + LoRA.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_20_exercicio.es.ipynb) · [`semana_20_exercicio.es.ipynb`](../notebooks/semana_20_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_20_gabarito.es.ipynb) · [`semana_20_gabarito.es.ipynb`](../notebooks/semana_20_gabarito.es.ipynb) |

[← Semana 19](/04-Phase-4-Fine-Tuning/docs/Semana-19-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 21 →](/04-Phase-4-Fine-Tuning/docs/Semana-21-Conceitos.es.md)
