import { currentUser, json, profileOf, readJson } from '../_auth.js';
import { measure, combine, forVisitors, picksOf, byWeight, isKind, xpFor, PALAVRA } from '../_conquistas.js';
import { countriesOf, withCatalog } from '../_catalogo.js';
import { settleOf } from '../_placar.js';
import { noFocus } from './focus.js';
import { noBookDays, today } from './books.js';
import { noGoals } from './goals.js';

// Banco ainda sem a migrate-018: o site segue sem as conquistas.
export const noAwards = e => { if (!/no such table: achievement/i.test(String(e?.message))) throw e; return null; };

// Leituras de clube de que a pessoa participa ou participou: [{title, author, since, until, over}], dias em AAAA-MM-DD. Banco ainda sem a migrate-020: nenhuma.
export const clubReads = (env, id) => settleOf(env, id).then(() => env.DB.prepare(`SELECT p.reading_id AS reading, p.title, p.author, p.place, CASE WHEN r.closed THEN NULL ELSE r.end_day END AS last, (r.finished = r.readers AND r.readers >= 4 AND p.left_day IS NULL) AS full, MAX(p.joined, r.start_day) AS since, MIN(COALESCE(r.end_day, '9999'), COALESCE(p.left_day, '9999')) AS until,
    (r.closed OR p.left_day IS NOT NULL OR COALESCE(r.end_day, '9999') < ?2) AS over FROM club_readers p JOIN club_readings r ON r.id = p.reading_id WHERE p.user_id = ?1`).bind(id, today()).all())
  .then(r => r.results, e => { if (!/no such table: club/i.test(String(e?.message))) throw e; return []; });

// found: país dos autores que o aparelho da pessoa achou no Wikidata; o nosso catálogo vale primeiro. É a mesma conta do Mapa de leituras.
async function load(env, id, found = {}) {
  const all = (sql) => env.DB.prepare(sql).bind(id).all();
  const rows = await all('SELECT kind, grade, note, seen FROM achievements WHERE user_id = ?').catch(noAwards);
  if (!rows) return null;
  const [state, lib, days, focus, reviews, left, clubs] = await Promise.all([
    env.DB.prepare('SELECT picks, level FROM achievement_state WHERE user_id = ?').bind(id).first(),
    env.DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(id).first(),
    all('SELECT day FROM reading_days WHERE user_id = ?'),
    all('SELECT SUM(seconds) AS s FROM focus_sessions WHERE user_id = ?').catch(noFocus),
    all('SELECT title, author, rating, body FROM reviews WHERE user_id = ?'),
    all("SELECT b.title, b.author FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id WHERE s.user_id = ? AND s.kind = 'custom' AND lower(trim(s.name)) = 'abandonados'"),
    clubReads(env, id),
  ]);
  const hosted = (await env.DB.prepare('SELECT COUNT(*) AS n FROM club_readings r JOIN clubs c ON c.id = r.club_id WHERE c.user_id = ? AND r.finished >= 4').bind(id).first().catch(e => { if (!/no such (table|column)/i.test(String(e?.message))) throw e; }))?.n || 0;
  const bookDays = clubs.some(c => c.over) ? (await all('SELECT book_key AS k, day, pages FROM book_days WHERE user_id = ?').catch(noBookDays)).results : [];
  // Um mês a mais para quem terminou no fim de dezembro e só abriu o site depois.
  const promise = today() >= `${PALAVRA}-01-01` && today() <= `${PALAVRA + 1}-01-31` ? (await env.DB.prepare("SELECT MIN(n) AS n FROM goals WHERE user_id = ? AND kind = 'ano' AND year = ?").bind(id, PALAVRA).all().catch(noGoals)).results[0]?.n || 0 : 0;
  const books = await withCatalog(env, lib ? JSON.parse(lib.data) : []);
  const countries = { ...found, ...await countriesOf(env, [...new Set(books.map(b => String(b.author || '')))]) };
  const m = measure({ books, countries, days: days.results.map(d => d.day), seconds: focus.results[0]?.s || 0, reviews: reviews.results, abandoned: left.results, clubs, bookDays, hosted, promise });
  return { state, rows: rows.results, ...combine(m, rows.results) };
}
const shape = d => ({ xp: d.xp, level: d.level, from: d.level > 1 ? xpFor(d.level) : 0, to: xpFor(d.level + 1) });

