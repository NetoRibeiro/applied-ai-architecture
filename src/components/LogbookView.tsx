import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Code2,
  Copy,
  Download,
  Lock,
  LogIn,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { LogbookEntry, UserProfile, WeekLogState, WeekMeta, WeeklyStepId } from '../types';
import { defineText, useLang, type Lang } from '../i18n';

type WeeklyStep = { id: WeeklyStepId; shortLabel: string; fullLabel: string };

export const WEEKLY_STEPS_BY_LANG: Record<Lang, WeeklyStep[]> = {
  pt: [
    { id: 'reading', shortLabel: 'Leitura', fullLabel: '1. Leitura de conceito (sem código)' },
    { id: 'self_check', shortLabel: 'Autoaval.', fullLabel: '2. Perguntas de autoavaliação' },
    { id: 'exercise', shortLabel: 'Exercício', fullLabel: '3. Notebook de exercícios no Colab' },
    { id: 'gabarito', shortLabel: 'Gabarito', fullLabel: '4. Comparação com gabarito' },
    { id: 'deliverable', shortLabel: 'Entregável', fullLabel: '5. Entregável escrito em docs/' },
    { id: 'commit', shortLabel: 'Commit', fullLabel: '6. Commit e registro no GitHub' },
  ],
  es: [
    { id: 'reading', shortLabel: 'Lectura', fullLabel: '1. Lectura de conceptos (sin código)' },
    { id: 'self_check', shortLabel: 'Autoeval.', fullLabel: '2. Preguntas de autoevaluación' },
    { id: 'exercise', shortLabel: 'Ejercicios', fullLabel: '3. Notebook de ejercicios en Colab' },
    { id: 'gabarito', shortLabel: 'Solucionario', fullLabel: '4. Comparación con el solucionario' },
    { id: 'deliverable', shortLabel: 'Entregable', fullLabel: '5. Entregable escrito en docs/' },
    { id: 'commit', shortLabel: 'Commit', fullLabel: '6. Commit y registro en GitHub' },
  ],
};

/** Ordem e ids dos 6 passos (os rótulos dependem do idioma). */
export const WEEKLY_STEPS = WEEKLY_STEPS_BY_LANG.pt;

export function useWeeklySteps(): WeeklyStep[] {
  return WEEKLY_STEPS_BY_LANG[useLang()];
}

export function createEmptyWeekLog(): WeekLogState {
  return {
    steps: {
      reading: false,
      self_check: false,
      exercise: false,
      gabarito: false,
      deliverable: false,
      commit: false,
    },
    hoursSpent: 0,
    lastUpdated: '',
    deliverableSummary: '',
    notes: '',
    blockers: '',
  };
}

export function countCompletedSteps(state?: WeekLogState): number {
  if (!state) return 0;
  return WEEKLY_STEPS.filter((s) => state.steps[s.id]).length;
}

