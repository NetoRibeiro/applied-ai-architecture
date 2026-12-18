import path from 'node:path';
import JSZip from 'jszip';
import { marked } from 'marked';
import { HTML_LANG, type Lang } from './src/i18n/routes.js';
import type {
  ExportBundlePayload,
  ExportChapter,
  ExportScope,
  NotebookCell,
  PhaseInfo,
  WeekMeta,
} from './src/types.js';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Textos do livro exportado (PDF/EPUB) nas duas línguas. */
const BOOK = {
  pt: {
    title: 'Do Analista ou Cientista de Dados ao Arquiteto de IA com Google Colab',
    readingHeaderMarker: 'Leitura de conceito',
    prevWeekPrefix: '[← Semana',
    planPrefix: '[Plano de Estudo',
    practiceHeading: '## Prática da semana',
    exercises: 'Exercícios',
    gabarito: 'Gabarito',
    opensInColab: '(abre no Google Colab)',
    gabaritoAppendixRef: (pad: string) =>
      `; o código resolvido e o teste prático de entrevista também estão no [apêndice](#gabarito-${pad}).`,
    gabaritoTitle: (pad: string, title: string) => `Gabarito da Semana ${pad} — ${title}`,
    gabaritoIntro: (first: string, file: string, url: string, pad: string) =>
      `*${first}*. Notebook original: [\`${file}\`](${url}). Leitura de conceito: [Semana ${pad}](#semana-${pad}).`,
    weekLabel: (pad: string) => `Semana ${pad}`,
    weekTitle: (pad: string, title: string) => `Semana ${pad} — ${title}`,
    phaseLabel: (id: number) => `Fase ${id}`,
    howToUse: 'Como usar este material',
    introFull:
      'Este volume reúne o conteúdo completo da trilha **Enterprise AI Architect — Foundations**: **32 semanas** organizadas em **7 fases**, cobrindo desde fundamentos matemáticos e pipelines clássicos até Deep Learning, RAG avançado, Fine-Tuning (PEFT/QLoRA/DPO), MLOps, Causal Inference e Governança em escala.',
    introPhase: (p: PhaseInfo) =>
      `Este volume reúne as leituras de conceito da **Fase ${p.id} — ${p.title}** (${p.weeksRange}), parte da trilha *Enterprise AI Architect — Foundations*.`,
    introWeek: (w: WeekMeta) =>
      `Este caderno reúne o estudo completo da **Semana ${pad2(w.week)} — ${w.title}** (Fase ${w.phase}: ${w.phaseTitle}), incluindo leitura conceitual, perguntas de autoavaliação, simulação de entrevista técnica e entregável prático.`,
    languageNote:
      'O texto é em português, mantendo termos técnicos, nomes de funções e bibliotecas em inglês — exatamente como aparecem em papers, documentações oficiais e entrevistas técnicas.',
    roadmapHeading: '## Roteiro incluído nesta edição',
    roadmapHeader: '| Semana | Fase | Tema | Ambiente |',
    structureHeading: '## Estrutura de cada capítulo',
    structureText:
      'Cada semana segue um ciclo consistente: objetivo, relevância para um AI Architect, conceitos centrais, erros comuns, referências recomendadas, perguntas de autoavaliação, perguntas de entrevistador técnico e entregável.',
    appendixNote:
      'Ao final do material, o **Apêndice de Notebooks & Gabaritos** traz o código resolvido e os **Testes Práticos de Entrevista (Live Coding)** de cada semana selecionada.',
    repoNote: 'Repositório oficial aberto (Apache 2.0): <https://github.com/NetoRibeiro/applied-ai-architecture>.',
    coverKicker: 'ENTERPRISE AI ARCHITECT · TRILHA DE 32 SEMANAS',
    invalidWeek: 'Semana inválida para exportação',
    invalidPhase: 'Fase inválida para exportação',
    fullScope: 'Edição Completa · Fases 1 a 7',
    fullRange: 'Semanas 1 a 32',
    fullSubtitle: 'Trilha Completa de Arquitetura de IA Aplicada',
    appendixTitle: 'Apêndice: Notebooks & Gabaritos',
    appendixText:
      'O código resolvido de cada semana (incluindo os **Testes Práticos de Entrevista / Live Coding**), para conferir **depois** de tentar o notebook de exercícios. Os gráficos e saídas completas aparecem quando você executa o notebook no Google Colab.',
    cover: 'Capa',
    toc: 'Sumário',
    fileWeek: 'semana',
    filePhase: 'fase',
    fileFull: 'completo-32-semanas',
  },
  es: {
    title: 'Del Analista o Científico de Datos al Arquitecto de IA con Google Colab',
    readingHeaderMarker: 'Lectura de conceptos',
    prevWeekPrefix: '[← Semana',
    planPrefix: '[Plan de estudio',
    practiceHeading: '## Práctica de la semana',
    exercises: 'Ejercicios',
    gabarito: 'Solucionario',
    opensInColab: '(se abre en Google Colab)',
    gabaritoAppendixRef: (pad: string) =>
      `; el código resuelto y la prueba práctica de entrevista también están en el [apéndice](#gabarito-${pad}).`,
    gabaritoTitle: (pad: string, title: string) => `Solucionario de la Semana ${pad} — ${title}`,
    gabaritoIntro: (first: string, file: string, url: string, pad: string) =>
      `*${first}*. Notebook original: [\`${file}\`](${url}). Lectura de conceptos: [Semana ${pad}](#semana-${pad}).`,
    weekLabel: (pad: string) => `Semana ${pad}`,
    weekTitle: (pad: string, title: string) => `Semana ${pad} — ${title}`,
    phaseLabel: (id: number) => `Fase ${id}`,
    howToUse: 'Cómo usar este material',
    introFull:
      'Este volumen reúne el contenido completo de la ruta **Enterprise AI Architect — Foundations**: **32 semanas** organizadas en **7 fases**, desde los fundamentos matemáticos y los pipelines clásicos hasta Deep Learning, RAG avanzado, Fine-Tuning (PEFT/QLoRA/DPO), MLOps, Causal Inference y Gobernanza a escala.',
    introPhase: (p: PhaseInfo) =>
      `Este volumen reúne las lecturas de conceptos de la **Fase ${p.id} — ${p.title}** (${p.weeksRange}), parte de la ruta *Enterprise AI Architect — Foundations*.`,
    introWeek: (w: WeekMeta) =>
      `Este cuaderno reúne el estudio completo de la **Semana ${pad2(w.week)} — ${w.title}** (Fase ${w.phase}: ${w.phaseTitle}), con la lectura de conceptos, preguntas de autoevaluación, simulación de entrevista técnica y entregable práctico.`,
    languageNote:
      'El texto está en español y mantiene en inglés los términos técnicos y los nombres de funciones y bibliotecas, tal como aparecen en papers, documentación oficial y entrevistas técnicas.',
    roadmapHeading: '## Contenido de esta edición',
    roadmapHeader: '| Semana | Fase | Tema | Entorno |',
    structureHeading: '## Estructura de cada capítulo',
    structureText:
      'Cada semana sigue el mismo ciclo: objetivo, relevancia para un AI Architect, conceptos centrales, errores comunes, referencias recomendadas, preguntas de autoevaluación, preguntas del entrevistador técnico y entregable.',
    appendixNote:
      'Al final del material, el **Apéndice de Notebooks y Solucionarios** trae el código resuelto y las **Pruebas Prácticas de Entrevista (Live Coding)** de cada semana seleccionada.',
    repoNote: 'Repositorio oficial abierto (Apache 2.0): <https://github.com/NetoRibeiro/applied-ai-architecture>.',
    coverKicker: 'ENTERPRISE AI ARCHITECT · RUTA DE 32 SEMANAS',
    invalidWeek: 'Semana no válida para exportar',
    invalidPhase: 'Fase no válida para exportar',
    fullScope: 'Edición Completa · Fases 1 a 7',
    fullRange: 'Semanas 1 a 32',
    fullSubtitle: 'Ruta Completa de Arquitectura de IA Aplicada',
    appendixTitle: 'Apéndice: Notebooks y Solucionarios',
    appendixText:
      'El código resuelto de cada semana (incluidas las **Pruebas Prácticas de Entrevista / Live Coding**), para revisarlo **después** de intentar el notebook de ejercicios. Los gráficos y las salidas completas aparecen cuando ejecutas el notebook en Google Colab.',
    cover: 'Portada',
    toc: 'Índice',
    fileWeek: 'semana',
    filePhase: 'fase',
    fileFull: 'completo-32-semanas',
  },
};

