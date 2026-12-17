import { currentUser, json, readJson } from '../_auth.js';

const today = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); // como em books.js (aqui sem importar, para não dar import circular)

// Foco: sessões cronometradas de leitura. A página em si é salva pelo PUT /api/books; aqui fica só o tempo e as páginas da sessão.

// Enquanto a tabela focus_sessions (migrate-011) não existir no banco, o Foco segue funcionando sem a previsão pelo tempo.
export const noFocus = e => { if (!/no such table: focus_sessions/i.test(String(e?.message))) throw e; return { results: [] }; };

// {bookKey: {sec, pages, days: {dia: segundos}}}: total de cada livro e o tempo por dia dos últimos 14 dias.
export async function focusOf(env, userId) {
  const out = {}, since = today(new Date(Date.now() - 14 * 864e5));
  const { results } = await env.DB.prepare('SELECT book_key AS k, day, SUM(seconds) AS s, SUM(pages) AS p FROM focus_sessions WHERE user_id = ? GROUP BY book_key, day').bind(userId).all().catch(noFocus);
  for (const r of results) {
    const f = out[r.k] ||= { sec: 0, pages: 0, days: {} };
    f.sec += r.s; f.pages += r.p;
    if (r.day > since) f.days[r.day] = r.s;
  }
  return out;
}

// POST /api/focus {bookKey, seconds, pages} -> guarda uma sessão e devolve o Foco atualizado.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 1000);
  const bookKey = typeof d?.bookKey === 'string' ? d.bookKey.trim().slice(0, 300) : '';
  const seconds = Math.round(Number(d?.seconds)), pages = Number(d?.pages);
  if (!bookKey || !Number.isInteger(seconds) || seconds < 1 || seconds > 24 * 3600 || !Number.isInteger(pages) || pages < 1 || pages > 20000) return json({ error: 'Sessão inválida.' }, 400);
  let saved = true;
  await env.DB.prepare('INSERT INTO focus_sessions (user_id, book_key, day, seconds, pages, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(user.id, bookKey, today(), seconds, pages, Date.now()).run().catch(e => { noFocus(e); saved = false; });
  return json({ ok: true, saved, focus: await focusOf(env, user.id) });
}
