# Fase 4 — Parameter-Efficient Fine-Tuning (PEFT)

**Semanas 17 a 22** · [Plan de estudio completo](../PLANO_DE_ESTUDO.es.md) · [Versão em português](README.md)

## Objetivo

Adaptar open-weight models a un dominio: instruction dataset, LoRA, QLoRA, evaluation y preference alignment.

## Semanas

| Semana | Tema | Concepto | Ejercicios | Solucionario | Entorno |
|---|---|---|---|---|---|
| 17 | Instruction Dataset Engineering (JSONL) | [lectura](docs/Semana-17-Conceitos.es.md) | [ejercicios](notebooks/semana_17_exercicio.es.ipynb) | [solucionario](notebooks/semana_17_gabarito.es.ipynb) | CPU |
| 18 | LoRA desde Cero: la Matemática del Low Rank | [lectura](docs/Semana-18-Conceitos.es.md) | [ejercicios](notebooks/semana_18_exercicio.es.ipynb) | [solucionario](notebooks/semana_18_gabarito.es.ipynb) | CPU |
| 19 | Fine-Tuning con PEFT/LoRA | [lectura](docs/Semana-19-Conceitos.es.md) | [ejercicios](notebooks/semana_19_exercicio.es.ipynb) | [solucionario](notebooks/semana_19_gabarito.es.ipynb) | T4 |
| 20 | QLoRA: 4-bit Quantization | [lectura](docs/Semana-20-Conceitos.es.md) | [ejercicios](notebooks/semana_20_exercicio.es.ipynb) | [solucionario](notebooks/semana_20_gabarito.es.ipynb) | T4 |
| 21 | Evaluando el Fine-Tuned Model | [lectura](docs/Semana-21-Conceitos.es.md) | [ejercicios](notebooks/semana_21_exercicio.es.ipynb) | [solucionario](notebooks/semana_21_gabarito.es.ipynb) | T4 |
| 22 | Preference Alignment: DPO desde Cero | [lectura](docs/Semana-22-Conceitos.es.md) | [ejercicios](notebooks/semana_22_exercicio.es.ipynb) | [solucionario](notebooks/semana_22_gabarito.es.ipynb) | T4 |

## Checkpoint de salida

Al final de la fase debes poder, sin consultar: La fórmula de LoRA; label masking con -100; cuándo el fine-tuning no es la respuesta.

## Rutina

Fin de semana: lectura de conceptos y material externo indicado, sin código. De lunes a viernes: notebook de ejercicios en Colab (unas 2 horas por día); el viernes, compara con el solucionario, escribe el entregable en `docs/` y haz el commit.
