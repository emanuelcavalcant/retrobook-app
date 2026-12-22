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
test('modelos antigos: dia da semana vem do registro, empate não tem favorito e contagem vazia fica por último', () => {
  const { buildFacts, factPicker, favLabel } = vm.runInNewContext(`(() => {
    const MONTHS_PT = Array(12).fill('Mês'), WEEKDAYS_PT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const getSingleReadingMetrics = b => ({ days: b.days || 0 });
    ${cut('  function oursHabitOf(', '  const oPages =')} ${cut('  const isoDay =', '  // Dias do mês com leitura')} ${cut('  // Livros com páginas e duração', '  function buildStatsObject(')}
    return { buildFacts, factPicker, favLabel }; })()`);
  const readBooks = [{ title: 'A', pages: 300, days: 10, rating: 4 }, { title: 'B', pages: 50, days: 2, rating: 4 }], one = n => [{ name: n + '1', count: 1 }, { name: n + '2', count: 1 }];
  const s = { occasion: 'monthly', selectedYear: 2026, selectedMonth: 10, readBooks, topBooks: readBooks, totalBooks: 2, topAuthors: one('X'), topGenres: one('G'), monthBookCounts: Array(12).fill(0).with(10, 2), avgRating: 4, avgPages: 250, longestBook: readBooks[0], shortestBook: readBooks[1], heroStamp: 'NOV', periodShort: 'Nov' };
  s.facts = buildFacts(s);
  assert.equal(s.facts.day, null); assert.equal(s.facts.month, null); assert.equal(s.facts.author, null); assert.equal(s.facts.fast.value, 'B, 2\u00a0dias'); assert.equal(s.facts.genres.value, 'G1, G2'); assert.equal(s.facts.genres.label, 'Gêneros');
  assert.equal(factPicker(s)('author', 'authors').id, 'fast');
  assert.equal(favLabel(s), 'Um dos meus favoritos'); assert.equal(favLabel({ topBooks: [{ rating: 4, top: 1 }, { rating: 5 }] }), 'Meu favorito');
  s.log = { days: ['2026-11-01', '2026-11-02'], dayPages: { '2026-11-01': 50, '2026-11-02': 20, '2026-10-05': 900 } };
  const f = buildFacts(s); assert.equal(f.day.value, 'Domingo'); assert.equal(f.best.value, '50 págs em\u00a01/11'); assert.equal(f.streak.value, '2 dias seguidos');
});
test('título grande: a lista inteira usa a mesma letra, quebra linha e nunca perde o número do fim', () => {
  const { fitList, cutLines } = vm.runInNewContext(`(() => { ${cut('  function getWrappedLines(', '  function wrapText(')} ${cut('  // Título grande quebra', '  function drawStarRow(')} function drawCleanText(c, t) { c.drawn.push([t, c.font]); } return { fitList, cutLines }; })()`);
  const c = { drawn: [], font: '10px x', measureText(t) { return { width: t.length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.55 }; } };
  fitList(c, ['Os Sete Maridos de Evelyn Hugo: 360', 'Dom Casmurro: 256', 'Verity: 320'], 0, 0, 241, 128, { size: 20, min: 17, gap: 18 });
  assert.equal(c.drawn.length, 4); assert.equal(new Set(c.drawn.map(d => d[1])).size, 1); assert.match(c.drawn[0][1], /20px/);
  c.font = '700 20px x'; const long = cutLines(c, 'O Homem que Confundiu sua Mulher com um Chapéu e Outras Histórias Clínicas, 12\u00a0dias', 241, 2);
  assert.equal(long.length, 2); assert.match(long.join(' '), /….* ?12\sdias$/);
});
