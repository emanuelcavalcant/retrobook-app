import { json, readJson, signIn } from '../../_auth.js';

// Login dentro do app Android: o Google mostra a escolha de conta do próprio celular e devolve um idToken,
// que é conferido aqui com o Google antes de abrir a sessão (o mesmo cookie do site).

// GET /api/auth/app -> o ID do cliente web, que o app usa para pedir o idToken.
export function onRequestGet({ env }) {
  if (!env.GOOGLE_CLIENT_ID) return json({ error: 'Login ainda não configurado.' }, 503);
  return json({ clientId: env.GOOGLE_CLIENT_ID });
}

// POST /api/auth/app {idToken}
export async function onRequestPost({ request, env }) {
  const d = await readJson(request, 6000);
  const idToken = typeof d?.idToken === 'string' ? d.idToken : '';
  if (!idToken || !env.GOOGLE_CLIENT_ID) return json({ error: 'Login inválido.' }, 400);
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!r.ok) return json({ error: 'Login inválido.' }, 401);
  const t = await r.json();
  const ok = t.aud === env.GOOGLE_CLIENT_ID && ['accounts.google.com', 'https://accounts.google.com'].includes(t.iss)
    && Number(t.exp) * 1000 > Date.now() && t.sub;
  if (!ok) return json({ error: 'Login inválido.' }, 401);
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  for (const c of await signIn(env, t)) headers.append('Set-Cookie', c);
  return new Response(JSON.stringify({ ok: true }), { headers });
}
