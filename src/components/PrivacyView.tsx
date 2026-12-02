import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { CheckCircle2, Clock, LogIn, Send, ShieldCheck } from 'lucide-react';
import { createPrivacyRequest, db } from '../firebase';
import { defineText, localeOf, useLang, type Lang } from '../i18n';
import type { PrivacyRequest, PrivacyRequestType, UserProfile } from '../types';

interface PrivacyViewProps {
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  onOpenAccess: () => void;
}

export const PRIVACY_LAST_UPDATED_BY_LANG: Record<Lang, string> = {
  pt: '2 de dezembro de 2026',
  es: '2 de diciembre de 2026',
};
export const PRIVACY_LAST_UPDATED = PRIVACY_LAST_UPDATED_BY_LANG.pt;

export const PRIVACY_REQUEST_LABELS_BY_LANG: Record<Lang, Record<PrivacyRequestType, string>> = {
  pt: {
    access: 'Quero uma cópia dos meus dados',
    correction: 'Quero corrigir um dado',
    deletion: 'Quero que meus dados sejam apagados',
    other: 'Outra dúvida sobre privacidade',
  },
  es: {
    access: 'Quiero una copia de mis datos',
    correction: 'Quiero corregir un dato',
    deletion: 'Quiero que se borren mis datos',
    other: 'Otra consulta sobre privacidad',
  },
};
export const PRIVACY_REQUEST_LABELS = PRIVACY_REQUEST_LABELS_BY_LANG.pt;

const TEXT = defineText({
  pt: {
    kicker: 'Privacidade',
    heading: 'Como o EstudIAr trata seus dados',
    sent: 'Pedido registrado. Você acompanha o andamento logo abaixo.',
    sendFailed: 'Não foi possível registrar o pedido.',
    formHeading: 'Fazer um pedido sobre seus dados',
    formIntro:
      'O formulário é só para quem fez login, para que o pedido fique vinculado à sua conta e ninguém faça pedidos em nome de outra pessoa.',
    notConfigured: 'O login não está configurado neste servidor.',
    signIn: 'Entrar com Google para fazer um pedido',
    notVerified: 'Seu e-mail ainda não foi verificado pelo Google; não é possível registrar pedidos.',
    onBehalf: 'Pedido em nome de ',
    type: 'Tipo de pedido',
    details: 'Detalhes (opcional)',
    placeholder: 'Ex.: qual dado está errado e qual é o correto.',
    sending: 'Enviando...',
    send: 'Enviar pedido',
    myRequests: 'Seus pedidos',
    done: 'Concluído',
    inReview: 'Em análise',
  },
  es: {
    kicker: 'Privacidad',
    heading: 'Cómo EstudIAr trata tus datos',
    sent: 'Solicitud registrada. Puedes seguir su estado aquí abajo.',
    sendFailed: 'No fue posible registrar la solicitud.',
    formHeading: 'Hacer una solicitud sobre tus datos',
    formIntro:
      'El formulario es solo para quien inició sesión, para que la solicitud quede vinculada a tu cuenta y nadie haga solicitudes en nombre de otra persona.',
    notConfigured: 'El inicio de sesión no está configurado en este servidor.',
    signIn: 'Entrar con Google para hacer una solicitud',
    notVerified: 'Google todavía no verificó tu correo; no es posible registrar solicitudes.',
    onBehalf: 'Solicitud a nombre de ',
    type: 'Tipo de solicitud',
    details: 'Detalles (opcional)',
    placeholder: 'Ej.: qué dato está mal y cuál es el correcto.',
    sending: 'Enviando...',
    send: 'Enviar solicitud',
    myRequests: 'Tus solicitudes',
    done: 'Atendida',
    inReview: 'En revisión',
  },
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-tinta">{title}</h2>
      <div className="text-sm text-slate-700 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

function formatDate(value: unknown, lang: Lang): string {
  const maybe = value as { toDate?: () => Date } | null | undefined;
  const date = maybe?.toDate?.();
  return date ? date.toLocaleDateString(localeOf(lang)) : '—';
}

function AccountLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
    >
      {children}
    </button>
  );
}

