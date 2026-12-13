// GET /api/gbooks?b=ISBN|Título|Autor&b=... -> {books: [{titles, isbns, text, num} | null]} (na mesma ordem dos `b`)
// O que o Google Books sabe de cada livro lido que ficou sem saga: títulos e subtítulos das edições, ISBNs, descrição e número do volume.
// O Google não dá o nome da saga num campo próprio; quem compara com as sagas da pessoa é o rbSagaCheck (app-7.js).
// Chave GOOGLE_BOOKS_KEY (variável secreta do Cloudflare Pages). Sem ela o Google quase sempre recusa por cota, e a resposta volta com `error`.
// Cada livro fica 30 dias em cache (7 se o Google não conhece o livro).
const API = 'https://www.googleapis.com/books/v1/volumes', MAX = 10;
const cacheKey = b => new Request(`https://retrobook.cache/gbooks-v1/${encodeURIComponent(b.toLowerCase())}`);
const words = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const main = t => words(String(t || '').split(/[:(\[]| - | – /)[0]);
const lastName = a => words(a).split(' ').pop();
const digits = v => String(v || '').replace(/[^0-9X]/gi, '').toUpperCase();

async function volumes(env, q) {
  const p = new URLSearchParams({ q, maxResults: '10', printType: 'books', country: 'BR' }), key = (env.GOOGLE_BOOKS_KEY || '').trim();
  if (key) p.set('key', key);
  const r = await fetch(`${API}?${p}`, { signal: AbortSignal.timeout(6000) });
  // Motivo da recusa para o `error` da resposta: sem-chave, ou o código do Google (ex.: 403 SERVICE_DISABLED). Nunca a chave nem a mensagem inteira.
  if (!r.ok) {
    const e = (await r.json().catch(() => null))?.error, why = e?.details?.find(x => x.reason)?.reason || e?.errors?.[0]?.reason || '';
    throw new Error(key ? `google ${r.status} ${why}`.trim() : 'sem-chave');
  }
  return ((await r.json()).items || []).map(x => x.volumeInfo || {});
}

async function lookup(env, [isbn, title, author]) {
  const name = lastName(author), clean = s => s.replace(/"/g, ' ').trim();
  const sameAuthor = v => (v.authors || []).some(a => lastName(a) === name);
  // Todas as edições do mesmo livro (título e autor iguais); se não achar nenhuma, a edição exata pelo ISBN.
  let hits = (await volumes(env, `intitle:"${clean(title.split(/[:(\[]/)[0])}" inauthor:"${clean(author)}"`))
    .filter(v => sameAuthor(v) && (main(v.title) === main(title) || words(v.title) === words(title)));
  if (!hits.length && isbn) hits = (await volumes(env, `isbn:${isbn}`)).filter(v => sameAuthor(v) && (v.industryIdentifiers || []).some(i => digits(i.identifier) === isbn));
  if (!hits.length) return null;
  hits = hits.slice(0, 6);
  return {
    titles: [...new Set(hits.map(v => [v.title, v.subtitle].filter(Boolean).join(': ').slice(0, 300)))],
    isbns: [...new Set(hits.flatMap(v => (v.industryIdentifiers || []).filter(i => /^ISBN/.test(i.type)).map(i => digits(i.identifier))))],
    text: hits.map(v => String(v.description || '').slice(0, 1500)).filter(Boolean).join(' | '),
    num: hits.map(v => Number(v.seriesInfo?.bookDisplayNumber)).find(n => Number.isInteger(n) && n > 0 && n < 100) || 0,
  };
}

export async function onRequestGet({ request, env }) {
  const list = new URL(request.url).searchParams.getAll('b').slice(0, MAX), cache = caches.default;
  const books = list.map(() => null);
  let failed = '';
  for (const [k, raw] of list.entries()) {
    const [i, t, a] = raw.split('|').map(x => x.trim()), b = [digits(i), (t || '').slice(0, 200), (a || '').slice(0, 120)];
    if (!b[1] || !b[2]) continue;
    const key = cacheKey(b.join('|')), hit = await cache.match(key);
    if (hit) { books[k] = await hit.json(); continue; }
    if (failed) continue; // cota esgotada: só aproveita o que já está em cache
    try {
      books[k] = await lookup(env, b);
      await cache.put(key, new Response(JSON.stringify(books[k]), { headers: { 'Cache-Control': `public, max-age=${books[k] ? 2592000 : 604800}` } }));
    } catch (e) { failed = /^(google |sem-chave)/.test(e.message) ? e.message : 'google sem resposta'; }
  }
  return Response.json({ books, ...(failed ? { error: failed } : {}) }, { headers: { 'Cache-Control': failed ? 'no-store' : 'public, max-age=600' } });
}
