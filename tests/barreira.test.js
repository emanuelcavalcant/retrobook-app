// Barreira contra scripts: o _headers conhece todos os códigos do site, e os avisos guardam só a regra e o site barrado. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost } from '../functions/api/csp.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('todo <script> e onerror="" do site está liberado no _headers', () => {
  const page = read('index.html'), rules = read('_headers'), all = page + readdirSync(new URL('../assets/js/', import.meta.url)).filter(f => f.startsWith('app-')).map(f => read(`assets/js/${f}`)).join('\n');
  const codes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g), ...all.matchAll(/\bon(?:error|load|click)="([^"]*)"/g)].map(m => m[1].replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&'));
  assert.ok(codes.length > 5);
  for (const c of new Set(codes)) { const h = `'sha256-${createHash('sha256').update(c).digest('base64')}'`; assert.ok(rules.includes(h), `falta no _headers: ${h} (${c.trim().slice(0, 60)})`); }
});

test('avisos: um por regra e site, uma gravação por dia, sem endereço completo, lixo ignorado', async () => {
  const db = new DatabaseSync(':memory:'), stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a) }), env = { DB: { prepare: s => stmt(s) } };
  const send = body => onRequestPost({ env, request: new Request('http://localhost/api/csp', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify({ 'csp-report': body }) }) });
  for (let i = 0; i < 3; i++) await send({ 'effective-directive': 'script-src-elem', 'blocked-uri': 'https://mau.example/x.js?quem=ana', 'document-uri': 'https://site/@ana' });
  await send({ 'violated-directive': 'script-src-attr', 'blocked-uri': 'inline' });
  for (const lixo of ['oi', '{}', 'null']) assert.equal((await send(lixo)).status, 204);
  await send({ 'effective-directive': '<b>', 'blocked-uri': 'x y' });
  const rows = db.prepare('SELECT rule, blocked, days FROM csp_reports ORDER BY blocked').all().map(r => ({ ...r }));
  assert.deepEqual(rows, [{ rule: 'script-src-attr', blocked: 'inline', days: 1 }, { rule: 'script-src-elem', blocked: 'mau.example', days: 1 }]);
  for (let i = 0; i < 300; i++) await send({ 'effective-directive': 'img-src', 'blocked-uri': `https://s${i}.example/` });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM csp_reports').get().n, 200);
});