const TEXT = defineText({
  pt: {
    cycles: {
      c1: 'Ciclo 1 · Base Matemática & PyTorch',
      c2: 'Ciclo 2 · Anatomia dos LLMs',
      c3a: 'Ciclo 3A · RAG & Search',
      c3b: 'Ciclo 3B · PEFT & Alinhamento',
      c4: 'Ciclo 4 · Produção, Causalidade & Governança',
    },
    lockedTitle: 'LogBook com Acesso Controlado',
    lockedSignIn:
      'O material didático e os labs interativos são abertos. Para registrar seus 192 passos, horas de estudo e histórico cronológico no banco de dados Firestore, faça login com sua conta Google.',
    signInGoogle: 'Entrar com Google',
    pendingA: 'Sua conta ',
    pendingB: ' está aguardando aprovação do administrador para gravação no banco de dados. Assim que aprovada, seu LogBook será liberado automaticamente.',
    seeStatus: 'Ver Status da Conta',
    suspendedA: 'O acesso ao banco de dados para ',
    suspendedB: ' está suspenso ou ainda carregando permissões.',
    manageAccount: 'Gerenciar Conta & Acesso',
    mdTitle: '# LogBook de Estudos — Enterprise AI Architect Foundations',
    mdProgress: (done: number, total: number, weeksDone: number, hours: string) =>
      `Progresso total: ${done}/${total} passos (${weeksDone}/32 semanas completas) · ${hours}h registradas`,
    mdStepsHeading: '## Controle Passo a Passo por Semana',
    mdTableHeader: '| Semana | Tema | Leitura | Autoaval. | Exercício | Gabarito | Entregável | Commit | Horas |',
    mdJournalHeading: '## Registro Cronológico de Sessões e Comandos',
    mdNoSessions: '*Nenhuma sessão registrada manualmente ainda.*',
    mdEntry: (date: string, week: string, title: string, hours: string) => `### [${date}] — Semana ${week}: ${title} (${hours}h)`,
    mdBlockers: '**Travamentos:**',
    mdChecklistItem: (week: number, title: string) => `Semana ${week} — ${title}`,
    heading: 'LogBook de Progresso & Passos',
    introA: 'Controle todos os 6 passos de cada uma das 32 semanas, registre horas, entregáveis e exporte seu',
    introB: ' para o GitHub.',
    checklistCopied: 'Checklist Copiado',
    copyChecklist: 'Copiar Checklist Plano',
    logbookCopied: 'LogBook Copiado',
    copyLogbook: 'Copiar LOGBOOK.md',
    downloadLogbook: 'Baixar LOGBOOK.md',
    syncedA: 'Sincronizado em tempo real na conta ',
    syncedB: ' (Firestore)',
    importing: 'Importando...',
    importLocal: 'Importar progresso local do navegador',
    localModeA: 'Modo local no navegador — adicione ',
    localModeB: ' no servidor para habilitar login Google e banco Firestore.',
    seeConfig: 'Ver Configuração',
    kpiSteps: 'Passos Concluídos',
    kpiWeeks: 'Semanas 100% Completas',
    kpiWeeksHint: 'Todos os 6 passos marcados',
    kpiHours: 'Horas Registradas',
    kpiHoursHint: 'Meta sugerida: ~14h / semana',
    kpiSessions: 'Sessões no Diário',
    kpiSessionsHint: 'Entradas cronológicas salvas',
    tabSteps: 'Controle Passo a Passo (32 Semanas)',
    tabJournal: (n: number) => `Diário Cronológico & Comandos (${n})`,
    filterCycle: 'Filtrar por ciclo',
    allCycles: 'Todos os Ciclos (1–4)',
    cycleOptions: {
      c1: 'Ciclo 1 · Base Matemática (Sem. 1–4)',
      c2: 'Ciclo 2 · Anatomia LLMs (Sem. 5–10)',
      c3a: 'Ciclo 3A · RAG & Search (Sem. 11–16)',
      c3b: 'Ciclo 3B · PEFT & DPO (Sem. 17–22)',
      c4: 'Ciclo 4 · Produção & Causal (Sem. 23–32)',
    },
    statuses: { all: 'Todas', in_progress: 'Em andamento', pending: 'Não iniciadas', completed: 'Completas' },
    noMatch: 'Nenhuma semana corresponde aos filtros selecionados.',
    week: 'Semana',
    steps: (n: number) => `${n}/6 passos`,
    notes: 'Notas',
    weekRecord: (w: string) => `Registro da Semana ${w}`,
    updatedAt: (d: string) => ` · Atualizado em ${d}`,
    openReading: 'Abrir Leitura',
    openNotebook: 'Abrir Notebook',
    hoursDedicated: 'Horas Dedicadas',
    deliverableLabel: 'Entregável Produzido (arquivo em docs/ ou link do commit)',
    deliverablePh: 'Ex: docs/impacto-de-negocio.md — análise de threshold com custo FN=250 e FP=15',
    learningsLabel: 'Principais Aprendizados & Decisões',
    learningsPh: 'Anote conceitos-chave, experimentos que funcionaram ou diferenças para o gabarito...',
    blockersLabel: 'Travamentos / Pontos de Revisão',
    blockersPh: 'O que travou nesta semana e precisa ser revisitado no checkpoint?',
    selfCheckCount: (n: number) => `Autoavaliação: ${n}`,
    interviewCount: (n: number) => `Entrevista técnica: ${n}`,
    savedInJournal: ' — salva(s) no Diário Cronológico',
    seeAnswers: 'Ver respostas no Diário',
    formTitle: 'Registrar Sessão de Estudo',
    weekLabel: 'Semana',
    weekShort: 'Sem.',
    hours: 'Horas',
    sessionTitle: 'Título da Sessão',
    sessionTitlePh: 'Ex: Passo 1–4 do notebook de Self-Attention',
    whatDone: 'O que foi executado',
    whatDonePh: 'Resumo do estudo, conclusões da leitura ou resultados obtidos no Colab...',
    commands: 'Comandos / Setup Utilizados (opcional)',
    commandsPh: "Ex: git commit -m 'Semana 07 concluída'",
    doubts: 'Travamentos / Dúvidas (opcional)',
    doubtsPh: 'Ex: Dúvida na máscara causal com padding',
    save: 'Salvar no LogBook',
    history: (n: number) => `Histórico Cronológico (${n})`,
    syncedDb: 'Sincronizado no banco Firestore',
    emptyHistory: 'Nenhuma sessão registrada ainda. Adicione sua primeira sessão ao lado para começar seu histórico.',
    removeEntry: 'Remover entrada',
    blocker: 'Travamento:',
  },
  es: {
    cycles: {
      c1: 'Ciclo 1 · Base Matemática y PyTorch',
      c2: 'Ciclo 2 · Anatomía de los LLMs',
      c3a: 'Ciclo 3A · RAG y Search',
      c3b: 'Ciclo 3B · PEFT y Alineamiento',
      c4: 'Ciclo 4 · Producción, Causalidad y Gobernanza',
    },
    lockedTitle: 'LogBook con acceso controlado',
    lockedSignIn:
      'El material didáctico y los labs interactivos son abiertos. Para registrar tus 192 pasos, horas de estudio e historial cronológico en la base de datos Firestore, inicia sesión con tu cuenta de Google.',
    signInGoogle: 'Entrar con Google',
    pendingA: 'Tu cuenta ',
    pendingB: ' está pendiente de aprobación del administrador para guardar en la base de datos. En cuanto se apruebe, tu LogBook se habilitará automáticamente.',
    seeStatus: 'Ver estado de la cuenta',
    suspendedA: 'El acceso a la base de datos para ',
    suspendedB: ' está suspendido o todavía se están cargando los permisos.',
    manageAccount: 'Gestionar cuenta y acceso',
    mdTitle: '# LogBook de Estudio — Enterprise AI Architect Foundations',
    mdProgress: (done: number, total: number, weeksDone: number, hours: string) =>
      `Progreso total: ${done}/${total} pasos (${weeksDone}/32 semanas completas) · ${hours} h registradas`,
    mdStepsHeading: '## Control paso a paso por semana',
    mdTableHeader: '| Semana | Tema | Lectura | Autoeval. | Ejercicios | Solucionario | Entregable | Commit | Horas |',
    mdJournalHeading: '## Registro cronológico de sesiones y comandos',
    mdNoSessions: '*Todavía no hay sesiones registradas manualmente.*',
    mdEntry: (date: string, week: string, title: string, hours: string) => `### [${date}] — Semana ${week}: ${title} (${hours} h)`,
    mdBlockers: '**Bloqueos:**',
    mdChecklistItem: (week: number, title: string) => `Semana ${week} — ${title}`,
    heading: 'LogBook de Progreso y Pasos',
    introA: 'Controla los 6 pasos de cada una de las 32 semanas, registra horas y entregables y exporta tu',
    introB: ' a GitHub.',
    checklistCopied: 'Checklist copiado',
    copyChecklist: 'Copiar checklist simple',
    logbookCopied: 'LogBook copiado',
    copyLogbook: 'Copiar LOGBOOK.md',
    downloadLogbook: 'Descargar LOGBOOK.md',
    syncedA: 'Sincronizado en tiempo real en la cuenta ',
    syncedB: ' (Firestore)',
    importing: 'Importando...',
    importLocal: 'Importar el progreso local del navegador',
    localModeA: 'Modo local en el navegador — agrega ',
    localModeB: ' en el servidor para habilitar el inicio de sesión con Google y Firestore.',
    seeConfig: 'Ver configuración',
    kpiSteps: 'Pasos completados',
    kpiWeeks: 'Semanas 100 % completas',
    kpiWeeksHint: 'Los 6 pasos marcados',
    kpiHours: 'Horas registradas',
    kpiHoursHint: 'Meta sugerida: ~14 h / semana',
    kpiSessions: 'Sesiones en el diario',
    kpiSessionsHint: 'Entradas cronológicas guardadas',
    tabSteps: 'Control paso a paso (32 semanas)',
    tabJournal: (n: number) => `Diario cronológico y comandos (${n})`,
    filterCycle: 'Filtrar por ciclo',
    allCycles: 'Todos los ciclos (1–4)',
    cycleOptions: {
      c1: 'Ciclo 1 · Base Matemática (Sem. 1–4)',
      c2: 'Ciclo 2 · Anatomía de los LLMs (Sem. 5–10)',
      c3a: 'Ciclo 3A · RAG y Search (Sem. 11–16)',
      c3b: 'Ciclo 3B · PEFT y DPO (Sem. 17–22)',
      c4: 'Ciclo 4 · Producción y Causal (Sem. 23–32)',
    },
    statuses: { all: 'Todas', in_progress: 'En curso', pending: 'Sin empezar', completed: 'Completas' },
    noMatch: 'Ninguna semana coincide con los filtros seleccionados.',
    week: 'Semana',
    steps: (n: number) => `${n}/6 pasos`,
    notes: 'Notas',
    weekRecord: (w: string) => `Registro de la Semana ${w}`,
    updatedAt: (d: string) => ` · Actualizado el ${d}`,
    openReading: 'Abrir lectura',
    openNotebook: 'Abrir notebook',
    hoursDedicated: 'Horas dedicadas',
    deliverableLabel: 'Entregable producido (archivo en docs/ o enlace al commit)',
    deliverablePh: 'Ej.: docs/impacto-de-negocio.md — análisis de threshold con costo FN=250 y FP=15',
    learningsLabel: 'Principales aprendizajes y decisiones',
    learningsPh: 'Anota conceptos clave, experimentos que funcionaron o diferencias con el solucionario...',
    blockersLabel: 'Bloqueos / puntos a revisar',
    blockersPh: '¿Qué te trabó esta semana y debe revisarse en el checkpoint?',
    selfCheckCount: (n: number) => `Autoevaluación: ${n}`,
    interviewCount: (n: number) => `Entrevista técnica: ${n}`,
    savedInJournal: ' — guardada(s) en el diario cronológico',
    seeAnswers: 'Ver respuestas en el diario',
    formTitle: 'Registrar sesión de estudio',
    weekLabel: 'Semana',
    weekShort: 'Sem.',
    hours: 'Horas',
    sessionTitle: 'Título de la sesión',
    sessionTitlePh: 'Ej.: Pasos 1–4 del notebook de Self-Attention',
    whatDone: 'Qué se hizo',
    whatDonePh: 'Resumen del estudio, conclusiones de la lectura o resultados obtenidos en Colab...',
    commands: 'Comandos / setup utilizados (opcional)',
    commandsPh: "Ej.: git commit -m 'Semana 07 completada'",
    doubts: 'Bloqueos / dudas (opcional)',
    doubtsPh: 'Ej.: duda con la máscara causal y el padding',
    save: 'Guardar en el LogBook',
    history: (n: number) => `Historial cronológico (${n})`,
    syncedDb: 'Sincronizado en Firestore',
    emptyHistory: 'Todavía no hay sesiones registradas. Agrega tu primera sesión al lado para empezar tu historial.',
    removeEntry: 'Eliminar entrada',
    blocker: 'Bloqueo:',
  },
});

