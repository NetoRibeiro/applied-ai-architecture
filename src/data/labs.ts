/**
 * Páginas dos labs interativos nas duas línguas. O React
 * (InteractiveLabsView) e o servidor (seo.ts) mostram este mesmo texto.
 *
 * Os números dos exemplos usam os valores iniciais de cada simulador: se
 * mudar um valor inicial ou uma fórmula do lab, refaça a conta aqui.
 */
import type { LabId, Lang } from '../i18n/routes.js';

export interface LabSection {
  heading: string;
  text: string;
  formula?: string;
}

export interface LabText {
  /** Título da aba e do Google. */
  title: string;
  heading: string;
  /** Meta description e resumo na lista de labs. */
  description: string;
  intro: string;
  steps: string[];
  sections: LabSection[];
}

export interface LabPage {
  id: LabId;
  /** Semanas cujas leituras explicam o tema (a principal primeiro). */
  weeks: number[];
  text: Record<Lang, LabText>;
}

export const LABS_UI: Record<Lang, { howTo: string; readings: string; otherLabs: string; week: string }> = {
  pt: { howTo: 'Como usar', readings: 'Para entender a fundo', otherLabs: 'Outros labs', week: 'Semana' },
  es: { howTo: 'Cómo usarlo', readings: 'Para entenderlo a fondo', otherLabs: 'Otros labs', week: 'Semana' },
};

