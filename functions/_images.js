// Imagens enviadas pelas pessoas (foto, capa, adesivo do feed). No route: this file exports no onRequest handler.
// Ficam no Cloudflare R2 (binding IMAGES) quando ele está ligado; as antigas, do D1, vão sendo levadas para o R2 (moveToR2).
// Cada imagem tem uma chave fixa (avatar/12, banner/12, post/345): trocar a foto grava por cima, sem deixar a antiga ocupando espaço.
const key = (kind, id) => `${kind}/${id}`;

function d1(env, kind, id) {
  if (kind === 'cover') { // id = '<pessoa>/<hash do livro>'
    const [u, h] = id.split('/');
    return { get: env.DB.prepare('SELECT mime, data FROM book_covers WHERE user_id = ? AND hash = ?').bind(Number(u), h), del: env.DB.prepare('DELETE FROM book_covers WHERE user_id = ? AND hash = ?').bind(Number(u), h) };
  }
  return kind === 'post'
    ? { get: env.DB.prepare('SELECT mime, data FROM post_images WHERE post_id = ?').bind(id), del: env.DB.prepare('DELETE FROM post_images WHERE post_id = ?').bind(id) }
    : { get: env.DB.prepare('SELECT mime, data FROM user_images WHERE user_id = ? AND kind = ?').bind(id, kind), del: env.DB.prepare('DELETE FROM user_images WHERE user_id = ? AND kind = ?').bind(id, kind) };
}

export async function putImage(env, kind, id, mime, buf) {
  if (env.IMAGES) {
    await env.IMAGES.put(key(kind, id), buf, { httpMetadata: { contentType: mime } });
    await d1(env, kind, id).del.run(); // a cópia antiga no banco não serve mais
  } else if (kind === 'post') {
    await env.DB.prepare('INSERT INTO post_images (post_id, mime, data) VALUES (?, ?, ?)').bind(id, mime, buf).run();
  } else {
    await env.DB.prepare(`INSERT INTO user_images (user_id, kind, mime, data, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
      ON CONFLICT(user_id, kind) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at`).bind(id, kind, mime, buf, Date.now()).run();
  }
}

// Lê a imagem enviada no corpo do pedido: { mime, buf } ou { error, status }.
export async function readImage(request, max) {
  const mime = (request.headers.get('Content-Type') || '').split(';')[0];
  if (mime !== 'image/jpeg' && mime !== 'image/webp') return { error: 'Envie a imagem em JPG ou WebP.', status: 415 };
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length || buf.length > max) return { error: 'Imagem grande demais.', status: 413 };
  const isJpeg = buf[0] === 0xFF && buf[1] === 0xD8;
  const isWebp = buf.length > 12 && String.fromCharCode(...buf.slice(8, 12)) === 'WEBP';
  return (mime === 'image/jpeg' ? isJpeg : isWebp) ? { mime, buf } : { error: 'Arquivo de imagem inválido.', status: 400 };
}

// -> { mime, body, old } ou null (old: ainda estava no D1)
export async function getImage(env, kind, id) {
  const r2 = async () => {
    const o = env.IMAGES && await env.IMAGES.get(key(kind, id));
    return o ? { mime: o.httpMetadata?.contentType || 'image/jpeg', body: o.body } : null;
  };
  const o = await r2(); if (o) return o;
  const row = await d1(env, kind, id).get.first();
  return row ? { mime: row.mime, body: new Uint8Array(row.data), old: true } : r2(); // pode ter sido movida entre as duas consultas
}

// Leva um lote de imagens do D1 para o R2. Só apaga do D1 depois de gravar; nunca passa por cima de uma que já está no R2 (é mais nova).
const OLD = [['post_images', "'post/' || post_id", 'NULL'], ['user_images', "kind || '/' || user_id", 'NULL'], ['book_covers', "'cover/' || user_id || '/' || hash", 'book_key']];
export async function moveToR2(env, max = 6) {
  if (!env.IMAGES) return;
  for (const [table, k, book] of OLD) {
    const { results } = await env.DB.prepare(`SELECT rowid AS r, ${k} AS k, ${book} AS book, mime, data FROM ${table} LIMIT ?`).bind(max).all();
    for (const i of results) {
      try {
        await env.IMAGES.put(i.k, new Uint8Array(i.data), { onlyIf: new Headers({ 'If-None-Match': '*' }), httpMetadata: { contentType: i.mime }, ...(i.book && { customMetadata: { bookKey: i.book } }) });
        await env.DB.prepare(`DELETE FROM ${table} WHERE rowid = ?`).bind(i.r).run();
      } catch (e) { console.error('moveToR2', i.k, e.message); } // fica no D1 e tenta de novo na próxima
    }
  }
}

export async function deleteImage(env, kind, id) {
  if (env.IMAGES) await env.IMAGES.delete(key(kind, id));
  await d1(env, kind, id).del.run();
}
