import { currentUser, json, readJson, profileOf } from '../_auth.js';
import { noSagaVols } from './saga-vols.js';

// Sagas criadas pelos leitores, para quando o catálogo (Hardcover) não acha a saga. Valem para todo mundo:
// quem tiver um dos livros (mesmo ISBN, ou mesmo título e autor) vê a saga no perfil, com os volumes que faltam bloqueados.
// A saga criada é a fonte e não muda: renomear, pôr ou tirar volume fica só no perfil de quem mexeu (/api/saga-vols com saga "id:c<id>").
// POST {action: 'find', books: [{isbn, title, author}], handle?} -> {own: [ids das sagas criadas por essa pessoa (sem handle: por você)], gone: [{saga, title}] (com handle: sagas que essa pessoa apagou do perfil), sagas: {id: {name, mine, vols: [{pos, title, author, cover, pages, isbns}]}}, hits: [[id, pos] | 0]}
// POST {action: 'create', name, vols: [{pos, title, author, cover, pages, isbn}]} (login) -> {id, saga}
//   Livro que já está em outra saga SUA -> 409 {error, saga: {id, name}}. Em sagas de outras pessoas pode: no perfil de quem criou vale a dela; para os demais, a primeira.
// Sem as tabelas (migrate-013), find volta vazio e create avisa.
const noTable = e => { if (!/no such table: custom_saga/i.test(String(e?.message))) throw e; return { results: [], missing: true }; };
const MAX_FIND = 600, CHUNK = 90, MAX_VOLS = 60, MAX_PER_USER = 100;

