// GET /api/sagas?ids=1,2,3 -> {sagas: {id: {name, vols: [{pos, title, alt, cover}]}}}: todos os volumes de cada saga, no catálogo do Hardcover.
// Serve para a aba Sagas lidas mostrar, bloqueados, os volumes que a pessoa ainda não leu. Título e capa da edição em português quando existe.
// Cada saga fica 30 dias em cache; uma saga nova gasta 2 consultas das 5.000 do dia do plano grátis. Sem chave ou com erro, volta vazio.
const API = 'https://api.hardcover.app/v1/graphql', MAX = 30;
const cacheKey = id => new Request(`https://retrobook.cache/hardcover-saga-v1/${id}`);
const SERIES = `query($ids: [Int!]) {
  series(where: {id: {_in: $ids}}) {
    id name
    book_series(where: {compilation: {_eq: false}, position: {_gt: 0}, book: {canonical_id: {_is_null: true}}}, order_by: {position: asc}) {
      position book { id title users_count image { url } }
    }
  }
}`;
const PT = `query($ids: [Int!]) {
  editions(where: {book_id: {_in: $ids}, language: {language: {_eq: "Portuguese"}}}, order_by: {users_count: desc_nulls_last}) {
    book_id title isbn_13 image { url }
  }
}`;
const brFirst = e => (/^97(885|865)/.test(e.isbn_13 || '') ? 0 : 1) + (e.image?.url ? 0 : 0.5);

async function hc(token, query, variables) {
  const r = await fetch(API, {
    method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'RetroBook (volumes das sagas)', authorization: /^bearer /i.test(token) ? token : `Bearer ${token}` },
    body: JSON.stringify({ query, variables }),
  });
  const d = r.ok ? await r.json() : null;
  if (!d?.data) throw new Error('hardcover');
  return d.data;
}

export async function onRequestGet({ request, env }) {
  const ids = [...new Set((new URL(request.url).searchParams.get('ids') || '').split(',').map(Number).filter(n => Number.isInteger(n) && n > 0))].slice(0, MAX);
  const out = {}, todo = [], cache = caches.default;
  for (const id of ids) {
    const hit = await cache.match(cacheKey(id));
    if (hit) out[id] = await hit.json(); else todo.push(id);
  }
  const token = (env.HARDCOVER_TOKEN || '').trim();
  if (token && todo.length) {
    try {
      const { series } = await hc(token, SERIES, { ids: todo });
      // Um livro por volume (o mais lido do catálogo); volume "1.5" (conto extra) fica de fora.
      const picked = new Map();
      for (const s of series || []) {
        const vols = new Map();
        for (const bs of s.book_series || []) {
          const pos = Number(bs.position);
          if (!Number.isInteger(pos) || !bs.book?.id) continue;
          const cur = vols.get(pos);
          if (!cur || (bs.book.users_count || 0) > (cur.users_count || 0)) vols.set(pos, bs.book);
        }
        picked.set(s.id, { name: s.name || '', vols: [...vols.entries()].sort((a, b) => a[0] - b[0]).slice(0, 60) });
      }
      const bookIds = [...picked.values()].flatMap(s => s.vols.map(([, b]) => b.id));
      const pt = new Map();
      if (bookIds.length) {
        const { editions } = await hc(token, PT, { ids: bookIds });
        for (const e of [...(editions || [])].sort((a, b) => brFirst(a) - brFirst(b))) if (!pt.has(e.book_id)) pt.set(e.book_id, e);
      }
      for (const id of todo) {
        const s = picked.get(id);
        const data = s ? { name: s.name, vols: s.vols.map(([pos, b]) => {
          const e = pt.get(b.id);
          return { pos, title: e?.title || b.title || '', alt: e?.title && b.title !== e.title ? b.title : '', cover: e?.image?.url || b.image?.url || '' };
        }) } : { name: '', vols: [] };
        out[id] = data;
        await cache.put(cacheKey(id), new Response(JSON.stringify(data), { headers: { 'Cache-Control': `public, max-age=${data.vols.length ? 2592000 : 86400}` } }));
      }
    } catch { /* limite ou erro do catálogo: volta o que estava em cache e tenta de novo na próxima vez */ }
  }
  return Response.json({ sagas: out }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
