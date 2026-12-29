// Sortear livro: sai dos gêneros e autores de que a pessoa gosta, sem repetir livro dela. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tasteOf, usable, poolOf } from '../functions/api/sorteio.js';

const HOJE = '2026-12-24', autor = (id, name = `Autor ${id}`) => [{ author: { id, name } }];
const livro = (id, genero, mais = {}) => ({ id, title: `Livro ${id}`, release_date: '2015-01-01', cached_tags: { Genre: [{ tag: genero, count: 9 }] }, contributions: autor(1000 + id),
  editions: [{ title: `Livro ${id}`, isbn_13: `97885${String(id).padStart(8, '0')}`, pages: 200, image: { url: 'https://x/c.jpg', width: 400, height: 600 } }], ...mais });
const lista = (de, n, genero, mais) => Array.from({ length: n }, (_, i) => livro(de + i, genero, mais));
const nada = tasteOf([], []);

test('gosto: nota alta pesa mais, nota 1 ou 2 não conta, e voto solto não vira gênero', () => {
  const ed = (isbn, id, tags, a) => ({ title: 'x', isbn_13: isbn, book: { id, cached_tags: { Genre: tags.map(([tag, count]) => ({ tag, count })) }, contributions: autor(a) } });
  const t = tasteOf([{ title: 'A', isbn: '1', rating: 5, status: 'read' }, { title: 'B', isbn: '2', rating: 1, status: 'read' }, { title: 'C', isbn: '3', rating: 3, status: 'read' }],
    [ed('1', 11, [['Thriller', 10], ['Horror', 1]], 7), ed('2', 12, [['Romance', 5]], 8), ed('3', 13, [['Fantasy', 5]], 9)]);
  assert.deepEqual(t.genres, ['Suspense', 'Fantasia']); assert.deepEqual(t.authors, [7]);
  assert.deepEqual([...t.read], ['Suspense', 'Romance', 'Fantasia']); assert.ok(t.ids.has(12));
});
test('livro da estante sem ISBN é reconhecido pelo título e sobrenome', () => {
  const e = [{ title: 'O Nome do Vento', book: { id: 5, cached_tags: { Genre: [{ tag: 'Fantasy', count: 3 }] }, contributions: autor(1, 'Patrick Rothfuss') } }];
  assert.deepEqual(tasteOf([{ title: 'O nome do vento (Crônica do Matador do Rei #1)', author: 'Rothfuss, Patrick'.split(', ').reverse().join(' '), isbn: '', status: 'read' }], e).genres, ['Fantasia']);
  assert.deepEqual(tasteOf([{ title: 'O nome do vento', author: 'Outra Pessoa', isbn: '', status: 'read' }], e).genres, []);
});
test('fica de fora: livro dela, sem edição brasileira, ainda não lançado, box e volume do meio de saga', () => {
  const ok = (b, taste = nada, owned = new Set()) => !!usable(b, taste, owned, HOJE), saga = pos => ({ cached_featured_series: { position: pos, series: { id: 3 } } });
  assert.ok(ok(livro(1, 'Horror')));
  assert.ok(!ok(livro(1, 'Horror'), nada, new Set(['livro 1'])));
  assert.ok(!ok({ ...livro(1, 'Horror'), editions: [{ ...livro(1, 'Horror').editions[0], isbn_13: '9789720000000' }] }));
  assert.ok(!ok(livro(1, 'Horror', { release_date: '2027-02-01' })));
  assert.ok(!ok({ ...livro(1, 'Horror'), editions: [{ ...livro(1, 'Horror').editions[0], title: 'Box Terror' }] }));
  assert.ok(ok(livro(1, 'Horror', saga(1)))); assert.ok(!ok(livro(1, 'Horror', saga(3))));
  assert.ok(ok(livro(1, 'Horror', saga(3)), { ...nada, series: new Map([[3, 2]]) })); // já leu o 2: o 3 é o próximo
});
test('um gênero: 30 livros dele + 3 de gêneros novos; seis gêneros: 5 de cada', () => {
  const byGenre = { Terror: lista(100, 60, 'Horror'), Romance: lista(200, 9, 'Romance'), Poesia: lista(300, 9, 'Poetry'), Fantasia: lista(400, 9, 'Fantasy') };
  const um = poolOf({ taste: { ...nada, genres: ['Terror'] }, byGenre, byAuthor: {}, owned: new Set(), today: HOJE });
  assert.equal(um.filter(b => b.why === 'Porque você lê Terror').length, 30); assert.equal(um.filter(b => b.why.startsWith('Para variar')).length, 3);
  assert.equal(new Set(um.map(b => b.title)).size, um.length);
  const seis = poolOf({ taste: { ...nada, genres: ['Terror', 'Romance', 'Poesia', 'Fantasia', 'História', 'Filosofia'] }, byGenre, byAuthor: {}, owned: new Set(), today: HOJE });
  assert.equal(seis.filter(b => b.genre === 'Romance').length, 5);
});
test('autor preferido: o lançamento do último ano sempre entra', () => {
  const byAuthor = { 7: [...lista(500, 10, 'Thriller', { contributions: autor(7, 'Raphael Montes') }), livro(600, 'Thriller', { release_date: '2026-09-01', contributions: autor(7, 'Raphael Montes') })] };
  const p = poolOf({ taste: { ...nada, authors: [7] }, byGenre: {}, byAuthor, owned: new Set(), today: HOJE });
  assert.equal(p.length, 3); assert.equal(p[0].why, 'Livro novo de Raphael Montes, que você lê'); assert.equal(p[0].title, 'Livro 600');
});
test('sem estante: um pouco de cada gênero, sem inventar motivo', () => {
  const p = poolOf({ taste: nada, byGenre: { Terror: lista(1, 9, 'Horror'), Romance: lista(20, 9, 'Romance') }, byAuthor: {}, owned: new Set(), today: HOJE });
  assert.equal(p.length, 6); assert.ok(p.every(b => b.why === ''));
});
test('livro do nosso catálogo vem na frente e com os nossos dados', () => {
  const ours = { title: 'O Nosso', author: 'Autora Nossa', genre: 'Terror', pages: 321, isbn13: '9788500000001', coverUrl: 'https://r/api/capa?c=x.webp' }, byGenre = { Terror: [...lista(1, 40, 'Horror'), { ...livro(90, 'Horror'), ours, editions: [] }] };
  const p = poolOf({ taste: { ...nada, genres: ['Terror'] }, byGenre, byAuthor: {}, owned: new Set(), today: HOJE });
  assert.equal(p.length, 30); assert.deepEqual([p[0].title, p[0].author, p[0].pages, p[0].isbn, p[0].cover], ['O Nosso', 'Autora Nossa', 321, '9788500000001', ours.coverUrl]);
  assert.ok(!usable({ ...livro(90, 'Horror'), ours }, nada, new Set(['o nosso']), HOJE)); // já é dela
  assert.ok(!usable({ ...livro(90, 'Horror'), ours: { ...ours, title: 'Mangá Vol. 15' } }, nada, new Set(), HOJE)); // volume do meio
});
test('acha o nosso livro pelo ISBN ou pelo título com o mesmo sobrenome', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { readFileSync } = await import('node:fs'), { oursFor } = await import('../functions/_catalogo.js');
  const d = new DatabaseSync(':memory:'); d.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
  const add = d.prepare("INSERT INTO books (id, isbn, title, author, publisher, cover) VALUES (?, ?, ?, ?, 'E', ?)"); add.run(1, '9788500000001', 'Duna', 'Frank Herbert', 'a/1.webp'); add.run(2, '9788500000002', 'Emma', 'Jane Austen', 'a/2.webp'); add.run(3, '9788500000003', 'Sem Capa', 'Ana Lima', '');
  const env = { CATALOG: { prepare: s => ({ bind: (...a) => ({ all: async () => ({ results: d.prepare(s).all(...a) }) }) }) } }, b = (isbns, titles, author) => ({ isbns, titles, author });
  const r = await oursFor(env, [b(['9788500000001'], ['Dune'], 'X'), b([], ['emma (Clássicos)'], 'J. Austen'), b([], ['Emma'], 'Outra Pessoa'), b(['9788500000003'], ['Sem Capa'], 'Ana Lima')], 'https://r');
  assert.deepEqual(r.map(x => x?.title), ['Duna', 'Emma', undefined, undefined]);
});
