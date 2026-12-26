import { currentUser, json, readJson, isHidden, NOT_BLOCKED, CAN_SEE, SEES_COMMENT, hasRoom, tooFast } from '../_auth.js';
import { pushTo } from '../_push.js';

// Comentários de um post, com respostas (um nível só: responder a uma resposta fica no mesmo grupo) e menções com @.
// GET    /api/comments?post=<id>                  -> {comments}, em ordem; as respostas trazem parentId
// POST   /api/comments {postId, body, parentId?}  -> comenta ou responde
// PUT    /api/comments {commentId, on}            -> curte ou descurte um comentário
// DELETE /api/comments?id=<id>                    -> apaga o seu comentário (e as respostas a ele)

const AV = "CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END";

async function postOf(env, id) {
  return Number.isInteger(id) && id > 0 ? env.DB.prepare('SELECT id, user_id FROM posts WHERE id = ?').bind(id).first() : null;
}

const WHO = `u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar`;
const SHUT = `CASE WHEN ${NOT_BLOCKED('c.user_id')} THEN 'private' ELSE 'gone' END`; // por que não aparece: perfil privado, ou bloqueio/conta em exclusão

// Comentários de vários posts [{id, user_id}] que `meId` já pode ver: Map id do post -> lista. Também vai junto com os posts das notificações (posts.js).
// Comentário que `meId` não pode ver sai da lista; se alguém respondeu, fica só {id, hidden}, sem dizer de quem é nem o que diz.
export async function commentsOf(env, meId, posts, max = 300) {
  const out = new Map(posts.map(p => [p.id, []])), owner = new Map(posts.map(p => [p.id, p.user_id]));
  const { results } = posts.length ? await env.DB.prepare(
    `SELECT c.id, c.post_id AS postId, c.parent_id AS parentId, c.body, c.created_at AS createdAt, c.user_id AS userId, ${WHO},
       CASE WHEN ${SEES_COMMENT('c')} THEN NULL ELSE ${SHUT} END AS hidden,
       (SELECT COUNT(*) FROM comment_likes l WHERE l.comment_id = c.id) AS likes,
       (SELECT COUNT(*) FROM posts r WHERE r.comment_id = c.id) AS reposts,
       (SELECT group_concat(t.handle) FROM comment_notes n JOIN users t ON t.id = n.user_id WHERE n.comment_id = c.id) AS tags,
       EXISTS (SELECT 1 FROM comment_likes l WHERE l.comment_id = c.id AND l.user_id = ?1) AS liked
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post_id IN (${posts.map(() => '?').join(',')}) ORDER BY c.id LIMIT ${max}`
  ).bind(meId, ...posts.map(p => p.id)).all() : { results: [] };
  const answered = new Set(results.filter(c => !c.hidden).map(c => c.parentId));
  for (const { postId, userId, hidden, tags, ...c } of results) {
    if (!hidden) out.get(postId).push({ ...c, liked: !!c.liked, mine: userId === meId, author: userId === owner.get(postId), tags: tags ? tags.split(',') : [] });
    else if (answered.has(c.id)) out.get(postId).push({ id: c.id, parentId: null, hidden });
  }
  return out;
}

