// Biografia do perfil: salva, aparece para visitantes, respeita o limite e não derruba o login num banco sem a coluna. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestPut } from '../functions/api/profile.js';
import { onRequestGet as card } from '../functions/api/follows.js';
import { onRequestGet as eu } from '../functions/api/me.js';

async function setup(semColuna) {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  if (semColuna) db.exec('ALTER TABLE users DROP COLUMN bio');
  db.exec("INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (1, 'g', 'a@x', 'Ana', 'ana', 1, 1)");
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, 1, ?, 0)').run(await sha256('t'), Date.now() + 864e5);
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: l => Promise.all(l.map(s => s.all())) } };
  return async (fn, path, body, cookie = 'rb_session=t') => { const r = await fn({ env, request: new Request(`http://localhost${path}`, { method: body ? 'PUT' : 'GET', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) }); return { status: r.status, ...await r.json() }; };
}

test('salva, limpa os espaços, aparece para visitantes e pode ser apagada', async () => {
  const call = await setup(), vista = async () => (await call(card, '/api/follows?handle=ana', null, '')).user.bio;
  assert.equal((await call(onRequestPut, '/api/profile', { bio: '  Leio   de tudo \r\n\n\n\n📚 ' })).user.bio, 'Leio de tudo\n\n📚');
  assert.equal(await vista(), 'Leio de tudo\n\n📚');
  assert.equal((await call(onRequestPut, '/api/profile', { name: 'Ana B' })).user.bio, 'Leio de tudo\n\n📚'); // editar outra coisa não apaga
  assert.equal((await call(onRequestPut, '/api/profile', { bio: 'a'.repeat(161) })).status, 400);
  assert.equal((await call(onRequestPut, '/api/profile', { bio: '' })).user.bio, '');
  assert.equal(await vista(), '');
});

test('banco ainda sem a coluna: a pessoa continua entrando e o perfil abre', async () => {
  const call = await setup(true);
  assert.equal((await call(eu, '/api/me')).user.handle, 'ana');
  assert.equal((await call(card, '/api/follows?handle=ana', null, '')).user.bio, '');
  assert.equal((await call(onRequestPut, '/api/profile', { name: 'Ana C' })).user.name, 'Ana C');
});
