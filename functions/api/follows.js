import { currentUser, json, readJson, isBlocked } from '../_auth.js';

const card = (env, meId, handle) => env.DB.prepare(
  `SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar, u.banner,
     (SELECT COUNT(*) FROM follows WHERE followee_id = u.id) AS followers,
     (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) AS following,
     (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS posts,
     EXISTS (SELECT 1 FROM follows WHERE follower_id = ?1 AND followee_id = u.id) AS followed,
     EXISTS (SELECT 1 FROM blocks WHERE blocker_id = ?1 AND blocked_id = u.id) AS blocked,
     EXISTS (SELECT 1 FROM blocks WHERE blocker_id = u.id AND blocked_id = ?1) AS blockedMe
   FROM users u WHERE u.handle = ?2`
).bind(meId, handle).first();
const shape = (u, meId) => ({ handle: u.handle, name: u.name, avatar: u.avatar, banner: u.banner, followers: u.followers, following: u.following, posts: u.posts, followed: !!u.followed, blocked: !!u.blocked, me: u.id === meId });

// GET /api/follows?handle=<@> -> cartão da pessoa (seguidores, seguindo, se você segue).
export async function onRequestGet({ request, env }) {
  // Público: é o que abre quando alguém compartilha o link do perfil (/?u=<@>).
  const user = await currentUser(env, request);
  const meId = user ? user.id : 0;
  const handle = (new URL(request.url).searchParams.get('handle') || '').toLowerCase().slice(0, 40);
  const u = handle && await card(env, meId, handle);
  if (!u || u.blockedMe) return json({ error: 'Pessoa não encontrada.' }, 404);
  return json({ user: shape(u, meId) });
}

// PUT /api/follows {handle, on} -> segue ou deixa de seguir.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para seguir pessoas.' }, 401);
  const d = await readJson(request, 300);
  const handle = typeof d?.handle === 'string' ? d.handle.toLowerCase().slice(0, 40) : '';
  const target = handle && await env.DB.prepare('SELECT id FROM users WHERE handle = ?').bind(handle).first();
  if (!target) return json({ error: 'Pessoa não encontrada.' }, 404);
  if (target.id === user.id) return json({ error: 'Você não pode seguir a si mesmo.' }, 400);
  if (d.on && await isBlocked(env, user.id, target.id)) return json({ error: 'Não é possível seguir essa pessoa.' }, 403);
  if (d.on) await env.DB.prepare('INSERT INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, target.id, Date.now()).run();
  else await env.DB.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').bind(user.id, target.id).run();
  return json({ ok: true, user: shape(await card(env, user.id, handle), user.id) });
}
