/**
 * SEO do site: sitemap.xml, robots.txt e o HTML que cada URL entrega.
 *
 * O site é uma SPA em React, mas o Google precisa encontrar cada leitura
 * como uma página própria. Para cada rota conhecida (/, /curriculo,
 * /semana/NN, /privacidade...), o servidor devolve o index.html com título,
 * descrição, canonical, Open Graph e JSON-LD próprios e, nas leituras, o
 * texto já renderizado dentro de #root. O React substitui esse conteúdo ao
 * carregar, então quem visita vê o site normal.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import type { PhaseInfo, WeekMeta } from './src/types.js';

const GITHUB_BLOB = 'https://github.com/NetoRibeiro/applied-ai-architecture/blob/main/';
const COLAB_BASE =
  'https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/';

export const SITE_NAME = 'EstudIAr';
export const DEFAULT_TITLE = 'EstudIAr — Estude Inteligência Artificial';
export const DEFAULT_DESCRIPTION =
  'Trilha aberta e gratuita de 32 semanas, do Data Science à Arquitetura de IA: leituras de conceitos, notebooks no Colab e labs interativos.';

interface StaticRoute {
  path: string;
  title: string;
  description: string;
  inSitemap: boolean;
  noindex?: boolean;
}

export const STATIC_ROUTES: StaticRoute[] = [
  { path: '/', title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, inSitemap: true },
  {
    path: '/curriculo',
    title: 'Currículo das 32 semanas | EstudIAr',
    description:
      'As 7 fases da trilha: ML core, Deep Learning, RAG, fine-tuning com LoRA/QLoRA, MLOps e agents, inferência causal e governança.',
    inSitemap: true,
  },
  {
    path: '/labs',
    title: 'Labs Interativos | EstudIAr',
    description:
      'Simuladores no navegador: threshold e custo, cosine similarity, gradient descent, Recall@K/MRR/NDCG e LLM serving com KV cache.',
    inSitemap: true,
  },
  {
    path: '/mapa-do-site',
    title: 'Mapa do site | EstudIAr',
    description: 'Todas as páginas do EstudIAr: as 32 semanas da trilha, organizadas por fase.',
    inSitemap: true,
  },
  {
    path: '/privacidade',
    title: 'Privacidade | EstudIAr',
    description: 'Como o EstudIAr trata seus dados pessoais, de acordo com a LGPD.',
    inSitemap: true,
  },
  {
    path: '/logbook',
    title: 'LogBook | EstudIAr',
    description: 'Controle dos 6 passos semanais e diário de estudo da trilha.',
    inSitemap: false,
    noindex: true,
  },
  {
    path: '/governanca',
    title: 'Governança: ADR e RFC | EstudIAr',
    description: 'Editores de ADR e RFC baseados nos templates da Fase 7.',
    inSitemap: false,
    noindex: true,
  },
  {
    path: '/conta',
    title: 'Conta | EstudIAr',
    description: 'Login e controle de acesso.',
    inSitemap: false,
    noindex: true,
  },
];

const pad = (n: number) => String(n).padStart(2, '0');
export const weekPath = (week: number) => `/semana/${pad(week)}`;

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
 * títulos é a página /mapa-do-site.
 */
export const SITEMAP_NS = 'https://www.estudiar.cloud/ns/sitemap';

export function sitemapXml(siteUrl: string, weeks: WeekMeta[]): string {
  const entries = [
    ...STATIC_ROUTES.filter((r) => r.inSitemap).map((r) => ({
      path: r.path,
      title: r.title.replace(/ \| EstudIAr$/, ''),
      section: 'Páginas',
    })),
    ...weeks.map((w) => ({
      path: weekPath(w.week),
      title: `Semana ${pad(w.week)} — ${w.title}`,
      section: `Fase ${w.phase} — ${w.phaseTitle}`,
    })),
  ];
  const body = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeHtml(siteUrl + e.path)}</loc>\n` +
        `    <estudiar:title>${escapeHtml(e.title)}</estudiar:title>\n` +
        `    <estudiar:section>${escapeHtml(e.section)}</estudiar:section>\n  </url>`,
    )
    .join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:estudiar="${SITEMAP_NS}">\n` +
    `${body}\n</urlset>\n`
  );
}

// ---------------------------------------------------------------------------
// HTML por rota
// ---------------------------------------------------------------------------

interface PageMeta {
  title: string;
  description: string;
  canonicalPath: string;
  bodyHtml: string;
  jsonLd?: Record<string, unknown>;
  noindex?: boolean;
  ogType?: 'website' | 'article';
}

function courseJsonLd(siteUrl: string, weeks: WeekMeta[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: 'EstudIAr — do Data Science à Arquitetura de IA',
    description: DEFAULT_DESCRIPTION,
    url: `${siteUrl}/`,
    inLanguage: 'pt-BR',
    isAccessibleForFree: true,
    educationalLevel: 'Intermediário',
    timeRequired: 'P32W',
    provider: { '@type': 'Organization', name: SITE_NAME, url: `${siteUrl}/` },
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'P32W',
    },
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'BRL', category: 'Free' },
    hasPart: weeks.map((w) => ({
      '@type': 'LearningResource',
      name: `Semana ${pad(w.week)} — ${w.title}`,
      url: siteUrl + weekPath(w.week),
    })),
  };
}

function weekListHtml(phases: PhaseInfo[], weeks: WeekMeta[]): string {
  return phases
    .map((p) => {
      const items = weeks
        .filter((w) => w.phase === p.id)
        .map(
          (w) =>
            `<li><a href="${weekPath(w.week)}">Semana ${pad(w.week)} — ${escapeHtml(w.title)}</a></li>`,
        )
        .join('');
      return `<section><h2>Fase ${p.id} — ${escapeHtml(p.title)}</h2><p>${escapeHtml(p.subtitle)}</p><ul>${items}</ul></section>`;
    })
    .join('');
}

