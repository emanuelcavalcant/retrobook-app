import { FLAG_COOKIE, currentUser, cookie, json, publicUser, themeOf } from '../_auth.js';

// GET /api/me -> who is logged in (or null). Never returns other people's data.
export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (user) return json({ user: publicUser(user), theme: await themeOf(env, user.id) });
  // Expired/unknown session: drop the flag so the page stops calling /api/me on every visit.
  const res = json({ user: null });
  res.headers.append('Set-Cookie', cookie(FLAG_COOKIE, '', 0, false));
  return res;
}
