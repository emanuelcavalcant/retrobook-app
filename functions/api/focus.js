import { currentUser, json, readJson, profileOf, whenOf } from '../_auth.js';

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

// POST /api/focus {bookKey, seconds, pages, at?, ago?} -> guarda uma sessão e devolve o Foco atualizado.
// at: a hora em que o aparelho salvou, que identifica a sessão: se o envio for repetido, ela não entra duas vezes.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 1000);
  const bookKey = typeof d?.bookKey === 'string' ? d.bookKey.trim().slice(0, 300) : '';
  const seconds = Math.round(Number(d?.seconds)), pages = Number(d?.pages);
  if (!bookKey || !Number.isInteger(seconds) || seconds < 1 || seconds > 24 * 3600 || !Number.isInteger(pages) || pages < 1 || pages > 20000) return json({ error: 'Sessão inválida.' }, 400);
  const at = Number.isInteger(d.at) && d.at > 0 ? d.at : Date.now();
  let saved = true;
  await env.DB.prepare('INSERT INTO focus_sessions (user_id, book_key, day, seconds, pages, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE NOT EXISTS (SELECT 1 FROM focus_sessions WHERE user_id = ?1 AND book_key = ?2 AND created_at = ?6)')
    .bind(user.id, bookKey, today(new Date(whenOf(d))), seconds, pages, at).run().catch(e => { noFocus(e); saved = false; });
  return json({ ok: true, saved, focus: await focusOf(env, user.id) });
}

// Ao vivo: enquanto o timer do Foco corre, quem abre o perfil vê "Ao vivo" no card Lendo agora (tabela focus_live, migrate-014).
// O aparelho avisa no play e a cada minuto. Com o site aberto o aviso vale 2 minutos (fechou sem pausar: some sozinho);
// com a tela apagada ou o app em segundo plano, 1 hora, porque a pessoa continua lendo o livro com o celular de lado.
const LIVE_OPEN = 2 * 60e3, LIVE_AWAY = 60 * 60e3;
// Sem a tabela, o site segue igual, só sem o Ao vivo.
const noLive = e => { if (!/no such table: focus_live/i.test(String(e?.message))) throw e; return null; };

// GET /api/focus?handle=<@> -> {live: {bookKey, since} | null}. Mesmas regras do perfil (privado: só quem foi aceito).
export async function onRequestGet({ request, env }) {
  const handle = new URL(request.url).searchParams.get('handle');
  if (!handle) return json({ live: null });
  const { id, error } = await profileOf(env, request, handle);
  if (error) return error;
  const live = await env.DB.prepare('SELECT book_key AS bookKey, since FROM focus_live WHERE user_id = ? AND until > ?').bind(id, Date.now()).first().catch(noLive);
  return json({ live: live || null });
}

// PUT /api/focus {bookKey, since, away} -> está lendo agora (since: quando a sessão começou, sem contar as pausas).
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 1000), now = Date.now();
  const bookKey = typeof d?.bookKey === 'string' ? d.bookKey.trim().slice(0, 300) : '', since = Math.round(Number(d?.since));
  if (!bookKey || !Number.isFinite(since) || since < now - 24 * 3600e3 || since > now + 60e3) return json({ error: 'Pedido inválido.' }, 400);
  await env.DB.prepare(`INSERT INTO focus_live (user_id, book_key, since, until) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET book_key = excluded.book_key, since = excluded.since, until = excluded.until`)
    .bind(user.id, bookKey, Math.min(since, now), now + (d.away === true ? LIVE_AWAY : LIVE_OPEN)).run().catch(noLive);
  return json({ ok: true });
}

// DELETE /api/focus -> pausou, salvou ou fechou o site: o card volta a ser o de sempre.
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  await env.DB.prepare('DELETE FROM focus_live WHERE user_id = ?').bind(user.id).run().catch(noLive);
  return json({ ok: true });
}
