import { currentUser, json, readJson, safeCover } from '../_auth.js';
import { runs } from '../_conquistas.js';
import { today } from './books.js';

// O que entra de uma leva de posts do Skoob. Comentário do histórico vira "falou sobre um livro" com a página; citação vira citação, sem página.
export function planSkoob(items, now = Date.now()) {
  const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max), seen = new Set(), out = [];
  for (const d of Array.isArray(items) ? items : []) {
    const id = str(d?.id, 60), title = str(d?.title, 300), body = str(d?.body, 2000), cite = d?.kind === 'citation';
    const day = /^(19[5-9]\d|20\d\d)-\d\d-\d\d$/.test(d?.date) ? Date.parse(`${d.date}T12:00:00-03:00`) : NaN;
    if (!id || !title || !body || Number.isNaN(day) || seen.has(id)) continue; // sem data não entra: teria de inventar o dia
    seen.add(id);
    const page = !cite && Number.isInteger(d.page) && d.page > 0 && d.page <= 20000 ? d.page : null;
    out.push({ id, title, author: str(d.author, 200), cover: safeCover(d.cover), genre: str(d.genre, 80), body, at: Math.min(day, now), extra: { ...(cite && { cite: 1 }), page, imported: 1, skoob: id } });
  }
  return out;
}

// Dias de leitura do histórico: só dias que existem e que já passaram.
export function planDays(items, now = Date.now()) {
  const days = new Map(), last = today(new Date(now));
  for (const d of Array.isArray(items) ? items : []) {
    const day = d?.day, t = /^20\d\d-\d\d-\d\d$/.test(day) ? Date.parse(day) : NaN;
    if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== day || day > last) continue;
    days.set(day, Math.max(days.get(day) || 0, Number.isInteger(d.pages) && d.pages > 0 ? Math.min(d.pages, 20000) : 0));
  }
  return [...days].map(([day, pages]) => ({ day, pages }));
}

// POST /api/skoob {days: [{day: 'AAAA-MM-DD', pages}]} (até 3000, todos de uma vez) -> dias de leitura do histórico, só se a maior sequência do Skoob passar da maior daqui; senão nada muda. Dia que já existe fica com o maior número de páginas: repetir não soma.
// POST /api/skoob {posts: [{id, kind: 'citation' | 'talk', title, author, cover, genre, page, body, date: 'AAAA-MM-DD'}]} (até 40 por vez, do mais antigo para o mais novo)
// -> comentários e citações do arquivo do Skoob, com a data original. O id do Skoob fica no post: repetir o arquivo não duplica.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 300_000);
  if (Array.isArray(d?.days) && d.days.length <= 3000) {
    const days = planDays(d.days), best = l => runs(l.map(r => r.day)).best;
    const { results: mine } = await env.DB.prepare('SELECT day FROM reading_days WHERE user_id = ?').bind(user.id).all();
    if (best(days) <= best(mine)) return json({ ok: true, days: 0 });
    await env.DB.prepare(`INSERT INTO reading_days (user_id, day, pages) SELECT ?1, json_extract(value, '$.day'), json_extract(value, '$.pages') FROM json_each(?2) WHERE true
      ON CONFLICT(user_id, day) DO UPDATE SET pages = MAX(pages, excluded.pages)`).bind(user.id, JSON.stringify(days)).run();
    return json({ ok: true, days: days.length });
  }
  if (!Array.isArray(d?.posts) || d.posts.length > 40) return json({ error: 'dados inválidos' }, 400);
  const v = k => `json_extract(j.value, '$.${k}')`;
  const { results } = await env.DB.prepare(`INSERT INTO posts (user_id, kind, book_title, book_author, book_cover, book_genre, body, extra, created_at)
      SELECT ?1, 'text', ${v('title')}, NULLIF(${v('author')}, ''), NULLIF(${v('cover')}, ''), NULLIF(${v('genre')}, ''), ${v('body')}, ${v('extra')}, ${v('at')} FROM json_each(?2) j
      WHERE ${v('id')} NOT IN (SELECT json_extract(extra, '$.skoob') FROM posts WHERE user_id = ?1 AND json_extract(extra, '$.skoob') IS NOT NULL)
      ORDER BY j.key RETURNING id`).bind(user.id, JSON.stringify(planSkoob(d.posts))).all();
  return json({ ok: true, added: results.length });
}
