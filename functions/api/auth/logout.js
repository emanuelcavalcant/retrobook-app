import { SESSION_COOKIE, FLAG_COOKIE, getCookie, cookie, sha256 } from '../../_auth.js';

// POST /api/auth/logout -> ends the session on the server and clears the cookies.
export async function onRequestPost({ request, env }) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, '', 0));
  headers.append('Set-Cookie', cookie(FLAG_COOKIE, '', 0, false));
  return new Response(null, { status: 204, headers });
}
