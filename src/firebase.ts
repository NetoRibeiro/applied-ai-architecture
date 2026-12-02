import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  deleteUser,
  getAuth,
  getRedirectResult,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type {
  LogbookEntry,
  PrivacyRequestStatus,
  PrivacyRequestType,
  RegistrationMode,
  UserProfile,
  UserRole,
  UserStatus,
  WeekLogState,
} from './types';

interface FirebaseClientConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

const bundledModules = import.meta.glob('../firebase-applet-config.json', {
  eager: true,
}) as Record<string, { default?: FirebaseClientConfig } & Partial<FirebaseClientConfig>>;

function getBundledFirebaseConfig(): FirebaseClientConfig | null {
  const mod = Object.values(bundledModules)[0];
  if (!mod) return null;
  const candidate = (mod.default ?? mod) as Partial<FirebaseClientConfig>;
  if (candidate.apiKey && candidate.projectId && candidate.appId) {
    return candidate as FirebaseClientConfig;
  }
  return null;
}

let app: FirebaseApp | null = null;
export let db: Firestore | null = null;
export let auth: Auth | null = null;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let initPromise: Promise<void> | null = null;

/**
 * Admin é quem tem `role: 'admin'` e `status: 'approved'` em `users/{uid}`.
 * Esta checagem só controla o que a interface mostra; quem bloqueia de
 * verdade são as regras do Firestore (`firestore.rules.example`).
 */
export function isAdminProfile(profile?: UserProfile | null): boolean {
  return profile?.role === 'admin' && profile?.status === 'approved';
}

export function isFirebaseConfigured(): boolean {
  return Boolean(db && auth);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function initFirebase(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    let config = getBundledFirebaseConfig();

    if (!config) {
      try {
        const res = await fetch('/api/public-config');
        if (res.ok) {
          const data = (await res.json()) as {
            firebase?: FirebaseClientConfig | null;
          };
          if (data.firebase?.apiKey && data.firebase?.projectId && data.firebase?.appId) {
            config = data.firebase;
          }
        }
      } catch {
        // fallback cleanly when offline or config unavailable
      }
    }

    if (config) {
      app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
      db = getFirestore(app, config.firestoreDatabaseId || '(default)');
      auth = getAuth(app);
      void testConnection();
    }
  })();

  return initPromise;
}

/**
 * Mensagens deste módulo seguem o idioma da página (<html lang>), que o App
 * mantém em sincronia com a URL. Aqui não há acesso ao contexto do React.
 */
function msg(pt: string, es: string): string {
  return typeof document !== 'undefined' && document.documentElement.lang.startsWith('es') ? es : pt;
}

function getReadyDb(): Firestore {
  if (!db) {
    throw new Error(msg('Firebase Firestore não configurado neste ambiente.', 'Firebase Firestore no está configurado en este entorno.'));
  }
  return db;
}

function getReadyAuth(): Auth {
  if (!auth) {
    throw new Error(msg('Firebase Authentication não configurado neste ambiente.', 'Firebase Authentication no está configurado en este entorno.'));
  }
  return auth;
}

export async function signInWithGoogle() {
  return signInWithPopup(getReadyAuth(), googleProvider);
}

export async function signInWithGoogleRedirect() {
  return signInWithRedirect(getReadyAuth(), googleProvider);
}

export async function consumeGoogleRedirectResult() {
  if (!auth) return null;
  return getRedirectResult(auth);
}

