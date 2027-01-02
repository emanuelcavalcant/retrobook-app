import { currentUser, json, readJson, userIdByHandle, safeCover, isHidden, NOT_BLOCKED, CAN_SEE, SEES_COMMENT, hasRoom, tooFast, seesDates } from '../_auth.js';
import { pushTo } from '../_push.js';
import { commentsOf, commentFor, quotedComments } from './comments.js';
import { today } from './books.js';
import { bookKey } from './shelves.js';
import { storiesBy } from './stories.js';
import { putImage, deleteImage } from '../_images.js';

// Feed da rede social (só para quem entrou na conta).
// GET /api/posts?tab=following|foryou|reposts|rings
//   following: você + quem você segue, do mais novo para o mais antigo (?before=<id> pagina).
//   foryou:    posts de todo mundo (os importados do Skoob e de outros apps vêm intercalados), embaralhados a cada carga, com peso para os gêneros que você lê (?genres=a,b; ?exclude=ids já mostrados).
//   reposts:   seus reposts e reposts com comentário (?handle=<@> -> os dessa pessoa).
// GET /api/posts?id=<id>[,<id>...] -> só esses posts, até 30 (os que abrem ao tocar numa notificação), com os comentários deles: {posts, refs, comments: {<id>: [...]}}.
//   rings:     o que lê cada pessoa que você segue e os stories de 24 horas dela (as "rodinhas"). mine: os seus stories no ar.

const KINDS = ['review', 'reading', 'retro', 'text', 'repost', 'quote']; // 'sticker' só pelo envio de imagem abaixo
const STICKER_MAX = 1_500_000;
const PAGE = 30;

const SELECT = `SELECT p.id, p.kind, p.book_title AS title, p.book_author AS author, p.book_cover AS cover, p.book_genre AS genre, p.rating, p.pct, p.body, p.extra,
    p.ref_id AS refId, p.comment_id AS commentId, p.created_at AS createdAt, p.user_id AS userId,
    u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
    (SELECT COUNT(*) FROM posts r WHERE r.ref_id = p.id) AS reposts,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND ${SEES_COMMENT('c')}) AS comments,
    EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?1) AS liked,
    EXISTS (SELECT 1 FROM posts r WHERE r.ref_id = p.id AND r.kind = 'repost' AND r.user_id = ?1) AS reposted,
    EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ?1 AND f.followee_id = p.user_id) AS following
  FROM posts p JOIN users u ON u.id = p.user_id`;

// Do mais novo para o mais antigo pela data do post: as resenhas importadas têm data antiga e número novo. ?2 = último post já mostrado.
const OLDER = '(?2 = 0 OR (p.created_at, p.id) < (SELECT created_at, id FROM posts WHERE id = ?2))', NEWEST = 'ORDER BY p.created_at DESC, p.id DESC';
const FOLLOWED = 'SELECT followee_id FROM follows WHERE follower_id = ?1';
const NB = `${NOT_BLOCKED('p.user_id')} AND ${CAN_SEE('p.user_id')}`; // sem bloqueio e sem perfil privado que não aceitou você

function shape(r, meId) {
  let extra = null;
  try { extra = r.extra ? JSON.parse(r.extra) : null; } catch {}
  return { ...r, extra, kind: r.kind === 'text' && extra?.cite ? 'citation' : r.kind === 'text' && extra?.streak ? 'streak' : r.kind, liked: !!r.liked, reposted: !!r.reposted, following: !!r.following, mine: r.userId === meId, userId: undefined };
}
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Livros que cada pessoa mandou para Abandonados: continuam como "lendo" na estante salva, então quem mostra a leitura atual tem de descontar.
const LEFT = who => `SELECT s.user_id AS uid, b.book_key AS k FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id WHERE s.user_id IN (${who}) AND s.kind = 'custom' AND lower(trim(s.name)) = 'abandonados'`;
// Tudo o que cada pessoa está lendo (id -> livros, na ordem da estante), fora o que foi abandonado.
export function allReads(reading, left) {
  const gone = new Set(left.map(r => `${r.uid} ${r.k}`)), out = new Map();
  for (const r of reading) if (!gone.has(`${r.uid} ${bookKey(r.title, r.author)}`)) (out.get(r.uid) || out.set(r.uid, []).get(r.uid)).push(r);
  return out;
}

