// Feed: posts importados (Skoob e outros apps) intercalados com os novos, sem repetir nem pular nada. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet, weave } from '../functions/api/posts.js';
import { sha256 } from '../functions/_auth.js';

test('weave: um importado a cada dois novos; quando um lado acaba, segue o outro', () => {
  assert.deepEqual(weave([1, 2, 3, 4, 5], ['a', 'b', 'c', 'd']), [1, 2, 'a', 3, 4, 'b', 5, 'c', 'd']);
  assert.deepEqual(weave([], ['a', 'b']), ['a', 'b']); assert.deepEqual(weave([1, 2, 3], []), [1, 2, 3]);
});

test('Para você intercala, Seguindo segue a data, e a rolagem passa por tudo uma vez só', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  for (const [id, priv] of [[1, 0], [2, 0], [3, 0], [4, 1], [5, 0]]) db.prepare('INSERT INTO users (id, google_sub, name, handle, private, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 0, 0)').run(id, `g${id}`, `P${id}`, `p${id}`, priv);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, 1, ?, 0)').run(await sha256('t'), Date.now() + 864e5);
  for (const f of [2, 3]) db.prepare("INSERT INTO follows (follower_id, followee_id, created_at) VALUES (1, ?, 0)").run(f);
  const add = (u, n, old) => { for (let i = 0; i < n; i++) db.prepare("INSERT INTO posts (user_id, kind, body, extra, created_at) VALUES (?, 'text', 'x', ?, ?)").run(u, old ? '{"imported":1}' : null, old ? 1000 + i : Date.now() - i * 1000); };
  add(2, 25); add(3, 15); add(2, 60, true); add(3, 5, true); add(4, 10, true); add(5, 8, true); // 4 é perfil privado; 5 não é seguido
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null, run: async () => db.prepare(sql).run(...a) });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.all()); return r; } } };
  const pede = async q => (await onRequestGet({ env, request: new Request(`http://x/api/posts?${q}`, { headers: { Cookie: 'rb_session=t' } }) })).json();
  const rola = async url => { const all = []; for (let i = 0, d; i < 12 && (!d || d.more); i++) { d = await pede(url(all)); all.push(...d.posts); } return all; };
  const old = p => Boolean(p.extra?.imported);

  const seg = await rola(all => `tab=following${all.length ? `&before=${all.at(-1).id}` : ''}`), datas = seg.map(p => p.createdAt);
  assert.equal(new Set(seg.map(p => p.id)).size, 105); assert.deepEqual(datas, [...datas].sort((a, b) => b - a)); // Seguindo: tudo só pela data

  const voce = await rola(all => `tab=foryou&exclude=${all.map(p => p.id)}`);
  assert.equal(new Set(voce.map(p => p.id)).size, voce.length); assert.equal(voce.length, 25 + 15 + 60 + 5 + 8);
  assert.equal(voce.slice(0, 30).filter(old).length, 10); assert.ok(!voce.some(p => p.handle === 'p4')); // privado fica de fora
  assert.ok(voce.slice(0, 30).filter(p => old(p) && p.handle !== 'p2').length >= 6); // quem importou muito não toma o começo
});
