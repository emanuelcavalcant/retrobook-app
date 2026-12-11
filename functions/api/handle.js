import { currentUser, json, readJson, publicUser, HANDLE_LOCK_MS } from '../_auth.js';

const RESERVED = new Set([
  'retrobook', 'retrobookapp', 'admin', 'administrador', 'suporte', 'support', 'ajuda', 'api', 'app',
  'perfil', 'login', 'logout', 'conta', 'config', 'configuracoes', 'settings', 'oficial', 'official',
  'moderador', 'mod', 'staff', 'root', 'sistema', 'system', 'null', 'undefined', 'emanuelcavalcante'
]);

function normalizeHandle(raw) {
  return String(raw || '').trim().replace(/^@+/, '').toLowerCase();
}

function handleProblem(h) {
  if (!/^[a-z0-9._]{3,20}$/.test(h)) return 'Use de 3 a 20 caracteres: letras sem acento, números, ponto ou _.';
  if (h.startsWith('.') || h.endsWith('.') || h.includes('..')) return 'O @ não pode começar ou terminar com ponto, nem ter ".." seguidos.';
  if (RESERVED.has(h.replace(/[._]/g, ''))) return 'Esse @ é reservado.';
  return null;
}

// PUT /api/handle {handle} -> escolhe ou troca o @usuário.
// Regras: único; trava de 30 dias depois de escolher/trocar; um @ que a pessoa abandonou
// fica livre para os outros, mas ela mesma nunca pode voltar a ele.
export async function onRequestPut({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Faça login de novo.' }, 401);
  const d = await readJson(request);
  if (!d) return json({ error: 'Pedido inválido.' }, 400);

  const handle = normalizeHandle(d.handle);
  const problem = handleProblem(handle);
  if (problem) return json({ error: problem }, 400);
  if (handle === user.handle) return json({ user: publicUser(user) });

  const now = Date.now();
  if (user.handle && user.handle_set_at && now < user.handle_set_at + HANDLE_LOCK_MS) {
    return json({ error: 'Você só pode trocar o @ 30 dias depois da última troca.', handleChangeAt: user.handle_set_at + HANDLE_LOCK_MS }, 403);
  }
  const usedBefore = await env.DB.prepare('SELECT 1 FROM handle_history WHERE handle = ? AND user_id = ?').bind(handle, user.id).first();
  if (usedBefore) return json({ error: 'Você já usou esse @ antes e não pode voltar a ele.' }, 409);

  const steps = [];
  if (user.handle) {
    steps.push(env.DB.prepare('INSERT OR IGNORE INTO handle_history (handle, user_id, released_at) VALUES (?, ?, ?)').bind(user.handle, user.id, now));
  }
  steps.push(env.DB.prepare('UPDATE users SET handle = ?, handle_set_at = ? WHERE id = ?').bind(handle, now, user.id));
  try {
    await env.DB.batch(steps); // tudo ou nada; o índice único resolve duas pessoas pedindo o mesmo @ ao mesmo tempo
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE')) return json({ error: 'Esse @ já está em uso.' }, 409);
    throw e;
  }
  return json({ user: publicUser({ ...user, handle, handle_set_at: now }) });
}
