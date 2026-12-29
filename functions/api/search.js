// Primeiro o nosso catálogo (_catalogo.js); o Hardcover completa a lista, ou nem é consultado quando já temos o livro pedido.
// GET /api/search?q=... -> {books}; com mais de um q -> {lists}, uma lista por busca, na mesma ordem. Livros pelo nome, autor ou ISBN, no catálogo do Hardcover, já na edição em português quando existe
// (edição brasileira primeiro). Fica no servidor porque a chave do Hardcover não pode ir para o navegador.
// Cada busca por nome gasta 1 consulta das 5.000 do dia do plano grátis, e cada pedido (de 1 a 10 buscas) mais 1 ou 2 (autor: mais 1); o resultado fica 7 dias em cache.
// shortcut: depende só do Hardcover; se ele falhar, o navegador volta para Google Books/Open Library. Somar outra fonte se faltar livro.
import { byIsbn, byName, isbn13 } from '../_catalogo.js';

const API = 'https://api.hardcover.app/v1/graphql', MAX = 10;
const ED = 'title isbn_13 isbn_10 pages release_date image { url } publisher { name } language { language }';

// Plano grátis: 60 consultas por minuto, no máximo 10 de uma vez, e cada campo da raiz (r0, r1…) conta como uma. Se ele mandar esperar (429), espera.
export async function hc(token, query, variables, until = Date.now() + 25000) {
  const r = await fetch(API, {
    method: 'POST', signal: AbortSignal.timeout(9000),
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'RetroBook (busca de livros)', authorization: /^bearer /i.test(token) ? token : `Bearer ${token}` },
    body: JSON.stringify({ query, variables }),
  });
  const wait = r.status === 429 ? (Number(r.headers.get('Retry-After')) || 1) * 1000 + 200 : 0;
  if (wait && wait <= 11000 && Date.now() + wait < until) { await new Promise(ok => setTimeout(ok, wait)); return hc(token, query, variables, until); }
  const d = r.ok ? await r.json() : null;
  if (!d?.data) throw new Error('hardcover');
  return d.data;
}
const brFirst = e => (/^97(885|865)/.test(e.isbn_13 || '') ? 0 : 1) + (e.image?.url ? 0 : 0.5); // Brasil antes de Portugal; com capa antes
const book = (b, e) => {
  const isbn13 = e?.isbn_13 || '', isbn10 = e?.isbn_10 || '';
  return {
    title: e?.title || b.title || '', author: b.author || 'Autor Desconhecido', pages: Number(e?.pages || b.pages || 0), genre: b.genre || '', genres: b.genres || [],
    year: (e?.release_date || '').slice(0, 4) || b.year || '', publisher: e?.publisher?.name || '',
    isbn13, isbn10, isbns: [isbn13, isbn10].filter(Boolean), coverUrl: e?.image?.url || b.cover || '', source: 'Hardcover',
  };
};

