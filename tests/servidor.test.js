// Servidor: perfil privado, bloqueio e "só a pessoa mexe no que é dela", com um banco de mentira igual ao do D1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './apoio/d1.js';
import { pessoa, pedido } from './apoio/pessoas.js';
import * as library from '../functions/api/library.js';
import * as shelves from '../functions/api/shelves.js';
import * as posts from '../functions/api/posts.js';
import * as comments from '../functions/api/comments.js';
import * as social from '../functions/api/social.js';

const novoSite = () => ({ DB: fakeD1() });
const chama = (fn, env, path, opts) => fn({ request: pedido(path, opts), env, waitUntil() {} });
const estante = (env, id) => env.DB.sqlite.prepare(`INSERT INTO user_library (user_id, data, updated_at) VALUES (?, '[{"title":"Livro secreto","status":"read"}]', 1)`).run(id);
const post = (env, id) => env.DB.sqlite.prepare(`INSERT INTO posts (user_id, kind, body, created_at) VALUES (?, 'text', 'oi', 1) RETURNING id`).get(id).id;

test('Perfil privado: estante escondida de quem não segue, visível para a dona e para quem foi aceito', async () => {
  const env = novoSite();
  const ana = await pessoa(env, { privado: true }), bia = await pessoa(env), caio = await pessoa(env);
  await estante(env, ana.id);
  env.DB.sqlite.prepare('INSERT INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, 1)').run(caio.id, ana.id);
  const ver = quem => chama(library.onRequestGet, env, `/api/library?handle=${ana.handle}`, { quem });
  assert.equal((await ver(bia)).status, 403);
  assert.equal((await ver(undefined)).status, 403); // visitante sem login
  assert.equal((await (await ver(ana)).json()).books.length, 1);
  assert.equal((await (await ver(caio)).json()).books.length, 1);
});

test('Bloqueio: quem foi bloqueado não acha o perfil, e quem bloqueou também não', async () => {
  const env = novoSite();
  const ana = await pessoa(env), bia = await pessoa(env);
  await estante(env, ana.id);
  const r = await chama(social.onRequestPut, env, '/api/social', { quem: ana, method: 'PUT', body: { handle: bia.handle, block: true } });
  assert.equal(r.status, 200);
  assert.equal((await chama(library.onRequestGet, env, `/api/library?handle=${ana.handle}`, { quem: bia })).status, 404);
  assert.equal((await chama(library.onRequestGet, env, `/api/library?handle=${bia.handle}`, { quem: ana })).status, 404);
});

test('Bloqueio: quem foi bloqueado não comenta nos posts de quem bloqueou', async () => {
  const env = novoSite();
  const ana = await pessoa(env), bia = await pessoa(env);
  const id = post(env, ana.id);
  await chama(social.onRequestPut, env, '/api/social', { quem: ana, method: 'PUT', body: { handle: bia.handle, block: true } });
  const r = await chama(comments.onRequestPost, env, '/api/comments', { quem: bia, method: 'POST', body: { postId: id, body: 'oi' } });
  assert.equal(r.status, 404);
});

test('Estante privada não aparece para outras pessoas', async () => {
  const env = novoSite();
  const ana = await pessoa(env), bia = await pessoa(env);
  await chama(shelves.onRequestPost, env, '/api/shelves', { quem: ana, method: 'POST', body: { action: 'create', name: 'Segredo' } });
  const { id } = env.DB.sqlite.prepare(`SELECT id FROM shelves WHERE user_id = ? AND name = 'Segredo'`).get(ana.id);
  await chama(shelves.onRequestPost, env, '/api/shelves', { quem: ana, method: 'POST', body: { action: 'private', id, on: true } });
  const deBia = await (await chama(shelves.onRequestGet, env, `/api/shelves?handle=${ana.handle}`, { quem: bia })).json();
  assert.ok(!deBia.shelves.some(s => s.name === 'Segredo'));
  const daAna = await (await chama(shelves.onRequestGet, env, `/api/shelves?handle=${ana.handle}`, { quem: ana })).json();
  assert.ok(daAna.shelves.some(s => s.name === 'Segredo'));
});

test('Só a dona renomeia, apaga ou põe livro na estante', async () => {
  const env = novoSite();
  const ana = await pessoa(env), bia = await pessoa(env);
  await chama(shelves.onRequestPost, env, '/api/shelves', { quem: ana, method: 'POST', body: { action: 'create', name: 'Favoritos' } });
  const { id } = env.DB.sqlite.prepare('SELECT id FROM shelves WHERE user_id = ?').get(ana.id);
  for (const body of [{ action: 'rename', id, name: 'Hackeado' }, { action: 'delete', id }, { action: 'add', shelfId: id, book: { title: 'Intruso' } }]) {
    const r = await chama(shelves.onRequestPost, env, '/api/shelves', { quem: bia, method: 'POST', body });
    assert.equal(r.status, 404, body.action);
  }
  assert.equal(env.DB.sqlite.prepare('SELECT name FROM shelves WHERE id = ?').get(id).name, 'Favoritos');
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM shelf_books').get().n, 0);
});

test('Só quem postou apaga o post', async () => {
  const env = novoSite();
  const ana = await pessoa(env), bia = await pessoa(env);
  const id = post(env, ana.id);
  await chama(posts.onRequestDelete, env, `/api/posts?id=${id}`, { quem: bia, method: 'DELETE' });
  assert.ok(env.DB.sqlite.prepare('SELECT 1 FROM posts WHERE id = ?').get(id), 'post de outra pessoa não pode sumir');
  await chama(posts.onRequestDelete, env, `/api/posts?id=${id}`, { quem: ana, method: 'DELETE' });
  assert.equal(env.DB.sqlite.prepare('SELECT 1 FROM posts WHERE id = ?').get(id), undefined);
});

test('Comentário: apaga quem comentou ou a dona do post, mais ninguém', async () => {
  const env = novoSite();
  const ana = await pessoa(env), bia = await pessoa(env), caio = await pessoa(env);
  const p = post(env, ana.id);
  const c = await (await chama(comments.onRequestPost, env, '/api/comments', { quem: bia, method: 'POST', body: { postId: p, body: 'Amei!' } })).json();
  const existe = () => !!env.DB.sqlite.prepare('SELECT 1 FROM comments WHERE id = ?').get(c.id);
  await chama(comments.onRequestDelete, env, `/api/comments?id=${c.id}`, { quem: caio, method: 'DELETE' });
  assert.ok(existe(), 'Caio não pode apagar');
  await chama(comments.onRequestDelete, env, `/api/comments?id=${c.id}`, { quem: ana, method: 'DELETE' });
  assert.ok(!existe(), 'a dona do post pode apagar');
});

test('Sem login não dá para escrever nada', async () => {
  const env = novoSite();
  assert.equal((await chama(shelves.onRequestPost, env, '/api/shelves', { method: 'POST', body: { action: 'create', name: 'x' } })).status, 401);
  assert.equal((await chama(posts.onRequestDelete, env, '/api/posts?id=1', { method: 'DELETE' })).status, 401);
  assert.equal((await chama(comments.onRequestPost, env, '/api/comments', { method: 'POST', body: { postId: 1, body: 'x' } })).status, 401);
});
