// Capa trocada pela pessoa: chega nas resenhas e nos posts dela, e volta à original quando ela desfaz. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestPut, onRequestDelete } from '../functions/api/img.js';
import { onRequestGet as books } from '../functions/api/books.js';
import { onRequestGet as shelves } from '../functions/api/shelves.js';

test('a capa trocada vale nas resenhas, nos posts e nas listas vistas por outros', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  for (const i of [1, 2]) {
    db.prepare("INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, ?, 'Ana', ?, 0, 0)").run(i, `g${i}`, `${i}@x`, `ana${i}`);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(`t${i}`), i, Date.now() + 864e5);
    db.prepare("INSERT INTO reviews (user_id, book_key, title, author, cover_url, rating, created_at, updated_at) VALUES (?, 'memorias postumas::machado', 'Memórias Póstumas', 'Machado', 'https://a/velha.jpg', 5, 1, 1)").run(i);
    db.prepare("INSERT INTO posts (user_id, kind, book_title, book_author, book_cover, created_at) VALUES (?, 'review', 'Memórias Póstumas', 'Machado', 'https://a/velha.jpg', 1), (?, 'text', 'Outro', NULL, 'https://a/outro.jpg', 1)").run(i, i);
  }
  db.exec("INSERT INTO shelves (id, user_id, name, kind, position, created_at) VALUES (1, 1, 'Quero ler', 'want', 0, 0)");
  db.exec("INSERT INTO shelf_books (shelf_id, book_key, title, author, cover, added_at) VALUES (1, 'memorias postumas|machado', 'Memórias Póstumas', 'Machado', 'https://a/original.jpg', 1)");
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: l => Promise.all(l.map(s => s.all())) } }, wait = [];
  const call = async (fn, path, who, o = {}) => (await fn({ env, waitUntil: p => wait.push(p), request: new Request(`http://localhost${path}`, { ...o, headers: { ...o.headers, Cookie: `rb_session=t${who}` } }) })).json();
  const now = u => [db.prepare('SELECT cover_url AS c FROM reviews WHERE user_id = ?').get(u).c, ...db.prepare('SELECT book_cover AS c FROM posts WHERE user_id = ? ORDER BY id').all(u).map(r => r.c)];
  const q = `/api/img?k=cover&book=${encodeURIComponent('memorias postumas::machado')}`;

  const { cover } = await call(onRequestPut, q, 1, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array([0xFF, 0xD8, 1]) });
  assert.match(cover, /^\/api\/img\?u=1&k=cover/);
  assert.deepEqual(now(1), [cover, cover, 'https://a/outro.jpg']);
  assert.deepEqual(now(2), ['https://a/velha.jpg', 'https://a/velha.jpg', 'https://a/outro.jpg']); // a de outra pessoa não muda
  const seen = async who => (await call(shelves, '/api/shelves?handle=ana1', who)).shelves[0].books[0].cover;
  assert.deepEqual([await seen(2), await seen(1)], [cover, 'https://a/original.jpg']); // a dona recebe a original, para poder voltar

  db.exec("UPDATE reviews SET cover_url = 'https://a/velha.jpg' WHERE user_id = 1"); // trocada antes desta versão: acerta ao abrir o app
  await call(books, '/api/books', 1); await Promise.all(wait);
  assert.equal(now(1)[0], cover);

  await call(onRequestDelete, q, 1, { method: 'DELETE' });
  assert.deepEqual(now(1), ['https://a/original.jpg', 'https://a/original.jpg', 'https://a/outro.jpg']);
});
