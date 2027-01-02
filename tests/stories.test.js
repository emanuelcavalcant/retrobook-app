// Stories de 24 horas: citação ou comentário sobre um livro. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestPost as publicar, onRequestDelete as apagar } from '../functions/api/stories.js';
import { onRequestGet as eu } from '../functions/api/me.js';
import { onRequestGet as posts } from '../functions/api/posts.js';
import { onRequestGet as estante } from '../functions/api/library.js';
import { deleteAccount } from '../functions/api/account.js';

const ler = f => readFileSync(new URL(f, import.meta.url), 'utf8');
async function setup() {
  const db = new DatabaseSync(':memory:'); db.exec(ler('../db/schema.sql')); db.exec(ler('../db/migrate-027.sql'));
  for (const [id, h] of [[1, 'ana'], [2, 'bia'], [3, 'caio']]) {
    db.prepare('INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 1, 1)').run(id, h, `${h}@conta.com`, h, h);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(h), id, Date.now() + 1e9);
  }
  db.exec('INSERT INTO follows VALUES (1, 2, 1)'); // ana segue bia
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const o = []; for (const s of l) o.push(await s.all()); return o; } }, IMAGES: { delete: async () => {}, list: async () => ({ objects: [], truncated: false }) } };
  const req = (who, url, method = 'GET', d) => ({ env, waitUntil() {}, request: new Request(`https://x${url}`, { method, headers: { ...(who && { Cookie: `rb_session=${who}` }), 'Content-Type': 'application/json' }, ...(d && { body: JSON.stringify(d) }) }) });
  const post = (who, d) => publicar(req(who, '/api/stories', 'POST', { kind: 'citation', title: 'Duna', author: 'Frank Herbert', body: 'O medo mata a mente.', page: 12, ...d }));
  const rings = async who => (await posts(req(who, '/api/posts?tab=rings'))).json();
  const perfil = async (who, h) => (await estante(req(who, `/api/library?handle=${h}`))).json();
  return { db, env, req, post, rings, perfil };
}

test('quem segue vê o story de quem nem está lendo; a própria pessoa também; os outros só pelo perfil', async () => {
  const s = await setup(); assert.equal((await s.post('bia')).status, 200);
  const { posts: [r], mine } = await s.rings('ana'); assert.deepEqual([r.handle, r.books, r.stories.map(x => [x.kind, x.title, x.body, x.page]), mine], ['bia', [], [['citation', 'Duna', 'O medo mata a mente.', 12]], []]);
  assert.equal((await s.rings('bia')).mine.length, 1); assert.deepEqual((await s.rings('caio')).posts, []);
  assert.equal((await s.perfil('caio', 'bia')).stories.length, 1);
  s.db.exec('UPDATE users SET private = 1 WHERE id = 2'); assert.equal((await s.perfil('caio', 'bia')).stories, undefined); assert.equal((await s.perfil('ana', 'bia')).stories.length, 1);
});
test('some em 24 horas e sai do banco na próxima visita de qualquer pessoa; o que está no ar fica', async () => {
  const s = await setup(); await s.post('bia'); s.db.prepare('UPDATE stories SET created_at = ?').run(Date.now() - 864e5 - 1);
  assert.deepEqual((await s.rings('ana')).posts, []); assert.deepEqual((await s.perfil('ana', 'bia')).stories, []);
  await s.post('ana', { kind: 'text' }); const fim = []; await eu({ ...s.req('caio', '/api/me'), waitUntil: p => fim.push(p) }); await Promise.all(fim); assert.deepEqual(s.db.prepare('SELECT user_id FROM stories').all().map(r => r.user_id), [1]);
});
test('com estante, a leitura continua e o story vem junto; no post a foto avisa que tem story', async () => {
  const s = await setup(); s.db.prepare('INSERT INTO user_library VALUES (2, ?, 5)').run(JSON.stringify(['A', 'B'].map(title => ({ title, author: 'x', status: 'reading', pages: 100, currentPage: 10, pct: 10 }))));
  await s.post('bia'); s.db.exec("INSERT INTO posts (user_id, kind, body, created_at) VALUES (2, 'text', 'oi', 9)");
  const { posts: [r] } = await s.rings('ana'); assert.deepEqual([r.books.map(b => b.title), r.stories.length], [['A', 'B'], 1]);
  const { posts: [p] } = await (await posts(s.req('ana', '/api/posts?tab=following'))).json(); assert.deepEqual([p.story, p.fresh], ['A\nB', true]);
});
test('sem conta, sem livro, sem texto ou com tipo estranho não publica; só o dono apaga; excluir a conta leva junto', async () => {
  const s = await setup(); assert.equal((await s.post(null)).status, 401);
  for (const d of [{ title: '' }, { body: ' ' }, { kind: 'review' }]) assert.equal((await s.post('bia', d)).status, 400);
  const { id } = await (await s.post('bia', { body: 'x'.repeat(900), cover: 'javascript:alert(1)' })).json(), n = () => s.db.prepare('SELECT COUNT(*) AS n FROM stories').get().n;
  assert.deepEqual({ ...s.db.prepare('SELECT length(body) AS t, cover FROM stories').get() }, { t: 500, cover: '' });
  await apagar(s.req('ana', `/api/stories?id=${id}`, 'DELETE')); assert.equal(n(), 1); await apagar(s.req('bia', `/api/stories?id=${id}`, 'DELETE')); assert.equal(n(), 0);
  await s.post('bia'); await deleteAccount(s.env, 2); assert.equal(n(), 0);
});
test('banco sem a tabela: o site segue igual', async () => {
  const s = await setup(); s.db.exec('DROP TABLE stories'); assert.deepEqual((await s.rings('ana')).mine, []); assert.equal((await s.perfil('ana', 'bia')).books.length, 0); assert.equal((await s.post('bia')).status, 503);
});
