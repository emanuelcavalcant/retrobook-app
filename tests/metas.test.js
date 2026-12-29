// Metas de leitura e a conquista Palavra Cumprida. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestPost as goals } from '../functions/api/goals.js';
import { onRequestGet as library } from '../functions/api/library.js';
import { onRequestGet as awards, onRequestPut as seen } from '../functions/api/achievements.js';
import { onRequestPost as clear } from '../functions/api/clear.js';
import { deleteAccount } from '../functions/api/account.js';

async function setup(t, day) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(`${day}T15:00:00Z`) });
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  for (const [id, h] of [[1, 'ana'], [2, 'bia']]) {
    db.prepare("INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, 'a@x', ?, ?, 1, 1)").run(id, h, h, h);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(h), id, Date.parse('2030-01-01'));
  }
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const env = { DB: { prepare: s => stmt(s), batch: async l => { const o = []; for (const s of l) o.push(await s.all()); return o; } } };
  const call = async (fn, path, body, who = 'ana', method = 'POST') => { const r = await fn({ env, request: new Request(`http://localhost${path}`, { method: body ? method : 'GET', headers: { Cookie: `rb_session=${who}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) }); return { status: r.status, ...await r.json() }; };
  const shelf = (...years) => db.prepare('INSERT OR REPLACE INTO user_library (user_id, data, updated_at) VALUES (1, ?, 1)').run(JSON.stringify(years.map((year, i) => ({ title: `Livro ${i}`, author: `Autor ${i}`, status: 'read', pages: 100, year, date: `10/03/${year}` }))));
  const add = (n, year, more) => call(goals, '/api/goals', { action: 'add', kind: 'ano', year, n, ...more });
  return { db, env, call, shelf, add, tem: async () => (await call(awards, '/api/achievements')).items.some(i => i.k === 'palavra') };
}

test('meta do ano: não se edita, a nova precisa ser maior, e a antiga continua até ser excluída', async t => {
  const { call, add, shelf } = await setup(t, '2027-06-10'); shelf(2027, 2027, 2027);
  assert.equal((await add(3, 2027)).status, 400); // já leu 3
  const { goals: [g] } = await add(10, 2027);
  assert.equal((await call(goals, '/api/goals', { action: 'edit', id: g.id, n: 5 })).status, 400);
  assert.equal((await add(10, 2027)).status, 400); assert.equal((await add(8, 2027)).status, 400);
  assert.deepEqual((await add(20, 2027)).goals.map(x => x.n), [10, 20]);
  assert.deepEqual((await call(goals, '/api/goals', { action: 'delete', id: g.id }, 'bia')).goals, []); // outra pessoa não apaga a sua
  assert.deepEqual((await call(goals, '/api/goals', { action: 'delete', id: g.id })).goals.map(x => x.n), [20]);
});

test('as metas começam em 2027: 2026 não aceita; o ano seguinte só abre em dezembro', async t => {
  const a = await setup(t, '2026-12-29'), novo = year => a.call(goals, '/api/goals', { action: 'add', kind: 'paises', n: 3, year });
  assert.equal((await a.add(50, 2026)).status, 400); assert.equal((await a.add(5, 2028)).status, 400); assert.equal((await a.add(5, 2027)).status, 200);
  assert.equal((await novo(2026)).status, 400); assert.equal((await novo(2027)).status, 200);
  for (const [day, year, ok] of [['2027-11-30', 2028, 400], ['2027-11-30', 2026, 400], ['2027-12-01', 2028, 200]]) { t.mock.timers.reset(); assert.equal((await (await setup(t, day)).add(5, year)).status, ok, `${day} ${year}`); }
});

test('as menores: uma de cada tipo, editáveis e só para a dona', async t => {
  const { call, add } = await setup(t, '2026-12-29'), post = b => call(goals, '/api/goals', b);
  const { goals: [p] } = await post({ action: 'add', kind: 'paginas', n: 30 }); await post({ action: 'add', kind: 'paginas', n: 50 });
  assert.deepEqual((await post({ action: 'edit', id: p.id, n: 40 })).goals.map(g => g.n), [40]);
  for (const bad of [{ kind: 'dias', n: 8 }, { kind: 'paginas', n: 0 }, { kind: 'paginas', n: 1.5 }, { kind: 'saga', n: 3 }, { kind: 'paises', n: 3, year: 2026 }, { kind: 'toString', n: 1 }]) assert.equal((await post({ action: 'add', ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await post({ action: 'add', kind: 'saga', n: 3, ref: 'id:1', title: 'O Povo do Ar' })).goals.length, 2);
  await add(12, 2027); await add(24, 2027);
  assert.deepEqual((await call(library, '/api/library?handle=ana', null, 'bia')).goal, { year: 2027, n: 24 });
  assert.equal((await call(library, '/api/library?handle=ana', null, 'bia')).goals, undefined);
  await post({ action: 'show', year: 2027, on: false }); await add(30, 2027); // a nova nasce escondida também
  assert.equal((await call(library, '/api/library?handle=ana', null, 'bia')).goal, null);
  assert.equal((await call(library, '/api/library')).goals.length, 5);
});

test('sem a tabela, a estante e as conquistas abrem igual', async t => {
  const { db, call, add, shelf } = await setup(t, '2026-12-29'); shelf(2026); db.exec('DROP TABLE goals');
  assert.deepEqual((await call(library, '/api/library')).goals, []); assert.equal((await call(library, '/api/library?handle=ana', null, 'bia')).goal, null);
  assert.ok((await call(awards, '/api/achievements')).items); assert.equal((await add(5, 2027)).status, 503);
});

test('Palavra Cumprida: só a meta de 2027, com livros de 2027, e não some ao excluir a meta', async t => {
  const { db, call, add, shelf, tem } = await setup(t, '2026-12-29');
  await add(2, 2027); shelf(2026, 2026, 2026); assert.equal(await tem(), false); // livros de 2026 não contam
  shelf(2027, 2027); assert.equal(await tem(), false); // só vale a partir de 1º de janeiro
  t.mock.timers.setTime(Date.parse('2027-05-10T15:00:00Z'));
  shelf(2026, 2026, 2026, 2027); assert.equal(await tem(), false);
  shelf(2026, 2026, 2026, 2027, 2027); assert.equal(await tem(), true);
  await call(seen, '/api/achievements', { seen: true }, 'ana', 'PUT'); // aba antiga não gasta a animação
  assert.equal(db.prepare("SELECT seen FROM achievements WHERE kind = 'palavra'").get().seen, 0);
  const visita = (await call(awards, '/api/achievements?handle=ana', null, 'bia')).items; assert.ok(!visita.some(i => i.k === 'palavra') && visita.some(i => /^s\d/.test(i.k)));
  db.exec('DELETE FROM goals'); assert.equal(await tem(), true);
});

test('Palavra Cumprida: depois de janeiro de 2028 não se ganha mais', async t => {
  const { add, shelf, tem } = await setup(t, '2027-12-31'); await add(1, 2027); shelf(2027);
  t.mock.timers.setTime(Date.parse('2028-02-01T15:00:00Z')); assert.equal(await tem(), false);
  t.mock.timers.setTime(Date.parse('2028-01-31T15:00:00Z')); assert.equal(await tem(), true);
});

test('na virada do ano o perfil passa a mostrar a meta nova, pelo horário do Brasil', async t => {
  const { call, add } = await setup(t, '2026-12-29'), vista = async () => (await call(library, '/api/library?handle=ana', null, 'bia')).goal; await add(12, 2027);
  assert.deepEqual(await vista(), { year: 2027, n: 12 }); // já aparece antes de começar
  t.mock.timers.setTime(Date.parse('2027-12-31T15:00:00Z')); await add(20, 2028);
  t.mock.timers.setTime(Date.parse('2028-01-01T01:00:00Z')); assert.deepEqual(await vista(), { year: 2027, n: 12 }); // ainda é dia 31 aqui
  t.mock.timers.setTime(Date.parse('2028-01-01T15:00:00Z')); assert.deepEqual(await vista(), { year: 2028, n: 20 });
});

test('perfil privado: quem não foi aceito não recebe a meta', async t => {
  const { db, call, add } = await setup(t, '2026-12-29'); await add(12, 2027); db.exec('UPDATE users SET private = 1 WHERE id = 1');
  const r = await call(library, '/api/library?handle=ana', null, 'bia'); assert.notEqual(r.status, 200); assert.equal(r.goal, undefined);
});

test('limpar as leituras mantém as metas; excluir a conta apaga', async t => {
  const { db, env, call, add } = await setup(t, '2026-12-29'), n = () => db.prepare('SELECT COUNT(*) AS n FROM goals').get().n; await add(5, 2027);
  await call(clear, '/api/clear', { confirm: 'LIMPAR' }); assert.equal(n(), 1);
  await deleteAccount(env, 1); assert.equal(n(), 0);
});

test('a conquista de 2027 não aparece no registro de atualizações e fica invisível para quem não ganhou', () => {
  const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.ok(!/Palavra Cumprida|conquista[^']*2027/i.test(read('assets/js/app-11.js'))); assert.match(read('assets/js/app-9.js'), /INVISIVEL = \['palavra'\]/);
});
