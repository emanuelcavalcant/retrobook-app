import { currentUser, json, readJson, isBlocked, isHidden, NOT_BLOCKED, hasRoom, tooFast } from '../_auth.js';

// Comentários de um post.
// GET    /api/comments?post=<id>        -> {comments}
// POST   /api/comments {postId, body}   -> comenta
// PUT    /api/comments {commentId, on}  -> curte ou descurte um comentário
// DELETE /api/comments?id=<id>          -> apaga (quem comentou ou o dono do post)

const AV = "CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END";

async function postOf(env, id) {
  return Number.isInteger(id) && id > 0 ? env.DB.prepare('SELECT id, user_id FROM posts WHERE id = ?').bind(id).first() : null;
}

// Comentários de vários posts [{id, user_id}] que `meId` já pode ver: Map id do post -> lista. Também vai junto com os posts das notificações (posts.js).
export async function commentsOf(env, meId, posts, max = 300) {
  const out = new Map(posts.map(p => [p.id, []])), owner = new Map(posts.map(p => [p.id, p.user_id]));
  const { results } = posts.length ? await env.DB.prepare(
    `SELECT c.id, c.post_id AS postId, c.body, c.created_at AS createdAt, c.user_id AS userId, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar,
       (SELECT COUNT(*) FROM comment_likes l WHERE l.comment_id = c.id) AS likes,
       EXISTS (SELECT 1 FROM comment_likes l WHERE l.comment_id = c.id AND l.user_id = ?1) AS liked
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post_id IN (${posts.map(() => '?').join(',')}) AND ${NOT_BLOCKED('c.user_id')} ORDER BY c.id LIMIT ${max}`
  ).bind(meId, ...posts.map(p => p.id)).all() : { results: [] };
  for (const { postId, userId, ...c } of results) out.get(postId).push({ ...c, liked: !!c.liked, mine: userId === meId, canDelete: userId === meId || owner.get(postId) === meId });
  return out;
}

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para ver os comentários.' }, 401);
  const post = await postOf(env, Number(new URL(request.url).searchParams.get('post')));
  if (!post || await isHidden(env, user.id, post.user_id)) return json({ error: 'Esse post não existe mais.' }, 404);
  return json({ comments: (await commentsOf(env, user.id, [post])).get(post.id) });
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para comentar.' }, 401);
  const d = await readJson(request, 2000);
  const body = typeof d?.body === 'string' ? d.body.trim().slice(0, 500) : '';
  if (!body) return json({ error: 'Escreva o comentário.' }, 400);
  const post = await postOf(env, Number(d.postId));
  if (!post || await isHidden(env, user.id, post.user_id)) return json({ error: 'Esse post não existe mais.' }, 404);
  const r = await env.DB.prepare(`INSERT INTO comments (post_id, user_id, body, created_at) SELECT ?, ?, ?, ? WHERE ${hasRoom('comments', user.id)} RETURNING id`).bind(post.id, user.id, body, Date.now()).first();
  if (!r) return tooFast();
  return json({ ok: true, id: r.id });
}

export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para curtir.' }, 401);
  const d = await readJson(request, 200);
  const id = Number(d?.commentId);
  const c = Number.isInteger(id) && await env.DB.prepare('SELECT c.user_id AS author, p.user_id AS owner FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ?').bind(id).first();
  if (!c || await isBlocked(env, user.id, c.author) || await isHidden(env, user.id, c.owner)) return json({ error: 'Esse comentário não existe mais.' }, 404);
  if (d.on) await env.DB.prepare('INSERT INTO comment_likes (user_id, comment_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, id, Date.now()).run();
  else await env.DB.prepare('DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?').bind(user.id, id).run();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM comment_likes WHERE comment_id = ?').bind(id).first();
  return json({ ok: true, likes: n, liked: !!d.on });
}

export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const id = Number(new URL(request.url).searchParams.get('id'));
  await env.DB.prepare('DELETE FROM comments WHERE id = ?1 AND (user_id = ?2 OR post_id IN (SELECT id FROM posts WHERE user_id = ?2))').bind(id, user.id).run();
  return json({ ok: true });
}
