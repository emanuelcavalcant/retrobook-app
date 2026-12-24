// Comentário avulso sobre um livro: com ou sem página, sem nota e sem contar como dia de leitura.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost as post } from '../functions/api/posts.js';
import { sha256 } from '../functions/_auth.js';

test('comentário sobre um livro guarda a página só quando ela é válida', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s) } };
  db.exec("INSERT INTO users (id, google_sub, email, name, handle, private, created_at, last_login_at) VALUES (1, 'g', 'a@x', 'P', 'p', 0, 1, 1)");
  db.prepare('INSERT INTO sessions VALUES (?, 1, 1, 9000000000000000)').run(await sha256('s'));
  const save = async d => {
    const r = await post({ env, request: new Request('http://localhost/api/posts', { method: 'POST', headers: { Cookie: 'rb_session=s', 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'text', body: 'oi', ...d }) }) });
    return r.status === 200 ? db.prepare('SELECT extra FROM posts WHERE id = ?').get((await r.json()).id).extra : r.status;
  };
  assert.equal(await save({ title: 'Duna', page: 42 }), '{"page":42}');
  for (const page of [null, undefined, 0, -3, 1.5, 20001, 'x']) assert.equal(await save({ title: 'Duna', page }), null);
  assert.equal(await save({ page: 42 }), null); // sem livro não há página
  assert.equal(await save({ title: 'Duna', page: 42, body: ' ' }), 400);
  assert.equal(await save({ kind: 'citation', title: 'Duna', page: 42 }), '{"cite":1,"page":42}');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reading_days').get().n, 0);
});
