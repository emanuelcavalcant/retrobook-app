import { currentUser, json, readJson } from '../_auth.js';
import { today } from './books.js';

// Metas de leitura. Vêm junto com a estante (GET /api/library); aqui só se criam e mudam. O quanto já foi feito é contado no aparelho, com os livros e os dias já registrados.
// POST /api/goals {action: 'add', kind, year, n, ref, title} | {action: 'edit', id, n} | {action: 'delete', id} | {action: 'show', year, on} -> {goals}
// A meta do ano não se edita: só apaga, ou cria outra maior.
export const noGoals = e => { if (!/no such table: goals/i.test(String(e?.message))) throw e; return { results: [] }; };
const MAX = { ano: 1000, paginas: 2000, dias: 7, paises: 193, generos: 100, saga: 1000 }, YEARLY = ['ano', 'paises', 'generos'];

export const goalsOf = async (env, id) => (await env.DB.prepare('SELECT id, kind, year, n, ref, title, hidden FROM goals WHERE user_id = ? ORDER BY id').bind(id).all().catch(noGoals)).results.map(g => ({ ...g, hidden: !!g.hidden }));
// As metas começam em 2027: em 2026 já se cria a de 2027, que só conta a partir de 1º de janeiro.
const goalYear = () => Math.max(2027, Number(today().slice(0, 4)));
// A que os outros veem no perfil: a maior deste ano, se a pessoa deixou aparecer.
export const shownGoal = async (env, id, year = goalYear()) => (await env.DB.prepare("SELECT year, n FROM goals WHERE user_id = ? AND kind = 'ano' AND year = ? AND hidden = 0 ORDER BY n DESC LIMIT 1").bind(id, year).all().catch(noGoals)).results[0] || null;
// Livros diferentes terminados no ano: a releitura conta, mas uma vez por livro. A mesma conta do app-12.js.
export const readIn = (books, year) => books.filter(b => [...(b.past || []), ...(b.status === 'read' ? [b] : [])].some(r => r.year === year)).length;

export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const d = await readJson(request, 2000), DB = env.DB, int = v => Number.isInteger(v) ? v : 0, bad = error => json({ error }, 400);
  try {
    if (d?.action === 'delete') await DB.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?').bind(int(d.id), user.id).run();
    else if (d?.action === 'show') await DB.prepare("UPDATE goals SET hidden = ? WHERE user_id = ? AND kind = 'ano' AND year = ?").bind(d.on === false ? 1 : 0, user.id, int(d.year)).run();
    else if (d?.action === 'edit') {
      const g = await DB.prepare('SELECT kind FROM goals WHERE id = ? AND user_id = ?').bind(int(d.id), user.id).first();
      if (!g || g.kind === 'ano' || g.kind === 'saga') return bad('Esta meta não pode ser editada.');
      if (int(d.n) < 1 || d.n > MAX[g.kind]) return bad('Escolha outro número.');
      await DB.prepare('UPDATE goals SET n = ? WHERE id = ?').bind(d.n, d.id).run();
    } else if (d?.action === 'add' && Object.hasOwn(MAX, d.kind)) {
      const day = today(), now = Number(day.slice(0, 4)), n = int(d.n), year = YEARLY.includes(d.kind) ? int(d.year) : 0;
      if (n < 1 || n > MAX[d.kind]) return bad('Escolha outro número.');
      if (year && year !== goalYear() && !(d.kind === 'ano' && year === now + 1 && day.slice(5, 7) === '12') || YEARLY.includes(d.kind) && !year) return bad('Este ano ainda não aceita metas.');
      let ref = '', title = '', hidden = 0;
      const mine = await goalsOf(env, user.id);
      if (mine.length >= 60) return bad('Você já tem muitas metas. Exclua uma para criar outra.');
      if (d.kind === 'ano') {
        const same = mine.filter(g => g.kind === 'ano' && g.year === year); ref = String(n); hidden = same.some(g => g.hidden) ? 1 : 0;
        if (same.some(g => g.n >= n)) return bad('Escolha um número maior que o da meta que você já tem.');
        const lib = await DB.prepare('SELECT data FROM user_library WHERE user_id = ?').bind(user.id).first();
        if (lib && readIn(JSON.parse(lib.data), year) >= n) return bad('Você já leu essa quantidade. Escolha um número maior.');
      }
      if (d.kind === 'saga') { ref = String(d.ref || '').slice(0, 200); title = String(d.title || '').trim().slice(0, 120); if (!ref || !title) return bad('Escolha uma saga.'); }
      await DB.prepare('INSERT INTO goals (user_id, kind, year, n, ref, title, hidden, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, kind, year, ref) DO NOTHING').bind(user.id, d.kind, year, n, ref, title, hidden, Date.now()).run();
    } else return bad('Pedido inválido.');
  } catch (e) { noGoals(e); return json({ error: 'As metas ainda não estão prontas. Tente de novo mais tarde.' }, 503); }
  return json({ goals: await goalsOf(env, user.id) });
}
