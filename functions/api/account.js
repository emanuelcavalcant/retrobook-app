import { currentUser, json, readJson, cookie, SESSION_COOKIE, FLAG_COOKIE } from '../_auth.js';
import { deleteImage } from '../_images.js';
import { clearReading } from './clear.js';
import { leaveClub } from './clubs.js';
import { deleteMessages } from './contact.js';

export const GRACE_MS = 30 * 24 * 60 * 60 * 1000;

// POST /api/account {confirm: 'EXCLUIR'} -> pede a exclusão da conta: sai de todos os aparelhos e marca a conta para ser apagada em 30 dias.
// Se a pessoa entrar de novo antes disso, a exclusão é cancelada (signIn em _auth.js). Depois dos 30 dias, purgeDue apaga tudo.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 200);
  if (d?.confirm !== 'EXCLUIR') return json({ error: 'Confirmação inválida.' }, 400);
  const at = Date.now() + GRACE_MS;
  try {
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET delete_at = ? WHERE id = ?').bind(at, user.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    ]);
  } catch (e) {
    if (/no such column: delete_at/i.test(String(e?.message))) return json({ error: 'Não foi possível excluir agora. Tente de novo mais tarde.' }, 503); // falta a migrate-015
    throw e;
  }
  await env.DB.prepare('DELETE FROM push_subs WHERE user_id = ?').bind(user.id).run().catch(() => {}); // sem notificação no celular durante a espera
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, '', 0));
  headers.append('Set-Cookie', cookie(FLAG_COOKIE, '', 0, false));
  return new Response(JSON.stringify({ ok: true, deleteAt: at }), { headers });
}

// Apaga de vez as contas cujo prazo de 30 dias passou, poucas por vez. Nunca derruba a requisição que chamou.
export async function purgeDue(env, max = 3) {
  try {
    const { results } = await env.DB.prepare('SELECT id FROM users WHERE delete_at IS NOT NULL AND delete_at < ? LIMIT ?').bind(Date.now(), max).all();
    for (const { id } of results) await deleteAccount(env, id);
  } catch (e) { if (!/no such column: delete_at/i.test(String(e?.message))) console.error('purgeDue', e.message); }
}

// Tabelas que podem ainda não existir num banco sem todas as migrações.
const noTable = e => { if (!/no such table/i.test(String(e?.message))) throw e; };

// Uma instrução por vez e a linha de users por último: se algo falhar no meio, a conta continua lá e dá para tentar de novo.
export async function deleteAccount(env, id) {
  const DB = env.DB, run = (sql, ...args) => DB.prepare(sql).bind(...(args.length ? args : [id])).run().catch(noTable);
  await clearReading(env, id);
  await deleteMessages(env, 'user_id', id);
  const { results: clubs = [] } = await DB.prepare('SELECT club_id AS id FROM club_members WHERE user_id = ?').bind(id).all().catch(noTable) || {};
  for (const c of clubs) await leaveClub(env, c.id, id); // o clube continua com quem ficou
  const mine = 'SELECT id FROM posts WHERE user_id = ?1';
  for (const sql of [
    `DELETE FROM comment_likes WHERE user_id = ?1 OR comment_id IN (SELECT id FROM comments WHERE user_id = ?1 OR post_id IN (${mine}))`,
    `DELETE FROM comments WHERE user_id = ?1 OR post_id IN (${mine})`,
    `DELETE FROM likes WHERE user_id = ?1 OR post_id IN (${mine})`,
    `DELETE FROM posts WHERE kind = 'repost' AND ref_id IN (${mine})`, // reposts de outras pessoas sem texto próprio
    'DELETE FROM posts WHERE user_id = ?1',
    'DELETE FROM follows WHERE follower_id = ?1 OR followee_id = ?1',
    'DELETE FROM follow_requests WHERE follower_id = ?1 OR followee_id = ?1',
    'DELETE FROM blocks WHERE blocker_id = ?1 OR blocked_id = ?1',
    'DELETE FROM focus_live WHERE user_id = ?1',
    'UPDATE custom_sagas SET user_id = NULL WHERE user_id = ?1', // a saga criada continua para os outros leitores, sem o nome de quem criou
    'DELETE FROM user_theme WHERE user_id = ?1',
    'DELETE FROM achievements WHERE user_id = ?1',
    'DELETE FROM goals WHERE user_id = ?1',
    'DELETE FROM stories WHERE user_id = ?1',
    'DELETE FROM handle_history WHERE user_id = ?1',
    'DELETE FROM user_logins WHERE user_id = ?1',
  ]) await run(sql);
  await deleteImage(env, 'avatar', id);
  await deleteImage(env, 'banner', id);
  await run('DELETE FROM sessions WHERE user_id = ?1');
  await run('DELETE FROM users WHERE id = ?1');
}
