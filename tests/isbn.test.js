// ISBN dos livros fora das leituras: salva, não perde ao renomear e sai com o livro. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestGet, onRequestPost } from '../functions/api/books.js';

test('ISBN: salvar, manter, renomear e apagar', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  db.prepare("INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (1, 'g', 'x', 'Ana', 'ana', 0, 0)").run();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, 1, ?, 0)').run(await sha256('t'), Date.now() + 864e5);
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.all()); return r; } } };
  const headers = { 'Content-Type': 'application/json', Cookie: 'rb_session=t' };
  const post = async body => (await onRequestPost({ env, request: new Request('http://localhost/api/books', { method: 'POST', headers, body: JSON.stringify(body) }) })).status;
  const ver = async () => (await (await onRequestGet({ env, waitUntil() {}, request: new Request('http://localhost/api/books', { headers }) })).json()).isbns;
  const isbn = (isbn, mais) => post({ action: 'isbn', books: [{ bookKey: 'alfa::ana', isbn }], ...mais });

  assert.equal(await isbn('978-85-01-11784-7'), 200); assert.deepEqual(await ver(), [{ bookKey: 'alfa::ana', isbn: '9788501117847' }]);
  assert.equal(await isbn('123'), 400);
  await isbn('850111555X', { keep: true }); assert.equal((await ver())[0].isbn, '9788501117847');
  await post({ action: 'rename', from: 'alfa::ana', to: 'beta::ana', fromTitle: 'Alfa', fromAuthor: 'Ana', title: 'Beta', author: 'Ana' });
  assert.equal((await ver())[0].bookKey, 'beta::ana');
  await post({ action: 'delete', bookKey: 'beta::ana', title: 'Beta', author: 'Ana' }); assert.deepEqual(await ver(), []);
  db.exec('DROP TABLE book_isbn'); assert.deepEqual(await ver(), []); assert.equal(await isbn(''), 503); // sem a migrate-024, o resto funciona
});
