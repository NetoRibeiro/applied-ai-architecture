import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { BookOpen, Check, ClipboardList, Cloud, Code2, FlaskConical, LogIn, Search, X } from 'lucide-react';
import { WEEKLY_STEPS, countCompletedSteps } from './LogbookView';
import type { PhaseInfo, SearchHit, UserProfile, WeekLogState, WeekMeta } from '../types';
import AppLink from './AppLink';
import { defineText, labPath, useLang, viewPath, weekPath, type LabId } from '../i18n';

interface CurriculumViewProps {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
  completedWeeks: number[];
  weekLogs: Record<number, WeekLogState>;
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  onOpenAccess: () => void;
  onToggleComplete: (week: number) => void;
  onOpenWeek: (week: number, tab?: 'concept' | 'notebook') => void;
  onOpenLab: (labId: LabId) => void;
  onOpenLogbook: () => void;
}

type TrackFilter = 'all' | 'rag' | 'finetuning' | 'production' | 'causal';

const TRACK_FILTERS: Array<{ id: TrackFilter; weeks: Set<number> | null }> = [
  { id: 'all', weeks: null },
  { id: 'rag', weeks: new Set([1, 2, 3, 4, 6, 7, 9, 11, 12, 13, 14, 15, 16]) },
  { id: 'finetuning', weeks: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 17, 18, 19, 20, 21, 22]) },
  { id: 'production', weeks: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 31, 32]) },
  { id: 'causal', weeks: new Set([1, 27, 28, 29, 30, 32]) },
];

const CYCLE_TARGET_WEEKS = [1, 5, 11, 23];

