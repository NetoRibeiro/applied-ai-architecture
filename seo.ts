/**
 * SEO do site: sitemap.xml, robots.txt e o HTML que cada URL entrega.
 *
 * O site é uma SPA em React, mas o Google precisa encontrar cada leitura
 * como uma página própria. Para cada rota conhecida (/, /curriculo,
 * /semana/NN, /privacidade... e as versões em espanhol sob /es), o servidor
 * devolve o index.html com título, descrição, canonical, hreflang, Open
 * Graph e JSON-LD próprios e, nas leituras, o texto já renderizado dentro
 * de #root. O React substitui esse conteúdo ao carregar, então quem visita
 * vê o site normal.
 */
import path from 'node:path';
import { marked } from 'marked';
import {
  HTML_LANG,
  LANGS,
  parsePath,
  pathFor,
  viewPath,
  weekPath,
  type Lang,
  type StaticView,
  type ViewMode,
} from './src/i18n/routes.js';
import { IRL_PROJECTS, IRL_TEXT } from './src/data/irl.js';
import type { PhaseInfo, WeekMeta } from './src/types.js';

const GITHUB_BLOB = 'https://github.com/NetoRibeiro/applied-ai-architecture/blob/main/';
const COLAB_BASE =
  'https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/';

export const SITE_NAME = 'EstudIAr';

type Curricula = Record<Lang, { phases: PhaseInfo[]; weeks: WeekMeta[] }>;

interface StaticRoute {
  view: StaticView;
  title: string;
  description: string;
  inSitemap: boolean;
  noindex?: boolean;
}

