import { currentUser, json, readJson } from '../_auth.js';
import { vapid, okEndpoint } from '../_push.js';

// GET /api/push              -> {key}: a chave pública para o navegador assinar a inscrição.
// POST /api/push {endpoint}  -> liga as notificações deste navegador na conta de quem está logado.
// DELETE /api/push {endpoint} -> desliga neste navegador.
const NOT_READY = () => json({ error: 'As notificações ainda não estão disponíveis. Tente mais tarde.' }, 503);

export async function onRequestGet({ env }) {
  try { return json({ key: (await vapid(env)).pub }); } catch { return NOT_READY(); } // banco ainda sem a migrate-021
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para ativar as notificações.' }, 401);
  const d = await readJson(request, 2000);
  if (!okEndpoint(d?.endpoint)) return json({ error: 'Este navegador não recebe notificações.' }, 400);
  try {
    // O mesmo navegador com outra conta: passa a avisar a conta nova. Até 10 aparelhos por conta (os mais antigos saem).
    await env.DB.batch([
      env.DB.prepare('INSERT INTO push_subs (endpoint, user_id, created_at) VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id, created_at = excluded.created_at').bind(d.endpoint, user.id, Date.now()),
      env.DB.prepare('DELETE FROM push_subs WHERE user_id = ?1 AND endpoint NOT IN (SELECT endpoint FROM push_subs WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 10)').bind(user.id),
    ]);
  } catch { return NOT_READY(); }
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  const d = await readJson(request, 2000);
  if (typeof d?.endpoint !== 'string') return json({ error: 'endpoint' }, 400);
  await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(d.endpoint).run().catch(() => {});
  return json({ ok: true });
}
