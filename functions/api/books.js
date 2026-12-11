import { currentUser, json, readJson } from '../_auth.js';

// Páginas da edição e página atual que a própria pessoa corrigiu (valem só no perfil dela).

export const today = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); // AAAA-MM-DD no horário de Brasília

// GET /api/books -> as correções da pessoa logada.
export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const { results } = await env.DB.prepare(
    'SELECT book_key AS bookKey, pages, current_page AS currentPage FROM book_edits WHERE user_id = ? LIMIT 5000'
  ).bind(user.id).all();
  const days = (await env.DB.prepare('SELECT day FROM reading_days WHERE user_id = ? ORDER BY day DESC LIMIT 800').bind(user.id).all()).results.map(r => r.day);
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
  return json({ books: results, days, covers });
}

// PUT /api/books {bookKey, pages, currentPage} -> salva a correção de um livro.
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
  await env.DB.prepare(
    `INSERT INTO book_edits (user_id, book_key, pages, current_page, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(user_id, book_key) DO UPDATE SET pages = excluded.pages, current_page = excluded.current_page, updated_at = excluded.updated_at`
  ).bind(user.id, bookKey, pages, cur, Date.now()).run();
  // Atualizar a página atual conta como dia de leitura (para a sequência nas estatísticas).
  if (cur !== null) await env.DB.prepare('INSERT INTO reading_days (user_id, day) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(user.id, today()).run();
  return json({ ok: true, book: { bookKey, pages, currentPage: cur } });
}