const TEXT = {
  pt: {
    defaultTitle: 'EstudIAr — Estude Inteligência Artificial',
    defaultDescription:
      'Trilha aberta e gratuita de 32 semanas, do Data Science à Arquitetura de IA: leituras de conceitos, notebooks no Colab e labs interativos.',
    courseName: 'EstudIAr — do Data Science à Arquitetura de IA',
    educationalLevel: 'Intermediário',
    currency: 'BRL',
    pagesSection: 'Páginas',
    week: 'Semana',
    phase: 'Fase',
    curriculum: 'Currículo',
    reading: 'Leitura',
    notebooksInColab: 'Notebooks no Colab',
    exercise: 'exercício',
    gabarito: 'gabarito',
    weekFallbackDescription: (m: WeekMeta) =>
      `Semana ${m.week} da trilha EstudIAr (${m.phaseTitle}): ${m.title}.`,
    objectiveHeading: 'Objetivo',
    notFoundTitle: 'Página não encontrada | EstudIAr',
    notFoundDescription: 'Esta página não existe. Veja o currículo das 32 semanas.',
    notFoundHeading: 'Página não encontrada',
    backHome: 'Voltar ao início',
    planFile: 'PLANO_DE_ESTUDO.md',
    routes: [
      { view: 'curriculum', title: 'Currículo das 32 semanas | EstudIAr', description: 'As 7 fases da trilha: ML core, Deep Learning, RAG, fine-tuning com LoRA/QLoRA, MLOps e agents, inferência causal e governança.', inSitemap: true },
      { view: 'labs', title: 'Labs Interativos | EstudIAr', description: 'Simuladores no navegador: threshold e custo, cosine similarity, gradient descent, Recall@K/MRR/NDCG e LLM serving com KV cache.', inSitemap: true },
      { view: 'irl', title: 'IRL: a trilha na vida real | EstudIAr', description: 'Dois projetos públicos que usam a trilha em problemas de negócio: inferência causal, forecasting e um copiloto de IA, com teste, resultado e limite.', inSitemap: true },
      { view: 'sitemap', title: 'Mapa do site | EstudIAr', description: 'Todas as páginas do EstudIAr: as 32 semanas da trilha, organizadas por fase.', inSitemap: true },
      { view: 'privacy', title: 'Privacidade | EstudIAr', description: 'Como o EstudIAr trata seus dados pessoais, de acordo com a LGPD.', inSitemap: true },
      { view: 'logbook', title: 'LogBook | EstudIAr', description: 'Controle dos 6 passos semanais e diário de estudo da trilha.', inSitemap: false, noindex: true },
      { view: 'governance', title: 'Governança: ADR e RFC | EstudIAr', description: 'Editores de ADR e RFC baseados nos templates da Fase 7.', inSitemap: false, noindex: true },
      { view: 'access', title: 'Conta | EstudIAr', description: 'Login e controle de acesso.', inSitemap: false, noindex: true },
    ] as StaticRoute[],
  },
  es: {
    defaultTitle: 'EstudIAr — Estudia Inteligencia Artificial',
    defaultDescription:
      'Ruta abierta y gratuita de 32 semanas, del Data Science a la Arquitectura de IA: lecturas de conceptos, notebooks en Colab y labs interactivos.',
    courseName: 'EstudIAr — del Data Science a la Arquitectura de IA',
    educationalLevel: 'Intermedio',
    currency: 'EUR',
    pagesSection: 'Páginas',
    week: 'Semana',
    phase: 'Fase',
    curriculum: 'Currículo',
    reading: 'Lectura',
    notebooksInColab: 'Notebooks en Colab',
    exercise: 'ejercicios',
    gabarito: 'solucionario',
    weekFallbackDescription: (m: WeekMeta) =>
      `Semana ${m.week} de la ruta EstudIAr (${m.phaseTitle}): ${m.title}.`,
    objectiveHeading: 'Objetivo',
    notFoundTitle: 'Página no encontrada | EstudIAr',
    notFoundDescription: 'Esta página no existe. Consulta el currículo de las 32 semanas.',
    notFoundHeading: 'Página no encontrada',
    backHome: 'Volver al inicio',
    planFile: 'PLANO_DE_ESTUDO.es.md',
    routes: [
      { view: 'curriculum', title: 'Currículo de las 32 semanas | EstudIAr', description: 'Las 7 fases de la ruta: ML core, Deep Learning, RAG, fine-tuning con LoRA/QLoRA, MLOps y agents, inferencia causal y gobernanza.', inSitemap: true },
      { view: 'labs', title: 'Labs Interactivos | EstudIAr', description: 'Simuladores en el navegador: threshold y costo, cosine similarity, gradient descent, Recall@K/MRR/NDCG y LLM serving con KV cache.', inSitemap: true },
      { view: 'irl', title: 'IRL: la ruta en la vida real | EstudIAr', description: 'Dos proyectos públicos que usan la ruta en problemas de negocio: inferencia causal, forecasting y un copiloto de IA, con prueba, resultado y límite.', inSitemap: true },
      { view: 'sitemap', title: 'Mapa del sitio | EstudIAr', description: 'Todas las páginas de EstudIAr: las 32 semanas de la ruta, organizadas por fase.', inSitemap: true },
      { view: 'privacy', title: 'Privacidad | EstudIAr', description: 'Cómo EstudIAr trata tus datos personales, de acuerdo con el RGPD y las leyes de protección de datos de América Latina.', inSitemap: true },
      { view: 'logbook', title: 'LogBook | EstudIAr', description: 'Control de los 6 pasos semanales y diario de estudio de la ruta.', inSitemap: false, noindex: true },
      { view: 'governance', title: 'Gobernanza: ADR y RFC | EstudIAr', description: 'Editores de ADR y RFC basados en las plantillas de la Fase 7.', inSitemap: false, noindex: true },
      { view: 'access', title: 'Cuenta | EstudIAr', description: 'Inicio de sesión y control de acceso.', inSitemap: false, noindex: true },
    ] as StaticRoute[],
  },
};

/** Rotas fixas de um idioma (a página inicial primeiro). */
export function staticRoutes(lang: Lang): StaticRoute[] {
  const t = TEXT[lang];
  return [
    { view: 'landing', title: t.defaultTitle, description: t.defaultDescription, inSitemap: true },
    ...t.routes,
  ];
}

export const DEFAULT_TITLE = TEXT.pt.defaultTitle;
export const DEFAULT_DESCRIPTION = TEXT.pt.defaultDescription;