// ---------- O livro tem mesmo a ver com a busca? O catálogo aceita pedaço de palavra ("d'una" conta como "Duna"). ----------
const SMALL = new Set(['o', 'a', 'os', 'as', 'de', 'do', 'da', 'dos', 'das', 'e', 'um', 'uma', 'the', 'of', 'and']);
const words = t => {
  const w = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), big = w.filter(x => !SMALL.has(x));
  return big.length ? big : w;
};
// Uma letra trocada, a mais ou a menos ("poter" = "potter"), só em palavras de 5 letras ou mais.
const near = (a, b) => {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};
const same = (a, b) => a.length === b.length && a.every((w, i) => near(w, b[i]));
// 4 = a busca é o título mais o autor; 3 = o título ou o autor é a busca; 2 = o título ou o autor tem todas as palavras; 1 = só outro título do livro (outra língua) ou a saga; 0 = sem relação.
export function fit(q, shown, others, authors, series) {
  const ask = words(q), by = authors.flatMap(words), noBy = ask.filter(w => !by.some(a => near(w, a)));
  // A última palavra pode estar pela metade: a busca roda enquanto a pessoa digita.
  const has = list => ask.every((w, i) => list.some(x => near(w, x) || (i === ask.length - 1 && (w.length > 2 || i > 0) && x.startsWith(w))));
  if (authors.some(a => same(words(a), ask))) return 3; // buscou pelo autor
  const named = list => [...shown, ...others].some(t => [t, String(t).replace(/\s*[:(].*$/, '')].some(p => same(words(p), list)));
  if (noBy.length && noBy.length < ask.length && named(noBy)) return 4;
  if (named(ask)) return 3;
  if (shown.some(t => has([...words(t), ...by]))) return 2;
  return ask.join('').length > 3 && [...others, ...series].some(t => has([...words(t), ...by])) ? 1 : 0; // busca curta ("It") está em título demais
}
// Só os livros que têm a ver, os melhores primeiro. Se nenhum passar (erro de digitação maior), fica a ordem do catálogo.
function relevant(q, docs, pt) {
  const rows = docs.map(x => {
    const eds = (pt.get(Number(x.id)) || []).map(e => e.title).filter(Boolean), br = pt.has(Number(x.id));
    const n = fit(q, br && eds.length ? eds : [x.title], [x.title, ...(x.alternative_titles || [])], x.author_names || [], br ? x.series_names || [] : []);
    // Em português antes; depois o título exato de um livro conhecido; os exatos quase sem leitores ficam na ordem do catálogo.
    return { x, n, rank: br && n > 1 ? n + 2 : n > 2 && x.users_count >= 20 ? 3 : br ? 2 : 1 };
  }).filter(r => r.n);
  return rows.length ? rows.sort((a, b) => b.rank - a.rank).map(r => r.x) : docs;
}

// Texto da busca -> livros, já com a edição em português na frente. pt: livro -> edições em português.
function pick(q, docs, pt, all) {
  // Edição em português primeiro; descarta registro sem autor e sem capa (costuma ser cópia malfeita do mesmo livro).
  const good = docs.filter(x => (x.author_names || []).length || x.image?.url).sort((x, y) => (pt.has(Number(y.id)) ? 1 : 0) - (pt.has(Number(x.id)) ? 1 : 0));
  const seenBook = new Set(); // o catálogo repete livros: mesmo título e autor aparece uma vez só
  return relevant(q, good, pt).flatMap(x => {
    const base = { title: x.title, author: (x.author_names || [])[0], pages: x.pages, year: x.release_year ? String(x.release_year) : '', genre: (x.genres || [])[0] || '', genres: (x.genres || []).slice(0, 8), cover: x.image?.url };
    const eds = (pt.get(Number(x.id)) || []).sort((a, b) => brFirst(a) - brFirst(b));
    const first = book(base, eds[0]), id = words(`${first.title} ${first.author}`).join(' ');
    if (seenBook.size > 9 || seenBook.has(id)) return [];
    seenBook.add(id);
    if (!all || eds.length < 2) return [first];
    // Uma linha por edição diferente (páginas ou editora), até 4 por livro.
    const seen = new Set();
    return eds.filter(e => { const k = `${e.pages || 0}|${e.publisher?.name || ''}`; return !seen.has(k) && seen.add(k); }).slice(0, 4).map(e => book(base, e));
  });
}
// Várias buscas num pedido só: uma consulta por nome, mais uma para todos os ISBNs e outra para todas as edições em português.
async function lookup(token, qs, all) {
  const per = qs.length > 1 ? 10 : 25; // a pessoa buscando: olha mais fundo no catálogo; importação (várias buscas): só o começo
  const isbns = qs.map(q => q.replace(/[-\s]/g, '')).map(i => /^(97[89])?\d{9}[\dX]$/i.test(i) ? i.toUpperCase() : ''), codes = isbns.filter(Boolean);
  const names = qs.map((q, n) => n).filter(n => !isbns[n]), defs = names.map(n => `$q${n}: String!`), fields = names.map(n => `r${n}: search(query: $q${n}, query_type: "Book", per_page: ${per}, page: 1) { results }`);
  if (codes.length) {
    defs.push('$codes: [String!]');
    fields.push(`byIsbn: editions(where: {_or: [{isbn_13: {_in: $codes}}, {isbn_10: {_in: $codes}}]}) { ${ED} book { title pages contributions(limit: 1) { author { name } } } }`);
  }
  const d = await hc(token, `query(${defs.join(', ')}) { ${fields.join(' ')} }`, { ...Object.fromEntries(names.map(n => [`q${n}`, qs[n]])), ...(codes.length ? { codes } : {}) });
  const docsOf = r => (r?.results?.hits || []).map(h => h.document).filter(x => x?.id);
  const docs = qs.map((_, n) => isbns[n] ? [] : docsOf(d[`r${n}`]));
  // Buscou um autor: mais uma consulta, com os livros mais lidos dele na frente. Se falhar, fica a primeira.
  if (qs.length === 1 && words(qs[0]).length > 1 && docs[0].some(x => (x.author_names || []).some(a => same(words(a), words(qs[0]))))) {
    const top = await hc(token, 'query($q: String!) { r: search(query: $q, query_type: "Book", per_page: 25, page: 1, sort: "users_count:desc") { results } }', { q: qs[0] }).then(x => docsOf(x.r), () => []);
    const ids = new Set(top.map(x => x.id));
    docs[0] = [...top, ...docs[0].filter(x => !ids.has(x.id))];
  }
  const ids = [...new Set(docs.flat().map(x => Number(x.id)))], pt = new Map();
  if (ids.length) {
    // O id desempata edições com o mesmo número de leitores; sem ele a ordem muda de uma consulta para outra.
    const p = await hc(token, `query($ids: [Int!]) { editions(where: {book_id: {_in: $ids}, language: {language: {_in: ["Portuguese", "Portuguese (BR)"]}}}, order_by: [{users_count: desc_nulls_last}, {id: desc}]) { book_id ${ED} } }`, { ids });
    for (const e of p.editions || []) (pt.get(e.book_id) || pt.set(e.book_id, []).get(e.book_id)).push(e);
  }
  return qs.map((_, n) => isbns[n] ? (d.byIsbn || []).filter(e => [e.isbn_13, e.isbn_10].includes(isbns[n])).slice(0, 1).map(e => book({ title: e.book?.title, pages: e.book?.pages, author: e.book?.contributions?.[0]?.author?.name }, e)) : pick(qs[n], docs[n], pt, all));
}

// O nosso catálogo para uma busca: {books, done}. done = já é a resposta inteira (ISBN que temos, ou importação que achou o título com o autor).
const plain = t => words(String(t || '').replace(/\s*\([^)]*\)/g, '').replace(/ - .*$/, '')).join(' ');
const idOf = b => `${plain(b.title)}|${words(String(b.author || '').split(/, | e /)[0]).join(' ')}`;
// "Harry Potter: o livro de receitas" só cita "Harry Potter": título inteiro ou autor igual vale 3; só o começo, antes dos dois-pontos, vale 2.
const level = (q, b) => {
  const by = b.author.split(/, | e /), n = fit(q, [b.title], [], by, []), ask = words(q);
  return n === 3 && plain(b.title) !== ask.join(' ') && !by.some(a => same(words(a), ask)) ? 2 : n;
};
// Edição especial de um livro: na busca comum, a normal vem no lugar dela.
const SPECIAL = /\bedicao\b.*\b(colecionador|luxo|especial|comemorativa|ilustrada|limitada)\b|\bcapa dura\b/;
const special = b => SPECIAL.test(b.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
async function ours(env, q, many, all, origin) {
  const code = q.replace(/[-\s]/g, '');
  if (/^(97[89])?\d{9}[\dX]$/i.test(code)) { const b = (await byIsbn(env, [code], origin)).get(isbn13(code)); return { books: b ? [b] : [], exact: 1, done: !!b }; }
  const seen = new Set(), rows = (await byName(env, q, origin)).map(b => ({ b, n: level(q, b) })).filter(x => x.n > 1)
    .sort((x, y) => y.n - x.n || !!y.b.coverUrl - !!x.b.coverUrl || special(x.b) - special(y.b) || (y.n > 2 ? y.b.year.localeCompare(x.b.year) : 0)); // edição mais nova antes, só entre títulos iguais
  // Trocar edição (all): cada ISBN é uma edição, mesmo com as mesmas páginas e editora.
  const books = rows.filter(({ b }) => { const k = idOf(b) + (all ? `|${b.isbn13 || `${b.pages}|${b.publisher}`}` : ''); return !seen.has(k) && seen.add(k); }).slice(0, 12).map(x => x.b);
  return { books, exact: books.filter(b => rows.some(x => x.b === b && x.n > 2)).length, done: many && rows[0]?.n === 4 && !!books[0].isbn13 };
}
// Os nossos de nome exato na frente; depois a ordem do Hardcover, trocando pelo nosso o livro que também temos; no fim, os nossos que só citam a busca ("Harry Potter: o livro de receitas").
function merge({ books: own, exact = 0 }, more, all) {
  const out = own.slice(0, exact), rest = own.slice(exact), same = (a, b) => (b.isbns || []).some(i => a.isbns.includes(i)) || (!all && idOf(a) === idOf(b));
  for (const b of more) {
    if (out.some(o => o.source === 'RetroBook' && same(o, b))) continue;
    const at = rest.findIndex(o => same(o, b)); out.push(at < 0 ? b : rest.splice(at, 1)[0]);
  }
  return [...out, ...rest];
}

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams, qs = params.getAll('q').map(q => q.trim().slice(0, 120)).slice(0, MAX);
  const all = params.get('ed') === '1'; // ed=1: cada edição em português vira um resultado (para escolher pela quantidade de páginas)
  const token = (env.HARDCOVER_TOKEN || '').trim();
  const keyOf = q => new Request(`https://retrobook.cache/search-v8${all ? '-ed' : ''}/${encodeURIComponent(q.toLowerCase())}`);
  const mine = await Promise.all(qs.map(q => ours(env, q, qs.length > 1, all, new URL(request.url).origin)));
  const lists = await Promise.all(qs.map(async (q, n) => q.length < 2 || !token || mine[n].done ? [] : (await (await caches.default.match(keyOf(q)))?.json())?.books));
  const todo = qs.map((_, n) => n).filter(n => !lists[n]);
  let failed = false;
  if (todo.length) {
    try {
      const found = await lookup(token, todo.map(n => qs[n]), all);
      await Promise.all(todo.map((n, k) => {
        lists[n] = found[k];
        return found[k].length && caches.default.put(keyOf(qs[n]), Response.json({ books: found[k] }, { headers: { 'Cache-Control': 'public, max-age=604800' } }));
      }));
    } catch { failed = true; } // sem cache: tenta de novo na próxima busca
  }
  lists.forEach((l, n) => { lists[n] = merge(mine[n], l || [], all); });
  const body = qs.length > 1 ? { lists } : { books: lists[0] || [] };
  return Response.json(failed ? { ...body, error: 'hardcover' } : body, failed || !qs.length ? {} : { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
