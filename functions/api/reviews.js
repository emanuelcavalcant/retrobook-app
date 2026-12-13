import { currentUser, json, userIdByHandle, safeCover } from '../_auth.js';

const LIMITS = { key: 300, title: 300, author: 200, cover: 600, body: 2000 };

// GET /api/reviews -> the logged-in person's own reviews. ?handle=<@> -> that person's reviews (public profile).
export async function onRequestGet({ request, env }) {
  const handle = new URL(request.url).searchParams.get('handle');
  const user = handle ? { id: await userIdByHandle(env, handle, request) } : await currentUser(env, request);
  if (handle && !user.id) return json({ error: 'Pessoa não encontrada.' }, 404);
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

// DELETE /api/reviews?key=... -> removes one of the person's own reviews.
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!key) return json({ error: 'key' }, 400);
  await env.DB.prepare('DELETE FROM reviews WHERE user_id = ? AND book_key = ?').bind(user.id, key.slice(0, LIMITS.key)).run();
  return json({ ok: true });
}
