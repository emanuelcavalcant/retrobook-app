// O nosso catálogo de livros (db/catalogo.sql). No route: this file exports no onRequest handler.
// Sem o banco ligado (binding CATALOG) ou com erro nele, tudo devolve vazio e o site segue com as outras fontes.
const flat = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const tight = s => flat(s).replace(/[^a-z0-9]/g, '');
const people = s => String(s || '').replace(/\s*\(orgs?\.\)/g, '').split(/, | e /).map(x => x.trim()).filter(Boolean);
// Autor de verdade ou não. "Vários autores" e "Autor desconhecido" aparecem no livro, mas não contam como pessoa em lugar nenhum. A mesma lista está em rbAuthorOf (app-1.js), para as telas.
const NOBODY = /^(|na|varios|varias|(varios|varias|diversos|diversas)autor[ea]s|(autora?)?desconhecid[oa]|anonim[oa]|various|variousauthors|unknown|unknownauthor)$/;
export const isPerson = name => !NOBODY.test(tight(name));

// ISBN com 10 ou 13 números -> sempre 13. Outra coisa: ''.
export function isbn13(v) {
  const s = String(v || '').replace(/[^0-9X]/gi, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(s)) return s;
  if (!/^\d{9}[\dX]$/.test(s)) return '';
  const b = '978' + s.slice(0, 9);
  return b + (10 - [...b].reduce((n, c, i) => n + c * (i % 2 ? 3 : 1), 0) % 10) % 10;
}
// O autor que vale para um livro com o nosso mesmo ISBN: a nossa grafia, sem acrescentar coautor a quem já tem o autor certo (senão "mais lidos por autor" separaria a mesma pessoa).
export function rightAuthor(theirs, ours) {
  if (!isPerson(ours)) return !isPerson(theirs) && /^varios/.test(tight(ours)) ? ours : theirs || '';
  if (!isPerson(theirs) || tight(theirs) === tight(ours)) return ours;
  const mine = people(ours), list = people(theirs), parts = s => flat(s).split(/[^a-z0-9]+/).filter(Boolean);
  const who = n => mine.find(m => tight(m) === tight(n)) || mine.find(m => parts(m).at(-1)?.slice(0, 5) === parts(n).at(-1)?.slice(0, 5) && parts(m)[0]?.[0] === parts(n)[0]?.[0]); // Dostoevsky e Dostoiévski
  const found = list.map(who);
  return found.every(Boolean) ? [...new Set(found)].join(', ') : theirs; // outra pessoa: fica o que está; só a revisão das estantes mostra a diferença
}
// O gênero que representa o livro: faixa de idade e "Ficção Contemporânea" só quando não há outro mais claro.
const LOOSE = new Set(['Infantil', 'Infantojuvenil', 'Jovem Adulto', 'Ficção Contemporânea', 'Não Ficção']);
const mainGenre = list => list.find(g => !LOOSE.has(g)) || list[0] || '';
// Endereço completo no ar (as estantes só guardam capa https); no teste local, http, vai o caminho curto.
const shape = (r, origin) => {
  const genres = r.genres.split('|').filter(Boolean);
  return { title: r.title, author: r.author || 'Autor Desconhecido', pages: r.pages, genre: mainGenre(genres), genres, year: r.year, publisher: r.publisher, isbn13: r.isbn || '', isbn10: '', isbns: r.isbn ? [r.isbn] : [],
    coverUrl: r.cover?.startsWith('https://') ? r.cover : r.cover ? `${origin.startsWith('https:') ? origin : ''}/api/capa?c=${encodeURIComponent(r.cover)}` : '', source: 'RetroBook' };
};
const all = async (env, sql, ...args) => {
  if (!env.CATALOG) return [];
  try { return (await env.CATALOG.prepare(sql).bind(...args).all()).results; } catch (e) { console.error('catalogo', e.message); return []; }
};
// Vários ISBNs numa consulta só -> Map(isbn13 -> livro).
export async function byIsbn(env, isbns, origin) {
  const list = [...new Set(isbns.map(isbn13).filter(Boolean))];
  if (!list.length) return new Map();
  return new Map((await all(env, 'SELECT * FROM books WHERE isbn IN (SELECT value FROM json_each(?))', JSON.stringify(list))).map(r => [r.isbn, shape(r, origin)]));
}
// Os dados dos livros da estante para tudo que faz conta (estatísticas, conquistas, retrospectiva, sorteio): primeiro o nosso catálogo, depois o que veio de fora. É o único lugar dessa regra.
// Gênero: pelo ISBN ou, em outra edição, pelo título e autor; o que a pessoa escreveu (ownGenre) fica. Páginas: só as que faltam e só com o mesmo ISBN, porque mudam com a edição e a pessoa pode ter corrigido. ours: o gênero é nosso.
// Tudo entra na leitura e nada é regravado: mudou no catálogo, muda para todo mundo.
export async function withCatalog(env, books) {
  const bare = t => String(t || '').replace(/\s*\([^)]*\)/g, '').trim(), last = a => flat(people(a)[0]).split(/[^a-z0-9]+/).filter(Boolean).at(-1) || '';
  const ask = books.filter(b => !b.ownGenre || !b.pages); if (!ask.length) return books;
  const codes = await byIsbn(env, ask.map(b => b.isbn), ''), names = [...new Set(ask.filter(b => !codes.has(isbn13(b.isbn)) && last(b.author)).map(b => bare(b.title)).filter(Boolean))], titles = new Map();
  // "A rainha do nada (Vol. 3 …)" também é "A rainha do nada": do " (" até o " )" no índice books_title.
  const rows = names.length ? await all(env, `WITH q AS MATERIALIZED (SELECT value AS t FROM json_each(?1)) SELECT b.title, b.author, b.genres FROM q CROSS JOIN books b ON b.title = q.t COLLATE NOCASE
    UNION ALL SELECT b.title, b.author, b.genres FROM q CROSS JOIN books b ON b.title > (q.t || ' (') COLLATE NOCASE AND b.title < (q.t || ' )') COLLATE NOCASE`, JSON.stringify(names)) : [];
  for (const r of rows) { const k = `${tight(bare(r.title))}|${last(r.author)}`, g = mainGenre(r.genres.split('|').filter(Boolean)); if (g && !titles.has(k)) titles.set(k, g); }
  return books.map(b => {
    const c = codes.get(isbn13(b.isbn)), genre = !b.ownGenre && (c?.genre || titles.get(`${tight(bare(b.title))}|${last(b.author)}`)), pages = !b.pages && c?.pages;
    return genre || pages ? { ...b, ...(genre && { genre, ours: true }), ...(pages && { pages }) } : b;
  });
}
// O nosso livro para cada livro de fora: list = [{isbns, titles, author}] -> [livro ou undefined], na mesma ordem. Primeiro o mesmo ISBN; sem ele, o mesmo título com o mesmo sobrenome. Só os que têm capa.
export async function oursFor(env, list, origin) {
  const bare = t => String(t || '').replace(/\s*\([^)]*\)/g, '').trim(), last = a => flat(people(a)[0]).split(/[^a-z0-9]+/).filter(Boolean).at(-1) || '', name = (t, a) => `${tight(bare(t))}|${last(a)}`;
  const names = [...new Set(list.flatMap(b => b.titles).map(bare).filter(Boolean))], named = new Map();
  const [codes, rows] = await Promise.all([byIsbn(env, list.flatMap(b => b.isbns), origin), names.length ? all(env, "SELECT b.* FROM json_each(?) q CROSS JOIN books b ON b.title = q.value COLLATE NOCASE WHERE b.cover <> '' ORDER BY b.id", JSON.stringify(names)) : []]);
  for (const r of rows) if (!named.has(name(r.title, r.author))) named.set(name(r.title, r.author), shape(r, origin));
  return list.map(b => b.isbns.map(i => codes.get(isbn13(i))).find(x => x?.coverUrl) || (last(b.author) ? b.titles.map(t => named.get(name(t, b.author))).find(Boolean) : undefined));
}
// A nossa capa para cada livro que está sem: list = [{isbn, title, author}] -> [endereço ou ''], na mesma ordem. Primeiro o mesmo ISBN; sem ele, outra edição do mesmo título e autor.
// Capa de outro volume é pior que nenhuma: número diferente no nome não serve, nem quadrinhos ou adaptação de um livro que não diz ser isso.
const OTHER_WORK = /quadrinhos|graphic novel|\bhq\b|manga\b|adapta|\bbox\b|colorir/;
export async function coversFor(env, list, origin) {
  const bare = t => String(t || '').replace(/\s*\([^)]*\)/g, '').trim(), last = a => flat(people(a)[0]).split(/[^a-z0-9]+/).filter(Boolean).at(-1) || '', words = t => flat(bare(t)).split(/[^a-z0-9]+/).filter(Boolean).join(' ');
  const nums = t => (String(t || '').match(/\d+/g) || []).map(Number), codes = await byIsbn(env, list.map(b => b.isbn), origin), rows = [];
  const names = [...new Set(list.filter(b => !codes.get(isbn13(b.isbn))?.coverUrl && last(b.author)).map(b => words(b.title)).filter(Boolean))];
  for (let i = 0; i < names.length; i += 50) rows.push(...await all(env, "SELECT b.* FROM books_fts f JOIN books b ON b.id = f.rowid WHERE books_fts MATCH ? AND b.cover <> ''", names.slice(i, i + 50).map(n => `(title : ^ "${n}")`).join(' OR ')));
  const named = new Map(); for (const r of rows) { const k = `${tight(bare(r.title))}|${last(r.author)}`; named.set(k, [...(named.get(k) || []), r]); }
  return list.map(b => {
    const own = codes.get(isbn13(b.isbn))?.coverUrl; if (own) return own;
    const mine = nums(b.title), vol = r => [...nums(r.title), ...nums(r.volume)], plain = r => (tight(r.title) === tight(b.title) ? 0 : 2) + (r.title.includes('(') ? 1 : 0) + (/Infant|Quadrinhos|Mangá/.test(r.genres) ? 4 : 0); // a edição adulta antes da infantil e da em quadrinhos
    let hits = (last(b.author) && named.get(`${tight(bare(b.title))}|${last(b.author)}`) || []).filter(r => (!OTHER_WORK.test(flat(`${r.title} ${r.publisher}`)) || OTHER_WORK.test(flat(b.title))) && (!mine.length || !vol(r).length || vol(r).some(n => mine.includes(n))));
    if (!mine.length && new Set(hits.map(r => vol(r).join())).size > 1) hits = hits.filter(r => !vol(r).length); // o nome serve para vários volumes e a pessoa não disse qual
    const r = hits.sort((x, y) => plain(x) - plain(y) || x.id - y.id)[0];
    return r ? shape(r, origin).coverUrl : '';
  });
}
// Põe a nossa capa só nos livros sem nenhuma. field: onde a capa fica. Nada é regravado.
export async function fillCovers(env, books, origin, field = 'cover') {
  const bald = books.filter(b => !b[field] && b.title); if (!bald.length) return books;
  (await coversFor(env, bald, origin)).forEach((c, i) => { if (c) bald[i][field] = c; });
  return books;
}
// País de cada autor que temos: {nome como veio: país}. Com vários autores, vale o primeiro.
export async function countriesOf(env, names) {
  const key = n => tight(people(n)[0]), rows = await all(env, 'SELECT key, country FROM authors WHERE key IN (SELECT value FROM json_each(?))', JSON.stringify([...new Set(names.map(key).filter(Boolean))]));
  const at = new Map(rows.map(r => [r.key, r.country])); return Object.fromEntries(names.filter(n => at.has(key(n))).map(n => [n, at.get(key(n))]));
}
// Busca por nome e autor. A última palavra pode estar pela metade.
export async function byName(env, q, origin, limit = 60) {
  const w = flat(q).split(/[^a-z0-9]+/).filter(Boolean).slice(0, 14); if (w.join('').length < 2) return [];
  const match = w.map((x, i) => `"${x}"${i === w.length - 1 && x.length > 2 ? '*' : ''}`).join(' ');
  return (await all(env, 'SELECT b.* FROM books_fts f JOIN books b ON b.id = f.rowid WHERE books_fts MATCH ? ORDER BY f.rank LIMIT ?', match, limit)).map(r => shape(r, origin));
}
// O catálogo inteiro para o painel do dono, 50 por vez, em ordem de título. q: nome, autor ou ISBN (pode estar pela metade). editora: o nome exato. Diferente das buscas do site, um erro no banco aparece.
// shortcut: filtrar por editora lê o catálogo todo; criar um índice em publisher se passar de uns 200 mil livros.
export async function browse(env, { q = '', editora = '', pagina = 1 }) {
  const code = q.replace(/[-\s]/g, '').toUpperCase(), where = [], args = [];
  if (/^(97[89]\d{1,10}|\d{9}[\dX])$/.test(code)) { where.push('b.isbn LIKE ?'); args.push(`${/^97[89]/.test(code) ? code : isbn13(code)}%`); } // "1984" é nome de livro, não ISBN
  const isCode = where.length > 0, w = isCode ? [] : flat(q).split(/[^a-z0-9]+/).filter(Boolean).slice(0, 14);
  if (q.trim() && !isCode && !w.length) return { total: 0, livros: [] };
  if (w.length) { where.push('b.id IN (SELECT rowid FROM books_fts WHERE books_fts MATCH ?)'); args.push(w.map(x => `"${x}"*`).join(' ')); }
  if (editora) { where.push('b.publisher = ?'); args.push(editora); }
  const from = `FROM books b ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`;
  const [n, rows] = await env.CATALOG.batch([env.CATALOG.prepare(`SELECT COUNT(*) AS n ${from}`).bind(...args),
    env.CATALOG.prepare(`SELECT b.* ${from} ORDER BY b.title COLLATE NOCASE, b.id LIMIT 50 OFFSET ?`).bind(...args, (pagina - 1) * 50)]);
  return { total: n.results[0].n, livros: rows.results.map(r => ({ isbn: r.isbn || '', titulo: r.title, autor: r.author, editora: r.publisher, paginas: r.pages, generos: r.genres.split('|').filter(Boolean), saga: r.saga, volume: r.volume, capa: r.cover })) };
}
export const publishers = async env => (await env.CATALOG.prepare('SELECT publisher AS nome, COUNT(*) AS n FROM books GROUP BY publisher ORDER BY publisher COLLATE NOCASE').all()).results;
// Editora de um livro: pelo ISBN; sem ISBN, pelo nome e autor, e só se todas as edições que temos são da mesma editora.
export async function publisherOf(env, { isbn, title, author }) {
  if (isbn13(isbn)) return (await byIsbn(env, [isbn], '')).get(isbn13(isbn))?.publisher || '';
  const bare = s => tight(String(s || '').replace(/\s*\([^)]*\)/g, '')), first = people(author)[0] || '';
  if (!bare(title) || !isPerson(first)) return '';
  const same = (await byName(env, `${String(title).replace(/\s*\([^)]*\)/g, '')} ${first}`, '')).filter(b => bare(b.title) === bare(title)), pubs = new Set(same.map(b => b.publisher));
  return pubs.size === 1 ? [...pubs][0] : '';
}