const cleanTitle = t => String(t || '').replace(/\s*\([^()]*#\s*[\d.]+\)\s*$/, '');
const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();
// Título e autor comparáveis: título inteiro sem "(Saga, #2)" e sem acento (o subtítulo fica: "Vol. 1" e "Vol. 2" não podem virar um só); do autor, só o sobrenome.
export const tkeyOf = (title, author) => {
  const t = fold(cleanTitle(title));
  return t ? `${t}|${fold(author).split(' ').pop() || ''}` : '';
};
// ISBN sempre com 13 dígitos (o de 10 vira 978...).
export const isbn13 = v => {
  const d = String(v || '').replace(/[^0-9X]/gi, '').toUpperCase();
  if (d.length === 13) return /^\d+$/.test(d) ? d : '';
  if (d.length !== 10) return '';
  const b = '978' + d.slice(0, 9), sum = [...b].reduce((t, c, k) => t + Number(c) * (k % 2 ? 3 : 1), 0);
  return b + ((10 - (sum % 10)) % 10);
};

// Volumes já usados em alguma saga criada, por ISBN e por título|autor.
async function owners(DB, isbns, tkeys) {
  const out = [];
  for (const [col, list] of [['isbn', isbns], ['tkey', tkeys]]) for (let k = 0; k < list.length; k += CHUNK) {
    const part = list.slice(k, k + CHUNK);
    out.push(...(await DB.prepare(`SELECT saga_id, pos, isbn, tkey FROM custom_saga_vols WHERE ${col} IN (${part.map(() => '?').join(',')}) ORDER BY saga_id DESC`).bind(...part).all()).results);
  }
  return out;
}

async function sagasById(DB, ids, meId) {
  if (!ids.length) return {};
  if (ids.length > CHUNK) return { ...await sagasById(DB, ids.slice(0, CHUNK), meId), ...await sagasById(DB, ids.slice(CHUNK), meId) }; // o D1 aceita até 100 valores por consulta
  const q = ids.map(() => '?').join(',');
  const [s, v] = await DB.batch([
    DB.prepare(`SELECT id, name, user_id FROM custom_sagas WHERE id IN (${q})`).bind(...ids),
    DB.prepare(`SELECT saga_id, pos, title, author, cover, pages, isbn FROM custom_saga_vols WHERE saga_id IN (${q}) ORDER BY pos`).bind(...ids),
  ]);
  const out = {};
  for (const x of s.results) out[x.id] = { name: x.name, ...(meId && x.user_id === meId ? { mine: true } : {}), vols: [] };
  for (const x of v.results) out[x.saga_id]?.vols.push({ pos: x.pos, title: x.title, author: x.author, cover: x.cover, pages: x.pages, isbns: x.isbn ? [x.isbn] : [] });
  return out;
}

export async function onRequestPost({ request, env }) {
  const d = await readJson(request, 120000), DB = env.DB, user = await currentUser(env, request);
  const txt = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  try {
    if (d?.action === 'find') { // não precisa de login: serve também para o perfil de outra pessoa
      const books = (Array.isArray(d.books) ? d.books : []).slice(0, MAX_FIND).map(b => ({ i: isbn13(b?.isbn), t: tkeyOf(txt(b?.title, 300), txt(b?.author, 200)) }));
      const rows = await owners(DB, [...new Set(books.map(b => b.i).filter(Boolean))], [...new Set(books.map(b => b.t).filter(Boolean))]);
      const byI = new Map(), byT = new Map();
      for (const r of rows) { if (r.isbn) byI.set(r.isbn, [r.saga_id, r.pos]); byT.set(r.tkey, [r.saga_id, r.pos]); }
      const hits = books.map(b => (b.i && byI.get(b.i)) || (b.t && byT.get(b.t)) || 0);
      const ids = [...new Set(hits.filter(Boolean).map(h => h[0]))].slice(0, 60);
      const who = d.handle ? (await profileOf(env, request, txt(d.handle, 40))).id : user?.id;
      const own = who ? (await DB.prepare('SELECT id FROM custom_sagas WHERE user_id = ? ORDER BY id LIMIT ?').bind(who, MAX_PER_USER).all()).results.map(r => r.id) : [];
      const gone = d.handle && who ? (await DB.prepare('SELECT saga, title FROM saga_vols WHERE user_id = ? AND pos = 0 AND hidden = 1').bind(who).all().catch(noSagaVols)).results : [];
      return json({ own, gone, sagas: await sagasById(DB, [...new Set([...ids, ...own])], user?.id), hits: hits.map(h => (h && ids.includes(h[0]) ? h : 0)) });
    }
    if (d?.action === 'create') {
      if (!user) return json({ error: 'login' }, 401);
      const name = txt(d.name, 120);
      if (!name) return json({ error: 'Dê um nome à saga.' }, 400);
      const seen = new Set(), vols = [];
      for (const v of (Array.isArray(d.vols) ? d.vols : []).slice(0, MAX_VOLS)) {
        const pos = Math.round(Number(v?.pos) * 10) / 10, title = cleanTitle(txt(v?.title, 300)), author = txt(v?.author, 200);
        if (!(pos > 0 && pos <= 999) || seen.has(pos)) return json({ error: 'Cada volume precisa de um número diferente.' }, 400);
        if (!title) return json({ error: 'Falta o nome de um livro.' }, 400);
        seen.add(pos);
        const cover = txt(v?.cover, 1000);
        vols.push({ pos, title, author, cover: /^https:\/\//.test(cover) ? cover : '', pages: Math.max(0, Math.min(20000, Math.round(Number(v?.pages) || 0))), isbn: isbn13(v?.isbn), tkey: tkeyOf(title, author) });
      }
      if (!vols.length) return json({ error: 'Adicione pelo menos 1 livro: busque o livro e toque em Adicionar.' }, 400);
      const mine = await DB.prepare('SELECT COUNT(*) AS n FROM custom_sagas WHERE user_id = ?').bind(user.id).first();
      if ((mine?.n || 0) >= MAX_PER_USER) return json({ error: 'Você já criou o máximo de sagas.' }, 400);
      const used = await owners(DB, vols.map(v => v.isbn).filter(Boolean), vols.map(v => v.tkey).filter(Boolean));
      const yours = new Set((await DB.prepare('SELECT id FROM custom_sagas WHERE user_id = ?').bind(user.id).all()).results.map(r => r.id)), r = used.find(x => yours.has(x.saga_id));
      if (r) {
        const v = vols.find(x => (r.isbn && x.isbn === r.isbn) || x.tkey === r.tkey);
        const s = await DB.prepare('SELECT id, name FROM custom_sagas WHERE id = ?').bind(r.saga_id).first();
        return json({ error: `"${v?.title || 'Um dos livros'}" já está na sua saga "${s?.name || ''}". Tire esse livro daqui ou use a saga que já existe.`, saga: s }, 409);
      }
      const s = await DB.prepare('INSERT INTO custom_sagas (user_id, name, created_at) VALUES (?, ?, ?) RETURNING id').bind(user.id, name, Date.now()).first();
      await DB.batch(vols.map(v => DB.prepare('INSERT INTO custom_saga_vols (saga_id, pos, title, author, cover, pages, isbn, tkey) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(s.id, v.pos, v.title, v.author, v.cover, v.pages, v.isbn, v.tkey)));
      return json({ id: s.id, saga: (await sagasById(DB, [s.id], user.id))[s.id] });
    }
  } catch (e) {
    noTable(e);
    return d?.action === 'find' ? json({ sagas: {}, hits: [] }) : json({ error: 'Falta criar as tabelas das sagas criadas no banco (migrate-013).' }, 503);
  }
  return json({ error: 'Ação inválida.' }, 400);
}
