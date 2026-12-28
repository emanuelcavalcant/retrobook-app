// GET /api/capa?c=<editora>/<arquivo>.webp -> capa do nosso catálogo, guardada no R2 em catalogo/. Liberada para outro endereço do site usar em canvas (stories).
export async function onRequestGet({ request, env }) {
  const c = new URL(request.url).searchParams.get('c') || '';
  const o = /^[a-z0-9-]+\/[a-z0-9-]+\.webp$/i.test(c) && env.IMAGES ? await env.IMAGES.get(`catalogo/${c}`) : null;
  if (!o) return new Response('Not found', { status: 404 });
  return new Response(o.body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=2592000', 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' } });
}
