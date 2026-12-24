import { currentUser, json, readJson, hasRoom, tooFast, isBlocked, safeCover, LEAVING, NOT_BLOCKED, CAN_SEE } from '../_auth.js';
import { today } from './books.js';
import { BANNER_PRESETS } from './profile.js';
import { clubReads } from './achievements.js';
import { finishedIn, sameBook, norm } from '../_conquistas.js';
import { standings, placed, settleClub, storyOf, MIN_READERS } from '../_placar.js';
import { putImage, readImage, getImage, deleteImage } from '../_images.js';

// Clube do Livro. Cada pessoa cria até MAX_OWN clubes e pode participar de vários. Criador: tudo. Administrador: configurações, leitura, enquete, pedidos e expulsar membro comum. As imagens ficam no R2 (club-photo/<id>, club-cover/<id>).
const SIZES = { photo: 300_000, cover: 900_000 }; // bytes máximos: foto 400 x 400 px, capa 1500 x 500 px
const MAX_OWN = 5;
const MIN_MEMBERS = 4; // com menos gente, o clube não começa leitura nem enquete. Conversa, convite e configurações ficam abertos, e a leitura que já começou segue.
const tooFew = () => json({ error: `O clube precisa de pelo menos ${MIN_MEMBERS} membros para começar.` }, 409);
const imgUrl = (id, k, at) => (at ? `/api/clubs?img=${id}&k=${k}&v=${at}` : null);
const CARD = `c.id, c.name, c.photo_at, c.cover_at, c.banner, c.private,
  CASE WHEN c.banner IS NULL THEN (SELECT r.cover FROM club_readings r WHERE r.club_id = c.id AND r.cover LIKE 'https://%' ORDER BY r.start_day IS NULL, r.start_day DESC, r.id DESC LIMIT 1) END AS auto, c.user_id = ?1 AS owner,
  EXISTS (SELECT 1 FROM club_members me WHERE me.club_id = c.id AND me.user_id = ?1 AND me.admin = 1) AS admin,
  EXISTS (SELECT 1 FROM club_asks a WHERE a.club_id = c.id AND a.user_id = ?1 AND a.created_at > 0) AS asked,
  (SELECT COUNT(*) FROM club_asks a WHERE a.club_id = c.id AND a.created_at > 0 AND NOT ${LEAVING('a.user_id')}) AS asks,
  EXISTS (SELECT 1 FROM club_members me WHERE me.club_id = c.id AND me.user_id = ?1) AS joined,
  (SELECT COUNT(*) FROM club_members m WHERE m.club_id = c.id AND NOT ${LEAVING('m.user_id')}) AS members`;
