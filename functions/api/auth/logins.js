import { currentUser, json, loginsOf } from '../../_auth.js';

// GET /api/auth/logins -> {logins: [{provider: 'google'|'facebook', email}]} da conta aberta (Configurações → Contas de login).
export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  return json({ logins: await loginsOf(env, user.id) });
}
