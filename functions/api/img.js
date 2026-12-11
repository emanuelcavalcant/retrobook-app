import { currentUser, json, publicUser } from '../_auth.js';

// Foto de perfil e capa enviadas pela pessoa, guardadas no D1.
// Tamanhos: foto 400 × 400 px, capa 1500 × 500 px (o site recorta e comprime antes de enviar).
const KINDS = { avatar: 300_000, banner: 900_000 }; // bytes máximos depois de comprimir

// GET /api/img?u=<id>&k=avatar|banner (ou ?p=<post>) -> a imagem. O ?v= na URL muda a cada troca, então pode ficar em cache.
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  if (q.has('p')) { // imagem de um adesivo postado no feed
    const row = await env.DB.prepare('SELECT mime, data FROM post_images WHERE post_id = ?').bind(Number(q.get('p'))).first();
    if (!row) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(row.data), { headers: { 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }
  const id = Number(q.get('u')), kind = q.get('k');
  if (!Number.isInteger(id) || !(kind in KINDS)) return new Response('Not found', { status: 404 });
  const row = await env.DB.prepare('SELECT mime, data FROM user_images WHERE user_id = ? AND kind = ?').bind(id, kind).first();
  if (!row) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(row.data), { headers: { 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}

// PUT /api/img?k=avatar|banner  (corpo: a imagem JPEG ou WebP) -> salva e devolve a pessoa atualizada.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const kind = new URL(request.url).searchParams.get('k');
  if (!(kind in KINDS)) return json({ error: 'Tipo de imagem inválido.' }, 400);
  const mime = (request.headers.get('Content-Type') || '').split(';')[0];
  if (mime !== 'image/jpeg' && mime !== 'image/webp') return json({ error: 'Envie a imagem em JPG ou WebP.' }, 415);
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length || buf.length > KINDS[kind]) return json({ error: 'Imagem grande demais.' }, 413);
  const isJpeg = buf[0] === 0xFF && buf[1] === 0xD8;
  const isWebp = buf.length > 12 && String.fromCharCode(...buf.slice(8, 12)) === 'WEBP';
  if (!(mime === 'image/jpeg' ? isJpeg : isWebp)) return json({ error: 'Arquivo de imagem inválido.' }, 400);

  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO user_images (user_id, kind, mime, data, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(user_id, kind) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at`
  ).bind(user.id, kind, mime, buf, now).run();
  const u = { ...user };
  if (kind === 'avatar') { await env.DB.prepare('UPDATE users SET photo_at = ? WHERE id = ?').bind(now, user.id).run(); u.photo_at = now; }
  else { u.banner = `/api/img?u=${user.id}&k=banner&v=${now}`; await env.DB.prepare('UPDATE users SET banner = ? WHERE id = ?').bind(u.banner, user.id).run(); }
  return json({ user: publicUser(u) });
}

// DELETE /api/img?k=avatar -> volta para a foto do Google.
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const kind = new URL(request.url).searchParams.get('k');
  if (!(kind in KINDS)) return json({ error: 'Tipo de imagem inválido.' }, 400);
  await env.DB.prepare('DELETE FROM user_images WHERE user_id = ? AND kind = ?').bind(user.id, kind).run();
  const u = { ...user };
  if (kind === 'avatar') { await env.DB.prepare('UPDATE users SET photo_at = NULL WHERE id = ?').bind(user.id).run(); u.photo_at = null; }
  else if ((user.banner || '').startsWith('/api/img')) { await env.DB.prepare('UPDATE users SET banner = NULL WHERE id = ?').bind(user.id).run(); u.banner = null; }
  return json({ user: publicUser(u) });
}
