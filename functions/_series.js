// Série de cada livro pelo ISBN, no catálogo do Hardcover (API GraphQL; chave secreta HARDCOVER_TOKEN, escopo read:catalog).
// A chave fica só no servidor (o Hardcover proíbe usá-la no navegador). Cada ISBN fica em cache: 30 dias (achou) ou 7 (não achou).
// Uma consulta com até 100 ISBNs gasta 1 das 5.000 do dia do plano grátis. Sem chave ou com erro, segue sem série.
const API = 'https://api.hardcover.app/v1/graphql', CHUNK = 100;
const cacheKey = isbn => new Request(`https://retrobook.cache/hardcover-series/${isbn}`);
const QUERY = `query($i: [String!]) {
  editions(where: {_or: [{isbn_13: {_in: $i}}, {isbn_10: {_in: $i}}]}) {
    isbn_13 isbn_10
    book { book_series(where: {compilation: {_eq: false}}, order_by: {position: asc_nulls_last}, limit: 1) { position series { name } } }
  }
}`;

// isbns -> Map(isbn -> nome da série, '' se não tiver)
export async function seriesByIsbn(env, isbns) {
  const out = new Map(), todo = [];
  const cache = caches.default;
  for (const i of [...new Set(isbns.filter(Boolean))]) {
    const hit = await cache.match(cacheKey(i));
    if (hit) out.set(i, (await hit.json()).name || ''); else todo.push(i);
  }
  const token = (env.HARDCOVER_TOKEN || '').trim();
  if (!token || !todo.length) return out;
  for (let k = 0; k < todo.length; k += CHUNK) {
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
        const name = e.book?.book_series?.[0]?.series?.name || '';
        for (const i of [e.isbn_13, e.isbn_10]) if (i && (name || !found.has(i))) found.set(i, name);
      }
    } catch { break; }
    for (const i of part) {
      const name = found.get(i) || '';
      out.set(i, name);
      await cache.put(cacheKey(i), new Response(JSON.stringify({ name }), { headers: { 'Cache-Control': `public, max-age=${name ? 2592000 : 604800}` } }));
    }
  }
  return out;
}
