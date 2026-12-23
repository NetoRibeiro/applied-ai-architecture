/**
 * Catálogo da trilha (fases e semanas) nas duas línguas. O servidor monta
 * um WeekMeta por idioma; os caminhos dos arquivos em espanhol usam o
 * sufixo `.es` (ver localizedFile).
 */
import { localizedFile, type LabId, type Lang } from './src/i18n/routes.js';
import type { EnvironmentType, PhaseInfo, ValidationStatus, WeekMeta } from './src/types.js';

export const GITHUB_COLAB_BASE =
  'https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/';

type L = Record<Lang, string>;

interface RawPhase {
  id: number;
  slug: string;
  title: L;
  subtitle: L;
  weeksRange: L;
  optional?: boolean;
}

const RAW_PHASES: RawPhase[] = [
  {
    id: 0,
    slug: '00-Phase-0-Nivelamento',
    title: { pt: 'Nivelamento: Conhecimento Mínimo', es: 'Nivelación: Conocimientos Mínimos' },
    subtitle: {
      pt: 'Se não tem certeza de que fará um bom aproveitamento deste curso, comece pela Fase 0.',
      es: 'Si no estás seguro de aprovechar bien este curso, empieza por la Fase 0.',
    },
    weeksRange: { pt: 'Semana 0 · opcional', es: 'Semana 0 · opcional' },
    optional: true,
  },
  {
    id: 1,
    slug: '01-Phase-1-Math-and-ML-Core',
    title: { pt: 'Math Foundations e ML Core', es: 'Math Foundations y ML Core' },
    subtitle: {
      pt: 'Pipelines, linear algebra, calculus, gradient descent e PyTorch tensors.',
      es: 'Pipelines, linear algebra, calculus, gradient descent y PyTorch tensors.',
    },
    weeksRange: { pt: 'Semanas 1–4', es: 'Semanas 1–4' },
  },
  {
    id: 2,
    slug: '02-Phase-2-Deep-Learning',
    title: {
      pt: 'Deep Learning e Ecossistema Hugging Face',
      es: 'Deep Learning y Ecosistema Hugging Face',
    },
    subtitle: {
      pt: 'Training loops, tokenization, self-attention, mini-GPT e encoders.',
      es: 'Training loops, tokenization, self-attention, mini-GPT y encoders.',
    },
    weeksRange: { pt: 'Semanas 5–10', es: 'Semanas 5–10' },
  },
  {
    id: 3,
    slug: '03-Phase-3-Advanced-RAG',
    title: { pt: 'Advanced RAG, Search e Reranking', es: 'Advanced RAG, Search y Reranking' },
    subtitle: {
      pt: 'Embeddings, HNSW, vector DBs, hybrid search, NDCG e faithfulness.',
      es: 'Embeddings, HNSW, vector DBs, hybrid search, NDCG y faithfulness.',
    },
    weeksRange: { pt: 'Semanas 11–16', es: 'Semanas 11–16' },
  },
  {
    id: 4,
    slug: '04-Phase-4-Fine-Tuning',
    title: {
      pt: 'Parameter-Efficient Fine-Tuning (PEFT)',
      es: 'Parameter-Efficient Fine-Tuning (PEFT)',
    },
    subtitle: {
      pt: 'Instruction datasets, LoRA do zero, QLoRA 4-bit, avaliação e DPO.',
      es: 'Instruction datasets, LoRA desde cero, QLoRA 4-bit, evaluación y DPO.',
    },
    weeksRange: { pt: 'Semanas 17–22', es: 'Semanas 17–22' },
  },
  {
    id: 5,
    slug: '05-Phase-5-MLOps-and-Agents',
    title: {
      pt: 'MLOps, Deployment e Agent-First Products',
      es: 'MLOps, Deployment y Agent-First Products',
    },
    subtitle: {
      pt: 'Model serving, batching, MLflow, observability, guardrails e structured outputs.',
      es: 'Model serving, batching, MLflow, observability, guardrails y structured outputs.',
    },
    weeksRange: { pt: 'Semanas 23–26', es: 'Semanas 23–26' },
  },
  {
    id: 6,
    slug: '06-Phase-6-Causal-Inference',
    title: {
      pt: 'Causal Inference e Experimentation',
      es: 'Causal Inference y Experimentation',
    },
    subtitle: {
      pt: 'Cluster A/B tests, Difference-in-Differences, PSM, IV e Synthetic Control.',
      es: 'Cluster A/B tests, Difference-in-Differences, PSM, IV y Synthetic Control.',
    },
    weeksRange: { pt: 'Semanas 27–30', es: 'Semanas 27–30' },
  },
  {
    id: 7,
    slug: '07-Phase-7-Governance-and-Scale',
    title: {
      pt: 'Governance e Engineering at Scale',
      es: 'Governance y Engineering at Scale',
    },
    subtitle: {
      pt: 'ADRs, RFCs, reprodutibilidade com um comando, OEC e capstone final.',
      es: 'ADRs, RFCs, reproducibilidad con un comando, OEC y capstone final.',
    },
    weeksRange: { pt: 'Semanas 31–32', es: 'Semanas 31–32' },
  },
];

