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
    all: async () => ({ results: db.prepare(sql).all(...args) }),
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

// Contas de login: ligar o Facebook à conta Google já aberta (state 'link.').
import { sha256, loginsOf } from '../functions/_auth.js';
async function comSessao() {
  const t = d1();
  t.db.exec("INSERT INTO users (id, google_sub, email, name, created_at, last_login_at) VALUES (1, 'g1', 'ana@gmail', 'Ana', 1, 1), (2, 'g2', 'bia@gmail', 'Bia', 1, 1)");
  t.db.prepare('INSERT INTO sessions VALUES (?, 1, 1, 9e15)').run(await sha256('sess1'));
  return t;
}
const link = (env, extra = 'rb_session=sess1') => onRequestGet({ env, request: new Request('https://rb.test/api/auth/facebook-callback?code=c&state=link.abc', { headers: { Cookie: `rb_oauth_state=link.abc; ${extra}` } }) });

test('ligar: o Facebook entra na conta aberta, e o próximo login pelo Facebook cai nela', async () => {
  const { db, DB } = await comSessao();
  const r = await link({ DB });
  assert.equal(r.headers.get('Location'), 'https://rb.test/?login=ligada#home');
  assert.deepEqual(await loginsOf({ DB }, 1), [{ provider: 'google', email: 'ana@gmail' }, { provider: 'facebook', email: 'ana@x' }]);
  const r2 = await call({ DB }, 'code=c&state=abc');
  assert.match(r2.headers.get('Set-Cookie'), /rb_session=/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 2); // não criou conta fb:77
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sessions WHERE user_id = 1').get().n, 2);
});

test('ligar um Facebook que já entra em outro perfil: recusa', async () => {
  const { db, DB } = await comSessao();
  db.exec("INSERT INTO user_logins VALUES ('fb:77', 2, 'x', 1)");
  const r = await link({ DB });
  assert.equal(r.headers.get('Location'), 'https://rb.test/?login=usada#home');
  assert.equal(db.prepare("SELECT user_id FROM user_logins WHERE sub = 'fb:77'").get().user_id, 2);
});

test('ligar sem estar logado volta com erro', async () => {
  const { db, DB } = await comSessao();
  const r = await link({ DB }, '');
  assert.equal(r.headers.get('Location'), 'https://rb.test/?login=erro#home');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM user_logins').get().n, 0);
});
