import { currentUser, json, readJson, hasRoom, tooFast, NOT_BLOCKED } from '../_auth.js';

// Conversa do clube: só quem participa lê e escreve, mesmo no clube público. Cada um apaga o que escreveu; administradores apagam qualquer mensagem.
const PAGE = 50;

// Papel no clube: 2 administra, 1 participa, 0 está fora.
const roleIn = async (env, club, me) => (await env.DB.prepare('SELECT 1 + (m.admin = 1 OR c.user_id = m.user_id) AS r FROM club_members m JOIN clubs c ON c.id = m.club_id WHERE m.club_id = ? AND m.user_id = ?').bind(club, me).first())?.r || 0;
async function enter(env, request, club) {
  const user = await currentUser(env, request);
  if (!user) return { error: json({ error: 'Entre na sua conta para ver a conversa.' }, 401) };
  const role = Number.isInteger(club) ? await roleIn(env, club, user.id) : 0;
  return role ? { user, role } : { error: json({ error: 'Participe do clube para ver a conversa.' }, 403) };
}

// GET /api/club-chat?id=<clube>            -> {messages: as 50 últimas, da mais antiga para a mais nova, more: há anteriores}
// GET /api/club-chat?id=<clube>&after=<id> -> as que chegaram depois dessa. &before=<id> -> as 50 anteriores a essa.
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, club = Number(q.get('id')), { user, role, error } = await enter(env, request, club);
  if (error) return error;
  const after = Number(q.get('after')) || 0, before = Number(q.get('before')) || Number.MAX_SAFE_INTEGER;
  const { results } = await env.DB.prepare(`SELECT g.id, g.body, g.upto, r.title AS bookTitle, g.created_at AS at, g.user_id = ?1 AS mine, u.handle, COALESCE(u.display_name, u.name) AS name,
      CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar
    FROM club_messages g JOIN users u ON u.id = g.user_id LEFT JOIN club_readings r ON r.id = g.reading_id WHERE g.club_id = ?2 AND g.id > ?3 AND g.id < ?4 AND ${NOT_BLOCKED('g.user_id')} ORDER BY g.id ${after ? 'ASC' : 'DESC'} LIMIT ${PAGE}`).bind(user.id, club, after, before).all();
  if (!after) results.reverse();
  return json({ messages: results.map(m => ({ ...m, mine: !!m.mine, can: !!m.mine || role > 1 })), more: !after && results.length === PAGE });
}

// POST /api/club-chat {id, body, upto, reading} -> escreve no clube. upto e reading só com spoiler: até que ponto do livro da leitura, de 1 a 10000 (10000 = o livro todo). Quem ainda não chegou lá vê a mensagem borrada (app-10.js).
export async function onRequestPost({ request, env }) {
  const d = await readJson(request, 6000), { user, error } = await enter(env, request, d?.id);
  if (error) return error;
  const body = typeof d.body === 'string' ? d.body.trim().slice(0, 1000) : '';
  if (!body) return json({ error: 'Escreva a mensagem.' }, 400);
  const upto = d.upto ?? null, reading = upto === null ? null : (await env.DB.prepare('SELECT id FROM club_readings WHERE id = ? AND club_id = ?').bind(Number(d.reading) || 0, d.id).first())?.id;
  if (upto !== null && (!reading || !Number.isInteger(upto) || upto < 1 || upto > 10000)) return json({ error: 'Não foi possível marcar o spoiler. Abra o clube de novo e tente outra vez.' }, 400);
  const r = await env.DB.prepare(`INSERT INTO club_messages (club_id, user_id, body, reading_id, upto, created_at) SELECT ?, ?, ?, ?, ?, ? WHERE ${hasRoom('club_messages', user.id)} RETURNING id`).bind(d.id, user.id, body, reading, upto, Date.now()).first();
  return r ? json({ ok: true, id: r.id }) : tooFast();
}

// DELETE /api/club-chat?id=<clube>&m=<mensagem>
export async function onRequestDelete({ request, env }) {
  const q = new URL(request.url).searchParams, club = Number(q.get('id')), { user, role, error } = await enter(env, request, club);
  if (error) return error;
  await env.DB.prepare('DELETE FROM club_messages WHERE id = ?1 AND club_id = ?2 AND (user_id = ?3 OR ?4 > 1)').bind(Number(q.get('m')) || 0, club, user.id, role).run();
  return json({ ok: true });
}