function PolicyPt({ onOpenAccess }: { onOpenAccess: () => void }) {
  return (
    <>
      <Section title="Em resumo">
        <p>
          Todo o conteúdo da trilha (leituras, notebooks e labs) é aberto e não exige cadastro.
          Só pedimos login com Google se você quiser salvar seu progresso na nuvem. Não vendemos
          dados, não exibimos anúncios e não usamos ferramentas de análise de tráfego ou cookies
          de rastreamento.
        </p>
      </Section>

      <Section title="Quem é o responsável">
        <p>
          O EstudIAr (estudiar.cloud) é um projeto educacional aberto mantido por Neto Ribeiro,
          responsável pelo tratamento dos dados descritos aqui. O contato sobre privacidade é
          feito pelo formulário no fim desta página.
        </p>
      </Section>

      <Section title="Que dados coletamos">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Sem login:</strong> nenhum dado pessoal. Seu progresso, a preferência de tema
            de leitura e o idioma escolhido ficam só no seu navegador (<code>localStorage</code>) e
            nunca saem dele.
          </li>
          <li>
            <strong>Ao entrar com Google:</strong> nome, e-mail e foto da sua conta Google, além
            de um identificador interno, do seu papel (estudante ou administrador), do status de
            acesso e das datas de cadastro e de último login.
          </li>
          <li>
            <strong>O que você escreve no site:</strong> checklist e horas de cada semana,
            entregáveis, anotações e travamentos do LogBook, rascunhos de ADR e RFC e os pedidos
            enviados por este formulário.
          </li>
        </ul>
      </Section>

      <Section title="Para que usamos">
        <p>
          Só para fazer o site funcionar para você: identificar sua conta, guardar e mostrar seu
          progresso em qualquer dispositivo e controlar quem pode gravar dados na nuvem. Não
          usamos seus dados para publicidade, perfilamento ou treino de modelos de IA.
        </p>
      </Section>

      <Section title="Quem mais tem acesso">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Administradores do site</strong> veem nome, e-mail, papel e status de cada
            conta, para aprovar ou suspender acessos, e os pedidos deste formulário. Eles não têm
            acesso ao seu LogBook, às suas anotações nem aos seus rascunhos.
          </li>
          <li>
            <strong>Google (Firebase Authentication e Cloud Firestore)</strong> faz o login e
            guarda os dados da sua conta, como operador. Os servidores podem ficar fora do Brasil.
          </li>
          <li>
            <strong>Google Fonts</strong> entrega as fontes do site e, por isso, recebe o endereço
            IP de quem visita.
          </li>
          <li>
            <strong>O servidor que hospeda o site</strong> pode registrar dados técnicos de
            acesso, como IP e data, para manter o serviço funcionando.
          </li>
        </ul>
      </Section>

      <Section title="Por quanto tempo guardamos">
        <p>
          Enquanto sua conta existir. Quando você exclui a conta, apagamos seu perfil, seu
          progresso, seu LogBook, seus rascunhos e seus pedidos do banco de dados, e também a
          conta de login.
        </p>
        <p>
          Se uma conta for suspensa por um administrador, guardamos o e-mail dela numa lista de
          bloqueio enquanto a suspensão durar, para impedir um novo cadastro com o mesmo e-mail.
          O e-mail sai da lista quando o acesso é reativado.
        </p>
      </Section>

      <Section title="Seus direitos">
        <p>
          Pelo artigo 18 da LGPD, você pode a qualquer momento: confirmar se tratamos seus dados,
          ter acesso a eles, corrigi-los, pedir a exclusão, saber com quem são compartilhados e
          revogar seu consentimento. Você também pode reclamar à Autoridade Nacional de Proteção
          de Dados (ANPD).
        </p>
        <p>
          Para apagar tudo na hora, use <strong>Excluir minha conta e meus dados</strong> na tela{' '}
          <AccountLink onClick={onOpenAccess}>Conta</AccountLink>. Se sua conta estiver suspensa,
          peça a exclusão pelo formulário abaixo, que um administrador atende. Para os outros
          pedidos, use o mesmo formulário.
        </p>
      </Section>

      <Section title="Mudanças neste aviso">
        <p>
          Se este aviso mudar, a data no topo é atualizada. Mudanças que afetem o uso dos seus
          dados são informadas no site.
        </p>
      </Section>
    </>
  );
}

/*
 * Versão em espanhol: cobre RGPD (Espanha e UE) e, de forma geral, as leis de
 * proteção de dados da América Latina. Texto preparado sem assessoria
 * jurídica; precisa de revisão antes de ir para produção.
 */
