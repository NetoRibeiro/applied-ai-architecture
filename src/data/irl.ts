/**
 * Seção IRL (In Real Life): os projetos públicos e as semanas da trilha que
 * cada módulo usa. Lido pelo React (IrlView, ConceptReaderView) e pelo
 * servidor (seo.ts), então não pode importar nada do navegador.
 *
 * Ao terminar um módulo: troque `planned` por `done` e preencha textos e
 * links. Os números vêm do README do projeto; não escreva aqui um resultado
 * que não está lá.
 */
import type { Lang } from '../i18n/routes.js';

export interface IrlModuleText {
  title: string;
  question: string;
  /** Ausentes nos módulos planejados. */
  test?: string;
  result?: string;
  limit?: string;
  /** Tema do módulo que não tem semana própria na trilha. */
  beyond?: string;
}

export interface IrlModule {
  /** Também é a âncora na página: /irl#growth-02. */
  id: string;
  number: string;
  status: 'done' | 'planned';
  /** Semanas da trilha que tratam do mesmo assunto. */
  weeks: number[];
  notebookUrl?: string;
  exerciseColabUrl?: string;
  text: Record<Lang, IrlModuleText>;
}

export interface IrlProject {
  id: string;
  name: string;
  repoUrl: string;
  text: Record<Lang, { summary: string; data: string }>;
  modules: IrlModule[];
}

const GROWTH = 'https://github.com/NetoRibeiro/fotosfy-growth-lab';
const COPILOT = 'https://github.com/NetoRibeiro/fotosfy-copilot';
const growthNotebook = (name: string) => `${GROWTH}/blob/main/notebooks/${name}.ipynb`;
const copilotLinks = (name: string) => ({
  notebookUrl: `${COPILOT}/blob/main/notebooks/${name}_gabarito.ipynb`,
  exerciseColabUrl: `https://colab.research.google.com/github/NetoRibeiro/fotosfy-copilot/blob/main/notebooks/${name}_exercicio.ipynb`,
});

