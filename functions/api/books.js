import { currentUser, json, readJson, whenOf } from '../_auth.js';
import { coversOf, spreadCovers } from '../_capas.js';
import { focusOf, noFocus } from './focus.js';
import { coverKey } from './img.js';
import { bookKey as shelfKey } from './shelves.js';

// Páginas da edição e página atual que a própria pessoa corrigiu (valem só no perfil dela).

export const today = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); // AAAA-MM-DD no horário de Brasília

// Enquanto a tabela book_days (migrate-007) não existir no banco, só a previsão de término fica de fora; o resto segue normal.
export const noBookDays = e => { if (!/no such table: book_days/i.test(String(e?.message))) throw e; return { results: [] }; };

// Sem a tabela book_isbn (migrate-024) o resto segue normal.
export const noIsbn = e => { if (!/no such table: book_isbn/i.test(String(e?.message))) throw e; return { results: [], missing: true }; };

// Páginas avançadas em cada livro nos últimos 14 dias: {bookKey: {dia: páginas}}. Só para a própria pessoa (previsão de término).
async function recentPages(env, userId) {
  const out = {};
  const { results } = await env.DB.prepare('SELECT book_key AS k, day, pages FROM book_days WHERE user_id = ? AND day > ?').bind(userId, today(new Date(Date.now() - 14 * 864e5))).all().catch(noBookDays);
  for (const r of results) (out[r.k] ||= {})[r.day] = r.pages;
  return out;
}

// GET /api/books -> as correções da pessoa logada.
export async function onRequestGet({ request, env, waitUntil }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const { results } = await env.DB.prepare(
    'SELECT book_key AS bookKey, pages, current_page AS currentPage FROM book_edits WHERE user_id = ? LIMIT 5000'
  ).bind(user.id).all();
  const rows = (await env.DB.prepare('SELECT day, pages FROM reading_days WHERE user_id = ? ORDER BY day DESC LIMIT 800').bind(user.id).all()).results;
  const days = rows.map(r => r.day), dayPages = Object.fromEntries(rows.filter(r => r.pages).map(r => [r.day, r.pages]));
  const covers = await coversOf(env, user.id), isbns = (await env.DB.prepare('SELECT book_key AS bookKey, isbn FROM book_isbn WHERE user_id = ?').bind(user.id).all().catch(noIsbn)).results;
  waitUntil(spreadCovers(env, user.id, covers).catch(e => console.error('spreadCovers', e.message))); // resenhas e posts que ficaram com a capa antiga
  return json({ books: results, days, dayPages, covers, isbns, bookDays: await recentPages(env, user.id), focus: await focusOf(env, user.id) });
}

// PUT /api/books {bookKey, pages, currentPage, baseline?, ago?} -> salva a correção de um livro.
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
  const when = whenOf(d), day = today(new Date(when));
  const prev = await env.DB.prepare('SELECT pages, current_page AS cur, updated_at AS at FROM book_edits WHERE user_id = ? AND book_key = ?').bind(user.id, bookKey).first();
  // Chegou atrasada e já existe uma atualização mais nova (outro aparelho, ou esta mesma num envio repetido): a página fica; só o dia conta como lido.
  if (d.ago > 0 && prev?.at > when) {
    if (cur !== null && d.baseline !== true) await env.DB.prepare('INSERT INTO reading_days (user_id, day, pages) VALUES (?, ?, 0) ON CONFLICT(user_id, day) DO NOTHING').bind(user.id, day).run();
    return json({ ok: true, book: { bookKey, pages: prev.pages, currentPage: prev.cur }, counted: 0, bookDays: await recentPages(env, user.id) });
  }
  await env.DB.prepare(
    `INSERT INTO book_edits (user_id, book_key, pages, current_page, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(user_id, book_key) DO UPDATE SET pages = excluded.pages, current_page = excluded.current_page, updated_at = excluded.updated_at`
  ).bind(user.id, bookKey, pages, cur, when).run();
  // Atualizar a página atual conta como dia de leitura (sequência) e soma as páginas avançadas no dia.
  // Sem página anterior salva, a primeira vira o ponto de partida: não conta o livro inteiro num dia só.
  let counted = 0; // páginas somadas (ou tiradas) do dia de hoje
  if (cur !== null && d.baseline !== true) {
    counted = prev?.cur != null ? cur - prev.cur : 0;
    // Voltou a página (ex.: tocou em Terminei sem querer): sai do dia só o que este livro tinha somado hoje.
    if (counted < 0) {
      const { results: [t] } = await env.DB.prepare('SELECT pages FROM book_days WHERE user_id = ? AND book_key = ? AND day = ?').bind(user.id, bookKey, day).all().catch(noBookDays);
      counted = -Math.min(-counted, Math.max(0, t?.pages || 0)) || 0;
    }
    await env.DB.prepare('INSERT INTO reading_days (user_id, day, pages) VALUES (?1, ?2, MAX(0, ?3)) ON CONFLICT(user_id, day) DO UPDATE SET pages = MAX(0, pages + ?3)')
      .bind(user.id, day, counted).run();
    // Aqui a diferença pode ser negativa: quem digitou a página errada e corrigiu não fica com ritmo falso.
    if (prev?.cur != null && cur !== prev.cur) await env.DB.prepare('INSERT INTO book_days (user_id, book_key, day, pages) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(user_id, book_key, day) DO UPDATE SET pages = pages + excluded.pages')
      .bind(user.id, bookKey, day, cur - prev.cur).run().catch(noBookDays);
  }
  return json({ ok: true, book: { bookKey, pages, currentPage: cur }, counted, bookDays: await recentPages(env, user.id) });
}

