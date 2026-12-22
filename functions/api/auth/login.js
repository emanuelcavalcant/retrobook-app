import { STATE_COOKIE, cookie, randomToken } from '../../_auth.js';

// GET /api/auth/login -> sends the visitor to Google's account picker.
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID || !env.DB) {
    return new Response('Login ainda não configurado no Cloudflare.', { status: 503 });
  }
  const url = new URL(request.url), origin = url.origin;
  const state = (url.searchParams.get('link') ? 'link.' : '') + randomToken(); // ?link=1: ligar este login à conta já aberta
  const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  google.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: `${origin}/api/auth/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  });
  return new Response(null, {
    status: 302,
    headers: { Location: google.toString(), 'Set-Cookie': cookie(STATE_COOKIE, state, 600) }
  });
}
