// Livro único: só conta o que se sabe do livro, e a frase de destaque só aparece quando é verdade. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), f = src.indexOf(b, i); assert.ok(i >= 0 && f > i, a); return src.slice(i, f); };
const singleFacts = vm.runInNewContext(`(() => {
  const state = {}, window = { rbBookKey: b => b.title, rbDur: s => s + ' s', rbFinishEstimate: () => null }, norm = t => String(t || '').toLowerCase();
  const MONTHS_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'], oNum = String, oPages = n => n + (n === 1 ? ' página' : ' páginas');
  const parseDateFlexible = t => { const m = /^(\\d+)\\/(\\d+)\\/(\\d+)$/.exec(t || ''); return m && { day: +m[1], month: m[2] - 1, year: +m[3] }; };
  const getTodayFormatted = () => '21/12/2026';
  ${cut('  function computeDaysBetweenDates', '  function updateLoader')} ${cut('  const factDay =', '  // Os n primeiros, menos')} return singleFacts; })()`);
const livro = (title, pages, date = '', start = '', x = {}) => ({ title, author: 'A', pages, dateFormatted: date, startDateFormatted: start, readingState: 'finished', year: date ? +date.slice(-4) : null, ...x });
const of = (f, id) => f.items.find(x => x.id === id)?.v;

test('sem data, gênero nem páginas, o campo some', () => {
  const f = singleFacts(livro('X', 0), true, [], {});
  assert.equal(f.items.length, 0); assert.equal(f.best, ''); assert.equal(f.year, null);
});
test('período: mesmo mês, meses e anos diferentes, só o fim', () => {
  const q = (a, z) => of(singleFacts(livro('X', 100, z, a), true, [], {}), 'quando');
  assert.equal(q('18/11/2026', '26/11/2026'), '18 a 26 de nov');
  assert.equal(q('28/10/2026', '05/11/2026'), '28 de out a 5 de nov');
  assert.equal(q('20/12/2025', '03/01/2026'), '20 de dez de 2025 a 3 de jan de 2026');
  assert.equal(q('', '26/11/2026'), '26 de nov');
});
test('tempo do Foco só quando cobriu o livro, e uma vez só', () => {
  const t = (pages, x) => of(singleFacts(livro('X', 100, '', '', x), true, [], { focus: { X: { sec: 60, pages } } }), 'tempo');
  assert.equal(t(95), '60 s'); assert.equal(t(40), undefined); assert.equal(t(200), undefined); assert.equal(t(95, { times: 2 }), undefined);
});
test('destaque: releitura, maior sem empate e lugar no ano', () => {
  const a = livro('A', 300, '01/02/2024'), b = livro('B', 200, '01/03/2024'), c = livro('C', 300, '01/04/2024'), all = [a, b, c];
  const best = (x, l = all) => singleFacts(x, true, l, {}).best;
  assert.equal(best(c), 'Meu 3º livro de 2024'); assert.equal(best(a), 'Meu primeiro livro de 2024'); // A e C empatam em páginas
  assert.equal(best({ ...c, pages: 301 }, [a, b, { ...c, pages: 301 }]), 'O maior livro do meu 2024');
  assert.equal(best({ ...c, times: 2 }), 'Minha 2ª leitura deste livro');
  assert.equal(best(c, [a, { ...b, dateFormatted: '' }, c]), ''); // faltando uma data, não dá para saber o lugar
});
test('lendo: quanto falta, e números ocultos escondem tudo menos o gênero', () => {
  const b = livro('X', 100, '', '01/12/2026', { readingState: 'reading', currentPage: 99, genreResolved: 'Fantasia' });
  assert.equal(of(singleFacts(b, true, [], {}), 'falta'), '1 página');
  assert.equal(singleFacts(b, false, [], {}).items.map(x => x.id).join(), 'genero');
});