// Os comentários citados em reposts, como aparecem para `meId`: Map id -> {id, postId, kind: 'comment', ...} ou {hidden}. Vale a regra do comentário e a do post em que ele está.
export async function quotedComments(env, meId, ids) {
  if (!ids.length) return new Map();
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.post_id AS postId, c.body, c.created_at AS createdAt, ${WHO},
       CASE WHEN ${SEES_COMMENT('c')} AND ${NOT_BLOCKED('p.user_id')} AND ${CAN_SEE('p.user_id')} THEN NULL WHEN ${NOT_BLOCKED('p.user_id')} THEN ${SHUT} ELSE 'gone' END AS hidden
     FROM comments c JOIN users u ON u.id = c.user_id JOIN posts p ON p.id = c.post_id WHERE c.id IN (${ids.map(() => '?').join(',')})`
  ).bind(meId, ...ids).all();
  return new Map(results.map(({ hidden, ...c }) => [c.id, hidden ? { hidden } : { ...c, kind: 'comment' }]));
}

// O comentário, se `meId` pode ver (senão, null).
export const commentFor = async (env, meId, id) => Number.isInteger(id) && id > 0 ? env.DB.prepare(
  `SELECT c.id, c.post_id, c.parent_id, c.user_id FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ?2 AND ${SEES_COMMENT('c')} AND ${NOT_BLOCKED('p.user_id')} AND ${CAN_SEE('p.user_id')}`
).bind(meId, id).first() : null;

// @s do texto, até 10. "@ana." no fim da frase vale como ana; e-mail não conta.
export const mentionsIn = body => [...new Set([...body.toLowerCase().matchAll(/(?<![a-z0-9._@])@([a-z0-9._]{3,20})/g)].map(m => m[1]))].slice(0, 10);

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para ver os comentários.' }, 401);
  const post = await postOf(env, Number(new URL(request.url).searchParams.get('post')));
  if (!post || await isHidden(env, user.id, post.user_id)) return json({ error: 'Esse post não existe mais.' }, 404);
  return json({ comments: (await commentsOf(env, user.id, [post])).get(post.id) });
}

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para comentar.' }, 401);
  const d = await readJson(request, 2000);
  const body = typeof d?.body === 'string' ? d.body.trim().slice(0, 500) : '';
  if (!body) return json({ error: 'Escreva o comentário.' }, 400);
  const post = await postOf(env, Number(d.postId));
  if (!post || await isHidden(env, user.id, post.user_id)) return json({ error: 'Esse post não existe mais.' }, 404);
  const to = d.parentId == null ? null : await commentFor(env, user.id, Number(d.parentId));
  if (d.parentId != null && to?.post_id !== post.id) return json({ error: 'Esse comentário não existe mais.' }, 404);
  const r = await env.DB.prepare(`INSERT INTO comments (post_id, user_id, body, created_at, parent_id) SELECT ?, ?, ?, ?, ? WHERE ${hasRoom('comments', user.id)} RETURNING id`)
    .bind(post.id, user.id, body, Date.now(), to ? to.parent_id || to.id : null).first();
  if (!r) return tooFast();
  // Quem avisar: a pessoa respondida e as mencionadas. A chave (comentário, pessoa) garante um aviso só; a resposta entra primeiro.
  const notes = [], add = 'INSERT INTO comment_notes (comment_id, user_id, kind)';
  if (to && to.user_id !== user.id) notes.push(env.DB.prepare(`${add} VALUES (?, ?, 'reply')`).bind(r.id, to.user_id));
  for (const h of mentionsIn(body)) notes.push(env.DB.prepare(
    `${add} SELECT ?2, u.id, 'mention' FROM users u WHERE u.handle IN (?3, ?4) AND u.id <> ?1 AND ${NOT_BLOCKED('u.id')} ORDER BY u.handle = ?3 DESC LIMIT 1 ON CONFLICT DO NOTHING`
  ).bind(user.id, r.id, h, h.replace(/\.+$/, '')));
  if (notes.length) await env.DB.batch(notes);
  const told = notes.length ? (await env.DB.prepare('SELECT user_id FROM comment_notes WHERE comment_id = ?').bind(r.id).all()).results.map(x => x.user_id) : [];
  pushTo(ctx, [...told, ...(post.user_id !== user.id ? [post.user_id] : [])]);
  return json({ ok: true, id: r.id });
}

export async function onRequestPut(ctx) {
  const { request, env } = ctx;
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para curtir.' }, 401);
  const d = await readJson(request, 200);
  const id = Number(d?.commentId);
  const c = await commentFor(env, user.id, id);
  if (!c) return json({ error: 'Esse comentário não existe mais.' }, 404);
  if (d.on && (await env.DB.prepare('INSERT INTO comment_likes (user_id, comment_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, id, Date.now()).run()).meta.changes && c.user_id !== user.id) pushTo(ctx, [c.user_id]);
  else await env.DB.prepare('DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?').bind(user.id, id).run();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM comment_likes WHERE comment_id = ?').bind(id).first();
  return json({ ok: true, likes: n, liked: !!d.on });
}

export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const id = Number(new URL(request.url).searchParams.get('id'));
  await env.DB.prepare('DELETE FROM comments WHERE id = ? AND user_id = ?').bind(id, user.id).run(); // as respostas saem junto (ON DELETE CASCADE)
  return json({ ok: true });
}
