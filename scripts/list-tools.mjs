#!/usr/bin/env node
/**
 * Tool index (`npm run index`): list every tool under tools/ and cross-check
 * whether it is linked from the homepage index.html.
 * Zero dependencies, for contributors.
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS = join(ROOT, 'tools');

function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '(no <title>)';
}

const names = readdirSync(TOOLS)
  .filter((n) => { try { return statSync(join(TOOLS, n)).isDirectory(); } catch (e) { return false; } })
  .sort();

const indexHtml = existsSync(join(ROOT, 'index.html')) ? readFileSync(join(ROOT, 'index.html'), 'utf8') : '';

const rows = names.map((n) => {
  const file = join(TOOLS, n, 'index.html');
  const has = existsSync(file);
  return {
    name: n,
    has,
    listed: indexHtml.includes('tools/' + n + '/'),
    title: has ? titleOf(readFileSync(file, 'utf8')) : '(missing index.html)',
  };
});

const w = rows.reduce((m, r) => Math.max(m, r.name.length), 4);
console.log(rows.length + ' tools in tools/\n');
for (const r of rows) {
  console.log(r.name.padEnd(w) + '  ' + (r.has ? 'ok     ' : 'MISSING') + '  ' + (r.listed ? 'linked  ' : 'unlinked') + '  ' + r.title);
}

const unlinked = rows.filter((r) => !r.listed).map((r) => r.name);
const broken = rows.filter((r) => !r.has).map((r) => r.name);
if (unlinked.length) console.log('\n[warn] not linked from index.html: ' + unlinked.join(', '));
else console.log('\n[ok] every tool is linked from index.html');
if (broken.length) console.log('[warn] missing index.html: ' + broken.join(', '));
