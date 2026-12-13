// GET /api/search?q=... -> livros pelo nome, autor ou ISBN, no catálogo do Hardcover, já na edição em português quando existe
// (edição brasileira primeiro). Fica no servidor porque a chave do Hardcover não pode ir para o navegador.
// Cada busca gasta 2 consultas das 5.000 do dia do plano grátis; o resultado fica 7 dias em cache.
// shortcut: depende só do Hardcover; se ele falhar, o navegador volta para Google Books/Open Library. Somar outra fonte se faltar livro.
const API = 'https://api.hardcover.app/v1/graphql';
const ED = 'title isbn_13 isbn_10 pages release_date image { url } publisher { name } language { language }';

async function hc(token, query, variables) {
  const r = await fetch(API, {
    method: 'POST', signal: AbortSignal.timeout(9000),
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'RetroBook (busca de livros)', authorization: /^bearer /i.test(token) ? token : `Bearer ${token}` },
    body: JSON.stringify({ query, variables }),
  });
  const d = r.ok ? await r.json() : null;
  if (!d?.data) throw new Error('hardcover');
  return d.data;
}
const brFirst = e => (/^97(885|865)/.test(e.isbn_13 || '') ? 0 : 1) + (e.image?.url ? 0 : 0.5); // Brasil antes de Portugal; com capa antes
const book = (b, e) => {
  const isbn13 = e?.isbn_13 || '', isbn10 = e?.isbn_10 || '';
  return {
    title: e?.title || b.title || '', author: b.author || 'Autor Desconhecido', pages: Number(e?.pages || b.pages || 0), genre: b.genre || '',
    year: (e?.release_date || '').slice(0, 4) || b.year || '', publisher: e?.publisher?.name || '',
    isbn13, isbn10, isbns: [isbn13, isbn10].filter(Boolean), coverUrl: e?.image?.url || b.cover || '', source: 'Hardcover',
  };
};

export async function onRequestGet({ request, env }) {
  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 120);
  const all = new URL(request.url).searchParams.get('ed') === '1'; // ed=1: cada edição em português vira um resultado (para escolher pela quantidade de páginas)
  const token = (env.HARDCOVER_TOKEN || '').trim();
  if (q.length < 2 || !token) return Response.json({ books: [] });
  const key = new Request(`https://retrobook.cache/search-v2${all ? '-ed' : ''}/${encodeURIComponent(q.toLowerCase())}`);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  let books = [];
  try {
    const isbn = q.replace(/[-\s]/g, '');
    if (/^(97[89])?\d{9}[\dX]$/i.test(isbn)) {
      const d = await hc(token, `query($i: String!) { editions(where: {_or: [{isbn_13: {_eq: $i}}, {isbn_10: {_eq: $i}}]}, limit: 1) { ${ED} book { title pages contributions(limit: 1) { author { name } } } } }`, { i: isbn.toUpperCase() });
      books = (d.editions || []).map(e => book({ title: e.book?.title, pages: e.book?.pages, author: e.book?.contributions?.[0]?.author?.name }, e));
    } else {
      const s = await hc(token, 'query($q: String!) { search(query: $q, query_type: "Book", per_page: 10, page: 1) { results } }', { q });
      const docs = (s.search?.results?.hits || []).map(h => h.document).filter(x => x?.id);
      const ids = docs.map(x => Number(x.id));
      const pt = new Map();
      if (ids.length) {
        const d = await hc(token, `query($ids: [Int!]) { editions(where: {book_id: {_in: $ids}, language: {language: {_eq: "Portuguese"}}}, order_by: {users_count: desc_nulls_last}) { book_id ${ED} } }`, { ids });
        for (const e of d.editions || []) (pt.get(e.book_id) || pt.set(e.book_id, []).get(e.book_id)).push(e);
      }
      // Edição em português primeiro; descarta registro sem autor e sem capa (costuma ser cópia malfeita do mesmo livro).
      books = docs.filter(x => (x.author_names || []).length || x.image?.url).sort((x, y) => (pt.has(Number(y.id)) ? 1 : 0) - (pt.has(Number(x.id)) ? 1 : 0)).flatMap(x => {
        const base = { title: x.title, author: (x.author_names || [])[0], pages: x.pages, year: x.release_year ? String(x.release_year) : '', genre: (x.genres || [])[0] || '', cover: x.image?.url };
        const eds = (pt.get(Number(x.id)) || []).sort((a, b) => brFirst(a) - brFirst(b));
        if (!all || eds.length < 2) return [book(base, eds[0])];
        // Uma linha por edição diferente (páginas ou editora), até 4 por livro.
        const seen = new Set();
        return eds.filter(e => { const k = `${e.pages || 0}|${e.publisher?.name || ''}`; return !seen.has(k) && seen.add(k); }).slice(0, 4).map(e => book(base, e));
      });
    }
  } catch { return Response.json({ books: [], error: 'hardcover' }); } // sem cache: tenta de novo na próxima busca
  const res = Response.json({ books }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  if (books.length) await caches.default.put(key, new Response(res.clone().body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=604800' } }));
  return res;
}