const BOOK_AUTHOR = 'Neto Ribeiro';
const GITHUB_BLOB_BASE = 'https://github.com/NetoRibeiro/applied-ai-architecture/blob/main/';
const COLAB_BLOB_BASE =
  'https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/';

marked.setOptions({
  gfm: true,
  breaks: false,
});

export interface ExportOptions {
  scope: ExportScope;
  phase?: number;
  week?: number;
  includeNotebooks: boolean;
  lang: Lang;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripInvalidXmlChars(text: string): string {
  // Remove ASCII control characters forbidden in XML 1.0 (keep \t, \n, \r)
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
}

function htmlToXhtml(html: string): string {
  let out = stripInvalidXmlChars(html);
  // Ensure void HTML elements are self-closing for strict XHTML5 parsing in EPUB readers
  out = out.replace(/<(br|hr)\s*>/gi, '<$1 />');
  out = out.replace(/<(img|input|meta|link)([^>]*?)(?<!\/)>/gi, '<$1$2 />');
  // Escape any stray unescaped ampersands (not already a valid XML/HTML entity)
  out = out.replace(
    /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g,
    '&amp;',
  );
  // Replace common named HTML entities not built into strict XML if marked ever emits them
  out = out.replace(/&nbsp;/g, '&#160;').replace(/&mdash;/g, '&#8212;').replace(/&ndash;/g, '&#8211;');
  return out;
}

function rewriteRelativeLink(
  target: string,
  sourceRelPath: string,
  inBookReadingMap: Map<string, string>,
): string {
  if (/^(https?:|mailto:|#)/i.test(target)) {
    return target;
  }
  const hashIndex = target.indexOf('#');
  const rawPath = hashIndex >= 0 ? target.slice(0, hashIndex) : target;
  const frag = hashIndex >= 0 ? target.slice(hashIndex + 1) : '';

  const resolved = rawPath.startsWith('/')
    ? rawPath.replace(/^\/+/, '')
    : path.posix.normalize(path.posix.join(path.posix.dirname(sourceRelPath), rawPath));

  const internalAnchor = inBookReadingMap.get(resolved);
  if (internalAnchor) {
    return internalAnchor;
  }
  if (resolved.endsWith('.ipynb')) {
    return `${COLAB_BLOB_BASE}${resolved}`;
  }
  return `${GITHUB_BLOB_BASE}${resolved}${frag ? `#${frag}` : ''}`;
}

function fixMarkdownLinks(
  markdown: string,
  sourceRelPath: string,
  inBookReadingMap: Map<string, string>,
): string {
  const withoutBadges = markdown.replace(
    /\[!\[(Abrir (?:no|en) Colab)\]\([^)]*\)\]\(([^)]*)\)/g,
    '[$1]($2)',
  );
  return withoutBadges.replace(
    /(?<!!)\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_full, label: string, url: string) =>
      `[${label}](${rewriteRelativeLink(url, sourceRelPath, inBookReadingMap)})`,
  );
}

