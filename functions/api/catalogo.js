import { json, readJson } from '../_auth.js';
import { byIsbn, countriesOf, isbn13, publisherOf, rightAuthor } from '../_catalogo.js';

// GET /api/catalogo?isbn=&title=&author= -> {publisher}: a editora, para a etiqueta ao lado do autor.
export async function onRequestGet({ request, env }) {
  const p = new URL(request.url).searchParams, get = k => (p.get(k) || '').slice(0, 300);
  return Response.json({ publisher: await publisherOf(env, { isbn: get('isbn'), title: get('title'), author: get('author') }) }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
// POST /api/catalogo {authors: [nome]} (até 2.000) -> {countries: {nome: país}}: o Mapa de leituras.
// POST /api/catalogo {books: [{isbn, author}]} (até 500) -> {books: [livro do catálogo ou null]}, na mesma ordem. É a primeira parada da importação.
export async function onRequestPost({ request, env }) {
  const d = await readJson(request, 200000);
  if (Array.isArray(d?.authors)) return json({ countries: await countriesOf(env, d.authors.slice(0, 2000).map(a => String(a || '').slice(0, 200))) });
  const list = Array.isArray(d?.books) ? d.books.slice(0, 500) : null;
  if (!list) return json({ error: 'json' }, 400);
  const found = await byIsbn(env, list.map(b => b?.isbn), new URL(request.url).origin);
  return json({ books: list.map(b => { const r = found.get(isbn13(b?.isbn)); return r ? { ...r, author: rightAuthor(String(b.author || '').slice(0, 300), r.author) } : null; }) });
}
