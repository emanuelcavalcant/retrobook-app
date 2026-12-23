import { currentUser, json, readJson, userIdByHandle, canSee, NOT_BLOCKED, LEAVING } from '../_auth.js';

// GET /api/social?list=followers|following&handle=<@> -> pessoas (sem quem tem bloqueio com você)
// GET /api/social?list=search&q=<texto>               -> pessoas pelo @ ou pelo nome (até 20)
// GET /api/social?list=blocked                         -> quem você bloqueou
// PUT /api/social {handle, block}                      -> bloqueia (desfaz o seguir nos dois sentidos) ou desbloqueia

const AV = "CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END";
const PEOPLE = `SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar,
  EXISTS (SELECT 1 FROM follows f2 WHERE f2.follower_id = ?1 AND f2.followee_id = u.id) AS followed,
  EXISTS (SELECT 1 FROM follow_requests q WHERE q.follower_id = ?1 AND q.followee_id = u.id) AS requested, u.private FROM users u`;

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const q = new URL(request.url).searchParams, list = q.get('list');
  let rows;
  if (list === 'blocked') {
    rows = (await env.DB.prepare(`${PEOPLE} JOIN blocks b ON b.blocked_id = u.id WHERE b.blocker_id = ?1 AND NOT ${LEAVING('u.id')} ORDER BY b.created_at DESC LIMIT 500`).bind(user.id).all()).results;
  } else if (list === 'followers' || list === 'following') {
    const who = q.get('handle') ? await userIdByHandle(env, q.get('handle'), request) : user.id;
    if (!who) return json({ error: 'Pessoa não encontrada.' }, 404);
    if (!await canSee(env, user.id, who)) return json({ error: 'Este perfil é privado.' }, 403);
    const [mine, other] = list === 'followers' ? ['followee_id', 'follower_id'] : ['follower_id', 'followee_id'];
    rows = (await env.DB.prepare(`${PEOPLE} JOIN follows f ON f.${other} = u.id WHERE f.${mine} = ?2 AND ${NOT_BLOCKED('u.id')} ORDER BY f.created_at DESC LIMIT 500`).bind(user.id, who).all()).results;
  } else if (list === 'search') {
    const t = (q.get('q') || '').trim().replace(/^@/, '').toLowerCase().slice(0, 40);
    if (t.length < 2) return json({ people: [] });
    const like = t.replace(/[\\%_]/g, c => '\\' + c); // o texto digitado não vira curinga do LIKE
    rows = (await env.DB.prepare(`${PEOPLE} WHERE (u.handle LIKE ?2 || '%' ESCAPE '\\' OR u.handle LIKE '%' || ?2 || '%' ESCAPE '\\' OR LOWER(COALESCE(u.display_name, u.name)) LIKE '%' || ?2 || '%' ESCAPE '\\') AND u.handle IS NOT NULL AND ${NOT_BLOCKED('u.id')}
      ORDER BY u.handle = ?3 DESC, u.handle LIKE ?2 || '%' ESCAPE '\\' DESC, (SELECT COUNT(*) FROM follows WHERE followee_id = u.id) DESC LIMIT 20`).bind(user.id, like, t).all()).results;
  } else return json({ error: 'list' }, 400);
  return json({ people: rows.map(r => ({ handle: r.handle, name: r.name, avatar: r.avatar, followed: !!r.followed, requested: !!r.requested, private: !!r.private, me: r.id === user.id })) });
}

export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 300);
  const id = await userIdByHandle(env, d?.handle);
  if (!id || id === user.id) return json({ error: 'Pessoa não encontrada.' }, 404);
  const DB = env.DB;
  if (d.block) await DB.batch([
    DB.prepare('INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, id, Date.now()),
    DB.prepare('DELETE FROM follows WHERE (follower_id = ?1 AND followee_id = ?2) OR (follower_id = ?2 AND followee_id = ?1)').bind(user.id, id),
    DB.prepare('DELETE FROM follow_requests WHERE (follower_id = ?1 AND followee_id = ?2) OR (follower_id = ?2 AND followee_id = ?1)').bind(user.id, id),
  ]);
  else await DB.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').bind(user.id, id).run();
  return json({ ok: true, blocked: !!d.block });
}
