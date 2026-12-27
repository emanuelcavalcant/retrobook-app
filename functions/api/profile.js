import { currentUser, json, readJson, publicUser } from '../_auth.js';
import { deleteImage } from '../_images.js';

export const BANNER_PRESETS = ['terracota', 'por-do-sol', 'salvia', 'oceano', 'ameixa', 'noite', 'papel'];

const BIO_MAX = 160; // o mesmo do campo no app-2.js
const THEMES = ['auto', 'light', 'dark'], PALETTES = ['', 'suave', 'sobria'], ACCENTS = ['', 'azul', 'lilas', 'roxo', 'esmeralda', 'rosa', 'vermelho', 'laranja', 'ambar']; // as mesmas listas do app-2.js

// PUT /api/profile {theme: {theme, accent, palette}} -> salva só as cores da conta.
// PUT /api/profile {name?, bio?, banner?, private?} -> edita o nome exibido, a biografia, a capa e a privacidade do perfil.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const d = await readJson(request);
  if (!d) return json({ error: 'Pedido inválido.' }, 400);

  if ('theme' in d) {
    const t = d.theme || {};
    if (!THEMES.includes(t.theme) || !ACCENTS.includes(t.accent) || !PALETTES.includes(t.palette)) return json({ error: 'Cores inválidas.' }, 400);
    await env.DB.prepare(`INSERT INTO user_theme (user_id, theme, accent, palette) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET theme = excluded.theme, accent = excluded.accent, palette = excluded.palette`).bind(user.id, t.theme, t.accent, t.palette).run();
    return json({ ok: true });
  }
  let displayName = user.display_name, banner = user.banner;
  const priv = 'private' in d ? Number(d.private === true) : user.private;
  if ('name' in d) {
    const name = typeof d.name === 'string' ? d.name.trim().replace(/\s+/g, ' ') : '';
    if (name.length < 1 || name.length > 50) return json({ error: 'O nome precisa ter de 1 a 50 caracteres.' }, 400);
    displayName = name;
  }
  let bio = user.bio || '';
  if ('bio' in d) {
    bio = typeof d.bio === 'string' ? d.bio.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : '';
    if (bio.length > BIO_MAX) return json({ error: `A biografia pode ter até ${BIO_MAX} caracteres.` }, 400);
  }
  if ('banner' in d) {
    const b = typeof d.banner === 'string' ? d.banner.trim() : '';
    const ok = b === '' || (b.startsWith('preset:') && BANNER_PRESETS.includes(b.slice(7))) || (b.startsWith('https://') && b.length <= 600)
      || (b === user.banner && b.startsWith(`/api/img?u=${user.id}&`)); // capa enviada (só a própria, já salva)
    if (!ok) return json({ error: 'Capa inválida.' }, 400);
    banner = b || null;
  }
  await env.DB.prepare('UPDATE users SET display_name = ?, banner = ?, private = ? WHERE id = ?').bind(displayName, banner, priv, user.id).run();
  if (bio !== (user.bio || '')) await env.DB.prepare('UPDATE users SET bio = ? WHERE id = ?').bind(bio || null, user.id).run();
  // Voltou a ser público: os pedidos que esperavam resposta são aceitos.
  if (user.private && !priv) await env.DB.batch([
    env.DB.prepare('INSERT INTO follows (follower_id, followee_id, created_at) SELECT follower_id, followee_id, created_at FROM follow_requests WHERE followee_id = ? ON CONFLICT DO NOTHING').bind(user.id),
    env.DB.prepare('DELETE FROM follow_requests WHERE followee_id = ?').bind(user.id),
  ]);
  // Trocou a capa enviada por um tema ou pela capa de um livro: apaga a imagem que não é mais usada.
  if (banner !== user.banner && (user.banner || '').startsWith('/api/img')) await deleteImage(env, 'banner', user.id);
  return json({ user: publicUser({ ...user, display_name: displayName, banner, bio, private: priv }) });
}