const LANG_NAME: Record<Lang, string> = { pt: 'Português', es: 'Español' };

const pad = (n: number) => String(n).padStart(2, '0');

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// robots.txt e sitemap.xml
// ---------------------------------------------------------------------------

export function robotsTxt(siteUrl: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    // A exportação de livro é pesada e não é conteúdo para indexar.
    'Disallow: /api/export/',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

/**
 * O protocolo de sitemap não tem campo de título; o Google lê só <loc>.
 * O título vai num elemento de extensão (namespace próprio, permitido pelo
 * protocolo e ignorado pelo Google). Para pessoas, a versão legível com os
 * títulos é a página /mapa-do-site. Cada URL lista as versões nos dois
 * idiomas (xhtml:link hreflang), como o Google recomenda.
 */
export const SITEMAP_NS = 'https://www.estudiar.cloud/ns/sitemap';

function alternateLinks(view: ViewMode, week?: number): Array<{ hreflang: string; path: string }> {
  return [
    ...LANGS.map((l) => ({ hreflang: HTML_LANG[l], path: pathFor(view, l, week) })),
    { hreflang: 'x-default', path: pathFor(view, 'pt', week) },
  ];
}

export function sitemapXml(siteUrl: string, curricula: Curricula): string {
  const entries = LANGS.flatMap((lang) => {
    const t = TEXT[lang];
    return [
      ...staticRoutes(lang)
        .filter((r) => r.inSitemap)
        .map((r) => ({
          path: viewPath(r.view, lang),
          view: r.view as ViewMode,
          week: undefined as number | undefined,
          title: r.title.replace(/ \| EstudIAr$/, ''),
          section: t.pagesSection,
        })),
      ...curricula[lang].weeks.map((w) => ({
        path: weekPath(w.week, lang),
        view: 'reader' as ViewMode,
        week: w.week as number | undefined,
        title: `${t.week} ${pad(w.week)} — ${w.title}`,
        section: `${t.phase} ${w.phase} — ${w.phaseTitle}`,
      })),
    ];
  });
  const body = entries
    .map((e) => {
      const alternates = alternateLinks(e.view, e.week)
        .map(
          (a) =>
            `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${escapeHtml(siteUrl + a.path)}" />`,
        )
        .join('\n');
      return (
        `  <url>\n    <loc>${escapeHtml(siteUrl + e.path)}</loc>\n` +
        `${alternates}\n` +
        `    <estudiar:title>${escapeHtml(e.title)}</estudiar:title>\n` +
        `    <estudiar:section>${escapeHtml(e.section)}</estudiar:section>\n  </url>`
      );
    })
    .join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ' +
    'xmlns:xhtml="http://www.w3.org/1999/xhtml" ' +
    `xmlns:estudiar="${SITEMAP_NS}">\n` +
    `${body}\n</urlset>\n`
  );
}

// ---------------------------------------------------------------------------
// HTML por rota
// ---------------------------------------------------------------------------

interface PageMeta {
  lang: Lang;
  title: string;
  description: string;
  canonicalPath: string;
  /** Página equivalente nos dois idiomas; ausente em 404. */
  alternate?: { view: ViewMode; week?: number };
  bodyHtml: string;
  jsonLd?: Record<string, unknown>;
  noindex?: boolean;
  ogType?: 'website' | 'article';
}

function courseJsonLd(siteUrl: string, lang: Lang, weeks: WeekMeta[]): Record<string, unknown> {
  const t = TEXT[lang];
  const home = siteUrl + viewPath('landing', lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: t.courseName,
    description: t.defaultDescription,
    url: lang === 'pt' ? `${siteUrl}/` : home,
    inLanguage: HTML_LANG[lang],
    isAccessibleForFree: true,
    educationalLevel: t.educationalLevel,
    timeRequired: 'P32W',
    provider: { '@type': 'Organization', name: SITE_NAME, url: `${siteUrl}/` },
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'P32W',
    },
    offers: { '@type': 'Offer', price: 0, priceCurrency: t.currency, category: 'Free' },
    hasPart: weeks.map((w) => ({
      '@type': 'LearningResource',
      name: `${t.week} ${pad(w.week)} — ${w.title}`,
      url: siteUrl + weekPath(w.week, lang),
    })),
  };
}

