import { currentUser, json, NOT_BLOCKED, CAN_SEE, CREATOR_ID } from '../_auth.js';
import { noContact } from './contact.js';
import { finishedIn, sameBook } from '../_conquistas.js';
import { clubReads } from './achievements.js';
import { settleOf } from '../_placar.js';
import { today } from './books.js';

// GET /api/notifications -> {items, unread}: quem pediu para te seguir (primeiro), te seguiu, curtiu, repostou, repostou com comentário, comentou,
//                           curtiu, respondeu ou repostou seu comentário, ou mencionou você (montado do que já está salvo; sem tabela própria).
//                           open: o post que abre ao tocar (no repost, o de quem repostou). cid: o comentário para mostrar nele.
//                           Clube do Livro: club_ask (pedido para entrar, só para quem administra), club_in (seu pedido foi aceito), club_poll, club_reading (começou), club_end (faltam até 2 dias) e club_place (você ficou no pódio, em place).
//                           Neles, club é o id do clube e clubName o nome; menos no pedido, name e avatar são os do clube.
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

const midnight = day => Date.parse(`${day}T03:00:00Z`); // 0h em Brasília
// Avisos do Clube, só de clubes em que você está e do que aconteceu depois que você entrou. Quem fez não recebe. Consulta à parte: banco ainda sem a migrate-020 não derruba o sino.
async function clubNotes(DB, env, me) {
  const day = today(), start = "(CAST(strftime('%s', r.start_day || 'T03:00:00') AS INTEGER) * 1000)", photo = "CASE WHEN c.photo_at THEN '/api/clubs?img=' || c.id || '&k=photo&v=' || c.photo_at END";
  const from = `FROM club_members m JOIN clubs c ON c.id = m.club_id`;
  const list = (type, at, title, rest) => DB.prepare(`SELECT '${type}' AS type, ${at} AS at, ${title} AS title, c.id AS club, c.name AS clubName, c.name, ${photo} AS avatar ${rest} ORDER BY at DESC LIMIT 20`).bind(me, day);
  try {
    await settleOf(env, me);
    const [asks, ...rest] = await DB.batch([
      DB.prepare(`SELECT 'club_ask' AS type, a.created_at AS at, c.id AS club, c.name AS clubName, u.id AS user, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar
        ${from} JOIN club_asks a ON a.club_id = c.id AND a.created_at > 0 JOIN users u ON u.id = a.user_id WHERE m.user_id = ?1 AND (c.user_id = ?1 OR m.admin = 1) AND ${NOT_BLOCKED('u.id')} ORDER BY at DESC LIMIT 100`).bind(me),
      list('club_in', 'm.created_at', 'NULL', `${from} WHERE m.user_id = ?1 AND m.approved = 1 AND ?2 = ?2`),
      list('club_poll', "json_extract(c.poll, '$.at')", 'NULL', `${from} WHERE m.user_id = ?1 AND c.poll IS NOT NULL AND COALESCE(json_extract(c.poll, '$.end'), '9999') >= ?2 AND json_extract(c.poll, '$.at') > m.created_at AND COALESCE(json_extract(c.poll, '$.by'), 0) <> ?1`),
      list('club_reading', `MAX(r.created_at, ${start})`, 'r.title', `${from} JOIN club_readings r ON r.club_id = c.id WHERE m.user_id = ?1 AND r.start_day <= ?2 AND MAX(r.created_at, ${start}) > m.created_at AND COALESCE(r.by_id, 0) <> ?1`),
      DB.prepare(`SELECT 'club_place' AS type, (CAST(strftime('%s', r.end_day || 'T03:00:00') AS INTEGER) + 86400) * 1000 AS at, p.place, r.title, c.id AS club, c.name AS clubName, c.name, ${photo} AS avatar ${from} JOIN club_readings r ON r.club_id = c.id JOIN club_readers p ON p.reading_id = r.id AND p.user_id = ?1 WHERE m.user_id = ?1 AND p.place IS NOT NULL ORDER BY at DESC LIMIT 20`).bind(me),
      DB.prepare(`SELECT 'club_end' AS type, r.id AS reading, r.end_day AS end, r.title, c.id AS club, c.name AS clubName, c.name, ${photo} AS avatar ${from} JOIN club_readings r ON r.club_id = c.id JOIN club_readers p ON p.reading_id = r.id AND p.user_id = ?1 AND p.left_day IS NULL
        WHERE m.user_id = ?1 AND r.closed = 0 AND r.start_day <= ?2 AND r.end_day BETWEEN ?2 AND date(?2, '+2 days')`).bind(me, day),
    ]);
    const ends = rest.pop().results; let late = [];
    if (ends.length) {
      const [lib, mine] = await Promise.all([DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(me).first(), clubReads(env, me)]), books = lib ? JSON.parse(lib.data) : [];
      late = ends.filter(e => { const p = mine.find(x => x.reading === e.reading); return !books.some(b => sameBook(b, p) && finishedIn(b, p)); }).map(({ reading, ...e }) => ({ ...e, at: midnight(e.end) - 2 * 864e5 }));
    }
    return { asks: asks.results, events: [...rest.flatMap(x => x.results), ...late] };
  } catch (e) { if (!/no such (table|column)/i.test(String(e?.message))) throw e; return { asks: [], events: [] }; }
}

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
  // Mensagens do Contato: só para quem criou o site. Leem-se no painel.
  const contact = user.id === CREATOR_ID ? (await DB.prepare(`SELECT 'contact' AS type, m.created_at AS at, m.body AS text, u.handle, COALESCE(u.display_name, u.name) AS name, ${AV} AS avatar FROM contact_messages m JOIN users u ON u.id = m.user_id ORDER BY m.id DESC LIMIT 20`).all().catch(noContact)).results : [];
  const [club, [{ results: [me] }, { results: asks }, { results: events }, { results: talks }]] = await Promise.all([clubNotes(DB, env, user.id), DB.batch([DB.prepare('SELECT notif_seen_at AS t FROM users WHERE id = ?').bind(user.id), asksQ, list(EVENTS), list(TALKS, `AND ${NOT_BLOCKED('p.user_id')} AND ${CAN_SEE('p.user_id')}`)])]);
  const seen = me?.t || 0;
  const results = [...asks, ...club.asks, ...[...events, ...talks, ...club.events, ...contact].sort((a, b) => b.at - a.at).slice(0, 60)];
  return json({ items: results.map(r => ({ ...r, unread: r.at > seen })), unread: results.filter(r => r.at > seen).length });
}

export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  await env.DB.prepare('UPDATE users SET notif_seen_at = ? WHERE id = ?').bind(Date.now(), user.id).run();
  return json({ ok: true });
}
