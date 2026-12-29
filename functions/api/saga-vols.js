import { currentUser, json, readJson } from '../_auth.js';
import { fillCovers } from '../_catalogo.js';

// Volumes de saga que a pessoa corrigiu: pôs um que o catálogo não conhecia (Absolute Batman 6) ou tirou um que não é da saga.
// GET /api/saga-vols -> {vols: [{saga, pos, title, author, cover, pages, hidden}]}
// POST /api/saga-vols {action: 'add', saga, pos, title, author, cover, pages} | {action: 'hide', saga, pos} | {action: 'undo', saga, pos} | {action: 'name', saga, title}
//   | {action: 'erase', saga, title} (apagar a saga)
//   | {action: 'drop', saga, key} | {action: 'keep', saga, key} -> {vols}
// Linha com pos 0 = nome que a pessoa deu à saga; com hidden 1, saga apagada do perfil (title guarda o nome dela, vazio nas criadas). Linha com pos negativo = livro seu que não é desta saga (title guarda a chave do livro).
// saga: "id:123" (saga do catálogo), "id:c5" (saga criada por um leitor, /api/custom-sagas) ou "n:nome". Sem a tabela saga_vols (migrate-012), GET volta vazio e POST avisa.
export const noSagaVols = e => { if (!/no such table: saga_vols/i.test(String(e?.message))) throw e; return { results: [], missing: true }; };

async function list(env, userId, origin) {
  const r = await env.DB.prepare('SELECT saga, pos, title, author, cover, pages, hidden FROM saga_vols WHERE user_id = ? ORDER BY saga, pos').bind(userId).all().catch(noSagaVols);
  return { vols: await fillCovers(env, r.results.map(v => ({ ...v, hidden: !!v.hidden })), origin), ...(r.missing ? { missing: true } : {}) };
}

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  return json(await list(env, user.id, new URL(request.url).origin));
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 3000);
  const txt = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const saga = txt(d?.saga, 200), byKey = d?.action === 'drop' || d?.action === 'keep', whole = d?.action === 'name' || d?.action === 'erase', pos = whole || byKey ? 0 : Number(d?.pos);
  if (!/^(id:c?\d+|n:.+)$/.test(saga)) return json({ error: 'Saga inválida.' }, 400);
  if (!whole && !byKey && (!Number.isFinite(pos) || pos <= 0 || pos > 999 || Math.round(pos * 10) !== pos * 10)) return json({ error: 'Volume inválido.' }, 400);
  if (d.action === 'erase') {
    const own = /^id:c(\d+)$/.exec(saga)?.[1];
    try {
      // Saga que a própria pessoa criou: apaga de vez, menos quando outro leitor já mexeu nela; aí ela continua para ele, sem dono.
      if (own && await env.DB.prepare('SELECT 1 AS x FROM custom_sagas WHERE id = ? AND user_id = ?').bind(own, user.id).first()) {
        if (await env.DB.prepare('SELECT 1 AS x FROM saga_vols WHERE saga = ? AND user_id <> ? LIMIT 1').bind(saga, user.id).first())
          await env.DB.prepare('UPDATE custom_sagas SET user_id = NULL WHERE id = ?').bind(own).run();
        else {
          await env.DB.batch(['DELETE FROM custom_saga_vols WHERE saga_id = ?', 'DELETE FROM custom_sagas WHERE id = ?'].map(q => env.DB.prepare(q).bind(own)).concat(env.DB.prepare('DELETE FROM saga_vols WHERE saga = ? AND user_id = ?').bind(saga, user.id)));
          return json({ ok: true, ...(await list(env, user.id, new URL(request.url).origin)) });
        }
      }
      await env.DB.batch([env.DB.prepare('DELETE FROM saga_vols WHERE user_id = ? AND saga = ?').bind(user.id, saga),
        env.DB.prepare('INSERT INTO saga_vols (user_id, saga, pos, title, hidden, created_at) VALUES (?, ?, 0, ?, 1, ?)').bind(user.id, saga, own ? '' : txt(d.title, 120), Date.now())]);
    } catch (e) { if (!/no such table: (custom_sagas|saga_vols)/i.test(String(e?.message))) throw e; return json({ error: 'Falta criar a tabela das sagas no banco (migrate-012).' }, 503); }
    return json({ ok: true, ...(await list(env, user.id, new URL(request.url).origin)) });
  }
  let st;
  if (d.action === 'name') { // nome que a pessoa deu à saga: linha com pos 0; vazio volta ao nome automático
    const title = txt(d.title, 120);
    st = title ? env.DB.prepare('INSERT OR REPLACE INTO saga_vols (user_id, saga, pos, title, hidden, created_at) VALUES (?, ?, 0, ?, 0, ?)').bind(user.id, saga, title, Date.now())
      : env.DB.prepare('DELETE FROM saga_vols WHERE user_id = ? AND saga = ? AND pos = 0').bind(user.id, saga);
  } else if (d.action === 'add') {
    const title = txt(d.title, 300), cover = txt(d.cover, 1000), pages = Math.max(0, Math.min(20000, Math.round(Number(d.pages) || 0)));
    if (!title) return json({ error: 'Falta o nome do livro.' }, 400);
    st = env.DB.prepare('INSERT OR REPLACE INTO saga_vols (user_id, saga, pos, title, author, cover, pages, hidden, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)')
      .bind(user.id, saga, pos, title, txt(d.author, 200), /^https:\/\//.test(cover) ? cover : '', pages, Date.now());
  } else if (d.action === 'hide') {
    st = env.DB.prepare(`INSERT OR REPLACE INTO saga_vols (user_id, saga, pos, hidden, created_at) VALUES (?, ?, ?, 1, ?)`).bind(user.id, saga, pos, Date.now());
  } else if (byKey) { // livro seu que não é desta saga: sai dela só no seu perfil; 'keep' desfaz
    const key = txt(d.key, 300); if (!key) return json({ error: 'Falta o livro.' }, 400);
    const del = env.DB.prepare('DELETE FROM saga_vols WHERE user_id = ? AND saga = ? AND pos < 0 AND title = ?').bind(user.id, saga, key);
    try {
      if (d.action === 'keep') await del.run();
      else await env.DB.batch([del, env.DB.prepare('INSERT INTO saga_vols (user_id, saga, pos, title, hidden, created_at) SELECT ?, ?, COALESCE(MIN(pos), 0) - 1, ?, 1, ? FROM saga_vols WHERE user_id = ? AND saga = ? AND pos < 0')
        .bind(user.id, saga, key, Date.now(), user.id, saga)]);
    } catch (e) { noSagaVols(e); return json({ error: 'Falta criar a tabela das sagas no banco (migrate-012).' }, 503); }
    return json({ ok: true, ...(await list(env, user.id, new URL(request.url).origin)) });
  } else if (d.action === 'undo') {
    st = env.DB.prepare('DELETE FROM saga_vols WHERE user_id = ? AND saga = ? AND pos = ?').bind(user.id, saga, pos);
  } else return json({ error: 'Ação inválida.' }, 400);
  try { await st.run(); }
  catch (e) { noSagaVols(e); return json({ error: 'Falta criar a tabela das sagas no banco (migrate-012).' }, 503); }
  return json({ ok: true, ...(await list(env, user.id, new URL(request.url).origin)) });
}
