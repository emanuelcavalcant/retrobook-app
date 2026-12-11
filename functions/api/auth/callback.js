import { STATE_COOKIE, getCookie, cookie, signIn } from '../../_auth.js';

function backToSite(origin, cookies, error) {
  const headers = new Headers({ Location: `${origin}/${error ? '?login=erro' : ''}#home` });
  headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0));
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

// GET /api/auth/callback -> Google sends the visitor back here with a one-time code.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = getCookie(request, STATE_COOKIE);
  if (!code || !state || !savedState || state !== savedState) return backToSite(origin, [], true);

  // The code is traded for a token here on the server: the client secret never reaches the browser.
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${origin}/api/auth/callback`,
      grant_type: 'authorization_code'
    })
  });
  if (!tokenRes.ok) return backToSite(origin, [], true);
  const { access_token } = await tokenRes.json();

  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` }
  });
  if (!infoRes.ok) return backToSite(origin, [], true);
  const info = await infoRes.json();
  if (!info.sub) return backToSite(origin, [], true);

  return backToSite(origin, await signIn(env, info));
}
