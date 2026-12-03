# Fase 4 — Parameter-Efficient Fine-Tuning (PEFT)

**Semanas 17 a 22** · [Plano de Estudo completo](../PLANO_DE_ESTUDO.md) · [Versión en español](README.es.md)

## Objetivo

Adaptar open-weight models a um domínio: instruction dataset, LoRA, QLoRA, evaluation e preference alignment.

## Semanas

| Semana | Tema | Conceito | Exercício | Gabarito | Ambiente |
|---|---|---|---|---|---|
| 17 | Instruction Dataset Engineering (JSONL) | [leitura](docs/Semana-17-Conceitos.md) | [exercício](notebooks/semana_17_exercicio.ipynb) | [gabarito](notebooks/semana_17_gabarito.ipynb) | CPU |
| 18 | LoRA do Zero: a Matemática do Low Rank | [leitura](docs/Semana-18-Conceitos.md) | [exercício](notebooks/semana_18_exercicio.ipynb) | [gabarito](notebooks/semana_18_gabarito.ipynb) | CPU |
| 19 | Fine-Tuning com PEFT/LoRA | [leitura](docs/Semana-19-Conceitos.md) | [exercício](notebooks/semana_19_exercicio.ipynb) | [gabarito](notebooks/semana_19_gabarito.ipynb) | T4 |
| 20 | QLoRA: 4-bit Quantization | [leitura](docs/Semana-20-Conceitos.md) | [exercício](notebooks/semana_20_exercicio.ipynb) | [gabarito](notebooks/semana_20_gabarito.ipynb) | T4 |
| 21 | Avaliando o Fine-Tuned Model | [leitura](docs/Semana-21-Conceitos.md) | [exercício](notebooks/semana_21_exercicio.ipynb) | [gabarito](notebooks/semana_21_gabarito.ipynb) | T4 |
| 22 | Preference Alignment: DPO do Zero | [leitura](docs/Semana-22-Conceitos.md) | [exercício](notebooks/semana_22_exercicio.ipynb) | [gabarito](notebooks/semana_22_gabarito.ipynb) | T4 |

## Checkpoint de saída

Ao final da fase você deve conseguir, sem consultar: Fórmula do LoRA; label masking com -100; quando fine-tuning não é a resposta.

## Rotina

Fim de semana: leitura de conceito e material externo indicado, sem código. Segunda a sexta: notebook de exercícios no Colab (cerca de 2 horas por dia); na sexta, confira com o gabarito, escreva o entregável em `docs/` e faça o commit.
