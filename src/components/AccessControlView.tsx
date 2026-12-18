import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  adminApproveAllPending,
  adminDeleteUser,
  adminSetPrivacyRequestStatus,
  adminUpdateUser,
  db,
  deleteOwnAccount,
  formatAuthError,
  isAdminProfile,
  updateAccessPolicy,
} from '../firebase';
import { PRIVACY_REQUEST_LABELS_BY_LANG } from './PrivacyView';
import { defineText, useLang } from '../i18n';
import type {
  ExportBundlePayload,
  ExportScope,
  PhaseInfo,
  PrivacyRequest,
  RegistrationMode,
  UserProfile,
  UserRole,
  UserStatus,
  WeekMeta,
} from '../types';
import PdfBookPreview from './PdfBookPreview';

interface AccessControlViewProps {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  registrationMode: RegistrationMode;
  allUsers: UserProfile[];
  usersLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenLogbook: () => void;
  onOpenPrivacy: () => void;
}

const TEXT = defineText({
  pt: {
    status: { approved: 'Aprovado', pending: 'Aguardando aprovação', revoked: 'Acesso suspenso' } as Record<UserStatus, string>,
    role: { admin: 'Administrador', student: 'Estudante' } as Record<UserRole, string>,
    confirmWord: 'EXCLUIR',
    privacyUpdateFailed: 'Não foi possível atualizar o pedido.',
    policyApproval: 'Política atualizada: novos usuários aguardam aprovação do administrador.',
    policyOpen: 'Política atualizada: usuários autenticados via Google são aprovados automaticamente.',
    policyFailed: 'Erro ao atualizar política.',
    statusUpdated: (email: string, s: string) => `Status de ${email} atualizado para ${s}.`,
    userUpdateFailed: 'Não foi possível atualizar o usuário.',
    roleUpdated: (email: string, r: string) => `Papel de ${email} atualizado para ${r}.`,
    roleFailed: 'Não foi possível alterar o papel.',
    userRemoved: (email: string) => `Registro de ${email} removido da lista de acesso.`,
    removeFailed: 'Não foi possível remover o registro.',
    approvedPending: (n: number) => `${n} usuário(s) pendente(s) aprovado(s).`,
    approveFailed: 'Erro ao aprovar pendentes.',
    pdfFailed: 'Falha ao montar o livro para PDF.',
    pdfReady: (range: string) => `Pré-visualização pronta (${range}). Use "Salvar como PDF" na janela de impressão.`,
    pdfError: 'Erro ao gerar PDF.',
    epubFailed: 'Falha ao gerar eBook EPUB.',
    epubDone: (file: string) => `eBook ${file} baixado com sucesso.`,
    epubError: 'Erro ao gerar EPUB.',
    heading: 'Conta, Banco de Dados & Controle de Acesso',
    intro: 'O conteúdo da trilha de 32 semanas é aberto para estudo. A persistência em nuvem do LogBook e dos documentos de Governança exige conta autenticada e autorizada.',
    fbPending: 'Configuração do Firebase pendente neste servidor',
    fbTextA: 'A aplicação está rodando normalmente no modo local, mas como o arquivo',
    fbTextB: 'fica fora do repositório Git, é necessário informar as credenciais públicas do seu Firebase nas variáveis de ambiente do EasyPanel:',
    fbAfter: 'Após salvar as variáveis no EasyPanel e reiniciar o serviço, o login com Google e o Firestore serão ativados automaticamente sem precisar alterar o código.',
    signInTitle: 'Entrar para salvar progresso na nuvem',
    signInText: 'Faça login com sua conta Google para vincular seus checklists de 192 passos, diário cronológico de sessões e rascunhos de ADR/RFC ao banco Firestore com isolamento por usuário.',
    signInGoogle: 'Entrar com Google',
    signInNoteA: 'Ao entrar, guardamos seu nome, e-mail e foto do Google e o progresso que você salvar. Veja o que fazemos com esses dados no',
    privacyNotice: 'aviso de privacidade',
    user: 'Usuário',
    loadingRole: 'Carregando papel...',
    approvedBadge: 'Acesso aprovado para leitura e escrita no Firestore',
    pendingBadge: 'Aguardando aprovação do administrador',
    revokedBadge: 'Acesso ao banco suspenso pelo administrador',
    openLogbook: 'Abrir Meu LogBook',
    signOut: 'Sair',
    requestTitle: 'Solicitação registrada',
    requestA: 'Sua conta ',
    requestB: ' foi autenticada e registrada com status pendente. Assim que o administrador aprovar seu acesso, a sincronização do seu LogBook e rascunhos de Governança será liberada automaticamente nesta tela.',
    restrictedTitle: 'Acesso restrito',
    restrictedA: 'O administrador suspendeu a permissão de gravação para ',
    restrictedB: '. Você ainda pode consultar o Currículo, Leituras e Labs Interativos abertos.',
    privacyRequests: 'Pedidos de privacidade',
    privacyAdminA: 'Pedidos de acesso, correção ou exclusão enviados pela página de Privacidade (LGPD, art. 18; RGPD na versão em espanhol). Responda pelo e-mail de cada pessoa e marque como concluído. Para atender uma exclusão, apague no Firebase Console o documento',
    privacyAdminB: 'com as subcoleções e o usuário em Authentication: as regras não deixam admins apagarem o conteúdo de outra pessoa pelo site.',
    openCount: (n: number) => `${n} em aberto`,
    noRequests: 'Nenhum pedido até agora.',
    markDone: 'Marcar como concluído',
    reopen: 'Reabrir',
    yourData: 'Seus dados e privacidade',
    yourDataA: 'Veja o',
    yourDataB: 'ou faça um pedido de acesso ou correção dos seus dados por lá.',
    adminNoDelete: 'Contas de administrador não podem ser excluídas por aqui, para o site não ficar sem admin. Peça a outro admin que mude seu papel para Estudante e depois exclua a conta.',
    suspendedDeleteA: 'Sua conta está suspensa, então a exclusão é feita por um administrador. Faça um pedido do tipo ',
    suspendedDeleteB: ' na página de',
    privacyPage: 'Privacidade',
    deleteTitle: 'Excluir minha conta e meus dados',
    deleteText: 'Apaga de forma permanente seu perfil, o progresso das 32 semanas, o LogBook, os rascunhos de ADR/RFC, seus pedidos de privacidade e sua conta de login. Não dá para desfazer. O Google vai pedir que você confirme o login antes.',
    typeToConfirmA: 'Digite ',
    typeToConfirmB: ' para confirmar',
    deleting: 'Excluindo...',
    policyTitle: 'Política de Entrada de Novos Usuários',
    policyText: 'Define se novos usuários que entrarem com Google recebem acesso imediato ou ficam pendentes até sua aprovação manual.',
    openAccess: 'Acesso Aberto (Login Google)',
    manualApproval: 'Aprovação Manual',
    approvePending: (n: number) => `Aprovar Pendentes (${n})`,
    total: 'Total Cadastrados',
    approved: 'Aprovados',
    pending: 'Pendentes',
    suspended: 'Suspensos',
    exportTitle: 'Exportação de Material Editorial (PDF & eBook)',
    exportText: 'Gere livros e apostilas em PDF ou eBook (.epub) com capa, sumário, leituras de conceito e apêndice opcional de gabaritos.',
    exportLangNote: 'O livro é gerado no idioma atual do site.',
    byWeek: 'Por Semana',
    byPhase: 'Por Fase',
    full: 'Completo (32 semanas)',
    selectWeek: 'Selecionar Semana',
    weekOption: (w: string, title: string, phase: number) => `Semana ${w} — ${title} (Fase ${phase})`,
    selectPhase: 'Selecionar Fase',
    phaseOption: (id: number, title: string, range: string) => `Fase ${id} — ${title} (${range})`,
    fullEdition: 'Edição Completa:',
    fullEditionText: (p: number, w: number) => `Todas as ${p} fases · ${w} semanas integradas em um único volume.`,
    includeAppendix: 'Incluir Apêndice de Notebooks & Gabaritos',
    includeAppendixText: 'Adiciona o código resolvido e os testes práticos de entrevista (Live Coding) ao final.',
    preparingPdf: 'Preparando PDF...',
    exportPdf: 'Exportar PDF',
    generatingEpub: 'Gerando eBook...',
    exportEpub: 'Exportar eBook (.epub)',
    usersTitle: (n: number) => `Usuários Autenticados (${n})`,
    usersHint: 'Gestão em tempo real · Firestore Rules RBAC',
    loadingUsers: 'Carregando usuários...',
    noUsers: 'Nenhum usuário registrado ainda.',
    colUser: 'Usuário',
    colRole: 'Papel',
    colStatus: 'Status de Acesso',
    colControls: 'Controles',
    approve: 'Aprovar',
    suspend: 'Suspender',
    removeAdmin: 'Remover Admin',
    makeAdmin: 'Tornar Admin',
    removeUser: (email: string) => `Remover ${email}`,
    you: 'Você',
  },
  es: {
    status: { approved: 'Aprobado', pending: 'Pendiente de aprobación', revoked: 'Acceso suspendido' } as Record<UserStatus, string>,
    role: { admin: 'Administrador', student: 'Estudiante' } as Record<UserRole, string>,
    confirmWord: 'ELIMINAR',
    privacyUpdateFailed: 'No fue posible actualizar la solicitud.',
    policyApproval: 'Política actualizada: los nuevos usuarios esperan la aprobación del administrador.',
    policyOpen: 'Política actualizada: los usuarios autenticados con Google se aprueban automáticamente.',
    policyFailed: 'Error al actualizar la política.',
    statusUpdated: (email: string, s: string) => `Estado de ${email} actualizado a ${s}.`,
    userUpdateFailed: 'No fue posible actualizar el usuario.',
    roleUpdated: (email: string, r: string) => `Rol de ${email} actualizado a ${r}.`,
    roleFailed: 'No fue posible cambiar el rol.',
    userRemoved: (email: string) => `Registro de ${email} eliminado de la lista de acceso.`,
    removeFailed: 'No fue posible eliminar el registro.',
    approvedPending: (n: number) => `${n} usuario(s) pendiente(s) aprobado(s).`,
    approveFailed: 'Error al aprobar los pendientes.',
    pdfFailed: 'No se pudo armar el libro para PDF.',
    pdfReady: (range: string) => `Vista previa lista (${range}). Usa "Guardar como PDF" en la ventana de impresión.`,
    pdfError: 'Error al generar el PDF.',
    epubFailed: 'No se pudo generar el eBook EPUB.',
    epubDone: (file: string) => `eBook ${file} descargado correctamente.`,
    epubError: 'Error al generar el EPUB.',
    heading: 'Cuenta, base de datos y control de acceso',
    intro: 'El contenido de la ruta de 32 semanas es abierto para estudiar. Guardar en la nube el LogBook y los documentos de Gobernanza requiere una cuenta autenticada y autorizada.',
    fbPending: 'Configuración de Firebase pendiente en este servidor',
    fbTextA: 'La aplicación funciona con normalidad en modo local, pero como el archivo',
    fbTextB: 'queda fuera del repositorio Git, hay que indicar las credenciales públicas de tu Firebase en las variables de entorno de EasyPanel:',
    fbAfter: 'Después de guardar las variables en EasyPanel y reiniciar el servicio, el inicio de sesión con Google y Firestore se activan automáticamente, sin cambiar el código.',
    signInTitle: 'Inicia sesión para guardar tu progreso en la nube',
    signInText: 'Inicia sesión con tu cuenta de Google para vincular tus checklists de 192 pasos, el diario cronológico de sesiones y los borradores de ADR/RFC a Firestore, con aislamiento por usuario.',
    signInGoogle: 'Entrar con Google',
    signInNoteA: 'Al entrar, guardamos tu nombre, correo y foto de Google y el progreso que guardes. Mira lo que hacemos con esos datos en el',
    privacyNotice: 'aviso de privacidad',
    user: 'Usuario',
    loadingRole: 'Cargando rol...',
    approvedBadge: 'Acceso aprobado para lectura y escritura en Firestore',
    pendingBadge: 'Pendiente de aprobación del administrador',
    revokedBadge: 'Acceso a la base de datos suspendido por el administrador',
    openLogbook: 'Abrir mi LogBook',
    signOut: 'Salir',
    requestTitle: 'Solicitud registrada',
    requestA: 'Tu cuenta ',
    requestB: ' se autenticó y quedó registrada como pendiente. En cuanto el administrador apruebe tu acceso, la sincronización de tu LogBook y de los borradores de Gobernanza se habilitará automáticamente en esta pantalla.',
    restrictedTitle: 'Acceso restringido',
    restrictedA: 'El administrador suspendió el permiso de escritura para ',
    restrictedB: '. Aún puedes consultar el Currículo, las Lecturas y los Labs Interactivos abiertos.',
    privacyRequests: 'Solicitudes de privacidad',
    privacyAdminA: 'Solicitudes de acceso, rectificación o borrado enviadas desde la página de Privacidad (RGPD y leyes de América Latina; LGPD en la versión en portugués). Responde al correo de cada persona y márcalas como atendidas. Para atender un borrado, elimina en Firebase Console el documento',
    privacyAdminB: 'con sus subcolecciones y el usuario en Authentication: las reglas no permiten que los administradores borren desde el sitio el contenido de otra persona.',
    openCount: (n: number) => `${n} abiertas`,
    noRequests: 'Todavía no hay solicitudes.',
    markDone: 'Marcar como atendida',
    reopen: 'Reabrir',
    yourData: 'Tus datos y privacidad',
    yourDataA: 'Consulta el',
    yourDataB: 'o haz desde allí una solicitud de acceso o rectificación de tus datos.',
    adminNoDelete: 'Las cuentas de administrador no se pueden eliminar desde aquí, para que el sitio no se quede sin administrador. Pide a otro administrador que cambie tu rol a Estudiante y luego elimina la cuenta.',
    suspendedDeleteA: 'Tu cuenta está suspendida, así que el borrado lo hace un administrador. Haz una solicitud del tipo ',
    suspendedDeleteB: ' en la página de',
    privacyPage: 'Privacidad',
    deleteTitle: 'Eliminar mi cuenta y mis datos',
    deleteText: 'Borra de forma permanente tu perfil, el progreso de las 32 semanas, el LogBook, los borradores de ADR/RFC, tus solicitudes de privacidad y tu cuenta de inicio de sesión. No se puede deshacer. Google te pedirá que confirmes el inicio de sesión antes.',
    typeToConfirmA: 'Escribe ',
    typeToConfirmB: ' para confirmar',
    deleting: 'Eliminando...',
    policyTitle: 'Política de ingreso de nuevos usuarios',
    policyText: 'Define si los nuevos usuarios que entran con Google reciben acceso inmediato o quedan pendientes hasta tu aprobación manual.',
    openAccess: 'Acceso abierto (Login Google)',
    manualApproval: 'Aprobación manual',
    approvePending: (n: number) => `Aprobar pendientes (${n})`,
    total: 'Total registrados',
    approved: 'Aprobados',
    pending: 'Pendientes',
    suspended: 'Suspendidos',
    exportTitle: 'Exportación de material editorial (PDF y eBook)',
    exportText: 'Genera libros y apuntes en PDF o eBook (.epub) con portada, índice, lecturas de conceptos y un apéndice opcional de solucionarios.',
    exportLangNote: 'El libro se genera en el idioma actual del sitio.',
    byWeek: 'Por semana',
    byPhase: 'Por fase',
    full: 'Completo (32 semanas)',
    selectWeek: 'Seleccionar semana',
    weekOption: (w: string, title: string, phase: number) => `Semana ${w} — ${title} (Fase ${phase})`,
    selectPhase: 'Seleccionar fase',
    phaseOption: (id: number, title: string, range: string) => `Fase ${id} — ${title} (${range})`,
    fullEdition: 'Edición completa:',
    fullEditionText: (p: number, w: number) => `Las ${p} fases · ${w} semanas reunidas en un solo volumen.`,
    includeAppendix: 'Incluir apéndice de notebooks y solucionarios',
    includeAppendixText: 'Agrega al final el código resuelto y las pruebas prácticas de entrevista (Live Coding).',
    preparingPdf: 'Preparando PDF...',
    exportPdf: 'Exportar PDF',
    generatingEpub: 'Generando eBook...',
    exportEpub: 'Exportar eBook (.epub)',
    usersTitle: (n: number) => `Usuarios autenticados (${n})`,
    usersHint: 'Gestión en tiempo real · Firestore Rules RBAC',
    loadingUsers: 'Cargando usuarios...',
    noUsers: 'Todavía no hay usuarios registrados.',
    colUser: 'Usuario',
    colRole: 'Rol',
    colStatus: 'Estado de acceso',
    colControls: 'Controles',
    approve: 'Aprobar',
    suspend: 'Suspender',
    removeAdmin: 'Quitar admin',
    makeAdmin: 'Hacer admin',
    removeUser: (email: string) => `Eliminar ${email}`,
    you: 'Tú',
  },
});

