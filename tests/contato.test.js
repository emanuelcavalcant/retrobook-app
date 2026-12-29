// Contato: a mensagem fica guardada para o painel do dono, com as imagens, a situação e a insígnia de tester. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sha256 } from '../functions/_auth.js';
import { onRequestPost as contact } from '../functions/api/contact.js';
import { onRequestGet as ler, onRequestPost as agir } from '../functions/api/painel.js';
import { onRequestGet as sino } from '../functions/api/notifications.js';
import { onRequestGet as awards } from '../functions/api/achievements.js';
import { deleteAccount } from '../functions/api/account.js';

async function setup() {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  for (const [id, h] of [[1, 'dono'], [2, 'ana'], [3, 'bia']]) {
    db.prepare('INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 1, 1)').run(id, h, `${h}@conta.com`, h, h);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, 0)').run(await sha256(h), id, Date.now() + 1e9);
  }
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => db.prepare(sql).run(...a), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null }), r2 = new Map();
  const env = { ADMIN_KEY: 'k', DB: { prepare: s => stmt(s), batch: async l => { const o = []; for (const s of l) o.push(await s.all()); return o; } },
    IMAGES: { put: async (k, b, o) => { r2.set(k, { body: b, ...o }); }, get: async k => r2.get(k) || null, delete: async k => { [k].flat().forEach(x => r2.delete(x)); }, list: async () => ({ objects: [], truncated: false }) } };
  const send = async (who, { kind = 'erro', body = 'O timer parou', email = 'ana@resposta.com', images = [], length = 1000 } = {}) => {
    const f = new FormData(); f.set('kind', kind); f.set('body', body); f.set('email', email); images.forEach(b => f.append('image', b));
    const r0 = new Request('https://x/api/contact', { method: 'POST', body: f }), h = new Headers(r0.headers); h.set('Cookie', `rb_session=${who}`); h.set('User-Agent', 'Celular'); if (length) h.set('Content-Length', length);
    return contact({ env, request: { headers: h, formData: () => r0.formData() } });
  };
  const painel = (q, key = 'k') => ler({ env, request: new Request(`https://x/api/painel?${q}`, { headers: { Authorization: `Bearer ${key}` } }) });
  const faz = async (d, key = 'k') => (await agir({ env, request: new Request('https://x/api/painel', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(d) }) })).status;
  const eu = (rota, who) => rota({ env, request: new Request('https://x/api/x', { headers: { Cookie: `rb_session=${who}` } }) }).then(r => r.json());
  return { db, env, r2, send, painel, faz, eu, msgs: async q => (await painel(`aba=mensagens&${q || ''}`)).json() };
}
const webp = new Blob([Uint8Array.from([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80, 1, 2])], { type: 'image/webp' }), jpg = new Blob([Uint8Array.from([0xFF, 0xD8, 9])], { type: 'image/jpeg' });

