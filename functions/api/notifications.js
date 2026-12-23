import { currentUser, json, NOT_BLOCKED, CAN_SEE } from '../_auth.js';

// GET /api/notifications -> {items, unread}: quem pediu para te seguir (primeiro), te seguiu, curtiu, repostou, repostou com comentário, comentou,
//                           curtiu, respondeu ou repostou seu comentário, ou mencionou você (montado do que já está salvo; sem tabela própria).
//                           open: o post que abre ao tocar (no repost, o de quem repostou). cid: o comentário para mostrar nele.
// PUT /api/notifications -> marca tudo como visto.

const AV = "CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END";
const EVENTS = `
  SELECT 'follow' AS type, f.created_at AS at, f.follower_id AS actor, NULL AS post, NULL AS text, NULL AS open, NULL AS cid FROM follows f WHERE f.followee_id = ?1
  UNION ALL SELECT 'like', l.created_at, l.user_id, l.post_id, NULL, l.post_id, NULL FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id <> ?1
  UNION ALL SELECT r.kind, r.created_at, r.user_id, r.ref_id, r.body, r.id, NULL FROM posts r JOIN posts p ON p.id = r.ref_id WHERE p.user_id = ?1 AND r.kind IN ('repost', 'quote') AND r.user_id <> ?1
  UNION ALL SELECT 'comment', c.created_at, c.user_id, c.post_id, c.body, c.post_id, c.id FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?1 AND c.user_id <> ?1 AND NOT EXISTS (SELECT 1 FROM comment_notes n WHERE n.comment_id = c.id AND n.user_id = ?1)
  UNION ALL SELECT 'comment_like', cl.created_at, cl.user_id, c.post_id, c.body, c.post_id, c.id FROM comment_likes cl JOIN comments c ON c.id = cl.comment_id WHERE c.user_id = ?1 AND cl.user_id <> ?1`;
// Respostas, menções e reposts do seu comentário. À parte por causa do limite de 5 SELECTs do D1. O post que abre tem de estar visível para você.
const TALKS = `
  SELECT n.kind AS type, c.created_at AS at, c.user_id AS actor, c.post_id AS post, c.body AS text, c.post_id AS open, c.id AS cid FROM comment_notes n JOIN comments c ON c.id = n.comment_id WHERE n.user_id = ?1
  UNION ALL SELECT 'comment_quote', r.created_at, r.user_id, r.id, c.body, r.id, NULL FROM posts r JOIN comments c ON c.id = r.comment_id WHERE c.user_id = ?1 AND r.user_id <> ?1`;

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const DB = env.DB;
  // Pedidos para seguir vêm antes de tudo. Consulta à parte: o D1 aceita no máximo 5 SELECTs num UNION.
  const asksQ = DB.prepare(
    `SELECT 'follow_request' AS type, q.created_at AS at, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar
     FROM follow_requests q JOIN users u ON u.id = q.follower_id WHERE q.followee_id = ?1 AND ${NOT_BLOCKED('q.follower_id')} ORDER BY q.created_at DESC LIMIT 100`
  ).bind(user.id);
  const list = (from, also = '') => DB.prepare(
    `SELECT e.type, e.at, e.post, e.text, e.open, e.cid, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar,
       p.book_title AS title, p.body AS postBody, p.kind AS postKind
     FROM (${from}) e JOIN users u ON u.id = e.actor LEFT JOIN posts p ON p.id = e.post
     WHERE ${NOT_BLOCKED('e.actor')} ${also} ORDER BY e.at DESC LIMIT 60`
  ).bind(user.id);
  const [{ results: [me] }, { results: asks }, { results: events }, { results: talks }] = await DB.batch([DB.prepare('SELECT notif_seen_at AS t FROM users WHERE id = ?').bind(user.id), asksQ, list(EVENTS), list(TALKS, `AND ${NOT_BLOCKED('p.user_id')} AND ${CAN_SEE('p.user_id')}`)]);
  const seen = me?.t || 0;
  const results = [...asks, ...[...events, ...talks].sort((a, b) => b.at - a.at).slice(0, 60)];
  return json({ items: results.map(r => ({ ...r, unread: r.at > seen })), unread: results.filter(r => r.at > seen).length });
}

export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  await env.DB.prepare('UPDATE users SET notif_seen_at = ? WHERE id = ?').bind(Date.now(), user.id).run();
  return json({ ok: true });
}