const TEXT = defineText({
  pt: {
    tracks: {
      all: { label: 'Todas (32)', description: 'Trilha completa de 32 semanas em 4 ciclos integradores.' },
      rag: { label: 'Ciclo 3A · RAG & Search', description: 'Base + Embeddings, HNSW, Vector DBs com ACL, Hybrid Search, NDCG e Faithfulness.' },
      finetuning: { label: 'Ciclo 3B · Fine-Tuning (PEFT)', description: 'Base + Transformers e adaptação de modelos open-weight com LoRA, QLoRA e DPO.' },
      production: { label: 'Ciclo 4 · Produção & FinOps', description: 'Serving, KV-cache, MLflow, guardrails calibrados, agents e governança (ADRs/RFCs/OEC).' },
      causal: { label: 'Ciclo 4 · Causal & Experimentação', description: 'Pode ser antecipado após o Ciclo 1: A/B clusterizado, CUPED, DiD, PSM, IV, Synthetic Control e OEC.' },
    } as Record<TrackFilter, { label: string; description: string }>,
    cycles: [
      { title: 'Ciclo 1 · Base Matemática', weeksLabel: 'Semanas 1–4', milestone: 'Marco: Busca vetorial em NumPy + análise financeira de threshold.' },
      { title: 'Ciclo 2 · Anatomia LLMs', weeksLabel: 'Semanas 5–10', milestone: 'Marco: Shapes de Attention, Mini-GPT e Encoder sem leakage.' },
      { title: 'Ciclo 3 · RAG & PEFT', weeksLabel: 'Semanas 11–22', milestone: 'Marco: ADR comparando RAG vs. Fine-Tuning com NDCG e custo.' },
      { title: 'Ciclo 4 · Produção & Causal', weeksLabel: 'Semanas 23–32', milestone: 'Marco: Capstone reproduzível com FinOps, Guardrails e OEC.' },
    ],
    heroKicker: '32 semanas · 4 ciclos integradores · Open-weight models · Google Colab T4 & CPU',
    heroText:
      'Da matemática clássica e pipelines orientados a custo até Self-Attention, RAG com controle de acesso, LoRA/QLoRA, FinOps, Inferência Causal e Governança em produção. Acompanhe todos os passos da sua jornada pelo LogBook integrado.',
    weeksWord: 'semanas',
    stepsPct: (pct: number) => `passos (${pct}%)`,
    openWeek1: 'Abrir Semana 1',
    openLogbook: 'Abrir LogBook',
    matrixTitle: 'Matriz de Progresso',
    matrixHint: 'Clique em qualquer semana para ler o conceito ou acompanhar passos.',
    matrixAria: 'Matriz de 32 semanas',
    matrixCellTitle: (week: number, title: string, steps: number) => `Semana ${week}: ${title} (${steps}/6 passos)`,
    legendDone: 'Amarelo: concluída',
    legendProgress: 'Azul: em andamento',
    perWeek: '~14h / semana',
    localModeStrong: 'Modo estudo local ativo:',
    localModeText: ' para habilitar contas de usuários e banco na nuvem, configure ',
    localModeEnd: ' nas variáveis do servidor.',
    seeInstructions: 'Ver Instruções',
    ownAccountStrong: 'Estude com sua própria conta:',
    ownAccountText: ' faça login com o Google para ter seu LogBook individual de 192 passos, horas e rascunhos ADR/RFC salvos na nuvem.',
    signInGoogle: 'Entrar com Google',
    connectedAs: 'Conectado como ',
    synced: 'Seu plano de estudos e LogBook estão sincronizados no banco de dados.',
    pending: 'Conta aguardando liberação do administrador.',
    restricted: 'Acesso restrito pelo administrador.',
    myLogbook: 'Meu LogBook',
    accountAccess: 'Conta & Acesso',
    searchPlaceholder: 'Buscar conceitos (ex: LoRA, HNSW, OEC)...',
    searchAria: 'Buscar conceitos nas 32 semanas',
    clearSearch: 'Limpar busca',
    searching: 'Buscando nas 32 leituras de conceito...',
    found: (n: number, q: string) => `${n} semana(s) encontrada(s) para "${q}"`,
    noHits: 'Nenhum trecho encontrado. Tente termos técnicos em inglês (ex: attention, gradient, NDCG, spillover).',
    week: 'Semana',
    phase: 'Fase',
    occurrences: (n: number) => `${n} ocorrência(s)`,
    doneCount: (done: number, total: number) => `${done}/${total} concluídas`,
    unmark: (w: number) => `Desmarcar semana ${w} como concluída`,
    mark: (w: number) => `Marcar semana ${w} como concluída`,
    steps: (n: number) => `${n}/6 passos`,
    done: 'Concluída',
    concept: 'Conceito',
  },
  es: {
    tracks: {
      all: { label: 'Todas (32)', description: 'Ruta completa de 32 semanas en 4 ciclos integradores.' },
      rag: { label: 'Ciclo 3A · RAG y Search', description: 'Base + Embeddings, HNSW, Vector DBs con ACL, Hybrid Search, NDCG y Faithfulness.' },
      finetuning: { label: 'Ciclo 3B · Fine-Tuning (PEFT)', description: 'Base + Transformers y adaptación de modelos open-weight con LoRA, QLoRA y DPO.' },
      production: { label: 'Ciclo 4 · Producción y FinOps', description: 'Serving, KV-cache, MLflow, guardrails calibrados, agents y gobernanza (ADRs/RFCs/OEC).' },
      causal: { label: 'Ciclo 4 · Causal y Experimentación', description: 'Puede adelantarse después del Ciclo 1: A/B por clústeres, CUPED, DiD, PSM, IV, Synthetic Control y OEC.' },
    } as Record<TrackFilter, { label: string; description: string }>,
    cycles: [
      { title: 'Ciclo 1 · Base Matemática', weeksLabel: 'Semanas 1–4', milestone: 'Hito: búsqueda vectorial en NumPy + análisis financiero del threshold.' },
      { title: 'Ciclo 2 · Anatomía de los LLMs', weeksLabel: 'Semanas 5–10', milestone: 'Hito: shapes de Attention, Mini-GPT y Encoder sin leakage.' },
      { title: 'Ciclo 3 · RAG y PEFT', weeksLabel: 'Semanas 11–22', milestone: 'Hito: ADR que compara RAG vs. Fine-Tuning con NDCG y costo.' },
      { title: 'Ciclo 4 · Producción y Causal', weeksLabel: 'Semanas 23–32', milestone: 'Hito: Capstone reproducible con FinOps, Guardrails y OEC.' },
    ],
    heroKicker: '32 semanas · 4 ciclos integradores · Open-weight models · Google Colab T4 y CPU',
    heroText:
      'De la matemática clásica y los pipelines orientados a costos hasta Self-Attention, RAG con control de acceso, LoRA/QLoRA, FinOps, Inferencia Causal y Gobernanza en producción. Sigue cada paso de tu recorrido en el LogBook integrado.',
    weeksWord: 'semanas',
    stepsPct: (pct: number) => `pasos (${pct}%)`,
    openWeek1: 'Abrir Semana 1',
    openLogbook: 'Abrir LogBook',
    matrixTitle: 'Matriz de Progreso',
    matrixHint: 'Haz clic en cualquier semana para leer el concepto o seguir los pasos.',
    matrixAria: 'Matriz de 32 semanas',
    matrixCellTitle: (week: number, title: string, steps: number) => `Semana ${week}: ${title} (${steps}/6 pasos)`,
    legendDone: 'Amarillo: completada',
    legendProgress: 'Azul: en curso',
    perWeek: '~14 h / semana',
    localModeStrong: 'Modo de estudio local activo:',
    localModeText: ' para habilitar cuentas de usuario y base de datos en la nube, configura ',
    localModeEnd: ' en las variables del servidor.',
    seeInstructions: 'Ver instrucciones',
    ownAccountStrong: 'Estudia con tu propia cuenta:',
    ownAccountText: ' inicia sesión con Google para tener tu LogBook individual de 192 pasos, horas y borradores de ADR/RFC guardados en la nube.',
    signInGoogle: 'Entrar con Google',
    connectedAs: 'Conectado como ',
    synced: 'Tu plan de estudio y tu LogBook están sincronizados en la base de datos.',
    pending: 'Cuenta pendiente de aprobación del administrador.',
    restricted: 'Acceso restringido por el administrador.',
    myLogbook: 'Mi LogBook',
    accountAccess: 'Cuenta y acceso',
    searchPlaceholder: 'Buscar conceptos (ej.: LoRA, HNSW, OEC)...',
    searchAria: 'Buscar conceptos en las 32 semanas',
    clearSearch: 'Borrar búsqueda',
    searching: 'Buscando en las 32 lecturas de conceptos...',
    found: (n: number, q: string) => `${n} semana(s) encontrada(s) para "${q}"`,
    noHits: 'No se encontró ningún fragmento. Prueba términos técnicos en inglés (ej.: attention, gradient, NDCG, spillover).',
    week: 'Semana',
    phase: 'Fase',
    occurrences: (n: number) => `${n} coincidencia(s)`,
    doneCount: (done: number, total: number) => `${done}/${total} completadas`,
    unmark: (w: number) => `Desmarcar la semana ${w} como completada`,
    mark: (w: number) => `Marcar la semana ${w} como completada`,
    steps: (n: number) => `${n}/6 pasos`,
    done: 'Completada',
    concept: 'Concepto',
  },
});

