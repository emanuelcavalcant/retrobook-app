// GET /api/cover?isbn=<isbn> -> {url}: capa da edição exata desse ISBN no Goodreads (o que a bookcover-api fazia).
// O Goodreads leva /book/isbn/<isbn> direto à página daquela edição; a capa está no og:image.
// ISBN que não existe lá cai na busca (sem /book/show/) e devolve 404. Resultado fica em cache: 30 dias (achou) ou 1 dia (não achou).
// shortcut: depende do HTML do Goodreads (sem API oficial); se mudar, só esta fonte para e as outras seguem.
// GET /api/cover?hc=<caminho> -> a própria imagem de assets.hardcover.app, que não libera o uso em canvas (stories e retrospectivas). Só esse servidor, só imagem.
async function hardcoverImage(path) {
  if (!/^\/[\w\-./%]{1,300}$/.test(path) || path.includes('..')) return new Response('', { status: 400 });
  const cache = caches.default, key = new Request(`https://retrobook.cache/hardcover${path}`), hit = await cache.match(key);
  if (hit) return hit;
  const r = await fetch(`https://assets.hardcover.app${path}`, { redirect: 'manual', signal: AbortSignal.timeout(8000) }).catch(() => null);
  const type = r?.headers.get('Content-Type') || '';
  if (!r?.ok || !/^image\/(jpeg|png|webp|gif|avif)/.test(type)) return new Response('', { status: 404 });
  const res = new Response(await r.arrayBuffer(), { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=2592000', 'X-Content-Type-Options': 'nosniff' } });
  await cache.put(key, res.clone());
  return res;
}
export async function onRequestGet({ request }) {
  const hc = new URL(request.url).searchParams.get('hc');
  if (hc) return hardcoverImage(hc);
  const isbn = (new URL(request.url).searchParams.get('isbn') || '').replace(/[^0-9X]/gi, '').toUpperCase();
  const reply = (url, status) => new Response(JSON.stringify({ url }), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${url ? 2592000 : 86400}` } });
  if (!/^(\d{9}[\dX]|\d{13})$/.test(isbn)) return reply('', 400);
  const cache = caches.default, key = new Request(`https://retrobook.cache/goodreads-cover/${isbn}`);
  const hit = await cache.match(key);
  if (hit) return hit;
  let url = '';
  try {
    const r = await fetch(`https://www.goodreads.com/book/isbn/${isbn}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.8' },
      redirect: 'follow', signal: AbortSignal.timeout(8000),
    });
    if (r.ok && r.url.includes('/book/show/')) {
      const html = await r.text();
      const m = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i.exec(html) || /<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i.exec(html);
      const sameEdition = new RegExp(`"isbn(13)?":"${isbn}"`).test(html); // a página precisa listar exatamente esse ISBN
      if (m && sameEdition && /^https:\/\//.test(m[1]) && !/nophoto|no-cover/i.test(m[1])) url = m[1];
    }
  } catch {}
  const res = reply(url, url ? 200 : 404);
  await cache.put(key, res.clone());
  return res;
}
