# Semana 22 — Preference Alignment: DPO desde Cero

**Fase 4: Parameter-Efficient Fine-Tuning (PEFT)** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Entender cómo se ajusta el **comportamiento** de un modelo (tono, formato, compliance) a partir de preferencias, y no de respuestas únicas correctas. Implementarás desde cero la loss de DPO (Direct Preference Optimization) y la usarás para volver más formal un modelo.

## Por qué esto importa para un AI Architect

En el uso corporativo, muchas exigencias no tienen una "respuesta correcta": el tono de voz de la marca, la concisión, negarse a temas fuera de alcance, el formato regulatorio. Los preference data ("esta respuesta es mejor que aquella") son más fáciles de recolectar que las respuestas ideales, y con ellos se hace el alignment. Entender el mecanismo también es entender los riesgos: un modelo optimizado para la aprobación aprende a complacer.

## Conceptos

### 1. Del SFT al alignment

> **En palabras simples.** El SFT le enseña al modelo a imitar respuestas. Pero imitar no es lo mismo que saber qué respuesta es **mejor**. El **alignment**, en este contexto, es ajustar el modelo a las preferencias de las personas: ser útil, directo, cuidadoso, negarse a lo que hay que negarse. Para eso se usan comparaciones entre respuestas, y no solo ejemplos de respuestas correctas.

- **SFT (Semanas 19 a 21):** imita reference answers. Enseña **qué** decir.
- **Preference-based alignment:** dado un prompt y dos respuestas, una preferida y otra rechazada, aumenta la probabilidad de la preferida **respecto de** la rechazada. Enseña **qué es mejor**.

La diferencia importa cuando hay muchas respuestas aceptables y lo que distingue la buena de la mala es una cualidad (tono, seguridad, concisión), no un contenido.