export default function CurriculumView({
  phases,
  weeks,
  completedWeeks,
  weekLogs,
  firebaseConfigured,
  user,
  profile,
  onSignIn,
  onOpenAccess,
  onToggleComplete,
  onOpenWeek,
  onOpenLab,
  onOpenLogbook,
}: CurriculumViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const [activeTrack, setActiveTrack] = useState<TrackFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const completedSet = new Set(completedWeeks);
  const currentTrack = TRACK_FILTERS.find((t) => t.id === activeTrack)!;

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchHits([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}&lang=${lang}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { hits: SearchHit[] };
          setSearchHits(data.hits);
        }
      } catch {
        // ignore abort
      } finally {
        setIsSearching(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, lang]);

  const filteredWeeks = currentTrack.weeks
    ? weeks.filter((w) => currentTrack.weeks!.has(w.week))
    : weeks;

  const totalStepsDone = weeks.reduce(
    (sum, w) => sum + countCompletedSteps(weekLogs[w.week]),
    0,
  );
  // A Fase 0 é opcional: o progresso conta só as 32 semanas da trilha.
  const coreWeeks = weeks.filter((w) => !w.optional);
  const coreDone = coreWeeks.filter((w) => completedSet.has(w.week)).length;
  const progressPct = Math.round((coreDone / Math.max(coreWeeks.length, 1)) * 100);

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 space-y-12">
      {/* Hero + 32-Week Matrix */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              {tx.heroKicker}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-tinta [text-wrap:balance]">
              Enterprise AI Architect — Foundations
            </h1>
            <p className="text-base leading-relaxed text-slate-600 max-w-2xl">
              {tx.heroText}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 tabular-nums">
              <div>
                <span className="font-semibold text-tinta">{coreDone}/{coreWeeks.length || 32}</span>{' '}
                <span>{tx.weeksWord}</span>
              </div>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <div>
                <span className="font-semibold text-tinta">
                  {totalStepsDone}/{weeks.length * WEEKLY_STEPS.length}
                </span>{' '}
                <span>{tx.stepsPct(progressPct)}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <AppLink
                href={weekPath(1, lang)}
                onClick={() => onOpenWeek(1, 'concept')}
                className="px-4 py-2 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tx.openWeek1}
              </AppLink>
              <AppLink
                href={viewPath('logbook', lang)}
                onClick={onOpenLogbook}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-tinta bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" />
                <span>{tx.openLogbook}</span>
              </AppLink>
            </div>
          </div>
        </div>

        {/* 8x4 32-Week Matrix inspired by book/assets/cover.html */}
        <div className="lg:col-span-5 bg-tinta text-papel rounded-xl p-7 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">{tx.matrixTitle}</h2>
              <p className="text-xs text-slate-300 mt-1">
                {tx.matrixHint}
              </p>
            </div>
            <span className="text-xs font-mono text-marca-texto tabular-nums whitespace-nowrap shrink-0">
              {coreDone} / {coreWeeks.length || 32}
            </span>
          </div>

          <div className="grid grid-cols-8 gap-2 my-6" role="grid" aria-label={tx.matrixAria}>
            {coreWeeks.map((w) => {
              const isDone = completedSet.has(w.week);
              const stepsDone = countCompletedSteps(weekLogs[w.week]);
              const isInProgress = !isDone && stepsDone > 0;
              const isInTrack = !currentTrack.weeks || currentTrack.weeks.has(w.week);
              return (
                <AppLink
                  key={w.week}
                  href={weekPath(w.week, lang)}
                  onClick={() => onOpenWeek(w.week, 'concept')}
                  title={tx.matrixCellTitle(w.week, w.title, stepsDone)}
                  className={`aspect-square rounded border text-xs font-mono tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                    isDone
                      ? 'bg-marca-texto border-marca-texto text-tinta font-semibold'
                      : isInProgress
                        ? 'bg-tinta-3 border-sinapse text-white font-medium'
                        : isInTrack
                          ? 'border-tinta-suave text-slate-200 hover:border-marca-texto hover:text-white'
                          : 'border-tinta-3 text-slate-500 opacity-45 hover:opacity-80'
                  }`}
                >
                  {String(w.week).padStart(2, '0')}
                </AppLink>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300 border-t border-tinta-3 pt-4">
            <span>{tx.legendDone}</span>
            <span>{tx.legendProgress}</span>
            <span className="tabular-nums">{tx.perWeek}</span>
          </div>
        </div>
      </section>

      {/* Community Login / Personal Sync Strip */}
      <section className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {!firebaseConfigured ? (
          <>
            <div className="flex items-start sm:items-center gap-3 text-sm text-slate-700">
              <Cloud className="w-4 h-4 text-slate-500 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong>{tx.localModeStrong}</strong>{tx.localModeText}<code className="font-mono text-xs bg-slate-100 px-1 rounded">FIREBASE_CONFIG_JSON</code>{tx.localModeEnd}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAccess}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              {tx.seeInstructions}
            </button>
          </>
        ) : !user ? (
          <>
            <div className="flex items-start sm:items-center gap-3 text-sm text-slate-700">
              <Cloud className="w-4 h-4 text-sinapse shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong>{tx.ownAccountStrong}</strong>{tx.ownAccountText}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{tx.signInGoogle}</span>
            </button>
          </>
        ) : (
          <>
            <div className="flex items-start sm:items-center gap-3 text-sm text-slate-700">
              <Cloud className="w-4 h-4 text-[#059669] shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {tx.connectedAs}<strong>{profile?.displayName || user.email}</strong>
                {' · '}
                {profile?.status === 'approved'
                  ? tx.synced
                  : profile?.status === 'pending'
                    ? tx.pending
                    : tx.restricted}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              {profile?.status === 'approved' && (
                <AppLink
                  href={viewPath('logbook', lang)}
                  onClick={onOpenLogbook}
                  className="px-3.5 py-1.5 text-xs font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 whitespace-nowrap cursor-pointer"
                >
                  {tx.myLogbook}
                </AppLink>
              )}
              <button
                type="button"
                onClick={onOpenAccess}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {tx.accountAccess}
              </button>
            </div>
          </>
        )}
      </section>

      {/* Recommended 4-Cycle Milestones Overview */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {tx.cycles.map((c, i) => ({ ...c, targetWeek: CYCLE_TARGET_WEEKS[i] })).map((cycle) => (
          <button
            key={cycle.title}
            type="button"
            onClick={() => onOpenWeek(cycle.targetWeek, 'concept')}
            className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 transition-colors cursor-pointer space-y-1.5"
          >
            <div className="text-xs font-mono text-slate-500 tabular-nums">{cycle.weeksLabel}</div>
            <div className="text-sm font-semibold text-tinta">{cycle.title}</div>
            <p className="text-xs text-slate-600 leading-relaxed">{cycle.milestone}</p>
          </button>
        ))}
      </section>

      {/* Search & Track Filter Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Interactive Track Filter Segmented Control */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {TRACK_FILTERS.map((track) => {
              const active = track.id === activeTrack;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setActiveTrack(track.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-tinta shadow-sm'
                      : 'text-slate-600 hover:text-tinta'
                  }`}
                >
                  {tx.tracks[track.id].label}
                </button>
              );
            })}
          </div>

          {/* Real Full-Text Search across 32 Concept Docs */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tx.searchPlaceholder}
              aria-label={tx.searchAria}
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-lg text-tinta placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sinapse"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={tx.clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <p className="text-sm text-slate-600">{tx.tracks[currentTrack.id].description}</p>

        {/* Search Results Panel */}
        {searchQuery.trim().length >= 2 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {isSearching
                  ? tx.searching
                  : tx.found(searchHits.length, searchQuery.trim())}
              </span>
            </div>
            {!isSearching && searchHits.length === 0 && (
              <p className="text-sm text-slate-600">
                {tx.noHits}
              </p>
            )}
            <div className="divide-y divide-slate-100">
              {searchHits.map((hit) => (
                <AppLink
                  key={hit.week}
                  href={weekPath(hit.week, lang)}
                  onClick={() => onOpenWeek(hit.week, 'concept')}
                  className="block w-full text-left py-3 hover:bg-slate-50 px-2 rounded-md transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-tinta">
                      {tx.week} {String(hit.week).padStart(2, '0')} — {hit.title}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                      {tx.phase} {hit.phase} · {tx.occurrences(hit.matchCount)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{hit.snippet}</p>
                </AppLink>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Phases & Weeks List */}
      <section className="space-y-8">
        {phases.map((phase) => {
          const phaseWeeks = filteredWeeks.filter((w) => w.phase === phase.id);
          if (phaseWeeks.length === 0) return null;

          const doneInPhase = phaseWeeks.filter((w) => completedSet.has(w.week)).length;

          return (
            <div
              key={phase.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="px-6 py-5 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {tx.phase} {phase.id} · {phase.weeksRange}
                  </div>
                  <h2 className="text-lg font-semibold text-tinta mt-0.5">{phase.title}</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{phase.subtitle}</p>
                </div>
                <div className="text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                  {tx.doneCount(doneInPhase, phaseWeeks.length)}
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {phaseWeeks.map((week) => {
                  const isDone = completedSet.has(week.week);
                  const stepsDone = countCompletedSteps(weekLogs[week.week]);
                  return (
                    <div
                      key={week.week}
                      className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(week.week)}
                          aria-label={
                            isDone
                              ? tx.unmark(week.week)
                              : tx.mark(week.week)
                          }
                          className={`mt-0.5 w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            isDone
                              ? 'bg-[#059669] border-[#059669] text-white'
                              : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                            <span className="font-mono font-medium text-slate-700">
                              {tx.week} {String(week.week).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{week.environment}</span>
                            <span aria-hidden="true">·</span>
                            <span>{week.validationStatus}</span>
                            <span aria-hidden="true">·</span>
                            <span className={stepsDone > 0 ? 'text-sinapse font-medium' : ''}>
                              {tx.steps(stepsDone)}
                            </span>
                            {isDone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#059669] font-medium">{tx.done}</span>
                              </>
                            )}
                          </div>
                          <AppLink
                            href={weekPath(week.week, lang)}
                            onClick={() => onOpenWeek(week.week, 'concept')}
                            className="inline-block text-left text-base font-medium text-tinta hover:text-sinapse transition-colors mt-0.5 cursor-pointer"
                          >
                            {week.title}
                          </AppLink>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-10 md:pl-0">
                        {week.hasInteractiveLab && week.labId && (
                          <AppLink
                            href={labPath(week.labId, lang)}
                            onClick={() => onOpenLab(week.labId!)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sinapse bg-sky-50 hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FlaskConical className="w-3.5 h-3.5" />
                            <span>Lab</span>
                          </AppLink>
                        )}
                        <AppLink
                          href={weekPath(week.week, lang)}
                          onClick={() => onOpenWeek(week.week, 'concept')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{tx.concept}</span>
                        </AppLink>
                        <button
                          type="button"
                          onClick={() => onOpenWeek(week.week, 'notebook')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Notebook</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
