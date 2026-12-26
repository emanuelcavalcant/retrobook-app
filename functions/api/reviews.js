import { currentUser, json, profileOf, readJson, safeCover } from '../_auth.js';
import { bookKey as keyOf } from './shelves.js';

const LIMITS = { key: 300, title: 300, author: 200, cover: 600, body: 2000 };

// GET /api/reviews -> the logged-in person's own reviews. ?handle=<@> -> that person's reviews (public profile).
export async function onRequestGet({ request, env }) {
  const handle = new URL(request.url).searchParams.get('handle');
  const user = handle ? await profileOf(env, request, handle) : await currentUser(env, request);
  if (user?.error) return user.error;
  if (!user) return json({ error: 'login' }, 401);
  const { results } = await env.DB.prepare(
    `SELECT book_key AS bookKey, title, author, cover_url AS coverUrl, rating, body, created_at AS createdAt, updated_at AS updatedAt
       FROM reviews WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1000`
  ).bind(user.id).all();
  return json({ reviews: results });
}

// PUT /api/reviews -> create or update the review of one book.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'json' }, 415);
  const raw = await request.text();
  if (raw.length > 8000) return json({ error: 'grande demais' }, 413);
  let d;
  try { d = JSON.parse(raw); } catch { return json({ error: 'json' }, 400); }

  const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
  const bookKey = str(d.bookKey, LIMITS.key), title = str(d.title, LIMITS.title);
  const author = str(d.author, LIMITS.author), body = str(d.body, LIMITS.body);
  const coverUrl = safeCover(d.coverUrl);
  const rating = Number(d.rating);
  if (!bookKey || !title || !Number.isInteger(rating * 2) || rating < 0.5 || rating > 5) return json({ error: 'dados inválidos' }, 400);

  const now = Date.now();
  const r = await env.DB.prepare(
    `INSERT INTO reviews (user_id, book_key, title, author, cover_url, rating, body, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)
     ON CONFLICT(user_id, book_key) DO UPDATE SET
       title = excluded.title, author = excluded.author, cover_url = excluded.cover_url,
       rating = excluded.rating, body = excluded.body, updated_at = excluded.updated_at`
  ).bind(user.id, bookKey, title, author, coverUrl, rating, body, now).run().catch(e => {
    if (/CHECK/i.test(String(e?.message))) return { blocked: true }; // banco ainda sem a migrate-008: meia estrela sozinha não cabe
    throw e;
  });
  if (r?.blocked) return json({ error: 'A nota de meia estrela sozinha ainda não está liberada. Escolha 1 estrela ou mais.' }, 400);
  return json({ ok: true, updatedAt: now });
}

// O que entra de uma leva de resenhas vindas do CSV. `saved`: avaliações que a conta já tem; `posted`: livros com post de resenha.
// O que a pessoa escreveu aqui vale mais que o arquivo: resenha com texto fica como está; só nota ganha o texto e mantém a nota.
export function planImport(items, saved, posted, now = Date.now()) {
  const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
  const have = new Map(saved.map(r => [r.k, r])), done = new Set(posted.map(p => keyOf(p.title, p.author))), seen = new Set(), reviews = [], posts = [];
  for (const d of Array.isArray(items) ? items : []) {
    const key = str(d?.bookKey, LIMITS.key), title = str(d?.title, LIMITS.title), author = str(d?.author, LIMITS.author), body = str(d?.body, LIMITS.body);
    const old = have.get(key);
    if (!key || !title || seen.has(key) || old?.body || (!body && (old || !d.rating))) continue; // sem texto: só as estrelas (arquivo do Skoob)
    seen.add(key);
    const n = Number(old?.rating || d.rating), rating = Number.isInteger(n * 2) && n >= 0.5 && n <= 5 ? n : null;
    const day = /^(19[5-9]\d|20\d\d)-\d\d-\d\d$/.test(d.date) ? Date.parse(`${d.date}T12:00:00-03:00`) : NaN, at = Number.isNaN(day) ? null : Math.min(day, now);
    const row = { key, title, author, body, rating, cover: safeCover(d.cover), genre: str(d.genre, 80), at: at ?? now };
    if (rating || body) reviews.push(row); // resenha sem nota entra com rating null: a pessoa dá as estrelas depois
    if (body && at != null && !done.has(keyOf(title, author))) posts.push(row); // sem data nenhuma não vira post: teria de inventar o dia
  }
  return { reviews, posts };
}

// POST /api/reviews {reviews: [{bookKey, title, author, cover, genre, rating, body, date: 'AAAA-MM-DD'}]} (até 40 por vez)
// -> resenhas do CSV (Skoob, Goodreads): entram nas avaliações e viram posts com a data original; sem texto, entram só as estrelas. Repetir o arquivo não duplica.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 300_000);
  if (!Array.isArray(d?.reviews) || d.reviews.length > 40) return json({ error: 'dados inválidos' }, 400);
  const [saved, posted] = (await env.DB.batch([
    env.DB.prepare('SELECT book_key AS k, rating, body FROM reviews WHERE user_id = ?').bind(user.id),
    env.DB.prepare(`SELECT book_title AS title, book_author AS author FROM posts WHERE user_id = ? AND kind = 'review'`).bind(user.id)
  ])).map(r => r.results);
  const { reviews, posts } = planImport(d.reviews, saved, posted), v = k => `json_extract(j.value, '$.${k}')`;
  if (reviews.length || posts.length) await env.DB.batch([
    // 0 = sem nota. OR IGNORE: banco ainda sem a migrate-022 recusa o 0, e só essa resenha fica de fora.
    env.DB.prepare(`INSERT OR IGNORE INTO reviews (user_id, book_key, title, author, cover_url, rating, body, created_at, updated_at)
      SELECT ?1, ${v('key')}, ${v('title')}, ${v('author')}, ${v('cover')}, COALESCE(${v('rating')}, 0), ${v('body')}, ${v('at')}, ${v('at')} FROM json_each(?2) j WHERE true
      ON CONFLICT(user_id, book_key) DO UPDATE SET body = excluded.body WHERE reviews.body = ''`).bind(user.id, JSON.stringify(reviews)),
    env.DB.prepare(`INSERT INTO posts (user_id, kind, book_title, book_author, book_cover, book_genre, rating, body, extra, created_at)
      SELECT ?1, 'review', ${v('title')}, NULLIF(${v('author')}, ''), NULLIF(${v('cover')}, ''), NULLIF(${v('genre')}, ''), ${v('rating')}, ${v('body')}, '{"imported":1}', ${v('at')}
      FROM json_each(?2) j ORDER BY ${v('at')}`).bind(user.id, JSON.stringify(posts))
  ]);
  return json({ ok: true, reviews: reviews.length, posts: posts.length, added: new Set([...reviews, ...posts].filter(r => r.body)).size });
}

// DELETE /api/reviews?key=... -> removes one of the person's own reviews.
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!key) return json({ error: 'key' }, 400);
  await env.DB.prepare('DELETE FROM reviews WHERE user_id = ? AND book_key = ?').bind(user.id, key.slice(0, LIMITS.key)).run();
  return json({ ok: true });
}
