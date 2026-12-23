import type { MouseEvent } from 'react';
import { LABS } from '../data/labs';
import { defineText, labPath, pathFor, useLang, viewPath, type StaticView } from '../i18n';
import type { PhaseInfo, WeekMeta } from '../types';

interface SiteMapViewProps {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
  onOpenWeek: (week: number) => void;
  onOpenPath: (path: string) => void;
}

const PAGE_VIEWS: StaticView[] = ['landing', 'curriculum', 'labs', 'irl', 'logbook', 'governance', 'privacy'];

const TEXT = defineText({
  pt: {
    pages: {
      landing: { title: 'Início', description: 'Apresentação da trilha EstudIAr.' },
      curriculum: { title: 'Currículo', description: 'Matriz das 32 semanas e busca nas leituras.' },
      labs: { title: 'Labs Interativos', description: 'Simuladores no navegador.' },
      irl: { title: 'IRL', description: 'A trilha em projetos da vida real.' },
      logbook: { title: 'LogBook', description: 'Seus 6 passos semanais e diário de estudo.' },
      governance: { title: 'Governança', description: 'Editores de ADR e RFC.' },
      privacy: { title: 'Privacidade', description: 'Como tratamos seus dados (LGPD).' },
    } as Partial<Record<StaticView, { title: string; description: string }>>,
    heading: 'Mapa do site',
    intro: (n: number) => `Todas as páginas do EstudIAr: ${n} semanas da trilha, organizadas por fase.`,
    pagesHeading: 'Páginas',
    phase: 'Fase',
    week: 'Semana',
  },
  es: {
    pages: {
      landing: { title: 'Inicio', description: 'Presentación de la ruta EstudIAr.' },
      curriculum: { title: 'Currículo', description: 'Matriz de las 32 semanas y búsqueda en las lecturas.' },
      labs: { title: 'Labs Interactivos', description: 'Simuladores en el navegador.' },
      irl: { title: 'IRL', description: 'La ruta en proyectos de la vida real.' },
      logbook: { title: 'LogBook', description: 'Tus 6 pasos semanales y diario de estudio.' },
      governance: { title: 'Gobernanza', description: 'Editores de ADR y RFC.' },
      privacy: { title: 'Privacidad', description: 'Cómo tratamos tus datos (RGPD y leyes de América Latina).' },
    } as Partial<Record<StaticView, { title: string; description: string }>>,
    heading: 'Mapa del sitio',
    intro: (n: number) => `Todas las páginas de EstudIAr: ${n} semanas de la ruta, organizadas por fase.`,
    pagesHeading: 'Páginas',
    phase: 'Fase',
    week: 'Semana',
  },
});

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Mapa do site para pessoas: cada página com título e link. Os links são
 * <a href> de verdade (bons para o Google), e o clique navega dentro do app.
 */
export default function SiteMapView({ phases, weeks, onOpenWeek, onOpenPath }: SiteMapViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const go = (event: MouseEvent<HTMLAnchorElement>, action: () => void) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    action();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-[900px] px-6 py-10 space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-tinta tracking-tight">{tx.heading}</h1>
        <p className="text-sm text-slate-600">{tx.intro(weeks.length)}</p>
      </header>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-tinta">{tx.pagesHeading}</h2>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          {PAGE_VIEWS.map((view) => {
            const href = viewPath(view, lang);
            const page = tx.pages[view]!;
            return (
              <li key={view}>
                <a
                  href={href}
                  onClick={(e) => go(e, () => onOpenPath(href))}
                  className="font-medium text-sinapse hover:underline"
                >
                  {page.title}
                </a>
                <span className="text-slate-500"> — {page.description}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-tinta">{tx.pages.labs!.title}</h2>
        <ul className="space-y-1.5 text-sm">
          {LABS.map((lab) => {
            const href = labPath(lab.id, lang);
            return (
              <li key={lab.id}>
                <a
                  href={href}
                  onClick={(e) => go(e, () => onOpenPath(href))}
                  className="text-sinapse hover:underline"
                >
                  {lab.text[lang].heading}
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      {phases.map((phase) => (
        <section key={phase.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-tinta">
              {tx.phase} {phase.id} — {phase.title}
            </h2>
            <p className="text-xs text-slate-500">
              {phase.weeksRange} · {phase.subtitle}
            </p>
          </div>
          <ul className="space-y-1.5 text-sm">
            {weeks
              .filter((w) => w.phase === phase.id)
              .map((w) => (
                <li key={w.week}>
                  <a
                    href={pathFor('reader', lang, w.week)}
                    onClick={(e) => go(e, () => onOpenWeek(w.week))}
                    className="text-sinapse hover:underline"
                  >
                    {tx.week} {pad(w.week)} — {w.title}
                  </a>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
