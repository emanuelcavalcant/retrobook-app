// Imagens enviadas pelas pessoas (foto, capa, adesivo do feed). No route: this file exports no onRequest handler.
// Ficam no Cloudflare R2 (binding IMAGES) quando ele está ligado; as antigas continuam no D1 até serem trocadas ou apagadas.
// Cada imagem tem uma chave fixa (avatar/12, banner/12, post/345): trocar a foto grava por cima, sem deixar a antiga ocupando espaço.
const key = (kind, id) => `${kind}/${id}`;

function d1(env, kind, id) {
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

// -> { mime, body } ou null
export async function getImage(env, kind, id) {
  const o = env.IMAGES && await env.IMAGES.get(key(kind, id));
  if (o) return { mime: o.httpMetadata?.contentType || 'image/jpeg', body: o.body };
  const row = await d1(env, kind, id).get.first();
  return row ? { mime: row.mime, body: new Uint8Array(row.data) } : null;
}

export async function deleteImage(env, kind, id) {
  if (env.IMAGES) await env.IMAGES.delete(key(kind, id));
  await d1(env, kind, id).del.run();
}
