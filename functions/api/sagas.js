// GET /api/sagas?ids=1,2,3&n=The Folk of the Air|O Povo do Ar -> {sagas: {id: {name, vols: [{pos, title, alt, cover, author, pages}]}}, byName: {n: id}}
// Todos os volumes de cada saga, no catálogo do Hardcover. `n` serve para a saga que só tem o nome (veio da série do CSV, sem número do catálogo):
// procura pelo nome (cada nome separado por | é uma tentativa, na ordem) e devolve o número achado em byName.
// `i=isbn,isbn` (com login): a saga de cada ISBN, em byIsbn {isbn: {id, name, pos, total}}; serve para os livros de Meus livros, que não têm saga salva.
// Serve para a aba Minhas sagas mostrar, bloqueados, os volumes que a pessoa ainda não leu. Título e capa da edição em português quando existe.
// Cada saga fica 30 dias em cache; uma saga nova gasta 2 consultas das 5.000 do dia do plano grátis. Sem chave ou com erro, volta vazio.
import { currentUser } from '../_auth.js';
import { seriesByIsbn } from '../_series.js';

const API = 'https://api.hardcover.app/v1/graphql', MAX = 30;
const cacheKey = id => new Request(`https://retrobook.cache/hardcover-saga-v5/${id}`);
const SERIES = `query($ids: [Int!]) {
  series(where: {id: {_in: $ids}}) {
    id name
    book_series(where: {compilation: {_eq: false}, position: {_gt: 0}, book: {canonical_id: {_is_null: true}}}, order_by: {position: asc}) {
      position book { id title pages users_count image { url } contributions(limit: 1) { author { name } } }
    }
  }
}`;
const PT = `query($ids: [Int!]) {
  editions(where: {book_id: {_in: $ids}, language: {language: {_in: ["Portuguese", "Portuguese (BR)"]}}}, order_by: {users_count: desc_nulls_last}) {
    book_id title pages isbn_13 image { url }
  }
}`;
// Todas as edições dos volumes, para achar o livro que a pessoa leu com outro título (edição brasileira com nome diferente,
// ou edição em português que o catálogo não marcou como português). Fica só com as em português, as do Brasil (ISBN 978-85 e 978-65)
// e as sem idioma; o título e o ISBN delas servem para reconhecer o livro lido.
const EDITIONS = `query($ids: [Int!]) {
  editions(where: {book_id: {_in: $ids}}, order_by: {users_count: desc_nulls_last}, limit: 3000) {
    book_id title isbn_13 isbn_10 language { language }
  }
}`;
const isBr = e => /^97(885|865)/.test(e.isbn_13 || '') || /^(85|65)/.test(e.isbn_10 || '');
const SEARCH = 'query($q: String!) { search(query: $q, query_type: "Series", per_page: 5, page: 1) { results } }';
const nameKey = n => new Request(`https://retrobook.cache/hardcover-saga-name-v1/${encodeURIComponent(n.toLowerCase().trim())}`);
const norm = t => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ')} `.replace(/ (the|a|an|o|os|as|series|serie|saga|trilogy|trilogia) /g, ' ').replace(/\s+/g, ' ').trim();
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

