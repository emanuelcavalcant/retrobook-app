// Previsão do Foco: o dia só acaba à meia-noite, mesmo para quem já leu a média de hoje. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const i = src.indexOf('  function focusEstimate('), f = src.indexOf('  window.rbFocusEstimate', i);
assert.ok(i >= 0 && f > i, 'focusEstimate não encontrado');
const focusEstimate = vm.runInNewContext(`${src.slice(i, f)}; focusEstimate`);

// 1 min 59 s por página; hoje leu 2 h 28 min, acima da média dos outros dias.
const foco = { sec: 119 * 200, pages: 200, days: { '2026-12-19': 5400, '2026-12-20': 7680, '2026-12-21': 8880 } };
const as = hora => Date.parse(`2026-12-21T${hora}:00-03:00`);
const dias = (currentPage, hora) => focusEstimate({ pages: 293, currentPage }, foco, as(hora)).days;

test('faltam 26 min às 20h09, já passou da média: termina hoje', () => assert.equal(dias(280, '20:09'), 0));
test('faltam 26 min às 23h50: não dá mais tempo, termina amanhã', () => assert.equal(dias(280, '23:50'), 1));
test('falta mais do que um dia de leitura: não promete hoje', () => assert.ok(dias(100, '20:09') >= 1));
test('ainda não leu hoje e o que falta cabe no dia: termina hoje', () =>
  assert.equal(focusEstimate({ pages: 293, currentPage: 280 }, { ...foco, days: { '2026-12-20': 7680 } }, as('09:00')).days, 0));
