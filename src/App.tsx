import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { AlertTriangle, X } from 'lucide-react';
import Logo from './components/Logo';
import AppLink from './components/AppLink';
import AccessControlView from './components/AccessControlView';
import ConceptReaderView from './components/ConceptReaderView';
import CurriculumView from './components/CurriculumView';
import GovernanceView from './components/GovernanceView';
import IrlView from './components/IrlView';
import InteractiveLabsView from './components/InteractiveLabsView';
import LandingView from './components/LandingView';
import PrivacyView from './components/PrivacyView';
import SiteMapView from './components/SiteMapView';
import NotFoundView from './components/NotFoundView';
import LogbookView, {
  WEEKLY_STEPS,
  countCompletedSteps,
  createEmptyWeekLog,
} from './components/LogbookView';
import {
  OperationType,
  auth,
  consumeGoogleRedirectResult,
  createLogEntry,
  db,
  ensureUserProfile,
  formatAuthError,
  handleFirestoreError,
  isAdminProfile,
  isFirebaseConfigured,
  migrateLocalProgressToCloud,
  removeLogEntry,
  saveGovernanceDraft,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
  updateLogEntry,
  upsertWeekLog,
} from './firebase';
import {
  LANG_STORAGE_KEY,
  LangProvider,
  defineText,
  isLang,
  parsePath,
  pathFor,
  translatePath,
  type Lang,
  type ParsedLocation,
  type ViewMode,
} from './i18n';
import type {
  LogbookEntry,
  PhaseInfo,
  RegistrationMode,
  UserProfile,
  WeekLogState,
  WeekMeta,
  WeeklyStepId,
} from './types';

const STORAGE_WEEK_LOGS_KEY = 'ai_architect_week_logs_v2';
const STORAGE_COMPLETED_LEGACY_KEY = 'ai_architect_completed_weeks_v1';
const STORAGE_LOGBOOK_KEY = 'ai_architect_logbook_v2';

function loadInitialWeekLogs(): Record<number, WeekLogState> {
  try {
    const rawV2 = localStorage.getItem(STORAGE_WEEK_LOGS_KEY);
    if (rawV2) {
      return JSON.parse(rawV2) as Record<number, WeekLogState>;
    }
    const rawLegacy = localStorage.getItem(STORAGE_COMPLETED_LEGACY_KEY);
    if (rawLegacy) {
      const legacyWeeks = JSON.parse(rawLegacy) as number[];
      const migrated: Record<number, WeekLogState> = {};
      for (const w of legacyWeeks) {
        migrated[w] = {
          steps: {
            reading: true,
            self_check: true,
            exercise: true,
            gabarito: true,
            deliverable: true,
            commit: true,
          },
          hoursSpent: 0,
          lastUpdated: '',
          deliverableSummary: '',
          notes: '',
          blockers: '',
        };
      }
      return migrated;
    }
  } catch {
    // ignore storage parse error
  }
  return {};
}