function getCycleKey(week: number): 'c1' | 'c2' | 'c3a' | 'c3b' | 'c4' {
  if (week <= 4) return 'c1';
  if (week <= 10) return 'c2';
  if (week <= 16) return 'c3a';
  if (week <= 22) return 'c3b';
  return 'c4';
}

/** Prefixos dos títulos que o Leitor grava no diário (nas duas línguas). */
const SELF_CHECK_PREFIXES = ['Autoavaliação', 'Autoevaluación'];
const INTERVIEW_PREFIXES = ['Entrevista'];

interface LogbookViewProps {
  weeks: WeekMeta[];
  weekLogs: Record<number, WeekLogState>;
  logEntries: LogbookEntry[];
  initialSubTab?: 'steps' | 'journal';
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  canPersistToCloud: boolean;
  hasLocalMigration: boolean;
  migrating: boolean;
  onMigrateLocal: () => Promise<void>;
  onSignIn: () => Promise<void>;
  onOpenAccess: () => void;
  onToggleStep: (week: number, step: WeeklyStepId) => void;
  onUpdateWeekLog: (week: number, patch: Partial<WeekLogState>) => void;
  onAddLogEntry: (entry: Omit<LogbookEntry, 'id'>) => void;
  onDeleteLogEntry: (id: string) => void;
  onOpenWeek: (week: number, tab?: 'concept' | 'notebook') => void;
}