const shape = c => ({ id: c.id, name: c.name, photo: imgUrl(c.id, 'photo', c.photo_at), cover: c.banner === 'img' ? imgUrl(c.id, 'cover', c.cover_at) : c.banner?.startsWith('https://') ? c.banner : c.auto || null, banner: c.banner || '', sent: imgUrl(c.id, 'cover', c.cover_at), members: c.members, missing: Math.max(0, MIN_MEMBERS - c.members), private: !!c.private, owner: !!c.owner, admin: !!(c.owner || c.admin), joined: !!c.joined, asked: !!c.asked, asks: c.owner || c.admin ? c.asks : 0 });
const one = (env, me, id) => env.DB.prepare(`SELECT ${CARD} FROM clubs c WHERE c.id = ?2`).bind(me, id).first();
const cleanName = v => { const n = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : ''; return n.length >= 3 && n.length <= 40 ? n : ''; };
const cleanBook = b => { const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', title = str(b?.title, 200); return title && { title, author: str(b.author, 200), cover: safeCover(b.cover) }; };
const badName = () => json({ error: 'O nome do clube precisa ter de 3 a 40 caracteres.' }, 400);
const gone = () => json({ error: 'Esse clube não existe mais.' }, 404);
const enter = () => json({ error: 'Entre na sua conta para ver os clubes.' }, 401);

// Ordem do Descobrir: o clube mais forte abre a lista; os outros vêm por faixa de tamanho e movimento, embaralhados dentro da faixa,
// para os pequenos se revezarem. Pontos: 1 por membro, 1 a cada 100 páginas lidas pelos membros e 1 a cada 20 mensagens, em 30 dias.
const points = c => c.members + (c.pages || 0) / 100 + (c.talk || 0) / 20;
const band = c => [100, 40, 15, 5].findIndex(n => points(c) >= n) + 1 || 9;
export function rank(clubs, rnd = Math.random) {
  const all = clubs.map(c => ({ c, r: rnd() })).sort((a, b) => band(a.c) - band(b.c) || a.r - b.r).map(x => x.c);
  const max = Math.max(...all.map(points)), top = all.filter(c => points(c) === max);
  return top.length === 1 ? [top[0], ...all.filter(c => c !== top[0])] : all;
}

// Enquete aberta com os votos de quem ainda participa: {at, end: último dia ou null, over: o prazo passou, books: [{title, author, cover, votes}], voted: posição do seu voto ou null}
async function pollOf(env, me, id, text) {
  if (!text) return null;
  const { at, end = null, books } = JSON.parse(text), { results } = await env.DB.prepare('SELECT v.book, COUNT(*) AS n, MAX(v.user_id = ?1) AS mine FROM club_votes v JOIN club_members m ON m.club_id = v.club_id AND m.user_id = v.user_id WHERE v.club_id = ?2 GROUP BY v.book').bind(me, id).all();
  return { at, end, over: !!end && end < today(), books: books.map((b, i) => ({ ...b, votes: results.find(r => r.book === i)?.n || 0 })), voted: results.find(r => r.mine)?.book ?? null };
}

// As leituras do clube: now = a que começou por último (over: já acabou); next = a escolhida que ainda não começou.
async function readingsOf(env, me, id) {
  const day = today(), pick = (when, order) => env.DB.prepare(`SELECT r.id, r.title, r.author, r.cover, r.start_day AS start, r.end_day AS end, r.settled, r.voters, (r.closed OR COALESCE(r.end_day, '9999') < ?2) AS over,
    (SELECT COUNT(*) FROM club_readers p WHERE p.reading_id = r.id AND p.left_day IS NULL AND NOT ${LEAVING('p.user_id')}) AS readers FROM club_readings r WHERE r.club_id = ?1 AND ${when} ORDER BY ${order} LIMIT 1`).bind(id, day).first();
  const [now, next, mine] = await Promise.all([pick('r.start_day <= ?2', 'r.start_day DESC, r.id DESC'), pick('(r.start_day IS NULL OR r.start_day > ?2)', 'r.id DESC'), clubReads(env, me)]);
  const p = now && mine.find(x => x.reading === now.id);
  if (!now) return { now: null, next };
  let you = null;
  if (p) { const lib = await env.DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(me).first(), b = lib && JSON.parse(lib.data).find(x => sameBook(x, p)); you = { title: p.title, author: p.author, place: p.place, done: !!b && finishedIn(b, p) }; }
  return { now: { ...now, over: !!now.over, you }, next };
}
// Histórico: as leituras que já acabaram, da mais recente para a mais antiga. place e joined: os seus.
// shortcut: só as 200 últimas; paginar se algum clube passar disso.
const pastOf = (env, me, id) => env.DB.prepare(`SELECT r.title, r.author, r.cover, r.start_day AS start, r.end_day AS end, p.place, p.user_id IS NOT NULL AS joined,
    COALESCE(r.readers, (SELECT COUNT(*) FROM club_readers x WHERE x.reading_id = r.id AND x.left_day IS NULL AND NOT ${LEAVING('x.user_id')})) AS readers
  FROM club_readings r LEFT JOIN club_readers p ON p.reading_id = r.id AND p.user_id = ?1 WHERE r.club_id = ?2 AND r.start_day <= ?3 AND (r.closed OR r.end_day < ?3) ORDER BY r.end_day DESC, r.id DESC LIMIT 200`).bind(me, id, today()).all().then(r => r.results);
// Quem está na leitura, do ponto de vista de quem abre: [{name, handle, avatar, me, pct, done, points, rank, hidden}], na ordem do ranking, até 100.
// Quem escondeu fica fora do ranking, no fim e sem números; quem tem perfil privado e não aceitou você conta no lugar dos outros, mas também vem sem números.
async function crowd(env, me, r) {
  const all = await standings(env, r, me), last = p => r.settled ? (p.place ? 1e6 - p.place * 1e5 : p.done ? 1e4 : 0) + (p.points || 0) : p.points;
  const list = [...placed(all.filter(p => !p.hidden), last), ...all.filter(p => p.hidden).map(p => ({ ...p, rank: null }))].filter(p => !p.blocked);
  return { all, list: list.map(p => { const mine = p.id === me, off = !mine && (p.hidden || !p.ok); return { name: p.name, handle: p.handle, avatar: p.avatar, me: mine, hidden: mine ? p.hidden : off, done: !off && p.done, pct: off ? null : p.pct, points: off || p.hidden ? null : p.points, rank: off ? null : p.rank }; })
    .sort((a, b) => (a.rank ?? 1e6) - (b.rank ?? 1e6)).slice(0, 100) };
}
// Ranking geral: os pontos guardados de todas as leituras do clube mais os da atual, só de quem ainda é membro.
async function overall(env, me, id, live) {
  const { results } = await env.DB.prepare(`SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar, ${CAN_SEE('u.id')} AS ok, NOT (${NOT_BLOCKED('u.id')}) AS blocked,
      (SELECT SUM(p.points) FROM club_readers p JOIN club_readings r ON r.id = p.reading_id WHERE r.club_id = ?2 AND p.user_id = u.id) AS sum
    FROM club_members m JOIN users u ON u.id = m.user_id WHERE m.club_id = ?2 AND NOT ${LEAVING('u.id')}`).bind(me, id).all();
  const now = new Map(live.filter(p => !p.hidden).map(p => [p.id, p.points]));
  return placed(results.map(p => ({ ...p, points: (p.sum || 0) + (now.get(p.id) || 0) })).filter(p => p.points > 0), p => p.points).filter(p => !p.blocked)
    .map(p => { const off = p.id !== me && !p.ok; return { name: p.name, handle: p.handle, avatar: p.avatar, me: p.id === me, points: off ? null : p.points, rank: off ? null : p.rank, hidden: off }; }).sort((a, b) => (a.rank ?? 1e6) - (b.rank ?? 1e6)).slice(0, 100);
}
const isDay = v => typeof v === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
const badEnd = () => json({ error: 'O último dia precisa ser hoje ou depois, e não pode vir antes do começo.' }, 400);
// Encerra a leitura em andamento: o dia de hoje ainda conta para quem concluir. Leitura de que ninguém participou some.
const stopReading = (DB, id) => { const day = today(); return [
  DB.prepare('UPDATE club_readings SET closed = 1, end_day = MIN(COALESCE(end_day, ?2), ?2) WHERE club_id = ?1 AND closed = 0 AND start_day <= ?2').bind(id, day),
  DB.prepare('DELETE FROM club_readings WHERE club_id = ? AND closed = 1 AND NOT EXISTS (SELECT 1 FROM club_readers p WHERE p.reading_id = club_readings.id)').bind(id)]; };
const dropNext = (DB, id) => DB.prepare('DELETE FROM club_readings WHERE club_id = ? AND (start_day IS NULL OR start_day > ?)').bind(id, today());
const addReading = (DB, id, by, b, start, end, voters) => DB.prepare('INSERT INTO club_readings (club_id, by_id, title, author, cover, start_day, end_day, voters, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, by, b.title, b.author, b.cover, start, end, voters || null, Date.now());
// O livro da estante é o do clube, mesmo em outra edição: "Duna" e "Duna: edição especial (capa dura)". Mesma regra do app-10.js.
const plain = t => norm(String(t).replace(/(.)\s*[(:].*$/, '$1'));

// shortcut: sem paginação, os administradores só gerenciam os 300 primeiros membros; paginar se um clube passar disso.
async function page(env, me, id) {
  const row = await one(env, me, id);
  if (!row) return null;
  const club = shape(row), who = (table, extra, order) => env.DB.prepare(`SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar, u.id = c.user_id AS owner, ${extra}
    FROM ${table} m JOIN users u ON u.id = m.user_id JOIN clubs c ON c.id = m.club_id WHERE m.club_id = ?2 AND m.created_at > 0 AND ${club.admin ? `?1 AND NOT ${LEAVING('u.id')}` : NOT_BLOCKED('u.id')} ORDER BY ${order} LIMIT 300`).bind(me, id).all()
    .then(r => r.results.map(({ id: uid, ...p }) => ({ ...(club.admin && { id: uid }), ...p, owner: !!p.owner, admin: !!p.admin })));
  if (club.private && !club.joined) return { club, people: [], asks: [], now: null, next: null, past: [], poll: null };
  const more = await env.DB.prepare('SELECT poll FROM clubs WHERE id = ?').bind(id).first();
  await settleClub(env, id);
  const reads = await readingsOf(env, me, id), n = reads.now; let ranking = [];
  if (club.joined) {
    const c = n ? await crowd(env, me, n) : null;
    if (n?.over && n.you) n.story = await storyOf(env, me, n, c.all);
    if (n) { n.people = c.list; n.short = Math.max(0, MIN_READERS - c.all.length); } // short: quantos participantes faltam para o pódio valer
    ranking = await overall(env, me, id, n && !n.settled ? c.all : []);
  }
  for (const r of [n, reads.next]) if (r) delete r.voters; // ids de quem votou não saem do servidor
  return { club, ...reads, past: await pastOf(env, me, id), ranking, poll: await pollOf(env, me, id, more.poll), people: await who('club_members', 'm.admin', 'owner DESC, m.admin DESC, m.created_at'), asks: club.admin ? await who('club_asks', '0 AS admin', 'm.created_at') : [] };
}

// GET /api/clubs            -> {mine: os seus clubes (o que você criou primeiro), discover: até 40 dos outros, na ordem do Descobrir}
// GET /api/clubs?id=<n>     -> {club, people: até 300 membros, asks: pedidos para entrar (só administradores), now, next, past: leituras que já acabaram, poll}. Clube privado: só quem participa vê além de club.
// GET /api/clubs?img=<n>&k=photo|cover -> a imagem (o ?v= muda a cada troca, então pode ficar em cache)
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, id = Number(q.get('id'));
  if (q.has('img')) {
    const n = Number(q.get('img')), k = q.get('k'), img = Number.isInteger(n) && Object.hasOwn(SIZES, k) && await getImage(env, `club-${k}`, n);
    return img ? new Response(img.body, { headers: { 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } }) : new Response('Not found', { status: 404 });
  }
  const user = await currentUser(env, request);
  if (!user) return enter();
  if (q.has('id')) {
    const d = await page(env, user.id, id);
    return d ? json(d) : gone();
  }
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const [mine, others] = await env.DB.batch([
    env.DB.prepare(`SELECT ${CARD} FROM clubs c JOIN club_members x ON x.club_id = c.id AND x.user_id = ?1 ORDER BY owner DESC, x.created_at`).bind(user.id),
    // shortcut: soma as páginas de cada clube a cada visita; guardar os pontos numa coluna se passar de uns mil clubes.
    env.DB.prepare(`SELECT ${CARD}, (SELECT SUM(d.pages) FROM club_members m JOIN reading_days d ON d.user_id = m.user_id AND d.day >= ?2 WHERE m.club_id = c.id) AS pages,
      (SELECT COUNT(*) FROM club_messages g WHERE g.club_id = c.id AND g.created_at > ?3) AS talk
      FROM clubs c WHERE NOT EXISTS (SELECT 1 FROM club_members x WHERE x.club_id = c.id AND x.user_id = ?1) AND ${NOT_BLOCKED('c.user_id')}
      ORDER BY members + COALESCE(pages, 0) / 100.0 + talk / 20.0 DESC, RANDOM() LIMIT 200`).bind(user.id, since, Date.now() - 30 * 864e5),
  ]);
  return json({ mine: mine.results.map(shape), discover: rank(others.results).slice(0, 40).map(shape) });
}

// POST /api/clubs {name, private} -> cria o seu clube e já entra nele.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return enter();
  const d = await readJson(request, 400), name = cleanName(d?.name), now = Date.now();
  if (!name) return badName();
  const made = await env.DB.prepare(`INSERT INTO clubs (user_id, name, private, created_at) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM clubs WHERE user_id = ?1) < ${MAX_OWN} RETURNING id`).bind(user.id, name, d.private === true ? 1 : 0, now).first();
  if (!made) return json({ error: `Você já criou ${MAX_OWN} clubes, que é o limite por pessoa.` }, 409);
  await env.DB.prepare('INSERT INTO club_members (club_id, user_id, created_at) VALUES (?, ?, ?)').bind(made.id, user.id, now).run();
  return json({ club: shape(await one(env, user.id, made.id)) });
}

// PUT /api/clubs {id, on}                 -> entra ou pede para entrar (true); sai ou desiste do pedido (false)
// PUT /api/clubs {id, user, act}          -> administradores: approve, refuse, expel; só o criador: admin, member
// PUT /api/clubs {id, vote, at}           -> vota no livro da posição vote (membros; votar de novo troca o voto)
// PUT /api/clubs {id, reading}            -> {title, author, cover, start, end}: start 'now' começa já (a atual é encerrada), um dia programa, null deixa sem data; end: último dia ou null. reading null tira a próxima (administradores)
// PUT /api/clubs {id, end, of}            -> muda o último dia da leitura atual (administradores)
// PUT /api/clubs {id, stop: leitura}      -> encerra a leitura atual (administradores)
// PUT /api/clubs {id, join, title, author} -> participa da leitura atual com esse livro, que precisa estar em Lendo na estante (membros)
// PUT /api/clubs {id, unjoin: leitura}    -> deixa de participar
// PUT /api/clubs {id, hide: leitura, yes} -> esconde (true) ou mostra o seu progresso para os outros membros
// PUT /api/clubs {id, poll, end}          -> abre uma enquete com 2 a 5 livros, ou null para excluir; end: último dia para votar ou null (administradores)
// PUT /api/clubs {id, close: at, pick}    -> encerra a enquete e o mais votado vira a próxima leitura; pick desempata (administradores)
// PUT /api/clubs {id, name, private, banner} -> editar clube (administradores)
// PUT /api/clubs {id, remove: true}       -> exclui o clube (só o criador)
// PUT /api/clubs?id=<n>&k=photo|cover     -> corpo: a imagem (administradores)
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return enter();
  const DB = env.DB, q = new URL(request.url).searchParams, k = q.get('k'), d = k ? null : await readJson(request, 12000);
  if (k ? !Object.hasOwn(SIZES, k) : !d) return json({ error: 'Pedido inválido.' }, 400);
  const id = Number(k ? q.get('id') : d.id), row = Number.isInteger(id) && await DB.prepare('SELECT user_id, private, banner, cover_at FROM clubs WHERE id = ?').bind(id).first();
  if (!row) return gone();
  const card = async () => json({ club: shape(await one(env, user.id, id)) });
  const roleOf = async uid => uid === row.user_id ? 3 : ((await DB.prepare('SELECT admin + 1 AS r FROM club_members WHERE club_id = ? AND user_id = ?').bind(id, uid).first())?.r || 0); // 3 criador, 2 administrador, 1 membro, 0 fora
  if (!k && 'on' in d) {
    if (d.on !== true) {
      if (row.user_id === user.id) return json({ error: 'Quem criou o clube não pode sair, só excluir.' }, 403);
      await DB.prepare('UPDATE club_asks SET created_at = 0 WHERE club_id = ? AND user_id = ?').bind(id, user.id).run();
      return await leaveClub(env, id, user.id) ? card() : json({ club: null });
    }
    if (await roleOf(user.id)) return card();
    if (row.user_id && await isBlocked(env, user.id, row.user_id)) return json({ error: 'Não é possível entrar neste clube.' }, 403);
    const ask = row.private || await DB.prepare('SELECT 1 FROM club_asks WHERE club_id = ? AND user_id = ?').bind(id, user.id).first(), table = ask ? 'club_asks' : 'club_members';
    await DB.prepare(`INSERT INTO ${table} (club_id, user_id, created_at) SELECT ?, ?, ? WHERE ${hasRoom(table, user.id)} ON CONFLICT DO ${ask ? 'UPDATE SET created_at = excluded.created_at WHERE created_at = 0' : 'NOTHING'}`).bind(id, user.id, Date.now()).run();
    const club = shape(await one(env, user.id, id));
    return club.joined || club.asked ? json({ club }) : tooFast();
  }
  const mine = await roleOf(user.id);
  const full = async () => json(await page(env, user.id, id));
  const small = async () => shape(await one(env, user.id, id)).missing > 0;
  if (!k && 'vote' in d) {
    if (!mine) return json({ error: 'Participe do clube para votar.' }, 403);
    if (!Number.isInteger(d.vote)) return json({ error: 'Pedido inválido.' }, 400);
    const ok = await DB.prepare(`INSERT INTO club_votes (club_id, user_id, book) SELECT ?1, ?2, ?3 FROM clubs WHERE id = ?1 AND json_extract(poll, '$.at') = ?4 AND ?3 >= 0 AND ?3 < json_array_length(poll, '$.books') AND COALESCE(json_extract(poll, '$.end'), '9999') >= ?5
      ON CONFLICT DO UPDATE SET book = excluded.book RETURNING book`).bind(id, user.id, d.vote, Number(d.at) || 0, today()).first();
    return ok ? full() : json({ error: 'Essa enquete já foi encerrada.' }, 409);
  }
  if (!k && 'join' in d) {
    if (!mine) return json({ error: 'Participe do clube para entrar na leitura.' }, 403);
    const { now } = await readingsOf(env, user.id, id), str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', book = { title: str(d.title, 300), author: str(d.author, 200) };
    if (!now || now.over || now.id !== d.join) return json({ error: 'Essa leitura já foi encerrada.' }, 409);
    const lib = await DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(user.id).first(), b = lib && JSON.parse(lib.data).find(x => x.status === 'reading' && sameBook(x, book));
    if (await small()) return tooFew();
    if (!b || plain(b.title) !== plain(now.title)) return json({ error: 'Para participar, o livro do clube precisa estar em Lendo no seu perfil.' }, 409);
    await DB.prepare('INSERT INTO club_readers (reading_id, user_id, title, author, joined) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET left_day = NULL, title = excluded.title, author = excluded.author').bind(now.id, user.id, b.title, b.author || '', today()).run();
    return full();
  }
  if (!k && 'unjoin' in d) {
    await DB.prepare('DELETE FROM club_readers WHERE reading_id = ? AND user_id = ?').bind(Number(d.unjoin) || 0, user.id).run();
    return full();
  }
  if (!k && 'hide' in d) {
    await DB.prepare('UPDATE club_readers SET hidden = ? WHERE reading_id = ? AND user_id = ?').bind(d.yes === true ? 1 : 0, Number(d.hide) || 0, user.id).run();
    return full();
  }
  if (mine < 2) return json({ error: 'Só quem administra o clube pode mudar isso.' }, 403);
  if (!k && d.remove === true) {
    if (mine < 3) return json({ error: 'Só quem criou o clube pode excluir.' }, 403);
    await DB.batch([...stopReading(DB, id), dropNext(DB, id), DB.prepare('DELETE FROM clubs WHERE id = ?').bind(id)]);
    await dropImages(env, id);
    return json({ club: null });
  }
  const noVotes = DB.prepare('DELETE FROM club_votes WHERE club_id = ?').bind(id);
  if (!k && 'reading' in d) {
    const book = d.reading && cleanBook(d.reading);
    if (d.reading && !book) return json({ error: 'Escolha um livro.' }, 400);
    if (!book) { await dropNext(DB, id).run(); return full(); }
    if (await small()) return tooFew();
    const day = today(), start = d.reading.start === 'now' ? day : d.reading.start ?? null, end = start ? d.reading.end || null : null;
    if (start && (!isDay(start) || start < day)) return json({ error: 'Escolha um dia de começo a partir de hoje.' }, 400);
    if (end && (!isDay(end) || end < start)) return badEnd();
    const { next: old } = await readingsOf(env, user.id, id), voters = old && sameBook(old, book) ? old.voters : null; // mudou só a data: os votos da enquete continuam valendo pontos
    const before = start && new Date(Date.parse(start) - 864e5).toISOString().slice(0, 10); // programada: a atual vai no máximo até a véspera
    await DB.batch([...(start === day ? stopReading(DB, id) : start ? [DB.prepare("UPDATE club_readings SET end_day = ?3 WHERE club_id = ?1 AND closed = 0 AND start_day <= ?2 AND COALESCE(end_day, '9999') > ?3").bind(id, day, before)] : []),
      dropNext(DB, id), addReading(DB, id, user.id, book, start, end, voters)]);
    return full();
  }
  if (!k && ('stop' in d || 'of' in d)) {
    const { now, next } = await readingsOf(env, user.id, id);
    if (!now || now.over || now.id !== (d.stop ?? d.of)) return json({ error: 'Essa leitura já foi encerrada.' }, 409);
    if ('stop' in d) { await DB.batch(stopReading(DB, id)); return full(); }
    const end = d.end || null;
    if (end && (!isDay(end) || end < today())) return badEnd();
    if (next?.start && (!end || end >= next.start)) return json({ error: 'A próxima leitura já está programada. O último dia desta precisa vir antes do começo dela.' }, 409);
    await DB.prepare('UPDATE club_readings SET end_day = ? WHERE id = ?').bind(end, now.id).run();
    return full();
  }
  if (!k && 'poll' in d) {
    const books = Array.isArray(d.poll) ? d.poll.map(cleanBook) : null;
    if (books && (books.length < 2 || books.length > 5 || !books.every(Boolean))) return json({ error: 'Escolha de 2 a 5 livros para a enquete.' }, 400);
    if (books && d.end && (!isDay(d.end) || d.end < today())) return badEnd();
    if (books && await small()) return tooFew();
    await DB.batch([noVotes, DB.prepare('UPDATE clubs SET poll = ? WHERE id = ?').bind(books && JSON.stringify({ at: Date.now(), by: user.id, end: d.end || null, books }), id)]);
    return full();
  }
  if (!k && 'close' in d) {
    const poll = await pollOf(env, user.id, id, (await DB.prepare('SELECT poll FROM clubs WHERE id = ?').bind(id).first()).poll);
    if (poll?.at !== d.close) return json({ error: 'Essa enquete já foi encerrada.' }, 409);
    if (await small()) return tooFew();
    const max = Math.max(...poll.books.map(b => b.votes)), top = poll.books.filter(b => b.votes === max), chosen = poll.books[d.pick];
    if (top.length > 1 && !top.includes(chosen)) return json({ error: 'A votação empatou. Escolha um dos livros empatados.' }, 409);
    const { votes, ...book } = top.length > 1 ? chosen : top[0], { results: voted } = await DB.prepare('SELECT v.user_id AS u FROM club_votes v JOIN club_members m ON m.club_id = v.club_id AND m.user_id = v.user_id WHERE v.club_id = ?').bind(id).all();
    await DB.batch([noVotes, DB.prepare('UPDATE clubs SET poll = NULL WHERE id = ?').bind(id), dropNext(DB, id), addReading(DB, id, user.id, book, null, null, JSON.stringify(voted.map(v => v.u)))]);
    return full();
  }
  if (!k && 'act' in d) {
    const uid = Number(d.user), his = Number.isInteger(uid) ? await roleOf(uid) : 0, one = (sql, ...x) => DB.prepare(sql).bind(...x);
    if (d.act === 'approve' || d.act === 'refuse') {
      const asked = await one('UPDATE club_asks SET created_at = 0 WHERE club_id = ? AND user_id = ? AND created_at > 0 RETURNING user_id', id, uid).first(); // o pedido vale uma vez só
      if (asked && d.act === 'approve') await DB.batch([one('INSERT INTO club_members (club_id, user_id, approved, created_at) VALUES (?, ?, 1, ?) ON CONFLICT DO NOTHING', id, uid, Date.now()), one('DELETE FROM club_asks WHERE club_id = ? AND user_id = ?', id, uid)]);
    } else if (d.act === 'expel') {
      if (his >= mine) return json({ error: his === 3 ? 'Quem criou o clube não pode ser removido.' : 'Só quem criou o clube pode remover um administrador.' }, 403);
      if (his) await DB.batch([one('DELETE FROM club_members WHERE club_id = ? AND user_id = ?', id, uid), one('INSERT INTO club_asks (club_id, user_id, created_at) VALUES (?, ?, 0) ON CONFLICT DO UPDATE SET created_at = 0', id, uid), leaveReading(DB, id, uid)]);
    } else if (d.act === 'admin' || d.act === 'member') {
      if (mine < 3) return json({ error: 'Só quem criou o clube escolhe os administradores.' }, 403);
      if (his < 3) await one('UPDATE club_members SET admin = ? WHERE club_id = ? AND user_id = ?', d.act === 'admin' ? 1 : 0, id, uid).run();
    } else return json({ error: 'Pedido inválido.' }, 400);
    return full();
  }
  if (k) {
    if (!env.IMAGES) return json({ error: 'Não foi possível enviar a imagem agora.' }, 503);
    const { mime, buf, error, status } = await readImage(request, SIZES[k]);
    if (error) return json({ error }, status);
    await putImage(env, `club-${k}`, id, mime, buf);
    await env.DB.prepare(`UPDATE clubs SET ${k}_at = ?${k === 'cover' ? ", banner = 'img'" : ''} WHERE id = ?`).bind(Date.now(), id).run();
  } else {
    const set = {};
    if ('name' in d && !(set.name = cleanName(d.name))) return badName();
    if ('private' in d) set.private = d.private === true ? 1 : 0;
    if ('banner' in d) {
      const b = d.banner, ok = b === '' || (b === 'img' && row.cover_at) || (typeof b === 'string' && (b.startsWith('preset:') ? BANNER_PRESETS.includes(b.slice(7)) : b.startsWith('https://') && b.length <= 600));
      if (!ok) return json({ error: 'Capa inválida.' }, 400);
      set.banner = b || null;
    }
    if (!Object.keys(set).length) return json({ error: 'Pedido inválido.' }, 400);
    await DB.batch([DB.prepare(`UPDATE clubs SET ${Object.keys(set).map(f => `${f} = ?`).join(', ')} WHERE id = ?`).bind(...Object.values(set), id),
      // Ficou público: quem estava esperando aprovação entra. Quem foi expulso (created_at 0) continua precisando pedir.
      ...(set.private === 0 ? [DB.prepare('INSERT INTO club_members (club_id, user_id, approved, created_at) SELECT club_id, user_id, 1, ? FROM club_asks WHERE club_id = ? AND created_at > 0 ON CONFLICT DO NOTHING').bind(Date.now(), id), DB.prepare('DELETE FROM club_asks WHERE club_id = ? AND created_at > 0').bind(id)] : [])]);
  }
  return card();
}

