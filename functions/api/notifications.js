import { currentUser, json, NOT_BLOCKED } from '../_auth.js';

// GET /api/notifications -> {items, unread}: quem te seguiu, curtiu, repostou, repostou com comentário, comentou
//                           ou curtiu seu comentário (montado do que já está salvo; sem tabela própria).
// PUT /api/notifications -> marca tudo como visto.

const AV = "CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END";
const EVENTS = `
  SELECT 'follow' AS type, f.created_at AS at, f.follower_id AS actor, NULL AS post, NULL AS text FROM follows f WHERE f.followee_id = ?1
  UNION ALL SELECT 'like', l.created_at, l.user_id, l.post_id, NULL FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id <> ?1
  UNION ALL SELECT r.kind, r.created_at, r.user_id, r.ref_id, r.body FROM posts r JOIN posts p ON p.id = r.ref_id WHERE p.user_id = ?1 AND r.kind IN ('repost', 'quote') AND r.user_id <> ?1
  UNION ALL SELECT 'comment', c.created_at, c.user_id, c.post_id, c.body FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?1 AND c.user_id <> ?1
  UNION ALL SELECT 'comment_like', cl.created_at, cl.user_id, c.post_id, c.body FROM comment_likes cl JOIN comments c ON c.id = cl.comment_id WHERE c.user_id = ?1 AND cl.user_id <> ?1`;

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const seen = (await env.DB.prepare('SELECT notif_seen_at AS t FROM users WHERE id = ?').bind(user.id).first())?.t || 0;
  const { results } = await env.DB.prepare(
    `SELECT e.type, e.at, e.post, e.text, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar,
       p.book_title AS title, p.body AS postBody, p.kind AS postKind
     FROM (${EVENTS}) e JOIN users u ON u.id = e.actor LEFT JOIN posts p ON p.id = e.post
     WHERE ${NOT_BLOCKED('e.actor')} ORDER BY e.at DESC LIMIT 60`
  ).bind(user.id).all();
  return json({ items: results.map(r => ({ ...r, unread: r.at > seen })), unread: results.filter(r => r.at > seen).length });
}

export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  await env.DB.prepare('UPDATE users SET notif_seen_at = ? WHERE id = ?').bind(Date.now(), user.id).run();
  return json({ ok: true });
}