// A leitura atual de cada pessoa (id -> livro): o primeiro, como no perfil.
export const currentReads = (reading, left) => new Map([...allReads(reading, left)].map(([uid, books]) => [uid, books[0]]));

// Quem tem story agora: id -> títulos dos livros "lendo" de cada autor, um por linha (fora os que foram para Abandonados).
// shortcut: lê a estante inteira de cada autor da página (até 60); mesma saída das rodinhas se ficar pesado.
async function storiesOf(env, ids) {
  if (!ids.length) return new Map();
  const at = ids.map(() => '?').join(',');
  const [reading, left] = (await env.DB.batch([
    `SELECT l.user_id AS uid, json_extract(j.value, '$.title') AS title, json_extract(j.value, '$.author') AS author FROM user_library l, json_each(l.data) j
      WHERE l.user_id IN (${at}) AND json_extract(j.value, '$.status') = 'reading' ORDER BY l.user_id, j.key`,
    LEFT(at)
  ].map(sql => env.DB.prepare(sql).bind(...ids)))).map(r => r.results);
  return new Map([...allReads(reading, left)].map(([uid, books]) => [uid, books.map(r => r.title).join('\n')]));
}

// Data em que a pessoa terminou o livro (ms, meio-dia em Brasília): a leitura atual, senão a última releitura terminada; só ano e mês vira o dia 1.
// A estante guarda dd/mm/aaaa; aaaa-mm-dd também vale.
const GAP = 7 * 864e5; // resenha feita poucos dias depois de terminar fica na data do post
const dayMs = s => { const t = String(s || '').trim(), a = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/), b = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/), [y, m, d] = a ? a.slice(1) : b ? [b[3], b[2], b[1]] : [];
  return y ? Date.UTC(+y, m - 1, +d, 15) : null; };
export function readDate(b) {
  if (b.status === 'read') { const ms = dayMs(b.date) || (b.year ? Date.UTC(b.year, (b.month || 1) - 1, 1, 15) : null); if (ms) return ms; }
  for (const p of [...(b.past || [])].reverse()) { const ms = dayMs(p.date) || (p.year ? Date.UTC(p.year, 0, 1, 15) : null); if (ms) return ms; }
  return null;
}
// Posts do perfil na ordem de leitura, do mais novo para o mais antigo: cada post vale pela data mais antiga entre a sua e a da leitura do livro.
// Post sem livro, ou de livro sem data de leitura, fica na data em que foi publicado. Só conta (e vai como readAt) a leitura de mais de uma semana antes do post.
export function byReading(posts, books) {
  const read = new Map();
  for (const b of books) { const ms = b?.title && readDate(b); if (ms) read.set(bookKey(b.title, b.author), ms); }
  return posts.map(p => {
    const r = p.title ? read.get(bookKey(p.title, p.author)) : null, readAt = r && r < p.createdAt - GAP ? r : null;
    return { id: p.id, at: readAt || p.createdAt, ...(readAt && { readAt }) };
  }).sort((a, b) => b.at - a.at || b.id - a.id);
}

// "Para você": nota = gênero que você lê + novidade + curtidas + sorteio (muda a cada atualização).
export function rankForYou(rows, genres, now = Date.now(), rand = Math.random) {
  const liked = new Set(genres.map(norm).filter(Boolean));
  return rows
    .map(r => ({ r, score: (liked.has(norm(r.genre)) ? 3 : 0) + 2 * Math.exp(-(now - r.createdAt) / (7 * 864e5)) + 0.5 * Math.log1p(r.likes) + 2.5 * rand() }))
    .sort((a, b) => b.score - a.score)
    .map(x => x.r);
}

