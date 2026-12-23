import express, { type Request } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildEpubBuffer,
  buildExportBundle,
  buildExportFilename,
} from './export-builder.js';
import { renderRoute, robotsTxt, sitemapXml } from './seo.js';
import { CURRICULUM, TODO_MARKERS } from './curriculum.js';
import { isLang, localizedFile, type Lang } from './src/i18n/routes.js';
import type { ExportScope, NotebookCell, SearchHit, WeekDetail } from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname;
// Endereço público usado no sitemap, no canonical e no Open Graph.
const SITE_URL = (process.env.SITE_URL || 'https://www.estudiar.cloud').replace(/\/+$/, '');
function langOf(req: Request): Lang {
  const raw = String(req.query.lang ?? '');
  return isLang(raw) ? raw : 'pt';
}

const MSG = {
  pt: {
    invalidWeek: 'Semana inválida. Escolha entre 0 e 32.',
    weekNotFound: 'Semana não encontrada.',
    weekLoadFailed: 'Não foi possível carregar os arquivos desta semana.',
    templatesFailed: 'Erro ao carregar templates.',
    invalidScope: 'Escopo inválido. Use week, phase ou full.',
    invalidPhase: 'Fase inválida. Escolha entre 1 e 7.',
    exportFailed: 'Não foi possível gerar o conteúdo para exportação.',
    epubFailed: 'Não foi possível gerar o arquivo EPUB.',
  },
  es: {
    invalidWeek: 'Semana no válida. Elige entre 0 y 32.',
    weekNotFound: 'Semana no encontrada.',
    weekLoadFailed: 'No fue posible cargar los archivos de esta semana.',
    templatesFailed: 'Error al cargar las plantillas.',
    invalidScope: 'Alcance no válido. Usa week, phase o full.',
    invalidPhase: 'Fase no válida. Elige entre 1 y 7.',
    exportFailed: 'No fue posible generar el contenido para exportar.',
    epubFailed: 'No fue posible generar el archivo EPUB.',
  },
} satisfies Record<Lang, Record<string, string>>;

/**
 * Lê um arquivo de conteúdo. Se a versão em espanhol (`x.es.md`) ainda não
 * existir, devolve a original em português.
 */
async function readContent(relativePath: string): Promise<string> {
  try {
    return await fs.readFile(path.join(ROOT_DIR, relativePath), 'utf-8');
  } catch (error) {
    const fallback = relativePath.replace(/\.es(\.[a-z]+)$/i, '$1');
    if (fallback === relativePath) throw error;
    return fs.readFile(path.join(ROOT_DIR, fallback), 'utf-8');
  }
}