function weekListHtml(lang: Lang, phases: PhaseInfo[], weeks: WeekMeta[]): string {
  const t = TEXT[lang];
  return phases
    .map((p) => {
      const items = weeks
        .filter((w) => w.phase === p.id)
        .map(
          (w) =>
            `<li><a href="${weekPath(w.week, lang)}">${t.week} ${pad(w.week)} — ${escapeHtml(w.title)}</a></li>`,
        )
        .join('');
      return `<section><h2>${t.phase} ${p.id} — ${escapeHtml(p.title)}</h2><p>${escapeHtml(p.subtitle)}</p><ul>${items}</ul></section>`;
    })
    .join('');
}

/** Texto da página IRL no HTML do servidor (mesmo conteúdo do IrlView). */
function irlHtml(lang: Lang, weeks: WeekMeta[]): string {
  const x = IRL_TEXT[lang];
  const weekLinks = (nums: number[]) =>
    nums
      .map((n) => {
        const title = weeks.find((w) => w.week === n)?.title ?? '';
        return `<li><a href="${weekPath(n, lang)}">${x.week} ${pad(n)} — ${escapeHtml(title)}</a></li>`;
      })
      .join('');
  const projects = IRL_PROJECTS.map((project) => {
    const modules = project.modules
      .map((m) => {
        const t = m.text[lang];
        const rows = [
          [x.test, t.test],
          [x.result, t.result],
          [x.limit, t.limit],
          [x.beyond, t.beyond],
        ]
          .filter(([, value]) => value)
          .map(([label, value]) => `<p>${label}: ${escapeHtml(value!)}</p>`)
          .join('');
        const links = [
          m.exerciseColabUrl ? `<a href="${m.exerciseColabUrl}">${x.exercise}</a>` : '',
          m.notebookUrl ? `<a href="${m.notebookUrl}">${x.notebook}</a>` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          `<article id="${m.id}"><h3>${escapeHtml(t.question)}</h3>` +
          `<p>${m.number} · ${escapeHtml(t.title)}${m.status === 'planned' ? ` (${x.plannedNote})` : ''}</p>` +
          rows +
          (links ? `<p>${links}</p>` : '') +
          (m.weeks.length ? `<p>${x.inTrack}:</p><ul>${weekLinks(m.weeks)}</ul>` : '') +
          '</article>'
        );
      })
      .join('');
    const t = project.text[lang];
    return (
      `<section id="${project.id}"><h2>${project.name}</h2><p>${escapeHtml(t.summary)}</p>` +
      `<p>${escapeHtml(t.data)}</p><p><a href="${project.repoUrl}">${x.repo}</a></p>${modules}</section>`
    );
  }).join('');
  return (
    `<main><h1>${escapeHtml(x.heading)}</h1><p>${escapeHtml(x.intro)}</p>` +
    `<p>${escapeHtml(x.honesty)}</p>${projects}</main>`
  );
}

/** Reescreve links relativos da leitura para URLs que funcionam no site. */
function rewriteReadingLinks(html: string, markdownRelPath: string, lang: Lang): string {
  const baseDir = path.posix.dirname(markdownRelPath);
  return html.replace(/href="([^"]+)"/g, (full, href: string) => {
    if (/^(https?:|mailto:|#)/i.test(href)) return full;
    const [target, hash] = href.split('#');
    const resolved = target.startsWith('/')
      ? target.replace(/^\/+/, '')
      : path.posix.normalize(path.posix.join(baseDir, target));
    const weekMatch = resolved.match(/Semana-(\d+)-Conceitos(\.es)?\.md$/);
    if (weekMatch) {
      const targetLang: Lang = weekMatch[2] ? 'es' : lang;
      return `href="${weekPath(Number(weekMatch[1]), targetLang)}${hash ? `#${hash}` : ''}"`;
    }
    if (resolved.endsWith('.ipynb')) return `href="${COLAB_BASE}${resolved}"`;
    if (/(^|\/)PLANO_DE_ESTUDO(\.es)?\.md$/.test(resolved)) {
      return `href="${viewPath('curriculum', lang)}"`;
    }
    return `href="${GITHUB_BLOB}${resolved}${hash ? `#${hash}` : ''}"`;
  });
}

