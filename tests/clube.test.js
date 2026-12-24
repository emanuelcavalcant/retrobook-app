// Clube do Livro: criar, entrar, sair, quem pode editar, ordem do Descobrir e conta excluída. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet, onRequestPost, onRequestPut, rank } from '../functions/api/clubs.js';
import { settleClub } from '../functions/_placar.js';
import * as chat from '../functions/api/club-chat.js';
import { onRequestGet as conquistas } from '../functions/api/achievements.js';
import { onRequestGet as sino } from '../functions/api/notifications.js';
import { onRequestPost as livro, today } from '../functions/api/books.js';
import { deleteAccount } from '../functions/api/account.js';
import { sha256 } from '../functions/_auth.js';

async function setup() {
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON;' + readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null });
  const files = new Map();
  const env = { DB: { prepare: s => stmt(s), batch: l => Promise.all(l.map(s => s.all())) }, IMAGES: { put: async (k, v) => files.set(k, v), get: async k => files.has(k) ? { body: files.get(k), httpMetadata: { contentType: 'image/jpeg' } } : null, delete: async k => files.delete(k), list: async () => ({ objects: [], truncated: false }) } };
  for (let i = 1; i <= 6; i++) {
    db.prepare('INSERT INTO users (id, google_sub, email, name, handle, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 1, 1)').run(i, `g${i}`, `${i}@x`, `P${i}`, `p${i}`);
    db.prepare('INSERT INTO sessions VALUES (?, ?, 1, 9000000000000000)').run(await sha256(`s${i}`), i);
  }
  const call = (fn, who, method, url = '', body, type = 'application/json') => fn({ env, request: new Request(`http://localhost/api/clubs${url}`, { method, headers: { Cookie: `rb_session=s${who}`, 'Content-Type': type }, body }) });
  return { db, env, files, get: (who, url) => call(onRequestGet, who, 'GET', url), create: (who, name, priv) => call(onRequestPost, who, 'POST', '', JSON.stringify({ name, private: priv })), put: (who, d) => call(onRequestPut, who, 'PUT', '', JSON.stringify(d)), img: (who, id, k, buf) => call(onRequestPut, who, 'PUT', `?id=${id}&k=${k}`, buf, 'image/jpeg') };
}
// Três figurantes no clube, os últimos a entrar: com quem criou, dá o mínimo de 4 membros.
const cheio = (t, id = 1) => { for (const i of [21, 22, 23]) { t.db.prepare("INSERT OR IGNORE INTO users (id, google_sub, name, created_at, last_login_at) VALUES (?, ?, 'F', 1, 1)").run(i, `g${i}`); t.db.prepare('INSERT INTO club_members (club_id, user_id, created_at) VALUES (?, ?, 9000000000000000)').run(id, i); } };
const JPG = new Uint8Array([0xFF, 0xD8, 1, 2]);

test('criar: até cinco por pessoa, nome conferido, sem login não entra', async () => {
  const t = await setup(), r = await (await t.create(1, '  Clube   da Ana ')).json();
  assert.deepEqual(r.club, { id: 1, name: 'Clube da Ana', photo: null, cover: null, banner: '', sent: null, members: 1, missing: 3, private: false, owner: true, admin: true, joined: true, asked: false, asks: 0 });
  for (let i = 2; i <= 5; i++) assert.equal((await t.create(1, `Clube ${i}`)).status, 200);
  assert.equal((await t.create(1, 'Outro clube')).status, 409);
  for (const ruim of ['', 'ab', 'x'.repeat(41), 5]) assert.equal((await t.create(2, ruim)).status, 400);
  assert.equal((await t.get(99)).status, 401);
});

test('entrar duas vezes conta uma; sai do Descobrir e vai para os seus; bloqueio impede', async () => {
  const t = await setup(); await t.create(1, 'Clube da Ana');
  assert.equal((await (await t.get(2)).json()).discover.length, 1);
  await t.put(2, { id: 1, on: true }); assert.equal((await (await t.put(2, { id: 1, on: true })).json()).club.members, 2);
  const eu = await (await t.get(2)).json(); assert.equal(eu.discover.length, 0); assert.equal(eu.mine[0].owner, false);
  t.db.exec('INSERT INTO blocks VALUES (1, 3, 1)');
  assert.equal((await t.put(3, { id: 1, on: true })).status, 403); assert.equal((await (await t.get(3)).json()).discover.length, 0);
  assert.equal((await t.put(2, { id: 77, on: true })).status, 404);
});

test('só quem administra muda nome e imagens', async () => {
  const t = await setup(); await t.create(1, 'Clube da Ana'); await t.put(2, { id: 1, on: true });
  assert.equal((await t.put(2, { id: 1, name: 'Tomei' })).status, 403); assert.equal((await t.img(2, 1, 'photo', JPG)).status, 403);
  assert.equal((await (await t.put(1, { id: 1, name: 'Novo nome' })).json()).club.name, 'Novo nome');
  const { club } = await (await t.img(1, 1, 'cover', JPG)).json(); assert.match(club.cover, /^\/api\/clubs\?img=1&k=cover&v=\d+$/);
  assert.equal((await t.get(1, club.cover.slice(10))).status, 200); assert.equal((await t.get(1, '?img=1&k=photo')).status, 404);
  assert.equal((await t.img(1, 1, 'cover', new Uint8Array([1, 2, 3]))).status, 400); assert.equal((await t.img(1, 1, 'toString', JPG)).status, 400);
});