export const LABS: LabPage[] = [
  {
    id: 'ranking-metrics',
    weeks: [15],
    text: {
      pt: {
        title: 'Calculadora de NDCG, MRR e Recall@K | EstudIAr',
        heading: 'Calculadora de NDCG, MRR e Recall@K',
        description:
          'Calcule NDCG, MRR, Recall@K e Precision@K no navegador: marque a relevância de cada resultado e veja como a ordem muda cada métrica.',
        intro:
          'Marque a relevância de seis resultados de busca e veja NDCG@6, MRR, Recall@6 e Precision@6 na hora. Serve para avaliar o retrieval de um RAG, uma busca ou um sistema de recomendação.',
        steps: [
          'Dê uma nota a cada resultado: 0 (irrelevante), 1 (parcial) ou 2 (exato).',
          'Informe quantos documentos relevantes existem no corpus inteiro. Esse número entra só no Recall.',
          'Troque as notas de posição: o NDCG e o MRR mudam, mas o Recall e a Precision ficam iguais.',
        ],
        sections: [
          {
            heading: 'Como o NDCG é calculado',
            text: 'O DCG soma o ganho de cada resultado, com um desconto que cresce com a posição. O NDCG divide esse valor pelo DCG da ordem ideal (IDCG), e por isso fica entre 0 e 1.',
            formula: 'DCG@K = Σ (2^rel − 1) / log₂(posição + 1)\nNDCG@K = DCG@K / IDCG@K',
          },
          {
            heading: 'Exemplo com números',
            text: 'Com as notas 2, 0, 1, 2, 0, 1 e 5 documentos relevantes no corpus: DCG = 5,148, IDCG = 5,823 e NDCG = 0,884. O MRR é 1, porque o primeiro resultado já é relevante. O Recall é 4/5 = 80% e a Precision é 4/6 = 66,7%.',
          },
          {
            heading: 'NDCG, MRR ou Recall: qual usar?',
            text: 'Use Recall@K no retrieval de um RAG, em que o importante é o trecho certo chegar ao contexto. Use MRR quando só o primeiro acerto importa, como em busca de FAQ. Use NDCG quando há graus de relevância e a ordem inteira conta.',
          },
          {
            heading: 'Limite desta calculadora',
            text: 'A ordem ideal é calculada só com os seis resultados mostrados. Em uma avaliação completa, o IDCG considera todos os documentos relevantes do corpus, e o NDCG pode ser menor. O MRR também é uma média sobre várias consultas; aqui há apenas uma.',
          },
        ],
      },
      es: {
        title: 'Calculadora de NDCG, MRR y Recall@K | EstudIAr',
        heading: 'Calculadora de NDCG, MRR y Recall@K',
        description:
          'Calcula NDCG, MRR, Recall@K y Precision@K en el navegador: marca la relevancia de cada resultado y mira cómo el orden cambia cada métrica.',
        intro:
          'Marca la relevancia de seis resultados de búsqueda y mira NDCG@6, MRR, Recall@6 y Precision@6 al instante. Sirve para evaluar el retrieval de un RAG, un buscador o un sistema de recomendación.',
        steps: [
          'Dale una nota a cada resultado: 0 (irrelevante), 1 (parcial) o 2 (exacto).',
          'Indica cuántos documentos relevantes hay en todo el corpus. Ese número solo entra en el Recall.',
          'Cambia las notas de posición: el NDCG y el MRR cambian, pero el Recall y la Precision quedan iguales.',
        ],
        sections: [
          {
            heading: 'Cómo se calcula el NDCG',
            text: 'El DCG suma la ganancia de cada resultado, con un descuento que crece con la posición. El NDCG divide ese valor por el DCG del orden ideal (IDCG), y por eso queda entre 0 y 1.',
            formula: 'DCG@K = Σ (2^rel − 1) / log₂(posición + 1)\nNDCG@K = DCG@K / IDCG@K',
          },
          {
            heading: 'Ejemplo con números',
            text: 'Con las notas 2, 0, 1, 2, 0, 1 y 5 documentos relevantes en el corpus: DCG = 5,148, IDCG = 5,823 y NDCG = 0,884. El MRR es 1, porque el primer resultado ya es relevante. El Recall es 4/5 = 80% y la Precision es 4/6 = 66,7%.',
          },
          {
            heading: 'NDCG, MRR o Recall: ¿cuál usar?',
            text: 'Usa Recall@K en el retrieval de un RAG, donde lo importante es que el fragmento correcto llegue al contexto. Usa MRR cuando solo importa el primer acierto, como en una búsqueda de FAQ. Usa NDCG cuando hay grados de relevancia y cuenta todo el orden.',
          },
          {
            heading: 'Límite de esta calculadora',
            text: 'El orden ideal se calcula solo con los seis resultados mostrados. En una evaluación completa, el IDCG considera todos los documentos relevantes del corpus, y el NDCG puede ser menor. Además, el MRR es un promedio sobre varias consultas; aquí hay solo una.',
          },
        ],
      },
    },
  },
  {
    id: 'llm-serving',
    weeks: [23],
    text: {
      pt: {
        title: 'Calculadora de VRAM para LLM: pesos e KV cache | EstudIAr',
        heading: 'Calculadora de VRAM para LLM',
        description:
          'Estime quanta memória de GPU um LLM precisa: pesos, KV cache, batch e contexto. Compare FP16, 8-bit e 4-bit e veja se cabe em uma T4.',
        intro:
          'Estime a memória de GPU (VRAM) para servir um LLM. Escolha o modelo, a quantization, o batch size e o context length, e veja se cabe em uma T4 de 16 GB ou em uma A100 de 80 GB.',
        steps: [
          'Escolha o modelo e a precisão dos pesos: FP16, INT8 (8-bit) ou 4-bit.',
          'Ajuste o batch size (requisições simultâneas) e o context length em tokens.',
          'Compare as parcelas: os pesos são fixos, e o KV cache cresce com o batch e com o contexto.',
        ],
        sections: [
          {
            heading: 'Como estimar a VRAM de um LLM',
            text: 'Some três parcelas: os pesos, o KV cache e uma folga para ativações e CUDA. Em FP16, cada parâmetro ocupa 2 bytes; em 8-bit, 1 byte; em 4-bit, meio byte.',
            formula:
              'pesos = parâmetros × bytes por parâmetro\nKV cache = 2 × layers × KV heads × head dim × tokens × batch × 2 bytes',
          },
          {
            heading: 'Exemplo: Llama 3 8B em uma T4',
            text: 'Em FP16, com batch 8 e 2.048 tokens: 16 GB de pesos, 2,1 GB de KV cache e 1,1 GB de folga, ou cerca de 19,3 GB. Não cabe em uma T4. Em 4-bit, os pesos caem para 4 GB e o total fica perto de 7,3 GB, que cabe.',
          },
          {
            heading: 'Por que o KV cache importa',
            text: 'O KV cache guarda keys e values de cada token já processado, para não recalcular tudo a cada token novo. Dobrar o contexto ou o batch dobra essa parcela. Quantizar os pesos não a reduz.',
          },
          {
            heading: 'Limite desta calculadora',
            text: 'É uma estimativa para planejar, não uma medição. A folga é aproximada, e o throughput usa uma regra simples baseada no tamanho do modelo e no batch: não serve como benchmark. Meça no seu servidor antes de decidir a GPU.',
          },
        ],
      },
      es: {
        title: 'Calculadora de VRAM para LLM: pesos y KV cache | EstudIAr',
        heading: 'Calculadora de VRAM para LLM',
        description:
          'Estima cuánta memoria de GPU necesita un LLM: pesos, KV cache, batch y contexto. Compara FP16, 8-bit y 4-bit y mira si cabe en una T4.',
        intro:
          'Estima la memoria de GPU (VRAM) para servir un LLM. Elige el modelo, la quantization, el batch size y el context length, y mira si cabe en una T4 de 16 GB o en una A100 de 80 GB.',
        steps: [
          'Elige el modelo y la precisión de los pesos: FP16, INT8 (8-bit) o 4-bit.',
          'Ajusta el batch size (solicitudes simultáneas) y el context length en tokens.',
          'Compara las partes: los pesos son fijos, y el KV cache crece con el batch y con el contexto.',
        ],
        sections: [
          {
            heading: 'Cómo estimar la VRAM de un LLM',
            text: 'Suma tres partes: los pesos, el KV cache y un margen para activaciones y CUDA. En FP16, cada parámetro ocupa 2 bytes; en 8-bit, 1 byte; en 4-bit, medio byte.',
            formula:
              'pesos = parámetros × bytes por parámetro\nKV cache = 2 × layers × KV heads × head dim × tokens × batch × 2 bytes',
          },
          {
            heading: 'Ejemplo: Llama 3 8B en una T4',
            text: 'En FP16, con batch 8 y 2.048 tokens: 16 GB de pesos, 2,1 GB de KV cache y 1,1 GB de margen, o cerca de 19,3 GB. No cabe en una T4. En 4-bit, los pesos bajan a 4 GB y el total queda cerca de 7,3 GB, que sí cabe.',
          },
          {
            heading: 'Por qué importa el KV cache',
            text: 'El KV cache guarda keys y values de cada token ya procesado, para no recalcular todo con cada token nuevo. Duplicar el contexto o el batch duplica esa parte. Cuantizar los pesos no la reduce.',
          },
          {
            heading: 'Límite de esta calculadora',
            text: 'Es una estimación para planificar, no una medición. El margen es aproximado, y el throughput usa una regla simple basada en el tamaño del modelo y en el batch: no sirve como benchmark. Mide en tu servidor antes de decidir la GPU.',
          },
        ],
      },
    },
  },
  {
    id: 'vector-cosine',
    weeks: [2, 11],
    text: {
      pt: {
        title: 'Similaridade de cosseno: calculadora visual | EstudIAr',
        heading: 'Similaridade de cosseno: calculadora visual',
        description:
          'Mova dois vetores e veja cosine similarity, dot product e distância euclidiana na hora. Entenda qual métrica usar em embeddings e busca vetorial.',
        intro:
          'Mova dois vetores em 2D e compare, ao mesmo tempo, a similaridade de cosseno (cosine similarity), o dot product e a distância euclidiana (L2). É a mesma conta que uma busca vetorial faz com embeddings, só que em centenas de dimensões.',
        steps: [
          'Ajuste as coordenadas do vetor da query (u) e do vetor do documento (v).',
          'Dobre o comprimento de v sem mudar a direção: o dot product dobra e o cosseno não muda.',
          'Ponha os vetores em direções opostas para ver o cosseno chegar a −1.',
        ],
        sections: [
          {
            heading: 'Fórmula da similaridade de cosseno',
            text: 'É o dot product dividido pelo produto dos comprimentos. O resultado vai de −1 (direções opostas) a 1 (mesma direção); 0 indica vetores ortogonais.',
            formula: 'cos(θ) = (u · v) / (‖u‖ × ‖v‖)',
          },
          {
            heading: 'Exemplo com números',
            text: 'Para u = (3,2; 1,8) e v = (2,4; 3,0): o dot product é 13,08, os comprimentos são 3,67 e 3,84, e o cosseno é 0,927, um ângulo de cerca de 22°.',
          },
          {
            heading: 'Cosseno, dot product ou distância euclidiana?',
            text: 'Com vetores normalizados (comprimento 1), as três métricas dão a mesma ordem de resultados. Sem normalizar, o dot product favorece vetores longos. Na dúvida, use a métrica indicada na documentação do embedding model.',
          },
        ],
      },
      es: {
        title: 'Similitud del coseno: calculadora visual | EstudIAr',
        heading: 'Similitud del coseno: calculadora visual',
        description:
          'Mueve dos vectores y mira cosine similarity, dot product y distancia euclidiana al instante. Entiende qué métrica usar en embeddings y búsqueda.',
        intro:
          'Mueve dos vectores en 2D y compara, al mismo tiempo, la similitud del coseno (cosine similarity), el dot product y la distancia euclidiana (L2). Es la misma cuenta que hace una búsqueda vectorial con embeddings, solo que en cientos de dimensiones.',
        steps: [
          'Ajusta las coordenadas del vector de la query (u) y del vector del documento (v).',
          'Duplica la longitud de v sin cambiar la dirección: el dot product se duplica y el coseno no cambia.',
          'Pon los vectores en direcciones opuestas para ver el coseno llegar a −1.',
        ],
        sections: [
          {
            heading: 'Fórmula de la similitud del coseno',
            text: 'Es el dot product dividido por el producto de las longitudes. El resultado va de −1 (direcciones opuestas) a 1 (misma dirección); 0 indica vectores ortogonales.',
            formula: 'cos(θ) = (u · v) / (‖u‖ × ‖v‖)',
          },
          {
            heading: 'Ejemplo con números',
            text: 'Para u = (3,2; 1,8) y v = (2,4; 3,0): el dot product es 13,08, las longitudes son 3,67 y 3,84, y el coseno es 0,927, un ángulo de cerca de 22°.',
          },
          {
            heading: '¿Coseno, dot product o distancia euclidiana?',
            text: 'Con vectores normalizados (longitud 1), las tres métricas dan el mismo orden de resultados. Sin normalizar, el dot product favorece a los vectores largos. En caso de duda, usa la métrica que indica la documentación del embedding model.',
          },
        ],
      },
    },
  },
  {
    id: 'threshold-cost',
    weeks: [1],
    text: {
      pt: {
        title: 'Threshold ideal: simulador de custo FP e FN | EstudIAr',
        heading: 'Threshold ideal: simulador de custo de FP e FN',
        description:
          'Encontre o threshold de menor custo para um classificador: ajuste o custo de falso positivo e falso negativo e veja a curva precision-recall mudar.',
        intro:
          'Encontre o decision threshold que custa menos para o negócio. O simulador usa 10.000 transações simuladas com fraudes raras e mostra a curva precision-recall, a confusion matrix e o custo total.',
        steps: [
          'Defina a taxa de fraude e quanto o modelo separa as duas classes.',
          'Informe o custo de um falso positivo (alarme à toa) e de um falso negativo (fraude que passou).',
          'Mova o threshold e compare com o ponto de menor custo, calculado pelo simulador.',
        ],
        sections: [
          {
            heading: 'Por que 0,5 raramente é o melhor threshold',
            text: 'O valor 0,5 só é ideal quando os dois erros custam o mesmo e as probabilidades são calibradas. Quando deixar passar uma fraude custa mais que um alarme falso, o threshold ideal cai.',
            formula: 'custo total = FP × custo do FP + FN × custo do FN\nthreshold ideal = custo do FP / (custo do FP + custo do FN)',
          },
          {
            heading: 'Exemplo com números',
            text: 'Com custo de R$ 15 por falso positivo e R$ 250 por falso negativo, a fórmula dá 15 / 265, ou cerca de 0,057. No simulador, o threshold 0,5 pega só 6 das 50 fraudes e custa cerca de R$ 11.000. Em 0,057, ele pega 26 e o custo cai para cerca de R$ 7.800, mesmo com 129 alarmes falsos.',
          },
          {
            heading: 'Antes de usar a fórmula nos seus dados',
            text: 'Aqui o score é calibrado por construção: entre os casos com score 0,8, cerca de 80% são fraude. Modelos reais nem sempre são assim. Verifique a calibration do seu modelo ou procure o threshold de menor custo em dados de validação.',
          },
          {
            heading: 'O accuracy paradox',
            text: 'Com 0,5% de fraudes, um modelo que responde "não é fraude" para tudo tem 99,5% de accuracy. Mesmo assim, deixa passar as 50 fraudes e custa R$ 12.500. Em classes desbalanceadas, a accuracy sozinha engana.',
          },
        ],
      },
      es: {
        title: 'Threshold óptimo: simulador de costo FP y FN | EstudIAr',
        heading: 'Threshold óptimo: simulador de costo de FP y FN',
        description:
          'Encuentra el threshold de menor costo para un clasificador: ajusta el costo de falso positivo y falso negativo y mira la curva precision-recall.',
        intro:
          'Encuentra el decision threshold que le cuesta menos al negocio. El simulador usa 10.000 transacciones simuladas con fraudes raros y muestra la curva precision-recall, la confusion matrix y el costo total.',
        steps: [
          'Define la tasa de fraude y cuánto separa el modelo las dos clases.',
          'Indica el costo de un falso positivo (falsa alarma) y de un falso negativo (fraude que pasó).',
          'Mueve el threshold y compáralo con el punto de menor costo, calculado por el simulador.',
        ],
        sections: [
          {
            heading: 'Por qué 0,5 casi nunca es el mejor threshold',
            text: 'El valor 0,5 solo es ideal cuando los dos errores cuestan lo mismo y las probabilidades están calibradas. Cuando dejar pasar un fraude cuesta más que una falsa alarma, el threshold ideal baja.',
            formula: 'costo total = FP × costo del FP + FN × costo del FN\nthreshold ideal = costo del FP / (costo del FP + costo del FN)',
          },
          {
            heading: 'Ejemplo con números',
            text: 'Con un costo de US$ 15 por falso positivo y US$ 250 por falso negativo, la fórmula da 15 / 265, o cerca de 0,057. En el simulador, el threshold 0,5 detecta solo 6 de los 50 fraudes y cuesta cerca de US$ 11.000. En 0,057, detecta 26 y el costo baja a cerca de US$ 7.800, incluso con 129 falsas alarmas.',
          },
          {
            heading: 'Antes de usar la fórmula con tus datos',
            text: 'Aquí el score está calibrado por construcción: entre los casos con score 0,8, cerca del 80% son fraude. Los modelos reales no siempre son así. Verifica la calibration de tu modelo o busca el threshold de menor costo en datos de validación.',
          },
          {
            heading: 'La accuracy paradox',
            text: 'Con 0,5% de fraudes, un modelo que responde "no es fraude" a todo tiene 99,5% de accuracy. Aun así, deja pasar los 50 fraudes y cuesta US$ 12.500. Con clases desbalanceadas, la accuracy sola engaña.',
          },
        ],
      },
    },
  },
  {
    id: 'gradient-descent',
    weeks: [3],
    text: {
      pt: {
        title: 'Simulador de gradient descent e learning rate | EstudIAr',
        heading: 'Simulador de gradient descent e learning rate',
        description:
          'Veja o gradient descent passo a passo no navegador: mude o learning rate e o peso inicial e observe convergência, oscilação ou divergência.',
        intro:
          'Acompanhe o gradient descent (gradiente descendente) passo a passo em uma função de perda simples. Mude o learning rate e veja quando o treino converge, oscila ou explode.',
        steps: [
          'Escolha o learning rate (η) e o peso inicial.',
          'Clique em "1 Passo" para ver cada atualização, ou em "Simular" para rodar sem parar.',
          'Teste η = 0,12, depois 0,40 e 0,52, e compare os três comportamentos.',
        ],
        sections: [
          {
            heading: 'A regra de atualização',
            text: 'A cada passo, o peso anda no sentido contrário ao do gradiente. O learning rate define o tamanho do passo. Neste simulador, o mínimo fica em w = 1,5.',
            formula: 'w ← w − η × L\'(w)\nL(w) = 2 × (w − 1,5)² + 0,5',
          },
          {
            heading: 'Exemplo com números',
            text: 'Com w = −2,8 e η = 0,12, o gradiente é −17,2 e o próximo peso é −0,736. A distância até o mínimo cai para 52% a cada passo: de 4,3 no início para cerca de 0,16 depois de cinco passos.',
          },
          {
            heading: 'O que acontece quando o learning rate é alto',
            text: 'Nesta função, até η = 0,25 o peso se aproxima sem passar do mínimo. Entre 0,25 e 0,50 ele passa do ponto e volta, cada vez mais perto. Acima de 0,50, cada passo o afasta mais. Esses limites dependem da curvatura da função: em uma rede neural, eles são outros.',
          },
        ],
      },
      es: {
        title: 'Simulador de gradient descent y learning rate | EstudIAr',
        heading: 'Simulador de gradient descent y learning rate',
        description:
          'Mira el gradient descent paso a paso en el navegador: cambia el learning rate y el peso inicial y observa convergencia, oscilación o divergencia.',
        intro:
          'Sigue el gradient descent (descenso de gradiente) paso a paso en una función de pérdida simple. Cambia el learning rate y mira cuándo el entrenamiento converge, oscila o explota.',
        steps: [
          'Elige el learning rate (η) y el peso inicial.',
          'Haz clic en "1 paso" para ver cada actualización, o en "Simular" para ejecutarlo de forma continua.',
          'Prueba η = 0,12, luego 0,40 y 0,52, y compara los tres comportamientos.',
        ],
        sections: [
          {
            heading: 'La regla de actualización',
            text: 'En cada paso, el peso avanza en sentido contrario al del gradiente. El learning rate define el tamaño del paso. En este simulador, el mínimo está en w = 1,5.',
            formula: 'w ← w − η × L\'(w)\nL(w) = 2 × (w − 1,5)² + 0,5',
          },
          {
            heading: 'Ejemplo con números',
            text: 'Con w = −2,8 y η = 0,12, el gradiente es −17,2 y el próximo peso es −0,736. La distancia hasta el mínimo baja al 52% en cada paso: de 4,3 al inicio a cerca de 0,16 después de cinco pasos.',
          },
          {
            heading: 'Qué pasa cuando el learning rate es alto',
            text: 'En esta función, hasta η = 0,25 el peso se acerca sin pasarse del mínimo. Entre 0,25 y 0,50 se pasa y vuelve, cada vez más cerca. Por encima de 0,50, cada paso lo aleja más. Esos límites dependen de la curvatura de la función: en una red neuronal, son otros.',
          },
        ],
      },
    },
  },
];

export function labPage(id: LabId): LabPage {
  return LABS.find((lab) => lab.id === id)!;
}