type StatusFilter = 'all' | 'in_progress' | 'completed' | 'pending';

export default function LogbookView({
  weeks,
  weekLogs,
  logEntries,
  initialSubTab = 'steps',
  firebaseConfigured,
  user,
  profile,
  canPersistToCloud,
  hasLocalMigration,
  migrating,
  onMigrateLocal,
  onSignIn,
  onOpenAccess,
  onToggleStep,
  onUpdateWeekLog,
  onAddLogEntry,
  onDeleteLogEntry,
  onOpenWeek,
}: LogbookViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const steps = useWeeklySteps();
  const [subTab, setSubTab] = useState<'steps' | 'journal'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [cycleFilter, setCycleFilter] = useState<string>('all');
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);
  const [copiedType, setCopiedType] = useState<'logbook' | 'checklist' | null>(null);

  // New journal entry form
  const [entryWeek, setEntryWeek] = useState(1);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryHours, setEntryHours] = useState('2.0');
  const [entryNotes, setEntryNotes] = useState('');
  const [entryBlockers, setEntryBlockers] = useState('');
  const [entryCommand, setEntryCommand] = useState('');

  if (firebaseConfigured && !canPersistToCloud) {
    return (
      <div className="mx-auto max-w-[900px] px-6 py-12 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <div className="flex items-center gap-3 text-tinta">
            <Lock className="w-5 h-5" />
            <h1 className="text-xl font-bold tracking-tight">
              {tx.lockedTitle}
            </h1>
          </div>

          {!user ? (
            <>
              <p className="text-sm text-slate-600 leading-relaxed">
                {tx.lockedSignIn}
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{tx.signInGoogle}</span>
              </button>
            </>
          ) : profile?.status === 'pending' ? (
            <>
              <p className="text-sm text-slate-600 leading-relaxed">
                {tx.pendingA}<strong>{user.email}</strong>{tx.pendingB}
              </p>
              <button
                type="button"
                onClick={onOpenAccess}
                className="px-4 py-2 text-xs font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 cursor-pointer"
              >
                {tx.seeStatus}
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600 leading-relaxed">
                {tx.suspendedA}<strong>{user.email}</strong>{tx.suspendedB}
              </p>
              <button
                type="button"
                onClick={onOpenAccess}
                className="px-4 py-2 text-xs font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 cursor-pointer"
              >
                {tx.manageAccount}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // A Fase 0 é opcional: o progresso conta só as 32 semanas da trilha.
  const coreWeeks = weeks.filter((w) => !w.optional);
  const totalSteps = coreWeeks.length * WEEKLY_STEPS.length;
  const completedStepsCount = coreWeeks.reduce(
    (sum, w) => sum + countCompletedSteps(weekLogs[w.week]),
    0,
  );
  const completedWeeksCount = coreWeeks.filter(
    (w) => countCompletedSteps(weekLogs[w.week]) === WEEKLY_STEPS.length,
  ).length;
  const totalHoursFromWeeks = weeks.reduce(
    (sum, w) => sum + (weekLogs[w.week]?.hoursSpent ?? 0),
    0,
  );
  const totalHoursFromJournal = logEntries.reduce((sum, e) => sum + (e.hours || 0), 0);
  const totalHours = Math.max(totalHoursFromWeeks, totalHoursFromJournal);

  const filteredWeeks = weeks.filter((w) => {
    const doneSteps = countCompletedSteps(weekLogs[w.week]);
    if (statusFilter === 'completed' && doneSteps !== WEEKLY_STEPS.length) return false;
    if (statusFilter === 'in_progress' && (doneSteps === 0 || doneSteps === WEEKLY_STEPS.length))
      return false;
    if (statusFilter === 'pending' && doneSteps > 0) return false;

    if (cycleFilter === 'c1' && w.week > 4) return false;
    if (cycleFilter === 'c2' && (w.week < 5 || w.week > 10)) return false;
    if (cycleFilter === 'c3a' && (w.week < 11 || w.week > 16)) return false;
    if (cycleFilter === 'c3b' && (w.week < 17 || w.week > 22)) return false;
    if (cycleFilter === 'c4' && w.week < 23) return false;

    return true;
  });

  const buildFullLogbookMarkdown = () => {
    const lines: string[] = [
      tx.mdTitle,
      '',
      tx.mdProgress(completedStepsCount, totalSteps, completedWeeksCount, totalHours.toFixed(1)),
      '',
      tx.mdStepsHeading,
      '',
      tx.mdTableHeader,
      '|---|---|---|---|---|---|---|---|---|',
    ];

    for (const w of weeks) {
      const state = weekLogs[w.week] ?? createEmptyWeekLog();
      const mark = (id: WeeklyStepId) => (state.steps[id] ? 'x' : ' ');
      lines.push(
        `| ${String(w.week).padStart(2, '0')} | ${w.title} | [${mark('reading')}] | [${mark('self_check')}] | [${mark('exercise')}] | [${mark('gabarito')}] | [${mark('deliverable')}] | [${mark('commit')}] | ${state.hoursSpent.toFixed(1)}h |`,
      );
    }

    lines.push('', tx.mdJournalHeading, '');

    if (logEntries.length === 0) {
      lines.push(tx.mdNoSessions);
    } else {
      for (const e of logEntries) {
        lines.push(
          tx.mdEntry(e.date, String(e.week).padStart(2, '0'), e.title, e.hours.toFixed(1)),
          '',
          e.notes,
        );
        if (e.blockers) {
          lines.push('', `${tx.mdBlockers} ${e.blockers}`);
        }
        if (e.commandSnippet) {
          lines.push('', '```bash', e.commandSnippet, '```');
        }
        lines.push('', '---', '');
      }
    }

    return lines.join('\n');
  };

  const buildChecklistMarkdown = () => {
    return weeks
      .map((w) => {
        const done = countCompletedSteps(weekLogs[w.week]) === WEEKLY_STEPS.length;
        return `- [${done ? 'x' : ' '}] ${tx.mdChecklistItem(w.week, w.title)}`;
      })
      .join('\n');
  };

  const handleCopy = async (kind: 'logbook' | 'checklist', content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle.trim() || !entryNotes.trim()) return;
    const parsedHours = Math.max(0, Number.parseFloat(entryHours) || 0);
    onAddLogEntry({
      date: new Date().toISOString().slice(0, 10),
      week: entryWeek,
      title: entryTitle.trim(),
      hours: parsedHours,
      notes: entryNotes.trim(),
      blockers: entryBlockers.trim(),
      commandSnippet: entryCommand.trim() || undefined,
    });
    const currentWeekHours = weekLogs[entryWeek]?.hoursSpent ?? 0;
    onUpdateWeekLog(entryWeek, {
      hoursSpent: Number((currentWeekHours + parsedHours).toFixed(1)),
      lastUpdated: new Date().toISOString().slice(0, 10),
    });
    setEntryTitle('');
    setEntryNotes('');
    setEntryBlockers('');
    setEntryCommand('');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-8">
      {/* Header + Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-tinta tracking-tight">
            {tx.heading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tx.introA}{' '}
            <code className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded">LOGBOOK.md</code>{tx.introB}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleCopy('checklist', buildChecklistMarkdown())}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>
              {copiedType === 'checklist' ? tx.checklistCopied : tx.copyChecklist}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleCopy('logbook', buildFullLogbookMarkdown())}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedType === 'logbook' ? tx.logbookCopied : tx.copyLogbook}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownload('LOGBOOK.md', buildFullLogbookMarkdown())}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-tinta text-white hover:bg-tinta-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tx.downloadLogbook}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        {firebaseConfigured ? (
          <>
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-sinapse shrink-0" />
              <span>
                {tx.syncedA}<strong>{user?.email}</strong>{tx.syncedB}
              </span>
            </div>
            {hasLocalMigration && (
              <button
                type="button"
                disabled={migrating}
                onClick={() => void onMigrateLocal()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-tinta text-white rounded-md hover:bg-tinta-2 cursor-pointer disabled:opacity-50 self-start sm:self-auto"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>
                  {migrating ? tx.importing : tx.importLocal}
                </span>
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                {tx.localModeA}<code className="font-mono bg-slate-100 px-1 rounded">FIREBASE_CONFIG_JSON</code>{tx.localModeB}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAccess}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer self-start sm:self-auto"
            >
              {tx.seeConfig}
            </button>
          </>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tx.kpiSteps}</div>
          <div className="text-2xl font-bold font-mono text-tinta mt-1">
            {completedStepsCount}{' '}
            <span className="text-sm font-normal text-slate-400">/ {totalSteps}</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sinapse transition-all"
              style={{ width: `${Math.round((completedStepsCount / Math.max(1, totalSteps)) * 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tx.kpiWeeks}</div>
          <div className="text-2xl font-bold font-mono text-[#059669] mt-1">
            {completedWeeksCount}{' '}
            <span className="text-sm font-normal text-slate-400">/ 32</span>
          </div>
          <div className="text-xs text-slate-500 mt-1.5">{tx.kpiWeeksHint}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tx.kpiHours}</div>
          <div className="text-2xl font-bold font-mono text-tinta mt-1">
            {totalHours.toFixed(1)}h
          </div>
          <div className="text-xs text-slate-500 mt-1.5">{tx.kpiHoursHint}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tx.kpiSessions}</div>
          <div className="text-2xl font-bold font-mono text-tinta mt-1">
            {logEntries.length}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">{tx.kpiSessionsHint}</div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('steps')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'steps' ? 'bg-white text-tinta shadow-sm' : 'text-slate-600 hover:text-tinta'
            }`}
          >
            {tx.tabSteps}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('journal')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'journal' ? 'bg-white text-tinta shadow-sm' : 'text-slate-600 hover:text-tinta'
            }`}
          >
            {tx.tabJournal(logEntries.length)}
          </button>
        </div>

        {subTab === 'steps' && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={cycleFilter}
              onChange={(e) => setCycleFilter(e.target.value)}
              aria-label={tx.filterCycle}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-tinta"
            >
              <option value="all">{tx.allCycles}</option>
              {(Object.keys(tx.cycleOptions) as Array<keyof typeof tx.cycleOptions>).map((key) => (
                <option key={key} value={key}>
                  {tx.cycleOptions[key]}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
              {(['all', 'in_progress', 'pending', 'completed'] as const).map((id) => ({ id, label: tx.statuses[id] })).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-white text-tinta shadow-sm'
                      : 'text-slate-600 hover:text-tinta'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sub-view 1: Step-by-Step 32-Week Controller */}
      {subTab === 'steps' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {filteredWeeks.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500">
              {tx.noMatch}
            </div>
          )}

          {filteredWeeks.map((week) => {
            const state = weekLogs[week.week] ?? createEmptyWeekLog();
            const doneCount = countCompletedSteps(state);
            const isExpanded = expandedWeek === week.week;

            return (
              <div key={week.week} className="p-5 space-y-4">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  {/* Week Info */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                      <span className="font-mono font-semibold text-tinta">
                        {tx.week} {String(week.week).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.cycles[getCycleKey(week.week)]}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {tx.steps(doneCount)}
                      </span>
                      {state.hoursSpent > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{state.hoursSpent.toFixed(1)}h</span>
                        </>
                      )}
                    </div>
                    <div className="text-base font-semibold text-tinta">{week.title}</div>
                  </div>

                  {/* 6 Step Checkboxes */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {steps.map((step) => {
                      const active = state.steps[step.id];
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => onToggleStep(week.week, step.id)}
                          title={step.fullLabel}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-emerald-50 border-emerald-300 text-[#059669]'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Check
                            className={`w-3 h-3 ${active ? 'opacity-100' : 'opacity-25'}`}
                          />
                          <span>{step.shortLabel}</span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setExpandedWeek(isExpanded ? null : week.week)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{tx.notes}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable Week Notes, Deliverable & Hours */}
                {isExpanded && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <span className="text-xs font-medium text-slate-700">
                        {tx.weekRecord(String(week.week).padStart(2, '0'))}
                        {state.lastUpdated ? tx.updatedAt(state.lastUpdated) : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenWeek(week.week, 'concept')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{tx.openReading}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenWeek(week.week, 'notebook')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>{tx.openNotebook}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-3 space-y-1.5">
                        <label className="text-xs font-medium text-slate-700">
                          {tx.hoursDedicated}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={state.hoursSpent}
                          onChange={(e) =>
                            onUpdateWeekLog(week.week, {
                              hoursSpent: Math.max(0, Number.parseFloat(e.target.value) || 0),
                              lastUpdated: new Date().toISOString().slice(0, 10),
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div className="md:col-span-9 space-y-1.5">
                        <label className="text-xs font-medium text-slate-700">
                          {tx.deliverableLabel}
                        </label>
                        <input
                          type="text"
                          value={state.deliverableSummary}
                          onChange={(e) =>
                            onUpdateWeekLog(week.week, {
                              deliverableSummary: e.target.value,
                              lastUpdated: new Date().toISOString().slice(0, 10),
                            })
                          }
                          placeholder={tx.deliverablePh}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div className="md:col-span-6 space-y-1.5">
                        <label className="text-xs font-medium text-slate-700">
                          {tx.learningsLabel}
                        </label>
                        <textarea
                          rows={3}
                          value={state.notes}
                          onChange={(e) =>
                            onUpdateWeekLog(week.week, {
                              notes: e.target.value,
                              lastUpdated: new Date().toISOString().slice(0, 10),
                            })
                          }
                          placeholder={tx.learningsPh}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div className="md:col-span-6 space-y-1.5">
                        <label className="text-xs font-medium text-slate-700">
                          {tx.blockersLabel}
                        </label>
                        <textarea
                          rows={3}
                          value={state.blockers}
                          onChange={(e) =>
                            onUpdateWeekLog(week.week, {
                              blockers: e.target.value,
                              lastUpdated: new Date().toISOString().slice(0, 10),
                            })
                          }
                          placeholder={tx.blockersPh}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    {(() => {
                      const selfCheckCount = logEntries.filter(
                        (e) => e.week === week.week && SELF_CHECK_PREFIXES.some((p) => e.title.startsWith(p)),
                      ).length;
                      const interviewCount = logEntries.filter(
                        (e) => e.week === week.week && INTERVIEW_PREFIXES.some((p) => e.title.startsWith(p)),
                      ).length;
                      if (selfCheckCount === 0 && interviewCount === 0) return null;
                      const parts: string[] = [];
                      if (selfCheckCount > 0) parts.push(tx.selfCheckCount(selfCheckCount));
                      if (interviewCount > 0) parts.push(tx.interviewCount(interviewCount));
                      return (
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3 text-xs text-slate-600 tabular-nums">
                          <span>
                            {parts.join(' · ')}{tx.savedInJournal}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSubTab('journal')}
                            className="font-medium text-tinta hover:underline underline-offset-2 cursor-pointer"
                          >
                            {tx.seeAnswers}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-view 2: Chronological Journal & Command Log */}
      {subTab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitEntry}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-tinta border-b border-slate-200 pb-3">
              {tx.formTitle}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-700">{tx.weekLabel}</label>
                <select
                  value={entryWeek}
                  onChange={(e) => setEntryWeek(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {weeks.map((w) => (
                    <option key={w.week} value={w.week}>
                      {tx.weekShort} {String(w.week).padStart(2, '0')} — {w.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">{tx.hours}</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={entryHours}
                  onChange={(e) => setEntryHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">{tx.sessionTitle}</label>
              <input
                type="text"
                required
                value={entryTitle}
                onChange={(e) => setEntryTitle(e.target.value)}
                placeholder={tx.sessionTitlePh}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">{tx.whatDone}</label>
              <textarea
                required
                rows={3}
                value={entryNotes}
                onChange={(e) => setEntryNotes(e.target.value)}
                placeholder={tx.whatDonePh}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {tx.commands}
              </label>
              <textarea
                rows={2}
                value={entryCommand}
                onChange={(e) => setEntryCommand(e.target.value)}
                placeholder={tx.commandsPh}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {tx.doubts}
              </label>
              <input
                type="text"
                value={entryBlockers}
                onChange={(e) => setEntryBlockers(e.target.value)}
                placeholder={tx.doubtsPh}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tx.save}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-tinta">
                {tx.history(logEntries.length)}
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {tx.syncedDb}
              </span>
            </div>

            {logEntries.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                {tx.emptyHistory}
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {logEntries.map((entry) => (
                  <div key={entry.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div className="text-xs text-slate-500 tabular-nums">
                        <span className="font-mono">{entry.date}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{tx.week} {String(entry.week).padStart(2, '0')}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{entry.hours.toFixed(1)}h</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLogEntry(entry.id)}
                        aria-label={tx.removeEntry}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-sm font-semibold text-tinta">{entry.title}</h3>
                    <p className="text-sm text-slate-600 whitespace-pre-line">{entry.notes}</p>
                    {entry.commandSnippet && (
                      <pre className="text-xs font-mono bg-tinta text-slate-100 p-3 rounded-lg overflow-x-auto">
                        <code>{entry.commandSnippet}</code>
                      </pre>
                    )}
                    {entry.blockers && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                        {tx.blocker} {entry.blockers}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
