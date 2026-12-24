// Leituras feitas sem internet: contam no dia certo, uma vez só, e não passam por cima de uma atualização mais nova. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256, whenOf } from '../functions/_auth.js';
import { onRequestPut, today } from '../functions/api/books.js';
import { onRequestPost } from '../functions/api/focus.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const H = 36e5, DIA = 24 * H, dia = ago => today(new Date(Date.now() - ago));

async function banco() {
  const db = new DatabaseSync(':memory:'); db.exec(read('db/schema.sql'));
  db.prepare("INSERT INTO users (id, google_sub, email, name, created_at, last_login_at) VALUES (1, 'a', 'a@x', 'Ana', 0, 0)").run();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, 1, ?, 0)').run(await sha256('t'), Date.now() + DIA);
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s) } };
  const send = (fn, body) => fn({ env, request: new Request('http://localhost/', { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: 'rb_session=t' }, body: JSON.stringify(body) }) }).then(async r => { const j = await r.json(); assert.equal(r.status, 200, j.error); return j; });
  return { all: q => db.prepare(q).all().map(r => ({ ...r })), page: (currentPage, ago) => send(onRequestPut, { bookKey: 'duna', pages: 600, currentPage, ...(ago && { ago }) }), foco: b => send(onRequestPost, { bookKey: 'duna', seconds: 600, pages: 10, ...b }), db };
}

test('duas leituras do mesmo livro, enviadas depois: entram as duas, cada uma no seu dia', async () => {
  const b = await banco(); await b.page(100, 3 * DIA);
  assert.equal((await b.page(130, 2 * DIA)).counted, 30);
  assert.equal((await b.page(150, DIA)).counted, 20);
  assert.deepEqual(b.all('SELECT day, pages FROM reading_days ORDER BY day'), [{ day: dia(3 * DIA), pages: 0 }, { day: dia(2 * DIA), pages: 30 }, { day: dia(DIA), pages: 20 }]);
  assert.deepEqual(b.all('SELECT current_page AS p FROM book_edits'), [{ p: 150 }]);
});
test('enviar a fila de novo não soma nada', async () => {
  const b = await banco(); await b.page(100, 3 * DIA);
  for (let i = 0; i < 2; i++) { await b.page(130, 2 * DIA - i); await b.page(150, DIA - i); }
  assert.deepEqual(b.all('SELECT pages FROM reading_days ORDER BY day').map(r => r.pages), [0, 30, 20]);
  assert.deepEqual(b.all('SELECT current_page AS p FROM book_edits'), [{ p: 150 }]);
});
test('outro aparelho atualizou depois: a página dele fica, e o dia sem internet conta como lido', async () => {
  const b = await banco(); await b.page(100, 3 * DIA); await b.page(300);
  const r = await b.page(130, DIA);
  assert.deepEqual([r.counted, r.book.currentPage], [0, 300]);
  assert.deepEqual(b.all(`SELECT pages FROM reading_days WHERE day = '${dia(DIA)}'`), [{ pages: 0 }]);
});
test('Foco: a mesma sessão enviada duas vezes entra uma vez, no dia em que aconteceu', async () => {
  const b = await banco(), at = Date.now() - DIA;
  await b.foco({ at }); await b.foco({ at, ago: DIA }); await b.foco({ at: at + 5, ago: DIA });
  assert.equal(b.all('SELECT id FROM focus_sessions').length, 2);
  const c = await banco(); await c.foco({ at, ago: DIA }); assert.deepEqual(c.all('SELECT day FROM focus_sessions'), [{ day: dia(DIA) }]);
});
test('ago inválido, do futuro ou velho demais', () => {
  for (const ago of [undefined, -5, 'x', 1.5]) assert.ok(Math.abs(whenOf({ ago }) - Date.now()) < 1000);
  assert.ok(Math.abs(whenOf({ ago: 400 * DIA }) - (Date.now() - 30 * DIA)) < 1000);
});
test('o sw.js guarda os mesmos scripts da página e nunca mexe em /api', () => {
  const sw = read('sw.js'), page = [...read('index.html').matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1]);
  const nums = sw.match(/\.\.\.\[([\d, ]+)\]/)[1].split(',').map(n => `/assets/js/app-${n.trim()}.js`);
  assert.deepEqual(nums, page); assert.match(sw, /startsWith\('\/api\/'\)\) return;/);
});