// ---------------------------------------------------------------------------
// URLs reais para cada tela (o servidor usa os mesmos caminhos no sitemap e
// no HTML que entrega ao Google). A tabela de caminhos fica em i18n/routes.
// ---------------------------------------------------------------------------
const TEXT = defineText({
  pt: {
    viewTitles: {
      landing: 'EstudIAr — Estude Inteligência Artificial',
      curriculum: 'Currículo das 32 semanas | EstudIAr',
      labs: 'Labs Interativos | EstudIAr',
      irl: 'IRL: a trilha na vida real | EstudIAr',
      logbook: 'LogBook | EstudIAr',
      governance: 'Governança: ADR e RFC | EstudIAr',
      access: 'Conta | EstudIAr',
      privacy: 'Privacidade | EstudIAr',
      sitemap: 'Mapa do site | EstudIAr',
      notfound: 'Página não encontrada · Página no encontrada | EstudIAr',
    },
    week: 'Semana',
    curriculumLoadFailed: 'Não foi possível carregar a trilha de estudos.',
    loadError: 'Erro ao carregar dados.',
    profileInitError: 'Erro ao inicializar perfil de acesso.',
    configureFirebase: 'Configurar Firebase',
    signInGoogle: 'Entrar com Google',
    adminAccess: 'Admin · Acesso',
    accountPending: 'Conta · Pendente',
    accountSuspended: 'Conta · Suspensa',
    accountCloud: 'Conta · Nuvem',
    homeAria: 'EstudIAr — página inicial',
    navHome: 'Início',
    navCurriculum: 'Currículo',
    navReader: 'Leitura & Notebooks',
    navLabs: 'Labs Interativos',
    navIrlTitle: 'IRL: in real life, projetos na vida real',
    navLogbook: 'LogBook',
    navGovernance: 'Governança',
    navAccess: 'Acesso',
    loading: 'Carregando...',
    redirectLogin: 'Login por Redirecionamento',
    closeLoginWarning: 'Fechar aviso de login',
    loadingTrack: 'Carregando trilha de 32 semanas...',
    footer: 'EstudIAr — Estude Inteligência Artificial · estudiar.cloud · Trilha aberta de 32 semanas (Apache 2.0)',
    privacy: 'Privacidade',
    sitemap: 'Mapa do site',
    repo: 'Repositório no GitHub',
    languageLabel: 'Idioma',
  },
  es: {
    viewTitles: {
      landing: 'EstudIAr — Estudia Inteligencia Artificial',
      curriculum: 'Currículo de las 32 semanas | EstudIAr',
      labs: 'Labs Interactivos | EstudIAr',
      irl: 'IRL: la ruta en la vida real | EstudIAr',
      logbook: 'LogBook | EstudIAr',
      governance: 'Gobernanza: ADR y RFC | EstudIAr',
      access: 'Cuenta | EstudIAr',
      privacy: 'Privacidad | EstudIAr',
      sitemap: 'Mapa del sitio | EstudIAr',
      notfound: 'Página no encontrada · Página não encontrada | EstudIAr',
    },
    week: 'Semana',
    curriculumLoadFailed: 'No fue posible cargar la ruta de estudio.',
    loadError: 'Error al cargar los datos.',
    profileInitError: 'Error al inicializar el perfil de acceso.',
    configureFirebase: 'Configurar Firebase',
    signInGoogle: 'Entrar con Google',
    adminAccess: 'Admin · Acceso',
    accountPending: 'Cuenta · Pendiente',
    accountSuspended: 'Cuenta · Suspendida',
    accountCloud: 'Cuenta · Nube',
    homeAria: 'EstudIAr — página de inicio',
    navHome: 'Inicio',
    navCurriculum: 'Currículo',
    navReader: 'Lectura y Notebooks',
    navLabs: 'Labs Interactivos',
    navIrlTitle: 'IRL: in real life, proyectos en la vida real',
    navLogbook: 'LogBook',
    navGovernance: 'Gobernanza',
    navAccess: 'Acceso',
    loading: 'Cargando...',
    redirectLogin: 'Iniciar sesión por redirección',
    closeLoginWarning: 'Cerrar aviso de inicio de sesión',
    loadingTrack: 'Cargando la ruta de 32 semanas...',
    footer: 'EstudIAr — Estudia Inteligencia Artificial · estudiar.cloud · Ruta abierta de 32 semanas (Apache 2.0)',
    privacy: 'Privacidad',
    sitemap: 'Mapa del sitio',
    repo: 'Repositorio en GitHub',
    languageLabel: 'Idioma',
  },
});

/**
 * Idioma da primeira visita: o da URL, se for /es; senão a escolha salva;
 * senão o do navegador. Só redireciona quando não há escolha salva.
 */
function initialLang(pathname: string): Lang {
  const fromPath = parsePath(pathname).lang;
  if (fromPath !== 'pt') return fromPath;
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (isLang(saved)) return saved;
    if (navigator.language?.toLowerCase().startsWith('es')) return 'es';
  } catch {
    // storage indisponível
  }
  return 'pt';
}

/** Tela do app; `notfound` é a 404 (não tem URL própria: mantém a digitada). */
type AppView = ViewMode | 'notfound';

const viewOf = (loc: ParsedLocation): AppView => (loc.known ? loc.view : 'notfound');