interface RawWeekDef {
  week: number;
  phase: number;
  title: L;
  environment: EnvironmentType;
  subFolder?: string;
  labId?: LabId;
  labTitle?: string;
}

const w = (pt: string, es: string): L => ({ pt, es });

const WEEK_DEFS: RawWeekDef[] = [
  { week: 0, phase: 0, title: w('Nivelamento: Python, pandas e o Primeiro Modelo', 'Nivelación: Python, pandas y el Primer Modelo'), environment: 'CPU' },
  { week: 1, phase: 1, title: w('Scikit-Learn Pipelines e o Accuracy Paradox', 'Scikit-Learn Pipelines y la Accuracy Paradox'), environment: 'CPU', subFolder: '01-sklearn-pipelines', labId: 'threshold-cost', labTitle: 'Accuracy Paradox & Cost-Sensitive Thresholding' },
  { week: 2, phase: 1, title: w('A Geometria dos Dados: Linear Algebra com NumPy', 'La Geometría de los Datos: Linear Algebra con NumPy'), environment: 'CPU', subFolder: '02-linear-algebra-numpy', labId: 'vector-cosine', labTitle: 'Vector Geometry & Cosine Similarity' },
  { week: 3, phase: 1, title: w('O Motor do Aprendizado: Calculus e Gradient Descent', 'El Motor del Aprendizaje: Calculus y Gradient Descent'), environment: 'CPU', subFolder: '03-calculus-gradient', labId: 'gradient-descent', labTitle: 'Gradient Descent & Learning Rate Stability' },
  { week: 4, phase: 1, title: w('A Ponte para Tensors: PyTorch e Autograd', 'El Puente hacia los Tensors: PyTorch y Autograd'), environment: 'T4 GPU', subFolder: '04-pytorch-tensors' },
  { week: 5, phase: 2, title: w('O Training Loop: nn.Module, DataLoader e MLP', 'El Training Loop: nn.Module, DataLoader y MLP'), environment: 'CPU' },
  { week: 6, phase: 2, title: w('Tokenization, Embeddings e um Bigram Language Model', 'Tokenization, Embeddings y un Bigram Language Model'), environment: 'CPU' },
  { week: 7, phase: 2, title: w('Self-Attention do Zero', 'Self-Attention desde Cero'), environment: 'CPU' },
  { week: 8, phase: 2, title: w('Montando um Mini-GPT', 'Construyendo un Mini-GPT'), environment: 'T4 GPU' },
  { week: 9, phase: 2, title: w('Hugging Face por Dentro: Tokenizers, Hidden States e Generation', 'Hugging Face por Dentro: Tokenizers, Hidden States y Generation'), environment: 'T4 GPU' },
  { week: 10, phase: 2, title: w('Projeto: Fine-Tuning de um Encoder com Training Loop Manual', 'Proyecto: Fine-Tuning de un Encoder con Training Loop Manual'), environment: 'T4 GPU' },
  { week: 11, phase: 3, title: w('Embeddings e Semantic Search (Exact vs. HNSW)', 'Embeddings y Semantic Search (Exact vs. HNSW)'), environment: 'T4 GPU', labId: 'vector-cosine', labTitle: 'Vector Geometry & Cosine Similarity' },
  { week: 12, phase: 3, title: w('Vector Databases: Qdrant, pgvector e Metadata Filtering', 'Vector Databases: Qdrant, pgvector y Metadata Filtering'), environment: 'CPU' },
  { week: 13, phase: 3, title: w('Chunking e o Primeiro RAG Pipeline', 'Chunking y el Primer RAG Pipeline'), environment: 'T4 GPU' },
  { week: 14, phase: 3, title: w('Hybrid Search e Multi-Stage Reranking', 'Hybrid Search y Multi-Stage Reranking'), environment: 'T4 GPU' },
  { week: 15, phase: 3, title: w('Ranking Metrics: Recall@K, MRR e NDCG', 'Ranking Metrics: Recall@K, MRR y NDCG'), environment: 'CPU', labId: 'ranking-metrics', labTitle: 'RAG Ranking Metrics (Recall@K, MRR, NDCG@K)' },
  { week: 16, phase: 3, title: w('RAG Evaluation: Faithfulness, Context e Capstone', 'RAG Evaluation: Faithfulness, Context y Capstone'), environment: 'T4 GPU' },
  { week: 17, phase: 4, title: w('Instruction Dataset Engineering (JSONL)', 'Instruction Dataset Engineering (JSONL)'), environment: 'CPU' },
  { week: 18, phase: 4, title: w('LoRA do Zero: a Matemática do Low Rank', 'LoRA desde Cero: la Matemática del Low Rank'), environment: 'CPU' },
  { week: 19, phase: 4, title: w('Fine-Tuning com PEFT/LoRA', 'Fine-Tuning con PEFT/LoRA'), environment: 'T4 GPU' },
  { week: 20, phase: 4, title: w('QLoRA: 4-bit Quantization', 'QLoRA: 4-bit Quantization'), environment: 'T4 GPU' },
  { week: 21, phase: 4, title: w('Avaliando o Fine-Tuned Model', 'Evaluando el Fine-Tuned Model'), environment: 'T4 GPU' },
  { week: 22, phase: 4, title: w('Preference Alignment: DPO do Zero', 'Preference Alignment: DPO desde Cero'), environment: 'T4 GPU' },
  { week: 23, phase: 5, title: w('Model Serving: Latency, Throughput e Batching', 'Model Serving: Latency, Throughput y Batching'), environment: 'T4 GPU', labId: 'llm-serving', labTitle: 'LLM Serving, KV-Cache & Batching Planner' },
  { week: 24, phase: 5, title: w('Experiment Tracking e Model Registry com MLflow', 'Experiment Tracking y Model Registry con MLflow'), environment: 'CPU' },
  { week: 25, phase: 5, title: w('Observability e Guardrails', 'Observability y Guardrails'), environment: 'CPU' },
  { week: 26, phase: 5, title: w('Agent-First Analytics: Structured Outputs para Agents', 'Agent-First Analytics: Structured Outputs para Agents'), environment: 'CPU' },
  { week: 27, phase: 6, title: w('A/B Tests, Statistical Power e Spillover em Redes', 'A/B Tests, Statistical Power y Spillover en Redes'), environment: 'CPU' },
  { week: 28, phase: 6, title: w('Difference-in-Differences (DiD)', 'Difference-in-Differences (DiD)'), environment: 'CPU' },
  { week: 29, phase: 6, title: w('Propensity Score Matching e Instrumental Variables', 'Propensity Score Matching e Instrumental Variables'), environment: 'CPU' },
  { week: 30, phase: 6, title: w('Synthetic Control', 'Synthetic Control'), environment: 'CPU' },
  { week: 31, phase: 7, title: w('RFCs, ADRs e Reproducibility com um Comando', 'RFCs, ADRs y Reproducibility con un Comando'), environment: 'CPU' },
  { week: 32, phase: 7, title: w('OEC: a Métrica Certa e o Capstone Final', 'OEC: la Métrica Correcta y el Capstone Final'), environment: 'CPU' },
];