// Procura a saga pelo nome; aceita só uma saga de verdade (2 volumes ou mais) cujo nome bate com o procurado.
async function findByName(token, cache, names) {
  for (const n of names) {
    const hit = await cache.match(nameKey(n));
    if (hit) { const { id } = await hit.json(); if (id) return id; continue; }
    const { search } = await hc(token, SEARCH, { q: n });
    const r = typeof search?.results === 'string' ? JSON.parse(search.results) : search?.results;
    const doc = (r?.hits || []).map(h => h.document || {}).find(d => (d.primary_books_count || d.books_count || 0) > 1 && norm(d.name) && (norm(d.name) === norm(n) || norm(d.name).includes(norm(n)) || norm(n).includes(norm(d.name))));
    const id = Number(doc?.id) || 0;
    await cache.put(nameKey(n), new Response(JSON.stringify({ id }), { headers: { 'Cache-Control': `public, max-age=${id ? 2592000 : 86400}` } }));
    if (id) return id;
  }
  return 0;
}

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams, token = (env.HARDCOVER_TOKEN || '').trim(), cache = caches.default;
  const ids = [...new Set((params.get('ids') || '').split(',').map(Number).filter(n => Number.isInteger(n) && n > 0))];
  const byName = {}, byIsbn = {};
  let failed = false;
  const isbns = [...new Set((params.get('i') || '').split(',').map(x => x.replace(/[^0-9X]/gi, '').toUpperCase()).filter(x => /^(\d{9}[\dX]|\d{13})$/.test(x)))].slice(0, 60);
  if (isbns.length) {
    const user = await currentUser(env, request);
    if (!user) return Response.json({ sagas: {}, byName, byIsbn, error: 'login' }, { headers: { 'Cache-Control': 'no-store' } });
    try { for (const [i, s] of await seriesByIsbn(env, isbns, user.id)) if (s?.name && s.id && isbns.includes(i)) byIsbn[i] = { id: s.id, name: s.name, pos: s.pos || 0, total: s.total || 0 }; }
    catch { failed = true; }
  }
  if (token) for (const n of [...new Set(params.getAll('n'))].slice(0, 15)) {
    try { const id = await findByName(token, cache, n.split('|').map(x => x.trim()).filter(Boolean).slice(0, 3)); byName[n] = id; if (id) ids.push(id); }
    catch { failed = true; }
  }
  const want = [...new Set(ids)].slice(0, MAX);
  const out = {}, todo = [];
  for (const id of want) {
    const hit = await cache.match(cacheKey(id));
    if (hit) out[id] = await hit.json(); else todo.push(id);
  }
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
      // Sem essa consulta (limite ou erro), a saga fica guardada só por um dia, para tentar de novo.
      const more = new Map(); let partial = false;
      if (bookIds.length) {
        try {
          const { editions } = await hc(token, EDITIONS, { ids: bookIds });
          for (const e of editions || []) {
            const lang = e.language?.language || '';
            if (!(lang.startsWith('Portuguese') || isBr(e) || !lang)) continue;
            const m = more.get(e.book_id) || more.set(e.book_id, { titles: new Set(), isbns: new Set() }).get(e.book_id);
            if (e.title && m.titles.size < 12) m.titles.add(e.title.trim());
            if (lang.startsWith('Portuguese') || isBr(e)) for (const i of [e.isbn_13, e.isbn_10]) if (i && m.isbns.size < 40) m.isbns.add(String(i).replace(/[^0-9X]/gi, ''));
          }
        } catch { partial = true; }
      }
      for (const id of todo) {
        const s = picked.get(id);
        const data = s ? { name: s.name, vols: s.vols.map(([pos, b]) => {
          const e = pt.get(b.id);
          return { pos, title: e?.title || b.title || '', alt: e?.title && b.title !== e.title ? b.title : '', cover: e?.image?.url || b.image?.url || '',
            author: b.contributions?.[0]?.author?.name || '', pages: e?.pages || b.pages || 0, isbn: e?.isbn_13 || '', // o da edição mostrada; sem edição em português, vazio
            titles: [...(more.get(b.id)?.titles || [])].filter(t => t !== (e?.title || b.title)), isbns: [...(more.get(b.id)?.isbns || [])] };
        }) } : { name: '', vols: [] };
        out[id] = data;
        await cache.put(cacheKey(id), new Response(JSON.stringify(data), { headers: { 'Cache-Control': `public, max-age=${data.vols.length && !partial ? 2592000 : 86400}` } }));
      }
    } catch { failed = true; /* limite ou erro do catálogo: volta o que estava em cache e tenta de novo na próxima vez */ }
  }
  // Com erro (ou sem a chave do catálogo), o aparelho não guarda a resposta, para tentar de novo logo.
  const ok = token && !failed;
  return Response.json({ sagas: out, byName, byIsbn, ...(ok ? {} : { error: token ? 'catalogo' : 'sem-chave' }) }, { headers: { 'Cache-Control': ok ? 'public, max-age=600' : 'no-store' } });
}
