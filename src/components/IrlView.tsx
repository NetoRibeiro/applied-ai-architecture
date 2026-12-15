import { useEffect, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { IRL_PROJECTS, IRL_TEXT, type IrlModule } from '../data/irl';
import { useLang, weekPath } from '../i18n';
import type { WeekMeta } from '../types';

interface IrlViewProps {
  weeks: WeekMeta[];
  /** Módulo para onde rolar ao abrir (do aviso de uma leitura ou da âncora da URL). */
  targetId: string | null;
  onOpenWeek: (week: number) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
const LINK =
  'text-sinapse hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sinapse';

function ExternalLink({ href, label, context }: { href: string; label: string; context: string }) {
  const tx = IRL_TEXT[useLang()];
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1 font-medium ${LINK}`}>
      {label}
      <span className="sr-only">
        : {context} {tx.newTab}
      </span>
      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
    </a>
  );
}

/** Projetos públicos que usam o conteúdo da trilha em um problema de negócio. */
export default function IrlView({ weeks, targetId, onOpenWeek }: IrlViewProps) {
  const lang = useLang();
  const tx = IRL_TEXT[lang];

  useEffect(() => {
    if (targetId) document.getElementById(targetId)?.scrollIntoView({ block: 'start' });
  }, [targetId]);

  const weekLink = (week: number, withTitle: boolean) => {
    const title = weeks.find((w) => w.week === week)?.title;
    return (
      <a
        href={weekPath(week, lang)}
        onClick={(event: MouseEvent<HTMLAnchorElement>) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          onOpenWeek(week);
        }}
        className={LINK}
      >
        {tx.week} {pad(week)}
        {withTitle && title ? ` — ${title}` : ''}
      </a>
    );
  };

  const doneModule = (m: IrlModule) => {
    const t = m.text[lang];
    return (
      <article
        key={m.id}
        id={m.id}
        aria-labelledby={`${m.id}-title`}
        className="scroll-mt-32 border-t border-slate-200 py-7 grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="space-y-3">
          <p className="text-sm text-grafite">
            <span className="font-mono">{m.number}</span> · {t.title}
          </p>
          <h3
            id={`${m.id}-title`}
            className="text-xl font-semibold leading-snug text-tinta [text-wrap:balance]"
          >
            {t.question}
          </h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {m.exerciseColabUrl && (
              <ExternalLink href={m.exerciseColabUrl} label={tx.exercise} context={t.title} />
            )}
            {m.notebookUrl && <ExternalLink href={m.notebookUrl} label={tx.notebook} context={t.title} />}
          </div>
        </div>
        <dl className="text-[15px] leading-relaxed space-y-3 [&>div]:grid [&>div]:sm:grid-cols-[7.5rem_minmax(0,1fr)] [&>div]:gap-x-4 [&_dt]:text-sm [&_dt]:leading-relaxed [&_dt]:text-grafite">
          <div>
            <dt>{tx.test}</dt>
            <dd>{t.test}</dd>
          </div>
          <div>
            <dt>{tx.result}</dt>
            <dd className="font-semibold">{t.result}</dd>
          </div>
          <div>
            <dt>{tx.limit}</dt>
            <dd>{t.limit}</dd>
          </div>
          {m.weeks.length > 0 && (
            <div>
              <dt>{tx.inTrack}</dt>
              <dd>
                <ul className="space-y-1">
                  {m.weeks.map((w) => (
                    <li key={w}>{weekLink(w, true)}</li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          {t.beyond && (
            <div>
              <dt>{tx.beyond}</dt>
              <dd>{t.beyond}</dd>
            </div>
          )}
        </dl>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 space-y-10">
      <header className="max-w-[70ch] space-y-4">
        <p className="text-sm font-medium text-grafite">{tx.kicker}</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-tinta [text-wrap:balance]">
          <span className="grifo">{tx.heading}</span>
        </h1>
        <p className="leading-relaxed">{tx.intro}</p>
        <p className="leading-relaxed font-medium">{tx.honesty}</p>
      </header>

      {IRL_PROJECTS.map((project) => {
        const done = project.modules.filter((m) => m.status === 'done');
        const planned = project.modules.filter((m) => m.status === 'planned');
        const t = project.text[lang];
        return (
          <section
            key={project.id}
            id={project.id}
            aria-labelledby={`${project.id}-title`}
            className="scroll-mt-32 bg-white border border-slate-200 rounded-xl px-6 sm:px-8 pt-8 pb-2"
          >
            <div className="pb-7 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h2 id={`${project.id}-title`} className="text-2xl font-bold tracking-tight text-tinta">
                  {project.name}
                </h2>
                <span className="text-sm">
                  <ExternalLink href={project.repoUrl} label={tx.repo} context={project.name} />
                </span>
              </div>
              <p className="text-sm text-grafite">{tx.counts(done.length, planned.length)}</p>
              <p className="max-w-[70ch] leading-relaxed">{t.summary}</p>
              <p className="max-w-[80ch] text-sm leading-relaxed text-grafite">{t.data}</p>
            </div>

            {done.map(doneModule)}

            {planned.length > 0 && (
              <div className="border-t border-slate-200 py-7 space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-tinta">{tx.planned}</h3>
                  <p className="text-sm text-grafite">{tx.plannedNote}</p>
                </div>
                <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
                  {planned.map((m) => (
                    <li key={m.id} id={m.id} className="scroll-mt-32 text-sm leading-relaxed">
                      <p className="font-medium text-tinta">
                        <span className="font-mono font-normal text-grafite">{m.number}</span> · {m.text[lang].title}
                      </p>
                      <p>{m.text[lang].question}</p>
                      <p className="flex flex-wrap gap-x-4">
                        {m.weeks.map((w) => (
                          <span key={w}>{weekLink(w, false)}</span>
                        ))}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