// Quem sai do clube para de contar na leitura dele: o que concluiu até hoje vale, o resto vira XP normal.
const leaveReading = (DB, id, uid) => DB.prepare('UPDATE club_readers SET left_day = ? WHERE user_id = ? AND left_day IS NULL AND reading_id IN (SELECT id FROM club_readings WHERE club_id = ?)').bind(today(), uid, id);
const dropImages = async (env, id) => { for (const k in SIZES) await deleteImage(env, `club-${k}`, id); };

// Sai do clube. O criador só passa por aqui quando apaga a conta: o clube passa para o administrador mais antigo ou, sem nenhum, para o membro mais antigo; sem ninguém, o clube é apagado.
// Devolve false quando o clube foi apagado.
export async function leaveClub(env, id, userId) {
  const DB = env.DB;
  await DB.batch([DB.prepare('DELETE FROM club_members WHERE club_id = ? AND user_id = ?').bind(id, userId), leaveReading(DB, id, userId)]);
  await DB.prepare(`UPDATE clubs SET user_id = (SELECT m.user_id FROM club_members m WHERE m.club_id = ?1 AND NOT ${LEAVING('m.user_id')} ORDER BY m.admin DESC, m.created_at LIMIT 1)
    WHERE id = ?1 AND user_id = ?2`).bind(id, userId).run();
  if (!await DB.prepare('SELECT 1 FROM club_members WHERE club_id = ?').bind(id).first()) await DB.batch([...stopReading(DB, id), dropNext(DB, id)]);
  const dead = await DB.prepare('DELETE FROM clubs WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM club_members WHERE club_id = ?1) RETURNING id').bind(id).first();
  if (dead) await dropImages(env, id);
  return !dead;
}
