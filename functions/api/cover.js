// GET /api/cover?isbn=<isbn> -> {url}: capa da edição exata desse ISBN no Goodreads (o que a bookcover-api fazia).
// O Goodreads leva /book/isbn/<isbn> direto à página daquela edição; a capa está no og:image.
// ISBN que não existe lá cai na busca (sem /book/show/) e devolve 404. Resultado fica em cache: 30 dias (achou) ou 1 dia (não achou).
// GET /api/cover?title=<título>&author=<autor> -> {url}: livro sem ISBN, pelo nome. Só vale o mesmo título, o mesmo volume e o mesmo autor.
// Goodreads limitou ou não respondeu: 503, sem cache. A tela segue para as outras fontes e ele volta a ser consultado depois.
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
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.8' };
const reply = (url, status) => new Response(JSON.stringify({ url }), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': status === 503 ? 'no-store' : `public, max-age=${url ? 2592000 : 86400}` } });
const askGoodreads = path => fetch(`https://www.goodreads.com${path}`, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(8000) });

const SKIP = new Set(['vol', 'volume', 'livro']);
const words = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').split(/[^\p{L}\p{N}]+/u).filter(w => w && !SKIP.has(w)).map(w => w.replace(/^0+(?=\d)/, ''));
const bare = s => String(s || '').replace(/\s*\([^)]*\)?/g, '').trim();
// A melhor capa entre os resultados: título igual; senão, igual sem o subtítulo ou ao nome entre colchetes (mangás). Resumo, resenha, coletânea e outro volume ficam de fora.
export function pickCover(list, title, author) {
  const want = words(bare(title)).join(' '), names = new Set(words(author).filter(w => w.length > 2)); if (!want) return '';
  const nums = s => (s.match(/\d+/g) || []).join();
  let best = '', rank = 9;
  for (const b of Array.isArray(list) ? list : []) {
    const m = /^https:\/\/[\w.-]+(\/images\/S\/compressed\.photo\.goodreads\.com\/books\/\w+\/\d+)(?:\._\w+_)?(\.\w+)$/.exec(b?.imageUrl || ''); if (!m) continue; // sem capa lá: nophoto
    if (names.size && !words(b.author?.name).some(w => names.has(w))) continue;
    const full = bare(b.title), all = words(full).join(' ');
    const forms = [all, words(full.split(':')[0]).join(' '), words(/\[([^\]]+)\]/.exec(full)?.[1]).join(' ')], at = forms.indexOf(want);
    if (at < 0 || at >= rank || (at === 1 && nums(all) !== nums(want))) continue;
    rank = at; best = `https://m.media-amazon.com${m[1]}${m[2]}`;
  }
  return best;
}
async function coverByName(title, author) {
  const t = bare(title).slice(0, 200), a = String(author || '').split(',')[0].trim().slice(0, 100); if (!words(t).length) return reply('', 400);
  const cache = caches.default, key = new Request(`https://retrobook.cache/goodreads-name/${encodeURIComponent(`${words(t).join(' ')}|${words(author).join(' ')}`.slice(0, 400))}`), hit = await cache.match(key);
  if (hit) return hit;
  let url = '';
  try {
    for (const q of a ? [`${t} ${a}`, t] : [t]) {
      const r = await askGoodreads(`/book/auto_complete?format=json&q=${encodeURIComponent(q)}`);
      if (r.status !== 200) return reply('', 503);
      url = pickCover(await r.json(), t, author); if (url) break;
    }
  } catch { return reply('', 503); }
  const res = reply(url, url ? 200 : 404);
  await cache.put(key, res.clone());
  return res;
}
export async function onRequestGet({ request }) {
  const hc = new URL(request.url).searchParams.get('hc');
  if (hc) return hardcoverImage(hc);
  const p = new URL(request.url).searchParams;
  if (p.get('title')) return coverByName(p.get('title'), p.get('author'));
  const isbn = (new URL(request.url).searchParams.get('isbn') || '').replace(/[^0-9X]/gi, '').toUpperCase();
  if (!/^(\d{9}[\dX]|\d{13})$/.test(isbn)) return reply('', 400);
  const cache = caches.default, key = new Request(`https://retrobook.cache/goodreads-cover/${isbn}`);
  const hit = await cache.match(key);
  if (hit) return hit;
  let url = '';
  try {
    const r = await askGoodreads(`/book/isbn/${isbn}`);
    if (r.status !== 200 && r.status !== 404) return reply('', 503);
    if (r.ok && r.url.includes('/book/show/')) {
      const html = await r.text();
      const m = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i.exec(html) || /<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i.exec(html);
      const sameEdition = new RegExp(`"isbn(13)?":"${isbn}"`).test(html); // a página precisa listar exatamente esse ISBN
      if (m && sameEdition && /^https:\/\//.test(m[1]) && !/nophoto|no-cover/i.test(m[1])) url = m[1];
    }
  } catch { return reply('', 503); }
  const res = reply(url, url ? 200 : 404);
  await cache.put(key, res.clone());
  return res;
}
