// Postagens do perfil na ordem de leitura; o feed continua pela data do post. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet as feed, byReading, readDate } from '../functions/api/posts.js';
import { sha256 } from '../functions/_auth.js';

const ms = d => Date.parse(`${d}T15:00:00Z`);

test('readDate: data da leitura, ano e mês, releitura e livro sem data', () => {
  assert.equal(readDate({ status: 'read', date: '12/03/2019' }), ms('2019-03-12'));
  assert.equal(readDate({ status: 'read', date: '2019-03-12' }), ms('2019-03-12'));
  assert.equal(readDate({ status: 'read', year: 2018, month: 7 }), ms('2018-07-01'));
  assert.equal(readDate({ status: 'reading', past: [{ date: '02/01/2015' }, { date: '06/05/2020' }] }), ms('2020-05-06'));
  assert.equal(readDate({ status: 'reading' }), null);
});

test('byReading: resenha nova de livro antigo desce; post sem livro e progresso de leitura ficam na data do post', () => {
  const books = [{ title: 'Duna', author: 'Frank Herbert', status: 'read', date: '12/03/2019' }, { title: 'Livro Atual', author: 'X', status: 'read', date: '20/12/2026' }];
  const posts = [
    { id: 1, title: null, createdAt: ms('2026-06-01') },
    { id: 2, title: 'Duna', author: 'Frank Herbert', createdAt: ms('2026-12-23') }, // resenha de hoje
    { id: 3, title: 'Livro Atual', author: 'X', createdAt: ms('2026-12-10') }, // progresso antes de terminar
    { id: 4, title: 'Livro Atual', author: 'X', createdAt: ms('2026-12-21') }, // resenha no dia seguinte
  ];
  const out = byReading(posts, books);
  assert.deepEqual(out.map(o => o.id), [4, 3, 1, 2]);
  assert.equal(out.find(o => o.id === 2).readAt, ms('2019-03-12'));
  assert.equal(out.find(o => o.id === 4).readAt, undefined); // poucos dias de diferença não contam
});

test('API: Seguindo mostra a resenha nova no topo, Postagens do perfil mostra lá embaixo, com páginas', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => Promise.all(l.map(s => s.all())) } };
  db.prepare('INSERT INTO users (id, google_sub, email, name, handle, private, created_at, last_login_at) VALUES (1, ?, ?, ?, ?, 0, 1, 1)').run('g1', 'a@x', 'Ana', 'ana');
  db.prepare('INSERT INTO sessions VALUES (?, 1, 1, 9000000000000000)').run(await sha256('s1'));
  db.prepare('INSERT INTO user_library (user_id, data, updated_at) VALUES (1, ?, 1)').run(JSON.stringify([{ title: 'Duna', author: 'Frank Herbert', status: 'read', date: '12/03/2019' }]));
  const add = db.prepare("INSERT INTO posts (id, user_id, kind, book_title, book_author, body, created_at) VALUES (?, 1, ?, ?, ?, 'x', ?)");
  add.run(100, 'review', 'Duna', 'Frank Herbert', ms('2026-12-23'));
  for (let i = 0; i < 35; i++) add.run(i + 1, 'text', null, null, ms('2026-11-01') + i * 864e5);
  const get = async qs => (await feed({ env, request: new Request(`http://localhost/api/posts?${qs}`, { headers: { Cookie: 'rb_session=s1' } }) })).json();
  assert.equal((await get('tab=following')).posts[0].id, 100);
  const p1 = await get('tab=mine');
  assert.equal(p1.posts.length, 30); assert.ok(p1.more); assert.ok(!p1.posts.some(p => p.id === 100));
  const p2 = await get(`tab=mine&before=${p1.posts.at(-1).id}`);
  assert.equal(p2.posts.at(-1).id, 100); assert.equal(p2.posts.at(-1).readAt, ms('2019-03-12')); assert.ok(!p2.more);
  assert.equal(new Set([...p1.posts, ...p2.posts].map(p => p.id)).size, 36);
});
