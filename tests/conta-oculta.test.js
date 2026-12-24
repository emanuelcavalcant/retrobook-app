// Conta em exclusão: some para todo mundo nos 30 dias e volta quando a pessoa entra de novo. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256, signIn } from '../functions/_auth.js';
import { onRequestPost as pedir } from '../functions/api/account.js';
import * as follows from '../functions/api/follows.js';
import * as posts from '../functions/api/posts.js';
import * as comments from '../functions/api/comments.js';
import * as likes from '../functions/api/likes.js';
import * as social from '../functions/api/social.js';
import * as notes from '../functions/api/notifications.js';
import * as library from '../functions/api/library.js';
import * as img from '../functions/api/img.js';

async function setup(cut = s => s) {
  const db = new DatabaseSync(':memory:'); db.exec(cut(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }, all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.all()); return r; } } };
  db.exec(`INSERT INTO users (id, google_sub, email, name, handle, photo_at, created_at, last_login_at) VALUES (1, 'g1', 'a@x', 'Ana', 'ana', NULL, 1, 1), (2, 'g2', 'b@x', 'SAINDO', 'saindo', 7, 1, 1), (3, 'g3', 'c@x', 'Caio', 'caio', NULL, 1, 1);
    INSERT INTO follows VALUES (1, 2, 1), (2, 1, 1), (3, 1, 1); INSERT INTO follow_requests VALUES (2, 1, 1);
    INSERT INTO posts (id, user_id, kind, body, ref_id, created_at) VALUES (10, 1, 'text', 'da Ana', NULL, 1), (20, 2, 'text', 'SAINDO post', NULL, 1), (21, 2, 'quote', 'SAINDO quote', 10, 1), (30, 1, 'repost', '', 20, 1);
    INSERT INTO comments (id, post_id, user_id, body, created_at) VALUES (5, 10, 2, 'SAINDO comentou', 1), (6, 10, 3, 'Caio comentou', 1);
    INSERT INTO likes VALUES (2, 10, 1); INSERT INTO user_images VALUES (2, 'avatar', 'image/png', x'00', 7);
    INSERT INTO user_library VALUES (2, '[{"title":"SAINDO livro","status":"reading"}]', 1);`);
  for (const i of [1, 2]) db.prepare('INSERT INTO sessions VALUES (?, ?, 1, 9000000000000000)').run(await sha256(`s${i}`), i);
  const call = (fn, path, who = 1, body, method = 'GET') => fn({ env, waitUntil() {}, request: new Request(`http://localhost/api/${path}`, { method, headers: { ...(who && { Cookie: `rb_session=s${who}` }), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) });
  return { db, env, call };
}
const LISTS = [[follows, 'follows?handle=saindo'], [posts, 'posts?tab=following'], [posts, 'posts?tab=foryou'], [posts, 'posts?tab=rings'], [posts, 'posts?tab=mine&handle=saindo'], [comments, 'comments?post=10'],
  [social, 'social?list=following'], [social, 'social?list=followers'], [social, 'social?list=search&q=saindo'], [notes, 'notifications'], [library, 'library?handle=saindo']];
const seen = async call => { const out = []; for (const [m, p] of LISTS) for (const who of [1, 0]) if (/SAINDO/.test(await (await call(m.onRequestGet, p, who)).text())) out.push(`${p} (${who ? 'logado' : 'visitante'})`); return out; };

test('some de tudo ao pedir a exclusão e volta igual quando entra de novo', async () => {
  const { db, env, call } = await setup(), antes = await seen(call);
  assert.ok(antes.length >= LISTS.length, antes.join()); // o teste enxerga a pessoa em todas as listas
  assert.equal((await call(pedir, 'account', 2, { confirm: 'EXCLUIR' }, 'POST')).status, 200);
  assert.deepEqual(await seen(call), []);
  const ana = (await (await call(follows.onRequestGet, 'follows?handle=ana')).json()).user;
  assert.deepEqual([ana.followers, ana.following], [1, 0]);
  assert.equal((await (await call(posts.onRequestGet, 'posts?tab=mine')).json()).posts.find(p => p.id === 10).comments, 1);
  assert.equal((await call(img.onRequestGet, 'img?u=2&k=avatar')).status, 404);
  assert.equal((await call(likes.onRequestPut, 'likes', 1, { postId: 20, on: true }, 'PUT')).status, 404);
  assert.equal((await call(follows.onRequestPut, 'follows', 1, { handle: 'saindo', on: true }, 'PUT')).status, 404);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM follows').get().n, 3); // nada foi apagado
  await signIn(env, { sub: 'g2', email: 'b@x', name: 'SAINDO' });
  assert.deepEqual(await seen(call), antes);
  assert.equal((await call(img.onRequestGet, 'img?u=2&k=avatar')).status, 200);
});

test('banco sem a coluna delete_at: o site continua funcionando', async () => {
  const { db, call } = await setup(s => s.replace(/^\s*delete_at\b.*$/m, ''));
  assert.ok(!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'delete_at'));
  assert.ok((await seen(call)).length >= LISTS.length);
});

