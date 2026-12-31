// "Terminou em" abre no dia do início (endFromStart em assets/js/app-2.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const endFromStart = new Function(`${/function endFromStart[\s\S]*?\r?\n  }/.exec(src)[0]}; return endFromStart;`)();
const tap = (start, value, auto) => {
  let fn; const end = { value, dataset: {}, closest: () => ({ addEventListener: (_, f) => { fn = f; } }) };
  endFromStart({ elements: { start: { value: start }, end } }, auto); fn();
  return { end, again: v => { end.value = v; fn(); return end.value; } };
};

test('término vazio, antes do início ou preenchido sozinho vai para o início', () => {
  assert.equal(tap('2021-03-10', '').end.value, '2021-03-10');
  assert.equal(tap('2021-03-10', '2020-01-01').end.value, '2021-03-10');
  assert.equal(tap('2021-03-10', '2026-12-31', '2026-12-31').end.value, '2021-03-10');
});
test('data que a pessoa escolheu não muda', () => {
  assert.equal(tap('2021-03-10', '2021-04-02').end.value, '2021-04-02');
  assert.equal(tap('2021-03-10', '2026-12-31', '2026-12-31').again('2026-12-31'), '2026-12-31');
  assert.equal(tap('', '').end.value, '');
});
