// Login com Facebook: confere o state, cria conta 'fb:<id>' separada da do Google e guarda a foto. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet } from '../functions/api/auth/facebook-callback.js';

function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    run: async () => db.prepare(sql).run(...args),
    first: async () => db.prepare(sql).get(...args) ?? null,
  });
  return { db, DB: { prepare: sql => stmt(sql), batch: async list => { for (const s of list) await s.run(); } } };
}

const JPEG = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3]);
globalThis.fetch = async u => {
  u = String(u);
  if (u.includes('/oauth/access_token')) return Response.json({ access_token: 'tok' });
  if (u.includes('/me?')) return Response.json({ id: '77', name: 'Ana FB', email: 'ana@x', picture: { data: { url: 'https://cdn/foto.jpg', is_silhouette: false } } });
  if (u === 'https://cdn/foto.jpg') return new Response(JPEG);
  throw new Error('fetch inesperado ' + u);
};

const call = (env, qs, state = 'abc') => onRequestGet({ env, request: new Request(`https://rb.test/api/auth/facebook-callback?${qs}`, { headers: { Cookie: `rb_oauth_state=${state}` } }) });

test('state diferente volta com erro e não cria ninguém', async () => {
  const { db, DB } = d1();
  const r = await call({ DB }, 'code=c&state=xyz');
  assert.equal(r.headers.get('Location'), 'https://rb.test/?login=erro#home');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 0);
});

test('cancelar no Facebook volta sem aviso de erro', async () => {
  const r = await call({ DB: d1().DB }, 'error=access_denied&state=abc');
  assert.equal(r.headers.get('Location'), 'https://rb.test/#home');
});

test('login novo: conta fb:77 separada da do Google com o mesmo e-mail, sessão e foto', async () => {
  const { db, DB } = d1();
  db.exec("INSERT INTO users (id, google_sub, email, name, created_at, last_login_at) VALUES (1, 'g1', 'ana@x', 'Ana', 1, 1)");
  const r = await call({ DB }, 'code=c&state=abc');
  assert.equal(r.headers.get('Location'), 'https://rb.test/#home');
  assert.match(r.headers.get('Set-Cookie'), /rb_session=/);
  const u = db.prepare("SELECT id, name, email, photo_at FROM users WHERE google_sub = 'fb:77'").get();
  assert.ok(u && u.id !== 1 && u.name === 'Ana FB' && u.photo_at);
  assert.deepEqual([...db.prepare('SELECT data FROM user_images WHERE user_id = ?').get(u.id).data], [...JPEG]);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sessions WHERE user_id = ?').get(u.id).n, 1);
});