function cleanReadingMarkdown(
  rawMarkdown: string,
  meta: WeekMeta,
  inBookReadingMap: Map<string, string>,
  includeNotebooks: boolean,
  lang: Lang,
): string {
  const tx = BOOK[lang];
  const pad = String(meta.week).padStart(2, '0');
  const lines = rawMarkdown.split(/\r?\n/);
  const filtered: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.startsWith('**Fase ') && line.includes(tx.readingHeaderMarker)) {
      continue;
    }
    if (line.startsWith(tx.prevWeekPrefix) || line.startsWith(tx.planPrefix)) {
      continue;
    }
    filtered.push(line);
  }

  let text = filtered.join('\n');

  const exName = path.basename(meta.exerciseRelativePath);
  const gabName = path.basename(meta.gabaritoRelativePath);
  const gabaritoRef = includeNotebooks ? tx.gabaritoAppendixRef(pad) : '.';

  const practiceBullets =
    `- **${tx.exercises}:** [\`${exName}\`](${meta.colabExerciseUrl}) ${tx.opensInColab}\n` +
    `- **${tx.gabarito}:** [\`${gabName}\`](${meta.colabGabaritoUrl}) ${tx.opensInColab}${gabaritoRef}\n`;

  text = text.replace(
    /\| Notebook \| Abrir \|\r?\n\|---\|---\|\r?\n(?:\|.*\|\r?\n?)+/g,
    practiceBullets,
  );
  text = text.split(`\n---\n\n${tx.practiceHeading}`).join(`\n\n${tx.practiceHeading}`);

  return fixMarkdownLinks(text, meta.conceptRelativePath, inBookReadingMap);
}