export const IRL_PROJECTS: IrlProject[] = [
  {
    id: 'growth',
    name: 'fotosfy-growth-lab',
    repoUrl: GROWTH,
    text: {
      pt: {
        summary:
          'Quanto cada canal de marketing realmente traz, e como dividir o orçamento antes de gastar o primeiro real.',
        data: 'Os dados do Fotosfy são simulados, com a resposta certa conhecida: dá para medir o erro de cada método. O módulo 04 também usa o Hillstrom, um experimento real de e-mail.',
      },
      es: {
        summary:
          'Cuánto aporta de verdad cada canal de marketing y cómo repartir el presupuesto antes de empezar a gastar.',
        data: 'Los datos de Fotosfy son simulados, con la respuesta correcta conocida: se puede medir el error de cada método. El módulo 04 también usa Hillstrom, un experimento real de correo electrónico.',
      },
    },
    modules: [
      {
        id: 'growth-00',
        number: '00',
        status: 'done',
        weeks: [],
        notebookUrl: growthNotebook('00_simulator'),
        text: {
          pt: {
            title: 'Simulador de aquisição',
            question: 'Como testar um método de medição quando, na vida real, ninguém conhece a resposta certa?',
            test: 'Criar 730 dias de investimento e instalações em 40 regiões de 4 países, guardando o efeito verdadeiro de cada canal.',
            result: 'O custo médio por instalação fica entre US$ 1,50 e 1,90 em todos os canais, mas o da próxima instalação vai de US$ 1,90 a 5,10. A média esconde onde investir.',
            limit: 'Mundo simplificado: os canais não interagem e não há concorrentes.',
            beyond: 'simulação de marketing (adstock e saturação)',
          },
          es: {
            title: 'Simulador de adquisición',
            question: '¿Cómo probar un método de medición cuando, en la vida real, nadie conoce la respuesta correcta?',
            test: 'Crear 730 días de inversión e instalaciones en 40 regiones de 4 países, guardando el efecto verdadero de cada canal.',
            result: 'El costo medio por instalación queda entre US$ 1,50 y 1,90 en todos los canales, pero el de la próxima instalación va de US$ 1,90 a 5,10. La media esconde dónde invertir.',
            limit: 'Mundo simplificado: los canales no interactúan y no hay competidores.',
            beyond: 'simulación de marketing (adstock y saturación)',
          },
        },
      },
      {
        id: 'growth-01',
        number: '01',
        status: 'done',
        weeks: [],
        notebookUrl: growthNotebook('01_forecasting'),
        text: {
          pt: {
            title: 'Forecasting de instalações',
            question: 'Quantas instalações teremos nas próximas 8 semanas?',
            test: 'Comparar 5 modelos em 6 janelas de 8 semanas que eles nunca viram, incluindo um baseline simples.',
            result: 'O LightGBM com o plano de investimento errou 6,2% (WAPE), contra 7,5% do baseline. Sem o plano, perdeu para o baseline: 8,0%.',
            limit: 'Os intervalos de 80% cobriram só cerca de 65 a 70% dos casos. E prever não é explicar: em "e se o investimento em social subir 30%?", o modelo captou 42% do efeito real.',
            beyond: 'time series forecasting',
          },
          es: {
            title: 'Forecasting de instalaciones',
            question: '¿Cuántas instalaciones tendremos en las próximas 8 semanas?',
            test: 'Comparar 5 modelos en 6 ventanas de 8 semanas que nunca vieron, incluido un baseline simple.',
            result: 'LightGBM con el plan de inversión tuvo un error del 6,2% (WAPE), frente al 7,5% del baseline. Sin el plan, perdió contra el baseline: 8,0%.',
            limit: 'Los intervalos del 80% cubrieron solo entre el 65 y el 70% de los casos. Y predecir no es explicar: en "¿y si la inversión en social sube un 30%?", el modelo captó el 42% del efecto real.',
            beyond: 'time series forecasting',
          },
        },
      },
      {
        id: 'growth-02',
        number: '02',
        status: 'done',
        weeks: [27, 28, 30],
        notebookUrl: growthNotebook('02_geo_holdout_did'),
        text: {
          pt: {
            title: 'Teste por região com DiD',
            question: 'Quantas instalações o canal social realmente traz?',
            test: 'Desligar o social por 6 semanas em 20 de 40 regiões sorteadas e comparar com as outras 20.',
            result: 'O DiD estimou 20,4 instalações perdidas por região ao dia (IC 95%: 17,7 a 23,0). O valor verdadeiro era 18,7.',
            limit: 'Mede o efeito médio do canal, não o do próximo dólar investido.',
          },
          es: {
            title: 'Prueba por región con DiD',
            question: '¿Cuántas instalaciones aporta de verdad el canal social?',
            test: 'Apagar social durante 6 semanas en 20 de 40 regiones sorteadas y comparar con las otras 20.',
            result: 'El DiD estimó 20,4 instalaciones perdidas por región al día (IC 95%: 17,7 a 23,0). El valor verdadero era 18,7.',
            limit: 'Mide el efecto medio del canal, no el del próximo dólar invertido.',
          },
        },
      },
      {
        id: 'growth-03',
        number: '03',
        status: 'done',
        weeks: [29],
        notebookUrl: growthNotebook('03_paywall_rdd'),
        text: {
          pt: {
            title: 'Desconto no paywall com RDD',
            question: 'O desconto aumenta a conversão? E compensa?',
            test: 'Comparar usuários logo acima e logo abaixo da nota de engajamento que libera um desconto de 40%.',
            result: 'A comparação ingênua dizia +33,5 pontos; o RDD, +6,8 (verdadeiro: +6,0). A conversão sobe, mas a receita do primeiro ano cai US$ 2,13 por usuário em teste.',
            limit: 'Vale só para quem está perto do corte. Se alguém manipular a nota, a estimativa infla; o teste de densidade detectou isso.',
            beyond: 'regression discontinuity (a Semana 29 só apresenta a ideia)',
          },
          es: {
            title: 'Descuento en el paywall con RDD',
            question: '¿El descuento aumenta la conversión? ¿Y compensa?',
            test: 'Comparar usuarios justo por encima y justo por debajo de la puntuación de engagement que activa un descuento del 40%.',
            result: 'La comparación ingenua decía +33,5 puntos; el RDD, +6,8 (verdadero: +6,0). La conversión sube, pero los ingresos del primer año caen US$ 2,13 por usuario en prueba.',
            limit: 'Vale solo para quien está cerca del corte. Si alguien manipula la puntuación, la estimación se infla; la prueba de densidad lo detectó.',
            beyond: 'regression discontinuity (la Semana 29 solo presenta la idea)',
          },
        },
      },
      {
        id: 'growth-04',
        number: '04',
        status: 'done',
        weeks: [27, 29],
        notebookUrl: growthNotebook('04_winback_uplift'),
        text: {
          pt: {
            title: 'Reconquista com uplift',
            question: 'Para quem vale a pena enviar a oferta?',
            test: 'Comparar modelos de uplift com um modelo de resposta comum, em dados simulados e em uma campanha real de e-mail.',
            result: 'Nos dados simulados, o uplift venceu com folga. Na campanha real, o modelo comum venceu em 10 de 10 divisões dos dados.',
            limit: 'A campanha real é de 2008, do varejo dos EUA. A lição é de método: teste se o uplift compensa em cada campanha.',
            beyond: 'uplift modeling (a Semana 29 só apresenta os meta-learners)',
          },
          es: {
            title: 'Recuperación de usuarios con uplift',
            question: '¿A quién vale la pena enviar la oferta?',
            test: 'Comparar modelos de uplift con un modelo de respuesta común, en datos simulados y en una campaña real de correo electrónico.',
            result: 'En los datos simulados, el uplift ganó con holgura. En la campaña real, el modelo común ganó en 10 de 10 divisiones de los datos.',
            limit: 'La campaña real es de 2008, del comercio minorista de EE. UU. La lección es de método: prueba si el uplift compensa en cada campaña.',
            beyond: 'uplift modeling (la Semana 29 solo presenta los meta-learners)',
          },
        },
      },
      {
        id: 'growth-05',
        number: '05',
        status: 'done',
        weeks: [27],
        notebookUrl: growthNotebook('05_mmm_allocation'),
        text: {
          pt: {
            title: 'MMM e divisão do orçamento',
            question: 'Como dividir o orçamento entre os canais?',
            test: 'Ajustar 4 versões de um MMM bayesiano e conferir cada uma contra um teste por região.',
            result: 'O modelo simples dava à busca 163% de crédito a mais. Com controle de demanda e o teste por região, o erro caiu para 6%, e ajustes de até 10% por canal capturaram 94% do ganho possível.',
            limit: 'Mudanças grandes ainda pioravam o resultado: mesmo o melhor modelo erra o custo da próxima instalação.',
            beyond: 'marketing mix modeling',
          },
          es: {
            title: 'MMM y reparto del presupuesto',
            question: '¿Cómo repartir el presupuesto entre los canales?',
            test: 'Ajustar 4 versiones de un MMM bayesiano y contrastar cada una con una prueba por región.',
            result: 'El modelo simple daba a búsqueda un 163% de crédito de más. Con control de demanda y la prueba por región, el error bajó al 6%, y ajustes de hasta el 10% por canal capturaron el 94% de la ganancia posible.',
            limit: 'Los cambios grandes todavía empeoraban el resultado: incluso el mejor modelo falla en el costo de la próxima instalación.',
            beyond: 'marketing mix modeling',
          },
        },
      },
    ],
  },
  {
    id: 'copilot',
    name: 'fotosfy-copilot',
    repoUrl: COPILOT,
    text: {
      pt: {
        summary:
          'Um copiloto de IA para um app de fotos, módulo a módulo: do problema de negócio ao serviço no ar. Cada módulo tem leitura, exercício com correção automática e perguntas de entrevista.',
        data: 'Os dados do Fotosfy são simulados. O módulo 02 usa o Banking77, com perguntas reais de clientes de um banco, em inglês. A central de ajuda e as perguntas do módulo 03 são sintéticas.',
      },
      es: {
        summary:
          'Un copiloto de IA para una app de fotos, módulo a módulo: del problema de negocio al servicio en producción. Cada módulo tiene lectura, ejercicio con corrección automática y preguntas de entrevista, en portugués.',
        data: 'Los datos de Fotosfy son simulados. El módulo 02 usa Banking77, con preguntas reales de clientes de un banco, en inglés. El centro de ayuda y las preguntas del módulo 03 son sintéticos.',
      },
    },
    modules: [
      {
        id: 'copilot-00',
        number: '00',
        status: 'done',
        weeks: [1, 32],
        ...copilotLinks('00_problema_e_metricas'),
        text: {
          pt: {
            title: 'Problema e métricas',
            question: 'Qual dos dois bots de suporte vale a pena?',
            test: 'Comparar os dois pela precisão e pelo custo do erro, não só pelos chamados que encerram.',
            result: 'O bot A encerra 74% dos chamados, mas acerta 66% deles. O B encerra 55% e acerta 91%. Para empatar, é preciso acertar 86%: só o B compensa.',
            limit: 'O ponto de equilíbrio depende dos custos supostos: US$ 4 por chamado resolvido e US$ 25 por erro.',
          },
          es: {
            title: 'Problema y métricas',
            question: '¿Cuál de los dos bots de soporte vale la pena?',
            test: 'Comparar los dos por la precisión y por el costo del error, no solo por los tickets que cierran.',
            result: 'El bot A cierra el 74% de los tickets, pero acierta en el 66% de ellos. El B cierra el 55% y acierta en el 91%. Para empatar hay que acertar el 86%: solo el B compensa.',
            limit: 'El punto de equilibrio depende de los costos supuestos: US$ 4 por ticket resuelto y US$ 25 por error.',
          },
        },
      },
      {
        id: 'copilot-01',
        number: '01',
        status: 'done',
        weeks: [],
        ...copilotLinks('01_sql_funil_e_cohorts'),
        text: {
          pt: {
            title: 'SQL: funil e cohorts',
            question: 'Qual canal converte melhor?',
            test: 'Calcular o funil com SQL, por canal e por cohort, com cada resposta conferida por um segundo caminho.',
            result: 'Há duas respostas certas: busca vence do teste para o pago (37%); social vence da instalação para o pago (12%). Sem definir a métrica, a pergunta não tem resposta única.',
            limit: 'Cohorts recentes ainda não tiveram tempo de converter e não podem ser comparados com os antigos.',
            beyond: 'SQL analítico',
          },
          es: {
            title: 'SQL: embudo y cohorts',
            question: '¿Qué canal convierte mejor?',
            test: 'Calcular el embudo con SQL, por canal y por cohort, con cada respuesta comprobada por un segundo camino.',
            result: 'Hay dos respuestas correctas: búsqueda gana de la prueba al pago (37%); social gana de la instalación al pago (12%). Sin definir la métrica, la pregunta no tiene una respuesta única.',
            limit: 'Los cohorts recientes aún no tuvieron tiempo de convertir y no se pueden comparar con los antiguos.',
            beyond: 'SQL analítico',
          },
        },
      },
      {
        id: 'copilot-02',
        number: '02',
        status: 'done',
        weeks: [9, 10],
        ...copilotLinks('02_classificador_de_intencao'),
        text: {
          pt: {
            title: 'Classificador de intenção',
            question: 'Quando um Transformer compensa frente a um baseline simples?',
            test: 'Ajustar o DistilBERT em PyTorch e compará-lo com TF-IDF + regressão logística em 3.080 perguntas de teste, com 77 intenções.',
            result: 'O Transformer acertou 92,0%, contra 88,4% do baseline: +3,5 pontos (IC 95%: +2,5 a +4,6). Com só 10 exemplos por intenção, a vantagem na validação foi de 13 pontos.',
            limit: 'Um único treino (uma seed), com perguntas de banco em inglês. O resultado não se transfere para perguntas em português sobre um app de fotos.',
          },
          es: {
            title: 'Clasificador de intención',
            question: '¿Cuándo compensa un Transformer frente a un baseline simple?',
            test: 'Ajustar DistilBERT en PyTorch y compararlo con TF-IDF + regresión logística en 3.080 preguntas de prueba, con 77 intenciones.',
            result: 'El Transformer acertó el 92,0%, frente al 88,4% del baseline: +3,5 puntos (IC 95%: +2,5 a +4,6). Con solo 10 ejemplos por intención, la ventaja en la validación fue de 13 puntos.',
            limit: 'Un único entrenamiento (una seed), con preguntas de banco en inglés. El resultado no se transfiere a preguntas en portugués sobre una app de fotos.',
          },
        },
      },
      {
        id: 'copilot-03',
        number: '03',
        status: 'done',
        weeks: [13, 14, 16],
        ...copilotLinks('03_rag_suporte'),
        text: {
          pt: {
            title: 'RAG para o suporte',
            question: 'Como responder citando a fonte e recusar quando ela não existe?',
            test: 'Comparar BM25, busca semântica e busca híbrida com reranking, e medir respostas e recusas em 52 perguntas de teste, 16 delas sem resposta na central.',
            result: 'Com reranking, o trecho certo ficou entre os 3 primeiros em 83% das perguntas, contra 50% do BM25. O limiar barrou as 16 sem resposta; sem ele, o LLM afirmou algo sem apoio em 10 delas.',
            limit: 'Ainda não serve para usuários: recusou 24 das 36 perguntas que tinham resposta e, das 10 que respondeu, 8 estavam certas. A central e as perguntas são sintéticas.',
          },
          es: {
            title: 'RAG para soporte',
            question: '¿Cómo responder citando la fuente y negarse cuando no existe?',
            test: 'Comparar BM25, búsqueda semántica y búsqueda híbrida con reranking, y medir respuestas y negativas en 52 preguntas de prueba, 16 de ellas sin respuesta en el centro de ayuda.',
            result: 'Con reranking, el fragmento correcto quedó entre los 3 primeros en el 83% de las preguntas, frente al 50% de BM25. El umbral bloqueó las 16 sin respuesta; sin él, el LLM afirmó algo sin respaldo en 10 de ellas.',
            limit: 'Todavía no sirve para usuarios: rechazó 24 de las 36 preguntas que tenían respuesta y, de las 10 que respondió, 8 eran correctas. El centro de ayuda y las preguntas son sintéticos.',
          },
        },
      },
      {
        id: 'copilot-04',
        number: '04',
        status: 'done',
        weeks: [26],
        ...copilotLinks('04_agent_text_to_sql'),
        text: {
          pt: {
            title: 'Agent de text-to-SQL',
            question: 'Como deixar um agent consultar dados com segurança?',
            test: 'Trancar o banco e comparar, com o mesmo LLM, só o schema, schema com contexto e tabelas preparadas, em 39 perguntas de teste com resposta nos dados e 20 vagas ou sem resposta.',
            result: 'As tabelas preparadas acertaram 64%, contra 28% com só o schema. O LLM chegou a escrever DELETE, DROP e UPDATE, e o validador com a conexão trancada impediu a execução.',
            limit: 'Ainda não serve para o time: das 37 perguntas que respondeu, errou 12 sem avisar, e só pediu esclarecimento em 3 das 12 vagas. A vantagem sobre o prompt com contexto (49%) não é conclusiva. As perguntas são sintéticas.',
          },
          es: {
            title: 'Agent de text-to-SQL',
            question: '¿Cómo dejar que un agent consulte datos de forma segura?',
            test: 'Blindar la base de datos y comparar, con el mismo LLM, solo el schema, schema con contexto y tablas preparadas, en 39 preguntas de prueba con respuesta en los datos y 20 vagas o sin respuesta.',
            result: 'Las tablas preparadas acertaron el 64%, frente al 28% con solo el schema. El LLM llegó a escribir DELETE, DROP y UPDATE, y el validador con la conexión blindada impidió la ejecución.',
            limit: 'Todavía no sirve para el equipo: de las 37 preguntas que respondió, falló 12 sin avisar, y solo pidió una aclaración en 3 de las 12 vagas. La ventaja sobre el prompt con contexto (49%) no es concluyente. Las preguntas son sintéticas.',
          },
        },
      },
      {
        id: 'copilot-05',
        number: '05',
        status: 'planned',
        weeks: [16, 21, 27],
        text: {
          pt: { title: 'Avaliação estatística', question: 'A versão nova é melhor ou foi sorte?' },
          es: { title: 'Evaluación estadística', question: '¿La versión nueva es mejor o fue suerte?' },
        },
      },
      {
        id: 'copilot-06',
        number: '06',
        status: 'planned',
        weeks: [23, 25],
        text: {
          pt: { title: 'Serving', question: 'Quanto custa e quanto demora cada resposta no ar?' },
          es: { title: 'Serving', question: '¿Cuánto cuesta y cuánto tarda cada respuesta en producción?' },
        },
      },
      {
        id: 'copilot-07',
        number: '07',
        status: 'planned',
        weeks: [31, 32],
        text: {
          pt: { title: 'Comunicação', question: 'Como explicar a decisão para Produto e negócio?' },
          es: { title: 'Comunicación', question: '¿Cómo explicar la decisión a Producto y negocio?' },
        },
      },
    ],
  },
];