/** Primeiro parágrafo da seção "Objetivo", sem Markdown, para a meta description. */
function extractDescription(markdown: string, fallback: string): string {
  const match = markdown.match(/##\s*Objetivo\s*\n+([\s\S]*?)(?:\n\s*\n|\n#)/);
  const raw = match?.[1] ?? '';
  const plain = raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return fallback;
  return plain.length > 158 ? `${plain.slice(0, 155).replace(/\s+\S*$/, '')}…` : plain;
}

async function weekPage(
  readContent: (relativePath: string) => Promise<string>,
  siteUrl: string,
  lang: Lang,
  weeks: WeekMeta[],
  meta: WeekMeta,
): Promise<PageMeta> {
  const t = TEXT[lang];
  const markdown = await readContent(meta.conceptRelativePath);
  const html = rewriteReadingLinks(await marked.parse(markdown), meta.conceptRelativePath, lang);
  const title = `${t.week} ${pad(meta.week)} — ${meta.title} | EstudIAr`;
  const description = extractDescription(markdown, t.weekFallbackDescription(meta));
  const prev = weeks.find((w) => w.week === meta.week - 1);
  const next = weeks.find((w) => w.week === meta.week + 1);
  const navLinks = [
    prev ? `<a href="${weekPath(prev.week, lang)}">← ${t.week} ${pad(prev.week)}</a>` : '',
    `<a href="${viewPath('curriculum', lang)}">${t.curriculum}</a>`,
    next ? `<a href="${weekPath(next.week, lang)}">${t.week} ${pad(next.week)} →</a>` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    lang,
    title,
    description,
    canonicalPath: weekPath(meta.week, lang),
    alternate: { view: 'reader', week: meta.week },
    ogType: 'article',
    bodyHtml:
      `<main><nav><a href="${viewPath('landing', lang)}">EstudIAr</a> · ${t.phase} ${meta.phase} — ${escapeHtml(meta.phaseTitle)}</nav>` +
      `<article>${html}</article>` +
      `<p>${t.notebooksInColab}: <a href="${meta.colabExerciseUrl}">${t.exercise}</a> · <a href="${meta.colabGabaritoUrl}">${t.gabarito}</a></p>` +
      `<nav>${navLinks}</nav></main>`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: `${t.week} ${pad(meta.week)} — ${meta.title}`,
      description,
      url: siteUrl + weekPath(meta.week, lang),
      inLanguage: HTML_LANG[lang],
      isAccessibleForFree: true,
      learningResourceType: t.reading,
      isPartOf: {
        '@type': 'Course',
        name: t.courseName,
        url: siteUrl + (lang === 'pt' ? '/' : viewPath('landing', lang)),
      },
    },
  };
}

/** Links para as páginas principais e para o outro idioma, em todas as páginas. */
function siteNavHtml(page: PageMeta): string {
  const links = staticRoutes(page.lang)
    .filter((r) => r.inSitemap)
    .map(
      (r) =>
        `<li><a href="${viewPath(r.view, page.lang)}">${escapeHtml(r.title.replace(/ \| EstudIAr$/, ''))}</a></li>`,
    );
  const other = LANGS.filter((l) => l !== page.lang).map((l) => {
    const href = page.alternate
      ? pathFor(page.alternate.view, l, page.alternate.week)
      : viewPath('landing', l);
    return `<li><a href="${href}" hreflang="${HTML_LANG[l]}" lang="${HTML_LANG[l]}">${LANG_NAME[l]}</a></li>`;
  });
  return `<footer><nav><ul>${[...links, ...other].join('')}</ul></nav></footer>`;
}