// GET /api/achievements -> as suas: {xp, level, from, to, items, picks, news, up}. Guarda as que você acabou de ganhar.
//   news: conquistas cuja animação ainda não apareceu. up: nível novo, ou null.
// GET /api/achievements?handle=<@> -> as de outra pessoa, sem dizer quais são as secretas que você não tem. Mesmas regras de privacidade do perfil.
// POST /api/achievements {countries: {autor: país}} -> o mesmo do GET das suas, contando também os autores que não estão no nosso catálogo.
export async function onRequestPost({ request, env }) {
  const d = await readJson(request, 200000), c = d?.countries;
  return answer({ request, env }, '', c && typeof c === 'object' && !Array.isArray(c) ? c : {});
}
export const onRequestGet = ({ request, env }) => answer({ request, env }, new URL(request.url).searchParams.get('handle'));
async function answer({ request, env }, handle, found) {
  const { id, me, error } = handle ? await profileOf(env, request, handle) : { id: (await currentUser(env, request))?.id };
  if (error) return error;
  if (!id) return json({ error: 'login' }, 401);
  const [d, mine] = await Promise.all([load(env, id, found), me ? env.DB.prepare('SELECT kind FROM achievements WHERE user_id = ?').bind(me).all().catch(noAwards) : null]);
  if (!d) return json({ off: true });
  const picks = picksOf(d.state?.picks, d.items);
  if (handle) return json({ ...shape(d), ...forVisitors(d.items, picks, (mine?.results || []).map(r => r.kind)) });
  const first = !d.state, now = Date.now();
  if (d.fresh.length) await env.DB.batch(d.fresh.map(f => env.DB.prepare('INSERT OR IGNORE INTO achievements (user_id, kind, grade, note, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, f.kind, f.grade, f.note, now)));
  if (first) await env.DB.prepare('INSERT OR IGNORE INTO achievement_state (user_id, level) VALUES (?, ?)').bind(id, d.level).run();
  // Na primeira vez entram todas as que a pessoa já tinha, uma animação por conquista (a do grau mais alto). A mais importante fica por último.
  const fresh = new Set([...d.rows.filter(r => !r.seen), ...d.fresh].map(r => r.kind)), news = byWeight(d.items).filter(i => fresh.has(i.k)).map(i => i.k).reverse();
  return json({ ...shape(d), items: d.items, picks, news, up: !first && d.level > d.state.level ? d.level : null });
}

// PUT /api/achievements {seen: [conquistas], level} -> as animações dessas apareceram. seen: true vem de aba aberta com o site antigo, que não conhece as mais novas: essas ficam para depois. {picks: [até 3]} -> destaques do perfil.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 1000);
  if (d?.seen === true || Array.isArray(d?.seen)) {
    const kinds = JSON.stringify(d.seen === true ? ['paises', 'mundo', 'palavra', 'malabar'] : d.seen.filter(k => typeof k === 'string' && isKind(k)));
    const level = Math.min(50, Math.max(1, Math.round(Number(d.level)) || 1));
    await env.DB.batch([
      env.DB.prepare(`UPDATE achievements SET seen = 1 WHERE user_id = ? AND seen = 0 AND kind ${d.seen === true ? 'NOT IN' : 'IN'} (SELECT value FROM json_each(?))`).bind(user.id, kinds),
      env.DB.prepare('UPDATE achievement_state SET level = MAX(level, ?) WHERE user_id = ?').bind(level, user.id),
    ]);
    return json({ ok: true });
  }
  const picks = Array.isArray(d?.picks) ? [...new Set(d.picks)].filter(k => typeof k === 'string' && isKind(k)).slice(0, 3) : [];
  if (!picks.length) return json({ error: 'Escolha pelo menos uma conquista.' }, 400);
  await env.DB.prepare('INSERT INTO achievement_state (user_id, picks) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET picks = excluded.picks').bind(user.id, JSON.stringify(picks)).run();
  return json({ ok: true, picks });
}