// Alterna as pessoas sem perder a ordem das notas: evita repetir os dois últimos autores e, se não der, pelo menos o último.
// Quem tem mais da metade dos posts que faltam entra logo, para não sobrar uma fila só dessa pessoa no fim. `prev`: autores dos últimos posts já mostrados.
export function spreadAuthors(rows, prev = []) {
  const pool = [...rows], out = [], last = prev.slice(-2), left = new Map();
  for (const r of pool) left.set(r.userId, (left.get(r.userId) || 0) + 1);
  while (pool.length) {
    const find = ok => pool.findIndex(r => ok(r.userId));
    let i = find(u => u !== last.at(-1) && left.get(u) * 2 > pool.length);
    if (i < 0) i = find(u => !last.includes(u));
    if (i < 0) i = find(u => u !== last.at(-1));
    const [r] = pool.splice(Math.max(i, 0), 1);
    left.set(r.userId, left.get(r.userId) - 1); out.push(r);
    last.push(r.userId); if (last.length > 2) last.shift();
  }
  return out;
}

// Posts importados (com a data antiga da pessoa) no meio dos novos: um a cada dois. Quando um dos lados acaba, segue o outro.
export function weave(fresh, old) {
  const a = [...fresh], b = [...old], out = [];
  while (a.length || b.length) out.push(...a.splice(0, 2), ...b.splice(0, 1));
  return out;
}
// Sorteia importados que ainda não apareceram: primeiro um de cada pessoa, depois o segundo de cada… Uma estante enorme não toma o feed.
// shortcut: percorre todos os posts importados a cada página; guardar uma coluna "importado" com índice se passarem de algumas dezenas de milhares.
const importedPosts = async (env, me, seen) => (await env.DB.prepare(`${SELECT} JOIN (
    SELECT p.id AS pid, ROW_NUMBER() OVER (PARTITION BY p.user_id ORDER BY random()) AS n FROM posts p
    WHERE json_extract(p.extra, '$.imported') = 1 AND p.user_id <> ?1 AND ${NB} AND p.id NOT IN (SELECT value FROM json_each(?2)) ORDER BY n, random() LIMIT 120
  ) o ON o.pid = p.id ORDER BY o.n, random()`).bind(me, JSON.stringify([...seen])).all()).results;

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para ver o feed.' }, 401);
  const q = new URL(request.url).searchParams;
  const tab = q.get('tab') || 'following';
  const before = Number(q.get('before')) || 0;
  let rows, more = false;

  if (q.has('id')) {
    const ids = q.get('id').split(',').slice(0, 30).map(n => Number(n) || 0);
    rows = (await env.DB.prepare(`${SELECT} WHERE p.id IN (${ids.map(() => '?').join(',')}) AND ${NB}`).bind(user.id, ...ids).all()).results;
    if (!rows.length) return json({ error: 'Esse post não existe mais.' }, 404);
  } else if (tab === 'foryou') {
    // Candidatos: os 300 posts mais recentes de outras pessoas (sem reposts simples, que só repetem o original), mais um sorteio dos importados.
    const { results } = await env.DB.prepare(`${SELECT} WHERE p.user_id <> ?1 AND p.kind <> 'repost' AND json_extract(p.extra, '$.imported') IS NULL AND ${NB} ORDER BY p.id DESC LIMIT 300`).bind(user.id).all();
    const genres = (q.get('genres') || '').split(',').slice(0, 10);
    const seen = new Set((q.get('exclude') || '').split(',').slice(-900).map(Number).filter(Boolean)); // posts que a tela já mostrou
    const old = await importedPosts(env, user.id, seen);
    const shown = [...seen].slice(-2).map(id => results.find(r => r.id === id)?.userId); // de post importado não sabe o autor: no máximo, repete uma pessoa na virada da página
    const ranked = spreadAuthors(rankForYou(results.filter(r => !seen.has(r.id)), genres), shown);
    rows = spreadAuthors(weave(ranked, old).slice(0, PAGE), shown);
    more = ranked.length + old.length > PAGE;
  } else if (tab === 'reposts') {
    const who = q.get('handle') ? await userIdByHandle(env, q.get('handle'), request) : user.id;
    if (!who) return json({ error: 'Pessoa não encontrada.' }, 404);
    rows = (await env.DB.prepare(`${SELECT} WHERE p.user_id = ?3 AND p.kind IN ('repost', 'quote') AND ${NB} AND ${OLDER} ${NEWEST} LIMIT ${PAGE}`).bind(user.id, before, who).all()).results;
    more = rows.length === PAGE;
  } else if (tab === 'mine') {
    // Aba Postagens do perfil (sem os reposts): na ordem de leitura. O post de um livro já lido fica na data em que a pessoa leu, mesmo publicado hoje; no feed ele continua novo.
    // shortcut: lê todos os posts da pessoa (só id, livro e data) a cada página; guardar a data de leitura no post se alguém passar de alguns milhares.
    const who = q.get('handle') ? await userIdByHandle(env, q.get('handle'), request) : user.id;
    if (!who) return json({ error: 'Pessoa não encontrada.' }, 404);
    const [lib, all] = (await env.DB.batch([
      env.DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(who),
      env.DB.prepare(`SELECT p.id, p.book_title AS title, p.book_author AS author, p.created_at AS createdAt FROM posts p WHERE p.user_id = ?2 AND p.kind NOT IN ('repost', 'quote') AND ${NB} LIMIT 5000`).bind(user.id, who),
    ])).map(r => r.results);
    let books = []; try { books = JSON.parse(lib[0]?.data || '[]'); } catch {}
    const order = byReading(all, books), i = order.findIndex(o => o.id === before), from = !before ? 0 : i < 0 ? order.length : i + 1; // post apagado no meio: para a lista
    const page = order.slice(from, from + PAGE), at = new Map(page.map(o => [o.id, o]));
    rows = page.length ? (await env.DB.prepare(`${SELECT} WHERE p.id IN (${page.map(() => '?').join(',')})`).bind(user.id, ...page.map(o => o.id)).all()).results : [];
    const dates = await seesDates(env, user.id, who); // quem não segue vê os posts na mesma ordem, sem o dia da leitura
    rows = rows.sort((a, b) => page.indexOf(at.get(a.id)) - page.indexOf(at.get(b.id))).map(r => dates && at.get(r.id).readAt ? { ...r, readAt: at.get(r.id).readAt } : r);
    more = from + PAGE < order.length;
  } else if (tab === 'rings') {
    // Da estante de cada pessoa (o livro marcado como "lendo"), mesmo sem ela ter postado; quem não tem estante salva usa o último post de leitura.
    // shortcut: lê a estante inteira de cada pessoa seguida a cada carga do feed; se muita gente seguir estantes grandes, guardar o livro "lendo" à parte no PUT /api/library.
    const lib = (await env.DB.prepare(`SELECT l.user_id AS uid, l.updated_at AS createdAt, u.handle, COALESCE(u.display_name, u.name) AS name,
        CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar,
        json_extract(j.value, '$.title') AS title, json_extract(j.value, '$.author') AS author, json_extract(j.value, '$.coverUrl') AS cover,
        json_extract(j.value, '$.pct') AS pct, json_extract(j.value, '$.currentPage') AS cur, json_extract(j.value, '$.pages') AS pages
      FROM user_library l JOIN users u ON u.id = l.user_id, json_each(l.data) j
      WHERE l.user_id IN (${FOLLOWED}) AND ${NOT_BLOCKED('l.user_id')} AND json_extract(j.value, '$.status') = 'reading'
      ORDER BY l.updated_at DESC, l.user_id, j.key LIMIT 200`).bind(user.id).all()).results;
    const left = (await env.DB.prepare(LEFT(FOLLOWED)).bind(user.id).all()).results;
    const withLib = new Set((await env.DB.prepare(`SELECT user_id FROM user_library WHERE user_id IN (${FOLLOWED})`).bind(user.id).all()).results.map(r => r.user_id));
    // Segundo story: páginas lidas em cada dia desta semana (segunda a domingo, horário de Brasília). Zera toda segunda.
    const t0 = today(), dow = new Date(`${t0}T12:00:00Z`).getUTCDay(), monday = new Date(Date.parse(`${t0}T12:00:00Z`) - ((dow + 6) % 7) * 864e5).toISOString().slice(0, 10);
    const week = new Map();
    for (const r of (await env.DB.prepare(`SELECT user_id AS uid, day, pages FROM reading_days WHERE user_id IN (${FOLLOWED}) AND day >= ?2 AND pages > 0`).bind(user.id, monday).all()).results)
      (week.get(r.uid) || week.set(r.uid, {}).get(r.uid))[r.day] = r.pages;
    const now = ({ title, author, cover, pct, cur, pages }) => ({ title, author, cover, pct: pct ?? 0, body: pages ? `Página ${cur || 0} de ${pages}` : '' });
    const fromLib = [...allReads(lib, left)].map(([uid, [{ createdAt, handle, name, avatar, ...first }, ...more]]) => ({ createdAt, handle, name, avatar, kind: 'reading', ...now(first), books: [first, ...more].map(now), week: week.get(uid) || {}, weekStart: monday }));
    const fromPosts = (await env.DB.prepare(`${SELECT} WHERE p.id IN (SELECT MAX(id) FROM posts WHERE kind = 'reading' AND user_id IN (${FOLLOWED}) GROUP BY user_id) AND ${NB} ORDER BY p.id DESC LIMIT 30`).bind(user.id).all()).results
      .filter(r => !withLib.has(r.userId)).map(r => ({ ...shape(r, user.id), week: week.get(r.userId) || {}, weekStart: monday }));
    // Stories de 24 horas: quem publicou aparece mesmo sem estar lendo nada, e vem na frente quem publicou por último.
    const fresh = await storiesBy(env, `${FOLLOWED} UNION SELECT ?1`, user.id), lives = new Map();
    for (const u of (await env.DB.prepare(`SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar
      FROM users u WHERE u.id IN (SELECT value FROM json_each(?2)) AND u.id <> ?1 AND ${NOT_BLOCKED('u.id')}`).bind(user.id, JSON.stringify([...fresh.keys()])).all()).results) lives.set(u.handle, { who: u, stories: fresh.get(u.id) });
    const rings = [...fromLib, ...fromPosts].map(p => ({ ...p, stories: lives.get(p.handle)?.stories || [] })), shown = new Set(rings.map(p => p.handle));
    for (const [handle, { who: { name, avatar }, stories }] of lives) if (!shown.has(handle)) rings.push({ handle, name, avatar, createdAt: 0, books: [], stories });
    const last = p => Math.max(p.createdAt, p.stories.at(-1)?.createdAt || 0);
    const themes = new Map((await env.DB.prepare(`SELECT u.handle, t.accent, t.palette FROM user_theme t JOIN users u ON u.id = t.user_id WHERE t.user_id IN (${FOLLOWED})`).bind(user.id).all().catch(() => ({ results: [] }))).results.map(({ handle, ...t }) => [handle, t])); // as cores de cada pessoa, para o story dela
    return json({ mine: fresh.get(user.id) || [], posts: rings.sort((a, b) => last(b) - last(a)).slice(0, 30).map(p => ({ ...p, theme: themes.get(p.handle) || null })), refs: [], more: false });
  } else {
    rows = (await env.DB.prepare(`${SELECT} WHERE (p.user_id = ?1 OR p.user_id IN (${FOLLOWED})) AND ${NB} AND ${OLDER} ${NEWEST} LIMIT ${PAGE}`).bind(user.id, before).all()).results;
    more = rows.length === PAGE;
  }

  const refIds = [...new Set(rows.map(r => r.refId).filter(Boolean))];
  const refs = refIds.length
    ? (await env.DB.prepare(`${SELECT} WHERE p.id IN (${refIds.map(() => '?').join(',')}) AND ${NB}`).bind(user.id, ...refIds).all()).results
    : [];
  const people = [...new Set([...rows, ...refs].map(r => r.userId))];
  const [stories, fresh, notes, quoted] = await Promise.all([
    storiesOf(env, people),
    people.length ? storiesBy(env, people.map(() => '?').join(','), ...people) : new Map(),
    q.has('id') ? commentsOf(env, user.id, [...rows, ...refs].filter(r => r.kind !== 'repost').map(r => ({ id: r.id, user_id: r.userId })), 1000) : null,
    quotedComments(env, user.id, [...new Set([...rows, ...refs].map(r => r.commentId).filter(Boolean))]),
  ]);
  const full = r => ({ ...shape(r, user.id), story: stories.get(r.userId) || null, ...(fresh.has(r.userId) && { fresh: true }), ...(r.commentId && { comment: quoted.get(r.commentId) }) });
  return json({ posts: rows.map(full), refs: refs.map(full), more, ...(notes && { comments: Object.fromEntries(notes) }) });
}

