import { currentUser, json, hasRoom, tooFast, CREATOR_ID } from '../_auth.js';
import { readImage } from '../_images.js';
import { pushTo } from '../_push.js';

// POST /api/contact (formulário: kind, email, body e até 3 image) -> guarda a mensagem para o painel do dono (api/painel.js, aba mensagens) e avisa o celular dele.
// As imagens ficam no R2, em contact/<mensagem>/<1 a 3>: só saem pelo painel, com a chave.
const KINDS = ['erro', 'ideia', 'outro'], IMAGES = 3, IMAGE_MAX = 1_500_000, BODY_MAX = 3000;
export const imageKey = (id, n) => `contact/${id}/${n}`;
export const noContact = e => { if (!/no such table: contact_messages/i.test(String(e?.message))) throw e; return { results: [] }; }; // banco ainda sem a migrate-026
// Apaga a mensagem e as imagens dela. As imagens primeiro: se falhar no meio, a mensagem continua lá e dá para tentar de novo.
export async function deleteMessages(env, where, id) {
  const { results } = await env.DB.prepare(`SELECT id, images FROM contact_messages WHERE ${where} = ?`).bind(id).all().catch(noContact);
  for (const m of results) {
    if (m.images) await env.IMAGES.delete(Array.from({ length: m.images }, (_, i) => imageKey(m.id, i + 1)));
    await env.DB.prepare('DELETE FROM contact_messages WHERE id = ?').bind(m.id).run();
  }
  return results.length;
}

export async function onRequestPost(ctx) {
  const { request, env } = ctx, user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  if (Number(request.headers.get('Content-Length') || Infinity) > IMAGES * IMAGE_MAX + 50_000) return json({ error: 'Imagem grande demais.' }, 413);
  const f = await request.formData().catch(() => null), str = k => String(f?.get(k) || '').trim(), kind = str('kind'), email = str('email'), body = str('body');
  if (!KINDS.includes(kind)) return json({ error: 'Pedido inválido.' }, 400);
  if (email.length > 200 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(email)) return json({ error: 'Confira o seu e-mail.' }, 400);
  if (!body || body.length > BODY_MAX) return json({ error: 'Escreva a sua mensagem, com até 3.000 letras.' }, 400);
  const files = f.getAll('image'), images = [];
  if (files.length > IMAGES) return json({ error: 'Dá para mandar até 3 imagens.' }, 400);
  for (const file of files) {
    const { mime, buf, error, status } = await readImage(new Response(file), IMAGE_MAX);
    if (error) return json({ error }, status);
    images.push({ mime, buf });
  }
  try {
    const m = await env.DB.prepare(`INSERT INTO contact_messages (user_id, kind, body, email, device, images, created_at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE ${hasRoom('contact_messages', user.id)} RETURNING id`)
      .bind(user.id, kind, body, email, (request.headers.get('User-Agent') || '').slice(0, 300), images.length, Date.now()).first();
    if (!m) return tooFast();
    try { await Promise.all(images.map((i, n) => env.IMAGES.put(imageKey(m.id, n + 1), i.buf, { httpMetadata: { contentType: i.mime } }))); }
    catch (e) { await deleteMessages(env, 'id', m.id).catch(() => {}); throw e; } // sem as imagens a mensagem não entra pela metade
  } catch (e) { console.error('contact', e.message); return json({ error: 'Não foi possível enviar agora. Tente de novo mais tarde.' }, 503); }
  pushTo(ctx, [CREATOR_ID]);
  return json({ ok: true });
}
