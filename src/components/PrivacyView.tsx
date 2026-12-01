import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { CheckCircle2, Clock, LogIn, Send, ShieldCheck } from 'lucide-react';
import { createPrivacyRequest, db } from '../firebase';
import type { PrivacyRequest, PrivacyRequestType, UserProfile } from '../types';

interface PrivacyViewProps {
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  onOpenAccess: () => void;
}

export const PRIVACY_LAST_UPDATED = '1º de dezembro de 2026';

export const PRIVACY_REQUEST_LABELS: Record<PrivacyRequestType, string> = {
  access: 'Quero uma cópia dos meus dados',
  correction: 'Quero corrigir um dado',
  deletion: 'Quero que meus dados sejam apagados',
  other: 'Outra dúvida sobre privacidade',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-tinta">{title}</h2>
      <div className="text-sm text-slate-700 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

function formatDate(value: unknown): string {
  const maybe = value as { toDate?: () => Date } | null | undefined;
  const date = maybe?.toDate?.();
  return date ? date.toLocaleDateString('pt-BR') : '—';
}

export default function PrivacyView({
  firebaseConfigured,
  user,
  profile,
  onSignIn,
  onOpenAccess,
}: PrivacyViewProps) {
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
      setFeedback('Pedido registrado. Você acompanha o andamento logo abaixo.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Não foi possível registrar o pedido.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[860px] px-6 py-10 space-y-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-sinapse">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wide">Privacidade</span>
        </div>
        <h1 className="text-2xl font-bold text-tinta tracking-tight">Como o EstudIAr trata seus dados</h1>
        <p className="text-sm text-slate-600">
          Última atualização: {PRIVACY_LAST_UPDATED}. Este aviso segue a Lei Geral de Proteção de
          Dados (LGPD, Lei nº 13.709/2018).
        </p>
      </header>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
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
              <strong>Sem login:</strong> nenhum dado pessoal. Seu progresso e a preferência de tema
              de leitura ficam só no seu navegador (<code>localStorage</code>) e nunca saem dele.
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
            <button
              type="button"
              onClick={onOpenAccess}
              className="text-sinapse hover:text-sinapse-2 underline underline-offset-2 font-medium cursor-pointer"
            >
              Conta
            </button>

            . Se sua conta estiver suspensa, peça a exclusão pelo formulário abaixo, que um
            administrador atende. Para os outros pedidos, use o mesmo formulário.
          </p>
        </Section>

        <Section title="Mudanças neste aviso">
          <p>
            Se este aviso mudar, a data no topo é atualizada. Mudanças que afetem o uso dos seus
            dados são informadas no site.
          </p>
        </Section>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5" id="pedido">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-tinta">Fazer um pedido sobre seus dados</h2>
          <p className="text-sm text-slate-600">
            O formulário é só para quem fez login, para que o pedido fique vinculado à sua conta e
            ninguém faça pedidos em nome de outra pessoa.
          </p>
        </div>

        {!firebaseConfigured && (
          <p className="text-sm text-slate-600">O login não está configurado neste servidor.</p>
        )}

        {firebaseConfigured && !user && (
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Entrar com Google para fazer um pedido</span>
          </button>
        )}

        {firebaseConfigured && user && !user.emailVerified && (
          <p className="text-sm text-amber-800">
            Seu e-mail ainda não foi verificado pelo Google; não é possível registrar pedidos.
          </p>
        )}

        {canRequest && (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="text-xs text-slate-500">
              Pedido em nome de <span className="font-mono">{user?.email}</span>
              {profile?.displayName ? ` (${profile.displayName})` : ''}
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-tinta">Tipo de pedido</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PrivacyRequestType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {(Object.keys(PRIVACY_REQUEST_LABELS) as PrivacyRequestType[]).map((key) => (
                  <option key={key} value={key}>
                    {PRIVACY_REQUEST_LABELS[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-tinta">Detalhes (opcional)</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                rows={4}
                maxLength={2000}
                placeholder="Ex.: qual dado está errado e qual é o correto."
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
              <span>{sending ? 'Enviando...' : 'Enviar pedido'}</span>
            </button>
            {feedback && <p className="text-sm text-slate-700">{feedback}</p>}
          </form>
        )}

        {canRequest && myRequests.length > 0 && (
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-tinta">Seus pedidos</h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {myRequests.map((r) => (
                <li key={r.id} className="py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-700">
                    {PRIVACY_REQUEST_LABELS[r.type]}{' '}
                    <span className="text-xs text-slate-400">· {formatDate(r.createdAt)}</span>
                  </span>
                  {r.status === 'done' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#059669]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Concluído
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <Clock className="w-3.5 h-3.5" /> Em análise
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
