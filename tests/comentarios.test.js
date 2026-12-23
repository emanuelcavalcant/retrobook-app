// Respostas, menções, repost de comentário e perfil privado nos comentários. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import * as posts from '../functions/api/posts.js';
import * as comments from '../functions/api/comments.js';
import * as notes from '../functions/api/notifications.js';

// 1 Ana (dona do post 10), 2 Bia, 3 Caio, 4 Duda (perfil privado; só a Bia foi aceita), 5 Eva. Post 40: da Duda.
async function setup() {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }, all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.all()); return r; } } };
  ['ana', 'bia', 'caio', 'duda', 'eva'].forEach((h, i) => db.exec(`INSERT INTO users (id, google_sub, email, name, handle, private, created_at, last_login_at) VALUES (${i + 1}, 'g${i}', '${h}@x', 'NOME-${h}', '${h}', ${h === 'duda' ? 1 : 0}, 1, 1)`));
  db.exec("INSERT INTO follows VALUES (2, 4, 1); INSERT INTO posts (id, user_id, kind, body, created_at) VALUES (10, 1, 'text', 'da Ana', 1), (40, 4, 'text', 'SEGREDO post', 1)");
  for (const i of [1, 2, 3, 4, 5]) db.prepare('INSERT INTO sessions VALUES (?, ?, 1, 9000000000000000)').run(await sha256(`s${i}`), i);
  const call = async (fn, path, who, body, method = 'GET') => { const r = await fn({ env, request: new Request(`http://localhost/api/${path}`, { method, headers: { Cookie: `rb_session=s${who}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) }); return { status: r.status, ...await r.json() }; };
  const say = (who, body, parentId, postId = 10) => call(comments.onRequestPost, 'comments', who, { postId, body, parentId }, 'POST');
  const list = (who, post = 10) => call(comments.onRequestGet, `comments?post=${post}`, who).then(r => r.comments);
  const bell = who => call(notes.onRequestGet, 'notifications', who).then(r => r.items.filter(n => n.type !== 'follow').map(n => `${n.type}:${n.handle}`).sort());
  const quote = (who, commentId) => call(posts.onRequestPost, 'posts', who, { kind: 'quote', commentId, body: 'minha resposta' }, 'POST');
  return { db, call, say, list, bell, quote };
}

test('responder a uma resposta fica no mesmo grupo, com o selo de autor e um aviso só por pessoa', async () => {
  const { say, list, bell } = await setup();
  const a = await say(1, 'primeiro'), b = await say(2, 'oi @ana', a.id), c = await say(3, 'e aí @bia e @ana.', b.id);
  const l = await list(2);
  assert.deepEqual(l.map(x => [x.id, x.parentId, x.author, x.mine]), [[a.id, null, true, false], [b.id, a.id, false, true], [c.id, a.id, false, false]]);
  assert.deepEqual(l[2].tags.sort(), ['ana', 'bia']);
  assert.deepEqual(await bell(1), ['mention:caio', 'reply:bia']); // dona do post, respondida e mencionada: um de cada
  assert.deepEqual(await bell(2), ['reply:caio']);
  assert.equal((await say(3, 'x', a.id, 40)).status, 404); // resposta em outro post
});

test('menção: ignora e-mail, a própria pessoa e quem não pode ver o post', async () => {
  const { say, bell, list } = await setup();
  assert.deepEqual(comments.mentionsIn('a@caio.com @Bia, (@ana) @@eva @bia'), ['bia', 'ana']);
  await say(2, '@bia @caio @naoexiste oi', undefined, 40); // no post privado da Duda
  assert.deepEqual([await bell(2), await bell(3), await bell(4)], [[], [], ['comment:bia']]);
  assert.deepEqual((await list(2, 40))[0].tags, ['caio']);
});

test('comentário de perfil privado some; com resposta, fica só o aviso, sem dizer de quem é', async () => {
  const { say, list, call, quote, bell } = await setup();
  const s = await say(4, 'SEGREDO um'), t = await say(4, 'SEGREDO dois'), r = await say(2, 'resposta da Bia', s.id);
  const fora = await list(3), conta = async who => (await call(posts.onRequestGet, 'posts?id=10', who)).posts[0].comments;
  assert.deepEqual(fora[0], { id: s.id, parentId: null, hidden: 'private' });
  assert.deepEqual(fora.map(c => c.id), [s.id, r.id]);
  assert.ok(!/SEGREDO|NOME-duda/.test(JSON.stringify(fora)));
  for (const who of [1, 2, 3, 4]) assert.equal(await conta(who), (await list(who)).filter(c => !c.hidden).length);
  assert.deepEqual([(await list(1)).length, (await list(2)).length], [3, 3]); // a dona do post e quem foi aceita veem tudo
  assert.equal((await call(comments.onRequestPut, 'comments', 3, { commentId: t.id, on: true }, 'PUT')).status, 404);
  assert.equal((await say(3, 'x', t.id)).status, 404);
  assert.equal((await quote(3, t.id)).status, 404);
  assert.equal((await say(3, 'para a Bia', r.id)).status, 200); // responder à resposta visível pode
  const q = await quote(2, s.id), ver = async who => (await call(posts.onRequestGet, `posts?id=${q.id}`, who)).posts[0].comment;
  assert.deepEqual([await ver(3), (await ver(2)).body], [{ hidden: 'private' }, 'SEGREDO um']);
  assert.ok((await bell(4)).includes('comment_quote:bia'));
});

test('repost de comentário num post privado não mostra o comentário para quem está de fora', async () => {
  const { say, quote, call } = await setup();
  const c = await say(2, 'SEGREDO no post da Duda', undefined, 40), q = await quote(2, c.id);
  assert.deepEqual((await call(posts.onRequestGet, `posts?id=${q.id}`, 3)).posts[0].comment, { hidden: 'private' });
  assert.equal((await quote(3, c.id)).status, 404);
});

test('só quem escreveu apaga; as respostas saem junto e o repost continua', async () => {
  const { db, say, quote, call, list } = await setup();
  const c = await say(2, 'da Bia'), r = await say(3, 'resposta', c.id), q = await quote(5, c.id), del = who => call(comments.onRequestDelete, `comments?id=${c.id}`, who, undefined, 'DELETE');
  await del(1); assert.equal((await list(1)).length, 2); // a dona do post não apaga comentário dos outros
  await del(2); assert.deepEqual(await list(1), []);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM comment_notes').get().n, 0);
  const p = (await call(posts.onRequestGet, `posts?id=${q.id}`, 3)).posts[0];
  assert.deepEqual([p.body, p.commentId, p.comment], ['minha resposta', null, undefined]);
  assert.ok(r.id);
});
