import { currentUser, json, readJson, isBlocked, themeOf, bioOf, hasRoom, tooFast, LEAVING, CREATOR_ID } from '../_auth.js';
import { pushTo } from '../_push.js';

const card = (env, meId, handle) => env.DB.prepare(
  `SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar, u.banner, u.private,
     (SELECT COUNT(*) FROM follows f WHERE f.followee_id = u.id AND NOT ${LEAVING('f.follower_id')}) AS followers,
     (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id AND NOT ${LEAVING('f.followee_id')}) AS following,
     (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS posts,
     EXISTS (SELECT 1 FROM follows WHERE follower_id = ?1 AND followee_id = u.id) AS followed,
     EXISTS (SELECT 1 FROM follow_requests WHERE follower_id = ?1 AND followee_id = u.id) AS requested,
     EXISTS (SELECT 1 FROM blocks WHERE blocker_id = ?1 AND blocked_id = u.id) AS blocked,
     EXISTS (SELECT 1 FROM blocks WHERE blocker_id = u.id AND blocked_id = ?1) AS blockedMe
   FROM users u WHERE u.handle = ?2 AND NOT ${LEAVING('u.id')}`
).bind(meId, handle).first();
const shape = (u, meId) => ({ handle: u.handle, name: u.name, avatar: u.avatar, banner: u.banner, followers: u.followers, following: u.following, posts: u.posts, followed: !!u.followed, requested: !!u.requested, private: !!u.private, blocked: !!u.blocked, me: u.id === meId, creator: u.id === CREATOR_ID });

// Perfil privado para quem não foi aceito: de leitura, só lidos, páginas e nota média. As mesmas contas do renderProfile (app-2).
const key = (title, author) => `${title}::${author || ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9:]+/g, ' ').trim();
export function statsOf(books, reviews, abandoned) {
  const left = new Set(abandoned.map(b => key(b.title, b.author))), rates = new Map(reviews.map(r => [r.k, r.rating]));
  const read = books.filter(b => (b.status === 'read' || b.past?.length) && !left.has(key(b.title, b.author)));
  const rated = read.map(b => rates.get(key(b.title, b.author)) || b.rating).filter(n => n > 0);
  return { read: read.length, pages: read.reduce((s, b) => s + (b.pages || 0) * ((b.past?.length || 0) + (b.status === 'read' ? 1 : 0)), 0), avg: rated.length ? rated.reduce((s, n) => s + n, 0) / rated.length : 0 };
}
async function lockedStats(env, id) {
  const [lib, reviews, abandoned] = await env.DB.batch([
    env.DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(id),
    env.DB.prepare('SELECT book_key AS k, rating FROM reviews WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1000').bind(id),
    env.DB.prepare("SELECT b.title, b.author FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id WHERE s.user_id = ? AND s.kind = 'custom' AND lower(trim(s.name)) = 'abandonados'").bind(id),
  ]);
  return statsOf(lib.results[0] ? JSON.parse(lib.results[0].data) : [], reviews.results, abandoned.results);
}

// GET /api/follows?handle=<@> -> cartão da pessoa (seguidores, seguindo, se você segue).
export async function onRequestGet({ request, env }) {
  // Público: é o que abre quando alguém compartilha o link do perfil (/?u=<@>).
  const user = await currentUser(env, request);
  const meId = user ? user.id : 0;
  const handle = (new URL(request.url).searchParams.get('handle') || '').toLowerCase().slice(0, 40);
  const u = handle && await card(env, meId, handle);
  if (!u || u.blockedMe) return json({ error: 'Pessoa não encontrada.' }, 404);
  const locked = u.private && !u.followed && u.id !== meId;
  return json({ user: { ...shape(u, meId), bio: await bioOf(env, u.id), theme: await themeOf(env, u.id), ...(locked && { locked, stats: await lockedStats(env, u.id) }) } });
}

// PUT /api/follows {handle, on}     -> segue ou deixa de seguir. Perfil privado: vira pedido (on: false também cancela o pedido).
// PUT /api/follows {handle, accept} -> aceita (true) ou recusa (false) o pedido dessa pessoa para te seguir.
export async function onRequestPut(ctx) {
  const { request, env } = ctx;
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para seguir pessoas.' }, 401);
  const d = await readJson(request, 300);
  const handle = typeof d?.handle === 'string' ? d.handle.toLowerCase().slice(0, 40) : '';
  const target = handle && await env.DB.prepare(`SELECT id, private FROM users u WHERE handle = ? AND NOT ${LEAVING('u.id')}`).bind(handle).first();
  if (!target) return json({ error: 'Pessoa não encontrada.' }, 404);
  if (target.id === user.id) return json({ error: 'Você não pode seguir a si mesmo.' }, 400);
  if ('accept' in d) {
    const asked = [target.id, user.id], DB = env.DB, q = await DB.prepare('SELECT created_at AS at FROM follow_requests WHERE follower_id = ? AND followee_id = ?').bind(...asked).first();
    if (!q) return json({ error: 'Esse pedido não existe mais.' }, 404);
    await DB.batch([ // guarda a data do pedido: aceitar não cria outra notificação
      ...(d.accept === true ? [DB.prepare('INSERT INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(...asked, q.at)] : []),
      DB.prepare('DELETE FROM follow_requests WHERE follower_id = ? AND followee_id = ?').bind(...asked),
    ]);
    return json({ ok: true });
  }
  if (d.on && await isBlocked(env, user.id, target.id)) return json({ error: 'Não é possível seguir essa pessoa.' }, 403);
  const ask = target.private && !(await card(env, user.id, handle)).followed;
  const to = ask ? 'follow_requests' : 'follows';
  if (d.on && (await env.DB.prepare(`INSERT INTO ${to} (follower_id, followee_id, created_at) SELECT ?, ?, ? WHERE ${hasRoom(to, user.id)} ON CONFLICT DO NOTHING`).bind(user.id, target.id, Date.now()).run()).meta.changes) pushTo(ctx, [target.id]);
  let canceled = false; // era só um pedido, ainda sem resposta
  if (!d.on) canceled = !!(await env.DB.batch(['follows', 'follow_requests'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE follower_id = ? AND followee_id = ?`).bind(user.id, target.id))))[1].meta.changes;
  const u = shape(await card(env, user.id, handle), user.id);
  if (d.on && !u.followed && !u.requested) return tooFast();
  return json({ ok: true, canceled, user: u });
}
