// GET /api/sorteio -> {books: [{title, author, genre, pages, isbn, cover, synopsis, why}]}: os livros de onde o Menu sorteia, montados na hora para a pessoa.
// Lê a estante dela, pergunta ao Hardcover o gênero, o autor e a saga de cada livro lido e busca no catálogo de hoje (em português, edição brasileira):
// uns 30 dos gêneros de que ela gosta (divididos entre eles), até 3 de cada autor preferido, contando lançamentos, e 3 de gêneros que ela nunca leu.
// O livro que está no nosso catálogo vem na frente e entra com os nossos dados (título, autor, capa, páginas e ISBN); os de fora só completam.
// Gasta até 9 das 5.000 consultas do dia (mais 4 por semana, dos livros populares): o catálogo aceita 10 de uma vez e, passando disso, manda esperar.
// Fica em cache: o sorteio de cada pessoa, 10 minutos.
import { currentUser, json } from '../_auth.js';
import { hc } from './search.js';
import { isPerson, oursFor, withCatalog } from '../_catalogo.js';

// Nome no site e como o gênero aparece no catálogo ou na estante. A ordem importa: "Ficção científica" antes de "Ficção histórica" antes de "História".
const GENRES = [
  ['Ficção Científica', /science fiction|sci-fi|ficcao cientifica/], ['Fantasia', /fantas/], ['Distopia', /dystop|distop/],
  ['Terror', /horror|terror/], ['Suspense', /thriller|suspense/], ['Mistério', /myster|crime|detective|misterio|policial/],
  ['Romance', /romance|love stories/], ['HQ e Mangá', /comic|graphic novel|manga|quadrinho|\bhq/], ['Ficção Histórica', /historical fiction|ficcao historica/],
  ['Biografia', /biogra|memoir|memorias/], ['História', /^histor(y|ia)/], ['Clássicos', /classic/],
  ['Filosofia', /philosoph|filosofia/], ['Psicologia', /psycholog|psicologia/], ['Poesia', /poetry|poesia/],
  ['Desenvolvimento Pessoal', /self-help|autoajuda|desenvolvimento pessoal/], ['Jovem Adulto', /young adult|jovem adulto/], ['Ficção Contemporânea', /contempora/],
];
const plain = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const base = t => plain(t).replace(/\s*[(:].*$/, '').replace(/[^a-z0-9]+/g, ' ').trim(); // "Duna: Edição de luxo" = "Duna"
const words = t => plain(t).split(/[^a-z0-9]+/).filter(Boolean);
const labelOf = t => GENRES.find(g => g[1].test(plain(t)))?.[0];
// O gênero mais votado do livro e o segundo, se tiver pelo menos metade dos votos: abaixo disso é voto solto ("1984" como terror).
const genresOf = b => {
  const votes = new Map(); for (const t of b?.cached_tags?.Genre || []) { const g = labelOf(t.tag); if (g) votes.set(g, Math.max(votes.get(g) || 0, t.count || 0)); }
  const [a, c] = [...votes].sort((x, y) => y[1] - x[1]); return [a, c && c[1] * 2 >= a[1] && c].filter(Boolean).map(g => g[0]);
};
const seriesOf = b => { const s = b?.cached_featured_series; return s?.series?.id && Number(s.position) > 0 ? { id: s.series.id, pos: Number(s.position) } : null; };
const shuffle = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Estante + o que o catálogo sabe dela -> gêneros e autores de que a pessoa gosta (o mais forte primeiro), gêneros já lidos, livros dela e até onde foi em cada saga.
export function tasteOf(library, editions) {
  const who = b => words(b?.contributions?.[0]?.author?.name), known = new Map(editions.flatMap(e => [e.isbn_13, e.isbn_10].filter(Boolean).map(i => [i, e.book])));
  // Livro sem ISBN na estante: o mesmo título com o mesmo sobrenome.
  const byTitle = b => { const last = words(b.author).at(-1); return last && editions.find(e => base(e.title) === base(b.title) && who(e.book).includes(last))?.book; };
  const genres = new Map(), authors = new Map(), read = new Set(), ids = new Set(), series = new Map(), add = (m, k, w) => m.set(k, (m.get(k) || 0) + w);
  for (const b of library) {
    const c = known.get(b.isbn) || byTitle(b), own = labelOf(b.genre), gs = b.ours && own ? [own] : genresOf(c), s = seriesOf(c);
    if (c) ids.add(c.id);
    if (s && b.status === 'read') series.set(s.id, Math.max(series.get(s.id) || 0, s.pos));
    if (!gs.length && own) gs.push(own);
    gs.forEach(g => read.add(g));
    const w = b.rating ? Math.max(0, b.rating - 2) : 1; // nota 1 ou 2: não é o gosto dela
    if (!w) continue;
    gs.forEach((g, i) => add(genres, g, i ? w / 2 : w));
    const a = c?.contributions?.[0]?.author; if (a && (!b.author || isPerson(b.author))) add(authors, a.id, w);
  }
  const top = m => [...m].sort((a, b) => b[1] - a[1]);
  // Autor preferido: pelo menos um livro com nota 4 ou dois livros.
  return { genres: top(genres).map(g => g[0]).slice(0, 6), authors: top(authors).filter(a => a[1] >= 2).map(a => a[0]).slice(0, 5), read, ids, series };
}

// Livro do catálogo -> livro do sorteio, ou null: sem edição brasileira com capa boa, já é dela, coletânea, ainda não lançado ou volume de saga fora da ordem.
export function usable(b, taste, owned, today) {
  if (taste.ids.has(b.id) || b.release_date > today) return null;
  const s = seriesOf(b); if (s && s.pos > 1 && Math.floor(s.pos) !== Math.floor(taste.series.get(s.id) || 0) + 1) return null;
  if ([b.title, b.ours?.title, ...b.editions.map(e => e.title)].some(t => owned.has(base(t)))) return null;
  const e = b.editions.find(e => { const r = e.image?.width / e.image?.height; return /^97(885|865)/.test(e.isbn_13 || '') && e.image?.width >= 200 && r > 0.55 && r < 0.82 && !(e.release_date > today); });
  const author = b.contributions?.[0]?.author;
  if (b.ours && !s && Number(/\bvol(?:ume)?\.? ?(\d+)/i.exec(b.ours.title)?.[1]) > 1) return null; // sem a saga lá fora, o número do nosso título avisa que é volume do meio
  if (b.ours && author) return { title: b.ours.title, author: isPerson(b.ours.author) ? b.ours.author : author.name, authorId: author.id, genre: b.ours.genre || genresOf(b)[0] || '', pages: b.ours.pages || e?.pages || 0, isbn: b.ours.isbn13 || e?.isbn_13 || '', cover: b.ours.coverUrl, synopsis: b.description || '', date: b.release_date || '' };
  if (!e || !author || new Set(b.contributions.map(c => c.author.id)).size > 3 || /\b(box|kit|colecao|collection|brindes|parte \d|vol(ume)?\.? ?\d)\b| - \d+$| \+ /.test(plain(e.title))) return null;
  return { title: e.title.length > 50 ? e.title.replace(/\s*[(:].*$/, '') : e.title, author: author.name, authorId: author.id, genre: genresOf(b)[0] || '', pages: e.pages || 0, isbn: e.isbn_13, cover: e.image.url, synopsis: b.description || '', date: b.release_date || '' };
}

// Junta tudo: byGenre {gênero: livros}, byAuthor {autor: livros}. Sem estante, sai um pouco de cada gênero e sem motivo.
export function poolOf({ taste, byGenre, byAuthor, owned, today, rand = Math.random }) {
  const first = list => [...list].sort((a, b) => !!b.ours - !!a.ours); // os nossos na frente, sem mudar o resto da ordem
  const seen = new Set(), out = [], year = String(Number(today.slice(0, 4)) - 1) + today.slice(4);
  const take = (books, n, why) => { for (const b of books) { if (n < 1) break; const x = usable(b, taste, owned, today), k = x && base(x.title); if (!x || seen.has(k)) continue; seen.add(k); n--; const { authorId, date, ...book } = x; out.push({ ...book, ...why(x) }); } };
  for (const a of taste.authors) {
    const mine = (byAuthor[a] || []).filter(b => b.contributions?.[0]?.author?.id === a), fresh = mine.filter(b => b.release_date > year).sort((x, y) => (x.release_date < y.release_date ? 1 : -1));
    const why = x => ({ why: x.date > year ? `Livro novo de ${x.author}, que você lê` : `De ${x.author}, que você já leu` });
    take(fresh, 1, why); take(first(shuffle(mine, rand)), 2, why);
  }
  const liked = taste.genres, each = liked.length ? Math.max(3, Math.ceil(30 / liked.length)) : 3;
  for (const [g, books] of Object.entries(byGenre)) {
    const good = first(shuffle(books.filter(b => genresOf(b).includes(g)), rand)), mine = liked.includes(g);
    take(good, mine || !liked.length ? each : 1, () => ({ genre: g, why: mine ? `Porque você lê ${g}` : liked.length ? `Para variar: ${g}` : '' }));
  }
  return out;
}

const PT = '{language: {language: {_in: ["Portuguese", "Portuguese (BR)"]}}, image_id: {_is_null: false}}';
const BY = 'contributions(where: {_or: [{contribution: {_is_null: true}}, {contribution: {_eq: "Author"}}]}, order_by: {id: asc}, limit: 6) { author { id name } }'; // sem o filtro, tradutor conta como autor
const BOOK = `id title description release_date cached_tags cached_featured_series ${BY} editions(where: ${PT}, order_by: {users_count: desc_nulls_last}, limit: 12) { title isbn_13 pages release_date image { url width height } }`;

// Os 2.000 livros com edição em português mais lidos do catálogo, só o código e os gêneros. Serve para todo mundo e se renova toda semana.
// Pedir gênero por gênero, ou já com os detalhes, passa de 9 segundos.
async function popular(token, wait) {
  const key = new Request('https://retrobook.cache/sorteio-populares-v1'), hit = await caches.default.match(key);
  if (hit) return hit.json();
  const pages = await Promise.all([0, 1, 2, 3].map(n => hc(token, `query { books(limit: 500, offset: ${n * 500}, order_by: [{users_count: desc}, {id: asc}], where: {rating: {_gte: 3.6}, users_count: {_gte: 50}, editions: ${PT}}) { id cached_tags } }`)));
  const list = pages.flatMap(d => d.books.map(b => [b.id, genresOf(b)])).filter(b => b[1].length);
  if (list.length) wait(caches.default.put(key, Response.json(list, { headers: { 'Cache-Control': 'public, max-age=604800' } })));
  return list;
}
// Os 20 mais lidos de cada autor e, num campo só, o que saiu no último ano.
async function authorBooks(token, ids, today) {
  if (!ids.length) return {};
  const d = await hc(token, `query($ids: [Int!], $from: date, $to: date) { ${ids.map(a => `a${a}: books(limit: 20, order_by: {users_count: desc}, where: {contributions: {author_id: {_eq: ${a}}}, editions: ${PT}}) { ${BOOK} }`).join(' ')}
    fresh: books(limit: 20, order_by: {release_date: desc}, where: {release_date: {_gte: $from, _lte: $to}, contributions: {author_id: {_in: $ids}}, editions: ${PT}}) { ${BOOK} } }`, { ids, from: `${today.slice(0, 4) - 1}${today.slice(4)}`, to: today });
  return Object.fromEntries(ids.map(a => [a, [...d[`a${a}`], ...d.fresh]]));
}

export async function onRequestGet({ request, env, waitUntil }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'login' }, 401);
  const token = (env.HARDCOVER_TOKEN || '').trim(); if (!token) return json({ error: 'hardcover' }, 503);
  const [lib, shelf] = await Promise.all([
    env.DB.prepare('SELECT data, updated_at FROM user_library WHERE user_id = ?').bind(user.id).first(),
    env.DB.prepare('SELECT b.title FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id WHERE s.user_id = ?').bind(user.id).all(),
  ]);
  const key = new Request(`https://retrobook.cache/sorteio-v4/${user.id}/${lib?.updated_at || 0}/${shelf.results.length}`), hit = await caches.default.match(key);
  if (hit) return json(await hit.json());
  const library = await withCatalog(env, lib ? JSON.parse(lib.data) : []), today = new Date().toISOString().slice(0, 10);
  try {
    const list = popular(token, waitUntil); list.catch(() => {}); // já vai buscando; o erro é tratado em `some`
    // shortcut: numa estante enorme, o gosto sai dos 300 livros com maior nota, os mais recentes primeiro; subir se alguém reclamar.
    const best = [...library].sort((a, b) => (b.rating || 0) - (a.rating || 0) || String(b.date).localeCompare(String(a.date))).slice(0, 300);
    const i = best.map(b => b.isbn).filter(Boolean), t = best.filter(b => !b.isbn).flatMap(b => [b.title, b.title.replace(/\s*[(:].*$/, '')]), INFO = `title isbn_13 isbn_10 book { id cached_tags cached_featured_series ${BY} }`;
    const seen = best.length ? await hc(token, `query($i: [String!], $t: [String!]) { a: editions(where: {_or: [{isbn_13: {_in: $i}}, {isbn_10: {_in: $i}}]}) { ${INFO} } b: editions(where: {title: {_in: $t}}, order_by: {users_count: desc_nulls_last}, limit: 500) { ${INFO} } }`, { i, t }) : { a: [], b: [] }, editions = [...seen.a, ...seen.b];
    const taste = tasteOf(library, editions), fresh = shuffle(GENRES.map(g => g[0]).filter(g => !taste.read.has(g)), Math.random).slice(0, taste.genres.length ? 3 : 8);
    const names = [...taste.genres, ...fresh], each = Math.max(3, Math.ceil(30 / (taste.genres.length || 10)));
    // Dos 120 mais lidos do gênero, sorteia mais códigos do que precisa: parte cai fora (já é dela, sem edição brasileira, volume do meio de uma saga).
    const some = list.then(async list => {
      const picked = Object.fromEntries(names.map(g => [g, shuffle(list.filter(([, gs]) => gs.includes(g)).slice(0, 120).map(b => b[0]).filter(id => !taste.ids.has(id)), Math.random).slice(0, fresh.includes(g) && taste.genres.length ? 8 : each * 3)]));
      const ids = [...new Set(Object.values(picked).flat())];
      const full = new Map((await hc(token, `query($ids: [Int!]) { books(where: {id: {_in: $ids}}) { ${BOOK} } }`, { ids })).books.map(b => [b.id, b]));
      return Object.fromEntries(names.map(g => [g, picked[g].map(id => full.get(id)).filter(Boolean)]));
    });
    // Os gêneros ou os autores podem falhar sem derrubar o sorteio.
    const soft = p => p.catch(e => { console.error('sorteio', e.message); return null; });
    const [byAuthor, byGenre] = await Promise.all([soft(authorBooks(token, taste.authors, today)), soft(some)]);
    const found = [...new Map([byAuthor, byGenre].flatMap(x => Object.values(x || {}).flat()).map(b => [b.id, b])).values()];
    const ours = await oursFor(env, found.map(b => ({ isbns: b.editions.map(e => e.isbn_13).filter(i => /^97(885|865)/.test(i || '')), titles: b.editions.map(e => e.title), author: b.contributions?.[0]?.author?.name })), new URL(request.url).origin);
    const mine = new Map(found.map((b, i) => [b.id, ours[i]])); for (const l of [byAuthor, byGenre]) for (const b of Object.values(l || {}).flat()) b.ours = mine.get(b.id);
    const books = poolOf({ taste, byAuthor: byAuthor || {}, byGenre: byGenre || {}, owned: new Set([...library, ...shelf.results].map(b => base(b.title))), today });
    if (!books.length) throw new Error('vazio');
    if (byAuthor && byGenre) waitUntil(caches.default.put(key, Response.json({ books }, { headers: { 'Cache-Control': 'public, max-age=600' } })));
    return json({ books });
  } catch (e) { console.error('sorteio', e.message); return json({ error: 'hardcover' }, 502); }
}