test('notificação: cada tipo abre o post certo, e um post só respeita bloqueio e perfil privado', async () => {
  const { db, call } = await setup();
  db.exec("INSERT INTO posts (id, user_id, kind, body, ref_id, created_at) VALUES (40, 3, 'repost', '', 10, 1); INSERT INTO comments (id, post_id, user_id, body, created_at) VALUES (7, 20, 1, 'Ana comentou', 1); INSERT INTO comment_likes VALUES (2, 7, 1)");
  const { items } = await (await call(notes.onRequestGet, 'notifications')).json(), at = (type, handle) => { const n = items.find(x => x.type === type && x.handle === handle); return [n.open, n.cid]; };
  assert.deepEqual(at('like', 'saindo'), [10, null]);
  assert.deepEqual(at('comment', 'caio'), [10, 6]);
  assert.deepEqual(at('comment_like', 'saindo'), [20, 7]);
  assert.deepEqual(at('repost', 'caio'), [40, null]); // o repost dela, não o original
  assert.deepEqual(at('quote', 'saindo'), [21, null]);
  assert.deepEqual(at('follow', 'caio'), [null, null]);
  const one = async (id, who = 1) => { const r = await call(posts.onRequestGet, `posts?id=${id}`, who); return r.status === 200 ? (d => [d.posts.map(p => p.id), d.refs.map(p => p.id)])(await r.json()) : r.status; };
  assert.deepEqual(await one(40), [[40], [10]]);
  assert.deepEqual(await one('40,10,999'), [[10, 40], [10]]);
  const junto = await (await call(posts.onRequestGet, 'posts?id=40,20')).json(), so = async id => (await (await call(comments.onRequestGet, `comments?post=${id}`)).json()).comments;
  assert.deepEqual(junto.comments, { 10: await so(10), 20: await so(20) }); // os comentários vêm junto, iguais aos da janela de comentários
  assert.ok(junto.comments[10].length === 2 && junto.comments[20][0].mine);
  assert.deepEqual([await one(999), await one('x'), await one(10, 0)], [404, 404, 401]);
  db.exec('UPDATE users SET private = 1 WHERE id = 3'); assert.equal(await one(40), 404);
  db.exec('INSERT INTO blocks VALUES (2, 1, 1)'); assert.equal(await one(21), 404);
});

test('datas de leitura: só a própria pessoa e quem a segue veem, no livro e no post', async () => {
  const { db, call } = await setup(), get = async (m, path, who) => (await call(m.onRequestGet, path, who)).json();
  const L = (title, date, o = {}) => ({ title, author: 'A', status: 'read', pages: 100, start: '01/03/2024', date, year: 2024, ...o });
  db.prepare('UPDATE user_library SET data = ?').run(JSON.stringify([L('Velho', '05/03/2024'), L('Novo', '09/05/2024', { past: [{ start: '01/01/2020', date: '02/01/2020', year: 2020 }] })]));
  db.prepare("INSERT INTO posts (id, user_id, kind, body, book_title, book_author, created_at) VALUES (50, 2, 'text', 'li', 'Velho', 'A', ?)").run(Date.now());
  const datas = async who => /\d{2}\/\d{2}\/20\d{2}/.test(JSON.stringify((await get(library, 'library?handle=saindo', who)).books)), lido = async who => 'readAt' in (await get(posts, 'posts?tab=mine&handle=saindo', who)).posts.find(p => p.id === 50);
  assert.deepEqual([await datas(1), await datas(2), await datas(0)], [true, true, false]); assert.equal(await lido(1), true);
  db.exec('DELETE FROM follows WHERE follower_id = 1'); assert.equal(await datas(1), false); assert.equal(await lido(1), false);
  const b = (await get(library, 'library?handle=saindo', 1)).books; assert.deepEqual(b.map(x => [x.title, x.seq, x.year]), [['Novo', 0, 2024], ['Velho', 1, 2024]]); assert.deepEqual(b[0].past, [{ year: 2020 }]);
});