export function formatAuthError(error: unknown): string {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const message = error instanceof Error ? error.message : String(error);

  if (code === 'auth/invalid-continue-uri' || message.includes('auth/invalid-continue-uri')) {
    const origin = typeof window !== 'undefined' ? window.location.origin : host;
    const configuredAuthDomain = app?.options?.authDomain ?? '';
    return msg(
      `URL de retorno inválida para o Firebase (${origin}). Verifique: (1) acesse por HTTPS com domínio (evite http://IP), (2) adicione "${host}" em Firebase Console → Authentication → Settings → Authorized domains e (3) confirme FIREBASE_AUTH_DOMAIN="${configuredAuthDomain}" sem "https://" ou aspas.`,
      `URL de retorno no válida para Firebase (${origin}). Verifica: (1) entra por HTTPS con dominio (evita http://IP), (2) agrega "${host}" en Firebase Console → Authentication → Settings → Authorized domains y (3) confirma FIREBASE_AUTH_DOMAIN="${configuredAuthDomain}" sin "https://" ni comillas.`,
    );
  }
  if (code === 'auth/unauthorized-domain' || message.includes('auth/unauthorized-domain')) {
    return msg(
      `Domínio não autorizado no Firebase (${host}). Adicione "${host}" em Firebase Console → Authentication → Settings → Authorized domains.`,
      `Dominio no autorizado en Firebase (${host}). Agrega "${host}" en Firebase Console → Authentication → Settings → Authorized domains.`,
    );
  }
  if (code === 'auth/popup-closed-by-user' || message.includes('auth/popup-closed-by-user')) {
    return msg(
      `A janela de login foi fechada antes de concluir (${code || 'auth/popup-closed-by-user'}). Se estiver em um domínio próprio da VPS, tente o login por redirecionamento ou verifique se "${host}" está autorizado no Firebase.`,
      `La ventana de inicio de sesión se cerró antes de terminar (${code || 'auth/popup-closed-by-user'}). Si estás en un dominio propio de la VPS, prueba el inicio de sesión por redirección o verifica que "${host}" esté autorizado en Firebase.`,
    );
  }
  if (code === 'auth/popup-blocked' || message.includes('auth/popup-blocked')) {
    return msg(
      'O navegador bloqueou a janela popup do Google. Permita popups ou use o botão de login por redirecionamento.',
      'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes o usa el botón de inicio de sesión por redirección.',
    );
  }
  if (code === 'auth/operation-not-allowed' || message.includes('auth/operation-not-allowed')) {
    return msg(
      'O provedor Google não está habilitado em Firebase Console → Authentication → Sign-in method.',
      'El proveedor Google no está habilitado en Firebase Console → Authentication → Sign-in method.',
    );
  }
  if (code === 'auth/invalid-api-key' || code === 'auth/app-not-authorized') {
    return msg(
      `Configuração do Firebase inválida neste servidor (${code}). Confira FIREBASE_CONFIG_JSON ou FIREBASE_API_KEY / FIREBASE_AUTH_DOMAIN no EasyPanel.`,
      `Configuración de Firebase no válida en este servidor (${code}). Revisa FIREBASE_CONFIG_JSON o FIREBASE_API_KEY / FIREBASE_AUTH_DOMAIN en EasyPanel.`,
    );
  }
  return code ? `${message} (${code})` : message;
}

export async function signOutUser() {
  return signOut(getReadyAuth());
}