test('quem cuida sai ou apaga a conta: o clube fica com o membro mais antigo; vazio, some com as imagens', async () => {
  const t = await setup(); await t.create(1, 'Clube da Ana'); await t.img(1, 1, 'photo', JPG);
  await t.put(2, { id: 1, on: true }); t.db.exec('UPDATE club_members SET created_at = 5 WHERE user_id = 2'); await t.put(3, { id: 1, on: true });
  await deleteAccount(t.env, 1);
  const r = await (await t.get(3, '?id=1')).json(); assert.equal(r.club.members, 2); assert.deepEqual(r.people.map(p => [p.handle, p.owner]), [['p2', true], ['p3', false]]);
  await t.put(3, { id: 1, on: false }); await deleteAccount(t.env, 2);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM clubs').get().n, 0); assert.equal(t.files.size, 0);
});

test('Descobrir: o maior abre a lista, leitura conta como movimento e os pequenos se revezam', () => {
  const c = (id, members, pages = 0) => ({ id, members, pages }), list = [c(1, 2), c(2, 3), c(3, 60), c(4, 1), c(5, 3, 4000), c(6, 130), c(7, 300)];
  const vistos = new Set();
  for (let i = 0; i < 60; i++) { const ids = rank(list).map(x => x.id); assert.deepEqual(ids.slice(0, 2), [7, 6]); assert.deepEqual(ids.slice(2, 4).sort(), [3, 5]); vistos.add(ids.slice(4).join()); }
  assert.ok(vistos.size > 2); assert.deepEqual(rank([]), []);
});

test('páginas lidas pelos membros nos últimos 30 dias entram na conta', async () => {
  const t = await setup(), dia = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); await t.create(1, 'Parado'); await t.create(2, 'Lendo muito');
  t.db.prepare('INSERT INTO reading_days VALUES (1, ?, 9000), (2, ?, 900)').run(dia(90), dia(2));
  for (let i = 0; i < 12; i++) assert.equal((await (await t.get(3)).json()).discover[0].name, 'Lendo muito');
});

test('clube privado: entra só com aprovação e não mostra os membros a quem está de fora', async () => {
  const t = await setup(); await t.create(1, 'Secreto', true);
  const fora = await (await t.get(2, '?id=1')).json(); assert.equal(fora.club.private, true); assert.deepEqual(fora.people, []); assert.equal(fora.club.asks, 0);
  const pediu = (await (await t.put(2, { id: 1, on: true })).json()).club; assert.equal(pediu.joined, false); assert.equal(pediu.asked, true); await t.put(3, { id: 1, on: true });
  assert.equal((await t.put(2, { id: 1, user: 2, act: 'approve' })).status, 403);
  const dono = await (await t.get(1, '?id=1')).json(); assert.equal(dono.club.asks, 2); assert.deepEqual(dono.asks.map(p => p.id), [2, 3]);
  assert.equal((await (await t.put(1, { id: 1, user: 2, act: 'approve' })).json()).club.members, 2); await t.put(1, { id: 1, user: 3, act: 'refuse' });
  assert.equal((await (await t.put(1, { id: 1, user: 4, act: 'approve' })).json()).club.members, 2); // quem não pediu não é colocado
  assert.equal((await (await t.get(3, '?id=1')).json()).club.asked, false); const membro = await (await t.get(2, '?id=1')).json(); assert.equal(membro.people.length, 2); assert.equal(membro.people[0].id, undefined);
  await t.put(3, { id: 1, on: true }); await t.put(3, { id: 1, on: false }); assert.equal((await (await t.get(1, '?id=1')).json()).asks.length, 0);
});

