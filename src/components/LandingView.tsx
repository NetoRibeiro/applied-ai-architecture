import type { User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  Compass,
  FlaskConical,
  Laptop,
  LogIn,
  NotebookPen,
  ShieldCheck,
} from 'lucide-react';
import { WEEKLY_STEPS, countCompletedSteps, useWeeklySteps } from './LogbookView';
import AppLink from './AppLink';
import { defineText, useLang, viewPath } from '../i18n';
import type { PhaseInfo, UserProfile, WeekLogState, WeekMeta, WeeklyStepId } from '../types';

interface LandingViewProps {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
  completedWeeks: number[];
  weekLogs: Record<number, WeekLogState>;
  logEntriesCount: number;
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  onOpenCurriculum: () => void;
  onOpenLogbook: () => void;
  onOpenLabs: () => void;
  onOpenAccess: () => void;
}

const PILLAR_TARGETS = ['curriculum', 'labs', 'curriculum', 'logbook'] as const;

const TEXT = defineText({
  pt: {
    stepHints: {
      reading: 'Compreenda os trade-offs arquiteturais antes de abrir código.',
      self_check: 'Valide o domínio conceitual respondendo às questões-chave.',
      exercise: 'Implemente e experimente os blocos práticos no notebook.',
      gabarito: 'Compare suas escolhas com a solução comentada da semana.',
      deliverable: 'Sintetize decisões, riscos e custos em um registro técnico.',
      commit: 'Feche a semana publicando o progresso e atualizando o LogBook.',
    } as Record<WeeklyStepId, string>,
    pillars: [
      {
        title: 'Entenda o trade-off antes de executar código',
        description:
          'Comece pelo Leitor de Conceitos de cada semana e responda às perguntas de autoavaliação antes de abrir o gabarito. O foco é critério arquitetural: latência, custo por token, recall e risco em produção.',
        actionLabel: 'Explorar semanas no Currículo',
      },
      {
        title: 'Teste hipóteses nos Labs Interativos',
        description:
          'Use os simuladores visuais para variar thresholds de decisão, chunking em RAG, memória de KV-cache e experimentos causais antes de escrever ou ajustar código.',
        actionLabel: 'Abrir Labs Interativos',
      },
      {
        title: 'Feche cada semana com um entregável real',
        description:
          'Rode o notebook guiado no Google Colab ou localmente, compare sua abordagem com o gabarito e consolide o aprendizado em um commit, nota técnica ou diagrama.',
        actionLabel: 'Ver trilha completa',
      },
      {
        title: 'Transforme o LogBook em portfólio técnico',
        description:
          'Registre horas investidas, comandos úteis e bloqueios superados. Esse histórico documenta sua evolução e serve de base direta para os ADRs e RFCs na aba Governança.',
        actionLabel: 'Abrir LogBook',
      },
    ],
    heroKicker: (weeks: number, phases: number) => `estudiar.cloud · Trilha aberta de Arquitetura de IA · ${weeks} semanas · ${phases} fases`,
    heroTitleA: 'Estude ',
    heroTitleB: 'Inteligência Artificial',
    heroSub: 'Estude com método semanal e salve seu LogBook na nuvem',
    heroText:
      'Ler teoria ou rodar notebooks soltos não constrói critério de arquitetura. Esta plataforma organiza sua jornada em ciclos práticos, simuladores de trade-off e um diário técnico semanal. Crie sua conta gratuita antes de começar para manter todo o andamento sincronizado.',
    createAccount: 'Criar conta com Google e salvar progresso',
    configureCloud: 'Configurar conta em nuvem',
    exploreFirst: 'Explorar Currículo primeiro',
    goCurriculum: 'Ir para o Currículo',
    openMyLogbook: 'Abrir meu LogBook',
    noFormNote:
      'Sem formulário longo: ao entrar com Google, seu perfil é criado automaticamente. Se você já iniciou em modo visitante, poderá migrar os registros locais para a nuvem com um clique.',
    pendingNote: (email: string) => `Conectado como ${email}. Seu perfil aguarda aprovação do administrador para liberar a gravação em nuvem.`,
    activeNote: (email: string) => `Sessão ativa como ${email} · Seu checklist semanal, LogBook e rascunhos de governança estão vinculados à sua conta.`,
    cadence: 'Cadência semanal recomendada',
    stepsPerWeek: '6 etapas / semana',
    weeks: 'Semanas',
    steps: 'Etapas',
    saving: 'Salvamento',
    cloud: 'Em nuvem',
    local: 'Local',
    howTitle: 'Como tirar o melhor proveito da trilha',
    howText: 'Reserve de 4 a 6 horas por semana seguindo esta sequência para transformar leitura em decisão arquitetural verificável.',
    structureTitle: (n: number) => `Estrutura da jornada em ${n} ciclos`,
    structureText:
      'Você pode seguir as 32 semanas em ordem ou usar os filtros do Currículo para focar em RAG, Fine-Tuning, Produção/FinOps ou antecipar Inferência Causal após o Ciclo 1.',
    seeAllWeeks: 'Ver todas as semanas',
    cycle: 'Ciclo',
    weeksInCycle: (n: number) => (n === 1 ? '1 semana neste ciclo' : `${n} semanas neste ciclo`),
    accountTitle: 'Crie sua conta para não perder seu LogBook e seu andamento',
    accountText:
      'Sem login, suas marcações ficam presas ao armazenamento temporário do navegador atual. Ao entrar com sua conta Google, todo o seu histórico fica salvo e acessível de qualquer dispositivo.',
    guestTitle: 'Sem conta (Modo visitante local)',
    guest1: 'Progresso gravado apenas no navegador atual (localStorage).',
    guest2: 'Se limpar o cache, trocar de computador ou usar aba anônima, os dados somem.',
    guest3: 'Rascunhos de governança (ADR/RFC) não acompanham sua troca de dispositivo.',
    googleTitle: 'Com sua conta Google (LogBook em nuvem)',
    google1: 'Checklist de 6 passos das 32 semanas sincronizado em tempo real.',
    google2: 'Diário do LogBook com horas, comandos e bloqueios salvo na sua conta.',
    google3: 'Importação em 1 clique do que você já começou em modo visitante.',
    readyTitle: 'Conta conectada e pronta para registrar seus estudos',
    stepsTitle: 'Passo 1: entre com sua conta Google · Passo 2: abra o Currículo e marque a Semana 1',
    readyText: (done: number, entries: number) => `Você já possui ${done} semana(s) concluída(s) e ${entries} registro(s) no LogBook.`,
    instantText: 'O cadastro é instantâneo no primeiro login com Google, sem senha extra para lembrar.',
    createAndSave: 'Criar conta e salvar LogBook',
    accountInstructions: 'Ver instruções de conta',
    continueCurriculum: 'Continuar no Currículo',
    openLogbook: 'Abrir LogBook',
    reviewFirst: 'Quer revisar primeiro? Navegue livremente pelas 32 semanas, leituras e simuladores.',
    curriculum: 'Currículo',
    labs: 'Labs Interativos',
  },
  es: {
    stepHints: {
      reading: 'Entiende los trade-offs de arquitectura antes de abrir el código.',
      self_check: 'Comprueba tu dominio de los conceptos respondiendo las preguntas clave.',
      exercise: 'Implementa y experimenta con los bloques prácticos del notebook.',
      gabarito: 'Compara tus decisiones con la solución comentada de la semana.',
      deliverable: 'Resume decisiones, riesgos y costos en un registro técnico.',
      commit: 'Cierra la semana publicando tu progreso y actualizando el LogBook.',
    } as Record<WeeklyStepId, string>,
    pillars: [
      {
        title: 'Entiende el trade-off antes de ejecutar código',
        description:
          'Empieza por el Lector de Conceptos de cada semana y responde las preguntas de autoevaluación antes de abrir el solucionario. El foco es el criterio de arquitectura: latencia, costo por token, recall y riesgo en producción.',
        actionLabel: 'Explorar semanas en el Currículo',
      },
      {
        title: 'Pon a prueba hipótesis en los Labs Interactivos',
        description:
          'Usa los simuladores visuales para variar thresholds de decisión, chunking en RAG, memoria de KV-cache y experimentos causales antes de escribir o ajustar código.',
        actionLabel: 'Abrir Labs Interactivos',
      },
      {
        title: 'Cierra cada semana con un entregable real',
        description:
          'Ejecuta el notebook guiado en Google Colab o en tu equipo, compara tu enfoque con el solucionario y consolida lo aprendido en un commit, una nota técnica o un diagrama.',
        actionLabel: 'Ver la ruta completa',
      },
      {
        title: 'Convierte el LogBook en un portafolio técnico',
        description:
          'Registra las horas invertidas, los comandos útiles y los bloqueos superados. Ese historial documenta tu evolución y sirve de base directa para los ADRs y RFCs de la pestaña Gobernanza.',
        actionLabel: 'Abrir LogBook',
      },
    ],
    heroKicker: (weeks: number, phases: number) => `estudiar.cloud · Ruta abierta de Arquitectura de IA · ${weeks} semanas · ${phases} fases`,
    heroTitleA: 'Estudia ',
    heroTitleB: 'Inteligencia Artificial',
    heroSub: 'Estudia con un método semanal y guarda tu LogBook en la nube',
    heroText:
      'Leer teoría o ejecutar notebooks sueltos no construye criterio de arquitectura. Esta plataforma organiza tu recorrido en ciclos prácticos, simuladores de trade-off y un diario técnico semanal. Crea tu cuenta gratuita antes de empezar para mantener todo tu avance sincronizado.',
    createAccount: 'Crear cuenta con Google y guardar el progreso',
    configureCloud: 'Configurar cuenta en la nube',
    exploreFirst: 'Explorar primero el Currículo',
    goCurriculum: 'Ir al Currículo',
    openMyLogbook: 'Abrir mi LogBook',
    noFormNote:
      'Sin formularios largos: al entrar con Google, tu perfil se crea automáticamente. Si ya empezaste en modo visitante, podrás migrar tus registros locales a la nube con un clic.',
    pendingNote: (email: string) => `Conectado como ${email}. Tu perfil espera la aprobación del administrador para habilitar el guardado en la nube.`,
    activeNote: (email: string) => `Sesión activa como ${email} · Tu checklist semanal, tu LogBook y tus borradores de gobernanza están vinculados a tu cuenta.`,
    cadence: 'Ritmo semanal recomendado',
    stepsPerWeek: '6 etapas / semana',
    weeks: 'Semanas',
    steps: 'Etapas',
    saving: 'Guardado',
    cloud: 'En la nube',
    local: 'Local',
    howTitle: 'Cómo aprovechar al máximo la ruta',
    howText: 'Reserva de 4 a 6 horas por semana siguiendo esta secuencia para convertir la lectura en decisiones de arquitectura verificables.',
    structureTitle: (n: number) => `Estructura del recorrido en ${n} ciclos`,
    structureText:
      'Puedes seguir las 32 semanas en orden o usar los filtros del Currículo para centrarte en RAG, Fine-Tuning, Producción/FinOps o adelantar la Inferencia Causal después del Ciclo 1.',
    seeAllWeeks: 'Ver todas las semanas',
    cycle: 'Ciclo',
    weeksInCycle: (n: number) => (n === 1 ? '1 semana en este ciclo' : `${n} semanas en este ciclo`),
    accountTitle: 'Crea tu cuenta para no perder tu LogBook ni tu avance',
    accountText:
      'Sin iniciar sesión, tus marcas quedan atadas al almacenamiento temporal del navegador actual. Al entrar con tu cuenta de Google, todo tu historial queda guardado y disponible desde cualquier dispositivo.',
    guestTitle: 'Sin cuenta (modo visitante local)',
    guest1: 'Progreso guardado solo en el navegador actual (localStorage).',
    guest2: 'Si borras la caché, cambias de equipo o usas una pestaña de incógnito, los datos desaparecen.',
    guest3: 'Los borradores de gobernanza (ADR/RFC) no te siguen al cambiar de dispositivo.',
    googleTitle: 'Con tu cuenta de Google (LogBook en la nube)',
    google1: 'Checklist de 6 pasos de las 32 semanas sincronizado en tiempo real.',
    google2: 'Diario del LogBook con horas, comandos y bloqueos guardado en tu cuenta.',
    google3: 'Importación en 1 clic de lo que ya empezaste en modo visitante.',
    readyTitle: 'Cuenta conectada y lista para registrar tus estudios',
    stepsTitle: 'Paso 1: entra con tu cuenta de Google · Paso 2: abre el Currículo y marca la Semana 1',
    readyText: (done: number, entries: number) => `Ya tienes ${done} semana(s) completada(s) y ${entries} registro(s) en el LogBook.`,
    instantText: 'El registro es instantáneo en el primer inicio de sesión con Google, sin otra contraseña que recordar.',
    createAndSave: 'Crear cuenta y guardar el LogBook',
    accountInstructions: 'Ver instrucciones de la cuenta',
    continueCurriculum: 'Seguir en el Currículo',
    openLogbook: 'Abrir LogBook',
    reviewFirst: '¿Quieres revisar primero? Navega libremente por las 32 semanas, las lecturas y los simuladores.',
    curriculum: 'Currículo',
    labs: 'Labs Interactivos',
  },
});



