import { FLAG_COOKIE, currentUser, cookie, json, publicUser, themeOf } from '../_auth.js';
import { purgeDue } from './account.js';
import { purgeStories } from './stories.js';

// GET /api/me -> who is logged in (or null). Never returns other people's data.
export async function onRequestGet({ request, env, waitUntil }) {
  waitUntil?.(purgeDue(env)); // o Pages não tem tarefa agendada: as contas vencidas são apagadas aos poucos, nas visitas
  waitUntil?.(purgeStories(env));
  const user = await currentUser(env, request);
  if (user) return json({ user: { ...publicUser(user), isNew: Date.now() - user.created_at < 864e5 }, theme: await themeOf(env, user.id) });
  // Expired/unknown session: drop the flag so the page stops calling /api/me on every visit.
  const res = json({ user: null });
  res.headers.append('Set-Cookie', cookie(FLAG_COOKIE, '', 0, false));
  return res;
}
