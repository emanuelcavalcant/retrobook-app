import { currentUser, json, readJson, isHidden } from '../_auth.js';
import { pushTo } from '../_push.js';

// PUT /api/likes {postId, on} -> curte ou descurte um post. Devolve o total novo.
export async function onRequestPut(ctx) {
  const { request, env } = ctx;
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para curtir.' }, 401);
  const d = await readJson(request, 200);
  const postId = Number(d?.postId);
  if (!Number.isInteger(postId) || postId < 1) return json({ error: 'post' }, 400);
  const post = await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(postId).first();
  if (!post || await isHidden(env, user.id, post.user_id)) return json({ error: 'Esse post não existe mais.' }, 404);
  if (d.on && (await env.DB.prepare('INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, postId, Date.now()).run()).meta.changes && post.user_id !== user.id) pushTo(ctx, [post.user_id]);
  else await env.DB.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').bind(user.id, postId).run();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?').bind(postId).first();
  return json({ ok: true, likes: n, liked: !!d.on });
}
