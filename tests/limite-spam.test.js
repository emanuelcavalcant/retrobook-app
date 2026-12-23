// Limite contra spam: uso normal passa, excesso é recusado e cada conta tem a sua cota. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost as comment } from '../functions/api/comments.js';
import { onRequestPost as post } from '../functions/api/posts.js';
import { onRequestPut as follow } from '../functions/api/follows.js';
import { sha256 } from '../functions/_auth.js';

async function setup() {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.run()); return r; } } };
  const user = db.prepare('INSERT INTO users (id, google_sub, email, name, handle, private, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, 1, 1)');
  for (let i = 1; i <= 40; i++) user.run(i, `g${i}`, `${i}@x`, `P${i}`, `p${i}`, 0);
  for (const i of [1, 2]) db.prepare('INSERT INTO sessions VALUES (?, ?, 1, 9000000000000000)').run(await sha256(`s${i}`), i);
  db.exec("INSERT INTO posts (id, user_id, kind, body, created_at) VALUES (500, 3, 'text', 'oi', 1)");
  const req = (who, body, method = 'POST') => ({ env, request: new Request('http://localhost/api/x', { method, headers: { Cookie: `rb_session=s${who}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  return { db, req };
}
const count = (rs, s) => rs.filter(r => r.status === s).length;

test('comentários: 10 por minuto, volta depois, e um não gasta a cota do outro', async () => {
  const { db, req } = await setup(), say = who => comment(req(who, { postId: 500, body: 'oi' }));
  const rs = await Promise.all(Array.from({ length: 40 }, () => say(1)));
  assert.equal(count(rs, 200), 10); assert.equal(count(rs, 429), 30);
  assert.equal((await say(2)).status, 200);
  db.exec('UPDATE comments SET created_at = created_at - 61000');
  assert.equal((await say(1)).status, 200);
});

test('comentários: 200 por dia', async () => {
  const { db, req } = await setup();
  for (let i = 0; i < 200; i++) db.prepare("INSERT INTO comments (post_id, user_id, body, created_at) VALUES (500, 1, 'x', ?)").run(Date.now() - 36e5);
  assert.equal((await comment(req(1, { postId: 500, body: 'oi' }))).status, 429);
  db.exec('UPDATE comments SET created_at = created_at - 86400000');
  assert.equal((await comment(req(1, { postId: 500, body: 'oi' }))).status, 200);
});

test('posts de todos os tipos dividem a cota; repost repetido continua avisando', async () => {
  const { db, req } = await setup();
  assert.equal((await post(req(1, { kind: 'repost', refId: 500 }))).status, 200);
  assert.equal((await post(req(1, { kind: 'repost', refId: 500 }))).status, 409);
  assert.equal((await post(req(1, { kind: 'quote', refId: 500, body: 'a' }))).status, 200);
  for (let i = 0; i < 8; i++) assert.equal((await post(req(1, { kind: 'text', body: 'a' }))).status, 200);
  for (const b of [{ kind: 'text', body: 'a' }, { kind: 'quote', refId: 500, body: 'a' }, { kind: 'reading', title: 'L' }]) assert.equal((await post(req(1, b))).status, 429);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reading_days').get().n, 0); // post recusado não conta dia de leitura
  db.exec("DELETE FROM posts WHERE kind = 'repost'; INSERT INTO posts (user_id, kind, body, created_at) VALUES (1, 'text', 'a', " + Date.now() + ')');
  assert.equal((await post(req(1, { kind: 'repost', refId: 500 }))).status, 429);
});

test('seguir: 30 por minuto; deixar de seguir e repetir quem já segue sempre pode', async () => {
  const { req } = await setup(), go = (i, on = true) => follow(req(1, { handle: `p${i}`, on }, 'PUT'));
  for (let i = 2; i <= 31; i++) assert.equal((await go(i)).status, 200);
  assert.equal((await go(32)).status, 429); assert.equal((await go(2)).status, 200); assert.equal((await go(3, false)).status, 200);
});
