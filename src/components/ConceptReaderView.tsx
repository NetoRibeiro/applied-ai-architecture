import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  LogIn,
  Moon,
  PenLine,
  Sun,
  Trash2,
} from 'lucide-react';
import { countCompletedSteps, createEmptyWeekLog, useWeeklySteps } from './LogbookView';
import { IRL_TEXT, irlModulesForWeek } from '../data/irl';
import AppLink from './AppLink';
import { defineText, labPath, useLang, viewPath, weekPath, type LabId } from '../i18n';
import WeekTimeTrack from './WeekTimeTrack';
import type {
  LogbookEntry,
  PhaseInfo,
  WeekDetail,
  WeekLogState,
  WeekMeta,
  WeeklyStepId,
} from '../types';

type QuestionKind = 'self' | 'interviewer';

interface ConceptQuestion {
  number: number;
  text: string;
}

const TEXT = defineText({
  pt: {
    selfPrefix: 'Autoavaliação',
    interviewPrefix: 'Entrevista',
    question: 'Pergunta',
    interviewerQuestion: 'Pergunta do entrevistador',
    answer: 'Resposta:',
    phase: 'Fase',
    week: 'Semana',
    loadFailed: 'Falha ao carregar os dados desta semana.',
    unknownError: 'Erro desconhecido.',
    savedFeedback: (prefix: string, q: number, today: string, phase: number, week: string) =>
      `${prefix} · Pergunta ${q} salva no LogBook (${today} · Fase ${phase} · Semana ${week}).`,
    trackIndex: 'Índice da Trilha',
    loadingWeek: (w: number) => `Carregando conteúdo da Semana ${w}...`,
    weekDone: 'Semana Concluída',
    completeAll: 'Concluir Todos os Passos',
    stepsControl: 'Controle de Passos da Semana',
    stepsDone: (n: number) => `${n}/6 concluídos`,
    tabConcept: 'Leitura de Conceito',
    tabNotebook: (n: number) => `Exercício vs. Gabarito (${n} células)`,
    lightMode: 'Modo claro',
    darkMode: 'Modo escuro',
    openLab: 'Abrir Lab Interativo',
    exerciseColab: 'Exercício no Colab',
    gabaritoColab: 'Gabarito no Colab',
    kindInterview: 'Entrevista técnica',
    kindSelf: 'Autoavaliação',
    cancel: 'Cancelar',
    editAnswer: 'Editar resposta',
    answerBtn: 'Responder',
    interviewPh: 'Estruture sua resposta como em uma entrevista técnica e pressione Enter...',
    selfPh: 'Digite sua resposta aqui e pressione Enter ou clique em Salvar...',
    tracking: 'Rastreio:',
    saving: 'Salvando...',
    saveLogbook: 'Salvar no LogBook',
    seeInLogbook: 'Ver no LogBook',
    removeAnswer: (q: number) => `Remover resposta da pergunta ${q}`,
    selfHeading: 'Perguntas de autoavaliação',
    answeredSelf: (n: number, total: number) => `${n}/${total} respondidas no LogBook`,
    openInLogbook: 'Abrir no LogBook',
    guestNote: 'Suas respostas ficam salvas neste navegador e serão vinculadas ao seu LogBook. Entre com Google para salvar na nuvem.',
    pendingNote: 'Sua conta ainda aguarda liberação para gravação em nuvem; por enquanto as respostas ficam salvas localmente.',
    signInGoogle: 'Entrar com Google',
    seeAccess: 'Ver Acesso',
    interviewerHeading: 'Perguntas do entrevistador',
    interviewSim: 'Simulação de entrevista técnica',
    answeredInterview: (n: number, total: number) => `${n}/${total} respondida(s) no LogBook`,
    compareA: 'Compare as células de exercício (',
    compareB: ') com o gabarito resolvido antes de executar no Colab.',
    todoMarker: '# [SEU CÓDIGO AQUI]',
    interviewTest: 'Teste Prático de Entrevista',
    hideAll: 'Ocultar Todos os Gabaritos',
    revealAll: 'Revelar Todos os Gabaritos',
    liveCoding: 'Simulação de Entrevista Técnica · Live Coding',
    cell: (n: number) => `Célula ${n}`,
    containsTodo: 'Contém # [SEU CÓDIGO AQUI]',
    hideGabarito: 'Ocultar Gabarito',
    showGabarito: 'Ver Gabarito',
    copied: 'Copiado',
    copy: 'Copiar',
    exercise: 'Exercício',
    solved: 'Gabarito Resolvido',
    prevWeek: 'Semana Anterior',
    nextWeek: 'Próxima Semana',
  },
  es: {
    selfPrefix: 'Autoevaluación',
    interviewPrefix: 'Entrevista',
    question: 'Pregunta',
    interviewerQuestion: 'Pregunta del entrevistador',
    answer: 'Respuesta:',
    phase: 'Fase',
    week: 'Semana',
    loadFailed: 'No se pudieron cargar los datos de esta semana.',
    unknownError: 'Error desconocido.',
    savedFeedback: (prefix: string, q: number, today: string, phase: number, week: string) =>
      `${prefix} · Pregunta ${q} guardada en el LogBook (${today} · Fase ${phase} · Semana ${week}).`,
    trackIndex: 'Índice de la ruta',
    loadingWeek: (w: number) => `Cargando el contenido de la Semana ${w}...`,
    weekDone: 'Semana completada',
    completeAll: 'Completar todos los pasos',
    stepsControl: 'Control de pasos de la semana',
    stepsDone: (n: number) => `${n}/6 completados`,
    tabConcept: 'Lectura de conceptos',
    tabNotebook: (n: number) => `Ejercicios vs. Solucionario (${n} celdas)`,
    lightMode: 'Modo claro',
    darkMode: 'Modo oscuro',
    openLab: 'Abrir Lab Interactivo',
    exerciseColab: 'Ejercicios en Colab',
    gabaritoColab: 'Solucionario en Colab',
    kindInterview: 'Entrevista técnica',
    kindSelf: 'Autoevaluación',
    cancel: 'Cancelar',
    editAnswer: 'Editar respuesta',
    answerBtn: 'Responder',
    interviewPh: 'Estructura tu respuesta como en una entrevista técnica y pulsa Enter...',
    selfPh: 'Escribe tu respuesta aquí y pulsa Enter o haz clic en Guardar...',
    tracking: 'Registro:',
    saving: 'Guardando...',
    saveLogbook: 'Guardar en el LogBook',
    seeInLogbook: 'Ver en el LogBook',
    removeAnswer: (q: number) => `Eliminar la respuesta de la pregunta ${q}`,
    selfHeading: 'Preguntas de autoevaluación',
    answeredSelf: (n: number, total: number) => `${n}/${total} respondidas en el LogBook`,
    openInLogbook: 'Abrir en el LogBook',
    guestNote: 'Tus respuestas se guardan en este navegador y se vinculan a tu LogBook. Entra con Google para guardarlas en la nube.',
    pendingNote: 'Tu cuenta todavía espera la habilitación para guardar en la nube; por ahora, las respuestas se guardan localmente.',
    signInGoogle: 'Entrar con Google',
    seeAccess: 'Ver acceso',
    interviewerHeading: 'Preguntas del entrevistador',
    interviewSim: 'Simulación de entrevista técnica',
    answeredInterview: (n: number, total: number) => `${n}/${total} respondida(s) en el LogBook`,
    compareA: 'Compara las celdas de ejercicios (',
    compareB: ') con el solucionario antes de ejecutarlas en Colab.',
    todoMarker: '# [TU CÓDIGO AQUÍ]',
    interviewTest: 'Prueba práctica de entrevista',
    hideAll: 'Ocultar todos los solucionarios',
    revealAll: 'Mostrar todos los solucionarios',
    liveCoding: 'Simulación de entrevista técnica · Live Coding',
    cell: (n: number) => `Celda ${n}`,
    containsTodo: 'Contiene # [TU CÓDIGO AQUÍ]',
    hideGabarito: 'Ocultar solucionario',
    showGabarito: 'Ver solucionario',
    copied: 'Copiado',
    copy: 'Copiar',
    exercise: 'Ejercicio',
    solved: 'Solucionario',
    prevWeek: 'Semana anterior',
    nextWeek: 'Semana siguiente',
  },
});