// POST /api/posts {kind, title, author, cover, genre, rating, pct, body, extra, refId}; repost de um comentário: {kind: 'quote', commentId, body}; citação: {kind: 'citation', title, author, cover, genre, body, page}; comentário sobre um livro: {kind: 'text', title, author, cover, genre, body, page}; sequência de leitura: {kind: 'streak'}
// POST /api/posts?title=&author=&cover=&genre=&pct=  (corpo: PNG/WebP do adesivo 3:1 feito no Estúdio).
async function postSticker(request, env, user, mime) {
  const q = new URL(request.url).searchParams, str = (k, max) => (q.get(k) || '').trim().slice(0, max);
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length || buf.length > STICKER_MAX) return json({ error: 'Adesivo grande demais.' }, 413);
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47;
  const isWebp = buf.length > 12 && String.fromCharCode(...buf.slice(8, 12)) === 'WEBP';
  if (!(mime === 'image/png' ? isPng : isWebp)) return json({ error: 'Imagem inválida.' }, 400);
  const cover = safeCover(str('cover', 600));
  const pct = /^\d{1,3}$/.test(str('pct', 3)) ? Math.min(100, Number(str('pct', 3))) : null; // só vem na leitura em andamento
  const r = await env.DB.prepare(`INSERT INTO posts (user_id, kind, book_title, book_author, book_cover, book_genre, pct, created_at) SELECT ?, 'sticker', ?, ?, ?, ?, ?, ? WHERE ${hasRoom('posts', user.id)} RETURNING id`)
    .bind(user.id, str('title', 300) || null, str('author', 200) || null, cover || null, str('genre', 80) || null, pct, Date.now()).first();
  if (!r) return tooFast();
  await putImage(env, 'post', r.id, mime, buf);
  return json({ ok: true, id: r.id });
}

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para postar.' }, 401);
  const ctype = (request.headers.get('Content-Type') || '').split(';')[0];
  if (ctype === 'image/png' || ctype === 'image/webp') return postSticker(request, env, user, ctype);
  const d = await readJson(request, 12000);
  if (!d) return json({ error: 'json' }, 400);
  const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
  // Citação e sequência: no banco são posts de texto com extra.cite ou extra.streak (a coluna kind só aceita os tipos antigos).
  const cite = d.kind === 'citation', streak = d.kind === 'streak', kind = cite || streak ? 'text' : KINDS.includes(d.kind) ? d.kind : '';
  const body = str(d.body, kind === 'review' ? 2000 : 1000), title = str(d.title, 300), author = str(d.author, 200), genre = str(d.genre, 80);
  const cover = safeCover(d.cover);
  const rating = d.rating == null ? null : Number(d.rating);
  const pct = d.pct == null ? null : Number(d.pct);
  const refId = d.refId == null ? null : Number(d.refId);
  let extra = null;
  const page = Number.isInteger(Number(d.page)) && d.page > 0 && d.page <= 20000 ? Number(d.page) : null;
  if (cite) extra = JSON.stringify({ cite: 1, page });
  else if (kind === 'text' && !streak && title && page) extra = JSON.stringify({ page });
  else if (streak) { // o número vem dos dias gravados, não do aparelho
    const days = new Set((await env.DB.prepare('SELECT day FROM reading_days WHERE user_id = ?').bind(user.id).all()).results.map(r => r.day));
    let n = 0; for (let t = Date.parse(`${today()}T12:00:00Z`); days.has(new Date(t).toISOString().slice(0, 10)); t -= 864e5) n++;
    if (n < 7) return json({ error: 'Sua sequência ainda não chegou a 7 dias.' }, 400);
    extra = JSON.stringify({ streak: n });
  }
  else if (d.extra != null && kind !== 'text') { extra = JSON.stringify(d.extra); if (extra.length > 3000) return json({ error: 'Dados grandes demais.' }, 400); }

  if (!kind) return json({ error: 'Tipo de post inválido.' }, 400);
  if (rating !== null && (!Number.isInteger(rating * 2) || rating < 0.5 || rating > 5)) return json({ error: 'A nota vai de meia a 5 estrelas.' }, 400);
  if (pct !== null && (!Number.isInteger(pct) || pct < 0 || pct > 100)) return json({ error: 'Porcentagem inválida.' }, 400);
  if ((cite || kind === 'review' || kind === 'reading') && !title) return json({ error: 'Informe o livro.' }, 400);
  if ((kind === 'text' || kind === 'quote') && !streak && !body) return json({ error: 'Escreva alguma coisa.' }, 400);

  if (kind === 'quote' && d.commentId != null) {
    const c = await commentFor(env, user.id, Number(d.commentId));
    if (!c) return json({ error: 'Esse comentário não existe mais.' }, 404);
    const r = await env.DB.prepare(`INSERT INTO posts (user_id, kind, body, comment_id, created_at) SELECT ?, 'quote', ?, ?, ? WHERE ${hasRoom('posts', user.id)} RETURNING id`)
      .bind(user.id, body, c.id, Date.now()).first();
    if (r && c.user_id !== user.id) pushTo(ctx, [c.user_id]);
    return r ? json({ ok: true, id: r.id }) : tooFast();
  }
  if (kind === 'repost' || kind === 'quote') {
    if (!Number.isInteger(refId)) return json({ error: 'Post original inválido.' }, 400);
    const orig = await env.DB.prepare('SELECT id, kind, ref_id, user_id FROM posts WHERE id = ?').bind(refId).first();
    if (!orig || await isHidden(env, user.id, orig.user_id)) return json({ error: 'Esse post não existe mais.' }, 404);
    // Repostar um repost simples reposta o original.
    const target = orig.kind === 'repost' ? orig.ref_id : orig.id;
    if (kind === 'repost') {
      const r = await env.DB.prepare(`INSERT INTO posts (user_id, kind, ref_id, created_at) SELECT ?, 'repost', ?, ? WHERE ${hasRoom('posts', user.id)} ON CONFLICT DO NOTHING RETURNING id`)
        .bind(user.id, target, Date.now()).first();
      if (!r && !await env.DB.prepare("SELECT id FROM posts WHERE user_id = ? AND ref_id = ? AND kind = 'repost'").bind(user.id, target).first()) return tooFast();
      if (!r) return json({ error: 'Você já repostou esse post.' }, 409);
      const owner = orig.kind === 'repost' ? (await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(target).first())?.user_id : orig.user_id;
      if (owner && owner !== user.id) pushTo(ctx, [owner]); // repostar um repost avisa o dono do original
      return json({ ok: true, id: r.id });
    }
    const r = await env.DB.prepare(`INSERT INTO posts (user_id, kind, body, ref_id, created_at) SELECT ?, 'quote', ?, ?, ? WHERE ${hasRoom('posts', user.id)} RETURNING id`)
      .bind(user.id, body, target, Date.now()).first();
    const owner = r && (orig.kind === 'repost' ? (await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(target).first())?.user_id : orig.user_id);
    if (owner && owner !== user.id) pushTo(ctx, [owner]);
    return r ? json({ ok: true, id: r.id }) : tooFast();
  }

  const r = await env.DB.prepare(
    `INSERT INTO posts (user_id, kind, book_title, book_author, book_cover, book_genre, rating, pct, body, extra, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${hasRoom('posts', user.id)} RETURNING id`
  ).bind(user.id, kind, title || null, author || null, cover || null, genre || null, rating, pct, body, extra, Date.now()).first();
  if (!r) return tooFast();
  // Post (resenha, "está lendo") não conta dia de leitura: a sequência sobe só com Atualizar progresso e Foco (/api/books).
  return json({ ok: true, id: r.id });
}

// DELETE /api/posts?id=<id> -> apaga um post seu. DELETE /api/posts?repostOf=<id> -> desfaz seu repost simples.
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const q = new URL(request.url).searchParams;
  const id = Number(q.get('id')), of = Number(q.get('repostOf'));
  if (id) {
    const p = await env.DB.prepare('DELETE FROM posts WHERE id = ? AND user_id = ? RETURNING kind').bind(id, user.id).first();
    if (p?.kind === 'sticker') await deleteImage(env, 'post', id); // a imagem do adesivo sai junto
  }
  else if (of) await env.DB.prepare(`DELETE FROM posts WHERE ref_id = ? AND user_id = ? AND kind = 'repost'`).bind(of, user.id).run();
  else return json({ error: 'id' }, 400);
  return json({ ok: true });
}
