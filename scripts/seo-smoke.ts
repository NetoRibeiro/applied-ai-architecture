/**
 * Teste rápido do SEO nas duas línguas: `npx tsx scripts/seo-smoke.ts`.
 * Mostra status, <html lang>, título e hreflang de algumas rotas.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderRoute, sitemapXml } from '../seo.js';
import { CURRICULUM } from '../curriculum.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function read(rel: string): Promise<string> {
  try {
    return await fs.readFile(path.join(ROOT, rel), 'utf-8');
  } catch {
    return fs.readFile(path.join(ROOT, rel.replace(/\.es(\.[a-z]+)$/i, '$1')), 'utf-8');
  }
}

const template =
  '<html lang="pt-BR"><head><title>x</title></head><body><div id="root"></div></body></html>';
const paths = process.argv.slice(2);
for (const p of paths.length ? paths : ['/', '/es', '/es/semana/03', '/curriculo', '/es/privacidad', '/es/privacidade', '/xyz']) {
  const r = await renderRoute({ pathname: p, template, readContent: read, siteUrl: 'https://x', curriculum: CURRICULUM });
  console.log(
    p,
    r.status,
    r.html.match(/<html lang="[^"]+">/)?.[0],
    r.html.match(/<title>[^<]+/)?.[0],
    (r.html.match(/hreflang="[^"]+" href="[^"]+"/g) ?? []).join(' '),
  );
}
const sm = sitemapXml('https://x', CURRICULUM);
console.log(sm.split('<url>').length - 1, 'urls no sitemap');