/** Prefixos e sufixos de título das respostas, aceitando as duas línguas. */
const ANSWER_PREFIXES: Record<QuestionKind, string[]> = {
  self: [TEXT.pt.selfPrefix, TEXT.es.selfPrefix],
  interviewer: [TEXT.pt.interviewPrefix, TEXT.es.interviewPrefix],
};
const QUESTION_WORDS = [TEXT.pt.question, TEXT.es.question];

function getTodayLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function extractNumberedSection(
  markdown: string,
  headingRegex: RegExp,
): {
  before: string;
  questions: ConceptQuestion[];
  after: string;
} | null {
  const headingMatch = markdown.match(headingRegex);
  if (!headingMatch || headingMatch.index === undefined) {
    return null;
  }

  const sectionStart = headingMatch.index;
  const contentStart = sectionStart + headingMatch[0].length;
  const rest = markdown.slice(contentStart);
  const nextHeadingMatch = rest.match(/\n##\s+/);
  const sectionBody =
    nextHeadingMatch && nextHeadingMatch.index !== undefined
      ? rest.slice(0, nextHeadingMatch.index)
      : rest;
  const after =
    nextHeadingMatch && nextHeadingMatch.index !== undefined
      ? rest.slice(nextHeadingMatch.index + 1)
      : '';

  const questions: ConceptQuestion[] = [];
  for (const rawLine of sectionBody.split('\n')) {
    const lineMatch = rawLine.trim().match(/^(\d+)\.\s+(.+)$/);
    if (lineMatch) {
      questions.push({
        number: Number(lineMatch[1]),
        text: lineMatch[2].trim(),
      });
    }
  }

  if (questions.length === 0) {
    return null;
  }

  return {
    before: markdown.slice(0, sectionStart).trimEnd(),
    questions,
    after: after.trimStart(),
  };
}

function splitConceptSections(markdown: string): {
  before: string;
  selfCheckQuestions: ConceptQuestion[];
  interviewerQuestions: ConceptQuestion[];
  after: string;
} {
  const selfSection = extractNumberedSection(
    markdown,
    /^##\s+(?:Perguntas de autoavaliação|Preguntas de autoevaluación)\s*$/im,
  );

  if (!selfSection) {
    const interviewerOnly = extractNumberedSection(
      markdown,
      /^##\s+(?:Perguntas do entrevistador|Preguntas del entrevistador)\s*$/im,
    );
    if (!interviewerOnly) {
      return {
        before: markdown,
        selfCheckQuestions: [],
        interviewerQuestions: [],
        after: '',
      };
    }
    return {
      before: interviewerOnly.before,
      selfCheckQuestions: [],
      interviewerQuestions: interviewerOnly.questions,
      after: interviewerOnly.after,
    };
  }

  const interviewerAfterSelf = extractNumberedSection(
    selfSection.after,
    /^##\s+(?:Perguntas do entrevistador|Preguntas del entrevistador)\s*$/im,
  );

  if (!interviewerAfterSelf) {
    return {
      before: selfSection.before,
      selfCheckQuestions: selfSection.questions,
      interviewerQuestions: [],
      after: selfSection.after,
    };
  }

  const combinedBefore =
    interviewerAfterSelf.before.trim().length > 0
      ? `${selfSection.before}\n\n${interviewerAfterSelf.before.trim()}`
      : selfSection.before;

  return {
    before: combinedBefore,
    selfCheckQuestions: selfSection.questions,
    interviewerQuestions: interviewerAfterSelf.questions,
    after: interviewerAfterSelf.after,
  };
}

function extractSavedAnswer(notes: string): string {
  for (const word of ['Resposta:', 'Respuesta:']) {
    for (const marker of [`\n\n${word}\n`, `\n\n${word}`]) {
      const idx = notes.indexOf(marker);
      if (idx >= 0) {
        return notes.slice(idx + marker.length).trim();
      }
    }
  }
  return notes.trim();
}

interface ConceptReaderViewProps {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
  selectedWeek: number;
  initialTab: 'concept' | 'notebook';
  completedWeeks: number[];
  weekLogs: Record<number, WeekLogState>;
  logEntries: LogbookEntry[];
  firebaseConfigured: boolean;
  user: User | null;
  canPersistToCloud: boolean;
  onSelectWeek: (week: number) => void;
  onToggleComplete: (week: number) => void;
  onToggleStep: (week: number, step: WeeklyStepId) => void;
  onUpdateWeekLog: (week: number, patch: Partial<WeekLogState>) => void;
  onOpenLab: (labId: LabId) => void;
  onAddLogEntry: (entry: Omit<LogbookEntry, 'id'>) => Promise<void> | void;
  onUpdateLogEntry: (id: string, entry: Omit<LogbookEntry, 'id'>) => Promise<void> | void;
  onDeleteLogEntry: (id: string) => void;
  onOpenLogbook: (subTab?: 'steps' | 'journal') => void;
  onOpenCurriculum: () => void;
  onOpenGovernance: () => void;
  onSignIn: () => Promise<void>;
  onOpenAccess: () => void;
  onOpenIrl: (moduleId: string) => void;
}

export default function ConceptReaderView({
  phases,
  weeks,
  selectedWeek,
  initialTab,
  completedWeeks,
  weekLogs,
  logEntries,
  firebaseConfigured,
  user,
  canPersistToCloud,
  onSelectWeek,
  onToggleComplete,
  onToggleStep,
  onUpdateWeekLog,
  onOpenLab,
  onAddLogEntry,
  onUpdateLogEntry,
  onDeleteLogEntry,
  onOpenLogbook,
  onOpenCurriculum,
  onOpenGovernance,
  onSignIn,
  onOpenAccess,
  onOpenIrl,
}: ConceptReaderViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const irl = IRL_TEXT[lang];
  const irlModules = irlModulesForWeek(selectedWeek);
  const steps = useWeeklySteps();
  const [tab, setTab] = useState<'concept' | 'notebook'>(initialTab);
  const [detail, setDetail] = useState<WeekDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revealedCells, setRevealedCells] = useState<Record<number, boolean>>({});
  const [revealAll, setRevealAll] = useState(false);
  // Modo de leitura: claro para ler de dia, escuro para codar/estudar à noite.
  // Padrão: a preferência do sistema; a escolha do aluno fica salva no navegador.
  const [readerTheme, setReaderTheme] = useState<'claro' | 'escuro'>(() => {
    if (typeof window === 'undefined') return 'claro';
    const saved = window.localStorage.getItem('estudiar:reader-theme');
    if (saved === 'claro' || saved === 'escuro') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
  });
  const toggleReaderTheme = () => {
    setReaderTheme((prev) => {
      const next = prev === 'claro' ? 'escuro' : 'claro';
      window.localStorage.setItem('estudiar:reader-theme', next);
      return next;
    });
  };
  const readerThemeClass = readerTheme === 'escuro' ? 'reader-escuro' : '';
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{
    kind: QuestionKind;
    message: string;
  } | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setRevealedCells({});
    setRevealAll(false);
    setEditingKey(null);
    setDraftAnswer('');
    setSaveFeedback(null);

    fetch(`/api/week/${selectedWeek}?lang=${lang}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(TEXT[lang].loadFailed);
        return (await res.json()) as WeekDetail;
      })
      .then((data) => {
        if (active) {
          setDetail(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : TEXT[lang].unknownError);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWeek, lang]);

  const completedSet = new Set(completedWeeks);
  const coreWeeks = weeks.filter((w) => !w.optional);
  const coreDone = coreWeeks.filter((w) => completedSet.has(w.week)).length;
  const isCompleted = completedSet.has(selectedWeek);
  const currentLog = weekLogs[selectedWeek] ?? createEmptyWeekLog();
  const doneSteps = countCompletedSteps(currentLog);

  const parsedConcept = useMemo(
    () => (detail ? splitConceptSections(detail.conceptMarkdown) : null),
    [detail],
  );

  const getQuestionKey = (kind: QuestionKind, questionNumber: number) =>
    `${kind}:${questionNumber}`;

  const getEntryForQuestion = (
    kind: QuestionKind,
    weekNumber: number,
    questionNumber: number,
  ): LogbookEntry | undefined => {
    const weekStr = String(weekNumber).padStart(2, '0');
    const suffixes = QUESTION_WORDS.map((q) => `Semana ${weekStr} · ${q} ${questionNumber}`);
    return logEntries.find(
      (entry) =>
        entry.week === weekNumber &&
        ANSWER_PREFIXES[kind].some((p) => entry.title.startsWith(p)) &&
        suffixes.some((s) => entry.title.endsWith(s)),
    );
  };

  const handleOpenAnswerBox = (kind: QuestionKind, question: ConceptQuestion) => {
    if (!detail) return;
    const existing = getEntryForQuestion(kind, detail.week, question.number);
    setEditingKey(getQuestionKey(kind, question.number));
    setDraftAnswer(existing ? extractSavedAnswer(existing.notes) : '');
    setSaveFeedback(null);
  };

  const handleSaveQuestionAnswer = async (kind: QuestionKind, question: ConceptQuestion) => {
    if (!detail) return;
    const trimmed = draftAnswer.trim();
    if (!trimmed) return;

    const existing = getEntryForQuestion(kind, detail.week, question.number);
    const today = getTodayLocalIsoDate();
    const weekStr = String(detail.week).padStart(2, '0');
    const prefix = kind === 'interviewer' ? tx.interviewPrefix : tx.selfPrefix;
    const promptPrefix =
      kind === 'interviewer'
        ? `${tx.interviewerQuestion} ${question.number}`
        : `${tx.question} ${question.number}`;

    const payload: Omit<LogbookEntry, 'id'> = {
      date: today,
      week: detail.week,
      title: `${prefix} · ${tx.phase} ${detail.phase} · Semana ${weekStr} · ${tx.question} ${question.number}`,
      hours: existing ? existing.hours : 0,
      notes: `${promptPrefix}: ${question.text}\n\n${tx.answer}\n${trimmed}`,
      blockers: existing?.blockers ?? '',
      commandSnippet: existing?.commandSnippet,
    };

    const key = getQuestionKey(kind, question.number);
    setSavingKey(key);
    setSaveFeedback(null);
    try {
      if (existing) {
        await onUpdateLogEntry(existing.id, payload);
      } else {
        await onAddLogEntry(payload);
      }

      if (kind === 'self' && parsedConcept && parsedConcept.selfCheckQuestions.length > 0) {
        const answeredAfterSave = parsedConcept.selfCheckQuestions.filter(
          (q) =>
            q.number === question.number ||
            Boolean(getEntryForQuestion('self', detail.week, q.number)),
        ).length;
        if (
          answeredAfterSave >= parsedConcept.selfCheckQuestions.length &&
          !currentLog.steps.self_check
        ) {
          onToggleStep(detail.week, 'self_check');
        }
      }

      setEditingKey(null);
      setDraftAnswer('');
      setSaveFeedback({
        kind,
        message: tx.savedFeedback(prefix, question.number, today, detail.phase, weekStr),
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const markdownComponents: Components = useMemo(
    () => ({
      a: ({ href, children, ...props }) => {
        const targetHref = href ?? '';

        const nbMatch = targetHref.match(/semana_(\d+)_(exercicio|gabarito)(?:\.es)?\.ipynb$/i);
        if (nbMatch && !targetHref.startsWith('http')) {
          const nbWeek = Number(nbMatch[1]);
          const isGabarito = nbMatch[2].toLowerCase() === 'gabarito';
          return (
            <button
              type="button"
              onClick={() => {
                if (nbWeek !== selectedWeek) {
                  onSelectWeek(nbWeek);
                }
                setTab('notebook');
                setRevealAll(isGabarito);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
            >
              {children}
            </button>
          );
        }

        const weekDocMatch = targetHref.match(/Semana-(\d+)-Conceitos(?:\.es)?\.md$/i);
        if (weekDocMatch && !targetHref.startsWith('http')) {
          const nextWeek = Number(weekDocMatch[1]);
          return (
            <AppLink
              href={weekPath(nextWeek, lang)}
              onClick={() => {
                onSelectWeek(nextWeek);
                setTab('concept');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
            >
              {children}
            </AppLink>
          );
        }

        if (/^\/?PLANO_DE_ESTUDO(?:\.es)?\.md$/.test(targetHref)) {
          return (
            <AppLink
              href={viewPath('curriculum', lang)}
              onClick={() => onOpenCurriculum()}
              className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
            >
              {children}
            </AppLink>
          );
        }

        if (targetHref.includes('templates/')) {
          return (
            <button
              type="button"
              onClick={() => onOpenGovernance()}
              className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
            >
              {children}
            </button>
          );
        }

        // Outros notebooks do repositório (ex.: o teste de nivelamento da Fase 0):
        // resolve o caminho relativo à leitura e abre no Colab.
        if (/\.ipynb$/i.test(targetHref) && !/^https?:/i.test(targetHref) && detail) {
          const colabBase = detail.colabExerciseUrl.slice(
            0,
            detail.colabExerciseUrl.length - detail.exerciseRelativePath.length,
          );
          const parts = detail.conceptRelativePath.split('/').slice(0, -1);
          for (const seg of targetHref.split('/')) {
            if (seg === '..') parts.pop();
            else if (seg && seg !== '.') parts.push(seg);
          }
          return (
            <a href={colabBase + parts.join('/')} target="_blank" rel="noreferrer" {...props}>
              {children}
            </a>
          );
        }

        return (
          <a href={targetHref} target="_blank" rel="noreferrer" {...props}>
            {children}
          </a>
        );
      },
    }),
    [selectedWeek, onSelectWeek, onOpenCurriculum, onOpenGovernance, detail, lang],
  );

  return (
    <div className="mx-auto max-w-[1320px] px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Sidebar: 32-Week Navigator */}
      <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 lg:sticky lg:top-20 max-h-[calc(100vh-7rem)] overflow-y-auto">
        <div className="pb-3 mb-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-700">{tx.trackIndex}</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {coreDone}/{coreWeeks.length || 32}
          </span>
        </div>

        <div className="space-y-4">
          {phases.map((phase) => {
            const phaseWeeks = weeks.filter((w) => w.phase === phase.id);
            return (
              <div key={phase.id} className="space-y-1">
                <div className="text-xs font-medium text-slate-500 px-2 py-1">
                  {tx.phase} {phase.id} · {phase.title}
                </div>
                {phaseWeeks.map((w) => {
                  const active = w.week === selectedWeek;
                  const done = completedSet.has(w.week);
                  return (
                    <AppLink
                      key={w.week}
                      href={weekPath(w.week, lang)}
                      onClick={() => onSelectWeek(w.week)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-tinta text-white font-medium'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono tabular-nums mr-1.5">
                          {String(w.week).padStart(2, '0')}.
                        </span>
                        {w.title}
                      </span>
                      {done && (
                        <Check
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-marca-texto' : 'text-[#059669]'
                          }`}
                        />
                      )}
                    </AppLink>
                  );
                })}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="lg:col-span-9 space-y-6">
        {loading && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-sm text-slate-500">
            {tx.loadingWeek(selectedWeek)}
          </div>
        )}

        {error && !loading && (
          <div className="bg-white border border-red-200 rounded-xl p-8 text-sm text-red-700">
            {error}
          </div>
        )}

        {detail && !loading && (
          <>
            {/* Week Header & Toolbar */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                    <span className="font-mono font-medium text-slate-700">
                      {tx.week} {String(detail.week).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{tx.phase} {detail.phase}: {detail.phaseTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>{detail.environment}</span>
                    <span aria-hidden="true">·</span>
                    <span>{detail.validationStatus}</span>
                  </div>
                  <h1 className="text-2xl font-bold text-tinta tracking-tight">
                    {detail.title}
                  </h1>
                  {detail.validationNote && (
                    <p className="text-xs text-slate-500">{detail.validationNote}</p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-start gap-3 shrink-0">
                <WeekTimeTrack
                  week={detail.week}
                  phase={detail.phase}
                  weekLog={currentLog}
                  onAddLogEntry={onAddLogEntry}
                  onUpdateWeekLog={onUpdateWeekLog}
                />
                <button
                  type="button"
                  onClick={() => onToggleComplete(detail.week)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCompleted
                      ? 'bg-emerald-50 text-[#059669] border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-tinta text-white hover:bg-tinta-2'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isCompleted ? tx.weekDone : tx.completeAll}</span>
                </button>
                </div>
              </div>

              {/* 6-Step Weekly LogBook Checklist Strip */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span className="font-medium">{tx.stepsControl}</span>
                  <span className="font-mono">{tx.stepsDone(doneSteps)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {steps.map((step) => {
                    const checked = currentLog.steps[step.id];
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onToggleStep(detail.week, step.id)}
                        title={step.fullLabel}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          checked
                            ? 'bg-emerald-50 border-emerald-300 text-[#059669]'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Check className={`w-3 h-3 ${checked ? 'opacity-100' : 'opacity-25'}`} />
                        <span>{step.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Workspace Controls Row */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTab('concept')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === 'concept'
                        ? 'bg-white text-tinta shadow-sm'
                        : 'text-slate-600 hover:text-tinta'
                    }`}
                  >
                    {tx.tabConcept}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('notebook')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === 'notebook'
                        ? 'bg-white text-tinta shadow-sm'
                        : 'text-slate-600 hover:text-tinta'
                    }`}
                  >
                    {tx.tabNotebook(detail.exerciseCells.length)}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleReaderTheme}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {readerTheme === 'escuro' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{readerTheme === 'escuro' ? tx.lightMode : tx.darkMode}</span>
                  </button>
                  {detail.hasInteractiveLab && detail.labId && (
                    <AppLink
                      href={labPath(detail.labId, lang)}
                      onClick={() => onOpenLab(detail.labId!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sinapse bg-sky-50 hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>{tx.openLab}</span>
                    </AppLink>
                  )}

                  <a
                    href={detail.colabExerciseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{tx.exerciseColab}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={detail.colabGabaritoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{tx.gabaritoColab}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Concept Reading Tab */}
            {tab === 'concept' && parsedConcept && (
              <article className={`bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 ${readerThemeClass}`}>
                <div className="reading-prose mx-auto">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {parsedConcept.before}
                  </ReactMarkdown>
                </div>

                {irlModules.length > 0 && (
                  <aside
                    aria-labelledby="irl-aviso"
                    className="mx-auto max-w-[70ch] border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div>
                      <h2 id="irl-aviso" className="text-base font-semibold text-tinta">
                        {irl.readerHeading}
                      </h2>
                      <p className="text-sm text-slate-600">{irl.readerIntro}</p>
                    </div>
                    <ul className="space-y-2 text-sm">
                      {irlModules.map(({ project, module }) => (
                        <li key={module.id}>
                          <a
                            href={`${viewPath('irl', lang)}#${module.id}`}
                            onClick={(event) => {
                              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                              event.preventDefault();
                              onOpenIrl(module.id);
                            }}
                            className="font-medium text-sinapse hover:underline"
                          >
                            {module.text[lang].question}
                          </a>
                          <span className="block text-slate-600">
                            {module.text[lang].title} · {project.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}

                {(() => {
                  if (!detail) return null;
                  const weekStr = String(detail.week).padStart(2, '0');
                  const today = getTodayLocalIsoDate();

                  const renderQuestionItems = (
                    kind: QuestionKind,
                    questions: ConceptQuestion[],
                  ) => (
                    <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white overflow-hidden">
                      {questions.map((question) => {
                        const qKey = getQuestionKey(kind, question.number);
                        const savedEntry = getEntryForQuestion(kind, detail.week, question.number);
                        const savedText = savedEntry ? extractSavedAnswer(savedEntry.notes) : '';
                        const isEditing = editingKey === qKey;
                        const isSaving = savingKey === qKey;
                        const kindLabel =
                          kind === 'interviewer' ? tx.kindInterview : tx.kindSelf;

                        return (
                          <div key={qKey} className="p-4 sm:p-5 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span className="font-mono text-xs font-semibold text-tinta tabular-nums pt-0.5 shrink-0">
                                  {String(question.number).padStart(2, '0')}.
                                </span>
                                <div className="text-sm font-medium text-tinta leading-relaxed [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded">
                                  <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{ p: ({ children }) => <span>{children}</span> }}
                                  >
                                    {question.text}
                                  </ReactMarkdown>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditing) {
                                    setEditingKey(null);
                                    setDraftAnswer('');
                                  } else {
                                    handleOpenAnswerBox(kind, question);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-tinta bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
                              >
                                <PenLine className="w-3.5 h-3.5" />
                                <span>
                                  {isEditing
                                    ? tx.cancel
                                    : savedEntry
                                      ? tx.editAnswer
                                      : tx.answerBtn}
                                </span>
                              </button>
                            </div>

                            {isEditing && (
                              <div className="pl-6 space-y-2.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={draftAnswer}
                                  onChange={(e) => setDraftAnswer(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && draftAnswer.trim() && !isSaving) {
                                      e.preventDefault();
                                      void handleSaveQuestionAnswer(kind, question);
                                    }
                                    if (e.key === 'Escape') {
                                      setEditingKey(null);
                                      setDraftAnswer('');
                                    }
                                  }}
                                  placeholder={
                                    kind === 'interviewer'
                                      ? tx.interviewPh
                                      : tx.selfPh
                                  }
                                  className="w-full px-3.5 py-2 text-sm text-tinta bg-white border border-slate-300 focus:border-tinta focus:outline-none rounded-lg"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs text-slate-500 tabular-nums">
                                    {tx.tracking} {today} · {tx.phase} {detail.phase} · {tx.week} {weekStr} ·{' '}
                                    {kindLabel} · {tx.question} {question.number}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingKey(null);
                                        setDraftAnswer('');
                                      }}
                                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-tinta cursor-pointer"
                                    >
                                      {tx.cancel}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!draftAnswer.trim() || isSaving}
                                      onClick={() => void handleSaveQuestionAnswer(kind, question)}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-tinta hover:bg-tinta-2 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>{isSaving ? tx.saving : tx.saveLogbook}</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}

                            {!isEditing && savedEntry && (
                              <div className="ml-6 bg-papel border border-slate-200 rounded-lg px-4 py-3 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                                  <span>
                                    LogBook · {savedEntry.date} · {tx.phase} {detail.phase} · {tx.week}{' '}
                                    {weekStr} · {kindLabel} · {tx.question} {question.number}
                                  </span>
                                  <div className="flex items-center gap-3">
                                    <button
                                      type="button"
                                      onClick={() => onOpenLogbook('journal')}
                                      className="text-tinta hover:underline underline-offset-2 font-medium cursor-pointer"
                                    >
                                      {tx.seeInLogbook}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteLogEntry(savedEntry.id)}
                                      aria-label={tx.removeAnswer(question.number)}
                                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                                <p className="text-sm text-tinta leading-relaxed whitespace-pre-line">
                                  {savedText}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );

                  const hasAnyQuestions =
                    parsedConcept.selfCheckQuestions.length > 0 ||
                    parsedConcept.interviewerQuestions.length > 0;

                  if (!hasAnyQuestions) return null;

                  return (
                    <>
                      {parsedConcept.selfCheckQuestions.length > 0 && (
                        <section
                          aria-label={tx.selfHeading}
                          className="mx-auto max-w-[70ch] border-t border-slate-200 pt-8 space-y-5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <h2 className="text-xl font-semibold text-tinta tracking-tight">
                                {tx.selfHeading}
                              </h2>
                              <p className="text-xs text-slate-500 tabular-nums">
                                {tx.phase} {detail.phase} · {tx.week} {weekStr} ·{' '}
                                {tx.answeredSelf(
                                  parsedConcept.selfCheckQuestions.filter((q) =>
                                    Boolean(getEntryForQuestion('self', detail.week, q.number)),
                                  ).length,
                                  parsedConcept.selfCheckQuestions.length,
                                )}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenLogbook('journal')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-tinta bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>{tx.openInLogbook}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {firebaseConfigured && !canPersistToCloud && (
                            <div className="bg-papel border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
                              <span>
                                {!user
                                  ? tx.guestNote
                                  : tx.pendingNote}
                              </span>
                              {!user ? (
                                <button
                                  type="button"
                                  onClick={() => void onSignIn()}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-tinta hover:bg-tinta-2 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                                >
                                  <LogIn className="w-3.5 h-3.5" />
                                  <span>{tx.signInGoogle}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={onOpenAccess}
                                  className="px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                                >
                                  {tx.seeAccess}
                                </button>
                              )}
                            </div>
                          )}

                          {saveFeedback && saveFeedback.kind === 'self' && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs text-emerald-900 flex items-center justify-between gap-3">
                              <span className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>{saveFeedback.message}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => onOpenLogbook('journal')}
                                className="font-medium underline underline-offset-2 hover:text-emerald-950 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {tx.seeInLogbook}
                              </button>
                            </div>
                          )}

                          {renderQuestionItems('self', parsedConcept.selfCheckQuestions)}
                        </section>
                      )}

                      {parsedConcept.interviewerQuestions.length > 0 && (
                        <section
                          aria-label={tx.interviewerHeading}
                          className="mx-auto max-w-[70ch] border-t border-slate-200 pt-8 space-y-5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Briefcase className="w-4 h-4 text-tinta shrink-0" />
                                <h2 className="text-xl font-semibold text-tinta tracking-tight">
                                  {tx.interviewerHeading}
                                </h2>
                              </div>
                              <p className="text-xs text-slate-500 tabular-nums">
                                {tx.interviewSim} · {tx.phase} {detail.phase} · {tx.week}{' '}
                                {weekStr} ·{' '}
                                {tx.answeredInterview(
                                  parsedConcept.interviewerQuestions.filter((q) =>
                                    Boolean(
                                      getEntryForQuestion('interviewer', detail.week, q.number),
                                    ),
                                  ).length,
                                  parsedConcept.interviewerQuestions.length,
                                )}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenLogbook('journal')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-tinta bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>{tx.openInLogbook}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {saveFeedback && saveFeedback.kind === 'interviewer' && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs text-emerald-900 flex items-center justify-between gap-3">
                              <span className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>{saveFeedback.message}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => onOpenLogbook('journal')}
                                className="font-medium underline underline-offset-2 hover:text-emerald-950 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {tx.seeInLogbook}
                              </button>
                            </div>
                          )}

                          {renderQuestionItems('interviewer', parsedConcept.interviewerQuestions)}
                        </section>
                      )}
                    </>
                  );
                })()}

                {parsedConcept.after && (
                  <div className="reading-prose mx-auto">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {parsedConcept.after}
                    </ReactMarkdown>
                  </div>
                )}
              </article>
            )}

            {/* Notebook Exercise vs Gabarito Tab */}
            {tab === 'notebook' && (
              <div className={`space-y-4 ${readerThemeClass}`}>
                <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm text-slate-600">
                    {tx.compareA}
                    <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{tx.todoMarker}</code>
                    {tx.compareB}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {detail.exerciseCells.some((c) => c.id.endsWith('-entrevista-md')) && (
                      <button
                        type="button"
                        onClick={() => {
                          document
                            .getElementById('interview-live-coding-test')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-tinta bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>{tx.interviewTest}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRevealAll((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-tinta text-white rounded-md hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>
                        {revealAll ? tx.hideAll : tx.revealAll}
                      </span>
                    </button>
                  </div>
                </div>

                {detail.exerciseCells.map((exCell, idx) => {
                  const gabCell = detail.gabaritoCells[idx];
                  const isRevealed = revealAll || Boolean(revealedCells[idx]);
                  const hasDiff =
                    exCell.cellType === 'code' &&
                    gabCell &&
                    gabCell.source.trim() !== exCell.source.trim();
                  const isInterviewMd = exCell.id.endsWith('-entrevista-md');
                  const isInterviewCode = exCell.id.endsWith('-entrevista-code');

                  if (exCell.cellType === 'markdown') {
                    return (
                      <div
                        key={exCell.id}
                        id={isInterviewMd ? 'interview-live-coding-test' : undefined}
                        className="bg-white border border-slate-200 rounded-xl px-6 py-5"
                      >
                        {isInterviewMd && (
                          <div className="flex items-center gap-2 text-xs font-medium text-tinta pb-3 mb-3 border-b border-slate-200">
                            <Briefcase className="w-3.5 h-3.5 shrink-0" />
                            <span>{tx.liveCoding}</span>
                          </div>
                        )}
                        <div className="reading-prose max-w-none text-sm">
                          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                            {exCell.source}
                          </ReactMarkdown>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={exCell.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                          <span className="font-mono font-medium">{tx.cell(idx + 1)}</span>
                          {isInterviewCode && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-tinta font-medium">
                                <Briefcase className="w-3 h-3" />
                                <span>{tx.interviewTest}</span>
                              </span>
                            </>
                          )}
                          {exCell.hasTodo && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#D97706] font-medium">
                                {tx.containsTodo}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {hasDiff && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedCells((prev) => ({
                                  ...prev,
                                  [idx]: !prev[idx],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-sinapse bg-sky-50 hover:bg-sky-100 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {isRevealed ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                              <span>{isRevealed ? tx.hideGabarito : tx.showGabarito}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                `cell-${idx}`,
                                isRevealed && gabCell ? gabCell.source : exCell.source,
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedKey === `cell-${idx}` ? tx.copied : tx.copy}</span>
                          </button>
                        </div>
                      </div>

                      <div
                        className={
                          isRevealed && hasDiff
                            ? 'grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-slate-800'
                            : ''
                        }
                      >
                        <div className="bg-tinta text-slate-100 p-4 overflow-x-auto">
                          {isRevealed && hasDiff && (
                            <div className="text-[11px] font-mono text-amber-300 mb-2">
                              {tx.exercise}
                            </div>
                          )}
                          <pre className="text-xs leading-relaxed font-mono">
                            <code>{exCell.source}</code>
                          </pre>
                        </div>

                        {isRevealed && hasDiff && gabCell && (
                          <div className="bg-noite text-emerald-100 p-4 overflow-x-auto">
                            <div className="text-[11px] font-mono text-emerald-400 mb-2">
                              {tx.solved}
                            </div>
                            <pre className="text-xs leading-relaxed font-mono">
                              <code>{gabCell.source}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Week Navigation */}
            <div className="flex items-center justify-between pt-2">
              <AppLink
                href={weekPath(selectedWeek - 1, lang)}
                disabled={selectedWeek <= (weeks[0]?.week ?? 1)}
                onClick={() => onSelectWeek(selectedWeek - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 aria-disabled:opacity-40 aria-disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{tx.prevWeek}</span>
              </AppLink>

              <AppLink
                href={weekPath(selectedWeek + 1, lang)}
                disabled={selectedWeek >= 32}
                onClick={() => onSelectWeek(selectedWeek + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 aria-disabled:opacity-40 aria-disabled:pointer-events-none cursor-pointer"
              >
                <span>{tx.nextWeek}</span>
                <ChevronRight className="w-4 h-4" />
              </AppLink>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
