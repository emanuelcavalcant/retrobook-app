// GET /api/gutenberg?q=... -> livros em domínio público do Project Gutenberg (catálogo OPDS oficial).
// Fica no servidor porque o site do Gutenberg não libera CORS para o navegador.
export async function onRequestGet({ request }) {
  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 120);
  if (q.length < 2) return Response.json({ books: [] });
  const res = await fetch(`https://www.gutenberg.org/ebooks/search.opds/?query=${encodeURIComponent(q)}`, {
    headers: { 'User-Agent': 'RetroBook/1.0 (+https://retrobookapp.pages.dev)' },
    cf: { cacheTtl: 86400, cacheEverything: true },
  }).catch(() => null);
  if (!res || !res.ok) return Response.json({ books: [], error: 'gutenberg' }, { status: 502 });
  const xml = await res.text();
  const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const books = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const id = (e.match(/\/ebooks\/(\d+)\.opds/) || [])[1];
    const title = decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const author = decode((e.match(/<content type="text">([\s\S]*?)<\/content>/) || [])[1] || '');
    return id ? { id: Number(id), title, author, epub: `https://www.gutenberg.org/ebooks/${id}.epub3.images`, page: `https://www.gutenberg.org/ebooks/${id}` } : null;
  }).filter(Boolean).slice(0, 10);
  return Response.json({ books }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