/**
 * Título de busca de cada semana (<title> e Open Graph): começa pelo termo que
 * as pessoas pesquisam e cabe em ~60 caracteres com " | EstudIAr". O nome da
 * semana dentro do site continua sendo `title`.
 */
const SEO_TITLES: Record<number, L> = {
  0: w('Python e pandas para Machine Learning: comece aqui', 'Python y pandas para Machine Learning: empieza aquí'),
  1: w('Accuracy paradox e pipelines no scikit-learn', 'Accuracy paradox y pipelines en scikit-learn'),
  2: w('Álgebra linear com NumPy para Machine Learning', 'Álgebra lineal con NumPy para Machine Learning'),
  3: w('Gradient descent e backpropagation explicados', 'Gradient descent y backpropagation explicados'),
  4: w('PyTorch: tensors, autograd e GPU na prática', 'PyTorch: tensors, autograd y GPU en la práctica'),
  5: w('Training loop no PyTorch: DataLoader e MLP', 'Training loop en PyTorch: DataLoader y MLP'),
  6: w('Tokenization e embeddings: como o LLM lê texto', 'Tokenization y embeddings: cómo lee texto un LLM'),
  7: w('Self-attention do zero: Query, Key e Value', 'Self-attention desde cero: Query, Key y Value'),
  8: w('Mini-GPT do zero: como montar um Transformer', 'Mini-GPT desde cero: cómo montar un Transformer'),
  9: w('Hugging Face Transformers: tokenizers e generation', 'Hugging Face Transformers: tokenizers y generation'),
  10: w('Fine-tuning de um encoder com PyTorch na prática', 'Fine-tuning de un encoder con PyTorch paso a paso'),
  11: w('Semantic search com embeddings e HNSW', 'Semantic search con embeddings y HNSW'),
  12: w('Qdrant ou pgvector? Bancos de dados vetoriais', '¿Qdrant o pgvector? Bases de datos vectoriales'),
  13: w('RAG na prática: chunking e primeiro pipeline', 'RAG en la práctica: chunking y primer pipeline'),
  14: w('Hybrid search no RAG: BM25, fusion e reranking', 'Hybrid search en RAG: BM25, fusion y reranking'),
  15: w('NDCG, MRR e Recall@K: métricas de ranking', 'NDCG, MRR y Recall@K: métricas de ranking'),
  16: w('Como avaliar RAG: faithfulness e golden set', 'Cómo evaluar RAG: faithfulness y golden set'),
  17: w('Dataset para fine-tuning de LLM em JSONL', 'Dataset para fine-tuning de LLM en JSONL'),
  18: w('LoRA do zero: a matemática explicada', 'LoRA desde cero: la matemática explicada'),
  19: w('Fine-tuning de LLM com LoRA e PEFT', 'Fine-tuning de LLM con LoRA y PEFT'),
  20: w('QLoRA: o que é e como funciona em 4-bit', 'QLoRA: qué es y cómo funciona en 4-bit'),
  21: w('Como avaliar um LLM depois do fine-tuning', 'Cómo evaluar un LLM después del fine-tuning'),
  22: w('DPO do zero: o que é e a diferença para RLHF', 'DPO desde cero: qué es y su diferencia con RLHF'),
  23: w('LLM em produção: latency, KV cache e batching', 'LLM en producción: latency, KV cache y batching'),
  24: w('MLflow na prática: tracking e model registry', 'MLflow en la práctica: tracking y model registry'),
  25: w('Guardrails e observability para LLMs', 'Guardrails y observability para LLMs'),
  26: w('AI agents: tool calling, MCP e structured outputs', 'AI agents: tool calling, MCP y structured outputs'),
  27: w('Teste A/B: sample size, power e interference', 'Test A/B: sample size, power e interference'),
  28: w('Diferenças em Diferenças (DiD) em Python', 'Diferencias en Diferencias (DiD) en Python'),
  29: w('Propensity Score Matching (PSM) em Python', 'Propensity Score Matching (PSM) en Python'),
  30: w('Controle Sintético (Synthetic Control) em Python', 'Control Sintético (Synthetic Control) en Python'),
  31: w('ADR e RFC: como documentar decisões de arquitetura', 'ADR y RFC: cómo documentar decisiones de arquitectura'),
  32: w('OEC: como escolher a métrica de um experimento', 'OEC: cómo elegir la métrica de un experimento'),
};