test('administrador ajuda, mas não mexe no criador, em outro administrador nem exclui o clube', async () => {
  const t = await setup(); await t.create(1, 'Clube da Ana'); for (const i of [2, 3, 4, 5]) await t.put(i, { id: 1, on: true });
  const act = async (who, user, a) => (await t.put(who, { id: 1, user, act: a })).status;
  assert.equal(await act(2, 3, 'expel'), 403); assert.equal(await act(2, 2, 'admin'), 403);
  await act(1, 2, 'admin'); await act(1, 3, 'admin');
  assert.equal(await act(2, 1, 'expel'), 403); assert.equal(await act(2, 3, 'expel'), 403); assert.equal(await act(2, 4, 'admin'), 403); assert.equal(await act(2, 3, 'member'), 403);
  assert.equal((await t.put(2, { id: 1, remove: true })).status, 403); assert.equal((await t.put(2, { id: 1, name: 'Ajudei' })).status, 200);
  assert.equal(await act(2, 4, 'expel'), 200); assert.equal(await act(1, 3, 'expel'), 200); assert.equal(await act(1, 1, 'expel'), 403); assert.equal(await act(1, 1, 'constructor'), 400);
  const volta = (await (await t.put(4, { id: 1, on: true })).json()).club; assert.equal(volta.joined, false); assert.equal(volta.asked, true); // expulso de clube aberto precisa de aprovação
  t.db.exec('UPDATE club_members SET created_at = 1 WHERE user_id = 5'); assert.equal((await t.put(1, { id: 1, on: false })).status, 403); await deleteAccount(t.env, 1); // o criador não sai, só exclui
  assert.equal((await (await t.get(2, '?id=1')).json()).club.owner, true); // o administrador vem antes do membro mais antigo
  await t.img(2, 1, 'photo', JPG); assert.equal((await t.put(2, { id: 1, remove: true })).status, 200); assert.equal((await t.get(5, '?id=1')).status, 404); assert.equal(t.files.size, 0);
  assert.equal(t.db.prepare('SELECT (SELECT COUNT(*) FROM club_members) + (SELECT COUNT(*) FROM club_asks) AS n').get().n, 0);
});

test('enquete: membro vota e troca o voto, empate pede escolha, o mais votado vira a próxima leitura', async () => {
  const t = await setup(), L = n => ({ title: `Livro ${n}`, author: 'A', cover: 'javascript:x', lixo: 1 }); await t.create(1, 'Clube da Ana'); cheio(t); for (const i of [2, 3]) await t.put(i, { id: 1, on: true });
  for (const d of [{ poll: [L(1), L(2)] }, { reading: L(1) }, { close: 1 }]) assert.equal((await t.put(2, { id: 1, ...d })).status, 403);
  for (const poll of [[L(1)], [L(1), {}], [1, 2, 3, 4, 5, 6].map(L)]) assert.equal((await t.put(1, { id: 1, poll })).status, 400);
  const { poll } = await (await t.put(1, { id: 1, poll: [L(1), L(2), L(3)] })).json(), at = poll.at; assert.deepEqual(poll.books[0], { title: 'Livro 1', author: 'A', cover: '', votes: 0 });
  const vota = (who, vote, a = at) => t.put(who, { id: 1, vote, at: a });
  assert.equal((await vota(4, 0)).status, 403); assert.equal((await vota(2, 3)).status, 409); assert.equal((await vota(2, -1)).status, 409); assert.equal((await vota(2, '0')).status, 400); assert.equal((await vota(2, 0, at - 1)).status, 409);
  await vota(2, 0); await vota(3, 1); const r = await (await vota(2, 2)).json(); assert.deepEqual(r.poll.books.map(b => b.votes), [0, 1, 1]); assert.equal(r.poll.voted, 2);
  assert.equal((await t.put(1, { id: 1, close: at })).status, 409); assert.equal((await t.put(1, { id: 1, close: at, pick: 0 })).status, 409); // empate
  await vota(1, 1); await t.put(2, { id: 1, on: false }); // o voto de quem saiu não conta
  const fim = await (await t.put(1, { id: 1, close: at, pick: 2 })).json(); assert.equal(fim.poll, null); assert.deepEqual([fim.next.title, fim.next.start, fim.now], ['Livro 2', null, null]);
  assert.equal((await vota(3, 0)).status, 409); assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM club_votes').get().n, 0);
  assert.equal((await (await t.put(1, { id: 1, reading: null })).json()).next, null); assert.equal((await t.put(1, { id: 1, reading: { title: ' ' } })).status, 400);
  await t.create(5, 'Secreto', true); await t.put(5, { id: 2, reading: L(9) }); assert.equal((await (await t.get(3, '?id=2')).json()).next, null);
});

// ---------- Leitura do clube, XP e conversa ----------
const dia = n => today(new Date(Date.now() + n * 864e5)), br = d => d.split('-').reverse().join('/');
const estante = (t, who, livros) => t.db.prepare('INSERT INTO user_library VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET data = excluded.data').run(who, JSON.stringify(livros));
const xp = async (t, who) => (await (await conquistas({ env: t.env, request: new Request('http://localhost/api/achievements', { headers: { Cookie: `rb_session=s${who}` } }) })).json()).xp;
const DUNA = { title: 'Duna', author: 'Frank Herbert', cover: '' }, meu = o => ({ title: 'Duna: edição especial', author: 'Frank Herbert', pages: 300, status: 'reading', ...o });
const lido = () => meu({ status: 'read', date: br(dia(0)) });

