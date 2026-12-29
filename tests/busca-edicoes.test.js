// Busca: a edição normal vem no lugar da especial; em Trocar edição (ed=1) aparecem as duas.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { DatabaseSync } from 'node:sqlite';
import { onRequestGet as search } from '../functions/api/search.js';
const d = new DatabaseSync(':memory:'); d.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
[['9786559814848', 'O príncipe cruel (Edição de colecionador)', '2024'], ['9788501115553', 'O príncipe cruel (Vol. 1 O Povo do Ar)', '2018'], ['9788500000003', 'Só de luxo (Edição de luxo)', '']]
  .forEach((r, i) => d.prepare("INSERT INTO books (id, isbn, title, year, author, publisher, pages, cover) VALUES (?, ?, ?, ?, 'Holly Black', 'Galera', 322, 'r/a.webp')").run(i + 1, ...r));
d.exec('INSERT INTO books_fts(rowid, title, author) SELECT id, title, author FROM books');
globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const env = { CATALOG: { prepare: s => ({ bind: (...a) => ({ all: async () => ({ results: d.prepare(s).all(...a) }) }) }) } };
const get = async q => (await (await search({ env, request: new Request(`https://x/api/search?${q}`) })).json()).books.map(b => b.isbn13);
test('edição normal na busca, as duas em Trocar edição', async () => {
  assert.deepEqual(await get('q=o+principe+cruel'), ['9788501115553']);
  assert.deepEqual(await get('q=o+principe+cruel&ed=1'), ['9788501115553', '9786559814848']);
  assert.deepEqual(await get('q=principe+cruel+colecionador'), ['9786559814848']); // quem pede a especial acha
  assert.deepEqual(await get('q=so+de+luxo'), ['9788500000003']); // só existe a especial: aparece
});
