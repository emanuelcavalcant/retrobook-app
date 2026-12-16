// Série de cada livro pelo ISBN (nome, posição do livro nela e quantos livros ela tem), no catálogo do Hardcover (API GraphQL; chave secreta HARDCOVER_TOKEN, escopo read:catalog).
// A chave fica só no servidor (o Hardcover proíbe usá-la no navegador). As respostas de cada pessoa ficam 7 dias num cache só:
// o plano grátis do Cloudflare aceita 50 chamadas (cache e fetch) por pedido, e uma por livro derrubava as estantes grandes.
// Uma consulta com até 100 ISBNs gasta 1 das 5.000 do dia do plano grátis. Sem chave ou com erro, segue sem série.
const API = 'https://api.hardcover.app/v1/graphql', CHUNK = 100, MAX_CALLS = 40, TTL = 604800;
const cacheKey = userId => new Request(`https://retrobook.cache/hardcover-series-v3/${userId}`);
const QUERY = `query($i: [String!]) {
  editions(where: {_or: [{isbn_13: {_in: $i}}, {isbn_10: {_in: $i}}]}) {
    isbn_13 isbn_10
    book { book_series(where: {compilation: {_eq: false}}, order_by: [{featured: desc_nulls_last}, {position: asc_nulls_last}], limit: 1) { position series { id name primary_books_count
      book_series(where: {compilation: {_eq: false}, book: {canonical_id: {_is_null: true}, users_count: {_gte: 5}}}, order_by: {position: desc_nulls_last}, limit: 1) { position } } } }
  }
}`;

// O total é o número do último volume (conta os já anunciados); a contagem pronta do catálogo às vezes erra e só vale sem ele.
const seriesOf = bs => bs?.series?.name ? { name: bs.series.name, id: bs.series.id, pos: bs.position || 0, total: Math.floor(bs.series.book_series?.[0]?.position || 0) || bs.series.primary_books_count || 0 } : { name: '' };

// isbns -> Map(isbn -> {name, id, pos, total}; name '' se não tiver série)
export async function seriesByIsbn(env, isbns, userId) {
  const cache = caches.default, hit = await cache.match(cacheKey(userId));
  const { at, known } = hit ? await hit.json() : { at: Date.now(), known: [] };
  const out = new Map(known), todo = [...new Set(isbns.filter(Boolean))].filter(i => !out.has(i));
  const token = (env.HARDCOVER_TOKEN || '').trim();
  if (!token || !todo.length) return out;
  for (let k = 0; k < todo.length && k < CHUNK * MAX_CALLS; k += CHUNK) {
    const part = todo.slice(k, k + CHUNK), found = new Map();
    try {
      const r = await fetch(API, {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'RetroBook (serie dos livros pelo ISBN)', authorization: /^bearer /i.test(token) ? token : `Bearer ${token}` },
        body: JSON.stringify({ query: QUERY, variables: { i: part } }),
      });
      if (!r.ok) break; // limite ou chave vencida: tenta de novo numa próxima vez (sem guardar "não achou")
      const d = await r.json();
      if (d.errors || !d.data) break;
      for (const e of d.data.editions || []) {
        const s = seriesOf(e.book?.book_series?.[0]);
        for (const i of [e.isbn_13, e.isbn_10]) if (i && (s.name || !found.has(i))) found.set(i, s);
      }
    } catch { break; }
    for (const i of part) out.set(i, found.get(i) || { name: '' });
  }
  const left = TTL - Math.floor((Date.now() - at) / 1000); // conta do primeiro dia: livro sem saga volta a ser procurado toda semana
  if (left > 0) await cache.put(cacheKey(userId), new Response(JSON.stringify({ at, known: [...out] }), { headers: { 'Cache-Control': `public, max-age=${left}` } }));
  return out;
}
