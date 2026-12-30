// O story da meta: os 4 designs existem para a escolha e têm nome em todos os idiomas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const le = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('cada design da escolha tem o seu desenho', () => {
  const s = le('assets/js/app-15.js'), modelos = [...s.match(/modelos: \[(.+)\],/)[1].matchAll(/\['(\w+)', '([^']+)'\]/g)];
  assert.equal(modelos.length, 4);
  for (const [, k] of modelos) assert.match(s, new RegExp(`\\n  ${k}\\(x, d, C\\) \\{`));
  for (const l of ['en', 'fr', 'it', 'ru']) for (const [, , nome] of modelos) assert.ok(le(`assets/i18n/${l}.js`).includes(`"${nome}":`), `${nome} em ${l}`);
});