test('leitura: começar já, programar, prazo e uma leitura de cada vez', async () => {
  const t = await setup(); await t.create(1, 'Clube da Ana'); cheio(t); await t.put(2, { id: 1, on: true });
  const le = async o => (await t.put(1, { id: 1, reading: { ...DUNA, ...o } }));
  for (const o of [{ start: dia(-1) }, { start: '2026-02-31' }, { start: 'now', end: dia(-1) }, { start: dia(5), end: dia(4) }, { start: 5 }]) assert.equal((await le(o)).status, 400, JSON.stringify(o));
  let r = await (await le({ start: 'now' })).json(); assert.deepEqual([r.now.title, r.now.start, r.now.end, r.now.over, r.now.you, r.next], ['Duna', dia(0), null, false, null, null]);
  r = await (await le({ title: 'Outro', start: dia(5), end: dia(20) })).json(); assert.deepEqual([r.now.title, r.now.end, r.next.title, r.next.end], ['Duna', dia(4), 'Outro', dia(20)]);
  assert.equal((await t.put(1, { id: 1, of: r.now.id, end: null })).status, 409); assert.equal((await t.put(1, { id: 1, of: r.now.id, end: dia(5) })).status, 409); assert.equal((await t.put(1, { id: 1, of: r.now.id, end: dia(2) })).status, 200);
  assert.equal((await t.put(2, { id: 1, stop: r.now.id })).status, 403);
  estante(t, 2, [meu()]); await t.put(2, { id: 1, join: r.now.id, title: meu().title, author: meu().author });
  r = await (await t.put(1, { id: 1, stop: r.now.id })).json(); assert.deepEqual([r.now.over, r.now.end, r.now.readers], [true, dia(0), 1]); assert.equal((await t.put(1, { id: 1, stop: r.now.id })).status, 409);
});

test('XP em dobro: só para quem participa e conclui, uma vez, e continua valendo sem o clube', async () => {
  const t = await setup(); for (const i of [1, 2]) { await t.create(i, `Clube ${i}`); cheio(t, i); await t.put(3, { id: i, on: true }); await t.put(i, { id: i, reading: { ...DUNA, start: 'now' } }); }
  const entra = (id, o = {}) => t.put(3, { id, join: id, title: meu().title, author: meu().author, ...o });
  estante(t, 3, [lido()]); const normal = await xp(t, 3);
  assert.equal((await entra(1)).status, 409); // já tinha terminado: não dá para entrar depois
  estante(t, 3, [meu(), meu({ title: 'Outro livro' })]); assert.equal((await entra(1, { title: 'Outro livro' })).status, 409); assert.equal((await t.put(4, { id: 1, join: 1, title: meu().title, author: meu().author })).status, 403);
  assert.equal((await (await entra(1)).json()).now.you.done, false); assert.equal((await entra(2)).status, 200);
  estante(t, 3, [lido()]); assert.equal(await xp(t, 3), normal + 375, 'dobro + bronze de Leitor de Clube'); assert.equal((await (await t.get(3, '?id=1')).json()).now.you.done, true);
  await livro({ env: t.env, request: new Request('http://localhost/api/books', { method: 'POST', headers: { Cookie: 'rb_session=s3', 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'rename', from: 'a', to: 'b', fromTitle: meu().title, fromAuthor: meu().author, title: 'Duna', author: 'Herbert' }) }) });
  estante(t, 3, [{ ...lido(), title: 'Duna', author: 'Herbert' }]); assert.equal(await xp(t, 3), normal + 375); // trocou a edição
  await t.put(3, { id: 1, on: false }); await t.put(1, { id: 1, remove: true }); await t.put(2, { id: 2, remove: true }); assert.equal(await xp(t, 3), normal + 375);
  await deleteAccount(t.env, 3); assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM club_readers').get().n, 0);
});

test('não concluiu: as páginas entram como XP normal só quando a leitura do clube acaba', async () => {
  const t = await setup(); await t.create(1, 'Clube'); cheio(t); await t.put(1, { id: 1, reading: { ...DUNA, start: 'now' } });
  estante(t, 1, [meu({ currentPage: 120 })]); const antes = await xp(t, 1); await t.put(1, { id: 1, join: 1, title: meu().title, author: meu().author });
  t.db.prepare('INSERT INTO book_days VALUES (1, ?, ?, 40), (1, ?, ?, 80)').run('duna: edicao especial::frank herbert', dia(-3), 'duna: edicao especial::frank herbert', dia(0));
  assert.equal(await xp(t, 1), antes); await t.put(1, { id: 1, stop: 1 }); assert.equal(await xp(t, 1), antes + 80); // as 40 de antes de participar não contam
});

test('enquete com prazo: depois do último dia ninguém vota, e o administrador ainda encerra', async () => {
  const t = await setup(); await t.create(1, 'Clube'); cheio(t); assert.equal((await t.put(1, { id: 1, poll: [DUNA, { title: 'B' }], end: dia(-1) })).status, 400);
  let { poll } = await (await t.put(1, { id: 1, poll: [DUNA, { title: 'B' }], end: dia(0) })).json(); assert.equal(poll.over, false); assert.equal((await t.put(1, { id: 1, vote: 1, at: poll.at })).status, 200);
  t.db.prepare("UPDATE clubs SET poll = json_set(poll, '$.end', ?)").run(dia(-1)); assert.equal((await t.put(1, { id: 1, vote: 0, at: poll.at })).status, 409);
  assert.equal((await (await t.get(1, '?id=1')).json()).poll.over, true); assert.equal((await (await t.put(1, { id: 1, close: poll.at })).json()).next.title, 'B');
});