/** Reescreve links relativos da leitura para URLs que funcionam no site. */
function rewriteReadingLinks(html: string, markdownRelPath: string): string {
  const baseDir = path.posix.dirname(markdownRelPath);
  return html.replace(/href="([^"]+)"/g, (full, href: string) => {
    if (/^(https?:|mailto:|#)/i.test(href)) return full;
    const [target, hash] = href.split('#');
    const resolved = path.posix.normalize(path.posix.join(baseDir, target));
    const weekMatch = resolved.match(/Semana-(\d+)-Conceitos\.md$/);
    if (weekMatch) return `href="${weekPath(Number(weekMatch[1]))}${hash ? `#${hash}` : ''}"`;
    if (resolved.endsWith('.ipynb')) return `href="${COLAB_BASE}${resolved}"`;
    if (resolved === 'PLANO_DE_ESTUDO.md' || resolved.endsWith('/PLANO_DE_ESTUDO.md')) {
      return 'href="/curriculo"';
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
  rootDir: string,
  siteUrl: string,
  weeks: WeekMeta[],
  meta: WeekMeta,
): Promise<PageMeta> {
  const markdown = await fs.readFile(path.join(rootDir, meta.conceptRelativePath), 'utf-8');
  const html = rewriteReadingLinks(await marked.parse(markdown), meta.conceptRelativePath);
  const title = `Semana ${pad(meta.week)} — ${meta.title} | EstudIAr`;
  const description = extractDescription(
    markdown,
    `Semana ${meta.week} da trilha EstudIAr (${meta.phaseTitle}): ${meta.title}.`,
  );
  const prev = weeks.find((w) => w.week === meta.week - 1);
  const next = weeks.find((w) => w.week === meta.week + 1);
  const navLinks = [
    prev ? `<a href="${weekPath(prev.week)}">← Semana ${pad(prev.week)}</a>` : '',
    '<a href="/curriculo">Currículo</a>',
    next ? `<a href="${weekPath(next.week)}">Semana ${pad(next.week)} →</a>` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    title,
    description,
    canonicalPath: weekPath(meta.week),
    ogType: 'article',
    bodyHtml:
      `<main><nav><a href="/">EstudIAr</a> · Fase ${meta.phase} — ${escapeHtml(meta.phaseTitle)}</nav>` +
      `<article>${html}</article>` +
      `<p>Notebooks no Colab: <a href="${meta.colabExerciseUrl}">exercício</a> · <a href="${meta.colabGabaritoUrl}">gabarito</a></p>` +
      `<nav>${navLinks}</nav></main>`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: `Semana ${pad(meta.week)} — ${meta.title}`,
      description,
      url: siteUrl + weekPath(meta.week),
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      learningResourceType: 'Leitura',
      isPartOf: { '@type': 'Course', name: 'EstudIAr — do Data Science à Arquitetura de IA', url: `${siteUrl}/` },
    },
  };
}

function applyMeta(template: string, siteUrl: string, page: PageMeta): string {
  const url = siteUrl + (page.canonicalPath === '/' ? '/' : page.canonicalPath);
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    page.noindex ? '<meta name="robots" content="noindex" />' : '',
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${page.ogType ?? 'website'}" />`,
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
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>/, '')
    .replace(/<meta\s+property="og:(?:type|title|description|url)"[\s\S]*?\/>/g, '')
    .replace(/<meta\s+name="twitter:(?:title|description)"[\s\S]*?\/>/g, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${page.bodyHtml}</div>`);
}

/**
 * HTML de uma rota do site. Rotas desconhecidas recebem status 404 (com o
 * mesmo app, para quem visita não ver uma página em branco).
 */
export async function renderRoute(opts: {
  pathname: string;
  template: string;
  rootDir: string;
  siteUrl: string;
  phases: PhaseInfo[];
  weeks: WeekMeta[];
}): Promise<{ status: number; html: string }> {
  const { template, rootDir, siteUrl, phases, weeks } = opts;
  const clean = opts.pathname.replace(/\/+$/, '') || '/';

  const weekMatch = clean.match(/^\/semana\/(\d{1,2})$/);
  if (weekMatch) {
    const meta = weeks.find((w) => w.week === Number(weekMatch[1]));
    if (meta) {
      const page = await weekPage(rootDir, siteUrl, weeks, meta);
      return { status: 200, html: applyMeta(template, siteUrl, page) };
    }
  }

  const route = STATIC_ROUTES.find((r) => r.path === clean);
  if (route) {
    const showWeeks =
      route.path === '/' || route.path === '/curriculo' || route.path === '/mapa-do-site';
    const body =
      `<main><h1>${escapeHtml(route.title.replace(/ \| EstudIAr$/, ''))}</h1>` +
      `<p>${escapeHtml(route.description)}</p>` +
      (showWeeks ? weekListHtml(phases, weeks) : '') +
      '</main>';
    return {
      status: 200,
      html: applyMeta(template, siteUrl, {
        title: route.title,
        description: route.description,
        canonicalPath: route.path,
        bodyHtml: body,
        noindex: route.noindex,
        jsonLd: showWeeks ? courseJsonLd(siteUrl, weeks) : undefined,
      }),
    };
  }

  return {
    status: 404,
    html: applyMeta(template, siteUrl, {
      title: 'Página não encontrada | EstudIAr',
      description: 'Esta página não existe. Veja o currículo das 32 semanas.',
      canonicalPath: '/',
      noindex: true,
      bodyHtml:
        '<main><h1>Página não encontrada</h1><p><a href="/">Voltar ao início</a> · <a href="/curriculo">Currículo</a></p></main>',
    }),
  };
}
