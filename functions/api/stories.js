import { currentUser, json, readJson, safeCover, hasRoom, tooFast } from '../_auth.js';

// Stories de 24 horas: uma citação ou um comentário sobre um livro. Quem lê recebe junto com as rodinhas (api/posts.js) ou com a estante (api/library.js), que já cuidam de bloqueio e perfil privado.
// POST /api/stories {kind: 'citation' | 'text', title, author, cover, body, page} -> {ok, id}. DELETE /api/stories?id=<id> -> apaga um seu.
const DAY = 864e5, MAX_TEXT = 500;
const noStories = e => { if (!/no such table: stories/i.test(String(e?.message))) throw e; return { results: [] }; }; // banco ainda sem a migrate-027

// Os stories no ar de cada pessoa (id -> lista, do mais antigo para o mais novo). who: trecho SQL com os ids.
export async function storiesBy(env, who, ...args) {
  const out = new Map(), { results } = await env.DB.prepare(`SELECT user_id AS uid, id, kind, title, author, cover, body, page, created_at AS createdAt FROM stories WHERE user_id IN (${who}) AND created_at > ${Date.now() - DAY} ORDER BY id`).bind(...args).all().catch(noStories);
  for (const { uid, ...s } of results) (out.get(uid) || out.set(uid, []).get(uid)).push(s);
  return out;
}

// Apaga do banco os de todo mundo que passaram de 24 horas. O Pages não tem tarefa agendada: roda em cada visita de quem está na conta (api/me.js).
export const purgeStories = env => env.DB.prepare('DELETE FROM stories WHERE created_at <= ?').bind(Date.now() - DAY).run().catch(noStories).catch(e => console.error('purgeStories', e.message));

export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta para postar.' }, 401);
  const d = await readJson(request, 6000), str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
  if (!['citation', 'text'].includes(d?.kind)) return json({ error: 'Tipo de post inválido.' }, 400);
  const title = str(d.title, 300), body = str(d.body, MAX_TEXT), page = Number.isInteger(d.page) && d.page > 0 && d.page <= 20000 ? d.page : null;
  if (!title) return json({ error: 'Informe o livro.' }, 400);
  if (!body) return json({ error: 'Escreva alguma coisa.' }, 400);
  try {
    const r = await env.DB.prepare(`INSERT INTO stories (user_id, kind, title, author, cover, body, page, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE ${hasRoom('stories', user.id)} RETURNING id`)
      .bind(user.id, d.kind, title, str(d.author, 200), safeCover(d.cover) || '', body, page, Date.now()).first();
    return r ? json({ ok: true, id: r.id }) : tooFast();
  } catch (e) { noStories(e); return json({ error: 'Os stories ainda não estão prontos. Tente de novo mais tarde.' }, 503); }
}

export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  await env.DB.prepare('DELETE FROM stories WHERE id = ? AND user_id = ?').bind(Number(new URL(request.url).searchParams.get('id')) || 0, user.id).run().catch(noStories);
  return json({ ok: true });
}
