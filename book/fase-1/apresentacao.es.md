# Cómo usar este libro {#apresentacao .unnumbered}

Este libro reúne las lecturas de conceptos de la **Fase 1 — Math Foundations y ML Core**, la primera de las siete fases de la ruta *Enterprise AI Architect — Foundations*: 32 semanas para pasar de Data Science a AI Architecture, desde la matemática detrás de los LLMs hasta RAG, fine-tuning, MLOps, causal inference y gobernanza.

La Fase 1 recalibra el ML clásico y construye la base matemática (vectors, gradients, tensors) sobre la que se apoya todo lo demás. Las fases siguientes dan por sabidos el dot product, el gradient descent y el training loop; por eso, aunque parezca básica, no te saltes esta parte.

El texto está en español, y los términos técnicos y los nombres de funciones y bibliotecas quedan en inglés, como aparecen en la documentación, en los papers y en el trabajo diario.

## Las cuatro semanas

| Semana | Tema | Entorno |
|---|---|---|
| 1 | Scikit-Learn Pipelines y la Accuracy Paradox | CPU |
| 2 | La Geometría de los Datos: Linear Algebra con NumPy | CPU |
| 3 | El Motor del Aprendizaje: Calculus y Gradient Descent | CPU |
| 4 | El Puente hacia los Tensors: PyTorch y Autograd | GPU T4 |

## Cómo funciona cada capítulo

Cada capítulo corresponde a una semana y sigue siempre el mismo orden: el objetivo, por qué el tema importa para un AI Architect, los conceptos, los errores comunes, la lectura externa recomendada, las preguntas de autoevaluación y el entregable de la semana.

Dentro de los conceptos, dos tipos de recuadro ayudan a fijar el contenido:

> **En palabras simples.** Una analogía, sin jerga, para entender la idea antes de la explicación técnica.

> **En el mundo real.** Un caso concreto, con números, de dónde aparece la idea en un paper, un modelo o una empresa.

## Libro y notebooks

La práctica de cada semana se hace en notebooks de Google Colab, que funcionan en el plan gratuito. Al final de cada capítulo están los enlaces al notebook de ejercicios, con fragmentos marcados `# [TU CÓDIGO AQUÍ]` para que los completes, y al solucionario. El código de los solucionarios también está en el apéndice de este libro, para consultarlo **después** de intentarlo.

En el código, los nombres de variables y algunos datos de ejemplo conservan su forma original en portugués, la lengua en la que se escribió la ruta; los comentarios y los mensajes están en español.

El ciclo sugerido para cada semana:

1. **Lee** el capítulo y el material externo que indica, sin código (fin de semana, unas 4 horas).
2. **Responde** las preguntas de autoevaluación, de preferencia por escrito.
3. **Resuelve** el notebook de ejercicios, dos o tres pasos por día (de lunes a jueves, unas 2 horas por día).
4. **Compara** con el solucionario. Las diferencias de estilo son normales; las diferencias de resultado merecen investigación.
5. **Escribe** el entregable de la semana.

Inténtalo antes de mirar el solucionario: trabarse veinte minutos en un ejercicio enseña más que leer la solución en dos.

## Checkpoint de salida

Al final de la fase debes poder, sin consultar: escribir la fórmula de la cosine similarity, explicar qué hace `loss.backward()` y leer una confusion matrix como costo de negocio. El capítulo de la Semana 4 detalla ese checkpoint.

El repositorio completo, con todas las fases y notebooks, está en <https://github.com/NetoRibeiro/applied-ai-architecture>, bajo la licencia Apache 2.0.
