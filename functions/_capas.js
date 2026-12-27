// Capa que a pessoa trocou: vale em tudo do perfil dela. No route: this file exports no onRequest handler.
import { deviceKey } from './_conquistas.js';

// As capas trocadas pela pessoa: [{bookKey, cover}] (R2 e, nas antigas, D1).
export async function coversOf(env, userId) {
  const covers = [];
  if (env.IMAGES) {
    let cursor;
    do {
      const page = await env.IMAGES.list({ prefix: `cover/${userId}/`, cursor, include: ['customMetadata'] });
      for (const o of page.objects) if (o.customMetadata?.bookKey) covers.push({ bookKey: o.customMetadata.bookKey, cover: `/api/img?u=${userId}&k=cover&b=${o.key.split('/')[2]}&v=${o.uploaded.getTime()}` });
      cursor = page.truncated ? page.cursor : null;
    } while (cursor);
  }
  const inDb = (await env.DB.prepare('SELECT hash, book_key, updated_at FROM book_covers WHERE user_id = ?').bind(userId).all()).results;
  for (const c of inDb) covers.push({ bookKey: c.book_key, cover: `/api/img?u=${userId}&k=cover&b=${c.hash}&v=${c.updated_at}` });
  return covers;
}

// Leva as capas para as cópias guardadas nas resenhas e nos posts da pessoa. Só grava o que está diferente.
// As estantes guardam a capa original (é para ela que "Voltar à capa original" volta): lá a troca entra na leitura (shelves.js).
export async function spreadCovers(env, userId, covers) {
  if (!covers.length) return;
  const want = new Map(covers.map(c => [c.bookKey, c.cover])), stale = (k, c) => want.has(k) && want.get(k) !== (c || '');
  const [reviews, posts] = (await env.DB.batch([
    env.DB.prepare('SELECT book_key AS k, cover_url AS c FROM reviews WHERE user_id = ?').bind(userId),
    env.DB.prepare('SELECT DISTINCT book_title AS title, book_author AS author, book_cover AS c FROM posts WHERE user_id = ? AND book_title IS NOT NULL').bind(userId),
  ])).map(r => r.results);
  const sql = [
    ...reviews.filter(r => stale(r.k, r.c)).map(r => env.DB.prepare('UPDATE reviews SET cover_url = ? WHERE user_id = ? AND book_key = ?').bind(want.get(r.k), userId, r.k)),
    ...posts.filter(p => stale(deviceKey(p), p.c)).map(p => env.DB.prepare("UPDATE posts SET book_cover = NULLIF(?, '') WHERE user_id = ? AND book_title = ? AND book_author IS ? AND book_cover IS ?").bind(want.get(deviceKey(p)), userId, p.title, p.author, p.c)),
  ];
  for (let i = 0; i < sql.length; i += 50) await env.DB.batch(sql.slice(i, i + 50));
}

// A capa original do livro, da estante de leituras ou das listas.
export async function originalCover(env, userId, bookKey) {
  const lib = await env.DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(userId).first();
  let books = []; try { books = JSON.parse(lib?.data || '[]'); } catch {}
  const listed = (await env.DB.prepare("SELECT b.title, b.author, b.cover FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id WHERE s.user_id = ? AND b.cover LIKE 'https://%'").bind(userId).all()).results;
  const b = books.find(x => deviceKey(x) === bookKey), own = [b?.cover0, b?.coverUrl].find(u => u?.startsWith('https://'));
  return own || listed.find(x => deviceKey(x) === bookKey)?.cover || '';
}
