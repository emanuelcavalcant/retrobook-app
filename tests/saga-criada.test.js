// Sagas criadas pelos leitores: quem cria sempre recebe a sua de volta, mesmo que outra pessoa já tenha usado o livro. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestPost } from '../functions/api/custom-sagas.js';
import { onRequestPost as editar } from '../functions/api/saga-vols.js';

test('criar, repetir e ver a saga criada', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  for (const i of [1, 2]) {
    db.prepare("INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, 'x', 'Ana', ?, 0, 0)").run(i, `g${i}`, `ana${i}`);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(`t${i}`), i, Date.now() + 864e5);
  }
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const r = []; for (const s of l) r.push(await s.all()); return r; } } };
  const call = async (body, who, fn = onRequestPost) => { const r = await fn({ env, request: new Request('http://localhost/api/custom-sagas', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(who && { Cookie: `rb_session=t${who}` }) }, body: JSON.stringify(body) }) }); return { status: r.status, ...await r.json() }; };
  const vols = [{ pos: 1, title: 'Alfa', author: 'Ana Lima' }, { pos: 2, title: 'Nome digitado', author: '' }];

  const a = await call({ action: 'create', name: 'Primeira', vols }, 1); assert.equal(a.status, 200);
  const b = await call({ action: 'create', name: 'Da outra', vols }, 2); assert.equal(b.status, 200); // livro em saga de outra pessoa não impede
  assert.equal((await call({ action: 'create', name: 'De novo', vols }, 1)).status, 409); // na própria, avisa
  const find = { action: 'find', books: [{ title: 'Alfa', author: 'Ana Lima' }] };
  const dois = await call(find, 2);
  assert.deepEqual(dois.own, [b.id]); assert.equal(dois.sagas[b.id].name, 'Da outra');
  assert.deepEqual(dois.hits, [[a.id, 1]]); // para os demais vale a primeira
  const visita = await call({ ...find, handle: 'ana2' }); assert.deepEqual(visita.own, [b.id]);
  // Apagar: a sua sai de vez; a que outro leitor já mexeu continua para ele; a do catálogo ou de outra pessoa só sai do seu perfil.
  const tem = id => db.prepare('SELECT COUNT(*) AS n FROM custom_sagas WHERE id = ?').get(id).n;
  await call({ action: 'erase', saga: `id:c${a.id}`, title: 'x' }, 2, editar); assert.equal(tem(a.id), 1);
  assert.deepEqual((await call({ ...find, handle: 'ana2' })).gone, [{ saga: `id:c${a.id}`, title: '' }]);
  await call({ action: 'erase', saga: `id:c${a.id}` }, 1, editar); assert.equal(tem(a.id), 1); // a pessoa 2 tem marca nela
  assert.deepEqual((await call(find, 1)).own, []);
  const c = await call({ action: 'create', name: 'Só minha', vols: [{ pos: 1, title: 'X1' }, { pos: 2, title: 'X2' }] }, 1);
  const fim = await call({ action: 'erase', saga: `id:c${c.id}` }, 1, editar); assert.equal(fim.status, 200); assert.equal(tem(c.id), 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM custom_saga_vols WHERE saga_id = ?').get(c.id).n, 0);
  assert.equal((await call({ action: 'create', name: 'Um só', vols: [{ pos: 1, title: 'Y1' }] }, 1)).status, 200); // um volume basta
  assert.equal((await call({ action: 'create', name: 'Vazia', vols: [] }, 1)).status, 400);
  assert.equal((await call({ action: 'erase', saga: 'id:1' }, 0, editar)).status, 401);
  db.exec('UPDATE users SET private = 1 WHERE id = 2');
  assert.deepEqual((await call({ ...find, handle: 'ana2' })).own, []); // perfil privado não mostra
});
