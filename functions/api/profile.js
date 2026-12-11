import { currentUser, json, readJson, publicUser } from '../_auth.js';
import { deleteImage } from '../_images.js';

const BANNER_PRESETS = ['terracota', 'por-do-sol', 'salvia', 'oceano', 'ameixa', 'noite', 'papel'];

// PUT /api/profile {name?, banner?} -> edita o nome exibido e a capa do perfil.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const d = await readJson(request);
  if (!d) return json({ error: 'Pedido inválido.' }, 400);

  let displayName = user.display_name, banner = user.banner;
  if ('name' in d) {
    const name = typeof d.name === 'string' ? d.name.trim().replace(/\s+/g, ' ') : '';
    if (name.length < 1 || name.length > 50) return json({ error: 'O nome precisa ter de 1 a 50 caracteres.' }, 400);
    displayName = name;
  }
  if ('banner' in d) {
    const b = typeof d.banner === 'string' ? d.banner.trim() : '';
    const ok = b === '' || (b.startsWith('preset:') && BANNER_PRESETS.includes(b.slice(7))) || (b.startsWith('https://') && b.length <= 600)
      || (b === user.banner && b.startsWith(`/api/img?u=${user.id}&`)); // capa enviada (só a própria, já salva)
    if (!ok) return json({ error: 'Capa inválida.' }, 400);
    banner = b || null;
  }
  await env.DB.prepare('UPDATE users SET display_name = ?, banner = ? WHERE id = ?').bind(displayName, banner, user.id).run();
  // Trocou a capa enviada por um tema ou pela capa de um livro: apaga a imagem que não é mais usada.
  if (banner !== user.banner && (user.banner || '').startsWith('/api/img')) await deleteImage(env, 'banner', user.id);
  return json({ user: publicUser({ ...user, display_name: displayName, banner }) });
}
