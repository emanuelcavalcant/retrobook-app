import { currentUser, json, profileOf, safeCover, seesDates, themeOf } from '../_auth.js';
import { fillCovers, withCatalog } from '../_catalogo.js';
import { seriesOfBooks } from '../_series.js';
import { goalsOf, shownGoal } from './goals.js';
import { storiesBy } from './stories.js';

// Cópia da estante de leituras (lidos e lendo) que o aparelho da pessoa envia depois de importar o CSV.
// É o que outras pessoas veem no perfil dela: estante, resenhas para fazer e estatísticas.
const MAX_BYTES = 1_500_000, MAX_BOOKS = 5000;

// GET /api/library?handle=<@> -> {books, days, goal: a meta do ano que a pessoa deixa aparecer, stories: os de 24 horas}. A sua traz goals, todas as metas.
// Público, menos em perfil privado (só quem foi aceito). Sem handle: a sua.
// Quem não segue recebe os livros sem as datas (start, date), já do mais recente ao mais antigo; seq guarda essa ordem.
const when = b => /^\d{2}\/\d{2}\/\d{4}$/.test(b.date || '') ? b.date.split('/').reverse().join('') : '';
const undated = books => books.sort((a, b) => when(b).localeCompare(when(a))).map((b, seq) => ({ ...b, seq, start: '', date: '', ...(b.past && { past: b.past.map(p => ({ year: p.year })) }) }));
export async function onRequestGet({ request, env }) {
  const handle = new URL(request.url).searchParams.get('handle');
  const { id, me, error } = handle ? await profileOf(env, request, handle) : { id: (await currentUser(env, request))?.id };
  if (error) return error;
  if (!id) return json({ error: 'Pessoa não encontrada.' }, 404);
  const [{ results: [lib] }, { results: rows }] = await env.DB.batch(['SELECT data, updated_at FROM user_library WHERE user_id = ?', 'SELECT day, pages FROM reading_days WHERE user_id = ? ORDER BY day DESC LIMIT 800'].map(q => env.DB.prepare(q).bind(id)));
  const dayPages = Object.fromEntries(rows.filter(r => r.pages).map(r => [r.day, r.pages]));
  const books = await withCatalog(env, await fillCovers(env, lib ? JSON.parse(lib.data) : [], new URL(request.url).origin, 'coverUrl')), open = !handle || await seesDates(env, me, id);
  return json({ books: open ? books : undated(books), days: rows.map(r => r.day), dayPages, updatedAt: lib?.updated_at || 0, ...(handle ? { theme: await themeOf(env, id), goal: await shownGoal(env, id), stories: (await storiesBy(env, '?', id)).get(id) || [] } : { goals: await goalsOf(env, id) }) });
}

const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
const int = (v, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
// Lugar do livro na saga {id, name, pos, total}: serve para saber se a pessoa leu a saga inteira.
// shortcut: fica salvo com o livro e não muda se a saga ganhar um volume depois; consultar de novo quando isso importar.
const cleanSaga = s => s && typeof s === 'object' && int(s.id, 1e9) && str(s.name, 120) ? { id: int(s.id, 1e9), name: str(s.name, 120), pos: Math.min(1000, Math.max(0, Number(s.pos) || 0)), total: int(s.total, 1000) } : null;
export function cleanBook(b) {
  if (!b || typeof b !== 'object' || !str(b.title, 300) || !['read', 'reading'].includes(b.status)) return null;
  const coverUrl = safeCover(b.coverUrl), cover0 = safeCover(b.cover0);
  const pages = int(b.pages, 20000), currentPage = Math.min(int(b.currentPage, 20000), pages);
  const past = (Array.isArray(b.past) ? b.past : []).slice(-50).map(p => ({ start: str(p?.start, 10), date: str(p?.date, 10), year: int(p?.year, 3000) || null }));
  return {
    title: str(b.title, 300), author: str(b.author, 200), coverUrl, cover0, pages, isbn: str(b.isbn, 13), start: str(b.start, 10), rating: Math.min(5, Math.max(0, Number(b.rating) || 0)),
    genre: str(b.genre, 80), year: int(b.year, 3000) || null, month: int(b.month, 12) || null, date: str(b.date, 10), series: str(b.series, 120), saga: cleanSaga(b.saga),
    status: b.status, currentPage, pct: b.status === 'reading' && pages ? Math.round(currentPage / pages * 100) : null,
    ...((b.status === 'read' || past.length) && [1, 2, 3].includes(b.top) ? { top: b.top } : {}), // lugar no Top 3 escolhido pela pessoa
    ...(b.ownGenre === true ? { ownGenre: true } : {}), // gênero escrito pela pessoa: vale mais que o do catálogo
    ...(b.format === 'ebook' ? { format: 'ebook' } : {}), // lido em e-book (sem o campo: livro físico)
    ...(b.loved === true ? { loved: true } : {}), // AMEI: acima das 5 estrelas
    ...(b.hated === true ? { hated: true } : {}), // ODIEI: abaixo de meia estrela
    ...(past.length ? { past } : {}) // releitura: as leituras já terminadas antes desta
  };
}

// Livro sem saga: pergunta ao Hardcover pelo ISBN e, sem resposta, pelo título e autor. Grava só se ninguém salvou uma estante mais nova enquanto procurava.
// Devolve {series, sagas} por ISBN ou, no livro sem ISBN, por "título|autor".
async function fillSagas(env, userId, books, at) {
  const ask = books.filter(b => !b.saga), series = {}, sagas = {};
  if (ask.length) try {
    const find = await seriesOfBooks(env, ask, userId);
    for (const b of ask) {
      const s = find(b), key = b.isbn || `${b.title}|${b.author}`; if (!s) continue;
      if (!b.series) series[key] = b.series = str(s.name, 120);
      if ((b.saga = cleanSaga(s))) sagas[key] = b.saga;
    }
    if (Object.keys(series).length || Object.keys(sagas).length) await env.DB.prepare('UPDATE user_library SET data = ? WHERE user_id = ? AND updated_at = ?').bind(JSON.stringify(books), userId, at).run();
  } catch (e) { console.error('sagas da estante', e); }
  return { series, sagas };
}

// POST /api/library -> procura a saga dos livros já salvos que ainda não têm (aba Minhas sagas). Não recebe nem troca a estante.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const lib = await env.DB.prepare('SELECT data, updated_at FROM user_library WHERE user_id = ?').bind(user.id).first();
  return json({ ok: true, ...(lib ? await fillSagas(env, user.id, JSON.parse(lib.data), lib.updated_at) : {}) });
}

// PUT /api/library [books] -> substitui a cópia da própria estante.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'json' }, 415);
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json({ error: 'Estante grande demais.' }, 413);
  let list; try { list = JSON.parse(raw); } catch { return json({ error: 'json' }, 400); }
  if (!Array.isArray(list)) return json({ error: 'json' }, 400);
  const books = list.slice(0, MAX_BOOKS).map(cleanBook).filter(Boolean);
  // Grava antes de tudo: a procura das sagas é um extra e não pode impedir a estante de ser salva.
  const now = Date.now();
  await env.DB.prepare(`INSERT INTO user_library (user_id, data, updated_at) VALUES (?1, ?2, ?3)
    ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).bind(user.id, JSON.stringify(books), now).run();
  return json({ ok: true, count: books.length, ...await fillSagas(env, user.id, books, now) }); // sagas achadas, para o aparelho mostrar já
}
