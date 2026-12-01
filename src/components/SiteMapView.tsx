import type { MouseEvent } from 'react';
import type { PhaseInfo, WeekMeta } from '../types';

interface SiteMapViewProps {
  phases: PhaseInfo[];
  weeks: WeekMeta[];
  onOpenWeek: (week: number) => void;
  onOpenPath: (path: string) => void;
}

const PAGES: { path: string; title: string; description: string }[] = [
  { path: '/', title: 'Início', description: 'Apresentação da trilha EstudIAr.' },
  { path: '/curriculo', title: 'Currículo', description: 'Matriz das 32 semanas e busca nas leituras.' },
  { path: '/labs', title: 'Labs Interativos', description: 'Simuladores no navegador.' },
  { path: '/logbook', title: 'LogBook', description: 'Seus 6 passos semanais e diário de estudo.' },
  { path: '/governanca', title: 'Governança', description: 'Editores de ADR e RFC.' },
  { path: '/privacidade', title: 'Privacidade', description: 'Como tratamos seus dados (LGPD).' },
];

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Mapa do site para pessoas: cada página com título e link. Os links são
 * <a href> de verdade (bons para o Google), e o clique navega dentro do app.
 */
export default function SiteMapView({ phases, weeks, onOpenWeek, onOpenPath }: SiteMapViewProps) {
  const go = (event: MouseEvent<HTMLAnchorElement>, action: () => void) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    action();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-[900px] px-6 py-10 space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-tinta tracking-tight">Mapa do site</h1>
        <p className="text-sm text-slate-600">
          Todas as páginas do EstudIAr: {weeks.length} semanas da trilha, organizadas por fase.
        </p>
      </header>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-tinta">Páginas</h2>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          {PAGES.map((p) => (
            <li key={p.path}>
              <a
                href={p.path}
                onClick={(e) => go(e, () => onOpenPath(p.path))}
                className="font-medium text-sinapse hover:underline"
              >
                {p.title}
              </a>
              <span className="text-slate-500"> — {p.description}</span>
            </li>
          ))}
        </ul>
      </section>

      {phases.map((phase) => (
        <section key={phase.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-tinta">
              Fase {phase.id} — {phase.title}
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
                    href={`/semana/${pad(w.week)}`}
                    onClick={(e) => go(e, () => onOpenWeek(w.week))}
                    className="text-sinapse hover:underline"
                  >
                    Semana {pad(w.week)} — {w.title}
                  </a>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
