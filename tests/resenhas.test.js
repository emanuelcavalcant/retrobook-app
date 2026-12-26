// Resenhas vindas do CSV: leitura das colunas e do texto, e o que entra na conta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { planImport } from '../functions/api/reviews.js';

const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8');
const cutOut = (a, b) => { const i = src.indexOf(a), f = src.indexOf(b, i); assert.ok(i > 0 && f > i, a); return src.slice(i, f); };
const { autoMapColumns, cleanReview } = vm.runInNewContext(`${cutOut('  function norm(str)', '  function parseDateFlexible')}; ({ autoMapColumns, cleanReview })`);

test('acha a resenha e não confunde a data dela com a da leitura', () => {
  const m = autoMapColumns(['Título', 'Autor', 'Data da Resenha', 'Data de Leitura', 'Nota', 'Resenha']);
  assert.deepEqual([m.review, m.reviewDate, m.dateRead, m.rating, m.title], [5, 2, 3, 4, 0]);
  const g = autoMapColumns(['Title', 'Author', 'My Rating', 'Average Rating', 'Date Read', 'Date Added', 'Exclusive Shelf', 'My Review', 'Spoiler']);
  assert.deepEqual([g.review, g.reviewDate, g.rating, g.dateRead], [7, -1, 2, 4]);
  assert.equal(autoMapColumns(['Título', 'Nota']).review, -1);
});
test('data de início e data de leitura não se trocam', () => {
  const d = h => { const m = autoMapColumns(h); return [m.dateRead, m.dateAdded]; };
  assert.deepEqual(d(['Título', 'Data de Início', 'Data de Leitura']), [2, 1]);
  assert.deepEqual(d(['Título', 'Início da leitura', 'Término da leitura']), [2, 1]);
  assert.deepEqual(d(['Title', 'Date Read', 'Date Added']), [1, 2]);
  assert.deepEqual(d(['Livro', 'Data']), [1, -1]);
  assert.deepEqual(d(['Livro', 'Data de cadastro']), [-1, 1]);
});
test('Quero ler, não lido e Tenho vão para a lista certa', () => {
  const classify = vm.runInNewContext(`${src.match(/function norm\(str\).*/)[0]}; ${cutOut('  function classifyShelfStatus', '  function inferFallbackGenre')}; classifyShelfStatus`);
  const st = (ex, bs = '', d = null) => classify(ex, bs, 0, d);
  assert.deepEqual(['Quero ler', 'to-read', '', 'Não lido', 'Lido', 'Lendo', 'Abandonei'].map(x => st(x)), ['to-read', 'to-read', 'owned', 'owned', 'read', 'currently-reading', 'dnf']);
  assert.deepEqual(['finished', 'reading', 'rereading', 'want_to_read', 'abandoned'].map(x => st(x)), ['read', 'currently-reading', 'currently-reading', 'to-read', 'dnf']); // situações como o Skoob manda
  assert.deepEqual([st('to-read', 'não lido'), st('to-read', 'Meus livros'), st('', '', { year: 2020 })], ['owned', 'owned', 'read']);
  assert.equal(autoMapColumns(['Título', 'Tenho']).owned, 1); assert.equal(autoMapColumns(['Title', 'Owned Copies']).owned, -1);
});
test('limpa o HTML, mantém as linhas e o texto com <3', () => {
  assert.equal(cleanReview('Amei <3<br/><br />Vocês &amp; <b>eu</b>').text, 'Amei <3\n\nVocês & eu');
  const big = cleanReview('palavra '.repeat(400)); assert.ok(big.cut && big.text.length <= 2000 && big.text.endsWith('palavra…'));
});

const it = (x = {}) => ({ bookKey: 'a::b', title: 'A', author: 'B', rating: 4.5, body: 'Gostei', date: '2021-03-10', ...x });
const now = Date.parse('2026-12-18T12:00:00Z');
test('resenha nova vira avaliação e post na data original', () => {
  const p = planImport([it()], [], [], now);
  assert.equal(p.reviews.length, 1); assert.equal(new Date(p.posts[0].at).toISOString().slice(0, 10), '2021-03-10');
});
test('repetir o arquivo não duplica, nem com o post apagado', () => {
  assert.deepEqual(planImport([it(), it()], [{ k: 'a::b', rating: 4.5, body: 'Gostei' }], [], now), { reviews: [], posts: [] });
  assert.equal(planImport([it(), it()], [], [], now).posts.length, 1);
});
test('quem já tinha só a nota ganha o texto e mantém a nota', () => assert.equal(planImport([it()], [{ k: 'a::b', rating: 3, body: '' }], [], now).reviews[0].rating, 3));
test('livro que já tem post de resenha não ganha outro', () => assert.equal(planImport([it()], [], [{ title: 'A', author: 'B' }], now).posts.length, 0));
test('sem nota: resenha com rating null e post; sem data: só avaliação; data futura vira hoje', () => {
  const a = planImport([it({ rating: 0 })], [], [], now); assert.deepEqual([a.reviews[0].rating, a.posts[0].rating], [null, null]);
  assert.deepEqual(planImport([it({ rating: 0 })], [{ k: 'a::b', rating: 0, body: 'Gostei' }], [], now), { reviews: [], posts: [] });
  const b = planImport([it({ date: '' })], [], [], now); assert.deepEqual([b.reviews.length, b.posts.length], [1, 0]);
  assert.equal(planImport([it({ date: '2099-01-01' })], [], [], now).posts[0].at, now);
});
