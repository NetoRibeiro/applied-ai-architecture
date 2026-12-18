# Semana 0 — Nivelamento: Python, pandas e o Primeiro Modelo

**Fase 1: Math Foundations e ML Core** · Leitura de conceito (fim de semana, sem código) · termos técnicos mantidos em inglês · semana opcional

## Objetivo

Dar a quem vem de fora da área de dados o mínimo que a Semana 1 supõe: ler e escrever Python do jeito que os notebooks usam, manipular uma tabela com pandas, fazer contas com NumPy e treinar e avaliar um primeiro modelo com scikit-learn. Ao final você deve saber o que são features e target, por que os dados são divididos em treino e teste, o que é overfitting e por que todo resultado precisa ser comparado com um baseline.

**Esta semana é para você?** Faça antes o [teste de nivelamento](../notebooks/teste_nivelamento.ipynb) (cerca de 45 minutos). Se acertar 7 ou 8 das 8 tarefas, pule direto para a Semana 1. Se acertar de 4 a 6, leia as seções desta semana ligadas às tarefas que errou e faça os passos correspondentes do notebook. Com 3 ou menos, faça a semana inteira; se você nunca programou, separe antes algumas semanas para um curso introdutório de Python (veja *Leitura e vídeos*), porque esta semana revisa, não ensina do zero.

## Por que isso importa para um AI Architect

Um AI Architect não precisa ser o melhor programador do time, mas precisa ler o código que o time escreve, rodar um experimento para tirar uma dúvida e perceber quando um número é bom demais para ser verdade. Quase todo o ecossistema de IA (PyTorch, Hugging Face, LangChain, as SDKs dos provedores de LLM) é Python, e quase toda avaliação de modelo começa com uma tabela em pandas e termina em uma métrica do scikit-learn. As ideias desta semana (separar treino de teste, comparar com um baseline, desconfiar de resultados perfeitos) são as mesmas que, na Fase 3, vão decidir se um sistema RAG está pronto para produção.

## Conceitos

### 1. O Python que a trilha usa

> **Em palavras simples.** Você não precisa saber Python inteiro. Os notebooks usam um subconjunto pequeno: guardar valores em variáveis, agrupar valores em **listas** e **dicionários**, repetir uma operação com um `for`, decidir com um `if` e empacotar uma conta em uma **função** para usá-la de novo. Quem domina essas cinco peças consegue ler a maioria das células da trilha.

As estruturas que aparecem o tempo todo:

```python
precos = [19.9, 5.5, 42.0]                     # list: sequência ordenada, acesso por posição
precos[0]                                      # 19.9 (a contagem começa em 0)
estoque = {"caneta": 120, "caderno": 35}       # dict: pares chave → valor
estoque["caderno"]                             # 35

def total_com_desconto(valores, desconto=0.1): # função com parâmetro opcional
    return sum(valores) * (1 - desconto)

total_com_desconto(precos)                     # 60.66
print(f"Total: {total_com_desconto(precos):.2f}")  # f-string: texto com valores formatados
```

Duas construções compactas aparecem muito em código de ML e vale reconhecê-las:

- **List comprehension:** `[p * 2 for p in precos if p > 10]` cria uma lista nova a partir de outra, com filtro opcional. Lê-se "p vezes 2, para cada p em precos, se p maior que 10".
- **Dict comprehension:** `{nome: qtd for nome, qtd in estoque.items() if qtd < 50}` faz o mesmo com dicionários.

Outros detalhes que causam erro no começo: a indentação define os blocos (não há chaves), `=` atribui e `==` compara, e um índice negativo conta do fim (`precos[-1]` é o último elemento).