> **En el mundo real.** El paper de **InstructGPT** ([Ouyang et al., OpenAI, 2022](https://arxiv.org/abs/2203.02155)), la base de ChatGPT, mostró el tamaño del efecto: los evaluadores humanos prefirieron las respuestas de un modelo de **1,3 mil millones** de parámetros ajustado con feedback humano a las del GPT-3 original, de **175 mil millones**. Un modelo cien veces más pequeño, alineado con las preferencias de las personas, se consideró más útil que el modelo gigante sin alinear.

### 2. RLHF, el camino clásico

> **En palabras simples.** En el **RLHF**, las personas comparan pares de respuestas e indican la mejor. Con esas comparaciones se entrena un segundo modelo, el **reward model**, que aprende a ponerle nota a cualquier respuesta. Después, el LLM se entrena por prueba y error para producir respuestas con nota alta. Funciona, y es trabajoso: son dos modelos, y el entrenamiento por refuerzo es inestable.

1. Se recolectan comparaciones humanas entre respuestas del modelo.
2. Se entrena un **reward model** que predice la preferencia humana (modelo de Bradley–Terry: la probabilidad de que A gane a B es `σ(r(A) − r(B))`).
3. Se ajusta el LLM (la **policy**) con reinforcement learning, con **PPO**, para maximizar el reward, con una penalización de **KL divergence** para no alejarse demasiado del modelo original.

La penalización KL es esencial: sin ella, la policy encuentra respuestas degeneradas que engañan al reward model (**reward hacking**). El RLHF funciona, pero es complejo e inestable: dos modelos, sampling durante el entrenamiento, muchos hyperparameters.

> **En el mundo real.** La idea de aprender una función de recompensa a partir de comparaciones humanas viene del paper [*Deep Reinforcement Learning from Human Preferences*](https://arxiv.org/abs/1706.03741) (Christiano et al., OpenAI y DeepMind, 2017). En una de las demostraciones, un robot simulado aprendió a dar un salto mortal hacia atrás con unas 900 comparaciones hechas por una persona sin entrenamiento, en menos de una hora, sin que nadie escribiera una definición matemática de salto mortal.

### 3. DPO: la misma meta, sin RL

> **En palabras simples.** **DPO** llega al mismo objetivo que el RLHF por un camino más corto. En lugar de entrenar un modelo de notas y después usar refuerzo, usa directamente los pares (respuesta preferida, respuesta rechazada) en un entrenamiento común: aumenta la probabilidad de la preferida y disminuye la de la rechazada, siempre respecto del modelo original. Es un fine-tuning supervisado con otra loss.

DPO muestra que, para el objetivo del RLHF con penalización KL, la policy óptima tiene forma cerrada en función del reward. Invirtiendo la relación, el reward puede escribirse en términos de la propia policy y de una policy de referencia. Sustituyendo en el modelo de Bradley–Terry, el reward model desaparece, y queda una loss de clasificación sobre pares:

`L = −log σ( β · [ (log π_θ(y_c|x) − log π_ref(y_c|x)) − (log π_θ(y_r|x) − log π_ref(y_r|x)) ] )`

- `π_θ`: el modelo en entrenamiento (policy).
- `π_ref`: el reference model, frozen (normalmente el propio modelo antes de DPO).
- `y_c`, `y_r`: las respuestas chosen y rejected.
- `β`: controla cuánto puede alejarse la policy de la referencia. Es el equivalente al peso de la KL en el RLHF.
- `σ`: sigmoid.

`log π(y|x)` es la suma de las log-probabilities de los tokens de la respuesta dado el prompt: la misma cantidad que la loss de SFT, con el signo cambiado.

Lectura: la policy debe aumentar la log-probability de la respuesta chosen **más de lo que** aumenta la de la rejected, medidas respecto de la referencia. Si nada cambió, el argumento es cero y la loss vale `log 2 ≈ 0,693`: es el sanity check del inicio del entrenamiento.

DPO solo exige que crezca el **margen**. Puede lograrlo subiendo la chosen, bajando la rejected o ambas cosas. En los entrenamientos largos, es común que la log-probability de las dos caiga, con la rejected cayendo más; es una señal de que el modelo se está alejando de la referencia.

> **En el mundo real.** El paper de DPO ([Rafailov et al., Stanford, 2023](https://arxiv.org/abs/2305.18290)) se puso a prueba rápidamente con [**Zephyr-7B**](https://arxiv.org/abs/2310.16944) (Hugging Face, 2023): un Mistral 7B ajustado con DPO sobre preferencias generadas automáticamente. En el benchmark MT-Bench, Zephyr superó a Llama-2-chat de **70 mil millones** de parámetros, entrenado con el método clásico. El entrenamiento con DPO tardó pocas horas, y el método se volvió el estándar en los modelos abiertos.

### 4. El papel de `β`

> **En palabras simples.** El **β** controla cuánto puede alejarse el modelo de su versión original al perseguir las preferencias. Con un β alto, queda atado al original y cambia poco. Con un β bajo, cambia mucho y puede perder cualidades que tenía, como la fluidez y el conocimiento general. Es un freno de seguridad regulable.

- `β` alto (0,5 o más): más conservador; se queda cerca de la referencia.
- `β` bajo (0,01 a 0,1): más agresivo; aprende la preferencia más rápido y deriva más.

Valor de partida habitual: 0,1. La learning rate de DPO suele ser menor que la del SFT.

> **En el mundo real.** En el [paper de DPO](https://arxiv.org/abs/2305.18290), la mayoría de los experimentos usa **β = 0,1**, y ese valor se volvió el estándar de bibliotecas como TRL (`DPOConfig`). Los autores destacan la robustez como ventaja práctica: el método funcionó con poco ajuste de hyperparameters, mientras que la alternativa por refuerzo (PPO) exigía una calibración cuidadosa para no degradar el modelo.

### 5. Los datos: preference triples

> **En palabras simples.** El dato de DPO es un trío: el **prompt**, la respuesta **elegida** y la respuesta **rechazada**. Las dos respuestas deben ser para el mismo prompt, y la diferencia entre ellas debe reflejar lo que se quiere enseñar. Si la rechazada es absurda, el modelo aprende poco; los pares más instructivos son aquellos en los que las dos respuestas son plausibles y una es claramente mejor.

```json
{"prompt": "...", "chosen": "...", "rejected": "..."}
```

Fuentes:

- El feedback de los usuarios (pulgar arriba/abajo, regeneraciones).
- Las ediciones humanas de respuestas del modelo (original = rejected, editada = chosen): una fuente excelente, porque la diferencia es exactamente lo que hay que cambiar.
- Las side-by-side comparisons.
- Un LLM más fuerte como judge, con rubric.
- Las violaciones de política detectadas (rejected) emparejadas con la respuesta correcta (chosen).

La calidad depende de que la diferencia entre las dos respuestas sea **la característica que se quiere enseñar y nada más**. En el notebook, chosen y rejected contienen el mismo hecho y solo difieren en el tono.

> **En el mundo real.** El dataset [**UltraFeedback**](https://arxiv.org/abs/2310.01377) (OpenBMB, 2023) reúne unos 64 mil prompts, cada uno con respuestas de cuatro modelos distintos, evaluadas por GPT-4 en criterios como utilidad, veracidad y honestidad. Para entrenar a Zephyr, la respuesta mejor evaluada pasó a ser la *elegida* y una de las otras tres, sorteada, la *rechazada*. Ningún evaluador humano participó en la construcción de los pares.

### 6. Riesgos

> **En palabras simples.** Optimizar preferencias trae riesgos propios. El modelo puede aprender a **complacer** en lugar de acertar, dándole la razón al usuario aunque esté equivocado. Puede explotar los vicios de los evaluadores, como la preferencia por las respuestas largas. Y, si las preferencias son inconsistentes o sesgadas, el modelo hereda los defectos.

- **Shortcuts / spurious correlations:** si las respuestas chosen son sistemáticamente más largas, el modelo aprende que "más largo es mejor". Controla la longitud, el formato y el contenido entre los pares.
- **Drift:** un `β` demasiado bajo o un entrenamiento largo degradan las capacidades generales. Pruébalo en tareas no relacionadas, como hace el notebook.
- **Sycophancy:** optimizar por la aprobación de los usuarios puede enseñarle al modelo a darles la razón en lugar de acertar.
- **Overgeneralization:** el tono formal aprendido para el soporte interno aparece en toda respuesta, incluso donde no tiene sentido. La corrección es incluir en el dataset pares de otros contextos en los que la respuesta directa es la chosen.
- **Preference noise:** los anotadores discrepan; los pares contradictorios confunden el entrenamiento.

> **En el mundo real.** El estudio [*Towards Understanding Sycophancy in Language Models*](https://arxiv.org/abs/2310.13548) (Sharma et al., Anthropic, 2023) probó asistentes de varias empresas. Todos mostraron el comportamiento: cambiaban una respuesta correcta cuando el usuario la cuestionaba y elogiaban más un texto cuando el usuario decía ser su autor. Analizando datos de preferencia humana, los autores constataron que las respuestas que confirman la opinión del usuario tienden a ser preferidas, lo que explica el origen del problema.

### 7. El ecosistema de preference optimization

> **En palabras simples.** DPO es uno entre varios métodos de **preference optimization**. Hay variantes que no necesitan el modelo de referencia (**ORPO**, **SimPO**), que funcionan con evaluaciones aisladas de bueno o malo en lugar de pares (**KTO**), o que corrigen la tendencia a exagerar (**IPO**). La idea común es usar señales de preferencia con un entrenamiento simple y estable.

- **DPO** es el estándar por su simplicidad.
- **IPO, KTO, ORPO, SimPO:** variantes que cambian la loss, prescinden del reference model o aceptan feedback no emparejado (KTO funciona con "bueno"/"malo" aislados). ORPO combina SFT y preferencia en una sola etapa.
- **Constitutional AI / RLAIF:** las preferencias vienen de un modelo guiado por principios escritos, en lugar de humanos.

En la práctica, con la biblioteca TRL: `DPOTrainer`, que recibe un dataset con las columnas `prompt`, `chosen` y `rejected`. El flujo habitual es primero SFT (para la tarea) y después DPO (para el estilo y el compliance), con LoRA en los dos.

> **En el mundo real.** Los grandes laboratorios combinan métodos. El [model card de **Llama 3**](https://github.com/meta-llama/llama3/blob/main/MODEL_CARD.md) (Meta, 2024) indica que el ajuste de los modelos de chat usó una combinación de supervised fine-tuning, rejection sampling, PPO y DPO. En la biblioteca **TRL**, de Hugging Face, varias de estas variantes están disponibles como opciones de configuración del mismo trainer, lo que reduce el costo de comparar métodos con los datos propios.

### 8. Cómo evaluar el alignment

> **En palabras simples.** Evaluar el alignment es verificar que el modelo pasó a comportarse como se deseaba **sin perder** el resto. Se usa la comparación pareada entre la versión vieja y la nueva, juzgada por personas o por un LLM juez, más pruebas específicas: ¿se niega a lo que debe negarse? ¿Se niega a lo que no debería? ¿Le da la razón a afirmaciones falsas?

- **Preference accuracy** en pares held-out: la fracción en la que `log π(chosen) > log π(rejected)`.
- **Win rate** en la comparación pareada de las generaciones antes y después, por humanos o por un judge.
- **Capability regression:** las métricas de la tarea (Semana 21) y un conjunto general, para medir el drift.
- **Behavioral tests:** casos en los que el comportamiento aprendido **no** debería aparecer.

> **En el mundo real.** El benchmark **MT-Bench** ([Zheng et al., 2023](https://arxiv.org/abs/2306.05685)) usa GPT-4 como juez de conversaciones de varios turnos. Para validar la idea, los autores compararon el juez con evaluadores humanos: la concordancia superó el 80%, el mismo nivel de concordancia que entre dos humanos. El paper también documentó los sesgos del juez, como favorecer la respuesta mostrada primero y las respuestas más largas, y formas de reducirlos.

### 9. Dónde encaja esto en un producto

> **En palabras simples.** En un producto, los datos de preferencia surgen de forma natural: el pulgar arriba o abajo, la respuesta que el usuario editó antes de usarla, la opción elegida entre dos. Recolectadas con cuidado, esas señales se convierten en los pares que alimentan un nuevo ciclo de ajuste. Así mejora el producto con el uso.

El alignment por preferencias es una de las herramientas de control del comportamiento, junto con los system prompts, los guardrails (Semana 25) y el constrained decoding (Semana 26). Es la más cara de cambiar y la más difícil de auditar. Úsala para lo que tiene que estar **en los pesos** (un estilo consistente en un modelo pequeño, sin un prompt largo), y prefiere el prompt y los guardrails para las reglas que cambian con frecuencia.

> **En el mundo real.** En diciembre de 2024, OpenAI lanzó en su API el [**preference fine-tuning**](https://openai.com/index/o1-and-new-tools-for-developers/), basado en DPO: el cliente envía pares de respuesta preferida y no preferida, y el modelo se ajusta para favorecer las primeras. La documentación indica el método para tareas subjetivas, en las que el tono y el estilo importan, como la redacción y la atención al cliente. Un método que era de investigación en 2023 se volvió una función de producto en poco más de un año.

## Errores comunes

- Pares en los que chosen y rejected difieren en varias dimensiones a la vez.
- Reference log-probs calculadas con el adapter ya activo y entrenado.
- Olvidar el EOS al calcular la log-probability de la respuesta.
- Usar la learning rate del SFT y ver cómo el modelo deriva en pocos steps.
- Evaluar solo la preference accuracy y no probar el drift.
- Entrenar con el feedback de los usuarios sin filtrar: se aprende el gusto del usuario medio, sesgos incluidos.

## Lecturas y videos (fin de semana)

- Rafailov et al., *Direct Preference Optimization: Your Language Model is Secretly a Reward Model* (2023): Sections 1, 3 y 4.
- Ouyang et al., *Training language models to follow instructions with human feedback* (InstructGPT): Sections 1 a 3, para el RLHF clásico.
- Documentación de TRL: *DPO Trainer*.
- Chip Huyen, *RLHF: Reinforcement Learning from Human Feedback*.
- Blog de Hugging Face: *Preference Tuning LLMs with Direct Preference Optimization Methods* (compara DPO, IPO y KTO).
- Sharma et al., *Towards Understanding Sycophancy in Language Models* (abstract).
- Opcional: Schulman et al., *Proximal Policy Optimization Algorithms* (abstract), y Bai et al., *Constitutional AI: Harmlessness from AI Feedback*.

## Preguntas de autoevaluación

1. ¿Cuál es la diferencia entre el dato de SFT y el dato de DPO?
2. ¿Por qué la loss de DPO vale `log 2` al inicio del entrenamiento?
3. ¿Qué impide el reference model? ¿Qué papel cumple `β`?
4. Da un ejemplo de un shortcut indeseado que puede enseñar un preference dataset.
5. ¿Qué elimina DPO respecto del RLHF y por qué eso lo vuelve más estable?
6. ¿Cómo detectarías que el alignment causó drift?

## Preguntas del entrevistador

1. Aplicaste DPO para volver más conciso y seguro a un asistente, pero empezó a negarse a preguntas válidas o a dar respuestas demasiado genéricas. ¿Qué controlan en ese comportamiento el hiperparámetro `β` y el reference model, y cómo detectas shortcuts en el dataset de preferencias?

## Entregable de la semana

Notebook resuelto y una nota en `docs/` con respuestas antes/después de DPO y la preference accuracy en el conjunto held-out.

### Checkpoint de la Fase 4

Deberías poder, sin consultar: escribir la fórmula de LoRA y contar sus parámetros; explicar el label masking con `-100`; decir qué cuantiza QLoRA y qué entrena; explicar la loss de DPO en una frase; argumentar cuándo el fine-tuning no es la respuesta.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_22_exercicio.es.ipynb) · [`semana_22_exercicio.es.ipynb`](../notebooks/semana_22_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/04-Phase-4-Fine-Tuning/notebooks/semana_22_gabarito.es.ipynb) · [`semana_22_gabarito.es.ipynb`](../notebooks/semana_22_gabarito.es.ipynb) |

[← Semana 21](/04-Phase-4-Fine-Tuning/docs/Semana-21-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 23 →](/05-Phase-5-MLOps-and-Agents/docs/Semana-23-Conceitos.es.md)
