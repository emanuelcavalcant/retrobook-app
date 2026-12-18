// Gêneros do story de um livro: o da conta primeiro, depois as etiquetas do catálogo que têm nome em português.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../assets/js/app-1.js'), 'utf8');
const a = src.indexOf('  const GENRE_TAGS ='), z = src.indexOf('  const genreTagsOf', a);
assert.ok(a > 0 && z > a);
const pick = new Function(`${src.slice(a, z)}; return pickGenres;`)();

test('junta o gênero da conta com os do catálogo, sem repetir e até 4', () => {
  assert.deepEqual(pick('Romance', ['Romance', 'LGBTQ', 'Contemporary', 'Historical Fiction', 'Women', 'LGBTQ+', 'Young Adult']), ['Romance', 'LGBTQIA+', 'Contemporâneo', 'Ficção Histórica']);
  assert.deepEqual(pick('HQ & Mangá', ['Manga', 'Adventure', 'series:one_piece', 'Graphic Novels', 'Fantasy']), ['HQ & Mangá', 'Aventura', 'Fantasia']);
});
test('etiqueta sem tradução não aparece; "Ficção" só quando não há outro', () => {
  assert.deepEqual(pick('', ['1735854426765', 'Adultery', 'Fiction']), ['Ficção']);
  assert.deepEqual(pick('Ficção', ['Fantasy']), ['Fantasia']);
  assert.deepEqual(pick('', []), []);
});
test('"Comics" solto num livro que não é HQ não vale', () => assert.deepEqual(pick('Clássicos', ['Adultery', 'Classics', 'Comics']), ['Clássicos']));
