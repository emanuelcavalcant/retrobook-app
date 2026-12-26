// Arquivo da extensão do Skoob: comentários do histórico e citações viram posts com a data original, uma vez só. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
import { sha256 } from '../functions/_auth.js';
import { planSkoob, onRequestPost } from '../functions/api/skoob.js';
import { planImport } from '../functions/api/reviews.js';
import { clearReading } from '../functions/api/clear.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), now = Date.parse('2026-12-26T09:00:00-03:00');
const it = (id, x = {}) => ({ id, kind: 'talk', title: 'Duna', author: 'Frank Herbert', page: 70, body: 'Que começo', date: '2026-12-20', ...x });

test('comentário leva a página, citação não, e o que está incompleto fica de fora', () => {
  const p = planSkoob([it('a'), it('b', { kind: 'citation' }), it('c', { date: '' }), it('d', { body: ' ' }), it('a'), it('e', { date: '2026-12-26' })], now);
  assert.deepEqual(p.map(r => [r.id, r.extra]), [['a', { page: 70, imported: 1, skoob: 'a' }], ['b', { cite: 1, page: null, imported: 1, skoob: 'b' }], ['e', { page: 70, imported: 1, skoob: 'e' }]]);
  assert.equal(p[2].at, now); // hoje de manhã não vira um post no futuro
});
test('repetir o arquivo não duplica, a ordem do mesmo dia fica e cada conta tem os seus', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(read('db/schema.sql'));
  for (const i of [1, 2]) { db.prepare("INSERT INTO users (id, google_sub, email, name, created_at, last_login_at) VALUES (?, ?, ?, 'Ana', 0, 0)").run(i, `g${i}`, `${i}@x`); db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(`t${i}`), i, Date.now() + 864e5); }
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { for (const s of l) await s.run(); } } };
  const send = async (who, posts) => (await onRequestPost({ env, request: new Request('http://localhost/', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: `rb_session=t${who}` }, body: JSON.stringify({ posts }) }) })).json();
  const list = [it('a'), it('b', { page: 90 }), it('c', { kind: 'citation' })];
  assert.equal((await send(1, list)).added, 3);
  assert.equal((await send(1, [...list, it('d')])).added, 1);
  assert.equal((await send(2, list)).added, 3);
  assert.deepEqual(db.prepare("SELECT json_extract(extra, '$.skoob') AS s FROM posts WHERE user_id = 1 ORDER BY created_at, id").all().map(r => r.s), ['a', 'b', 'c', 'd']);
  db.exec("INSERT INTO posts (user_id, kind, body, created_at) VALUES (1, 'text', 'meu', 1)");
  await clearReading(env, 1); // Limpar meus dados tira o que veio do Skoob e deixa o que a pessoa escreveu aqui
  assert.deepEqual(db.prepare('SELECT user_id AS u, COUNT(*) AS n FROM posts GROUP BY user_id').all().map(r => [r.u, r.n]), [[1, 1], [2, 3]]);
});
test('só estrelas: entra na avaliação, sem post, e não passa por cima da nota dada aqui', () => {
  const r = { bookKey: 'a::b', title: 'A', author: 'B', rating: 4.5, body: '', date: '2025-01-02' };
  const p = planImport([r], [], [], now); assert.deepEqual([p.reviews.length, p.reviews[0].rating, p.posts.length], [1, 4.5, 0]);
  assert.equal(planImport([r], [{ k: 'a::b', rating: 3, body: '' }], [], now).reviews.length, 0);
  assert.equal(planImport([{ ...r, rating: 0 }], [], [], now).reviews.length, 0);
});
test('coluna "Posts do Skoob" quebrada não derruba a importação', () => {
  const src = read('assets/js/app-1.js'), i = src.indexOf('  // Resenha do CSV: o Goodreads'), f = vm.runInNewContext(`${src.slice(i, src.indexOf('  function parseDateFlexible', i))}; parseSkoobPosts`);
  assert.deepEqual([f('').length, f('[{').length, f('{}').length, f('[null,1]').length], [0, 0, 0, 0]);
  assert.deepEqual(JSON.parse(JSON.stringify(f('[{"id":"x","tipo":"historico","data":"26/12/2026","pagina":70,"texto":"oi"}]'))), [{ id: 'x', kind: 'talk', page: 70, body: 'oi', date: '2026-12-26' }]);
});
