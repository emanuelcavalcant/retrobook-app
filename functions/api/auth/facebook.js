import { STATE_COOKIE, cookie, randomToken } from '../../_auth.js';

// GET /api/auth/facebook -> leva a pessoa para a tela de login do Facebook.
// Sem versão na URL: o Facebook usa a versão da API escolhida no app da Meta, então nada vence aqui.
export async function onRequestGet({ request, env }) {
  if (!env.FACEBOOK_APP_ID || !env.FACEBOOK_APP_SECRET || !env.DB) {
    return new Response('Login com Facebook ainda não configurado no Cloudflare.', { status: 503 });
  }
  const url = new URL(request.url), origin = url.origin;
  const state = (url.searchParams.get('link') ? 'link.' : '') + randomToken(); // ?link=1: ligar este login à conta já aberta
  const fb = new URL('https://www.facebook.com/dialog/oauth');
  fb.search = new URLSearchParams({
    client_id: env.FACEBOOK_APP_ID,
    redirect_uri: `${origin}/api/auth/facebook-callback`,
    response_type: 'code',
    scope: 'public_profile,email',
    state
  });
  return new Response(null, {
    status: 302,
    headers: { Location: fb.toString(), 'Set-Cookie': cookie(STATE_COOKIE, state, 600) }
  });
}
