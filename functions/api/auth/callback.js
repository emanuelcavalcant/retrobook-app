import {
  SESSION_COOKIE, STATE_COOKIE, FLAG_COOKIE, SESSION_SECONDS,
  getCookie, cookie, randomToken, sha256
} from '../../_auth.js';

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

  const now = Date.now();
  const user = await env.DB.prepare(
    `INSERT INTO users (google_sub, email, name, avatar_url, created_at, last_login_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?5)
     ON CONFLICT(google_sub) DO UPDATE SET
       email = excluded.email, name = excluded.name,
       avatar_url = excluded.avatar_url, last_login_at = excluded.last_login_at
     RETURNING id`
  ).bind(String(info.sub), info.email || null, info.name || null, info.picture || null, now).first();

  const token = randomToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(user.id, now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .bind(await sha256(token), user.id, now, now + SESSION_SECONDS * 1000)
  ]);

  return backToSite(origin, [
    cookie(SESSION_COOKIE, token, SESSION_SECONDS),
    cookie(FLAG_COOKIE, '1', SESSION_SECONDS, false)
  ]);
}
