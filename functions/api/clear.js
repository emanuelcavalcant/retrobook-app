import { currentUser, json, readJson } from '../_auth.js';
import { deleteImage } from '../_images.js';
import { noBookDays, noIsbn } from './books.js';
import { noFocus } from './focus.js';
import { noSagaVols } from './saga-vols.js';
import { noAwards } from './achievements.js';

// POST /api/clear {confirm: 'LIMPAR'} -> apaga os dados de leitura da pessoa:
// estante salva na conta, páginas corrigidas, capas trocadas, dias de leitura, resenhas, estantes (Quero ler e listas)
// e os posts sobre livros (resenha, leitura, adesivo, retrospectiva e o que veio do Skoob). Posts de texto, reposts, seguidores e perfil ficam.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 200);
  if (d?.confirm !== 'LIMPAR') return json({ error: 'Confirmação inválida.' }, 400);
  await clearReading(env, user.id);
  return json({ ok: true });
}

// Também usado por Excluir minha conta (account.js).
export async function clearReading(env, id) {
  const DB = env.DB;
  const stickers = (await DB.prepare(`SELECT id FROM posts WHERE user_id = ? AND kind = 'sticker'`).bind(id).all()).results;
  await DB.prepare('DELETE FROM book_days WHERE user_id = ?').bind(id).run().catch(noBookDays);
  await DB.prepare('DELETE FROM focus_sessions WHERE user_id = ?').bind(id).run().catch(noFocus);
  await DB.prepare('DELETE FROM club_readers WHERE user_id = ?').bind(id).run().catch(e => { if (!/no such table/i.test(String(e?.message))) throw e; });
  await DB.prepare('DELETE FROM book_isbn WHERE user_id = ?').bind(id).run().catch(noIsbn);
  await DB.prepare('DELETE FROM saga_vols WHERE user_id = ?').bind(id).run().catch(noSagaVols);
  await DB.prepare("DELETE FROM achievements WHERE user_id = ? AND kind <> 'beta'").bind(id).run().catch(noAwards); // a que foi dada à pessoa não depende da leitura
  await DB.prepare('DELETE FROM achievement_state WHERE user_id = ?').bind(id).run().catch(noAwards);
  await DB.batch([
    DB.prepare('DELETE FROM user_library WHERE user_id = ?').bind(id),
    DB.prepare('DELETE FROM book_edits WHERE user_id = ?').bind(id),
    DB.prepare('DELETE FROM book_covers WHERE user_id = ?').bind(id),
    DB.prepare('DELETE FROM reading_days WHERE user_id = ?').bind(id),
    DB.prepare('DELETE FROM reviews WHERE user_id = ?').bind(id),
    DB.prepare('DELETE FROM shelf_books WHERE shelf_id IN (SELECT id FROM shelves WHERE user_id = ?)').bind(id),
    DB.prepare('DELETE FROM shelves WHERE user_id = ?').bind(id),
    DB.prepare(`DELETE FROM posts WHERE user_id = ? AND (kind IN ('review', 'reading', 'sticker', 'retro') OR json_extract(extra, '$.imported') = 1)`).bind(id),
  ]);
  for (const s of stickers) await deleteImage(env, 'post', s.id);
  if (env.IMAGES) {
    let cursor;
    do {
      const page = await env.IMAGES.list({ prefix: `cover/${id}/`, cursor });
      if (page.objects.length) await env.IMAGES.delete(page.objects.map(o => o.key));
      cursor = page.truncated ? page.cursor : null;
    } while (cursor);
  }
}