test('chega no painel com o @, o e-mail escrito e as imagens, e avisa só o dono', async () => {
  const s = await setup(); assert.equal((await s.send('ana', { images: [webp, jpg] })).status, 200);
  const { itens: [m], contas } = await s.msgs();
  assert.deepEqual([m.handle, m.email, m.tipo, m.texto, m.aparelho, m.imagens, m.situacao, m.tester], ['ana', 'ana@resposta.com', 'erro', 'O timer parou', 'Celular', 2, 'nova', false]); assert.deepEqual(contas, { nova: 1 });
  const img = await s.painel(`aba=imagem&id=${m.id}&n=2`); assert.equal(img.headers.get('Content-Type'), 'image/jpeg'); assert.deepEqual(new Uint8Array(await img.arrayBuffer()), Uint8Array.from([0xFF, 0xD8, 9]));
  assert.equal((await s.painel(`aba=imagem&id=${m.id}&n=3`)).status, 404);
  const aviso = (await s.eu(sino, 'dono')).items; assert.deepEqual(aviso.map(n => [n.type, n.handle, n.text, n.unread]), [['contact', 'ana', 'O timer parou', true]]);
  assert.deepEqual((await s.eu(sino, 'bia')).items, []);
});
test('sem a chave ninguém lê, vê imagem nem mexe', async () => {
  const s = await setup(); await s.send('ana', { images: [webp] });
  for (const q of ['aba=mensagens', 'aba=imagem&id=1&n=1']) assert.equal((await s.painel(q, 'errada')).status, 401);
  assert.equal(await s.faz({ acao: 'apagar', id: 1 }, 'errada'), 401); assert.equal((await s.msgs()).itens.length, 1);
  delete s.env.ADMIN_KEY; assert.equal(await s.faz({ acao: 'apagar', id: 1 }), 404);
});
test('situação, filtro, páginas e apagar com as imagens', async () => {
  const s = await setup(); for (const [w, b] of [['ana', 'a'], ['bia', 'b'], ['ana', 'c']]) await s.send(w, { body: b, images: [webp] });
  assert.equal(await s.faz({ acao: 'situacao', id: 2, situacao: 'andamento' }), 200); assert.equal(await s.faz({ acao: 'situacao', id: 2, situacao: 'outra' }), 400); assert.equal(await s.faz({ acao: 'situacao', id: 99, situacao: 'lida' }), 404);
  assert.deepEqual((await s.msgs('situacao=andamento')).itens.map(m => m.texto), ['b']); assert.deepEqual((await s.msgs('limit=1&antes=3')).itens.map(m => m.texto), ['b']); assert.deepEqual((await s.msgs()).contas, { nova: 2, andamento: 1 });
  assert.equal(await s.faz({ acao: 'apagar', id: 1 }), 200); assert.deepEqual([...s.r2.keys()], ['contact/2/1', 'contact/3/1']); assert.deepEqual((await s.msgs()).itens.map(m => m.texto), ['c', 'b']);
});
test('a insígnia vai para quem escreveu, aparece como novidade e dá para tirar', async () => {
  const s = await setup(); await s.send('ana'); assert.equal(await s.faz({ acao: 'tester', id: 1, on: true }), 200); assert.equal(await s.faz({ acao: 'tester', id: 1, on: true }), 200);
  assert.ok((await s.msgs()).itens[0].tester); assert.ok((await s.eu(awards, 'ana')).news.includes('beta')); assert.ok(!(await s.eu(awards, 'bia')).news.includes('beta'));
  await s.faz({ acao: 'tester', id: 1, on: false }); assert.ok(!(await s.msgs()).itens[0].tester);
});
test('recusa sem login, vazio, e-mail errado, grande, imagem falsa e imagens demais, sem guardar nada', async () => {
  const s = await setup(), falsa = new Blob(['<svg/>'], { type: 'image/webp' });
  for (const [who, o, st] of [['ninguem', {}, 401], ['ana', { body: '  ' }, 400], ['ana', { body: 'a'.repeat(3001) }, 400], ['ana', { email: '' }, 400], ['ana', { email: 'ana' }, 400], ['ana', { email: 'a@b.c\r\nBcc: z@z.com' }, 400], ['ana', { kind: 'toString' }, 400], ['ana', { images: [falsa] }, 400], ['ana', { images: [new Blob(['x'], { type: 'image/svg+xml' })] }, 415], ['ana', { images: [webp, webp, webp, webp] }, 400], ['ana', { length: 9e6 }, 413], ['ana', { length: 0 }, 413]])
    assert.equal((await s.send(who, o)).status, st, JSON.stringify(o).slice(0, 60));
  assert.equal((await s.msgs()).itens.length, 0);
});
test('se a imagem não salva, a mensagem não fica pela metade e a pessoa fica sabendo', async t => {
  const s = await setup(); t.mock.method(console, 'error', () => {}); s.env.IMAGES.put = async () => { throw new Error('r2'); };
  assert.equal((await s.send('ana', { images: [webp] })).status, 503); assert.equal((await s.msgs()).itens.length, 0);
});
test('limite de 3 por minuto por pessoa; excluir a conta apaga as mensagens e as imagens dela', async () => {
  const s = await setup(); for (let i = 0; i < 3; i++) assert.equal((await s.send('ana', { images: [webp] })).status, 200);
  assert.equal((await s.send('ana')).status, 429); assert.equal((await s.send('bia', { images: [webp] })).status, 200);
  await deleteAccount(s.env, 2); assert.deepEqual((await s.msgs()).itens.map(m => m.handle), ['bia']); assert.equal(s.r2.size, 1);
});
test('banco ainda sem a tabela: o sininho do dono e a exclusão de conta seguem funcionando', async t => {
  const s = await setup(); t.mock.method(console, 'error', () => {}); s.db.exec('DROP TABLE contact_messages');
  assert.deepEqual((await s.eu(sino, 'dono')).items, []); assert.equal((await s.send('ana')).status, 503); assert.deepEqual((await s.msgs()).itens, []); await deleteAccount(s.env, 2);
});
