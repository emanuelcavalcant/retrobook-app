import { currentUser, json, publicUser, sha256 } from '../_auth.js';
import { putImage, getImage, deleteImage } from '../_images.js';

// Foto de perfil e capa enviadas pela pessoa (guardadas pelo _images.js: R2, ou D1 nas antigas).
// Tamanhos: foto 400 × 400 px, capa 1500 × 500 px (o site recorta e comprime antes de enviar).
const KINDS = { avatar: 300_000, banner: 900_000 }; // bytes máximos depois de comprimir
const COVER_MAX = 400_000; // capa de livro trocada pela pessoa (400 × 600 px)
export const coverKey = async (userId, bookKey) => `cover/${userId}/${(await sha256(bookKey)).slice(0, 32)}`;

// GET /api/img?u=<id>&k=avatar|banner (ou ?p=<post>) -> a imagem. O ?v= na URL muda a cada troca, então pode ficar em cache.
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  if (q.get('k') === 'cover') { // capa de livro que a pessoa trocou
    const o = env.IMAGES && /^\d+$/.test(q.get('u') || '') && /^[0-9a-f]{32}$/.test(q.get('b') || '') && await env.IMAGES.get(`cover/${q.get('u')}/${q.get('b')}`);
    if (!o) return new Response('Not found', { status: 404 });
    return new Response(o.body, { headers: { 'Content-Type': o.httpMetadata?.contentType || 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }
  const post = q.has('p'); // imagem de um adesivo postado no feed
  const id = Number(post ? q.get('p') : q.get('u')), kind = post ? 'post' : q.get('k');
  if (!Number.isInteger(id) || !(post || kind in KINDS)) return new Response('Not found', { status: 404 });
  const img = await getImage(env, kind, id);
  if (!img) return new Response('Not found', { status: 404 });
  return new Response(img.body, { headers: { 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}

// PUT /api/img?k=avatar|banner  (corpo: a imagem JPEG ou WebP) -> salva e devolve a pessoa atualizada.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const q = new URL(request.url).searchParams, kind = q.get('k');
  if (!(kind in KINDS) && kind !== 'cover') return json({ error: 'Tipo de imagem inválido.' }, 400);
  const mime = (request.headers.get('Content-Type') || '').split(';')[0];
  if (mime !== 'image/jpeg' && mime !== 'image/webp') return json({ error: 'Envie a imagem em JPG ou WebP.' }, 415);
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length || buf.length > (KINDS[kind] || COVER_MAX)) return json({ error: 'Imagem grande demais.' }, 413);
  const isJpeg = buf[0] === 0xFF && buf[1] === 0xD8;
  const isWebp = buf.length > 12 && String.fromCharCode(...buf.slice(8, 12)) === 'WEBP';
  if (!(mime === 'image/jpeg' ? isJpeg : isWebp)) return json({ error: 'Arquivo de imagem inválido.' }, 400);

  const now = Date.now();
  if (kind === 'cover') { // ?book=<chave do livro>; trocar de novo grava por cima
    const bookKey = (q.get('book') || '').slice(0, 300);
    if (!bookKey) return json({ error: 'Livro inválido.' }, 400);
    if (!env.IMAGES) return json({ error: 'Trocar capa ainda não está disponível.' }, 503);
    const key = await coverKey(user.id, bookKey);
    await env.IMAGES.put(key, buf, { httpMetadata: { contentType: mime }, customMetadata: { bookKey } });
    return json({ bookKey, cover: `/api/img?u=${user.id}&k=cover&b=${key.split('/')[2]}&v=${now}` });
  }
  await putImage(env, kind, user.id, mime, buf); // grava por cima da anterior
  const u = { ...user };
  if (kind === 'avatar') { await env.DB.prepare('UPDATE users SET photo_at = ? WHERE id = ?').bind(now, user.id).run(); u.photo_at = now; }
  else { u.banner = `/api/img?u=${user.id}&k=banner&v=${now}`; await env.DB.prepare('UPDATE users SET banner = ? WHERE id = ?').bind(u.banner, user.id).run(); }
  return json({ user: publicUser(u) });
}

// DELETE /api/img?k=avatar -> volta para a foto do Google.
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const q = new URL(request.url).searchParams, kind = q.get('k');
  if (kind === 'cover') { // volta para a capa original do livro
    if (env.IMAGES) await env.IMAGES.delete(await coverKey(user.id, (q.get('book') || '').slice(0, 300)));
    return json({ ok: true });
  }
  if (!(kind in KINDS)) return json({ error: 'Tipo de imagem inválido.' }, 400);
  await deleteImage(env, kind, user.id);
  const u = { ...user };
  if (kind === 'avatar') { await env.DB.prepare('UPDATE users SET photo_at = NULL WHERE id = ?').bind(user.id).run(); u.photo_at = null; }
  else if ((user.banner || '').startsWith('/api/img')) { await env.DB.prepare('UPDATE users SET banner = NULL WHERE id = ?').bind(user.id).run(); u.banner = null; }
  return json({ user: publicUser(u) });
}