> **No mundo real.** No relatório [**Octoverse 2024**](https://github.blog/news-insights/octoverse/octoverse-2024/), o GitHub informou que Python passou JavaScript e se tornou a linguagem mais popular da plataforma, puxado em boa parte por projetos de IA e de ciência de dados. É também a linguagem dos notebooks Jupyter, o formato que esta trilha usa.

### 2. NumPy: contas com tabelas de números inteiras de uma vez

> **Em palavras simples.** Um **array** do NumPy é uma lista de números que sabe fazer contas em bloco. Em vez de somar dois preços de cada vez dentro de um `for`, você escreve `a + b` e o NumPy soma todos os pares de uma vez, em código otimizado. Esse estilo se chama **vetorização** e é a base de tudo que vem depois: uma rede neural é, no fundo, uma sequência de contas com arrays enormes.

```python
import numpy as np
a = np.array([1.0, 2.0, 3.0])
a * 10              # array([10., 20., 30.]) — sem for
a.mean(), a.sum()   # 2.0, 6.0
M = np.array([[1, 2, 3], [4, 5, 6]])
M.shape             # (2, 3): 2 linhas, 3 colunas
M.mean(axis=0)      # média de cada coluna: array([2.5, 3.5, 4.5])
M.mean(axis=1)      # média de cada linha:  array([2., 5.])
M[:, 0]             # a primeira coluna inteira: array([1, 4])
```

Três ideias para guardar:

- **`shape`** é a primeira coisa a olhar quando algo dá errado. Boa parte dos erros em ML é uma matriz com o formato trocado.
- **`axis`** diz em qual direção a conta "anda": `axis=0` percorre as linhas e devolve um valor por coluna; `axis=1` devolve um valor por linha.
- **Comparações viram máscaras:** `a > 1.5` devolve `array([False, True, True])`, e `a[a > 1.5]` filtra. Somar uma máscara conta os `True`: `(a > 1.5).sum()` é 2.

> **No mundo real.** O artigo [*Array programming with NumPy*](https://pmc.ncbi.nlm.nih.gov/articles/PMC7759461/) (Harris et al., *Nature*, 2020) registra que, na astronomia, o NumPy fez parte do conjunto de software usado na descoberta das ondas gravitacionais e na primeira imagem de um buraco negro, feita pelo Event Horizon Telescope. A mesma biblioteca que você usa para tirar a média de três números está por baixo do pandas e do scikit-learn, e o PyTorch converte arrays dele em tensors com uma linha (Semana 4).

### 3. pandas: a planilha programável

> **Em palavras simples.** Um **DataFrame** do pandas é uma planilha dentro do Python: linhas, colunas com nome e um tipo por coluna. Tudo o que você faria com filtros, tabelas dinâmicas e "localizar vazios" no Excel tem um comando equivalente, com a vantagem de que o passo a passo fica escrito e pode ser repetido em um arquivo novo amanhã.

As operações que resolvem a maior parte do trabalho:

| Tarefa | Comando |
|---|---|
| Ver as primeiras linhas e os tipos | `df.head()`, `df.info()`, `df.describe()` |
| Selecionar colunas | `df["preco"]`, `df[["loja", "preco"]]` |
| Filtrar linhas | `df[df["preco"] > 100]`, `df[(df["loja"] == "A") & (df["qtd"] > 0)]` |
| Criar coluna | `df["receita"] = df["preco"] * df["qtd"]` |
| Agrupar e resumir | `df.groupby("loja")["receita"].sum()` |
| Contar categorias | `df["loja"].value_counts()` |
| Valores ausentes | `df.isna().sum()`, `df["preco"].fillna(df["preco"].median())`, `df.dropna()` |

Cuidados de quem está começando: em filtros com mais de uma condição use `&` e `|` (não `and`/`or`) e coloque cada condição entre parênteses; `groupby` não altera o DataFrame, ele devolve um resultado novo; e a maioria dos métodos devolve uma cópia, então é preciso guardar o resultado (`df = df.dropna()`).

**Valores ausentes merecem uma decisão, não um reflexo.** Apagar as linhas com `NaN` é simples, mas pode jogar fora justamente os casos interessantes (por exemplo, clientes que não informaram renda). Preencher com a mediana mantém as linhas, mas inventa um valor. Na Semana 1 você verá que essa decisão também precisa respeitar a separação entre treino e teste.

> **No mundo real.** Segundo a [página oficial do projeto](https://pandas.pydata.org/about/), o desenvolvimento do pandas começou em 2008 na gestora AQR Capital Management, com Wes McKinney, e o código foi aberto no fim de 2009. Nasceu para analisar dados financeiros e hoje é a ferramenta padrão de tabelas em Python. O livro do autor, [*Python for Data Analysis*](https://wesmckinney.com/book/), tem uma edição gratuita online.

### 4. O que é um modelo de Machine Learning

> **Em palavras simples.** Um modelo de **machine learning supervisionado** aprende a responder uma pergunta olhando muitos exemplos já respondidos. As informações que você dá a ele em cada exemplo são as **features** (tamanho do imóvel, bairro, número de quartos); a resposta que ele deve aprender é o **target** (o preço). Se a resposta é uma categoria ("vai cancelar ou não?"), o problema é de **classificação**; se é um número ("quanto vai custar?"), é de **regressão**.

Por convenção, as features ficam em uma matriz `X` (uma linha por exemplo, uma coluna por feature) e o target em um vetor `y` (um valor por exemplo). Treinar é ajustar os parâmetros internos do modelo para que, dado `X`, ele produza algo próximo de `y`. O que muda entre algoritmos é a forma do modelo:

- **Logistic regression:** soma ponderada das features passada por uma função que devolve uma probabilidade entre 0 e 1. Simples, rápida e fácil de explicar.
- **Decision tree:** uma sequência de perguntas do tipo "a feature 3 é menor que 0,5?", aprendidas dos dados. Fácil de ler, mas, sem limite de profundidade, decora o treino (seção 5).
- **Random forest** e **gradient boosting:** muitas árvores combinadas. Você verá a random forest na Semana 1.

Nem todo problema é supervisionado. Agrupar clientes parecidos sem nenhum rótulo prévio é **unsupervised learning** (clustering); a trilha usa essa ideia mais tarde, quando comparar embeddings por proximidade.

> **No mundo real.** O dataset **Iris**, publicado pelo estatístico Ronald Fisher em 1936, tem 150 flores de três espécies, com quatro medidas cada (comprimento e largura da sépala e da pétala). As quatro medidas são as features; a espécie é o target. Quase noventa anos depois, ele ainda vem embutido no scikit-learn (`load_iris`) e é o primeiro exemplo de classificação de muitos cursos.

### 5. Treino, teste e overfitting

> **Em palavras simples.** Avaliar um modelo nos mesmos exemplos que ele usou para aprender é como aplicar uma prova com as mesmas questões dos exercícios: um aluno que decorou as respostas tira 10 sem ter aprendido nada. Por isso separamos uma parte dos dados, o **test set**, que o modelo nunca vê durante o treino. Quando um modelo vai muito bem no treino e mal no teste, ele decorou em vez de aprender. Isso se chama **overfitting**.

O fluxo mínimo:

```python
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y)
```

- `test_size=0.2` reserva 20% para teste.
- `random_state=42` fixa o sorteio, para que o resultado seja o mesmo a cada execução (o número em si não importa).
- `stratify=y` mantém a proporção das classes igual nos dois lados. Com classes raras, sem isso o teste pode ficar quase sem exemplos da classe que interessa.

O sinal de overfitting é a **distância** entre a métrica no treino e no teste. Uma decision tree sem limite de profundidade costuma acertar 100% do treino; se acertar 90% do teste, ela decorou 10 pontos percentuais de ruído. Limitar a complexidade (por exemplo, `max_depth=3`) reduz o desempenho no treino e, com frequência, melhora no teste. O oposto, um modelo simples demais que vai mal nos dois, chama-se **underfitting**.

O test set só vale enquanto for usado uma vez. Se você testar vinte variações e ficar com a melhor no teste, o teste virou parte do treino. Para escolher entre variações usa-se uma terceira parte, o **validation set**, ou **cross-validation**; os dois aparecem na Semana 1.

> **No mundo real.** No **Netflix Prize** (2006–2009), que pagou US$ 1 milhão a quem melhorasse em 10% o sistema de recomendação da Netflix, as notas escondidas foram divididas em duas metades. O placar público mostrava o resultado em uma metade (*quiz set*); o vencedor foi decidido pela outra (*test set*), que ninguém via. A regra existia justamente para que as equipes não ajustassem seus modelos ao placar: o test set de verdade é o que ninguém pode consultar.

### 6. `fit`, `predict` e o baseline

> **Em palavras simples.** No scikit-learn todo modelo funciona igual: você cria o objeto, chama **`fit`** com os dados de treino para ele aprender e chama **`predict`** com dados novos para ele responder. Antes de comemorar qualquer resultado, compare com um **baseline**: o modelo mais burro possível, como "responder sempre a classe mais comum". Se o seu modelo não ganha dele com folga, ele não aprendeu nada útil.

```python
from sklearn.dummy import DummyClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import accuracy_score

baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
arvore = DecisionTreeClassifier(max_depth=3, random_state=42).fit(X_train, y_train)

accuracy_score(y_test, baseline.predict(X_test))
accuracy_score(y_test, arvore.predict(X_test))
```

Essa interface comum é uma das razões do sucesso do scikit-learn: trocar o algoritmo é trocar uma linha. Repare que `fit` só recebe dados de treino; qualquer chamada de `fit` com dados de teste é um vazamento de informação (**data leakage**, tema central da Semana 1).

> **No mundo real.** O dataset **Breast Cancer Wisconsin (Diagnostic)**, embutido no scikit-learn (`load_breast_cancer`) e usado no notebook desta semana, tem 569 biópsias: 357 benignas e 212 malignas. Um "modelo" que responde sempre "benigno" acerta 357/569, ou **62,7%**, sem olhar nenhuma medida. Esse é o número que qualquer modelo real precisa superar, e ele mostra por que uma accuracy de 63% não significa nada sozinha.

### 7. Accuracy e o primeiro olhar sobre os erros

> **Em palavras simples.** **Accuracy** é a porcentagem de respostas certas. É a métrica mais intuitiva e um bom ponto de partida, mas ela trata todos os erros como iguais. Em uma biópsia, dizer "maligno" para um tumor benigno (um susto e um exame a mais) e dizer "benigno" para um maligno (um câncer sem tratamento) contam igual para a accuracy. Para enxergar a diferença, é preciso separar os erros por tipo.

A forma mais simples de separar os erros é contar, no teste, quantos casos de cada classe real receberam cada resposta. Com pandas:

```python
pd.crosstab(y_test, y_pred, rownames=["real"], colnames=["previsto"])
```

Essa tabela de contagens é a **confusion matrix**. Na Semana 1 você vai dar nome a cada célula, derivar dela precision e recall e transformar cada tipo de erro em custo de negócio. Nesta semana, basta conseguir responder: "dos casos realmente positivos, quantos o modelo deixou passar?".

Um detalhe que engana muita gente: no `load_breast_cancer`, o código `0` é **maligno** e `1` é **benigno** (`data.target_names` mostra a ordem). Sempre confira o que cada código significa antes de interpretar uma tabela.

### 8. Trabalhando em um notebook do Colab

> **Em palavras simples.** Um notebook é um documento com blocos de texto e blocos de código (as **células**) que você executa um de cada vez. O Python guarda na memória tudo o que já foi executado, na ordem em que você executou, não na ordem em que as células aparecem na tela. Quase todo erro estranho de iniciante vem daí.

Regras práticas para os notebooks da trilha:

- Execute as células **de cima para baixo**. Se pular uma, as seguintes podem falhar com `NameError` (variável que ainda não existe).
- Se algo ficar inexplicável, use *Ambiente de execução → Reiniciar sessão e executar tudo*. Isso recria o estado do zero.
- `Shift+Enter` executa a célula e passa para a próxima.
- Linhas que começam com `!` são comandos de terminal (por exemplo, `!pip install ...`), não Python.
- Leia a mensagem de erro **de baixo para cima**: a última linha diz o tipo do erro e, normalmente, a causa. As linhas acima mostram o caminho até ele.
- Os trechos `# [SEU CÓDIGO AQUI]` são o exercício. Tente antes de abrir o gabarito; travar por 15 minutos em um passo faz parte do aprendizado, travar por uma hora não.

## Erros comuns

- Avaliar o modelo nos mesmos dados usados no treino e concluir que ele é excelente.
- Comemorar uma accuracy sem calcular o baseline da classe mais comum.
- Esquecer `stratify=y` no `train_test_split` quando uma das classes é rara.
- Apagar todas as linhas com valores ausentes sem olhar quantas são e de quem são.
- Interpretar os códigos do target sem conferir o que cada número significa (`target_names`).
- Executar células fora de ordem e depois não entender o erro.

## Leitura e vídeos (fim de semana)

- Se você nunca programou: o curso [*Python*](https://www.kaggle.com/learn/python) do Kaggle Learn (gratuito, em inglês, cerca de 5 horas) ou o livro [*Pense em Python*](https://penseallen.github.io/PensePython2e/), tradução em português de *Think Python*, de Allen Downey, capítulos 1 a 11.
- Kaggle Learn: [*Pandas*](https://www.kaggle.com/learn/pandas) e [*Intro to Machine Learning*](https://www.kaggle.com/learn/intro-to-machine-learning). São curtos e cobrem exatamente o que a Semana 1 supõe.
- NumPy: [*NumPy: the absolute basics for beginners*](https://numpy.org/doc/stable/user/absolute_beginners.html), na documentação oficial.
- pandas: [*10 minutes to pandas*](https://pandas.pydata.org/docs/user_guide/10min.html), na documentação oficial.
- scikit-learn: [*Getting Started*](https://scikit-learn.org/stable/getting_started.html), uma página que apresenta `fit`, `predict`, `Pipeline` e avaliação.
- Google Machine Learning Crash Course: módulos *Introduction to ML* e *Datasets, generalization, and overfitting*.

## Perguntas de autoavaliação

1. Qual a diferença entre uma lista e um dicionário, e quando você usaria cada um?
2. Em um array com `shape` `(100, 5)`, o que devolve `.mean(axis=0)` e qual o seu `shape`?
3. Como você filtraria, em um DataFrame, as vendas da loja "A" com valor acima de 100?
4. Em um modelo que prevê se um cliente vai cancelar a assinatura, o que são as features e o que é o target? É classificação ou regressão?
5. Um modelo acerta 100% no treino e 81% no teste. Outro acerta 90% no treino e 88% no teste. Qual você levaria adiante e por quê?
6. Por que um modelo com 95% de accuracy pode ser inútil?

## Entregável da semana

Notebook resolvido no seu fork e um parágrafo em `docs/primeiro-modelo.md` explicando, para alguém que não é da área, o resultado dos Passos 8 a 10: quanto o baseline acerta, quanto o melhor modelo acerta, quantos tumores malignos ele classificou como benignos e por que esse último número importa mais que a accuracy.

---

## Prática da semana (segunda a sexta, Colab)

| Notebook | Abrir |
|---|---|
| Teste de nivelamento | [![Abrir no Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/00-nivelamento/notebooks/teste_nivelamento.ipynb) · [`teste_nivelamento.ipynb`](../notebooks/teste_nivelamento.ipynb) |
| Exercícios | [![Abrir no Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/00-nivelamento/notebooks/semana_00_exercicio.ipynb) · [`semana_00_exercicio.ipynb`](../notebooks/semana_00_exercicio.ipynb) |
| Gabarito | [![Abrir no Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/01-Phase-1-Math-and-ML-Core/00-nivelamento/notebooks/semana_00_gabarito.ipynb) · [`semana_00_gabarito.ipynb`](../notebooks/semana_00_gabarito.ipynb) |

[Plano de Estudo](/PLANO_DE_ESTUDO.md) · [Semana 1 →](/01-Phase-1-Math-and-ML-Core/01-sklearn-pipelines/docs/Semana-01-Conceitos.md)
