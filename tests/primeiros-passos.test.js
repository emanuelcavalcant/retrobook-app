// Primeiros passos: só em conta criada há menos de um dia. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestGet as me } from '../functions/api/me.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
test('/api/me diz se a conta é nova e não entrega a data de criação', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(read('db/schema.sql'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => Promise.all(l.map(s => s.all())) } };
  for (const [id, h, idade, novo] of [[1, 'nova', 60e3, true], [2, 'antiga', 25 * 36e5, false]]) {
    db.prepare("INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, 'a@x', ?, ?, ?, 1)").run(id, h, h, h, Date.now() - idade);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(h), id, Date.now() + 864e5);
    const { user } = await (await me({ env, request: new Request('http://localhost/api/me', { headers: { Cookie: `rb_session=${h}` } }) })).json();
    assert.equal(user.isNew, novo); assert.equal(user.created_at, undefined);
  }
});

test('todo texto do passeio está traduzido', () => {
  const js = read('assets/js/app-13.js'), textos = [...js.matchAll(/\b(?:p|ok|pula|com|h|t|sem): '([^']+)'/g)].map(m => m[1]).filter(t => !['Feed', 'Menu', 'Foco', 'Perfil', 'Sagas', 'Foto de perfil', 'Biografia'].includes(t));
  assert.ok(textos.length >= 45);
  for (const l of ['en', 'es', 'fr', 'it', 'ru']) { const d = read(`assets/i18n/${l}.js`); for (const t of textos) assert.ok(d.includes(`${JSON.stringify(t)}:`), `${l}: ${t}`); }
});
