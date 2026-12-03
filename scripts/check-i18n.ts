/**
 * Checks that the Spanish (.es) version of the content is complete and in sync:
 * `npx tsx scripts/check-i18n.ts` (or `npm run check:i18n`).
 *
 * Checks:
 *  1. every file that should have a translation has a `.es` file next to it;
 *  2. translations older than the original (by the last git commit, or mtime for uncommitted changes);
 *  3. `.es.ipynb` notebooks with the same cells as the original: same type and order,
 *     identical code apart from strings and comments, no outputs, and the same number
 *     of gaps `# [TU CÓDIGO AQUÍ]` / `# [SEU CÓDIGO AQUI]`;
 *  4. links in the Spanish notebook header pointing to `.es` files.
 *
 * Exit code 1 if it finds any problem (2 and 3 can be used in CI).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'book', '.venv', 'docs/superpowers']);

/** Files that must have a Spanish version. */
function isTranslatable(rel: string): boolean {
  const base = path.basename(rel);
  if (/\.es\.(md|ipynb)$/.test(base)) return false;
  if (['README.md', 'PLANO_DE_ESTUDO.md', 'LOGBOOK.md'].includes(rel)) return true;
  if (/^0\d-Phase-[^/]+\/README\.md$/.test(rel)) return true;
  if (/^Semana-\d{2}-Conceitos\.md$/.test(base)) return true;
  if (/^semana_\d{2}_(exercicio|gabarito)\.ipynb$/.test(base)) return true;
  if (/docs\/templates\/[^/]+\.md$/.test(rel)) return true;
  return false;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name) && !SKIP_DIRS.has(rel)) walk(rel, out);
    } else out.push(rel);
  }
  return out;
}

const esPath = (rel: string) => rel.replace(/\.(md|ipynb)$/, '.es.$1');

let dirty = new Set<string>();
try {
  dirty = new Set(
    execFileSync('git', ['status', '--porcelain', '-uall'], { cwd: ROOT, encoding: 'utf-8' })
      .split('\n')
      .filter(Boolean)
      .map((l) => l.slice(3).replace(/^"|"$/g, '')),
  );
} catch {
  /* sem git: usa só mtime */
}

function lastChange(rel: string): number {
  if (!dirty.has(rel)) {
    try {
      const t = execFileSync('git', ['log', '-1', '--format=%ct', '--', rel], { cwd: ROOT, encoding: 'utf-8' }).trim();
      if (t) return Number(t);
    } catch {
      /* cai no mtime */
    }
  }
  return Math.floor(fs.statSync(path.join(ROOT, rel)).mtimeMs / 1000);
}

/** Python code without strings, comments or whitespace, for comparing structure. */
function codeSkeleton(src: string): string {
  const lines = src.split('\n').filter((l) => !/^\s*[!%]/.test(l));
  const s = lines.join('\n');
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '#') {
      while (i < s.length && s[i] !== '\n') i++;
      continue;
    }
    // string literal, with optional prefix (f, r, b, rb, fr...)
    const m = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(s.slice(i, i + 5));
    if (m && (m[1] === '' || !/[A-Za-z0-9_]/.test(s[i - 1] ?? ''))) {
      const q = m[2];
      let j = i + m[0].length;
      while (j < s.length) {
        if (s[j] === '\\') { j += 2; continue; }
        if (s.startsWith(q, j)) { j += q.length; break; }
        if (q.length === 1 && s[j] === '\n') break;
        j++;
      }
      out += 'S';
      i = j;
      continue;
    }
    if (!/\s/.test(c)) out += c;
    i++;
  }
  return out;
}

type Cell = { cell_type: string; source: string | string[]; outputs?: unknown[] };
const text = (c: Cell) => (Array.isArray(c.source) ? c.source.join('') : c.source);
const gaps = (s: string) => (s.match(/#\s*\[(SEU CÓDIGO AQUI|TU CÓDIGO AQUÍ)\]/g) ?? []).length;

const missing: string[] = [];
const outdated: string[] = [];
const notebook: string[] = [];

for (const rel of walk('').filter(isTranslatable).sort()) {
  const es = esPath(rel);
  if (!fs.existsSync(path.join(ROOT, es))) {
    missing.push(rel);
    continue;
  }
  const diff = lastChange(rel) - lastChange(es);
  if (diff > 0) outdated.push(`${es} (original ${diff >= 3600 ? `${Math.round(diff / 3600)} h` : `${Math.max(1, Math.round(diff / 60))} min`} mais novo)`);

  if (!rel.endsWith('.ipynb')) continue;
  const a: Cell[] = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf-8')).cells;
  const b: Cell[] = JSON.parse(fs.readFileSync(path.join(ROOT, es), 'utf-8')).cells;
  if (a.length !== b.length) {
    notebook.push(`${es}: ${b.length} células, original tem ${a.length}`);
    continue;
  }
  a.forEach((ca, i) => {
    const cb = b[i];
    if (ca.cell_type !== cb.cell_type) notebook.push(`${es} célula ${i}: tipo ${cb.cell_type} ≠ ${ca.cell_type}`);
    else if (ca.cell_type === 'code') {
      if (codeSkeleton(text(ca)) !== codeSkeleton(text(cb))) notebook.push(`${es} célula ${i}: código diferente do original`);
      if (cb.outputs?.length) notebook.push(`${es} célula ${i}: tem outputs`);
    }
    if (gaps(text(ca)) !== gaps(text(cb))) notebook.push(`${es} célula ${i}: ${gaps(text(cb))} lacunas, original tem ${gaps(text(ca))}`);
  });
  const header = text(b[0] ?? { cell_type: 'markdown', source: '' });
  for (const [, url] of header.matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
    if (!url.includes('colab-badge') && /\.(md|ipynb)$/.test(url) && !/\.es\.(md|ipynb)$/.test(url))
      notebook.push(`${es}: link do cabeçalho aponta para o original (${url})`);
  }
}

const section = (title: string, items: string[]) => {
  console.log(`\n${title}: ${items.length}`);
  for (const it of items) console.log(`  - ${it}`);
};
section('Sem versão .es', missing);
section('Tradução possivelmente desatualizada', outdated);
section('Notebooks fora de sincronia', notebook);
const total = missing.length + outdated.length + notebook.length;
console.log(total ? `\n${total} problema(s).` : '\nTudo em dia.');
process.exit(total ? 1 : 0);
