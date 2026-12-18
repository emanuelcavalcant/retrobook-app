// Story A Torre: comparação de altura e pilha que sempre cabe. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8');
const i = src.indexOf('  const torreCm ='), f = src.indexOf('  const TORRE_SPINES', i);
const { cm, alt, ref, spines, refs } = vm.runInNewContext(`(() => { ${src.slice(i, f)} return { cm: torreCm, alt: torreAlt, ref: torreRef, spines: torreSpines, refs: TORRE_REFS }; })()`);

test('a pilha cabe no espaço, de 1 a 600 livros, e nenhuma lombada some', () => {
  for (const n of [1, 2, 4, 10, 11, 25, 50, 100, 151, 600]) for (const p of [40, 350, 1500]) {
    const { gap, hs } = spines(Array(n).fill(cm(p)), 1088);
    assert.ok(hs.reduce((a, b) => a + b, 0) + gap * (n - 1) <= 1088.01, `${n} livros de ${p}`); assert.ok(hs.every(h => h > 1));
  }
});
test('a comparação usa o objeto mais próximo e a frase combina com a diferença', () => {
  for (const [nome, h] of refs) assert.equal(ref(h).text, `Sua pilha tem a altura de ${nome}`);
  assert.equal(ref(8.6).text, 'Sua pilha tem quase a altura de um copo americano');
  assert.match(ref(1500).text, /é mais alta que um sobrado$/); assert.match(ref(0.3).text, /é menor que/);
  assert.equal(alt(170), '1,70 m'); assert.equal(alt(8), '8,0 cm');
});
