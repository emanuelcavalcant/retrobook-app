// Livro de outra pessoa que você já leu: o site diz isso em vez de oferecer "Quero ler". Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), f = src.indexOf(b, i); assert.ok(i >= 0 && f > i, a); return src.slice(i, f); };
const code = ['  const bookKey =', '  const cleanTitle =', '  const lastName ='].map(l => cut(l, '\n')).join('\n') + cut('  const nk =', ';') + ';\n' + cut('  const isbn13 =', '  window.rbIsbn13') + cut('  const plainTitle =', '  // Botão Quero ler');
function estado(livro, { books = [], shelves = [], aliases = new Map(), me = {} } = {}) {
  const window = { rbMyShelves: () => shelves };
  vm.runInNewContext(code, { window, me, aliases, myBooks: () => books });
  return window.rbBookState(livro);
}
const duna = { title: 'Duna', author: 'Frank Herbert' }, lido = { ...duna, status: 'read' };

test('já lido e lendo', () => { assert.equal(estado(duna, { books: [lido] }), 'read'); assert.equal(estado(duna, { books: [{ ...duna, status: 'reading' }] }), 'reading'); });
test('já lido ganha do Quero ler', () => assert.equal(estado(duna, { books: [lido], shelves: [{ kind: 'want', books: [duna] }] }), 'read'));
test('outra edição: série no título, "(Edição...)" ou ISBN igual', () => {
  assert.equal(estado({ title: 'Duna (Crônicas de Duna #1)', author: 'Herbert' }, { books: [lido] }), 'read');
  assert.equal(estado({ title: 'Duna (Edição de luxo)', author: '' }, { books: [lido] }), 'read');
  assert.equal(estado({ title: 'Dune', isbn: '9788576573135' }, { books: [{ ...lido, isbn: '978-85-7657-313-5' }] }), 'read');
});
test('livro diferente continua livre: outro volume ou outro autor', () => {
  assert.equal(estado({ title: 'Duna: Messias', author: 'Frank Herbert' }, { books: [lido] }), '');
  assert.equal(estado({ title: 'Naruto (Vol. 2)', author: 'Kishimoto' }, { books: [{ title: 'Naruto (Vol. 1)', author: 'Kishimoto', status: 'read' }] }), '');
  assert.equal(estado({ title: 'Duna', author: 'Outra Pessoa' }, { books: [lido] }), '');
});
test('tem e não leu, na lista, abandonado, renomeado e sem conta', () => {
  assert.equal(estado(duna, { shelves: [{ kind: 'custom', owned: true, books: [duna] }] }), 'have');
  assert.equal(estado(duna, { shelves: [{ kind: 'want', books: [duna] }] }), 'want');
  assert.equal(estado(duna, { books: [lido], shelves: [{ kind: 'custom', abandoned: true, books: [duna] }] }), '');
  assert.equal(estado({ title: 'Dune', author: 'Frank Herbert' }, { books: [lido], aliases: new Map([['dune::frank herbert', 'duna::frank herbert']]) }), 'read');
  assert.equal(estado(duna, { books: [lido], me: null }), '');
});
