// Sequência: resenha e "está lendo" não contam dia de leitura; só Atualizar progresso (e o Foco, que salva por ele). Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost as post } from '../functions/api/posts.js';
import { onRequestPut as book } from '../functions/api/books.js';
import { sha256 } from '../functions/_auth.js';

test('resenha e post de leitura não contam; atualizar a página conta', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.run()); return r; } } };
  db.prepare("INSERT INTO users (id, google_sub, email, name, handle, private, created_at, last_login_at) VALUES (1, 'g1', '1@x', 'P1', 'p1', 0, 1, 1)").run();
  db.prepare('INSERT INTO sessions VALUES (?, 1, 1, 9000000000000000)').run(await sha256('s1'));
  const req = (body, method = 'POST') => ({ env, request: new Request('http://localhost/api/x', { method, headers: { Cookie: 'rb_session=s1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  const days = () => db.prepare('SELECT COUNT(*) AS n FROM reading_days').get().n;
  assert.equal((await post(req({ kind: 'review', title: 'L', author: 'A', rating: 5, body: 'bom' }))).status, 200);
  assert.equal((await post(req({ kind: 'reading', title: 'L', author: 'A', pct: 40 }))).status, 200);
  assert.equal(days(), 0);
  assert.equal((await book(req({ bookKey: 'l|a', pages: 100, currentPage: 10 }, 'PUT'))).status, 200);
  assert.equal(days(), 1);
});
