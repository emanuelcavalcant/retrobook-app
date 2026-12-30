// O nosso catálogo: ISBN, autor certo, ordem da busca e editora. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { isbn13, rightAuthor, publisherOf, withCatalog, isPerson } from '../functions/_catalogo.js';
import { onRequestGet as search } from '../functions/api/search.js';
import { onRequestPost as ask } from '../functions/api/catalogo.js';
import { onRequestGet as capa } from '../functions/api/capa.js';

const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
[['9788532511010', 'Harry Potter: o livro de receitas', 'Joanna Farrow', 'Rocco', 'rocco/a.webp'], ['9788535914849', 'Dom Casmurro', 'Machado de Assis', 'Companhia das Letras', 'cia/b.webp'],
  ['9786555524000', 'Dom Casmurro', 'Machado de Assis', 'Principis', ''], [null, 'Só no nosso', 'Ana Lima', 'Record', '']].forEach((r, i) =>
  db.prepare('INSERT INTO books (id, isbn, title, author, publisher, cover) VALUES (?, ?, ?, ?, ?, ?)').run(i + 1, ...r));
db.exec('INSERT INTO books_fts(rowid, title, author) SELECT id, title, author FROM books');
const CATALOG = { prepare: s => ({ bind: (...a) => ({ all: async () => ({ results: db.prepare(s).all(...a) }) }) }) };
globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const get = async (qs, env = { CATALOG }) => (await search({ env, request: new Request(`https://x/api/search?${qs}`) })).json();

