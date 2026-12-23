/**
 * Idiomas e URLs do site. Usado pelo React (App.tsx) e pelo servidor
 * (seo.ts), para os dois gerarem exatamente os mesmos caminhos.
 *
 * Português fica sem prefixo; espanhol usa /es e slugs próprios.
 */
export type Lang = 'pt' | 'es';

export const LANGS: Lang[] = ['pt', 'es'];
export const DEFAULT_LANG: Lang = 'pt';

/** Código usado em <html lang>, hreflang e JSON-LD. */
export const HTML_LANG: Record<Lang, string> = { pt: 'pt-BR', es: 'es' };

export function isLang(value: unknown): value is Lang {
  return value === 'pt' || value === 'es';
}

export type StaticView =
  | 'landing'
  | 'curriculum'
  | 'labs'
  | 'irl'
  | 'logbook'
  | 'governance'
  | 'access'
  | 'privacy'
  | 'sitemap';

export type ViewMode = StaticView | 'reader';

export const VIEW_SLUGS: Record<StaticView, Record<Lang, string>> = {
  landing: { pt: '', es: '' },
  curriculum: { pt: 'curriculo', es: 'curriculo' },
  labs: { pt: 'labs', es: 'labs' },
  irl: { pt: 'irl', es: 'irl' },
  logbook: { pt: 'logbook', es: 'logbook' },
  governance: { pt: 'governanca', es: 'gobernanza' },
  access: { pt: 'conta', es: 'cuenta' },
  privacy: { pt: 'privacidade', es: 'privacidad' },
  sitemap: { pt: 'mapa-do-site', es: 'mapa-del-sitio' },
};

/** Título da aba e do Google em cada tela; o servidor e o React usam o mesmo. */
export const VIEW_TITLES: Record<StaticView, Record<Lang, string>> = {
  landing: { pt: 'Curso gratuito de Engenharia e Arquitetura de IA | EstudIAr', es: 'Curso gratis de Ingeniería y Arquitectura de IA | EstudIAr' },
  curriculum: { pt: 'Trilha de IA: currículo das 32 semanas | EstudIAr', es: 'Ruta de IA: currículo de las 32 semanas | EstudIAr' },
  labs: { pt: 'Simuladores de Machine Learning, RAG e LLM | EstudIAr', es: 'Simuladores de Machine Learning, RAG y LLM | EstudIAr' },
  irl: { pt: 'Projetos de IA e inferência causal com código | EstudIAr', es: 'Proyectos de IA e inferencia causal con código | EstudIAr' },
  logbook: { pt: 'LogBook | EstudIAr', es: 'LogBook | EstudIAr' },
  governance: { pt: 'Governança: ADR e RFC | EstudIAr', es: 'Gobernanza: ADR y RFC | EstudIAr' },
  access: { pt: 'Conta | EstudIAr', es: 'Cuenta | EstudIAr' },
  privacy: { pt: 'Privacidade | EstudIAr', es: 'Privacidad | EstudIAr' },
  sitemap: { pt: 'Mapa do site | EstudIAr', es: 'Mapa del sitio | EstudIAr' },
};

export type LabId =
  | 'threshold-cost'
  | 'vector-cosine'
  | 'gradient-descent'
  | 'ranking-metrics'
  | 'llm-serving';

/** Cada lab tem página própria em /labs/<slug>; /labs lista todos. */
export const LAB_SLUGS: Record<LabId, Record<Lang, string>> = {
  'threshold-cost': { pt: 'simulador-threshold-custo', es: 'simulador-threshold-costo' },
  'vector-cosine': { pt: 'similaridade-de-cosseno', es: 'similitud-del-coseno' },
  'gradient-descent': { pt: 'simulador-gradient-descent', es: 'simulador-gradient-descent' },
  'ranking-metrics': { pt: 'calculadora-ndcg-mrr-recall', es: 'calculadora-ndcg-mrr-recall' },
  'llm-serving': { pt: 'calculadora-vram-llm', es: 'calculadora-vram-llm' },
};

const WEEK_SLUG: Record<Lang, string> = { pt: 'semana', es: 'semana' };

const prefix = (lang: Lang) => (lang === 'pt' ? '' : `/${lang}`);
const pad = (n: number) => String(n).padStart(2, '0');

export function viewPath(view: StaticView, lang: Lang): string {
  const slug = VIEW_SLUGS[view][lang];
  if (!slug) return lang === 'pt' ? '/' : prefix(lang);
  return `${prefix(lang)}/${slug}`;
}

export function weekPath(week: number, lang: Lang): string {
  return `${prefix(lang)}/${WEEK_SLUG[lang]}/${pad(week)}`;
}

export function labPath(lab: LabId, lang: Lang): string {
  return `${viewPath('labs', lang)}/${LAB_SLUGS[lab][lang]}`;
}

export function pathFor(view: ViewMode, lang: Lang, week = 1, lab?: LabId | null): string {
  if (view === 'reader') return weekPath(week, lang);
  if (view === 'labs' && lab) return labPath(lab, lang);
  return viewPath(view, lang);
}

export interface ParsedLocation {
  lang: Lang;
  view: ViewMode;
  week?: number;
  /** Lab aberto; ausente na lista de labs. */
  lab?: LabId;
  /** false quando o caminho não corresponde a nenhuma página. */
  known: boolean;
}

export function parsePath(pathname: string): ParsedLocation {
  let clean = pathname.replace(/\/+$/, '') || '/';
  let lang: Lang = 'pt';
  const langMatch = clean.match(/^\/(es)(?=\/|$)/);
  if (langMatch) {
    lang = 'es';
    clean = clean.slice(langMatch[0].length) || '/';
  }

  const weekMatch = clean.match(new RegExp(`^/${WEEK_SLUG[lang]}/(\\d{1,2})$`));
  if (weekMatch) {
    const week = Number(weekMatch[1]);
    if (week >= 0 && week <= 32) return { lang, view: 'reader', week, known: true };
  }

  const slug = clean.replace(/^\//, '');
  const labsPrefix = `${VIEW_SLUGS.labs[lang]}/`;
  if (slug.startsWith(labsPrefix)) {
    const labSlug = slug.slice(labsPrefix.length);
    const lab = (Object.keys(LAB_SLUGS) as LabId[]).find((id) => LAB_SLUGS[id][lang] === labSlug);
    if (lab) return { lang, view: 'labs', lab, known: true };
  }
  const found = (Object.keys(VIEW_SLUGS) as StaticView[]).find(
    (key) => VIEW_SLUGS[key][lang] === slug,
  );
  return { lang, view: found ?? 'landing', known: Boolean(found) };
}

/** O mesmo lugar do site no outro idioma. */
export function translatePath(pathname: string, target: Lang): string {
  const parsed = parsePath(pathname);
  return pathFor(parsed.view, target, parsed.week, parsed.lab);
}

/** Arquivo de conteúdo no idioma: `x.md` → `x.es.md`, `y.ipynb` → `y.es.ipynb`. */
export function localizedFile(relativePath: string, lang: Lang): string {
  if (lang === 'pt') return relativePath;
  return relativePath.replace(/(\.[a-z]+)$/i, `.${lang}$1`);
}
