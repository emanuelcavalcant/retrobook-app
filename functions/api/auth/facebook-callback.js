import { STATE_COOKIE, getCookie, finishLogin, backToSite } from '../../_auth.js';
import { putImage } from '../../_images.js';

const GRAPH = 'https://graph.facebook.com';

// GET /api/auth/facebook-callback -> o Facebook devolve a pessoa aqui com um código de uso único.
// Conta separada da do Google (sub 'fb:<id>'): não juntamos pelo e-mail, que no Facebook pode faltar ou não ser confirmado.
// Para usar os dois na mesma conta, a pessoa liga o Facebook em Configurações (finishLogin).
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const origin = url.origin, q = url.searchParams;
  if (q.get('error')) return backToSite(origin, []); // a pessoa cancelou no Facebook
  const code = q.get('code'), state = q.get('state'), savedState = getCookie(request, STATE_COOKIE);
  if (!code || !state || !savedState || state !== savedState) return backToSite(origin, [], true);

  // O código vira token aqui no servidor: o segredo do app nunca chega ao navegador.
  const tokenRes = await fetch(`${GRAPH}/oauth/access_token?` + new URLSearchParams({
    client_id: env.FACEBOOK_APP_ID,
    client_secret: env.FACEBOOK_APP_SECRET,
    redirect_uri: `${origin}/api/auth/facebook-callback`,
    code
  }));
  if (!tokenRes.ok) return backToSite(origin, [], true);
  const { access_token } = await tokenRes.json();

  const infoRes = await fetch(`${GRAPH}/me?` + new URLSearchParams({ fields: 'id,name,email,picture.width(400).height(400)', access_token }));
  if (!infoRes.ok) return backToSite(origin, [], true);
  const info = await infoRes.json();
  if (!info.id) return backToSite(origin, [], true);

  const sub = `fb:${info.id}`;
  const res = await finishLogin(env, request, origin, state, { sub, email: info.email, name: info.name });
  await copyPhoto(env, sub, info.picture?.data); // só age numa conta criada pelo Facebook e ainda sem foto
  return res;
}

// O link da foto do Facebook vence depois de algumas semanas, então guardamos uma cópia como foto do perfil (só se ainda não houver uma).
async function copyPhoto(env, sub, pic) {
  if (!pic?.url || pic.is_silhouette) return;
  try {
    const u = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ? AND photo_at IS NULL').bind(sub).first();
    if (!u) return;
    const r = await fetch(pic.url);
    const buf = new Uint8Array(await r.arrayBuffer());
    if (!r.ok || buf[0] !== 0xFF || buf[1] !== 0xD8 || buf.length > 300_000) return; // só JPEG pequeno, como o PUT /api/img
    await putImage(env, 'avatar', u.id, 'image/jpeg', buf);
    await env.DB.prepare('UPDATE users SET photo_at = ? WHERE id = ?').bind(Date.now(), u.id).run();
  } catch (e) { console.error('foto do Facebook', e.message); } // sem a foto, o login segue normal
}