export default function AccessControlView({
  phases,
  weeks,
  firebaseConfigured,
  user,
  profile,
  authLoading,
  authError,
  registrationMode,
  allUsers,
  usersLoading,
  onSignIn,
  onSignOut,
  onOpenLogbook,
  onOpenPrivacy,
}: AccessControlViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const STATUS_LABELS = tx.status;
  const ROLE_LABELS = tx.role;
  const PRIVACY_REQUEST_LABELS = PRIVACY_REQUEST_LABELS_BY_LANG[lang];
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequest[]>([]);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [policyBusy, setPolicyBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [exportScope, setExportScope] = useState<ExportScope>('phase');
  const [exportPhase, setExportPhase] = useState<number>(1);
  const [exportWeek, setExportWeek] = useState<number>(1);
  const [includeNotebooks, setIncludeNotebooks] = useState<boolean>(true);
  const [exportBusy, setExportBusy] = useState<'pdf' | 'epub' | null>(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [pdfBundle, setPdfBundle] = useState<ExportBundlePayload | null>(null);

  const isAdmin = Boolean(user?.emailVerified) && isAdminProfile(profile);

  // Pedidos de privacidade (LGPD): só admins listam todos.
  useEffect(() => {
    if (!isAdmin || !db) {
      setPrivacyRequests([]);
      return;
    }
    return onSnapshot(
      collection(db, 'privacyRequests'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PrivacyRequest, 'id'>) }));
        list.sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1));
        setPrivacyRequests(list);
      },
      () => setPrivacyRequests([]),
    );
  }, [isAdmin]);

  const openPrivacyCount = privacyRequests.filter((r) => r.status === 'open').length;

  const handleDeleteOwnAccount = async () => {
    if (!user || deleting || deleteConfirm.trim().toUpperCase() !== tx.confirmWord) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteOwnAccount(user);
    } catch (err) {
      setDeleteError(formatAuthError(err));
      setDeleting(false);
    }
  };

  const handlePrivacyStatus = async (request: PrivacyRequest) => {
    setActionFeedback(null);
    try {
      await adminSetPrivacyRequestStatus(request.id, request.status === 'open' ? 'done' : 'open');
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : tx.privacyUpdateFailed);
    }
  };

  const approvedCount = allUsers.filter((u) => u.status === 'approved').length;
  const pendingCount = allUsers.filter((u) => u.status === 'pending').length;
  const revokedCount = allUsers.filter((u) => u.status === 'revoked').length;

  const handleTogglePolicy = async (mode: RegistrationMode) => {
    if (!user || !isAdmin) return;
    setPolicyBusy(true);
    setActionFeedback(null);
    try {
      await updateAccessPolicy(user.uid, mode);
      setActionFeedback(
        mode === 'approval_required'
          ? tx.policyApproval
          : tx.policyOpen,
      );
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : tx.policyFailed);
    } finally {
      setPolicyBusy(false);
    }
  };

  const handleUserStatus = async (target: UserProfile, status: UserStatus) => {
    if (!user || !isAdmin) return;
    setBusyUid(target.uid);
    setActionFeedback(null);
    try {
      await adminUpdateUser(target, { status });
      setActionFeedback(tx.statusUpdated(target.email, STATUS_LABELS[status]));
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : tx.userUpdateFailed);
    } finally {
      setBusyUid(null);
    }
  };

  const handleUserRole = async (target: UserProfile, role: UserRole) => {
    if (!user || !isAdmin) return;
    setBusyUid(target.uid);
    setActionFeedback(null);
    try {
      await adminUpdateUser(target, { role });
      setActionFeedback(tx.roleUpdated(target.email, ROLE_LABELS[role]));
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : tx.roleFailed);
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeleteUser = async (target: UserProfile) => {
    if (!user || !isAdmin) return;
    setBusyUid(target.uid);
    setActionFeedback(null);
    try {
      await adminDeleteUser(target.uid);
      setActionFeedback(tx.userRemoved(target.email));
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : tx.removeFailed);
    } finally {
      setBusyUid(null);
    }
  };

  const handleApproveAllPending = async () => {
    if (!user || !isAdmin || pendingCount === 0) return;
    setPolicyBusy(true);
    setActionFeedback(null);
    try {
      const count = await adminApproveAllPending(allUsers);
      setActionFeedback(tx.approvedPending(count));
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : tx.approveFailed);
    } finally {
      setPolicyBusy(false);
    }
  };

  const buildExportQuery = () => {
    const params = new URLSearchParams({
      scope: exportScope,
      includeNotebooks: String(includeNotebooks),
      lang,
    });
    if (exportScope === 'phase') {
      params.set('phase', String(exportPhase));
    } else if (exportScope === 'week') {
      params.set('week', String(exportWeek));
    }
    return params.toString();
  };

  const handleExportPdf = async () => {
    if (!isAdmin || exportBusy) return;
    setExportBusy('pdf');
    setExportFeedback(null);
    try {
      const res = await fetch(`/api/export/bundle?${buildExportQuery()}`);
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errBody?.error || tx.pdfFailed);
      }
      const bundle = (await res.json()) as ExportBundlePayload;
      setPdfBundle(bundle);
      setExportFeedback(
        tx.pdfReady(bundle.weeksRange),
      );
    } catch (err) {
      setExportFeedback(err instanceof Error ? err.message : tx.pdfError);
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportEpub = async () => {
    if (!isAdmin || exportBusy) return;
    setExportBusy('epub');
    setExportFeedback(null);
    try {
      const res = await fetch(`/api/export/epub?${buildExportQuery()}`);
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errBody?.error || tx.epubFailed);
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] || `applied-ai-architecture-${exportScope}.epub`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setExportFeedback(tx.epubDone(filename));
    } catch (err) {
      setExportFeedback(err instanceof Error ? err.message : tx.epubError);
    } finally {
      setExportBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-tinta tracking-tight">
            {tx.heading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tx.intro}
          </p>
        </div>
      </div>

      {authError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800 flex items-center gap-3">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      {/* Unconfigured Firebase on VPS/EasyPanel */}
      {!firebaseConfigured && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 max-w-3xl space-y-3 text-sm text-amber-950">
          <div className="font-semibold">{tx.fbPending}</div>
          <p className="text-amber-900 leading-relaxed">
            {tx.fbTextA}{' '}
            <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">firebase-applet-config.json</code>{' '}
            {tx.fbTextB}
          </p>
          <pre className="text-xs font-mono bg-tinta text-slate-100 p-4 rounded-lg overflow-x-auto">
            <code>{`FIREBASE_CONFIG_JSON={"projectId":"...","appId":"...","apiKey":"...","authDomain":"...","firestoreDatabaseId":"(default)"}`}</code>
          </pre>
          <p className="text-xs text-amber-900">
            {tx.fbAfter}
          </p>
        </div>
      )}

      {/* Unauthenticated State */}
      {firebaseConfigured && !authLoading && !user && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl space-y-5">
          <div className="flex items-center gap-3 text-tinta">
            <KeyRound className="w-5 h-5" />
            <h2 className="text-lg font-semibold">{tx.signInTitle}</h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {tx.signInText}
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{tx.signInGoogle}</span>
          </button>
          <p className="text-xs text-slate-500 leading-relaxed">
            {tx.signInNoteA}{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
            >
              {tx.privacyNotice}
            </button>
            .
          </p>
        </div>
      )}

      {/* Authenticated Account Card */}
      {user && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || user.displayName || tx.user}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg border border-slate-200 object-cover shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-tinta text-white flex items-center justify-center font-semibold text-base shrink-0">
                {(profile?.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h2 className="text-base font-semibold text-tinta">
                  {profile?.displayName || user.displayName || tx.user}
                </h2>
                <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                <span className="text-xs font-mono text-slate-600">{user.email}</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  {isAdmin ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-sinapse" />
                  ) : (
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <span>{profile ? ROLE_LABELS[profile.role] : tx.loadingRole}</span>
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                {profile?.status === 'approved' && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#059669]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{tx.approvedBadge}</span>
                  </span>
                )}
                {profile?.status === 'pending' && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{tx.pendingBadge}</span>
                  </span>
                )}
                {profile?.status === 'revoked' && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                    <Lock className="w-3.5 h-3.5" />
                    <span>{tx.revokedBadge}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {profile?.status === 'approved' && (
              <button
                type="button"
                onClick={onOpenLogbook}
                className="px-4 py-2 text-xs font-medium bg-tinta text-white hover:bg-tinta-2 rounded-lg cursor-pointer"
              >
                {tx.openLogbook}
              </button>
            )}
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{tx.signOut}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pending / Revoked explanation for standard students */}
      {user && profile?.status === 'pending' && !isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-2 text-sm text-amber-900">
          <div className="font-semibold">{tx.requestTitle}</div>
          <p>
            {tx.requestA}<strong>{user.email}</strong>{tx.requestB}
          </p>
        </div>
      )}

      {user && profile?.status === 'revoked' && !isAdmin && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 space-y-2 text-sm text-red-900">
          <div className="font-semibold">{tx.restrictedTitle}</div>
          <p>
            {tx.restrictedA}<strong>{user.email}</strong>{tx.restrictedB}
          </p>
        </div>
      )}

      {/* Pedidos de privacidade (LGPD) — visão do admin */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-tinta">{tx.privacyRequests}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tx.privacyAdminA} <code>users/{'{uid}'}</code> {tx.privacyAdminB}
              </p>
            </div>
            <span className="text-xs font-medium text-amber-700">
              {tx.openCount(openPrivacyCount)}
            </span>
          </div>
          {privacyRequests.length === 0 ? (
            <p className="text-sm text-slate-500">{tx.noRequests}</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {privacyRequests.map((r) => (
                <li key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="font-medium text-tinta">{PRIVACY_REQUEST_LABELS[r.type]}</div>
                    <div className="text-xs font-mono text-slate-500">{r.email}</div>
                    {r.message && (
                      <p className="text-xs text-slate-700 whitespace-pre-wrap break-words">{r.message}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handlePrivacyStatus(r)}
                    className={`shrink-0 px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                      r.status === 'open'
                        ? 'text-[#059669] bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                        : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {r.status === 'open' ? tx.markDone : tx.reopen}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Seus dados: aviso de privacidade e exclusão da própria conta */}
      {user && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-tinta">{tx.yourData}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx.yourDataA}{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
              >
                {tx.privacyNotice}
              </button>{' '}
              {tx.yourDataB}
            </p>
          </div>

          {profile?.role === 'admin' ? (
            <p className="text-sm text-slate-600">
              {tx.adminNoDelete}
            </p>
          ) : profile?.status === 'revoked' ? (
            <p className="text-sm text-slate-600">
              {tx.suspendedDeleteA}<strong>{PRIVACY_REQUEST_LABELS.deletion}</strong>{tx.suspendedDeleteB}{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
              >
                {tx.privacyPage}
              </button>
              .
            </p>
          ) : (
            <div className="border border-red-200 bg-red-50/60 rounded-lg p-4 space-y-3">
              <div className="text-sm font-semibold text-red-800">{tx.deleteTitle}</div>
              <p className="text-xs text-red-900 leading-relaxed">
                {tx.deleteText}
              </p>
              <label className="block space-y-1">
                <span className="text-xs text-red-900">
                  {tx.typeToConfirmA}<strong>{tx.confirmWord}</strong>{tx.typeToConfirmB}
                </span>
                <input
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="w-full sm:w-64 rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm"
                  autoComplete="off"
                />
              </label>
              <button
                type="button"
                disabled={deleting || deleteConfirm.trim().toUpperCase() !== tx.confirmWord}
                onClick={() => void handleDeleteOwnAccount()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? tx.deleting : tx.deleteTitle}</span>
              </button>
              {deleteError && <p className="text-xs text-red-800">{deleteError}</p>}
            </div>
          )}
        </div>
      )}

      {/* Admin Access Management Dashboard */}
      {isAdmin && (
        <div className="space-y-6">
          {/* Policy Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-tinta">
                  {tx.policyTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {tx.policyText}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
                <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
                  <button
                    type="button"
                    disabled={policyBusy}
                    onClick={() => void handleTogglePolicy('open_authenticated')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      registrationMode === 'open_authenticated'
                        ? 'bg-white text-tinta shadow-sm'
                        : 'text-slate-600 hover:text-tinta'
                    }`}
                  >
                    {tx.openAccess}
                  </button>
                  <button
                    type="button"
                    disabled={policyBusy}
                    onClick={() => void handleTogglePolicy('approval_required')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      registrationMode === 'approval_required'
                        ? 'bg-white text-tinta shadow-sm'
                        : 'text-slate-600 hover:text-tinta'
                    }`}
                  >
                    {tx.manualApproval}
                  </button>
                </div>
                {pendingCount > 0 && (
                  <button
                    type="button"
                    disabled={policyBusy}
                    onClick={() => void handleApproveAllPending()}
                    className="px-3 py-2 text-xs font-medium bg-[#059669] text-white hover:bg-emerald-700 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {tx.approvePending(pendingCount)}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs text-slate-500">{tx.total}</div>
                <div className="text-xl font-bold font-mono text-tinta mt-0.5">{allUsers.length}</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs text-slate-500">{tx.approved}</div>
                <div className="text-xl font-bold font-mono text-[#059669] mt-0.5">{approvedCount}</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs text-slate-500">{tx.pending}</div>
                <div className="text-xl font-bold font-mono text-amber-700 mt-0.5">{pendingCount}</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs text-slate-500">{tx.suspended}</div>
                <div className="text-xl font-bold font-mono text-red-700 mt-0.5">{revokedCount}</div>
              </div>
            </div>
          </div>

          {/* Admin Editorial Export Card (PDF & eBook) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-tinta">
                  {tx.exportTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {tx.exportText} {tx.exportLangNote}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start shrink-0">
                <button
                  type="button"
                  onClick={() => setExportScope('week')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    exportScope === 'week'
                      ? 'bg-white text-tinta shadow-sm'
                      : 'text-slate-600 hover:text-tinta'
                  }`}
                >
                  {tx.byWeek}
                </button>
                <button
                  type="button"
                  onClick={() => setExportScope('phase')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    exportScope === 'phase'
                      ? 'bg-white text-tinta shadow-sm'
                      : 'text-slate-600 hover:text-tinta'
                  }`}
                >
                  {tx.byPhase}
                </button>
                <button
                  type="button"
                  onClick={() => setExportScope('full')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    exportScope === 'full'
                      ? 'bg-white text-tinta shadow-sm'
                      : 'text-slate-600 hover:text-tinta'
                  }`}
                >
                  {tx.full}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div>
                {exportScope === 'week' && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700">{tx.selectWeek}</span>
                    <select
                      value={exportWeek}
                      onChange={(e) => setExportWeek(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-tinta focus:outline-none focus:ring-2 focus:ring-tinta/20 focus:border-tinta"
                    >
                      {weeks.map((w) => (
                        <option key={w.week} value={w.week}>
                          {tx.weekOption(String(w.week).padStart(2, '0'), w.title, w.phase)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {exportScope === 'phase' && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700">{tx.selectPhase}</span>
                    <select
                      value={exportPhase}
                      onChange={(e) => setExportPhase(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-tinta focus:outline-none focus:ring-2 focus:ring-tinta/20 focus:border-tinta"
                    >
                      {phases.map((p) => (
                        <option key={p.id} value={p.id}>
                          {tx.phaseOption(p.id, p.title, p.weeksRange)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {exportScope === 'full' && (
                  <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
                    <span className="font-semibold text-tinta">{tx.fullEdition}</span>{' '}
                    {tx.fullEditionText(phases.filter((p) => !p.optional).length, weeks.filter((w) => !w.optional).length)}
                  </div>
                )}
              </div>

              <label className="flex items-start gap-2.5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeNotebooks}
                  onChange={(e) => setIncludeNotebooks(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-tinta focus:ring-tinta"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-tinta">{tx.includeAppendix}</strong>
                  <span className="block text-slate-500">
                    {tx.includeAppendixText}
                  </span>
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => void handleExportPdf()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-tinta text-white hover:bg-tinta-2 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {exportBusy === 'pdf' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>{exportBusy === 'pdf' ? tx.preparingPdf : tx.exportPdf}</span>
                </button>

                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => void handleExportEpub()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-white text-tinta border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {exportBusy === 'epub' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5" />
                  )}
                  <span>{exportBusy === 'epub' ? tx.generatingEpub : tx.exportEpub}</span>
                </button>
              </div>

              {exportFeedback && (
                <span className="text-xs text-slate-600">{exportFeedback}</span>
              )}
            </div>
          </div>

          {actionFeedback && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700">
              {actionFeedback}
            </div>
          )}

          {/* Registered Users Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-tinta">
                {tx.usersTitle(allUsers.length)}
              </h2>
              <span className="text-xs text-slate-500">
                {tx.usersHint}
              </span>
            </div>

            {usersLoading ? (
              <div className="p-8 text-sm text-slate-500">{tx.loadingUsers}</div>
            ) : allUsers.length === 0 ? (
              <div className="p-8 text-sm text-slate-500">{tx.noUsers}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">{tx.colUser}</th>
                      <th className="py-3 px-4">{tx.colRole}</th>
                      <th className="py-3 px-4">{tx.colStatus}</th>
                      <th className="py-3 px-5 text-right">{tx.colControls}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allUsers.map((u) => {
                      // Ninguém altera o próprio papel/status nem se apaga (as regras
                      // do Firestore também bloqueiam), e admins não são apagados.
                      const isSelfRow = u.uid === user?.uid;
                      const isBusy = busyUid === u.uid;
                      return (
                        <tr key={u.uid} className="hover:bg-slate-50/60">
                          <td className="py-3.5 px-5">
                            <div className="font-medium text-tinta">{u.displayName}</div>
                            <div className="text-xs font-mono text-slate-500">{u.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                            {ROLE_LABELS[u.role]}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium">
                            {u.status === 'approved' && (
                              <span className="text-[#059669]">{STATUS_LABELS.approved}</span>
                            )}
                            {u.status === 'pending' && (
                              <span className="text-amber-700">{STATUS_LABELS.pending}</span>
                            )}
                            {u.status === 'revoked' && (
                              <span className="text-red-700">{STATUS_LABELS.revoked}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-end gap-2">
                              {!isSelfRow && u.status !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleUserStatus(u, 'approved')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#059669] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md cursor-pointer disabled:opacity-50"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>{tx.approve}</span>
                                </button>
                              )}
                              {!isSelfRow && u.status !== 'revoked' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleUserStatus(u, 'revoked')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md cursor-pointer disabled:opacity-50"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>{tx.suspend}</span>
                                </button>
                              )}
                              {!isSelfRow && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleUserRole(u, u.role === 'admin' ? 'student' : 'admin')
                                  }
                                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer disabled:opacity-50"
                                >
                                  {u.role === 'admin' ? tx.removeAdmin : tx.makeAdmin}
                                </button>
                              )}
                              {!isSelfRow && u.role !== 'admin' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteUser(u)}
                                  aria-label={tx.removeUser(u.email)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                              {isSelfRow && (
                                <span className="text-xs text-slate-400">{tx.you}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {pdfBundle && (
        <PdfBookPreview bundle={pdfBundle} onClose={() => setPdfBundle(null)} />
      )}
    </div>
  );
}
