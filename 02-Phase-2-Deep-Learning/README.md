# Fase 2 — Deep Learning e o Ecossistema Hugging Face

**Semanas 5 a 10** · [Plano de Estudo completo](../PLANO_DE_ESTUDO.md) · [Versión en español](README.es.md)

## Objetivo

Abrir a black box: treinar redes, implementar attention e um mini-GPT, e operar modelos reais pela biblioteca `transformers`.

## Semanas

| Semana | Tema | Conceito | Exercício | Gabarito | Ambiente |
|---|---|---|---|---|---|
| 5 | O Training Loop: nn.Module, DataLoader e MLP | [leitura](docs/Semana-05-Conceitos.md) | [exercício](notebooks/semana_05_exercicio.ipynb) | [gabarito](notebooks/semana_05_gabarito.ipynb) | CPU |
| 6 | Tokenization, Embeddings e um Bigram Language Model | [leitura](docs/Semana-06-Conceitos.md) | [exercício](notebooks/semana_06_exercicio.ipynb) | [gabarito](notebooks/semana_06_gabarito.ipynb) | CPU |
| 7 | Self-Attention do Zero | [leitura](docs/Semana-07-Conceitos.md) | [exercício](notebooks/semana_07_exercicio.ipynb) | [gabarito](notebooks/semana_07_gabarito.ipynb) | CPU |
| 8 | Montando um Mini-GPT | [leitura](docs/Semana-08-Conceitos.md) | [exercício](notebooks/semana_08_exercicio.ipynb) | [gabarito](notebooks/semana_08_gabarito.ipynb) | T4 |
| 9 | Hugging Face por Dentro: Tokenizers, Hidden States e Generation | [leitura](docs/Semana-09-Conceitos.md) | [exercício](notebooks/semana_09_exercicio.ipynb) | [gabarito](notebooks/semana_09_gabarito.ipynb) | T4 |
| 10 | Projeto: Fine-Tuning de um Encoder com Training Loop Manual | [leitura](docs/Semana-10-Conceitos.md) | [exercício](notebooks/semana_10_exercicio.ipynb) | [gabarito](notebooks/semana_10_gabarito.ipynb) | T4 |

## Checkpoint de saída

Ao final da fase você deve conseguir, sem consultar: Desenhar um Transformer block; explicar Q, K, V; estimar parâmetros e memória de um modelo.

## Rotina

Fim de semana: leitura de conceito e material externo indicado, sem código. Segunda a sexta: notebook de exercícios no Colab (cerca de 2 horas por dia); na sexta, confira com o gabarito, escreva o entregável em `docs/` e faça o commit.