export default function LandingView({
  phases,
  weeks,
  completedWeeks,
  weekLogs,
  logEntriesCount,
  firebaseConfigured,
  user,
  profile,
  onSignIn,
  onOpenCurriculum,
  onOpenLogbook,
  onOpenLabs,
  onOpenAccess,
}: LandingViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const steps = useWeeklySteps();
  const studyPillars = tx.pillars.map((p, i) => ({
    ...p,
    index: String(i + 1).padStart(2, '0'),
    target: PILLAR_TARGETS[i],
  }));
  // A Fase 0 é opcional: contagens e progresso usam só as 32 semanas da trilha.
  const coreWeeks = weeks.filter((w) => !w.optional);
  const corePhases = phases.filter((p) => !p.optional);
  const coreDone = completedWeeks.filter((n) => coreWeeks.some((w) => w.week === n)).length;
  const totalWeeks = coreWeeks.length || 32;
  const totalStepsDone = coreWeeks.reduce(
    (sum, w) => sum + countCompletedSteps(weekLogs[w.week]),
    0,
  );
  const totalPossibleSteps = totalWeeks * WEEKLY_STEPS.length;

  const isApprovedAccount = Boolean(user && user.emailVerified && profile?.status === 'approved');
  const isPendingAccount = Boolean(user && profile?.status === 'pending');

  const handlePrimaryAccountAction = () => {
    if (!firebaseConfigured) {
      onOpenAccess();
      return;
    }
    if (user) {
      onOpenCurriculum();
      return;
    }
    void onSignIn();
  };

  const handlePillarAction = (target: 'curriculum' | 'labs' | 'logbook') => {
    if (target === 'labs') {
      onOpenLabs();
    } else if (target === 'logbook') {
      onOpenLogbook();
    } else {
      onOpenCurriculum();
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 sm:py-14 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="space-y-5">
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              {tx.heroKicker(totalWeeks, corePhases.length || 7)}
            </p>
            <div className="space-y-2.5">
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-tinta leading-[1.08] [text-wrap:balance]">
                {tx.heroTitleA}<span className="grifo">{tx.heroTitleB}</span>
              </h1>
              <p className="text-lg sm:text-xl font-semibold text-tinta leading-snug [text-wrap:balance]">
                {tx.heroSub}
              </p>
            </div>
            <p className="text-base leading-relaxed text-slate-600 max-w-2xl">
              {tx.heroText}
            </p>
          </div>

          <div className="pt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={handlePrimaryAccountAction}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-tinta rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    {firebaseConfigured
                      ? tx.createAccount
                      : tx.configureCloud}
                  </button>
                  <AppLink
                    href={viewPath('curriculum', lang)}
                    onClick={onOpenCurriculum}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:text-tinta underline underline-offset-4 decoration-slate-300 hover:decoration-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {tx.exploreFirst}
                    <ArrowRight className="w-4 h-4" />
                  </AppLink>
                </>
              ) : (
                <>
                  <AppLink
                    href={viewPath('curriculum', lang)}
                    onClick={onOpenCurriculum}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-tinta rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {tx.goCurriculum}
                    <ArrowRight className="w-4 h-4" />
                  </AppLink>
                  <AppLink
                    href={viewPath('logbook', lang)}
                    onClick={onOpenLogbook}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:text-tinta underline underline-offset-4 decoration-slate-300 hover:decoration-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {tx.openMyLogbook}
                  </AppLink>
                </>
              )}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              {!user
                ? tx.noFormNote
                : isPendingAccount
                  ? tx.pendingNote(user.email ?? '')
                  : tx.activeNote(user.email ?? '')}
            </p>
          </div>
        </div>

        {/* Right Architectural Focal Panel: 6-Step Weekly Cadence + Account Status */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-tinta">
                {tx.cadence}
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                {tx.stepsPerWeek}
              </span>
            </div>

            <ol className="divide-y divide-slate-100">
              {steps.map((step, idx) => (
                <li key={step.id} className="py-2.5 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-tinta tabular-nums pt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-tinta">
                      {step.fullLabel.replace(/^\d+\.\s*/, '')}
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {tx.stepHints[step.id]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">{tx.weeks}</p>
              <p className="text-lg font-bold text-tinta font-mono tabular-nums">
                {coreDone}/{totalWeeks}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{tx.steps}</p>
              <p className="text-lg font-bold text-tinta font-mono tabular-nums">
                {totalStepsDone}/{totalPossibleSteps}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{tx.saving}</p>
              <p className="text-sm font-semibold text-tinta pt-1 flex items-center gap-1.5">
                {isApprovedAccount ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{tx.cloud}</span>
                  </>
                ) : (
                  <>
                    <Laptop className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{tx.local}</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </aside>
      </section>

      {/* Section 1: How to get the most out of the Study Track */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-tinta [text-wrap:balance]">
            {tx.howTitle}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            {tx.howText}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {studyPillars.map((pillar) => (
            <article
              key={pillar.index}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <p className="font-mono text-xs font-semibold text-[#B45309] tabular-nums">
                  {pillar.index}.
                </p>
                <h3 className="text-lg font-semibold text-tinta leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">{pillar.description}</p>
              </div>
              <div>
                <AppLink
                  href={viewPath(pillar.target, lang)}
                  onClick={() => handlePillarAction(pillar.target)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-tinta hover:text-tinta-2 underline underline-offset-4 decoration-slate-300 hover:decoration-tinta transition-colors cursor-pointer"
                >
                  {pillar.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </AppLink>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 2: Real 4-Cycle Structure + Track Selection */}
      {phases.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-tinta [text-wrap:balance]">
                {tx.structureTitle(phases.length)}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {tx.structureText}
              </p>
            </div>
            <AppLink
              href={viewPath('curriculum', lang)}
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta hover:text-tinta-2 underline underline-offset-4 shrink-0 cursor-pointer"
            >
              {tx.seeAllWeeks}
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {phases.map((phase) => {
              const phaseWeeks = weeks.filter((w) => w.phase === phase.id);
              return (
                <div
                  key={phase.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-slate-500 tabular-nums">
                      {tx.cycle} {phase.id} · {phase.weeksRange}
                    </p>
                    <h3 className="text-base font-semibold text-tinta leading-snug">
                      {phase.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">{phase.subtitle}</p>
                  </div>
                  <p className="text-xs font-mono text-slate-500 tabular-nums border-t border-slate-100 pt-3">
                    {tx.weeksInCycle(phaseWeeks.length)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 3: Why Create an Account + LogBook Cloud Sync */}
      <section className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-tinta [text-wrap:balance]">
            {tx.accountTitle}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            {tx.accountText}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-papel border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Laptop className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{tx.guestTitle}</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>{tx.guest1}</li>
              <li>{tx.guest2}</li>
              <li>{tx.guest3}</li>
            </ul>
          </div>

          <div className="bg-papel border border-tinta/25 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-tinta">
              <ShieldCheck className="w-4 h-4 text-tinta shrink-0" />
              <span>{tx.googleTitle}</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{tx.google1}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{tx.google2}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{tx.google3}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-tinta">
              {user
                ? tx.readyTitle
                : tx.stepsTitle}
            </p>
            <p className="text-xs text-slate-500">
              {user
                ? tx.readyText(coreDone, logEntriesCount)
                : tx.instantText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!user ? (
              <button
                type="button"
                onClick={handlePrimaryAccountAction}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-tinta rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {firebaseConfigured ? tx.createAndSave : tx.accountInstructions}
              </button>
            ) : (
              <AppLink
                href={viewPath('curriculum', lang)}
                onClick={onOpenCurriculum}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-tinta rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {tx.continueCurriculum}
              </AppLink>
            )}
            <AppLink
              href={viewPath('logbook', lang)}
              onClick={onOpenLogbook}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <NotebookPen className="w-4 h-4" />
              {tx.openLogbook}
            </AppLink>
          </div>
        </div>
      </section>

      {/* Quiet quick-jump strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{tx.reviewFirst}</span>
        </div>
        <div className="flex items-center gap-5">
          <AppLink
            href={viewPath('curriculum', lang)}
            onClick={onOpenCurriculum}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-tinta cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {tx.curriculum}
          </AppLink>
          <AppLink
            href={viewPath('labs', lang)}
            onClick={onOpenLabs}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-tinta cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {tx.labs}
          </AppLink>
        </div>
      </section>
    </div>
  );
}