function buildGabaritoMarkdown(
  meta: WeekMeta,
  cells: NotebookCell[],
  inBookReadingMap: Map<string, string>,
  lang: Lang,
): string {
  const tx = BOOK[lang];
  const pad = String(meta.week).padStart(2, '0');
  const firstHeading =
    cells[0]?.source
      .split(/\r?\n/)[0]
      ?.replace(/^#+\s*/, '')
      .replace(`Semana ${meta.week} — `, '')
      .trim() || meta.title;

  const gabName = path.basename(meta.gabaritoRelativePath);
  const parts: string[] = [
    `# ${tx.gabaritoTitle(pad, meta.title)}`,
    tx.gabaritoIntro(firstHeading, gabName, meta.colabGabaritoUrl, pad),
  ];

  for (const cell of cells.slice(1)) {
    const body = cell.source.trim();
    if (!body) continue;
    if (cell.cellType === 'code') {
      parts.push(`\`\`\`python\n${body}\n\`\`\``);
    } else {
      const normalized = body.replace(/^# /gm, '## ');
      parts.push(fixMarkdownLinks(normalized, meta.gabaritoRelativePath, inBookReadingMap));
    }
  }

  return parts.join('\n\n');
}

function buildIntroMarkdown(
  scope: ExportScope,
  selectedPhase: PhaseInfo | undefined,
  selectedWeeks: WeekMeta[],
  includeNotebooks: boolean,
  lang: Lang,
): string {
  const tx = BOOK[lang];
  const lines: string[] = [`# ${tx.howToUse}`];

  if (scope === 'full') {
    lines.push(tx.introFull);
  } else if (scope === 'phase' && selectedPhase) {
    lines.push(tx.introPhase(selectedPhase));
    lines.push(`${selectedPhase.subtitle}`);
  } else if (selectedWeeks[0]) {
    lines.push(tx.introWeek(selectedWeeks[0]));
  }

  lines.push(tx.languageNote);

  lines.push(tx.roadmapHeading);
  lines.push(tx.roadmapHeader);
  lines.push('|---|---|---|---|');
  for (const w of selectedWeeks) {
    lines.push(
      `| ${tx.weekLabel(pad2(w.week))} | ${tx.phaseLabel(w.phase)} | ${w.title} | ${w.environment} |`,
    );
  }

  lines.push(tx.structureHeading);
  lines.push(tx.structureText);

  if (includeNotebooks) {
    lines.push(tx.appendixNote);
  }

  lines.push(tx.repoNote);

  return lines.join('\n\n');
}

export function buildCoverSvg(bundle: {
  title: string;
  subtitle: string;
  scopeLabel: string;
  weeksRange: string;
  author: string;
  activeWeeks: number[];
  lang?: Lang;
}): string {
  const kicker = BOOK[bundle.lang ?? 'pt'].coverKicker;
  const activeSet = new Set(bundle.activeWeeks);

  // Wrap title nicely into <= 4 lines for 800x1280 SVG cover
  const words = bundle.title.split(' ');
  const titleLines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > 22 && current) {
      titleLines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) titleLines.push(current);

  const subWords = bundle.subtitle.split(' ');
  const subLines: string[] = [];
  let subCur = '';
  for (const word of subWords) {
    const candidate = subCur ? `${subCur} ${word}` : word;
    if (candidate.length > 34 && subCur) {
      subLines.push(subCur);
      subCur = word;
    } else {
      subCur = candidate;
    }
  }
  if (subCur) subLines.push(subCur);

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="80" y="${210 + idx * 66}" font-family="Georgia, 'Times New Roman', serif" font-size="52" fill="#F5F3EE">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  const ruleY = 210 + titleLines.length * 66 + 22;
  const scopeY = ruleY + 54;
  const subtitleStartY = scopeY + 46;

  const subSvg = subLines
    .map(
      (line, idx) =>
        `<text x="80" y="${subtitleStartY + idx * 44}" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="#F5F3EE">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  const gridSquares: string[] = [];
  const startX = 80;
  const startY = 900;
  const size = 34;
  const gap = 10;
  for (let i = 0; i < 32; i += 1) {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const x = startX + col * (size + gap);
    const y = startY + row * (size + gap);
    const isOn = activeSet.has(i + 1);
    gridSquares.push(
      `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${isOn ? '#FCA311' : 'none'}" stroke="${isOn ? '#FCA311' : '#3D5A80'}" stroke-width="2" />`,
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1280" width="800" height="1280">
  <rect width="800" height="1280" fill="#14213D" />
  <text x="80" y="130" font-family="sans-serif" font-size="18" font-weight="600" letter-spacing="3.5" fill="#FCA311">${escapeXml(kicker)}</text>
  ${titleSvg}
  <rect x="80" y="${ruleY}" width="144" height="6" fill="#FCA311" />
  <text x="80" y="${scopeY}" font-family="sans-serif" font-size="24" fill="#C9CFDB">${escapeXml(bundle.scopeLabel)} · ${escapeXml(bundle.weeksRange)}</text>
  ${subSvg}
  ${gridSquares.join('\n  ')}
  <text x="80" y="1145" font-family="sans-serif" font-size="22" letter-spacing="1.5" fill="#F5F3EE">${escapeXml(bundle.author)}</text>
</svg>`;
}

export async function buildExportBundle(
  curriculum: { phases: PhaseInfo[]; weeks: WeekMeta[] },
  readContent: (relativePath: string) => Promise<string>,
  parseNotebook: (relativePath: string) => Promise<NotebookCell[]>,
  options: ExportOptions,
): Promise<ExportBundlePayload> {
  const { phases, weeks: weeksMeta } = curriculum;
  const lang = options.lang;
  const tx = BOOK[lang];
  let selectedWeeks: WeekMeta[] = [];
  let selectedPhase: PhaseInfo | undefined;
  let subtitle = '';
  let scopeLabel = '';
  let weeksRange = '';

  if (options.scope === 'week') {
    const targetWeek = options.week ?? 1;
    const found = weeksMeta.find((w) => w.week === targetWeek);
    if (!found) {
      throw new Error(`${tx.invalidWeek}: ${targetWeek}`);
    }
    selectedWeeks = [found];
    selectedPhase = phases.find((p) => p.id === found.phase);
    const pad = String(found.week).padStart(2, '0');
    scopeLabel = `${tx.phaseLabel(found.phase)} — ${found.phaseTitle}`;
    weeksRange = tx.weekLabel(pad);
    subtitle = tx.weekTitle(pad, found.title);
  } else if (options.scope === 'phase') {
    const targetPhase = options.phase ?? 1;
    selectedPhase = phases.find((p) => p.id === targetPhase);
    if (!selectedPhase) {
      throw new Error(`${tx.invalidPhase}: ${targetPhase}`);
    }
    selectedWeeks = weeksMeta.filter((w) => w.phase === targetPhase);
    scopeLabel = tx.phaseLabel(selectedPhase.id);
    weeksRange = selectedPhase.weeksRange;
    subtitle = selectedPhase.title;
  } else {
    // A edição completa reúne as 32 semanas; a Fase 0 (opcional) sai por fase ou por semana.
    selectedWeeks = weeksMeta.filter((w) => !w.optional);
    scopeLabel = tx.fullScope;
    weeksRange = tx.fullRange;
    subtitle = tx.fullSubtitle;
  }

  const inBookReadingMap = new Map<string, string>();
  for (const w of selectedWeeks) {
    const pad = String(w.week).padStart(2, '0');
    inBookReadingMap.set(w.conceptRelativePath, `#semana-${pad}`);
  }

  const chapters: ExportChapter[] = [];

  const introMd = buildIntroMarkdown(
    options.scope,
    selectedPhase,
    selectedWeeks,
    options.includeNotebooks,
    lang,
  );
  chapters.push({
    id: 'apresentacao',
    title: tx.howToUse,
    kind: 'intro',
    html: await marked.parse(introMd),
  });

  for (const w of selectedWeeks) {
    const pad = String(w.week).padStart(2, '0');
    const rawConcept = await readContent(w.conceptRelativePath);
    const cleanedMd = cleanReadingMarkdown(
      rawConcept,
      w,
      inBookReadingMap,
      options.includeNotebooks,
      lang,
    );
    chapters.push({
      id: `semana-${pad}`,
      title: tx.weekTitle(pad, w.title),
      kind: 'reading',
      week: w.week,
      phase: w.phase,
      html: await marked.parse(cleanedMd),
    });
  }

  if (options.includeNotebooks) {
    const dividerMd = `# ${tx.appendixTitle}\n\n${tx.appendixText}`;

    chapters.push({
      id: 'apendice',
      title: tx.appendixTitle,
      kind: 'appendix-divider',
      html: await marked.parse(dividerMd),
    });

    for (const w of selectedWeeks) {
      const pad = String(w.week).padStart(2, '0');
      const cells = await parseNotebook(w.gabaritoRelativePath);
      const gabMd = buildGabaritoMarkdown(w, cells, inBookReadingMap, lang);
      chapters.push({
        id: `gabarito-${pad}`,
        title: tx.gabaritoTitle(pad, w.title),
        kind: 'gabarito',
        week: w.week,
        phase: w.phase,
        html: await marked.parse(gabMd),
      });
    }
  }

  return {
    scope: options.scope,
    lang,
    title: tx.title,
    subtitle,
    scopeLabel,
    weeksRange,
    author: BOOK_AUTHOR,
    activeWeeks: selectedWeeks.map((w) => w.week),
    includeNotebooks: options.includeNotebooks,
    generatedAt: new Date().toISOString(),
    chapters,
  };
}

const EPUB_CSS = `body {
  font-family: Georgia, Cambria, "Times New Roman", serif;
  line-height: 1.55;
  color: #1d1d1f;
  margin: 0;
  padding: 0 0.4em;
}
h1 {
  font-family: sans-serif;
  font-weight: 700;
  font-size: 1.55em;
  color: #0f172a;
  border-bottom: 2px solid #fca311;
  padding-bottom: 0.3em;
  margin-top: 0.6em;
  margin-bottom: 0.8em;
}
h2, h3 {
  font-family: sans-serif;
  color: #14213d;
  margin-top: 1.25em;
  margin-bottom: 0.45em;
}
blockquote {
  margin: 1em 0;
  padding: 0.6em 0.9em;
  background: #f4f6fa;
  border-left: 3px solid #3d5a80;
}
blockquote p { margin: 0; }
code {
  font-family: monospace;
  font-size: 0.88em;
  background: #f1f5f9;
  padding: 0.08em 0.25em;
}
pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: monospace;
  font-size: 0.78em;
  line-height: 1.4;
  background: #f7f6f2;
  padding: 0.65em 0.8em;
  border-left: 3px solid #d9d4c5;
}
pre code { background: transparent; padding: 0; font-size: 1em; }
table {
  border-collapse: collapse;
  width: 100%;
  font-size: 0.85em;
  margin: 1em 0;
}
th, td {
  border-bottom: 1px solid #cbd5e1;
  padding: 0.35em 0.45em;
  text-align: left;
  vertical-align: top;
}
th {
  font-family: sans-serif;
  border-bottom: 1.5px solid #14213d;
}
a { color: #1f4e8c; text-decoration: underline; }
hr { border: none; border-top: 1px solid #cbd5e1; margin: 1.2em 0; }
`;

function rewriteInternalEpubLinks(
  xhtml: string,
  chapterFileById: Map<string, string>,
): string {
  return xhtml.replace(/href="#([^"]+)"/g, (_m, anchor: string) => {
    const targetFile = chapterFileById.get(anchor);
    if (targetFile) {
      return `href="${targetFile}"`;
    }
    return `href="#${anchor}"`;
  });
}

