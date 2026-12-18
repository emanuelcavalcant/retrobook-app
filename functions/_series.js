// Série de cada livro pelo ISBN (nome, posição do livro nela e quantos livros ela tem), no catálogo do Hardcover (API GraphQL; chave secreta HARDCOVER_TOKEN, escopo read:catalog).
// A chave fica só no servidor (o Hardcover proíbe usá-la no navegador). As respostas de cada pessoa ficam 7 dias num cache só:
// o plano grátis do Cloudflare aceita 50 chamadas (cache e fetch) por pedido, e uma por livro derrubava as estantes grandes.
// Uma consulta com até 100 ISBNs gasta 1 das 5.000 do dia do plano grátis. Sem chave ou com erro, segue sem série.
const API = 'https://api.hardcover.app/v1/graphql', CHUNK = 100, MAX_CALLS = 40, TTL = 604800;
const cacheKey = userId => new Request(`https://retrobook.cache/hardcover-series-v3/${userId}`);
const SERIES = `book_series(where: {compilation: {_eq: false}}, order_by: [{featured: desc_nulls_last}, {position: asc_nulls_last}], limit: 1) { position series { id name primary_books_count
      book_series(where: {compilation: {_eq: false}, book: {canonical_id: {_is_null: true}, users_count: {_gte: 5}}}, order_by: {position: desc_nulls_last}, limit: 1) { position } } }`;
const QUERY = `query($i: [String!]) {
  editions(where: {_or: [{isbn_13: {_in: $i}}, {isbn_10: {_in: $i}}]}) { isbn_13 isbn_10 book { ${SERIES} } }
}`;
const BY_TITLE = `query($i: [String!]) {
  editions(where: {title: {_in: $i}}, order_by: {users_count: desc_nulls_last}, limit: 2000) { title book { contributions { author { name } } ${SERIES} } }
}`;

// O total é o número do último volume (conta os já anunciados); a contagem pronta do catálogo às vezes erra e só vale sem ele.
const seriesOf = bs => bs?.series?.name ? { name: bs.series.name, id: bs.series.id, pos: bs.position || 0, total: Math.floor(bs.series.book_series?.[0]?.position || 0) || bs.series.primary_books_count || 0 } : { name: '' };

// Pergunta ao catálogo o que ainda não está no cache da pessoa. read(editions, chaves do lote) -> Map(chave -> série); send(chaves) -> o que vai na consulta.
async function lookup(env, userId, keys, query, read, { send = x => x, calls = MAX_CALLS } = {}) {
  const cache = caches.default, hit = await cache.match(cacheKey(userId));
  const { at, known } = hit ? await hit.json() : { at: Date.now(), known: [] };
  const out = new Map(known), todo = [...new Set(keys.filter(Boolean))].filter(i => !out.has(i));
  const token = (env.HARDCOVER_TOKEN || '').trim();
  if (!token || !todo.length) return out;
  for (let k = 0; k < todo.length && k < CHUNK * calls; k += CHUNK) {
    const part = todo.slice(k, k + CHUNK); let found;
    try {
      const r = await fetch(API, {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'RetroBook (serie dos livros pelo ISBN)', authorization: /^bearer /i.test(token) ? token : `Bearer ${token}` },
        body: JSON.stringify({ query, variables: { i: send(part) } }),
      });
      if (!r.ok) break; // limite ou chave vencida: tenta de novo numa próxima vez (sem guardar "não achou")
      const d = await r.json();
      if (d.errors || !d.data) break;
      found = read(d.data.editions || [], part);
    } catch { break; }
    for (const i of part) out.set(i, found.get(i) || { name: '' });
  }
  const left = TTL - Math.floor((Date.now() - at) / 1000); // conta do primeiro dia: livro sem saga volta a ser procurado toda semana
  if (left > 0) await cache.put(cacheKey(userId), new Response(JSON.stringify({ at, known: [...out] }), { headers: { 'Cache-Control': `public, max-age=${left}` } }));
  return out;
}

// isbns -> Map(isbn -> {name, id, pos, total}; name '' se não tiver série)
export const seriesByIsbn = (env, isbns, userId) => lookup(env, userId, isbns, QUERY, editions => {
  const found = new Map();
  for (const e of editions) {
    const s = seriesOf(e.book?.book_series?.[0]);
    for (const i of [e.isbn_13, e.isbn_10]) if (i && (s.name || !found.has(i))) found.set(i, s);
  }
  return found;
});

// Livro sem ISBN, ou com um ISBN que o catálogo não tem (comum em mangá e HQ brasileiros): procura pelo título de alguma edição, do mesmo autor.
const names = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1);
const sameAuthor = (a, b) => { const [x, y] = [names(a), names(b)].sort((p, q) => p.length - q.length); return x.length > 0 && x.every(w => y.includes(w)); }; // "Oda Eiichiro" = "Eiichiro Oda"
const titleKey = b => `t:${b.title}|${b.author}`, titlesOf = key => { const t = key.slice(2, key.lastIndexOf('|')); return [t, t.replace(/\s*\([^)]*\)\s*$/, '')].filter(Boolean); };
export async function seriesOfBooks(env, books, userId) {
  const byIsbn = await seriesByIsbn(env, books.map(b => b.isbn), userId), rest = books.filter(b => !byIsbn.get(b.isbn)?.name && b.author && b.author !== 'Autor Desconhecido');
  const byTitle = rest.length ? await lookup(env, userId, rest.map(titleKey), BY_TITLE, (editions, part) => new Map(part.flatMap(key => {
    const ts = titlesOf(key), author = key.slice(key.lastIndexOf('|') + 1);
    const hit = editions.find(e => ts.includes(e.title) && e.book?.book_series?.[0]?.series?.name && (e.book.contributions || []).some(c => sameAuthor(c.author?.name, author)));
    return hit ? [[key, seriesOf(hit.book.book_series[0])]] : [];
  })), { send: part => [...new Set(part.flatMap(titlesOf))], calls: 4 }) : new Map(); // 4: cabe no limite de chamadas por pedido, junto com as do ISBN
  return b => [byIsbn.get(b.isbn), byTitle.get(titleKey(b))].find(s => s?.name);
}