const SUBSTITUTE_WEEKS = new Set([9, 11, 13, 14, 16, 19, 21, 22, 23]);
const SYNTAX_ONLY_WEEKS = new Set([10, 20]);

function getValidationInfo(week: number, lang: Lang): { status: ValidationStatus; note?: string } {
  const es = lang === 'es';
  if (SYNTAX_ONLY_WEEKS.has(week)) {
    return {
      status: 'Syntax Verified',
      note:
        week === 10
          ? es
            ? 'Requiere descargar el dataset AG News en Colab.'
            : 'Requer download do dataset AG News no Colab.'
          : es
            ? 'La Parte B (QLoRA con bitsandbytes) requiere GPU CUDA.'
            : 'Parte B (QLoRA com bitsandbytes) requer GPU CUDA.',
    };
  }
  if (SUBSTITUTE_WEEKS.has(week)) {
    return {
      status: 'Substitute Model Validated',
      note: es
        ? 'Validado con un modelo mínimo sustituto; ejecútalo en la GPU T4 para resultados completos.'
        : 'Validado com modelo mínimo substituto; execute na T4 GPU para resultados completos.',
    };
  }
  if (week === 12) {
    return {
      status: 'End-to-End Validated',
      note: es
        ? 'Ejecutado de punta a punta (excepto la celda opcional de pgvector).'
        : 'Executado de ponta a ponta (exceto célula opcional de pgvector).',
    };
  }
  return { status: 'End-to-End Validated' };
}