function PolicyEs({ onOpenAccess }: { onOpenAccess: () => void }) {
  return (
    <>
      <Section title="En resumen">
        <p>
          Todo el contenido de la ruta (lecturas, notebooks y labs) es abierto y no requiere
          registro. Solo pedimos iniciar sesión con Google si quieres guardar tu progreso en la
          nube. No vendemos datos, no mostramos anuncios y no usamos herramientas de analítica de
          tráfico ni cookies de seguimiento.
        </p>
      </Section>

      <Section title="Quién es el responsable">
        <p>
          EstudIAr (estudiar.cloud) es un proyecto educativo abierto mantenido por Neto Ribeiro,
          responsable del tratamiento de los datos descritos aquí. El contacto sobre privacidad se
          hace mediante el formulario al final de esta página.
        </p>
      </Section>

      <Section title="Qué datos recogemos">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Sin iniciar sesión:</strong> ningún dato personal. Tu progreso, la preferencia
            de tema de lectura y el idioma elegido se guardan solo en tu navegador
            (<code>localStorage</code>) y nunca salen de él.
          </li>
          <li>
            <strong>Al entrar con Google:</strong> nombre, correo y foto de tu cuenta de Google,
            además de un identificador interno, tu rol (estudiante o administrador), el estado de
            acceso y las fechas de registro y de último inicio de sesión.
          </li>
          <li>
            <strong>Lo que escribes en el sitio:</strong> checklist y horas de cada semana,
            entregables, notas y bloqueos del LogBook, borradores de ADR y RFC y las solicitudes
            enviadas con este formulario.
          </li>
        </ul>
      </Section>

      <Section title="Para qué los usamos y con qué base legal">
        <p>
          Solo para que el sitio funcione para ti: identificar tu cuenta, guardar y mostrar tu
          progreso en cualquier dispositivo y controlar quién puede guardar datos en la nube. No
          usamos tus datos para publicidad, elaboración de perfiles ni entrenamiento de modelos de
          IA.
        </p>
        <p>
          Para quienes están en la Unión Europea, la base legal es la ejecución del servicio que
          pides al crear la cuenta (art. 6.1.b del Reglamento General de Protección de Datos,
          RGPD). Las solicitudes de privacidad se tratan para cumplir obligaciones legales
          (art. 6.1.c).
        </p>
      </Section>

      <Section title="Quién más tiene acceso">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Los administradores del sitio</strong> ven el nombre, el correo, el rol y el
            estado de cada cuenta, para aprobar o suspender accesos, y las solicitudes de este
            formulario. No tienen acceso a tu LogBook, a tus notas ni a tus borradores.
          </li>
          <li>
            <strong>Google (Firebase Authentication y Cloud Firestore)</strong> hace el inicio de
            sesión y guarda los datos de tu cuenta como encargado del tratamiento. Los servidores
            pueden estar fuera de tu país, incluso fuera de la Unión Europea; en ese caso, la
            transferencia se apoya en las garantías que Google ofrece para transferencias
            internacionales de datos.
          </li>
          <li>
            <strong>Google Fonts</strong> sirve las fuentes del sitio y, por eso, recibe la
            dirección IP de quien lo visita.
          </li>
          <li>
            <strong>El servidor que aloja el sitio</strong> puede registrar datos técnicos de
            acceso, como IP y fecha, para mantener el servicio funcionando.
          </li>
        </ul>
      </Section>

      <Section title="Cuánto tiempo los guardamos">
        <p>
          Mientras exista tu cuenta. Cuando eliminas la cuenta, borramos tu perfil, tu progreso,
          tu LogBook, tus borradores y tus solicitudes de la base de datos, además de la cuenta de
          inicio de sesión.
        </p>
        <p>
          Si un administrador suspende una cuenta, guardamos su correo en una lista de bloqueo
          mientras dure la suspensión, para impedir un nuevo registro con el mismo correo. El
          correo sale de la lista cuando se reactiva el acceso.
        </p>
      </Section>

      <Section title="Tus derechos">
        <p>
          Puedes en cualquier momento acceder a tus datos, rectificarlos, pedir que se borren,
          oponerte a su tratamiento o limitarlo, pedir una copia en un formato reutilizable
          (portabilidad) y retirar tu consentimiento. En la Unión Europea son los derechos de los
          artículos 15 a 21 del RGPD; en América Latina, los derechos que prevé la ley de tu país
          (por ejemplo, los derechos ARCO en México o los de la Ley 1581 de 2012 en Colombia).
        </p>
        <p>
          También puedes presentar una reclamación ante la autoridad de protección de datos de tu
          país; en España, la Agencia Española de Protección de Datos (AEPD).
        </p>
        <p>
          Para borrar todo al instante, usa <strong>Eliminar mi cuenta y mis datos</strong> en la
          pantalla <AccountLink onClick={onOpenAccess}>Cuenta</AccountLink>. Si tu cuenta está
          suspendida, pide el borrado con el formulario de abajo y un administrador lo atenderá.
          Para las demás solicitudes, usa el mismo formulario.
        </p>
      </Section>

      <Section title="Cambios en este aviso">
        <p>
          Si este aviso cambia, se actualiza la fecha de arriba. Los cambios que afecten al uso de
          tus datos se informan en el sitio.
        </p>
      </Section>
    </>
  );
}

