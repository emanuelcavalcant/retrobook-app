import { currentUser, json, readJson, cookie, SESSION_COOKIE, FLAG_COOKIE } from '../_auth.js';
import { deleteImage } from '../_images.js';
import { clearReading } from './clear.js';

// POST /api/account {confirm: 'EXCLUIR'} -> exclui a conta para sempre: dados de leitura, todos os posts, comentários,
// curtidas, seguidores e quem a pessoa segue, pedidos, bloqueios, foto, capa, cores, @ e o login. Depois sai da conta.
export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 200);
  if (d?.confirm !== 'EXCLUIR') return json({ error: 'Confirmação inválida.' }, 400);
  await deleteAccount(env, user.id);
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, '', 0));
  headers.append('Set-Cookie', cookie(FLAG_COOKIE, '', 0, false));
  return new Response(JSON.stringify({ ok: true }), { headers });
}

// Tabelas que podem ainda não existir num banco sem todas as migrações.
const noTable = e => { if (!/no such table/i.test(String(e?.message))) throw e; };

// Uma instrução por vez e a linha de users por último: se algo falhar no meio, a conta continua lá e dá para tentar de novo.
export async function deleteAccount(env, id) {
  const DB = env.DB, run = (sql, ...args) => DB.prepare(sql).bind(...(args.length ? args : [id])).run().catch(noTable);
  await clearReading(env, id);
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
    'DELETE FROM handle_history WHERE user_id = ?1',
  ]) await run(sql);
  await deleteImage(env, 'avatar', id);
  await deleteImage(env, 'banner', id);
  await run('DELETE FROM sessions WHERE user_id = ?1');
  await run('DELETE FROM users WHERE id = ?1');
}
