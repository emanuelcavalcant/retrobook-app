// Releitura: o livro é um só; cada leitura terminada conta no seu ano. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cleanBook } from '../functions/api/library.js';
import { statsOf } from '../functions/api/follows.js';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const cut = (a, z) => { const i = src.indexOf(a), f = src.indexOf(z, i); assert.ok(i >= 0 && f > i, `${a} não encontrado`); return src.slice(i, f); };
const window = { rbBookEdits: new Map() };
const { readingsOf, booksOnce, mergeShelf } = vm.runInNewContext(`${cut('  const dateOf =', '\n')}
  const bookKey = b => b.title, aliases = new Map();
  ${cut('  const readingsOf =', '  window.rbReadings')} ${cut('  function mergeShelf(', '  // Nota dada')} ({ readingsOf, booksOnce, mergeShelf })`, { window });

const past = [{ start: '01/01/2024', date: '10/01/2024', year: 2024 }];
const lendo = { title: 'Duna', author: 'Frank Herbert', status: 'reading', pages: 600, currentPage: 30, rating: 5, top: 1, past };
const lido = { ...lendo, status: 'read', date: '20/12/2026', year: 2026, month: 11, currentPage: 600 };

test('relendo: a primeira leitura continua contando no ano dela', () => {
  const r = readingsOf([lendo]);
  assert.deepEqual([...r].map(x => [x.status, x.year, x.month]), [['read', 2024, 0]]);
});
test('releitura terminada: duas leituras, um livro só, com a data mais nova', () => {
  const r = readingsOf([lido]);
  assert.deepEqual([...r].map(x => x.year), [2024, 2026]);
  assert.deepEqual([...booksOnce(r)].map(x => x.year), [2026]);
  assert.deepEqual([...booksOnce(r.filter(x => x.year === 2024))].map(x => x.date), ['10/01/2024']); // no filtro de 2024 o livro continua lá
});
test('livro sem releitura não muda', () => assert.equal(readingsOf([{ title: 'A', status: 'read' }, { title: 'B', status: 'reading' }]).length, 1));
test('o servidor guarda as leituras anteriores e o lugar no Top 3', () => {
  const b = cleanBook(lendo);
  assert.deepEqual(b.past, past); assert.equal(b.top, 1);
  assert.equal('past' in cleanBook({ ...lendo, past: 'x' }), false);
});
test('perfil privado: um livro lido, páginas das duas leituras', () => {
  assert.deepEqual(statsOf([lido], [], []), { read: 1, pages: 1200, avg: 5 });
  assert.equal(statsOf([lendo], [], []).pages, 600);
});
test('importar o CSV de novo não desfaz a releitura', () => {
  window.rbBookEdits.set('Duna', { currentPage: 60 });
  const [m] = mergeShelf([{ title: 'Duna', status: 'read', pages: 600 }], [lendo]);
  assert.deepEqual([m.status, m.currentPage, m.pct, m.past.length], ['reading', 60, 10, 1]);
});
