import type { MouseEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLang, viewPath, type Lang } from '../i18n';

interface NotFoundViewProps {
  /** Volta ao início no idioma escolhido (troca o idioma do site se preciso). */
  onGoHome: (lang: Lang) => void;
}

/**
 * Página 404 única, nos dois idiomas ao mesmo tempo: quem chega por um link
 * quebrado nem sempre está no idioma certo, então o texto aparece em PT e ES,
 * cada um com seu botão de volta ao início. O idioma atual vem primeiro.
 */
const BLOCKS: Record<Lang, { tag: string; heading: string; body: string; back: string }> = {
  pt: {
    tag: 'Português',
    heading: 'Página não encontrada',
    body: 'O endereço pode ter mudado ou estar com um erro de digitação. A trilha de 32 semanas continua no mesmo lugar.',
    back: 'Voltar ao menu principal',
  },
  es: {
    tag: 'Español',
    heading: 'Página no encontrada',
    body: 'La dirección puede haber cambiado o tener un error de escritura. La ruta de 32 semanas sigue en el mismo lugar.',
    back: 'Volver al menú principal',
  },
};

export default function NotFoundView({ onGoHome }: NotFoundViewProps) {
  const lang = useLang();
  const order: Lang[] = lang === 'es' ? ['es', 'pt'] : ['pt', 'es'];

  const go = (event: MouseEvent<HTMLAnchorElement>, target: Lang) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onGoHome(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="mx-auto max-w-[960px] px-6 py-16 sm:py-24">
      <p
        aria-hidden="true"
        className="font-display text-7xl sm:text-8xl font-bold tracking-tight text-tinta leading-none"
      >
        <span className="grifo-laranja">404</span>
      </p>

      <div className="mt-12 grid gap-10 sm:grid-cols-2 sm:gap-12">
        {order.map((code, i) => {
          const b = BLOCKS[code];
          return (
            <section
              key={code}
              lang={code === 'es' ? 'es' : 'pt-BR'}
              className={i > 0 ? 'sm:border-l sm:border-slate-200 sm:pl-12' : ''}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-grafite">{b.tag}</p>
              {i === 0 ? (
                <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-tinta text-balance">
                  <span className="grifo-laranja">{b.heading}</span>
                </h1>
              ) : (
                <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-tinta text-balance">
                  <span className="grifo-laranja">{b.heading}</span>
                </h2>
              )}
              <p className="mt-4 text-base leading-relaxed text-grafite max-w-[42ch]">{b.body}</p>
              <a
                href={viewPath('landing', code)}
                onClick={(e) => go(e, code)}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-tinta px-4 py-2.5 text-sm font-semibold text-white hover:bg-tinta-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sinapse"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {b.back}
              </a>
            </section>
          );
        })}
      </div>
    </main>
  );
}
