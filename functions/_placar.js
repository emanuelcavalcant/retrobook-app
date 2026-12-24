// Ranking do Clube do Livro. Pontos de uma leitura: 1 por 1% lido, 5 por dia em que leu (até 20 dias), 50 por concluir dentro dela e 10 por votar na enquete que escolheu o livro.
// O pódio sai no dia seguinte ao fim da leitura e fica guardado (club_readers.place e points): editar a estante depois não muda o resultado. O bônus de XP está em _conquistas.js (PODIUM).
import { LEAVING, NOT_BLOCKED, CAN_SEE } from './_auth.js';
import { finishedIn, deviceKey } from './_conquistas.js';
import { today } from './api/books.js';

export const MIN_READERS = 4; // participantes para o pódio valer
export const pointsOf = ({ pct, days, done, voted }) => pct + 5 * Math.min(days, 20) + (done ? 50 : 0) + (voted ? 10 : 0);

// Participantes da leitura r {id, start, end, voters}, do ponto de vista de me (0 = ninguém): {id, name, handle, avatar, hidden, ok: me pode ver o progresso, blocked, pct (null sem o livro na estante), done, points, place}. points e place: os guardados, se a leitura já fechou.
// shortcut: lê até 500 participantes por leitura; guardar os pontos a cada progresso se algum clube passar disso.
export async function standings(env, r, me = 0) {
  const [{ results: people }, { results: days }] = await env.DB.batch([
    env.DB.prepare(`SELECT u.id, u.handle, COALESCE(u.display_name, u.name) AS name, CASE WHEN u.photo_at THEN '/api/img?u=' || u.id || '&k=avatar&v=' || u.photo_at ELSE u.avatar_url END AS avatar, p.title, p.author, p.hidden, u.private, p.points, p.place, MAX(p.joined, ?3) AS since, ${CAN_SEE('u.id')} AS ok, NOT (${NOT_BLOCKED('u.id')}) AS blocked,
        (SELECT json_group_array(json(j.value)) FROM user_library l, json_each(l.data) j WHERE l.user_id = p.user_id AND json_extract(j.value, '$.title') = p.title AND COALESCE(json_extract(j.value, '$.author'), '') = p.author) AS books
      FROM club_readers p JOIN users u ON u.id = p.user_id WHERE p.reading_id = ?2 AND p.left_day IS NULL AND NOT ${LEAVING('u.id')} ORDER BY p.joined LIMIT 500`).bind(me, r.id, r.start),
    env.DB.prepare(`SELECT d.user_id AS id, d.book_key AS k, COUNT(*) AS n FROM club_readers p JOIN book_days d ON d.user_id = p.user_id WHERE p.reading_id = ?1 AND p.left_day IS NULL AND d.pages > 0 AND d.day >= MAX(p.joined, ?2) AND d.day <= COALESCE(?3, '9999') GROUP BY d.user_id, d.book_key`).bind(r.id, r.start, r.end),
  ]);
  const voters = JSON.parse(r.voters || '[]');
  return people.map(({ books, since, title, author, ...p }) => {
    const list = JSON.parse(books), read = list.find(b => finishedIn(b, { since, until: r.end || '9999' })), done = !!read, b = list.find(x => x.status === 'reading'), pct = done ? 100 : b ? Math.min(b.pct || 0, 100) : null;
    const key = deviceKey({ title, author }), n = days.find(d => d.id === p.id && d.k === key)?.n || 0;
    return { ...p, hidden: !!p.hidden, ok: !!p.ok, blocked: !!p.blocked, done, pct, key, rating: read?.rating || 0, pages: Math.round((read || b)?.pages * pct / 100) || 0, points: r.settled ? p.points : pointsOf({ pct: pct || 0, days: n, done, voted: voters.includes(p.id) }) };
  });
}

// Lugar de cada um, com empate no mesmo lugar (1º, 1º, 3º).
export const placed = (list, value) => list.map(p => ({ ...p, rank: 1 + list.filter(x => value(x) > value(p)).length }));

// Fecha as leituras que acabaram até ontem: guarda os pontos e o pódio. where: trecho SQL sobre r, com ?2.
async function settle(env, where, id) {
  const { results } = await env.DB.prepare(`SELECT r.id, r.start_day AS start, r.end_day AS end, r.voters FROM club_readings r WHERE r.settled = 0 AND r.end_day < ?1 AND r.start_day IS NOT NULL AND ${where} LIMIT 10`).bind(today(), id).all();
  for (const r of results) {
    const all = await standings(env, r), seen = all.filter(p => !p.hidden), podium = all.length < MIN_READERS ? [] : placed(seen.filter(p => p.done), p => p.points).filter(p => p.rank <= 3);
    await env.DB.batch([...seen.map(p => env.DB.prepare('UPDATE club_readers SET points = ?, place = ? WHERE reading_id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM club_readings WHERE id = reading_id AND settled = 0)').bind(p.points, podium.find(x => x.id === p.id)?.rank ?? null, r.id, p.id)),
      env.DB.prepare('UPDATE club_readings SET settled = 1, readers = ?, finished = ? WHERE id = ? AND settled = 0').bind(all.length, all.filter(p => p.done).length, r.id)]);
  }
}
export const settleClub = (env, club) => settle(env, 'r.club_id = ?2', club);
export const settleOf = (env, user) => settle(env, '(EXISTS (SELECT 1 FROM club_readers p WHERE p.reading_id = r.id AND p.user_id = ?2) OR EXISTS (SELECT 1 FROM clubs c WHERE c.id = r.club_id AND c.user_id = ?2))', user);

// Story da leitura que acabou, para quem participou. A imagem sai do app: quem tem perfil privado, escondeu o progresso ou tem bloqueio com me entra só na contagem, sem nome nem foto.
// Páginas e quantos concluíram só aparecem quando me pode ver o progresso de todos; a nota do clube, com pelo menos 2 notas. podium: só para quem ficou nele.
export async function storyOf(env, me, r, all) {
  const seen = p => p.id === me || (p.ok && !p.hidden), open = p => p.id === me || (seen(p) && !p.private && !p.blocked), clear = all.every(seen);
  const { results } = await env.DB.prepare('SELECT user_id AS id, book_key AS k, rating FROM reviews WHERE rating > 0 AND book_key IN (SELECT value FROM json_each(?1)) AND user_id IN (SELECT user_id FROM club_readers WHERE reading_id = ?2)').bind(JSON.stringify([...new Set(all.map(p => p.key))]), r.id).all();
  const rates = all.filter(p => p.done && seen(p)).map(p => results.find(x => x.id === p.id && x.k === p.key)?.rating || p.rating).filter(n => n > 0);
  const top = all.some(p => p.id === me && p.place) && all.filter(p => p.place).sort((a, b) => a.place - b.place || (b.id === me) - (a.id === me)).slice(0, 3);
  return { readers: all.length, days: Math.round((Date.parse(r.end) - Date.parse(r.start)) / 864e5) + 1, done: clear ? all.filter(p => p.done).length : null, pages: clear ? all.reduce((n, p) => n + p.pages, 0) : null,
    rating: rates.length > 1 ? Math.round(rates.reduce((a, b) => a + b) / rates.length * 10) / 10 : null,
    faces: all.filter(open).sort((a, b) => (b.id === me) - (a.id === me) || b.done - a.done).slice(0, 14).map(p => ({ name: p.name, avatar: p.avatar })),
    podium: top ? top.map(p => open(p) ? { place: p.place, name: p.name, avatar: p.avatar, points: p.points } : { place: p.place }) : null };
}