async function parseNotebook(relativePath: string): Promise<NotebookCell[]> {
  const raw = await readContent(relativePath);
  const parsed = JSON.parse(raw) as {
    cells?: Array<{
      id?: string;
      cell_type?: string;
      source?: string[] | string;
    }>;
  };
  const cells = parsed.cells ?? [];
  return cells.map((cell, index) => {
    const sourceText = Array.isArray(cell.source)
      ? cell.source.join('')
      : cell.source ?? '';
    const cellType = cell.cell_type === 'code' ? 'code' : 'markdown';
    return {
      id: cell.id ?? `cell-${index}`,
      cellType,
      source: sourceText,
      hasTodo: TODO_MARKERS.some((m) => sourceText.includes(m)),
    };
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.disable('x-powered-by');

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(robotsTxt(SITE_URL));
  });

  app.get('/sitemap.xml', (_req, res) => {
    res.type('application/xml').send(sitemapXml(SITE_URL, CURRICULUM));
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/public-config', async (_req, res) => {
    const cleanEnv = (val?: string) => (val ?? '').trim().replace(/^['"]|['"]$/g, '');
    const normalizeAuthDomain = (val: string) =>
      cleanEnv(val).replace(/^https?:\/\//i, '').replace(/\/+$/, '');

    // Só a config pública do Firebase. Quem é admin fica no Firestore
    // (users/{uid}.role), nunca neste endpoint.
    let firebase: Record<string, string> | null = null;

    if (process.env.FIREBASE_CONFIG_JSON) {
      try {
        const parsed = JSON.parse(cleanEnv(process.env.FIREBASE_CONFIG_JSON)) as Record<
          string,
          string
        >;
        if (parsed.apiKey && parsed.projectId && parsed.appId) {
          firebase = {
            ...parsed,
            apiKey: cleanEnv(parsed.apiKey),
            projectId: cleanEnv(parsed.projectId),
            appId: cleanEnv(parsed.appId),
            authDomain: normalizeAuthDomain(
              parsed.authDomain || `${cleanEnv(parsed.projectId)}.firebaseapp.com`,
            ),
            firestoreDatabaseId: cleanEnv(parsed.firestoreDatabaseId) || '(default)',
          };
        }
      } catch {
        // invalid FIREBASE_CONFIG_JSON env var
      }
    }

    if (
      !firebase &&
      process.env.FIREBASE_API_KEY &&
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_APP_ID
    ) {
      const projectId = cleanEnv(process.env.FIREBASE_PROJECT_ID);
      firebase = {
        apiKey: cleanEnv(process.env.FIREBASE_API_KEY),
        authDomain: normalizeAuthDomain(
          process.env.FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
        ),
        projectId,
        storageBucket:
          cleanEnv(process.env.FIREBASE_STORAGE_BUCKET) || `${projectId}.firebasestorage.app`,
        messagingSenderId: cleanEnv(process.env.FIREBASE_MESSAGING_SENDER_ID),
        appId: cleanEnv(process.env.FIREBASE_APP_ID),
        firestoreDatabaseId: cleanEnv(process.env.FIREBASE_DATABASE_ID) || '(default)',
      };
    }

    if (!firebase) {
      try {
        const rawConfig = await fs.readFile(
          path.join(ROOT_DIR, 'firebase-applet-config.json'),
          'utf-8',
        );
        const parsed = JSON.parse(rawConfig) as Record<string, string>;
        if (parsed.apiKey && parsed.projectId && parsed.appId) {
          firebase = parsed;
        }
      } catch {
        // firebase-applet-config.json not present in container
      }
    }

    res.json({ firebase });
  });

  app.get('/api/curriculum', (req, res) => {
    res.json(CURRICULUM[langOf(req)]);
  });

  app.get('/api/week/:num', async (req, res) => {
    const lang = langOf(req);
    const num = Number.parseInt(req.params.num, 10);
    if (!Number.isInteger(num) || num < 0 || num > 32) {
      res.status(400).json({ error: MSG[lang].invalidWeek });
      return;
    }

    const meta = CURRICULUM[lang].weeks.find((w) => w.week === num);
    if (!meta) {
      res.status(404).json({ error: MSG[lang].weekNotFound });
      return;
    }

    try {
      const [conceptMarkdown, exerciseCells, gabaritoCells] = await Promise.all([
        readContent(meta.conceptRelativePath),
        parseNotebook(meta.exerciseRelativePath),
        parseNotebook(meta.gabaritoRelativePath),
      ]);

      const payload: WeekDetail = {
        ...meta,
        conceptMarkdown,
        exerciseCells,
        gabaritoCells,
      };
      res.json(payload);
    } catch (error) {
      console.error(`Failed loading week ${num}:`, error);
      res.status(500).json({ error: MSG[lang].weekLoadFailed });
    }
  });

  app.get('/api/templates', async (req, res) => {
    const lang = langOf(req);
    try {
      const [adrTemplate, rfcTemplate, logbookTemplate] = await Promise.all([
        readContent(
          localizedFile('07-Phase-7-Governance-and-Scale/docs/templates/ADR-template.md', lang),
        ),
        readContent(
          localizedFile('07-Phase-7-Governance-and-Scale/docs/templates/RFC-template.md', lang),
        ),
        readContent(localizedFile('LOGBOOK.md', lang)),
      ]);
      res.json({ adrTemplate, rfcTemplate, logbookTemplate });
    } catch (error) {
      console.error('Failed loading templates:', error);
      res.status(500).json({ error: MSG[lang].templatesFailed });
    }
  });

  app.get('/api/search', async (req, res) => {
    const lang = langOf(req);
    const query = String(req.query.q ?? '').trim();
    if (query.length < 2) {
      res.json({ hits: [] });
      return;
    }

    const qLower = query.toLowerCase();
    const hits: SearchHit[] = [];

    await Promise.all(
      CURRICULUM[lang].weeks.map(async (meta) => {
        try {
          const text = await readContent(meta.conceptRelativePath);
          const lower = text.toLowerCase();
          const titleMatch = meta.title.toLowerCase().includes(qLower);
          const idx = lower.indexOf(qLower);

          if (idx === -1 && !titleMatch) return;

          let matchCount = titleMatch ? 1 : 0;
          let pos = 0;
          while ((pos = lower.indexOf(qLower, pos)) !== -1) {
            matchCount += 1;
            pos += qLower.length;
          }

          const start = Math.max(0, (idx === -1 ? 0 : idx) - 70);
          const end = Math.min(text.length, (idx === -1 ? 140 : idx + qLower.length + 110));
          const rawSnippet = text
            .slice(start, end)
            .replace(/[#>*`\n]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

          hits.push({
            week: meta.week,
            title: meta.title,
            phase: meta.phase,
            phaseTitle: meta.phaseTitle,
            snippet: (start > 0 ? '…' : '') + rawSnippet + (end < text.length ? '…' : ''),
            matchCount,
          });
        } catch {
          // skip unreadable file
        }
      }),
    );

    hits.sort((a, b) => b.matchCount - a.matchCount || a.week - b.week);
    res.json({ hits: hits.slice(0, 12) });
  });

  function parseExportParams(query: Record<string, unknown>, lang: Lang): {
    scope: ExportScope;
    phase: number;
    week: number;
    includeNotebooks: boolean;
  } | { error: string } {
    const rawScope = String(query.scope ?? 'full').trim();
    if (rawScope !== 'week' && rawScope !== 'phase' && rawScope !== 'full') {
      return { error: MSG[lang].invalidScope };
    }
    const phase = Number.parseInt(String(query.phase ?? '1'), 10);
    if (rawScope === 'phase' && (!Number.isInteger(phase) || phase < 0 || phase > 7)) {
      return { error: MSG[lang].invalidPhase };
    }
    const week = Number.parseInt(String(query.week ?? '1'), 10);
    if (rawScope === 'week' && (!Number.isInteger(week) || week < 0 || week > 32)) {
      return { error: MSG[lang].invalidWeek };
    }
    const includeNotebooks = String(query.includeNotebooks ?? 'true') !== 'false';
    return {
      scope: rawScope,
      phase: Number.isInteger(phase) ? phase : 1,
      week: Number.isInteger(week) ? week : 1,
      includeNotebooks,
    };
  }

  app.get('/api/export/bundle', async (req, res) => {
    const lang = langOf(req);
    const parsed = parseExportParams(req.query as Record<string, unknown>, lang);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const bundle = await buildExportBundle(
        CURRICULUM[lang],
        readContent,
        parseNotebook,
        { ...parsed, lang },
      );
      res.json(bundle);
    } catch (error) {
      console.error('Failed building export bundle:', error);
      res.status(500).json({ error: MSG[lang].exportFailed });
    }
  });

  app.get('/api/export/epub', async (req, res) => {
    const lang = langOf(req);
    const parsed = parseExportParams(req.query as Record<string, unknown>, lang);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const bundle = await buildExportBundle(
        CURRICULUM[lang],
        readContent,
        parseNotebook,
        { ...parsed, lang },
      );
      const epubBuffer = await buildEpubBuffer(bundle);
      const filename = buildExportFilename(
        parsed.scope,
        'epub',
        parsed.phase,
        parsed.week,
        lang,
      );
      res.setHeader('Content-Type', 'application/epub+zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(epubBuffer);
    } catch (error) {
      console.error('Failed generating EPUB export:', error);
      res.status(500).json({ error: MSG[lang].epubFailed });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');
    // index: false — a raiz "/" também passa pelo renderRoute (meta e conteúdo).
    app.use(express.static(distDir, { index: false }));
    app.use(async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/')) {
        next();
        return;
      }
      // Arquivo com extensão que não existe (ex.: /foo.png): 404 simples.
      if (path.extname(req.path)) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      try {
        const { status, html } = await renderRoute({
          pathname: req.path,
          template,
          readContent,
          siteUrl: SITE_URL,
          curriculum: CURRICULUM,
        });
        res.status(status).type('html').send(html);
      } catch {
        res.status(200).type('html').send(template);
      }
    });
  }

  const port = Number.parseInt(process.env.PORT ?? '3000', 10);
  app.listen(port, '0.0.0.0', () => {
    console.log(`AI Architect Foundations workbench listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
