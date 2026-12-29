import { currentUser, json, readJson, profileOf, safeCover } from '../_auth.js';
import { coversOf } from '../_capas.js';
import { fillCovers } from '../_catalogo.js';
import { deviceKey } from '../_conquistas.js';
import { noIsbn } from './books.js';

// Estantes da pessoa: "Quero ler" (nasce no primeiro livro salvo e some quando esvazia) + as criadas por ela, cada uma com sua ordem.
const MAX_SHELVES = 30, MAX_BOOKS = 1000;
// "Meus livros" (os livros que a pessoa tem, lidos ou não) é uma estante comum com esse nome; o perfil mostra na aba Meus livros, não na lista de estantes.
// "Abandonados" segue a mesma ideia: os livros que a pessoa largou; o perfil mostra numa grade própria e tira esses livros de Lendo e Lidos.
const OWNED = 'Meus livros', ABANDONED = 'Abandonados';
const named = name => s => s.kind === 'custom' && String(s.name || '').trim().toLowerCase() === name.toLowerCase();
const isOwned = named(OWNED), isAbandoned = named(ABANDONED);
async function ensureNamed(env, userId, name) {
  const find = async () => (await env.DB.prepare(`SELECT id FROM shelves WHERE user_id = ? AND kind = 'custom' AND lower(trim(name)) = lower(?) ORDER BY id LIMIT 1`).bind(userId, name).first())?.id;
  return (await find()) || (await env.DB.prepare(`INSERT INTO shelves (user_id, name, kind, position, created_at) VALUES (?, ?, 'custom', 0, ?) RETURNING id`).bind(userId, name, Date.now()).first()).id;
}
const specialShelf = (env, userId, d) => d.owned ? ensureNamed(env, userId, OWNED) : d.abandoned ? ensureNamed(env, userId, ABANDONED) : d.want ? ensureWant(env, userId) : null;
export const bookKey = (title, author) => `${title}|${author || ''}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9|]+/g, ' ').trim();

async function ensureWant(env, userId) {
  // Um comando só: dois pedidos ao mesmo tempo não criam duas estantes.
  await env.DB.prepare(`INSERT INTO shelves (user_id, name, kind, position, created_at)
    SELECT ?1, 'Quero ler', 'want', 0, ?2 WHERE NOT EXISTS (SELECT 1 FROM shelves WHERE user_id = ?1 AND kind = 'want')`).bind(userId, Date.now()).run();
  return (await env.DB.prepare(`SELECT id FROM shelves WHERE user_id = ? AND kind = 'want' ORDER BY id LIMIT 1`).bind(userId).first()).id;
}
// Contas antigas podem ter "Quero ler" repetida: junta os livros na mais antiga (privada, se alguma era).
async function mergeWants(env, userId) {
  const DB = env.DB, first = `(SELECT MIN(id) FROM shelves WHERE user_id = ?1 AND kind = 'want')`;
  const extra = `(SELECT id FROM shelves WHERE user_id = ?1 AND kind = 'want' AND id > ${first})`;
  await DB.batch([
    `UPDATE OR IGNORE shelf_books SET shelf_id = ${first} WHERE shelf_id IN ${extra}`,
    `UPDATE shelves SET private = (SELECT MAX(private) FROM shelves WHERE user_id = ?1 AND kind = 'want') WHERE id = ${first}`,
    `DELETE FROM shelves WHERE id IN ${extra}`
  ].map(sql => DB.prepare(sql).bind(userId)));
}
// Estante privada (private = 1) só aparece para a dona; para os outros, só as públicas.
async function list(env, userId, origin, onlyPublic = false) {
  const load = async () => (await env.DB.prepare('SELECT id, name, kind, position, private FROM shelves WHERE user_id = ? ORDER BY position, id').bind(userId).all()).results;
  let shelves = await load();
  if (shelves.filter(s => s.kind === 'want').length > 1) { await mergeWants(env, userId); shelves = await load(); }
  if (onlyPublic) shelves = shelves.filter(s => !s.private);
  const books = (await env.DB.prepare(
    `SELECT b.shelf_id AS shelfId, b.book_key AS key, b.title, b.author, b.cover, b.position FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id
      WHERE s.user_id = ? ORDER BY b.position, b.added_at DESC`).bind(userId).all()).results;
  if (books.some(b => !b.cover)) { // sem capa: a do nosso catálogo, pelo ISBN que a pessoa tem no livro ou pelo nome
    const codes = new Map((await env.DB.prepare('SELECT book_key AS k, isbn FROM book_isbn WHERE user_id = ?').bind(userId).all().catch(noIsbn)).results.map(r => [r.k, r.isbn]));
    const bald = books.filter(b => !b.cover), full = await fillCovers(env, bald.map(b => ({ title: b.title, author: b.author, isbn: codes.get(deviceKey(b)) || '', cover: '' })), origin);
    bald.forEach((b, i) => { b.cover = full[i].cover; });
  }
  return shelves.map(s => ({ ...s, private: !!s.private, owned: isOwned(s), abandoned: isAbandoned(s), books: books.filter(b => b.shelfId === s.id).map(({ shelfId, ...b }) => b) }))
    .filter(s => s.kind !== 'want' || s.books.length);
}
// Ordem dos blocos de Minhas estantes no perfil (users.shelf_order, db/migrate-016.sql): "top" (Top 3), "read" (Lidos | Meus livros), "ab" (Abandonados) e ids de estantes.
export const cleanOrder = v => [...new Set((Array.isArray(v) ? v : []).map(String).filter(k => /^(top|read|ab|\d{1,12})$/.test(k)))].slice(0, 40);
async function orderOf(env, userId, shelves) {
  try {
    const r = await env.DB.prepare('SELECT shelf_order FROM users WHERE id = ?').bind(userId).first();
    const ids = new Set(shelves.map(s => String(s.id)));
    return cleanOrder(JSON.parse(r?.shelf_order || '[]')).filter(k => !/^\d/.test(k) || ids.has(k)); // estante privada não entra na ordem que os outros veem
  } catch { return []; } // coluna ainda não criada: ordem de sempre
}
const reply = async (env, userId, origin, onlyPublic) => { const shelves = await list(env, userId, origin, onlyPublic); return { shelves, order: await orderOf(env, userId, shelves) }; };
const own = (env, userId, id) => env.DB.prepare('SELECT id, kind FROM shelves WHERE id = ? AND user_id = ?').bind(id, userId).first();

// GET /api/shelves -> as suas. GET /api/shelves?handle=<@> -> as públicas dessa pessoa (todas, se for você).
export async function onRequestGet({ request, env }) {
  const handle = new URL(request.url).searchParams.get('handle');
  if (handle) {
    const { id, me, error } = await profileOf(env, request, handle);
    if (error) return error;
    const out = await reply(env, id, new URL(request.url).origin, id !== me);
    if (id !== me) { // quem visita vê a capa que a pessoa escolheu; a própria pessoa já troca no aparelho e precisa da original
      const own = new Map((await coversOf(env, id)).map(c => [c.bookKey, c.cover]));
      for (const s of out.shelves) for (const b of s.books) b.cover = own.get(deviceKey(b)) || b.cover;
    }
    return json(out);
  }
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  return json(await reply(env, user.id, new URL(request.url).origin));
}

// POST /api/shelves {action, ...}
//   create {name} | rename {id, name} | private {id, on} | delete {id} | order {ids:[...]} | blocks {order:['top', 'read', 'ab', '<id>', ...]}
//   add {shelfId?, owned?, abandoned?, book:{title, author, cover}} (sem shelfId = Quero ler; owned = Meus livros; abandoned = Abandonados)
//   addMany {owned | abandoned | want, books:[...]} (os não lidos, os abandonados e os Quero ler que vêm do CSV) | remove {shelfId, key} | sort {shelfId, keys:[...]}
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para salvar livros.' }, 401);
  const d = await readJson(request, 400000);
  if (!d) return json({ error: 'json' }, 400);
  const str = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '').slice(0, max);
  const DB = env.DB, now = Date.now();

  if (d.action === 'create' || d.action === 'rename') {
    const name = str(d.name, 40);
    if (!name) return json({ error: 'Dê um nome para a estante.' }, 400);
    if (d.action === 'create') {
      const n = (await DB.prepare('SELECT COUNT(*) AS n, COALESCE(MAX(position), 0) AS p FROM shelves WHERE user_id = ?').bind(user.id).first());
      if (n.n >= MAX_SHELVES) return json({ error: `Você pode ter até ${MAX_SHELVES} estantes.` }, 400);
      await DB.prepare(`INSERT INTO shelves (user_id, name, kind, position, created_at) VALUES (?, ?, 'custom', ?, ?)`).bind(user.id, name, n.p + 1, now).run();
    } else {
      if (!(await own(env, user.id, Number(d.id)))) return json({ error: 'Estante não encontrada.' }, 404);
      await DB.prepare('UPDATE shelves SET name = ? WHERE id = ?').bind(name, Number(d.id)).run();
    }
  } else if (d.action === 'private') {
    if (!(await own(env, user.id, Number(d.id)))) return json({ error: 'Estante não encontrada.' }, 404);
    await DB.prepare('UPDATE shelves SET private = ? WHERE id = ?').bind(d.on ? 1 : 0, Number(d.id)).run();
  } else if (d.action === 'delete') {
    const s = await own(env, user.id, Number(d.id));
    if (!s) return json({ error: 'Estante não encontrada.' }, 404);
    if (s.kind === 'want') return json({ error: 'A estante Quero ler não pode ser apagada.' }, 400);
    await DB.prepare('DELETE FROM shelves WHERE id = ?').bind(s.id).run();
  } else if (d.action === 'order') {
    const ids = Array.isArray(d.ids) ? d.ids.map(Number).slice(0, MAX_SHELVES) : [];
    await DB.batch(ids.map((id, i) => DB.prepare('UPDATE shelves SET position = ? WHERE id = ? AND user_id = ?').bind(i, id, user.id)));
  } else if (d.action === 'blocks') {
    const order = cleanOrder(d.order), ids = order.filter(k => /^\d/.test(k)).map(Number);
    try { await DB.prepare('UPDATE users SET shelf_order = ? WHERE id = ?').bind(JSON.stringify(order), user.id).run(); }
    catch (e) { console.error('ordem das estantes', e); return json({ error: 'Falta criar a coluna da ordem no banco (db/migrate-016.sql).' }, 500); }
    // As estantes seguem a mesma ordem no "Salvar em qual estante?".
    if (ids.length) await DB.batch(ids.map((id, i) => DB.prepare('UPDATE shelves SET position = ? WHERE id = ? AND user_id = ?').bind(i, id, user.id)));
  } else if (d.action === 'add') {
    const title = str(d.book?.title, 300), author = str(d.book?.author, 200);
    const cover = safeCover(d.book?.cover);
    if (!title) return json({ error: 'Livro inválido.' }, 400);
    const shelfId = d.shelfId ? Number(d.shelfId) : (await specialShelf(env, user.id, d)) || await ensureWant(env, user.id);
    if (!(await own(env, user.id, shelfId))) return json({ error: 'Estante não encontrada.' }, 404);
    const n = await DB.prepare('SELECT COUNT(*) AS n FROM shelf_books WHERE shelf_id = ?').bind(shelfId).first();
    if (n.n >= MAX_BOOKS) return json({ error: 'Essa estante está cheia.' }, 400);
    // Livro novo entra no começo da estante.
    await DB.prepare(`INSERT INTO shelf_books (shelf_id, book_key, title, author, cover, position, added_at)
      VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COALESCE(MIN(position), 0) - 1 FROM shelf_books WHERE shelf_id = ?1), ?6) ON CONFLICT DO NOTHING`)
      .bind(shelfId, bookKey(title, author), title, author, cover, now).run();
  } else if (d.action === 'addMany') {
    const shelfId = await specialShelf(env, user.id, d);
    if (!shelfId) return json({ error: 'Estante inválida.' }, 400);
    const n = (await DB.prepare('SELECT COUNT(*) AS n FROM shelf_books WHERE shelf_id = ?').bind(shelfId).first()).n;
    const seen = new Set(), rows = [];
    for (const b of Array.isArray(d.books) ? d.books : []) {
      const title = str(b?.title, 300), author = str(b?.author, 200), key = title && bookKey(title, author);
      if (!key || seen.has(key)) continue;
      seen.add(key); rows.push([title, author, safeCover(b?.cover), key]);
      if (n + rows.length >= MAX_BOOKS) break;
    }
    // Repetidos ficam como estão (ON CONFLICT); os novos entram no fim, na ordem do CSV.
    // Um comando só: o plano grátis do Cloudflare limita as consultas por pedido.
    if (rows.length) await DB.prepare(`INSERT INTO shelf_books (shelf_id, book_key, title, author, cover, position, added_at)
      SELECT ?1, value ->> 3, value ->> 0, value ->> 1, value ->> 2, ?2 + key, ?3 FROM json_each(?4) WHERE true ON CONFLICT DO NOTHING`)
      .bind(shelfId, n, now, JSON.stringify(rows)).run();
  } else if (d.action === 'remove' || d.action === 'sort') {
    const shelfId = Number(d.shelfId);
    if (!(await own(env, user.id, shelfId))) return json({ error: 'Estante não encontrada.' }, 404);
    if (d.action === 'remove') await DB.prepare('DELETE FROM shelf_books WHERE shelf_id = ? AND book_key = ?').bind(shelfId, str(d.key, 600)).run();
    else {
      const keys = Array.isArray(d.keys) ? d.keys.slice(0, MAX_BOOKS).map(k => str(k, 600)) : [];
      if (keys.length) await DB.batch(keys.map((k, i) => DB.prepare('UPDATE shelf_books SET position = ? WHERE shelf_id = ? AND book_key = ?').bind(i, shelfId, k)));
    }
  } else return json({ error: 'Ação inválida.' }, 400);

  return json({ ok: true, ...(await reply(env, user.id, new URL(request.url).origin)) });
}