// POST /api/books {action: 'rename' | 'delete', ...} -> troca de edição que muda título/autor, ou livro excluído.
//   rename {from, to, fromTitle, fromAuthor, title, author, cover?}: leva para a chave nova as páginas, o progresso, os dias, o Foco,
//     a resenha, a capa trocada, o lugar nas estantes e os posts já publicados. A estante de leituras (user_library) o aparelho salva à parte.
//   isbn {books: [{bookKey, isbn}], keep?}: ISBN dos livros fora das leituras; keep não mexe no que já tem.
//   delete {bookKey, title, author}: apaga tudo isso do livro. Os dias de leitura (sequência) e os posts publicados ficam.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 200000);
  const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
  const DB = env.DB, id = user.id;
  const coverOf = async k => { const key = await coverKey(id, k); return { key, hash: key.split('/')[2] }; };
  const myShelves = 'shelf_id IN (SELECT id FROM shelves WHERE user_id = ?)';

  if (d?.action === 'isbn') {
    const rows = (Array.isArray(d.books) ? d.books : []).slice(0, 500).map(b => [str(b?.bookKey, 300), str(b?.isbn, 20).replace(/[\s-]/g, '').toUpperCase()]);
    if (!rows.length || rows.some(([k, i]) => !k || !/^(\d{9}[\dX]|\d{13})?$/.test(i))) return json({ error: 'O ISBN tem 10 ou 13 números.' }, 400);
    const sql = `INSERT INTO book_isbn (user_id, book_key, isbn) VALUES (?, ?, ?) ON CONFLICT(user_id, book_key) DO ${d.keep === true ? 'NOTHING' : 'UPDATE SET isbn = excluded.isbn'}`;
    try { for (let i = 0; i < rows.length; i += 50) await DB.batch(rows.slice(i, i + 50).map(r => DB.prepare(sql).bind(id, ...r))); }
    catch (e) { noIsbn(e); return json({ error: 'Falta criar a tabela do ISBN no banco (migrate-024).' }, 503); }
    return json({ ok: true });
  }

  if (d?.action === 'delete') {
    const key = str(d.bookKey, 300), sk = shelfKey(str(d.title, 300), str(d.author, 200));
    if (!key || !str(d.title, 300)) return json({ error: 'Livro inválido.' }, 400);
    const c = await coverOf(key);
    await DB.prepare('DELETE FROM book_days WHERE user_id = ? AND book_key = ?').bind(id, key).run().catch(noBookDays);
    await DB.prepare('DELETE FROM focus_sessions WHERE user_id = ? AND book_key = ?').bind(id, key).run().catch(noFocus);
    await DB.prepare('DELETE FROM book_isbn WHERE user_id = ? AND book_key = ?').bind(id, key).run().catch(noIsbn);
    await DB.batch([
      DB.prepare('DELETE FROM book_edits WHERE user_id = ? AND book_key = ?').bind(id, key),
      DB.prepare('DELETE FROM reviews WHERE user_id = ? AND book_key = ?').bind(id, key),
      DB.prepare('DELETE FROM book_covers WHERE user_id = ? AND hash = ?').bind(id, c.hash),
      DB.prepare(`DELETE FROM shelf_books WHERE book_key = ? AND ${myShelves}`).bind(sk, id),
    ]);
    if (env.IMAGES) await env.IMAGES.delete(c.key);
    return json({ ok: true });
  }

  if (d?.action !== 'rename') return json({ error: 'Ação inválida.' }, 400);
  const from = str(d.from, 300), to = str(d.to, 300), title = str(d.title, 300), author = str(d.author, 200);
  const cover = typeof d.cover === 'string' && d.cover.startsWith('https://') ? d.cover.slice(0, 600) : '';
  if (!from || !to || !title) return json({ error: 'Livro inválido.' }, 400);
  let covers;
  if (from !== to) {
    // OR REPLACE: se a chave nova já tinha algo (raro), fica o que veio do livro antigo.
    await DB.prepare('UPDATE OR REPLACE book_days SET book_key = ? WHERE user_id = ? AND book_key = ?').bind(to, id, from).run().catch(noBookDays);
    await DB.prepare('UPDATE focus_sessions SET book_key = ? WHERE user_id = ? AND book_key = ?').bind(to, id, from).run().catch(noFocus);
    await DB.prepare('UPDATE OR REPLACE book_isbn SET book_key = ? WHERE user_id = ? AND book_key = ?').bind(to, id, from).run().catch(noIsbn);
    await DB.batch([
      DB.prepare('UPDATE OR REPLACE book_edits SET book_key = ? WHERE user_id = ? AND book_key = ?').bind(to, id, from),
      DB.prepare(`UPDATE OR REPLACE reviews SET book_key = ?1, title = ?2, author = ?3, cover_url = CASE WHEN ?4 <> '' THEN ?4 ELSE cover_url END WHERE user_id = ?5 AND book_key = ?6`).bind(to, title, author, cover, id, from),
    ]);
    // Capa trocada pela pessoa: vai para a chave nova (a da edição nova, se houver, é enviada depois e grava por cima).
    const a = await coverOf(from), b = await coverOf(to);
    if (env.IMAGES) {
      const o = await env.IMAGES.get(a.key);
      if (o) { await env.IMAGES.put(b.key, await o.arrayBuffer(), { httpMetadata: o.httpMetadata, customMetadata: { bookKey: to } }); await env.IMAGES.delete(a.key); }
    }
    await DB.prepare('UPDATE OR REPLACE book_covers SET hash = ?, book_key = ? WHERE user_id = ? AND hash = ?').bind(b.hash, to, id, a.hash).run();
    // O endereço da capa leva o código da chave: posts, resenhas e estantes passam a apontar para o novo.
    const sql = (table, col, own) => DB.prepare(`UPDATE ${table} SET ${col} = replace(${col}, ?1, ?2) WHERE ${own} AND instr(${col}, ?1) > 0`).bind(a.hash, b.hash, id);
    await DB.batch([sql('posts', 'book_cover', 'user_id = ?3'), sql('reviews', 'cover_url', 'user_id = ?3'), sql('shelf_books', 'cover', myShelves.replace('?', '?3'))]);
    covers = [a.hash, b.hash];
  } else await DB.prepare(`UPDATE reviews SET title = ?1, author = ?2, cover_url = CASE WHEN ?3 <> '' THEN ?3 ELSE cover_url END WHERE user_id = ?4 AND book_key = ?5`).bind(title, author, cover, id, from).run(); // só acento ou maiúscula
  // Estantes (Meus livros, Abandonados, Quero ler e as suas) usam outra chave: título|autor.
  const sFrom = shelfKey(str(d.fromTitle, 300), str(d.fromAuthor, 200)), sTo = shelfKey(title, author);
  await DB.prepare(`UPDATE OR REPLACE shelf_books SET book_key = ?1, title = ?2, author = ?3, cover = CASE WHEN ?4 <> '' THEN ?4 ELSE cover END WHERE book_key = ?5 AND ${myShelves.replace('?', '?6')}`)
    .bind(sTo, title, author, cover, sFrom, id).run();
  // Posts já publicados sobre o livro: o nome e o autor acompanham (o que está desenhado em adesivo não muda).
  const named = (await DB.prepare('SELECT DISTINCT book_title AS t, book_author AS a FROM posts WHERE user_id = ? AND book_title IS NOT NULL').bind(id).all()).results.filter(p => shelfKey(p.t, p.a) === sFrom);
  if (named.length) await DB.batch(named.map(p => DB.prepare(`UPDATE posts SET book_title = ?1, book_author = ?2, book_cover = CASE WHEN ?3 <> '' THEN ?3 ELSE book_cover END WHERE user_id = ?4 AND book_title = ?5 AND book_author IS ?6`)
    .bind(title, author || null, cover, id, p.t, p.a)));
  // Leituras de clube: a participação aponta para o livro pelo nome.
  const clubs = (await DB.prepare('SELECT DISTINCT title AS t, author AS a FROM club_readers WHERE user_id = ?').bind(id).all().catch(e => { if (!/no such table/i.test(String(e?.message))) throw e; return { results: [] }; })).results.filter(c => shelfKey(c.t, c.a) === sFrom);
  for (const c of clubs) await DB.prepare('UPDATE club_readers SET title = ?, author = ? WHERE user_id = ? AND title = ? AND author = ?').bind(title, author, id, c.t, c.a).run();
  return json({ ok: true, covers });
}
