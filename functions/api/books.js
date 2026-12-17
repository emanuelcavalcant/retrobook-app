import { currentUser, json, readJson } from '../_auth.js';
import { focusOf } from './focus.js';

// Páginas da edição e página atual que a própria pessoa corrigiu (valem só no perfil dela).

export const today = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); // AAAA-MM-DD no horário de Brasília

// Enquanto a tabela book_days (migrate-007) não existir no banco, só a previsão de término fica de fora; o resto segue normal.
export const noBookDays = e => { if (!/no such table: book_days/i.test(String(e?.message))) throw e; return { results: [] }; };

// Páginas avançadas em cada livro nos últimos 14 dias: {bookKey: {dia: páginas}}. Só para a própria pessoa (previsão de término).
async function recentPages(env, userId) {
  const out = {};
  const { results } = await env.DB.prepare('SELECT book_key AS k, day, pages FROM book_days WHERE user_id = ? AND day > ?').bind(userId, today(new Date(Date.now() - 14 * 864e5))).all().catch(noBookDays);
  for (const r of results) (out[r.k] ||= {})[r.day] = r.pages;
  return out;
}

// GET /api/books -> as correções da pessoa logada.
export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const { results } = await env.DB.prepare(
    'SELECT book_key AS bookKey, pages, current_page AS currentPage FROM book_edits WHERE user_id = ? LIMIT 5000'
  ).bind(user.id).all();
  const rows = (await env.DB.prepare('SELECT day, pages FROM reading_days WHERE user_id = ? ORDER BY day DESC LIMIT 800').bind(user.id).all()).results;
  const days = rows.map(r => r.day), dayPages = Object.fromEntries(rows.filter(r => r.pages).map(r => [r.day, r.pages]));
  // Capas trocadas pela pessoa (R2): [{bookKey, cover}]
  const covers = [];
  if (env.IMAGES) {
    let cursor;
    do {
      const page = await env.IMAGES.list({ prefix: `cover/${user.id}/`, cursor, include: ['customMetadata'] });
      for (const o of page.objects) if (o.customMetadata?.bookKey) covers.push({ bookKey: o.customMetadata.bookKey, cover: `/api/img?u=${user.id}&k=cover&b=${o.key.split('/')[2]}&v=${o.uploaded.getTime()}` });
      cursor = page.truncated ? page.cursor : null;
    } while (cursor);
  }
  const inDb = (await env.DB.prepare('SELECT hash, book_key, updated_at FROM book_covers WHERE user_id = ?').bind(user.id).all()).results;
  for (const c of inDb) covers.push({ bookKey: c.book_key, cover: `/api/img?u=${user.id}&k=cover&b=${c.hash}&v=${c.updated_at}` });
  return json({ books: results, days, dayPages, covers, bookDays: await recentPages(env, user.id), focus: await focusOf(env, user.id) });
}

// PUT /api/books {bookKey, pages, currentPage, baseline?} -> salva a correção de um livro.
// baseline: a página em que a pessoa já está (depois de importar o CSV) — não conta como leitura do dia.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 1000);
  if (!d) return json({ error: 'json' }, 400);
  const bookKey = typeof d.bookKey === 'string' ? d.bookKey.trim().slice(0, 300) : '';
  const pages = Number(d.pages);
  const cur = d.currentPage === null || d.currentPage === undefined || d.currentPage === '' ? null : Number(d.currentPage);
  if (!bookKey || !Number.isInteger(pages) || pages < 1 || pages > 20000) return json({ error: 'Informe o total de páginas (1 a 20.000).' }, 400);
  if (cur !== null && (!Number.isInteger(cur) || cur < 0 || cur > pages)) return json({ error: 'A página atual precisa estar entre 0 e o total de páginas.' }, 400);
  const prev = await env.DB.prepare('SELECT current_page AS cur FROM book_edits WHERE user_id = ? AND book_key = ?').bind(user.id, bookKey).first();
  await env.DB.prepare(
    `INSERT INTO book_edits (user_id, book_key, pages, current_page, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(user_id, book_key) DO UPDATE SET pages = excluded.pages, current_page = excluded.current_page, updated_at = excluded.updated_at`
  ).bind(user.id, bookKey, pages, cur, Date.now()).run();
  // Atualizar a página atual conta como dia de leitura (sequência) e soma as páginas avançadas no dia.
  // Sem página anterior salva, a primeira vira o ponto de partida: não conta o livro inteiro num dia só.
  let counted = 0; // páginas somadas (ou tiradas) do dia de hoje
  if (cur !== null && d.baseline !== true) {
    counted = prev?.cur != null ? cur - prev.cur : 0;
    // Voltou a página (ex.: tocou em Terminei sem querer): sai do dia só o que este livro tinha somado hoje.
    if (counted < 0) {
      const { results: [t] } = await env.DB.prepare('SELECT pages FROM book_days WHERE user_id = ? AND book_key = ? AND day = ?').bind(user.id, bookKey, today()).all().catch(noBookDays);
      counted = -Math.min(-counted, Math.max(0, t?.pages || 0)) || 0;
    }
    await env.DB.prepare('INSERT INTO reading_days (user_id, day, pages) VALUES (?1, ?2, MAX(0, ?3)) ON CONFLICT(user_id, day) DO UPDATE SET pages = MAX(0, pages + ?3)')
      .bind(user.id, today(), counted).run();
    // Aqui a diferença pode ser negativa: quem digitou a página errada e corrigiu não fica com ritmo falso.
    if (prev?.cur != null && cur !== prev.cur) await env.DB.prepare('INSERT INTO book_days (user_id, book_key, day, pages) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(user_id, book_key, day) DO UPDATE SET pages = pages + excluded.pages')
      .bind(user.id, bookKey, today(), cur - prev.cur).run().catch(noBookDays);
  }
  return json({ ok: true, book: { bookKey, pages, currentPage: cur }, counted, bookDays: await recentPages(env, user.id) });
}
