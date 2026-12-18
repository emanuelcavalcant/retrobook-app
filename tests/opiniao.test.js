// Opinião no story: no máximo 1000 caracteres, cortando entre palavras.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../assets/js/app-1.js'), 'utf8');
const a = src.indexOf('  const OPINION_MAX ='), z = src.indexOf('  const opinionKey', a);
assert.ok(a > 0 && z > a);
const clip = new Function(`${src.slice(a, z)}; return clipOpinion;`)();

test('texto de até 1000 fica inteiro; espaços e quebras viram um espaço', () => {
  assert.equal(clip('  Gostei \n\n muito. '), 'Gostei muito.');
  assert.equal(clip('a'.repeat(1000)).length, 1000);
  assert.equal(clip(null), '');
});
test('texto maior termina em reticências, sem cortar palavra', () => {
  const t = clip('palavra '.repeat(200));
  assert.ok(t.length <= 1000 && t.endsWith('palavra…'));
  assert.equal(clip('a'.repeat(1900)).length, 1000);
});
test('citação mantém as linhas, sem espaços nem linhas vazias sobrando', () => {
  assert.equal(clip(' No meio do caminho \r\n\n  tinha uma  pedra ', true), 'No meio do caminho\ntinha uma pedra');
  assert.ok(clip('verso\n'.repeat(400), true).length <= 1000);
});