function applyMeta(template: string, siteUrl: string, page: PageMeta): string {
  const url = siteUrl + (page.canonicalPath === '/' ? '/' : page.canonicalPath);
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const alternates = page.alternate
    ? alternateLinks(page.alternate.view, page.alternate.week).map(
        (a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${siteUrl}${a.path}" />`,
      )
    : [];
  const ogLocale = page.lang === 'es' ? 'es_ES' : 'pt_BR';
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    page.noindex ? '<meta name="robots" content="noindex" />' : '',
    `<link rel="canonical" href="${url}" />`,
    ...alternates,
    `<meta property="og:type" content="${page.ogType ?? 'website'}" />`,
    `<meta property="og:locale" content="${ogLocale}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    page.jsonLd
      ? `<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${HTML_LANG[page.lang]}">`)
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>/, '')
    .replace(/<meta\s+property="og:(?:type|locale|title|description|url)"[\s\S]*?\/>/g, '')
    .replace(/<meta\s+name="twitter:(?:title|description)"[\s\S]*?\/>/g, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${page.bodyHtml}${siteNavHtml(page)}</div>`);
}

/**
 * HTML de uma rota do site. Rotas desconhecidas recebem status 404 (com o
 * mesmo app, para quem visita não ver uma página em branco).
 */
export async function renderRoute(opts: {
  pathname: string;
  template: string;
  readContent: (relativePath: string) => Promise<string>;
  siteUrl: string;
  curriculum: Curricula;
}): Promise<{ status: number; html: string }> {
  const { template, readContent, siteUrl, curriculum } = opts;
  const parsed = parsePath(opts.pathname);
  const { lang } = parsed;
  const { phases, weeks } = curriculum[lang];
  const t = TEXT[lang];

  if (parsed.known && parsed.view === 'reader' && parsed.week !== undefined) {
    const meta = weeks.find((w) => w.week === parsed.week);
    if (meta) {
      const page = await weekPage(readContent, siteUrl, lang, weeks, meta);
      return { status: 200, html: applyMeta(template, siteUrl, page) };
    }
  }

  const route = parsed.known
    ? staticRoutes(lang).find((r) => r.view === parsed.view)
    : undefined;
  if (route) {
    const showWeeks =
      route.view === 'landing' || route.view === 'curriculum' || route.view === 'sitemap';
    const body =
      route.view === 'irl'
        ? irlHtml(lang, weeks)
        : `<main><h1>${escapeHtml(route.title.replace(/ \| EstudIAr$/, ''))}</h1>` +
      `<p>${escapeHtml(route.description)}</p>` +
      (showWeeks ? weekListHtml(lang, phases, weeks) : '') +
      '</main>';
    return {
      status: 200,
      html: applyMeta(template, siteUrl, {
        lang,
        title: route.title,
        description: route.description,
        canonicalPath: viewPath(route.view, lang),
        alternate: { view: route.view },
        bodyHtml: body,
        noindex: route.noindex,
        jsonLd: showWeeks ? courseJsonLd(siteUrl, lang, weeks) : undefined,
      }),
    };
  }

  return {
    status: 404,
    html: applyMeta(template, siteUrl, {
      lang,
      title: t.notFoundTitle,
      description: t.notFoundDescription,
      canonicalPath: viewPath('landing', lang),
      noindex: true,
      // A 404 aparece nos dois idiomas (o atual primeiro), como no app.
      bodyHtml:
        '<main><p>404</p>' +
        (lang === 'es' ? (['es', 'pt'] as Lang[]) : (['pt', 'es'] as Lang[]))
          .map((code, i) => {
            const tc = TEXT[code];
            const tag = i === 0 ? 'h1' : 'h2';
            return (
              `<section lang="${HTML_LANG[code]}"><${tag}>${tc.notFoundHeading}</${tag}>` +
              `<p><a href="${viewPath('landing', code)}">${tc.backHome}</a> · ` +
              `<a href="${viewPath('curriculum', code)}">${tc.curriculum}</a></p></section>`
            );
          })
          .join('') +
        '</main>',
    }),
  };
}