export default function App() {
  const initialLocation = useMemo(() => parsePath(window.location.pathname), []);
  const [lang, setLang] = useState<Lang>(() => initialLang(window.location.pathname));
  const tx = TEXT[lang];
  const [view, setView] = useState<AppView>(viewOf(initialLocation));
  const [phases, setPhases] = useState<PhaseInfo[]>([]);
  const [weeks, setWeeks] = useState<WeekMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedWeek, setSelectedWeek] = useState(initialLocation.week ?? 1);

  // Estado → URL: cada mudança de tela ou de semana vira uma entrada no
  // histórico, para o botão Voltar funcionar e cada leitura ter link próprio.
  useEffect(() => {
    document.documentElement.lang = lang === 'es' ? 'es' : 'pt-BR';
    if (view === 'notfound') {
      document.title = tx.viewTitles.notfound;
      return;
    }
    const target = pathFor(view, lang, selectedWeek);
    if (window.location.pathname !== target) {
      window.history.pushState(null, '', target);
    }
    if (view === 'reader') {
      const meta = weeks.find((w) => w.week === selectedWeek);
      const pad = String(selectedWeek).padStart(2, '0');
      // Até o currículo carregar, fica o título completo que o servidor enviou:
      // um título provisório pode ser indexado pelo Google.
      if (meta) document.title = `${tx.week} ${pad} — ${meta.title} | EstudIAr`;
    } else {
      document.title = tx.viewTitles[view];
    }
  }, [view, selectedWeek, weeks, lang, tx]);

  const changeLang = (next: Lang) => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // storage indisponível
    }
    if (next === lang) return;
    if (view !== 'notfound') window.history.pushState(null, '', translatePath(window.location.pathname, next));
    setLang(next);
  };

  // URL → estado: botões Voltar/Avançar do navegador.
  useEffect(() => {
    const onPop = () => {
      const next = parsePath(window.location.pathname);
      setLang(next.lang);
      setView(viewOf(next));
      if (next.week !== undefined) setSelectedWeek(next.week);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [readerTab, setReaderTab] = useState<'concept' | 'notebook'>('concept');
  const [logbookSubTab, setLogbookSubTab] = useState<'steps' | 'journal'>('steps');
  const [activeLabId, setActiveLabId] = useState('threshold-cost');
  // Lido antes de qualquer troca de URL: o redirecionamento de idioma descarta a âncora.
  const [irlTarget, setIrlTarget] = useState<string | null>(() =>
    initialLocation.view === 'irl' ? window.location.hash.slice(1) || null : null,
  );

  // Local guest state (also used as migration source if local progress exists)
  const [localWeekLogs, setLocalWeekLogs] = useState<Record<number, WeekLogState>>(loadInitialWeekLogs);
  const [localLogEntries, setLocalLogEntries] = useState<LogbookEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LOGBOOK_KEY);
      return raw ? (JSON.parse(raw) as LogbookEntry[]) : [];
    } catch {
      return [];
    }
  });

  // Firebase Auth & RBAC state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [registrationMode, setRegistrationMode] = useState<RegistrationMode>('open_authenticated');
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // Cloud Firestore state for approved users
  const [cloudWeekLogs, setCloudWeekLogs] = useState<Record<number, WeekLogState>>({});
  const [cloudWeekIds, setCloudWeekIds] = useState<Set<number>>(new Set());
  const [cloudLogEntries, setCloudLogEntries] = useState<LogbookEntry[]>([]);
  const [cloudAdrDraft, setCloudAdrDraft] = useState<string | undefined>(undefined);
  const [cloudRfcDraft, setCloudRfcDraft] = useState<string | undefined>(undefined);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [migrating, setMigrating] = useState(false);

  const weekDebounceTimers = useRef<Record<number, number>>({});

  // Load curriculum catalog from Express backend
  useEffect(() => {
    fetch(`/api/curriculum?lang=${lang}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(TEXT[lang].curriculumLoadFailed);
        return (await res.json()) as { phases: PhaseInfo[]; weeks: WeekMeta[] };
      })
      .then((data) => {
        setPhases(data.phases);
        setWeeks(data.weeks);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : TEXT[lang].loadError);
        setLoading(false);
      });
  }, [lang]);

  // Persist guest local progress
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WEEK_LOGS_KEY, JSON.stringify(localWeekLogs));
    } catch {
      // ignore storage errors
    }
  }, [localWeekLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOGBOOK_KEY, JSON.stringify(localLogEntries));
    } catch {
      // ignore storage errors
    }
  }, [localLogEntries]);

  // Cleanup debounce timers
  useEffect(() => {
    return () => {
      Object.values(weekDebounceTimers.current).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const firebaseReady = isFirebaseConfigured();

  // Auth listener & redirect completion
  useEffect(() => {
    if (!firebaseReady || !auth) {
      setAuthLoading(false);
      return;
    }

    void consumeGoogleRedirectResult().catch((err) => {
      setAuthError(formatAuthError(err));
    });

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setAuthError(null);
      if (!nextUser) {
        setUser(null);
        setProfile(null);
        setAllUsers([]);
        setCloudWeekLogs({});
        setCloudWeekIds(new Set());
        setCloudLogEntries([]);
        setCloudAdrDraft(undefined);
        setCloudRfcDraft(undefined);
        setCloudLoaded(false);
        setAuthLoading(false);
        return;
      }

      setUser(nextUser);
      try {
        await ensureUserProfile(nextUser);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : TEXT[lang].profileInitError);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [firebaseReady]);

  // User profile & access policy listeners
  useEffect(() => {
    if (!firebaseReady || !db || !user || !user.emailVerified) return;

    const userDocPath = `users/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, userDocPath);
      },
    );

    const unsubConfig = onSnapshot(
      doc(db, 'config', 'access'),
      (snap) => {
        if (snap.exists()) {
          const mode = snap.data()?.registrationMode as RegistrationMode | undefined;
          if (mode === 'approval_required' || mode === 'open_authenticated') {
            setRegistrationMode(mode);
          }
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'config/access');
      },
    );

    return () => {
      unsubProfile();
      unsubConfig();
    };
  }, [firebaseReady, user]);

  const isAdmin = Boolean(user?.emailVerified) && isAdminProfile(profile);

  const canPersistToCloud = Boolean(
    firebaseReady && user && user.emailVerified && profile?.status === 'approved',
  );

  // Admin users directory listener
  useEffect(() => {
    if (!firebaseReady || !db || !user || !user.emailVerified || !isAdmin) {
      setAllUsers([]);
      return;
    }

    setUsersLoading(true);
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as UserProfile);
        const orderRank: Record<string, number> = { pending: 0, approved: 1, revoked: 2 };
        list.sort((a, b) => {
          const diff = (orderRank[a.status] ?? 9) - (orderRank[b.status] ?? 9);
          if (diff !== 0) return diff;
          return a.email.localeCompare(b.email);
        });
        setAllUsers(list);
        setUsersLoading(false);
      },
      (err) => {
        setUsersLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'users');
      },
    );

    return () => unsubUsers();
  }, [firebaseReady, user, isAdmin]);

  // Approved user cloud data listeners (weekLogs, logEntries, governance drafts)
  useEffect(() => {
    if (!firebaseReady || !db || !user || !canPersistToCloud) {
      setCloudWeekLogs({});
      setCloudWeekIds(new Set());
      setCloudLogEntries([]);
      setCloudAdrDraft(undefined);
      setCloudRfcDraft(undefined);
      setCloudLoaded(false);
      return;
    }

    let gotWeeks = false;
    let gotEntries = false;
    const markLoaded = () => {
      if (gotWeeks && gotEntries) {
        setCloudLoaded(true);
      }
    };

    const weekLogsPath = `users/${user.uid}/weekLogs`;
    const unsubWeeks = onSnapshot(
      query(collection(db, 'users', user.uid, 'weekLogs'), where('ownerUid', '==', user.uid)),
      (snap) => {
        const nextMap: Record<number, WeekLogState> = {};
        const nextIds = new Set<number>();
        for (const d of snap.docs) {
          const raw = d.data() as {
            week: number;
            steps: Record<WeeklyStepId, boolean>;
            hoursSpent: number;
            lastUpdated: string;
            deliverableSummary: string;
            notes: string;
            blockers: string;
          };
          if (typeof raw.week === 'number') {
            nextIds.add(raw.week);
            nextMap[raw.week] = {
              steps: raw.steps,
              hoursSpent: raw.hoursSpent ?? 0,
              lastUpdated: raw.lastUpdated ?? '',
              deliverableSummary: raw.deliverableSummary ?? '',
              notes: raw.notes ?? '',
              blockers: raw.blockers ?? '',
            };
          }
        }
        setCloudWeekLogs(nextMap);
        setCloudWeekIds(nextIds);
        gotWeeks = true;
        markLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, weekLogsPath);
      },
    );

    const entriesPath = `users/${user.uid}/logEntries`;
    const unsubEntries = onSnapshot(
      query(collection(db, 'users', user.uid, 'logEntries'), where('ownerUid', '==', user.uid)),
      (snap) => {
        const list: LogbookEntry[] = snap.docs.map((d) => {
          const raw = d.data() as Omit<LogbookEntry, 'id'>;
          return {
            id: d.id,
            date: raw.date,
            week: raw.week,
            title: raw.title,
            hours: raw.hours,
            notes: raw.notes,
            blockers: raw.blockers ?? '',
            commandSnippet: raw.commandSnippet,
          };
        });
        list.sort((a, b) => b.date.localeCompare(a.date));
        setCloudLogEntries(list);
        gotEntries = true;
        markLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, entriesPath);
      },
    );

    const draftsPath = `users/${user.uid}/drafts`;
    const unsubDrafts = onSnapshot(
      query(collection(db, 'users', user.uid, 'drafts'), where('ownerUid', '==', user.uid)),
      (snap) => {
        for (const d of snap.docs) {
          const raw = d.data() as { kind: 'adr' | 'rfc'; content: string };
          if (raw.kind === 'adr') setCloudAdrDraft(raw.content);
          if (raw.kind === 'rfc') setCloudRfcDraft(raw.content);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, draftsPath);
      },
    );

    return () => {
      unsubWeeks();
      unsubEntries();
      unsubDrafts();
    };
  }, [firebaseReady, user, canPersistToCloud]);

  const weekLogs = canPersistToCloud ? cloudWeekLogs : localWeekLogs;
  const logEntries = canPersistToCloud ? cloudLogEntries : localLogEntries;

  const hasLocalMigration = useMemo(() => {
    if (!canPersistToCloud || !cloudLoaded) return false;
    const cloudEmpty = Object.keys(cloudWeekLogs).length === 0 && cloudLogEntries.length === 0;
    const localHasData = Object.keys(localWeekLogs).length > 0 || localLogEntries.length > 0;
    return cloudEmpty && localHasData;
  }, [canPersistToCloud, cloudLoaded, cloudWeekLogs, cloudLogEntries, localWeekLogs, localLogEntries]);

  const handleMigrateLocal = async () => {
    if (!user || !canPersistToCloud) return;
    setMigrating(true);
    try {
      await migrateLocalProgressToCloud(user.uid, localWeekLogs, localLogEntries);
    } finally {
      setMigrating(false);
    }
  };

  const completedWeeks = useMemo(() => {
    return Object.entries(weekLogs)
      .filter(([, state]) => countCompletedSteps(state) === WEEKLY_STEPS.length)
      .map(([w]) => Number(w))
      .sort((a, b) => a - b);
  }, [weekLogs]);

  const toggleCompleteWeek = (week: number) => {
    const current = weekLogs[week] ?? createEmptyWeekLog();
    const allDone = countCompletedSteps(current) === WEEKLY_STEPS.length;
    const nextDone = !allDone;
    const nextState: WeekLogState = {
      ...current,
      lastUpdated: new Date().toISOString().slice(0, 10),
      steps: {
        reading: nextDone,
        self_check: nextDone,
        exercise: nextDone,
        gabarito: nextDone,
        deliverable: nextDone,
        commit: nextDone,
      },
    };

    if (canPersistToCloud && user) {
      setCloudWeekLogs((prev) => ({ ...prev, [week]: nextState }));
      void upsertWeekLog(user.uid, week, nextState, cloudWeekIds.has(week));
    } else {
      setLocalWeekLogs((prev) => ({ ...prev, [week]: nextState }));
    }
  };

  const toggleStep = (week: number, step: WeeklyStepId) => {
    const current = weekLogs[week] ?? createEmptyWeekLog();
    const nextState: WeekLogState = {
      ...current,
      lastUpdated: new Date().toISOString().slice(0, 10),
      steps: {
        ...current.steps,
        [step]: !current.steps[step],
      },
    };

    if (canPersistToCloud && user) {
      setCloudWeekLogs((prev) => ({ ...prev, [week]: nextState }));
      void upsertWeekLog(user.uid, week, nextState, cloudWeekIds.has(week));
    } else {
      setLocalWeekLogs((prev) => ({ ...prev, [week]: nextState }));
    }
  };

  const updateWeekLog = (week: number, patch: Partial<WeekLogState>) => {
    const current = weekLogs[week] ?? createEmptyWeekLog();
    const nextState: WeekLogState = {
      ...current,
      ...patch,
    };

    if (canPersistToCloud && user) {
      setCloudWeekLogs((prev) => ({ ...prev, [week]: nextState }));
      if (weekDebounceTimers.current[week]) {
        window.clearTimeout(weekDebounceTimers.current[week]);
      }
      weekDebounceTimers.current[week] = window.setTimeout(() => {
        void upsertWeekLog(user.uid, week, nextState, cloudWeekIds.has(week));
      }, 450);
    } else {
      setLocalWeekLogs((prev) => ({ ...prev, [week]: nextState }));
    }
  };

  const addLogEntry = async (entry: Omit<LogbookEntry, 'id'>) => {
    if (canPersistToCloud && user) {
      await createLogEntry(user.uid, entry);
      return;
    }
    setLocalLogEntries((prev) => [
      { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
      ...prev,
    ]);
  };

  const updateLogEntryItem = async (id: string, entry: Omit<LogbookEntry, 'id'>) => {
    if (canPersistToCloud && user) {
      await updateLogEntry(user.uid, id, entry);
      return;
    }
    setLocalLogEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...entry, id } : item)),
    );
  };

  const deleteLogEntry = (id: string) => {
    if (canPersistToCloud && user) {
      void removeLogEntry(user.uid, id);
      return;
    }
    setLocalLogEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleSaveDraft = async (kind: 'adr' | 'rfc', content: string) => {
    if (!user || !canPersistToCloud) return;
    await saveGovernanceDraft(user.uid, kind, content);
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const handleSignInRedirect = async () => {
    setAuthError(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutUser();
  };

  const openWeek = (week: number, tab: 'concept' | 'notebook' = 'concept') => {
    setSelectedWeek(week);
    setReaderTab(tab);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLab = (labId: string) => {
    setActiveLabId(labId);
    setView('labs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Sem módulo, abre a página IRL do começo; com módulo, rola até ele. */
  const openIrl = (moduleId: string | null = null) => {
    setIrlTarget(moduleId);
    setView('irl');
    if (!moduleId) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const accountButtonLabel = !firebaseReady
    ? tx.configureFirebase
    : !user
      ? tx.signInGoogle
      : isAdmin
        ? tx.adminAccess
        : profile?.status === 'pending'
          ? tx.accountPending
          : profile?.status === 'revoked'
            ? tx.accountSuspended
            : tx.accountCloud;

  const langSwitch = (
    <div
      role="group"
      aria-label={tx.languageLabel}
      className="flex items-center rounded-lg border border-slate-200 text-[11px] font-semibold overflow-hidden shrink-0"
    >
      {(['pt', 'es'] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          lang={l === 'es' ? 'es' : 'pt-BR'}
          aria-pressed={lang === l}
          title={l === 'es' ? 'Español' : 'Português'}
          onClick={() => changeLang(l)}
          className={`px-2.5 py-1.5 uppercase cursor-pointer transition-colors ${
            lang === l ? 'bg-tinta text-white' : 'text-slate-600 hover:text-tinta'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );

  return (
    <LangProvider lang={lang}>
    <div className="min-h-screen flex flex-col bg-papel text-tinta">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <AppLink
            href={pathFor('landing', lang)}
            onClick={() => setView('landing')}
            aria-label={tx.homeAria}
            className="whitespace-nowrap shrink-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sinapse"
          >
            <Logo markSize={32} wordmarkClassName="text-xl sm:text-2xl" />
          </AppLink>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden xl:flex items-center gap-5 text-sm font-medium text-slate-600">
            <AppLink
              href={pathFor('landing', lang)}
              onClick={() => setView('landing')}
              className={`hover:text-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'landing'
                  ? 'text-tinta grifo'
                  : ''
              }`}
            >
              {tx.navHome}
            </AppLink>
            <AppLink
              href={pathFor('curriculum', lang)}
              onClick={() => setView('curriculum')}
              className={`hover:text-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'curriculum'
                  ? 'text-tinta grifo'
                  : ''
              }`}
            >
              {tx.navCurriculum}
            </AppLink>
            <AppLink
              href={pathFor('irl', lang)}
              onClick={() => openIrl()}
              title={tx.navIrlTitle}
              aria-label={tx.navIrlTitle}
              aria-current={view === 'irl' ? 'page' : undefined}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'irl'
                  ? 'bg-tinta text-white'
                  : 'bg-marca-texto text-tinta hover:bg-marca-texto-2'
              }`}
            >
              IRL
            </AppLink>
            <AppLink
              href={pathFor('reader', lang, selectedWeek)}
              onClick={() => setView('reader')}
              className={`hover:text-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'reader'
                  ? 'text-tinta grifo'
                  : ''
              }`}
            >
              {tx.navReader}
            </AppLink>
            <AppLink
              href={pathFor('labs', lang)}
              onClick={() => setView('labs')}
              className={`hover:text-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'labs'
                  ? 'text-tinta grifo'
                  : ''
              }`}
            >
              {tx.navLabs}
            </AppLink>
            <AppLink
              href={pathFor('logbook', lang)}
              onClick={() => setView('logbook')}
              className={`hover:text-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'logbook'
                  ? 'text-tinta grifo'
                  : ''
              }`}
            >
              {tx.navLogbook}
            </AppLink>
            <AppLink
              href={pathFor('governance', lang)}
              onClick={() => setView('governance')}
              className={`hover:text-tinta transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'governance'
                  ? 'text-tinta grifo'
                  : ''
              }`}
            >
              {tx.navGovernance}
            </AppLink>
          </nav>

          {/* Zone 3: idioma + 1 primary action */}
          <div className="shrink-0 flex items-center gap-2 sm:gap-3">
            {langSwitch}
            <button
              type="button"
              onClick={() => {
                if (!firebaseReady || user) {
                  setView('access');
                } else {
                  void handleSignIn();
                }
              }}
              className="px-3 sm:px-4 py-2 text-xs font-medium text-white bg-tinta rounded-lg hover:bg-tinta-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authLoading ? tx.loading : accountButtonLabel}
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="xl:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600">
          <AppLink
            href={pathFor('landing', lang)}
            onClick={() => setView('landing')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'landing' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navHome}
          </AppLink>
          <AppLink
            href={pathFor('curriculum', lang)}
            onClick={() => setView('curriculum')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'curriculum' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navCurriculum}
          </AppLink>
          <AppLink
            href={pathFor('irl', lang)}
            onClick={() => openIrl()}
            aria-label={tx.navIrlTitle}
            aria-current={view === 'irl' ? 'page' : undefined}
            className={`whitespace-nowrap shrink-0 px-2 py-1 rounded-md font-semibold ${view === 'irl' ? 'bg-tinta text-white' : 'bg-marca-texto text-tinta'}`}
          >
            IRL
          </AppLink>
          <AppLink
            href={pathFor('reader', lang, selectedWeek)}
            onClick={() => setView('reader')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'reader' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navReader}
          </AppLink>
          <AppLink
            href={pathFor('labs', lang)}
            onClick={() => setView('labs')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'labs' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navLabs}
          </AppLink>
          <AppLink
            href={pathFor('logbook', lang)}
            onClick={() => setView('logbook')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'logbook' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navLogbook}
          </AppLink>
          <AppLink
            href={pathFor('governance', lang)}
            onClick={() => setView('governance')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'governance' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navGovernance}
          </AppLink>
          <AppLink
            href={pathFor('access', lang)}
            onClick={() => setView('access')}
            className={`whitespace-nowrap shrink-0 py-1 ${view === 'access' ? 'text-tinta font-semibold' : ''}`}
          >
            {tx.navAccess}
          </AppLink>
        </div>
      </header>

      {authError && (
        <div className="mx-auto max-w-[1320px] w-full px-6 pt-4">
          <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-3.5 text-xs text-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5 sm:mt-0" />
              <span className="leading-relaxed">{authError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              {typeof window !== 'undefined' && window.self === window.top && firebaseReady && !user && (
                <button
                  type="button"
                  onClick={() => void handleSignInRedirect()}
                  className="px-3 py-1.5 font-medium bg-tinta text-white rounded-md hover:bg-tinta-2 whitespace-nowrap cursor-pointer"
                >
                  {tx.redirectLogin}
                </button>
              )}
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label={tx.closeLoginWarning}
                className="p-1 text-red-600 hover:text-red-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1">
        {loading && (
          <div className="mx-auto max-w-[1200px] px-6 py-16 text-sm text-slate-500">
            {tx.loadingTrack}
          </div>
        )}

        {error && !loading && (
          <div className="mx-auto max-w-[1200px] px-6 py-16">
            <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-red-700">
              {error}
            </div>
          </div>
        )}

        {!loading && !error && (
          <>
            {view === 'landing' && (
              <LandingView
                phases={phases}
                weeks={weeks}
                completedWeeks={completedWeeks}
                weekLogs={weekLogs}
                logEntriesCount={logEntries.length}
                firebaseConfigured={firebaseReady}
                user={user}
                profile={profile}
                onSignIn={handleSignIn}
                onOpenCurriculum={() => {
                  setView('curriculum');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenLogbook={() => {
                  setView('logbook');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenLabs={() => {
                  setView('labs');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAccess={() => {
                  setView('access');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {view === 'curriculum' && (
              <CurriculumView
                phases={phases}
                weeks={weeks}
                completedWeeks={completedWeeks}
                weekLogs={weekLogs}
                firebaseConfigured={firebaseReady}
                user={user}
                profile={profile}
                onSignIn={handleSignIn}
                onOpenAccess={() => setView('access')}
                onToggleComplete={toggleCompleteWeek}
                onOpenWeek={openWeek}
                onOpenLab={openLab}
                onOpenLogbook={() => setView('logbook')}
              />
            )}

            {view === 'reader' && (
              <ConceptReaderView
                phases={phases}
                weeks={weeks}
                selectedWeek={selectedWeek}
                initialTab={readerTab}
                completedWeeks={completedWeeks}
                weekLogs={weekLogs}
                logEntries={logEntries}
                firebaseConfigured={firebaseReady}
                user={user}
                canPersistToCloud={canPersistToCloud}
                onSelectWeek={(w) => setSelectedWeek(w)}
                onToggleComplete={toggleCompleteWeek}
                onToggleStep={toggleStep}
                onUpdateWeekLog={updateWeekLog}
                onOpenLab={openLab}
                onAddLogEntry={addLogEntry}
                onUpdateLogEntry={updateLogEntryItem}
                onDeleteLogEntry={deleteLogEntry}
                onOpenLogbook={(subTab) => {
                  setLogbookSubTab(subTab ?? 'steps');
                  setView('logbook');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenCurriculum={() => {
                  setView('curriculum');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenGovernance={() => {
                  setView('governance');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSignIn={handleSignIn}
                onOpenAccess={() => setView('access')}
                onOpenIrl={openIrl}
              />
            )}

            {view === 'irl' && (
              <IrlView weeks={weeks} targetId={irlTarget} onOpenWeek={(w) => openWeek(w, 'concept')} />
            )}

            {view === 'labs' && (
              <InteractiveLabsView
                activeLabId={activeLabId}
                onSelectLab={setActiveLabId}
                onOpenWeek={(w) => openWeek(w, 'concept')}
              />
            )}

            {view === 'logbook' && (
              <LogbookView
                weeks={weeks}
                weekLogs={weekLogs}
                logEntries={logEntries}
                initialSubTab={logbookSubTab}
                firebaseConfigured={firebaseReady}
                user={user}
                profile={profile}
                canPersistToCloud={canPersistToCloud}
                hasLocalMigration={hasLocalMigration}
                migrating={migrating}
                onMigrateLocal={handleMigrateLocal}
                onSignIn={handleSignIn}
                onOpenAccess={() => setView('access')}
                onToggleStep={toggleStep}
                onUpdateWeekLog={updateWeekLog}
                onAddLogEntry={addLogEntry}
                onDeleteLogEntry={deleteLogEntry}
                onOpenWeek={openWeek}
              />
            )}

            {view === 'governance' && (
              <GovernanceView
                canPersistToCloud={canPersistToCloud}
                cloudAdrDraft={cloudAdrDraft}
                cloudRfcDraft={cloudRfcDraft}
                onSaveDraft={handleSaveDraft}
                onOpenAccess={() => setView('access')}
              />
            )}

            {view === 'access' && (
              <AccessControlView
                phases={phases}
                weeks={weeks}
                firebaseConfigured={firebaseReady}
                user={user}
                profile={profile}
                authLoading={authLoading}
                authError={authError}
                registrationMode={registrationMode}
                allUsers={allUsers}
                usersLoading={usersLoading}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onOpenLogbook={() => setView('logbook')}
                onOpenPrivacy={() => {
                  setView('privacy');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {view === 'sitemap' && (
              <SiteMapView
                phases={phases}
                weeks={weeks}
                onOpenWeek={(w) => openWeek(w, 'concept')}
                onOpenPath={(path) => setView(parsePath(path).view)}
              />
            )}

            {view === 'notfound' && (
              <NotFoundView
                onGoHome={(target) => {
                  if (target !== lang) {
                    try {
                      localStorage.setItem(LANG_STORAGE_KEY, target);
                    } catch {
                      // storage indisponível
                    }
                    setLang(target);
                  }
                  setView('landing');
                }}
              />
            )}

            {view === 'privacy' && (
              <PrivacyView
                firebaseConfigured={firebaseReady}
                user={user}
                profile={profile}
                onSignIn={handleSignIn}
                onOpenAccess={() => {
                  setView('access');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
          </>
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-[1320px] px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>{tx.footer}</span>
          <div className="flex items-center gap-4">
            <AppLink
              href={pathFor('privacy', lang)}
              onClick={() => {
                setView('privacy');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-slate-600 hover:text-tinta underline underline-offset-2 cursor-pointer"
            >
              {tx.privacy}
            </AppLink>
            <a
              href={pathFor('sitemap', lang)}
              onClick={(e) => {
                e.preventDefault();
                setView('sitemap');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-slate-600 hover:text-tinta underline underline-offset-2"
            >
              {tx.sitemap}
            </a>
            <a
              href="https://github.com/NetoRibeiro/applied-ai-architecture"
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-tinta underline underline-offset-2"
            >
              {tx.repo}
            </a>
          </div>
        </div>
      </footer>
    </div>
    </LangProvider>
  );
}
