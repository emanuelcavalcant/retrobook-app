// Estou com sorte: o botão Quero ler do livro sorteado avisa quando ele já está na lista ou nos seus livros. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8');
const i = src.indexOf('  function luckyWantState('), f = src.indexOf('  function paintLuckyWant(', i);
assert.ok(i >= 0 && f > i, 'luckyWantState não encontrado');
const k2 = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const keyLine = k2.slice(k2.indexOf('  const bookKey ='), k2.indexOf('\n', k2.indexOf('  const bookKey =')));

function estado(livro, { shelves = [], books = [] } = {}) {
  const window = {};
  vm.runInNewContext(`${keyLine}; window.rbBookKey = bookKey; window.rbMyShelves = () => shelves; window.rbMyBooks = () => books; ${src.slice(i, f)}; window.fn = luckyWantState;`, { window, shelves, books });
  return window.fn(livro);
}
const dom = { title: 'Dom Casmurro', author: 'Machado de Assis' };

test('livro novo: dá para pôr no Quero ler', () => assert.equal(estado(dom, { shelves: [{ kind: 'want', books: [{ title: 'Outro', author: 'X' }] }] }), ''));
test('já no Quero ler (sem acento e com outra caixa): não repete', () => assert.equal(estado(dom, { shelves: [{ kind: 'want', books: [{ title: 'DOM CASMURRO', author: 'Machado de Assís' }] }] }), 'want'));
test('já lido ou lendo: está nos seus livros', () => assert.equal(estado(dom, { books: [{ ...dom, status: 'read' }] }), 'have'));
test('tem e não leu (Meus livros): está nos seus livros', () => assert.equal(estado(dom, { shelves: [{ kind: 'custom', owned: true, books: [dom] }] }), 'have'));
test('numa estante criada por você não conta como Quero ler', () => assert.equal(estado(dom, { shelves: [{ kind: 'custom', books: [dom] }] }), ''));
test('estantes ainda não carregadas: botão livre', () => assert.equal(estado(dom, { shelves: null }), ''));