function buildPhases(lang: Lang): PhaseInfo[] {
  return RAW_PHASES.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title[lang],
    subtitle: p.subtitle[lang],
    weeksRange: p.weeksRange[lang],
    optional: p.optional,
  }));
}

function buildWeekMeta(def: RawWeekDef, lang: Lang): WeekMeta {
  const phase = RAW_PHASES.find((p) => p.id === def.phase)!;
  const pad = String(def.week).padStart(2, '0');
  const baseDir = def.subFolder ? `${phase.slug}/${def.subFolder}` : phase.slug;
  const conceptRelativePath = localizedFile(`${baseDir}/docs/Semana-${pad}-Conceitos.md`, lang);
  const exerciseRelativePath = localizedFile(`${baseDir}/notebooks/semana_${pad}_exercicio.ipynb`, lang);
  const gabaritoRelativePath = localizedFile(`${baseDir}/notebooks/semana_${pad}_gabarito.ipynb`, lang);
  const val = getValidationInfo(def.week, lang);

  return {
    week: def.week,
    phase: def.phase,
    phaseTitle: phase.title[lang],
    title: def.title[lang],
    seoTitle: `${SEO_TITLES[def.week][lang]} | EstudIAr`,
    environment: def.environment,
    validationStatus: val.status,
    validationNote: val.note,
    colabExerciseUrl: GITHUB_COLAB_BASE + exerciseRelativePath,
    colabGabaritoUrl: GITHUB_COLAB_BASE + gabaritoRelativePath,
    conceptRelativePath,
    exerciseRelativePath,
    gabaritoRelativePath,
    hasInteractiveLab: Boolean(def.labId),
    labId: def.labId,
    labTitle: def.labTitle,
    optional: phase.optional,
  };
}

export interface Curriculum {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
}

export const CURRICULUM: Record<Lang, Curriculum> = {
  pt: { phases: buildPhases('pt'), weeks: WEEK_DEFS.map((d) => buildWeekMeta(d, 'pt')) },
  es: { phases: buildPhases('es'), weeks: WEEK_DEFS.map((d) => buildWeekMeta(d, 'es')) },
};

/** Marcadores de lacuna nos notebooks de exercício. */
export const TODO_MARKERS = ['# [SEU CÓDIGO AQUI]', '# [TU CÓDIGO AQUÍ]'];
