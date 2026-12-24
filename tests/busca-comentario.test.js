// Falar sobre um livro e citação: os livros da pessoa vêm antes, mesmo com um erro de digitação; só sai da estante quando deixa de bater.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../assets/js/app-4.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf('  const flat ='), f = src.indexOf('  // Citação ou post sobre', i);
assert.ok(i >= 0 && f > i, 'matchOwn não encontrado');
const window = { rbIsbn13: v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 13 ? d : ''; } };
const matchOwn = new Function('window', `${src.slice(i, f)}; return matchOwn;`)(window);
const books = [{ title: 'Duna', author: 'Frank Herbert', isbn: '9788576573135' }, { title: 'Bom Dia, Verônica', author: 'Raphael Montes' }, { title: '1984', author: 'George Orwell' }, { title: 'Vidas Secas', author: 'Graciliano Ramos' }];
const go = t => { const r = matchOwn(t, books); return [r.own.map(b => b.title), r.sure]; };

test('nada digitado: a estante toda, na ordem', () => assert.deepEqual(go('')[0], books.map(b => b.title)));
test('começo do nome, sem acento, autor e palavras fora de ordem', () => {
  assert.deepEqual(go('dun'), [['Duna'], true]);
  assert.deepEqual(go('bom dia veronica'), [['Bom Dia, Verônica'], true]);
  assert.deepEqual(go('orwell 1984'), [['1984'], true]);
});
test('um erro de digitação ainda acha o seu, e já procura fora', () => {
  for (const t of ['verônika', 'veronca', 'verronica']) assert.deepEqual(go(t), [['Bom Dia, Verônica'], false], t);
});
test('ficou diferente: nenhum seu, procura fora', () => {
  for (const t of ['duna messias', '1985', 'o hobbit']) assert.deepEqual(go(t), [[], false], t);
});
test('ISBN de um livro seu, com hífen', () => assert.deepEqual(go('978-85-7657-313-5'), [['Duna'], true]));