test('ISBN de 10 vira 13; autor: a nossa grafia, sem acrescentar coautor nem trocar de pessoa', () => {
  assert.equal(isbn13('85-359-1484-9'), '9788535914849'); assert.equal(isbn13('123'), '');
  assert.equal(rightAuthor('Stephen King', 'Stephen King e Richard Bachman'), 'Stephen King');
  assert.equal(rightAuthor('Fiodor Dostoevsky', 'Fiódor Dostoiévski'), 'Fiódor Dostoiévski');
  assert.equal(rightAuthor('Ed Warren', 'Gerald Brittle'), 'Ed Warren'); assert.equal(rightAuthor('', 'Ana Lima'), 'Ana Lima'); assert.equal(rightAuthor('Ana', ''), 'Ana');
});
test('busca: exatos nossos primeiro, depois o Hardcover, no fim os que só citam; sem catálogo segue igual', async t => {
  const doc = (id, title, author) => ({ document: { id, title, author_names: [author], users_count: 999, image: { url: 'https://h/x.jpg' } } });
  t.mock.method(globalThis, 'fetch', async (_, o) => Response.json({ data: JSON.parse(o.body).query.includes('$ids') ? { editions: [] } : { r0: { results: { hits: [doc(1, 'Harry Potter e a Pedra Filosofal', 'J.K. Rowling')] } } } }));
  const env = { CATALOG, HARDCOVER_TOKEN: 't' };
  assert.deepEqual((await get('q=harry+potter', env)).books.map(b => b.title), ['Harry Potter e a Pedra Filosofal', 'Harry Potter: o livro de receitas']);
  assert.equal((await get('q=dom+casmurro', env)).books[0].source, 'RetroBook');
  assert.equal((await get('q=harry+potter', { HARDCOVER_TOKEN: 't' })).books.length, 1);
  const n = globalThis.fetch.mock.callCount();
  const { lists } = await get('q=9788535914849&q=dom+casmurro+machado+de+assis', env);
  assert.equal(globalThis.fetch.mock.callCount(), n, 'já temos: não gasta consulta do Hardcover'); assert.equal(lists[0][0].coverUrl, 'https://x/api/capa?c=cia%2Fb.webp'); assert.equal(lists[1][0].publisher, 'Companhia das Letras');
});
test('capa por link: vai o próprio link, sem passar pelo nosso endereço', async () => {
  db.exec("UPDATE books SET cover = 'https://loja/x.webp?v=1' WHERE id = 1");
  assert.equal((await get('q=9788532511010')).books[0].coverUrl, 'https://loja/x.webp?v=1');
  db.exec("UPDATE books SET cover = 'rocco/a.webp' WHERE id = 1");
});
test('Hardcover fora do ar ou sem token: os nossos continuam aparecendo', async t => {
  const casos = [async () => { throw new TypeError('rede'); }, async () => new Response('x', { status: 500 })];
  for (const f of casos) { t.mock.method(globalThis, 'fetch', f); const d = await get('q=dom+casmurro', { CATALOG, HARDCOVER_TOKEN: 't' }); assert.equal(d.books[0].title, 'Dom Casmurro'); assert.equal(d.error, 'hardcover'); }
  assert.equal((await get('q=dom+casmurro')).books[0].title, 'Dom Casmurro'); assert.equal((await get('q=9788535914849')).books[0].author, 'Machado de Assis');
});
test('importar de novo não duplica: quem já tem o livro mantém o autor da conta', () => {
  const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8').replace(/\r/g, ''), cut = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i) + b.length); };
  const run = new Function('window', 'aliases', `${cut('  const bookKey =', '.trim();')}\n${cut('  const anIsbn =', "|| '';")}\n${cut('  const isbn13 = v => {', '\n  };')}\n${cut('  function keepAuthors', '\n  }')}\nreturn keepAuthors;`)({ rbBookEdits: new Map([['na lista::fiodor dostoevsky', { isbn: '9786555525847' }]]) }, new Map([['apagado::x', null]]));
  const list = [{ title: 'Os Irmãos', author: 'Fiodor Dostoevsky', isbn13: '9788582851999' }, { title: 'Duna', author: 'F. Herbert', isbn13: '9788576573135' }, { title: 'Na lista', author: 'Dostoiévski', isbn13: '9786555525847' }, { title: 'Apagado', author: 'X' }, { title: 'Novo', author: 'Ana', isbn13: '9788535914849' }];
  run(list, [{ title: 'Os irmãos', author: 'Fiodor Dostoevsky', isbn: '9788582851999' }, { title: 'Duna', author: 'Frank Herbert', isbn: '9788576573135' }, { title: 'Na lista', author: 'Fiodor Dostoevsky' }]);
  assert.deepEqual(list.map(b => [b.author, !!b.keepAuthor]), [['Fiodor Dostoevsky', true], ['Frank Herbert', true], ['Fiodor Dostoevsky', true], ['X', true], ['Ana', false]]);
});
test('importação e etiqueta da editora', async () => {
  const r = await ask({ env: { CATALOG }, request: new Request('https://x/api/catalogo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ books: [{ isbn: '8535914849', author: 'machado de assis' }, { isbn: '9780000000002' }, null] }) }) });
  const { books } = await r.json(); assert.equal(books[0].author, 'Machado de Assis'); assert.deepEqual(books.slice(1), [null, null]);
  const pub = b => publisherOf({ CATALOG }, b);
  assert.equal(await pub({ isbn: '9786555524000' }), 'Principis'); assert.equal(await pub({ isbn: '9780000000002', title: 'Só no nosso', author: 'Ana Lima' }), '');
  assert.equal(await pub({ title: 'Só no nosso', author: 'Ana Lima' }), 'Record'); assert.equal(await pub({ title: 'Dom Casmurro', author: 'Machado de Assis' }), '', 'duas editoras: não adivinha');
  assert.equal(await publisherOf({}, { isbn: '9786555524000' }), '');
});
test('capa: só lê a pasta do catálogo', async () => {
  const keys = [], env = { IMAGES: { get: async k => (keys.push(k), { body: 'x' }) } }, ver = c => capa({ env, request: new Request(`https://x/api/capa?c=${encodeURIComponent(c)}`) });
  assert.equal((await ver('cia/b.webp')).status, 200); assert.equal((await ver('../cover/1/a.webp')).status, 404); assert.equal((await ver('cia/../../avatar.webp')).status, 404); assert.deepEqual(keys, ['catalogo/cia/b.webp']);
});
test('gênero: o nosso nos livros que temos (ISBN ou outra edição); de fora e escrito pela pessoa ficam', async () => {
  const d = new DatabaseSync(':memory:'); d.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
  [['9786555550001', 'A rainha do nada (Vol. 3 O Povo do Ar)', 'Holly Black', 'Jovem Adulto|Fantasia'], [null, 'Senhora', 'José de Alencar', 'Clássico'], [null, 'Sem gênero', 'Ana', ''], [null, 'Crônica', 'Ana', 'Ficção Contemporânea']].forEach((r, i) => d.prepare("INSERT INTO books (id, isbn, title, author, genres, publisher) VALUES (?, ?, ?, ?, ?, 'X')").run(i + 1, ...r));
  const env = { CATALOG: { prepare: s => ({ bind: (...a) => ({ all: async () => ({ results: d.prepare(s).all(...a) }) }) }) } };
  const casos = [[{ isbn: '9786555550001', title: 'x', genre: 'Romance' }, 'Fantasia'], [{ title: 'A Rainha do Nada (O Povo do Ar #3)', author: 'Holly Black', genre: '' }, 'Fantasia'], [{ title: 'SENHORA', author: 'José de Alencar', isbn: '9780000000002' }, 'Clássico'],
    [{ title: 'Senhora', author: 'Outra Pessoa', genre: 'Drama' }, 'Drama'], [{ title: 'Berserk', author: 'Kentaro Miura', genre: 'Manga' }, 'Manga'], [{ title: 'Senhora', author: 'José de Alencar', genre: 'Meu gênero', ownGenre: true }, 'Meu gênero'], [{ title: 'Sem gênero', author: 'Ana', genre: 'Conto' }, 'Conto'], [{ title: 'Crônica', author: 'Ana' }, 'Ficção Contemporânea'], [{ title: 'Senhora', author: '' }, undefined]];
  assert.deepEqual((await withCatalog(env, casos.map(c => c[0]))).map(b => b.genre), casos.map(c => c[1]));
  assert.deepEqual(await withCatalog({}, [{ title: 'A', genre: 'B' }]), [{ title: 'A', genre: 'B' }], 'sem o catálogo, nada muda');
});
test('páginas: as nossas só quando faltam e com o mesmo ISBN', async () => {
  const d = new DatabaseSync(':memory:'); d.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
  d.prepare("INSERT INTO books (id, isbn, title, author, genres, publisher, pages) VALUES (1, '9786555550001', 'Senhora', 'José de Alencar', 'Clássico', 'X', 300)").run();
  const env = { CATALOG: { prepare: s => ({ bind: (...a) => ({ all: async () => ({ results: d.prepare(s).all(...a) }) }) }) } }, b = { title: 'Senhora', author: 'José de Alencar' };
  const r = await withCatalog(env, [{ ...b, isbn: '9786555550001', pages: 0 }, { ...b, isbn: '9786555550001', pages: 280 }, { ...b, pages: 0 }, { ...b, isbn: '9786555550001', pages: 0, genre: 'Meu', ownGenre: true }]);
  assert.deepEqual(r.map(x => [x.pages, x.genre]), [[300, 'Clássico'], [280, 'Clássico'], [0, 'Clássico'], [300, 'Meu']]);
});
test('"Vários autores" não conta como autor: servidor e telas com a mesma lista', () => {
  const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8').replace(/\r/g, ''), i = src.indexOf('  const NOBODY ='), window = {};
  new Function('window', src.slice(i, src.indexOf('\n', src.indexOf('window.rbAuthorOf =', i))))(window);
  for (const [name, ok] of [['Vários autores', false], ['Vários Autores', false], ['VARIOS', false], ['Diversos autores', false], ['Autor Desconhecido', false], ['Various Authors', false], ['', false], [undefined, false], ['Clarice Lispector', true], ['Editora Planeta S.A.', true], ['Maria Varios', true]]) {
    assert.equal(isPerson(name), ok, `servidor: ${name}`); assert.equal(!!window.rbAuthorOf({ author: name }), ok, `tela: ${name}`);
  }
  assert.equal(rightAuthor('', 'Vários autores'), 'Vários autores'); assert.equal(rightAuthor('Ana Lima', 'Vários autores'), 'Ana Lima');
});
test('país do autor: a nossa lista, pelo primeiro nome, sem acento nem pontuação; quem não temos fica de fora', async () => {
  db.exec("INSERT INTO authors VALUES ('jrrtolkien', 'J.R.R. Tolkien', 'Reino Unido'), ('jorgeamado', 'Jorge Amado', 'Brasil')");
  const post = async (body, env = { CATALOG }) => (await ask({ env, request: new Request('https://x/api/catalogo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) })).json();
  assert.deepEqual(await post({ authors: ['J. R. R. Tolkien', 'Jorge Amado, Outra Pessoa', 'Ninguém', '', null] }), { countries: { 'J. R. R. Tolkien': 'Reino Unido', 'Jorge Amado, Outra Pessoa': 'Brasil' } });
  assert.deepEqual(await post({ authors: ['Jorge Amado'] }, {}), { countries: {} }, 'sem o catálogo, o mapa segue só com o Wikidata');
});
