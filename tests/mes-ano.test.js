// Diário do Mês e Meu Ano: dias de leitura, comparação com o mês anterior e os livros que contam o ano. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), f = src.indexOf(b, i); assert.ok(i >= 0 && f > i, a); return src.slice(i, f); };
const { monthLog, versusLastMonth, yearRoles } = vm.runInNewContext(`(() => {
  const parseDateFlexible = t => { const m = /^(\\d+)\\/(\\d+)\\/(\\d+)$/.exec(t || ''); return m && { day: +m[1], month: m[2] - 1, year: +m[3] }; };
  const getSingleReadingMetrics = b => ({ days: b.days || 0 }), oNum = n => String(n), oPages = n => n + ' páginas', MONTHS_PT = Array(12).fill('Mês');
  ${cut('  const isoDay =', '  // Livro com a ficha ao lado')} return { monthLog, versusLastMonth, yearRoles }; })()`);
const plain = v => JSON.parse(JSON.stringify(v));

test('o registro do app vale mais que as datas; sem ele, contam os dias entre começo e fim', () => {
  const b = { startDateFormatted: '28/10/2026', dateFormatted: '03/11/2026' };
  const semRegistro = monthLog([b], ['2026-10-30'], 2026, 10);
  assert.deepEqual([...semRegistro.on], [1, 2, 3]); assert.equal(semRegistro.logged, false); assert.deepEqual(Object.keys(semRegistro.ends), ['3']);
  assert.deepEqual([...monthLog([b], ['2026-11-02'], 2026, 10).on], [2]);
  assert.equal(monthLog([], [], 2028, 1).size, 29);
});
test('compara com o mês anterior, passa de janeiro para dezembro e não cobra um mês que ainda não acabou', () => {
  const r = (year, month, pages) => ({ status: 'read', year, month, pages }), all = [r(2025, 11, 300), r(2026, 0, 500), r(2026, 1, 200)];
  assert.deepEqual(plain(versusLastMonth(all, 2026, 0)), { diff: 200, month: 11 });
  assert.equal(versusLastMonth(all, 2026, 1, new Date(2026, 1, 10)), null);
  assert.equal(versusLastMonth(all, 2026, 1, new Date(2026, 2, 1)).diff, -300);
  assert.equal(versusLastMonth(all, 2026, 3), null);
});
test('nenhum livro aparece duas vezes, e o livro do ano só existe sem empate ou com escolha', () => {
  const mk = (title, pages, days, rating, dateFormatted, top) => ({ title, pages, days, rating, dateFormatted, top });
  const stats = list => { const p = [...list].sort((a, b) => b.pages - a.pages); return { readBooks: list, topBooks: [...list].sort((a, b) => b.rating - a.rating || b.pages - a.pages), longestBook: p[0], shortestBook: p.at(-1) }; };
  const list = [mk('A', 680, 33, 5, '01/01/2026'), mk('B', 88, 1, 5, '02/02/2026'), mk('C', 300, 10, 4, '03/03/2026')];
  const roles = yearRoles(stats(list), false);
  assert.deepEqual(roles.map(r => [r[0], r[1].title]).map(x => x.join(': ')).join(' | '), 'O maior e mais demorado: A | O menor e mais rápido: B | O último do ano: C');
  list[2].top = 1; assert.equal(yearRoles(stats(list), false)[0][1].title, 'C');
  assert.equal(yearRoles(stats([mk('Só', 100, 2, 5, '01/01/2026')]), false).length, 1);
});