export function formatWeekDocId(week: number): string {
  return `week_${String(Math.trunc(week)).padStart(2, '0')}`;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const firestore = getReadyDb();
  const userPath = `users/${user.uid}`;
  const userRef = doc(firestore, 'users', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const cleanName = (user.displayName || user.email?.split('@')[0] || 'Estudante').slice(0, 120);
  const validPhoto =
    user.photoURL && user.photoURL.length > 0 && user.photoURL.length <= 500
      ? user.photoURL
      : undefined;

  if (!existingSnap.exists()) {
    // Todo cadastro nasce como student; o papel de admin é dado por outro
    // admin (ou, para o primeiro, à mão no Firebase Console).
    let initialStatus: UserStatus = 'approved';
    try {
      const configSnap = await getDoc(doc(firestore, 'config', 'access'));
      if (configSnap.exists() && configSnap.data()?.registrationMode === 'approval_required') {
        initialStatus = 'pending';
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'config/access');
    }

    const createPayload: Record<string, unknown> = {
      uid: user.uid,
      email: user.email || '',
      displayName: cleanName,
      role: 'student',
      status: initialStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    };
    if (validPhoto) {
      createPayload.photoURL = validPhoto;
    }

    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'permission-denied') {
        // Caso mais comum: e-mail na lista de bloqueio (conta suspensa).
        throw new Error(
          msg(
            'Não foi possível criar seu cadastro na nuvem. Se sua conta foi suspensa, faça um pedido na página de Privacidade.',
            'No fue posible crear tu registro en la nube. Si tu cuenta fue suspendida, haz una solicitud en la página de Privacidad.',
          ),
        );
      }
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  const updatePayload: Record<string, unknown> = {
    displayName: cleanName,
    lastLoginAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (validPhoto) {
    updatePayload.photoURL = validPhoto;
  }

  try {
    await updateDoc(userRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function upsertWeekLog(
  uid: string,
  week: number,
  state: WeekLogState,
  knownExists: boolean,
): Promise<void> {
  const firestore = getReadyDb();
  const weekId = formatWeekDocId(week);
  const docPath = `users/${uid}/weekLogs/${weekId}`;
  const ref = doc(firestore, 'users', uid, 'weekLogs', weekId);

  const normalizedSteps = {
    reading: Boolean(state.steps.reading),
    self_check: Boolean(state.steps.self_check),
    exercise: Boolean(state.steps.exercise),
    gabarito: Boolean(state.steps.gabarito),
    deliverable: Boolean(state.steps.deliverable),
    commit: Boolean(state.steps.commit),
  };

  let existsInDb = knownExists;
  if (!existsInDb) {
    try {
      const snap = await getDoc(ref);
      existsInDb = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }

  if (!existsInDb) {
    try {
      await setDoc(ref, {
        ownerUid: uid,
        week: Math.trunc(week),
        steps: normalizedSteps,
        hoursSpent: Math.max(0, Math.min(500, Number(state.hoursSpent) || 0)),
        lastUpdated: (state.lastUpdated || new Date().toISOString().slice(0, 10)).slice(0, 32),
        deliverableSummary: (state.deliverableSummary || '').slice(0, 1000),
        notes: (state.notes || '').slice(0, 10000),
        blockers: (state.blockers || '').slice(0, 5000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      steps: normalizedSteps,
      hoursSpent: Math.max(0, Math.min(500, Number(state.hoursSpent) || 0)),
      lastUpdated: (state.lastUpdated || new Date().toISOString().slice(0, 10)).slice(0, 32),
      deliverableSummary: (state.deliverableSummary || '').slice(0, 1000),
      notes: (state.notes || '').slice(0, 10000),
      blockers: (state.blockers || '').slice(0, 5000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function createLogEntry(
  uid: string,
  entry: Omit<LogbookEntry, 'id'>,
): Promise<string> {
  const firestore = getReadyDb();
  const colRef = collection(firestore, 'users', uid, 'logEntries');
  const newRef = doc(colRef);
  const docPath = `users/${uid}/logEntries/${newRef.id}`;

  const payload: Record<string, unknown> = {
    ownerUid: uid,
    date: entry.date.slice(0, 32),
    week: Math.trunc(entry.week),
    title: entry.title.trim().slice(0, 200),
    hours: Math.max(0, Math.min(100, Number(entry.hours) || 0)),
    notes: entry.notes.trim().slice(0, 10000),
    blockers: (entry.blockers || '').trim().slice(0, 3000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (entry.commandSnippet && entry.commandSnippet.trim().length > 0) {
    payload.commandSnippet = entry.commandSnippet.trim().slice(0, 4000);
  }

  try {
    await setDoc(newRef, payload);
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateLogEntry(
  uid: string,
  entryId: string,
  entry: Omit<LogbookEntry, 'id'>,
): Promise<void> {
  const firestore = getReadyDb();
  const docPath = `users/${uid}/logEntries/${entryId}`;
  const ref = doc(firestore, 'users', uid, 'logEntries', entryId);

  const payload: Record<string, unknown> = {
    date: entry.date.slice(0, 32),
    week: Math.trunc(entry.week),
    title: entry.title.trim().slice(0, 200),
    hours: Math.max(0, Math.min(100, Number(entry.hours) || 0)),
    notes: entry.notes.trim().slice(0, 10000),
    blockers: (entry.blockers || '').trim().slice(0, 3000),
    updatedAt: serverTimestamp(),
  };

  if (entry.commandSnippet && entry.commandSnippet.trim().length > 0) {
    payload.commandSnippet = entry.commandSnippet.trim().slice(0, 4000);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function removeLogEntry(uid: string, entryId: string): Promise<void> {
  const firestore = getReadyDb();
  const docPath = `users/${uid}/logEntries/${entryId}`;
  try {
    await deleteDoc(doc(firestore, 'users', uid, 'logEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveGovernanceDraft(
  uid: string,
  kind: 'adr' | 'rfc',
  content: string,
): Promise<void> {
  const firestore = getReadyDb();
  const docPath = `users/${uid}/drafts/${kind}`;
  const ref = doc(firestore, 'users', uid, 'drafts', kind);
  const safeContent = content.slice(0, 50000);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        ownerUid: uid,
        kind,
        content: safeContent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      content: safeContent,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateAccessPolicy(
  adminUid: string,
  registrationMode: RegistrationMode,
): Promise<void> {
  const firestore = getReadyDb();
  const configPath = 'config/access';
  const ref = doc(firestore, 'config', 'access');

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, configPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        registrationMode,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, configPath);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      registrationMode,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, configPath);
  }
}

export async function adminUpdateUser(
  targetUser: UserProfile,
  patch: { status?: UserStatus; role?: UserRole },
): Promise<void> {
  const firestore = getReadyDb();
  const userPath = `users/${targetUser.uid}`;
  const batch = writeBatch(firestore);

  const userUpdate: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) {
    userUpdate.status = patch.status;
  }
  if (patch.role !== undefined) {
    userUpdate.role = patch.role;
  }
  batch.update(doc(firestore, 'users', targetUser.uid), userUpdate);

  // A suspensão vale para o e-mail (lista de bloqueio), não só para o uid:
  // apagar a conta de login e entrar de novo não anula a suspensão.
  if (patch.status !== undefined && patch.status !== targetUser.status && targetUser.email) {
    const blockRef = doc(firestore, 'revokedEmails', targetUser.email.trim().toLowerCase());
    const adminUid = auth?.currentUser?.uid;
    if (patch.status === 'revoked' && adminUid) {
      batch.set(blockRef, { revokedBy: adminUid, createdAt: serverTimestamp() });
    } else if (targetUser.status === 'revoked') {
      batch.delete(blockRef);
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function adminDeleteUser(targetUid: string): Promise<void> {
  const firestore = getReadyDb();
  const userPath = `users/${targetUid}`;
  try {
    await deleteDoc(doc(firestore, 'users', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function adminApproveAllPending(users: UserProfile[]): Promise<number> {
  const firestore = getReadyDb();
  const pending = users.filter((u) => u.status === 'pending');
  if (pending.length === 0) return 0;

  const batch = writeBatch(firestore);
  for (const u of pending) {
    batch.update(doc(firestore, 'users', u.uid), {
      status: 'approved',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return pending.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'users');
  }
}

// ---------------------------------------------------------------------------
// Privacidade (LGPD): pedidos do titular e exclusão da própria conta
// ---------------------------------------------------------------------------

export async function createPrivacyRequest(
  user: User,
  type: PrivacyRequestType,
  message: string,
): Promise<void> {
  const firestore = getReadyDb();
  const ref = doc(collection(firestore, 'privacyRequests'));
  try {
    await setDoc(ref, {
      ownerUid: user.uid,
      email: user.email || '',
      type,
      message: message.trim().slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `privacyRequests/${ref.id}`);
  }
}

export async function adminSetPrivacyRequestStatus(
  requestId: string,
  status: PrivacyRequestStatus,
): Promise<void> {
  const firestore = getReadyDb();
  const path = `privacyRequests/${requestId}`;
  try {
    await updateDoc(doc(firestore, 'privacyRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Apaga a conta da própria pessoa: progresso semanal, LogBook, rascunhos,
 * pedidos de privacidade, perfil e, por fim, a conta de login do Firebase.
 * Pede login de novo antes (o Firebase exige login recente para apagar a
 * conta), assim nada é apagado se a confirmação falhar.
 */
export async function deleteOwnAccount(user: User): Promise<void> {
  const firestore = getReadyDb();
  const uid = user.uid;

  // Conta suspensa não se apaga sozinha (as regras também bloqueiam): apagar
  // e entrar de novo anularia a suspensão. A exclusão vira pedido ao admin.
  const profileSnap = await getDoc(doc(firestore, 'users', uid));
  const current = profileSnap.exists() ? (profileSnap.data() as UserProfile) : null;
  if (current?.status === 'revoked') {
    throw new Error(
      msg(
        'Contas suspensas não podem ser excluídas por aqui. Faça um pedido de exclusão na página de Privacidade.',
        'Las cuentas suspendidas no se pueden eliminar desde aquí. Haz una solicitud de borrado en la página de Privacidad.',
      ),
    );
  }
  if (current?.role === 'admin') {
    throw new Error(
      msg(
        'Contas de administrador precisam ser rebaixadas antes de serem excluídas.',
        'Las cuentas de administrador deben pasar a otro rol antes de eliminarse.',
      ),
    );
  }

  await reauthenticateWithPopup(user, googleProvider);

  for (const sub of ['weekLogs', 'logEntries', 'drafts'] as const) {
    const snap = await getDocs(
      query(collection(firestore, 'users', uid, sub), where('ownerUid', '==', uid)),
    );
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }

  const requests = await getDocs(
    query(collection(firestore, 'privacyRequests'), where('ownerUid', '==', uid)),
  );
  await Promise.all(requests.docs.map((d) => deleteDoc(d.ref)));

  await deleteDoc(doc(firestore, 'users', uid));
  await deleteUser(user);
}

export async function migrateLocalProgressToCloud(
  uid: string,
  localWeekLogs: Record<number, WeekLogState>,
  localEntries: LogbookEntry[],
): Promise<number> {
  let count = 0;

  for (const [weekKey, state] of Object.entries(localWeekLogs)) {
    const weekNum = Number(weekKey);
    if (!Number.isInteger(weekNum) || weekNum < 1 || weekNum > 32) continue;
    await upsertWeekLog(uid, weekNum, state, false);
    count += 1;
  }

  for (const entry of localEntries) {
    if (!entry.title?.trim() || !entry.notes?.trim()) continue;
    await createLogEntry(uid, {
      date: entry.date || new Date().toISOString().slice(0, 10),
      week: Math.min(32, Math.max(1, Math.trunc(entry.week || 1))),
      title: entry.title,
      hours: Number(entry.hours) || 0,
      notes: entry.notes,
      blockers: entry.blockers || '',
      commandSnippet: entry.commandSnippet,
    });
    count += 1;
  }

  return count;
}
