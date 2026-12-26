// Notificação no celular: curtir, comentar, responder, seguir e repostar mandam um aviso vazio (Web Push) para quem recebeu. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { okEndpoint } from '../functions/_push.js';
import * as likes from '../functions/api/likes.js';
import * as comments from '../functions/api/comments.js';
import * as follows from '../functions/api/follows.js';
import * as posts from '../functions/api/posts.js';
import * as push from '../functions/api/push.js';

const EP = n => `https://fcm.googleapis.com/fcm/send/aparelho-${n}`;
async function setup() {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }, all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.run()); return r; } } };
  ['ana', 'bia', 'caio'].forEach((h, i) => db.exec(`INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (${i + 1}, 'g${i}', '${h}@x', '${h}', '${h}', 1, 1)`));
  db.exec("INSERT INTO posts (id, user_id, kind, body, created_at) VALUES (10, 1, 'text', 'da Ana', 1)");
  for (const i of [1, 2, 3]) db.prepare('INSERT INTO sessions VALUES (?, ?, 1, 9000000000000000)').run(await sha256(`s${i}`), i);
  const sent = [], waits = [];
  globalThis.fetch = async (url, o) => { sent.push({ url, o }); return new Response('', { status: url.includes('velho') ? 410 : 201 }); };
  const call = async (fn, path, who, body, method = 'GET') => {
    const r = await fn({ env, waitUntil: p => waits.push(p), request: new Request(`http://localhost/api/${path}`, { method, headers: { Cookie: `rb_session=s${who}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) });
    await Promise.all(waits.splice(0)); return { status: r.status, ...await r.json() };
  };
  return { db, env, sent, call };
}

test('ativar: só endereço de serviço de push; o mesmo navegador muda de conta', async () => {
  const { db, call } = await setup();
  assert.equal(okEndpoint('https://evil.example/x'), false);
  assert.equal(okEndpoint('http://fcm.googleapis.com/x'), false);
  assert.equal(okEndpoint('https://web.push.apple.com/abc'), true);
  assert.equal((await call(push.onRequestPost, 'push', 1, { endpoint: 'https://evil.example/x' }, 'POST')).status, 400);
  assert.equal((await call(push.onRequestPost, 'push', 1, { endpoint: EP(1) }, 'POST')).ok, true);
  await call(push.onRequestPost, 'push', 2, { endpoint: EP(1) }, 'POST');
  assert.deepEqual(db.prepare('SELECT user_id FROM push_subs').all().map(r => r.user_id), [2]);
  const { key } = await call(push.onRequestGet, 'push', 1);
  assert.equal(key, (await call(push.onRequestGet, 'push', 2)).key); // a chave se cria uma vez só
  assert.equal(Buffer.from(key, 'base64url').length, 65);
  await call(push.onRequestDelete, 'push', 2, { endpoint: EP(1) }, 'DELETE');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_subs').get().n, 0);
});

test('curtir, comentar, responder, mencionar, seguir e repostar avisam quem recebeu, nunca quem fez', async () => {
  const { db, sent, call } = await setup();
  await call(push.onRequestPost, 'push', 1, { endpoint: EP('ana') }, 'POST');
  await call(push.onRequestPost, 'push', 2, { endpoint: EP('bia') }, 'POST');
  const to = () => sent.splice(0).map(s => s.url.split('-').pop()).sort();

  await call(likes.onRequestPut, 'likes', 2, { postId: 10, on: true }, 'PUT'); assert.deepEqual(to(), ['ana']);
  await call(likes.onRequestPut, 'likes', 2, { postId: 10, on: true }, 'PUT'); assert.deepEqual(to(), []); // já curtido: sem aviso repetido
  await call(likes.onRequestPut, 'likes', 1, { postId: 10, on: true }, 'PUT'); assert.deepEqual(to(), []); // o próprio post
  const c = await call(comments.onRequestPost, 'comments', 2, { postId: 10, body: 'lindo' }, 'POST'); assert.deepEqual(to(), ['ana']);
  await call(comments.onRequestPost, 'comments', 3, { postId: 10, body: 'concordo @bia', parentId: c.id }, 'POST'); assert.deepEqual(to(), ['ana', 'bia']); // dona do post e a respondida, um aviso cada
  await call(comments.onRequestPut, 'comments', 1, { commentId: c.id, on: true }, 'PUT'); assert.deepEqual(to(), ['bia']);
  await call(follows.onRequestPut, 'follows', 3, { handle: 'ana', on: true }, 'PUT'); assert.deepEqual(to(), ['ana']);
  await call(posts.onRequestPost, 'posts', 3, { kind: 'repost', refId: 10 }, 'POST'); assert.deepEqual(to(), ['ana']);
  await call(posts.onRequestPost, 'posts', 3, { kind: 'quote', commentId: c.id, body: 'isso' }, 'POST'); assert.deepEqual(to(), ['bia']);

  // O aviso vai vazio, assinado com a chave do site (VAPID), e a assinatura confere.
  await call(likes.onRequestPut, 'likes', 3, { postId: 10, on: true }, 'PUT');
  const [{ o }] = sent.splice(0), [, t, k] = o.headers.Authorization.match(/^vapid t=(\S+), k=(\S+)$/), [h, p, sig] = t.split('.');
  assert.equal(o.body, ''); assert.equal(o.headers.TTL, '86400');
  assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://fcm.googleapis.com');
  const pub = await crypto.subtle.importKey('raw', Buffer.from(k, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, Buffer.from(sig, 'base64url'), new TextEncoder().encode(`${h}.${p}`)));

  // Aparelho que desativou (410): sai da lista.
  db.prepare('INSERT INTO push_subs VALUES (?, 1, 1)').run('https://fcm.googleapis.com/fcm/send/velho');
  await call(likes.onRequestPut, 'likes', 3, { postId: 10, on: false }, 'PUT'); await call(likes.onRequestPut, 'likes', 3, { postId: 10, on: true }, 'PUT');
  assert.deepEqual(db.prepare('SELECT endpoint FROM push_subs WHERE user_id = 1').all().map(r => r.endpoint), [EP('ana')]);
});

test('sem a tabela (banco sem a migrate-021), curtir funciona igual', async () => {
  const { db, call } = await setup();
  db.exec('DROP TABLE push_subs; DROP TABLE push_vapid');
  assert.equal((await call(likes.onRequestPut, 'likes', 2, { postId: 10, on: true }, 'PUT')).liked, true);
  assert.equal((await call(push.onRequestGet, 'push', 1)).status, 503);
});