export default function PrivacyView({
  firebaseConfigured,
  user,
  profile,
  onSignIn,
  onOpenAccess,
}: PrivacyViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const labels = PRIVACY_REQUEST_LABELS_BY_LANG[lang];
  const [type, setType] = useState<PrivacyRequestType>('access');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [myRequests, setMyRequests] = useState<PrivacyRequest[]>([]);

  const canRequest = Boolean(firebaseConfigured && user && user.emailVerified);

  useEffect(() => {
    if (!canRequest || !db || !user) {
      setMyRequests([]);
      return;
    }
    const q = query(collection(db, 'privacyRequests'), where('ownerUid', '==', user.uid));
    return onSnapshot(
      q,
      (snap) =>
        setMyRequests(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PrivacyRequest, 'id'>) })),
        ),
      () => setMyRequests([]),
    );
  }, [canRequest, user]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || sending) return;
    setSending(true);
    setFeedback(null);
    try {
      await createPrivacyRequest(user, type, message);
      setMessage('');
      setFeedback(tx.sent);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : tx.sendFailed);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[860px] px-6 py-10 space-y-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-sinapse">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wide">{tx.kicker}</span>
        </div>
        <h1 className="text-2xl font-bold text-tinta tracking-tight">{tx.heading}</h1>
        {lang === 'es' ? (
          <p className="text-sm text-slate-600">
            Última actualización: {PRIVACY_LAST_UPDATED_BY_LANG.es}. Este aviso sigue el
            Reglamento General de Protección de Datos (RGPD, Reglamento UE 2016/679) y las leyes de
            protección de datos de América Latina.
          </p>
        ) : (
          <p className="text-sm text-slate-600">
            Última atualização: {PRIVACY_LAST_UPDATED_BY_LANG.pt}. Este aviso segue a Lei Geral de
            Proteção de Dados (LGPD, Lei nº 13.709/2018).
          </p>
        )}
      </header>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
        {lang === 'es' ? (
          <PolicyEs onOpenAccess={onOpenAccess} />
        ) : (
          <PolicyPt onOpenAccess={onOpenAccess} />
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5" id="pedido">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-tinta">{tx.formHeading}</h2>
          <p className="text-sm text-slate-600">{tx.formIntro}</p>
        </div>

        {!firebaseConfigured && <p className="text-sm text-slate-600">{tx.notConfigured}</p>}

        {firebaseConfigured && !user && (
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{tx.signIn}</span>
          </button>
        )}

        {firebaseConfigured && user && !user.emailVerified && (
          <p className="text-sm text-amber-800">{tx.notVerified}</p>
        )}

        {canRequest && (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="text-xs text-slate-500">
              {tx.onBehalf}
              <span className="font-mono">{user?.email}</span>
              {profile?.displayName ? ` (${profile.displayName})` : ''}
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-tinta">{tx.type}</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PrivacyRequestType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {(Object.keys(labels) as PrivacyRequestType[]).map((key) => (
                  <option key={key} value={key}>
                    {labels[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-tinta">{tx.details}</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                rows={4}
                maxLength={2000}
                placeholder={tx.placeholder}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <span className="block text-xs text-slate-400 text-right">{message.length}/2000</span>
            </label>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? tx.sending : tx.send}</span>
            </button>
            {feedback && <p className="text-sm text-slate-700">{feedback}</p>}
          </form>
        )}

        {canRequest && myRequests.length > 0 && (
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-tinta">{tx.myRequests}</h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {myRequests.map((r) => (
                <li key={r.id} className="py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-700">
                    {labels[r.type]}{' '}
                    <span className="text-xs text-slate-400">· {formatDate(r.createdAt, lang)}</span>
                  </span>
                  {r.status === 'done' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#059669]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {tx.done}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <Clock className="w-3.5 h-3.5" /> {tx.inReview}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
