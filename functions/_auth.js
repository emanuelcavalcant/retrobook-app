// Helpers shared by the /api functions. No route: this file exports no onRequest handler.
export const SESSION_COOKIE = 'rb_session';
export const STATE_COOKIE = 'rb_oauth_state';
export const FLAG_COOKIE = 'rb_in'; // readable by the page, so it only calls /api/me when someone is logged in
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

export function getCookie(request, name) {
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export function cookie(name, value, maxAge, httpOnly = true) {
  return `${name}=${value}; Path=/; Secure; SameSite=Lax; Max-Age=${maxAge}${httpOnly ? '; HttpOnly' : ''}`;
}

export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function currentUser(env, request) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  return await env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.avatar_url, u.photo_at, u.handle, u.handle_set_at, u.display_name, u.banner
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(await sha256(token), Date.now()).first();
}

export const HANDLE_LOCK_MS = 30 * 24 * 60 * 60 * 1000;

// Public shape of the logged-in person, used by /api/me and after profile edits.
export function publicUser(u) {
  return {
    name: u.display_name || u.name, email: u.email,
    avatar: u.photo_at ? `/api/img?u=${u.id}&k=avatar&v=${u.photo_at}` : u.avatar_url, hasPhoto: Boolean(u.photo_at),
    handle: u.handle, banner: u.banner,
    handleChangeAt: u.handle && u.handle_set_at ? u.handle_set_at + HANDLE_LOCK_MS : null
  };
}

// Reads a small JSON body; returns null if it is not JSON or too big.
export async function readJson(request, max = 4000) {
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return null;
  const raw = await request.text();
  if (raw.length > max) return null;
  try { const d = JSON.parse(raw); return d && typeof d === 'object' ? d : null; } catch { return null; }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

// id de quem tem esse @ (perfil público), ou null.
export async function userIdByHandle(env, handle) {
  const h = String(handle || '').toLowerCase().slice(0, 40);
  return h ? (await env.DB.prepare('SELECT id FROM users WHERE handle = ?').bind(h).first())?.id ?? null : null;
}