function wrapXhtmlPage(title: string, bodyHtml: string, htmlLang: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${htmlLang}" lang="${htmlLang}">
<head>
  <meta charset="utf-8" />
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
${bodyHtml}
</body>
</html>
`;
}

export async function buildEpubBuffer(bundle: ExportBundlePayload): Promise<Buffer> {
  const lang: Lang = bundle.lang ?? 'pt';
  const tx = BOOK[lang];
  const htmlLang = HTML_LANG[lang];
  const zip = new JSZip();

  // EPUB spec requires 'mimetype' as the first file and uncompressed (STORE)
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml" />
  </rootfiles>
</container>
`,
  );

  const oebps = zip.folder('OEBPS')!;
  oebps.file('styles.css', EPUB_CSS);

  const coverSvg = buildCoverSvg(bundle);
  oebps.file('cover.svg', coverSvg);
  oebps.file(
    'cover.xhtml',
    wrapXhtmlPage(
      `${bundle.title} — ${tx.cover}`,
      `<div style="text-align:center;margin:0;padding:0;">
  <img src="cover.svg" alt="${escapeXml(bundle.title)}" style="max-width:100%;height:auto;" />
</div>`,
      htmlLang,
    ),
  );

  const chapterFiles: Array<{ id: string; href: string; title: string }> = [];
  const chapterFileById = new Map<string, string>();

  bundle.chapters.forEach((chapter, idx) => {
    const filename = `ch_${String(idx + 1).padStart(3, '0')}_${chapter.id}.xhtml`;
    chapterFiles.push({
      id: `ch_${idx + 1}`,
      href: filename,
      title: chapter.title,
    });
    chapterFileById.set(chapter.id, filename);
  });

  bundle.chapters.forEach((chapter, idx) => {
    const fileInfo = chapterFiles[idx];
    const xhtmlBody = rewriteInternalEpubLinks(htmlToXhtml(chapter.html), chapterFileById);
    oebps.file(fileInfo.href, wrapXhtmlPage(chapter.title, xhtmlBody, htmlLang));
  });

  const navItems = chapterFiles
    .map(
      (ch) =>
        `      <li><a href="${escapeXml(ch.href)}">${escapeXml(ch.title)}</a></li>`,
    )
    .join('\n');

  oebps.file(
    'nav.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${htmlLang}" lang="${htmlLang}">
<head>
  <meta charset="utf-8" />
  <title>${tx.toc}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>${tx.toc}</h1>
    <ol>
${navItems}
    </ol>
  </nav>
</body>
</html>
`,
  );

  const ncxPoints = chapterFiles
    .map(
      (ch, idx) => `    <navPoint id="navPoint-${idx + 1}" playOrder="${idx + 1}">
      <navLabel><text>${escapeXml(ch.title)}</text></navLabel>
      <content src="${escapeXml(ch.href)}" />
    </navPoint>`,
    )
    .join('\n');

  const bookUid = `urn:uuid:applied-ai-arch-${lang}-${bundle.scope}-${bundle.activeWeeks.join('-')}`;

  oebps.file(
    'toc.ncx',
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${escapeXml(bookUid)}" />
    <meta name="dtb:depth" content="1" />
    <meta name="dtb:totalPageCount" content="0" />
    <meta name="dtb:maxPageNumber" content="0" />
  </head>
  <docTitle><text>${escapeXml(bundle.title)}</text></docTitle>
  <navMap>
${ncxPoints}
  </navMap>
</ncx>
`,
  );

  const manifestItems = chapterFiles
    .map(
      (ch) =>
        `    <item id="${escapeXml(ch.id)}" href="${escapeXml(ch.href)}" media-type="application/xhtml+xml" />`,
    )
    .join('\n');

  const spineItems = chapterFiles
    .map((ch) => `    <itemref idref="${escapeXml(ch.id)}" />`)
    .join('\n');

  const modifiedTimestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const fullTitle = `${bundle.title} — ${bundle.subtitle}`;

  oebps.file(
    'content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="BookId" xml:lang="${htmlLang}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="BookId">${escapeXml(bookUid)}</dc:identifier>
    <dc:title>${escapeXml(fullTitle)}</dc:title>
    <dc:creator>${escapeXml(bundle.author)}</dc:creator>
    <dc:language>${htmlLang}</dc:language>
    <dc:rights>Apache License 2.0</dc:rights>
    <dc:description>${escapeXml(`${bundle.scopeLabel} (${bundle.weeksRange})`)}</dc:description>
    <meta property="dcterms:modified">${modifiedTimestamp}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml" />
    <item id="css" href="styles.css" media-type="text/css" />
    <item id="cover-img" href="cover.svg" media-type="image/svg+xml" properties="cover-image" />
    <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml" />
${manifestItems}
  </manifest>
  <spine toc="ncx">
    <itemref idref="cover" />
    <itemref idref="nav" />
${spineItems}
  </spine>
</package>
`,
  );

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export function buildExportFilename(
  scope: ExportScope,
  ext: 'epub' | 'pdf' | 'html',
  phase?: number,
  week?: number,
  lang: Lang = 'pt',
): string {
  const tx = BOOK[lang];
  const suffix = lang === 'pt' ? '' : `-${lang}`;
  if (scope === 'week') {
    const pad = String(week ?? 1).padStart(2, '0');
    return `applied-ai-architecture-${tx.fileWeek}-${pad}${suffix}.${ext}`;
  }
  if (scope === 'phase') {
    return `applied-ai-architecture-${tx.filePhase}-${phase ?? 1}${suffix}.${ext}`;
  }
  return `applied-ai-architecture-${tx.fileFull}${suffix}.${ext}`;
}
