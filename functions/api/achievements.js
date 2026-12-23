import { currentUser, json, profileOf, readJson } from '../_auth.js';
import { measure, combine, forVisitors, picksOf, byWeight, isKind, xpFor } from '../_conquistas.js';
import { noFocus } from './focus.js';

// Banco ainda sem a migrate-018: o site segue sem as conquistas.
export const noAwards = e => { if (!/no such table: achievement/i.test(String(e?.message))) throw e; return null; };

async function load(env, id) {
  const all = (sql) => env.DB.prepare(sql).bind(id).all();
  const rows = await all('SELECT kind, grade, note, seen FROM achievements WHERE user_id = ?').catch(noAwards);
  if (!rows) return null;
  const [state, lib, days, focus, reviews, left] = await Promise.all([
    env.DB.prepare('SELECT picks, level FROM achievement_state WHERE user_id = ?').bind(id).first(),
    env.DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(id).first(),
    all('SELECT day FROM reading_days WHERE user_id = ?'),
    all('SELECT SUM(seconds) AS s FROM focus_sessions WHERE user_id = ?').catch(noFocus),
    all('SELECT title, author, rating, body FROM reviews WHERE user_id = ?'),
    all("SELECT b.title, b.author FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id WHERE s.user_id = ? AND s.kind = 'custom' AND lower(trim(s.name)) = 'abandonados'"),
  ]);
  const m = measure({ books: lib ? JSON.parse(lib.data) : [], days: days.results.map(d => d.day), seconds: focus.results[0]?.s || 0, reviews: reviews.results, abandoned: left.results });
  return { state, rows: rows.results, ...combine(m, rows.results) };
}
const shape = d => ({ xp: d.xp, level: d.level, from: d.level > 1 ? xpFor(d.level) : 0, to: xpFor(d.level + 1) });

// GET /api/achievements -> as suas: {xp, level, from, to, items, picks, news, up}. Guarda as que você acabou de ganhar.
//   news: conquistas cuja animação ainda não apareceu. up: nível novo, ou null.
// GET /api/achievements?handle=<@> -> as de outra pessoa, sem dizer quais são as secretas que você não tem. Mesmas regras de privacidade do perfil.
export async function onRequestGet({ request, env }) {
  const handle = new URL(request.url).searchParams.get('handle');
  const { id, error } = handle ? await profileOf(env, request, handle) : { id: (await currentUser(env, request))?.id };
  if (error) return error;
  if (!id) return json({ error: 'login' }, 401);
  const d = await load(env, id);
  if (!d) return json({ off: true });
  const picks = picksOf(d.state?.picks, d.items);
  if (handle) {
    const me = (await currentUser(env, request))?.id, seen = me ? (await env.DB.prepare('SELECT kind FROM achievements WHERE user_id = ?').bind(me).all()).results.map(r => r.kind) : [];
    return json({ ...shape(d), ...forVisitors(d.items, picks, seen) });
  }
  const first = !d.state, now = Date.now();
  if (d.fresh.length) await env.DB.batch(d.fresh.map(f => env.DB.prepare('INSERT OR IGNORE INTO achievements (user_id, kind, grade, note, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, f.kind, f.grade, f.note, now)));
  if (first) await env.DB.prepare('INSERT OR IGNORE INTO achievement_state (user_id, level) VALUES (?, ?)').bind(id, d.level).run();
  // Na primeira vez entram todas as que a pessoa já tinha, uma animação por conquista (a do grau mais alto). A mais importante fica por último.
  const fresh = new Set([...d.rows.filter(r => !r.seen), ...d.fresh].map(r => r.kind)), news = byWeight(d.items).filter(i => fresh.has(i.k)).map(i => i.k).reverse();
  return json({ ...shape(d), items: d.items, picks, news, up: !first && d.level > d.state.level ? d.level : null });
}

// PUT /api/achievements {seen: true, level} -> as animações apareceram. {picks: [até 3]} -> destaques do perfil.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 1000);
  if (d?.seen === true) {
    const level = Math.min(50, Math.max(1, Math.round(Number(d.level)) || 1));
    await env.DB.batch([
      env.DB.prepare('UPDATE achievements SET seen = 1 WHERE user_id = ? AND seen = 0').bind(user.id),
      env.DB.prepare('UPDATE achievement_state SET level = MAX(level, ?) WHERE user_id = ?').bind(level, user.id),
    ]);
    return json({ ok: true });
  }
  const picks = Array.isArray(d?.picks) ? [...new Set(d.picks)].filter(k => typeof k === 'string' && isKind(k)).slice(0, 3) : [];
  if (!picks.length) return json({ error: 'Escolha pelo menos uma conquista.' }, 400);
  await env.DB.prepare('INSERT INTO achievement_state (user_id, picks) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET picks = excluded.picks').bind(user.id, JSON.stringify(picks)).run();
  return json({ ok: true, picks });
}