test('editar clube: capa, e ao ficar público entra quem esperava, menos quem foi expulso', async () => {
  const t = await setup(); await t.create(1, 'Clube', true); for (const i of [2, 3]) await t.put(i, { id: 1, on: true }); await t.put(1, { id: 1, user: 3, act: 'refuse' });
  for (const banner of ['img', 'preset:x', 'http://x', 5]) assert.equal((await t.put(1, { id: 1, banner })).status, 400);
  assert.equal((await (await t.put(1, { id: 1, banner: 'preset:noite' })).json()).club.banner, 'preset:noite');
  const { club } = await (await t.put(1, { id: 1, name: 'Novo', private: false })).json(); assert.deepEqual([club.name, club.private, club.members, club.asks], ['Novo', false, 2, 0]);
  await t.put(3, { id: 1, on: true }); assert.equal((await (await t.get(3, '?id=1')).json()).club.asked, true); assert.equal((await t.put(2, { id: 1, private: true })).status, 403);
  cheio(t); await t.put(1, { id: 1, banner: '' }); await t.put(1, { id: 1, reading: { ...DUNA, cover: 'https://x/y.jpg' } }); assert.equal((await (await t.get(1, '?id=1')).json()).club.cover, 'https://x/y.jpg'); // automática
});

test('conversa: só membros; cada um apaga a sua e o administrador apaga qualquer uma; bloqueio esconde', async () => {
  const t = await setup(); await t.create(1, 'Clube'); for (const i of [2, 3]) await t.put(i, { id: 1, on: true });
  const pede = (fn, who, q, body) => fn({ env: t.env, request: new Request(`http://localhost/api/club-chat${q}`, { method: body ? 'POST' : 'GET', headers: { Cookie: `rb_session=s${who}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) });
  const diz = (who, body) => pede(chat.onRequestPost, who, '', { id: 1, body }), ve = async (who, q = '') => (await (await pede(chat.onRequestGet, who, `?id=1${q}`)).json()).messages.map(m => m.body), apaga = (who, m) => pede(chat.onRequestDelete, who, `?id=1&m=${m}`);
  assert.equal((await diz(4, 'oi')).status, 403); assert.equal((await pede(chat.onRequestGet, 4, '?id=1')).status, 403); assert.equal((await diz(2, '  ')).status, 400);
  await diz(2, 'um'); await diz(3, 'dois'); await diz(1, 'tres'); assert.deepEqual(await ve(2), ['um', 'dois', 'tres']); assert.deepEqual(await ve(2, '&after=1'), ['dois', 'tres']); assert.deepEqual(await ve(2, '&before=3'), ['um', 'dois']);
  await apaga(2, 2); assert.equal((await ve(1)).length, 3); await apaga(1, 2); assert.deepEqual(await ve(1), ['um', 'tres']); await apaga(2, 1); assert.deepEqual(await ve(1), ['tres']);
  t.db.exec('INSERT INTO blocks VALUES (3, 1, 1)'); assert.deepEqual(await ve(3), []);
  for (let i = 0; i < 25; i++) await diz(2, 'x'); assert.equal((await diz(2, 'x')).status, 429);
});

test('mínimo de 4 membros: sem isso não começa leitura nem enquete; quem já participa segue', async () => {
  const t = await setup(), ler = { id: 1, reading: { ...DUNA, start: 'now' } }, votar = { id: 1, poll: [DUNA, { title: 'B' }] }; await t.create(1, 'Clube');
  for (const i of [2, 3]) await t.put(i, { id: 1, on: true });
  assert.equal((await t.put(1, ler)).status, 409); assert.equal((await t.put(1, votar)).status, 409); assert.equal((await (await t.get(1, '?id=1')).json()).club.missing, 1);
  await t.put(4, { id: 1, on: true }); assert.equal((await t.put(1, votar)).status, 200); assert.equal((await t.put(1, ler)).status, 200);
  for (const i of [1, 2]) estante(t, i, [meu()]);
  assert.equal((await t.put(1, { id: 1, join: 1, title: meu().title, author: meu().author })).status, 200);
  await t.put(4, { id: 1, on: false }); // voltou a 3 no meio da leitura
  assert.equal((await t.put(2, { id: 1, join: 1, title: meu().title, author: meu().author })).status, 409); assert.equal((await t.put(1, { id: 1, poll: null })).status, 200);
  const antes = await xp(t, 1); estante(t, 1, [lido()]); const depois = await xp(t, 1);
  t.db.exec('DELETE FROM club_readers'); assert.equal(depois - await xp(t, 1), 350); assert.ok(depois > antes); // quem já participava ganha o dobro
});

test('sino: pedido, aceito, enquete, leitura que começou e prazo; quem fez não recebe', async () => {
  const t = await setup(), ver = async i => (await (await sino({ env: t.env, request: new Request('http://localhost/api/notifications', { headers: { Cookie: `rb_session=s${i}` } }) })).json()).items, tipos = async i => (await ver(i)).map(n => n.type).sort();
  await t.create(1, 'Clube', true); cheio(t); await t.put(2, { id: 1, on: true });
  const [pedido] = await ver(1); assert.deepEqual([pedido.type, pedido.user, pedido.club, pedido.clubName, pedido.unread], ['club_ask', 2, 1, 'Clube', true]); assert.deepEqual(await tipos(2), []);
  await t.put(1, { id: 1, user: 2, act: 'approve' }); assert.deepEqual(await tipos(1), []); assert.deepEqual(await tipos(2), ['club_in']);
  t.db.exec('UPDATE club_members SET created_at = 5 WHERE user_id < 9');
  await t.put(1, { id: 1, poll: [DUNA, { title: 'B' }] }); assert.deepEqual(await tipos(2), ['club_in', 'club_poll']); assert.deepEqual(await tipos(1), []);
  await t.put(1, { id: 1, poll: null }); await t.put(1, { id: 1, reading: { ...DUNA, start: dia(3) } }); assert.deepEqual(await tipos(2), ['club_in']); // programada: avisa só quando começa
  await t.put(1, { id: 1, reading: { ...DUNA, start: 'now', end: dia(2) } }); assert.deepEqual(await tipos(2), ['club_in', 'club_reading']); assert.deepEqual(await tipos(1), []);
  estante(t, 2, [meu()]); const { now } = await (await t.get(2, '?id=1')).json(); await t.put(2, { id: 1, join: now.id, title: meu().title, author: meu().author });
  const fim = (await ver(2)).find(n => n.type === 'club_end'); assert.deepEqual([fim.title, fim.end, fim.clubName], [DUNA.title, dia(2), 'Clube']);
  estante(t, 2, [lido()]); assert.deepEqual(await tipos(2), ['club_in', 'club_reading']); assert.deepEqual(await tipos(3), []);
  t.db.exec('DROP TABLE club_readers'); assert.deepEqual(await tipos(2), []); // banco sem a tabela: o sino continua abrindo
});

test('progresso da turma: só para membros; escondido, privado e bloqueado não vazam', async () => {
  const t = await setup(); await t.create(1, 'Clube'); for (const i of [2, 3, 4, 5]) await t.put(i, { id: 1, on: true }); await t.put(1, { id: 1, reading: { ...DUNA, start: 'now' } });
  for (const [i, pct] of [[1, 10], [2, 60], [3, 40], [4, 80]]) { estante(t, i, [meu({ pct })]); await t.put(i, { id: 1, join: 1, title: meu().title, author: meu().author }); }
  const ve = async i => ((await (await t.get(i, '?id=1')).json()).now.people || []).map(p => [p.handle, p.pct, p.hidden]);
  assert.deepEqual(await ve(1), [['p4', 80, false], ['p2', 60, false], ['p3', 40, false], ['p1', 10, false]]); assert.deepEqual(await ve(6), []); // quem não é membro não vê
  await t.put(2, { id: 1, hide: 1, yes: true }); t.db.exec('UPDATE users SET private = 1 WHERE id = 3; INSERT INTO blocks VALUES (4, 1, 1)');
  assert.deepEqual(await ve(1), [['p1', 10, false], ['p3', null, true], ['p2', null, true]]); assert.deepEqual((await ve(2)).find(p => p[0] === 'p2'), ['p2', 60, true]);
  t.db.exec('INSERT INTO follows VALUES (1, 3, 1)'); assert.deepEqual((await ve(1))[0], ['p3', 40, false]);
  await t.put(2, { id: 1, hide: 1, yes: false }); estante(t, 2, [lido()]); const p2 = (await (await t.get(1, '?id=1')).json()).now.people[0]; assert.deepEqual([p2.handle, p2.pct, p2.done], ['p2', 100, true]);
});

test('spoiler no chat: guarda até onde vai; leitura de outro clube ou ponto inválido não passa', async () => {
  const t = await setup(); for (const i of [1, 2]) { await t.create(i, `Clube ${i}`); cheio(t, i); await t.put(i, { id: i, reading: { ...DUNA, start: 'now' } }); }
  const pede = (fn, body) => fn({ env: t.env, request: new Request('http://localhost/api/club-chat?id=1', { method: body ? 'POST' : 'GET', headers: { Cookie: 'rb_session=s1', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }) }), diz = d => pede(chat.onRequestPost, { id: 1, body: 'morreu', ...d });
  for (const ruim of [{ upto: 0, reading: 1 }, { upto: 10001, reading: 1 }, { upto: 5.5, reading: 1 }, { upto: 500, reading: 2 }, { upto: 500 }]) assert.equal((await diz(ruim)).status, 400);
  assert.equal((await diz({ upto: 3750, reading: 1 })).status, 200); assert.equal((await diz({})).status, 200);
  assert.deepEqual((await (await pede(chat.onRequestGet)).json()).messages.map(m => [m.upto, m.bookTitle]), [[3750, DUNA.title], [null, null]]);
});

test('ranking: pontos por constância, pódio só de quem concluiu, bônus de XP guardado e sem escondidos', async () => {
  const t = await setup(); await t.create(1, 'Clube'); for (const i of [2, 3, 4, 5]) await t.put(i, { id: 1, on: true });
  const { poll } = await (await t.put(1, { id: 1, poll: [DUNA, { title: 'B' }] })).json(); await t.put(2, { id: 1, vote: 0, at: poll.at }); await t.put(1, { id: 1, close: poll.at });
  await t.put(1, { id: 1, reading: { ...DUNA, start: 'now', end: dia(0) } }); // mudou só a data: o voto da enquete continua valendo
  const eu = async i => (await (await t.get(i, '?id=1')).json()); const id = (await eu(1)).now.id; assert.equal((await eu(1)).now.voters, undefined);
  for (const i of [1, 2, 3, 4, 5]) { estante(t, i, [meu({ pct: 50 })]); await t.put(i, { id: 1, join: id, title: meu().title, author: meu().author }); }
  t.db.prepare('UPDATE club_readings SET start_day = ?, end_day = ? WHERE id = ?').run(dia(-9), dia(0), id); t.db.prepare('UPDATE club_readers SET joined = ?').run(dia(-9));
  const leu = (i, dias) => { for (let d = 0; d < dias; d++) t.db.prepare("INSERT INTO book_days VALUES (?, 'duna: edicao especial::frank herbert', ?, 9)").run(i, dia(-d)); };
  leu(1, 3); leu(2, 1); leu(3, 3); leu(4, 9); leu(5, 2);
  assert.deepEqual((await eu(1)).now.people.map(p => [p.handle, p.points, p.rank]), [['p4', 95, 1], ['p1', 65, 2], ['p2', 65, 2], ['p3', 65, 2], ['p5', 60, 5]]); // p2: 50% + 1 dia + voto
  await t.put(5, { id: 1, hide: id, yes: true }); assert.deepEqual((await eu(1)).now.people.at(-1), { name: 'P5', handle: 'p5', avatar: null, me: false, hidden: true, done: false, pct: null, points: null, rank: null });
  const pronto = { ...lido(), date: dia(-1).split('-').reverse().join('/') }; for (const i of [1, 2, 3, 5]) estante(t, i, [pronto]);
  const antes = await xp(t, 1), a5 = await xp(t, 5); t.db.prepare('UPDATE club_readings SET end_day = ?').run(dia(-1));
  const fim = await eu(1); assert.equal(fim.now.settled, 1); assert.deepEqual(t.db.prepare('SELECT user_id AS u, place FROM club_readers ORDER BY 1').all().map(x => [x.u, x.place]), [[1, 1], [2, 1], [3, 1], [4, null], [5, null]]); // p4 leu mais dias, mas não concluiu
  assert.equal(await xp(t, 1), antes + 175 + 200); assert.equal(await xp(t, 5), a5 + 150); // conquistas: Pódio e Anfitrião (25 cada) e No Último Minuto (150) assert.equal(fim.now.you.place, 1);
  estante(t, 4, [pronto]); await settleClub(t.env, 1); assert.equal(await xp(t, 1), antes + 175 + 200); assert.equal(t.db.prepare('SELECT place FROM club_readers WHERE user_id = 4').get().place, null); // depois de fechado, nada muda
  assert.deepEqual(fim.ranking.map(p => p.handle).sort(), ['p1', 'p2', 'p3', 'p4']); assert.deepEqual((await (await t.get(6, '?id=1')).json()).ranking, []);
  assert.equal((await (await sino({ env: t.env, request: new Request('http://localhost/api/notifications', { headers: { Cookie: 'rb_session=s2' } }) })).json()).items.find(n => n.type === 'club_place').place, 1);
});

test('pódio: com menos de 4 participantes não vale XP', async () => {
  const t = await setup(); await t.create(1, 'Clube'); cheio(t); await t.put(1, { id: 1, reading: { ...DUNA, start: 'now' } }); estante(t, 1, [meu()]); await t.put(1, { id: 1, join: 1, title: meu().title, author: meu().author });
  assert.equal((await (await t.get(1, '?id=1')).json()).now.short, 3); const y = dia(-1); t.db.prepare('UPDATE club_readings SET start_day = ?, end_day = ?').run(y, y); t.db.prepare('UPDATE club_readers SET joined = ?').run(y);
  estante(t, 1, [{ ...lido(), date: y.split('-').reverse().join('/') }]); await xp(t, 1); const p = t.db.prepare('SELECT points, place FROM club_readers').get(); assert.deepEqual([p.points, p.place], [150, null]);
});

test('story da leitura: pódio só para quem ficou nele; privado, escondido e bloqueado sem nome nem foto', async () => {
  const t = await setup(); await t.create(1, 'Clube'); for (const i of [2, 3, 4, 5]) await t.put(i, { id: 1, on: true });
  await t.put(1, { id: 1, reading: { ...DUNA, start: 'now' } }); const now = async i => (await (await t.get(i, '?id=1')).json()).now;
  for (const i of [1, 2, 3, 4, 5]) { estante(t, i, [meu()]); await t.put(i, { id: 1, join: 1, title: meu().title, author: meu().author }); }
  assert.equal((await now(1)).story, undefined); // ainda em andamento
  t.db.prepare('UPDATE club_readings SET start_day = ?, end_day = ?').run(dia(-5), dia(-1)); t.db.prepare('UPDATE club_readers SET joined = ?').run(dia(-5));
  const pronto = rating => ({ ...lido(), rating, date: dia(-1).split('-').reverse().join('/') });
  estante(t, 1, [pronto(5)]); estante(t, 2, [pronto(4)]); estante(t, 3, [pronto(4)]); // 4 e 5 não concluíram
  const s = (await now(1)).story; assert.deepEqual([s.readers, s.days, s.done, s.rating, s.faces.length, s.podium.length], [5, 5, 3, 4.3, 5, 3]); assert.equal(s.podium[0].name, 'P1');
  const fora = (await now(4)).story; assert.equal(fora.podium, null); assert.equal(fora.faces[0].name, 'P4'); assert.equal((await now(6)).story, undefined);
  t.db.prepare('UPDATE users SET private = 1 WHERE id = 2').run(); t.db.prepare('UPDATE club_readers SET hidden = 1 WHERE user_id = 5').run(); t.db.prepare('INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (3, 1, 1)').run();
  const p = (await now(1)).story; assert.deepEqual(p.faces.map(f => f.name), ['P1', 'P4']); assert.deepEqual([p.readers, p.done, p.pages], [5, null, null]); assert.deepEqual(p.podium.map(x => [x.place, x.name, x.points]), [[1, 'P1', 150], [1, undefined, undefined], [1, undefined, undefined]]);
  assert.equal(JSON.stringify(p).includes('key'), false);
});

test('conquistas de clube: concluir, pódio, anfitrião, último dia e casa cheia', async () => {
  const t = await setup(); await t.create(6, 'Clube'); for (const i of [1, 2, 3, 4]) await t.put(i, { id: 1, on: true });
  await t.put(6, { id: 1, reading: { ...DUNA, start: 'now' } }); const kinds = async who => (await (await conquistas({ env: t.env, request: new Request('http://localhost/api/achievements', { headers: { Cookie: `rb_session=s${who}` } }) })).json()).items.filter(i => i.g).map(i => i.k).sort();
  for (const i of [1, 2, 3, 4]) { estante(t, i, [meu()]); await t.put(i, { id: 1, join: 1, title: meu().title, author: meu().author }); }
  t.db.prepare('UPDATE club_readings SET start_day = ?, end_day = ?').run(dia(-5), dia(-1)); t.db.prepare('UPDATE club_readers SET joined = ?').run(dia(-5));
  for (const i of [1, 2, 3, 4]) estante(t, i, [{ ...lido(), date: br(dia(i === 1 ? -1 : -2)) }]);
  t.db.prepare("INSERT INTO book_days VALUES (1, 'duna: edicao especial::frank herbert', ?, 9), (2, 'duna: edicao especial::frank herbert', ?, 9), (3, 'duna: edicao especial::frank herbert', ?, 9)").run(dia(-1), dia(-2), dia(-2));
  assert.deepEqual(await kinds(6), ['anfitriao']); // quem criou não participou da leitura
  assert.deepEqual(await kinds(1), ['cheia', 'clube', 'minuto', 'podio']); assert.deepEqual(await kinds(2), ['cheia', 'clube', 'podio']); assert.deepEqual(await kinds(4), ['cheia', 'clube']); // 4º lugar
});

test('histórico: só as leituras que já acabaram, a mais recente primeiro; clube privado mostra só para membros', async () => {
  const t = await setup(); await t.create(1, 'Clube'); await t.put(2, { id: 1, on: true });
  const add = (title, start, end, closed = 0, readers = null) => Number(t.db.prepare("INSERT INTO club_readings (club_id, title, start_day, end_day, closed, settled, readers, created_at) VALUES (1, ?, ?, ?, ?, 1, ?, 1)").run(title, start, end, closed, readers).lastInsertRowid);
  const velho = add('Velho', dia(-60), dia(-40), 0, 7); add('Encerrado hoje', dia(-9), dia(0), 1); add('Atual', dia(-3), dia(5)); add('Próximo', dia(9), null); add('Sem data', null, null);
  t.db.prepare("INSERT INTO club_readers (reading_id, user_id, title, joined, place) VALUES (?, 2, 'Velho', ?, 2)").run(velho, dia(-60));
  const ver = async who => (await (await t.get(who, '?id=1')).json()).past.map(r => [r.title, r.readers, r.joined, r.place]);
  assert.deepEqual(await ver(2), [['Encerrado hoje', 0, 0, null], ['Velho', 7, 1, 2]]); assert.deepEqual(await ver(3), [['Encerrado hoje', 0, 0, null], ['Velho', 7, 0, null]]);
  await t.put(1, { id: 1, name: 'Clube', private: true }); assert.deepEqual(await ver(3), []); assert.equal((await ver(2)).length, 2);
});