const PT = {
  kicker: 'IRL · In Real Life',
  heading: 'Onde o estudo vira decisão',
  intro:
    'A trilha ensina o conceito. Aqui ele é usado em um problema de negócio: uma pergunta, um teste, um resultado e o limite do que dá para concluir. O cenário é inspirado no Fotosfy, meu app de fotos, que já está no ar.',
  honesty: 'Os números daqui são simulados e não vêm do app real. Eles mostram como medir e decidir, não resultados de uma empresa.',
  counts: (done: number, planned: number) =>
    planned ? `${done} módulos prontos, ${planned} planejados` : `${done} módulos prontos`,
  repo: 'Ver no GitHub',
  test: 'Teste',
  result: 'Resultado',
  limit: 'Limite',
  inTrack: 'Na trilha',
  beyond: 'Além da trilha',
  week: 'Semana',
  planned: 'Próximos módulos',
  plannedNote: 'Planejados, ainda sem resultado.',
  notebook: 'Notebook resolvido',
  exercise: 'Exercício no Colab',
  newTab: '(abre em nova aba)',
  readerHeading: 'Veja na vida real',
  readerIntro: 'Este assunto em uso nos projetos da seção IRL:',
};

/** Textos da página, usados também no HTML que o servidor entrega. */
export const IRL_TEXT: Record<Lang, typeof PT> = {
  pt: PT,
  es: {
    kicker: 'IRL · In Real Life',
    heading: 'Donde el estudio se vuelve decisión',
    intro:
      'La ruta enseña el concepto. Aquí se usa en un problema de negocio: una pregunta, una prueba, un resultado y el límite de lo que se puede concluir. El escenario se inspira en Fotosfy, mi app de fotos, que ya está en línea.',
    honesty: 'Los números de aquí son simulados y no vienen de la app real. Muestran cómo medir y decidir, no resultados de una empresa.',
    counts: (done, planned) =>
      planned ? `${done} módulos listos, ${planned} planificados` : `${done} módulos listos`,
    repo: 'Ver en GitHub',
    test: 'Prueba',
    result: 'Resultado',
    limit: 'Límite',
    inTrack: 'En la ruta',
    beyond: 'Más allá de la ruta',
    week: 'Semana',
    planned: 'Próximos módulos',
    plannedNote: 'Planificados, todavía sin resultado.',
    notebook: 'Notebook resuelto',
    exercise: 'Ejercicio en Colab (en portugués)',
    newTab: '(se abre en una pestaña nueva)',
    readerHeading: 'Míralo en la vida real',
    readerIntro: 'Este tema en uso en los proyectos de la sección IRL:',
  },
};

/** Módulos prontos ligados a uma semana, para o aviso dentro da leitura. */
export function irlModulesForWeek(week: number): Array<{ project: IrlProject; module: IrlModule }> {
  return IRL_PROJECTS.flatMap((project) =>
    project.modules
      .filter((module) => module.status === 'done' && module.weeks.includes(week))
      .map((module) => ({ project, module })),
  );
}
