// Contas do site: importar a lista (CSV), previsão de término e sequência de dias.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pegar } from './apoio/pegar.js';

const { parseRawCSV, autoMapColumns, parseDateFlexible } = pegar('app-1.js', ['detectDelimiter', 'parseRawCSV', 'norm', 'autoMapColumns', 'parseDateFlexible']);
const { finishEstimate, streakOf } = pegar('app-2.js', ['finishEstimate', 'streakOf']);
const simples = v => JSON.parse(JSON.stringify(v)); // objetos de outro contexto: compara só os valores

test('CSV: lê vírgula, ponto e vírgula e aspas com vírgula dentro', () => {
  const goodreads = 'Title,Author,My Rating\n"Dom Casmurro, edição especial",Machado de Assis,5\nO Hobbit,Tolkien,4\n';
  assert.deepEqual(simples(parseRawCSV(goodreads)), {
    headers: ['Title', 'Author', 'My Rating'],
    rows: [['Dom Casmurro, edição especial', 'Machado de Assis', '5'], ['O Hobbit', 'Tolkien', '4']], openQuoteLine: 0,
  });
  const skoob = '﻿titulo;autor;nota\r\nVidas Secas;Graciliano Ramos;4\r\n';
  assert.deepEqual(simples(parseRawCSV(skoob).rows), [['Vidas Secas', 'Graciliano Ramos', '4']]);
});

test('CSV: aspa sem par avisa a linha em vez de sumir com os livros', () => {
  const r = parseRawCSV('Title,Author\n"Livro quebrado,Autor\nOutro,Autor\n');
  assert.equal(r.openQuoteLine, 2);
});

test('CSV: acha as colunas do Goodreads e do Skoob', () => {
  const g = autoMapColumns(['Book Id', 'Title', 'Author', 'ISBN13', 'My Rating', 'Number of Pages', 'Date Read', 'Exclusive Shelf']);
  assert.equal(g.title, 1); assert.equal(g.author, 2); assert.equal(g.isbn13, 3); assert.equal(g.rating, 4);
  assert.equal(g.pages, 5); assert.equal(g.dateRead, 6); assert.equal(g.exclusiveShelf, 7);
  const s = autoMapColumns(['Título', 'Autor', 'Páginas', 'Data término', 'Nota']);
  assert.equal(s.title, 0); assert.equal(s.author, 1); assert.equal(s.pages, 2); assert.equal(s.dateRead, 3); assert.equal(s.rating, 4);
});

test('CSV: datas em vários formatos viram o mesmo dia', () => {
  for (const d of ['2026-03-05', '2026/03/05', '05/03/2026', '5/3/2026']) assert.equal(parseDateFlexible(d)?.formatted, '05/03/2026', d);
  assert.equal(parseDateFlexible('12/25/2026')?.formatted, '25/12/2026'); // mês e dia trocados (formato americano)
  assert.equal(parseDateFlexible(''), null);
  assert.equal(parseDateFlexible('ontem'), null);
});

test('Previsão de término: ritmo e data certos', () => {
  const b = { pages: 300, currentPage: 100 };
  const e = finishEstimate(b, { '2026-12-14': 50, '2026-12-15': 50 }, '2026-12-16');
  assert.equal(e.pace, 50);
  assert.equal(e.days, 3);
  assert.equal(e.date.toISOString().slice(0, 10), '2026-12-19');
});

test('Previsão de término: termina hoje quando falta menos que o ritmo', () => {
  const e = finishEstimate({ pages: 300, currentPage: 270 }, { '2026-12-14': 50, '2026-12-15': 50 }, '2026-12-16');
  assert.equal(e.days, 0);
});

test('Previsão de término: sem registro ou livro acabado não tem previsão', () => {
  assert.equal(finishEstimate({ pages: 300, currentPage: 10 }, {}, '2026-12-16'), null);
  assert.equal(finishEstimate({ pages: 300, currentPage: 300 }, { '2026-12-15': 20 }, '2026-12-16'), null);
});

test('Sequência: conta os dias seguidos até hoje ou ontem', () => {
  const hoje = new Date('2026-12-16T15:00:00Z');
  assert.equal(streakOf(['2026-12-16', '2026-12-15', '2026-12-14'], hoje), 3);
  assert.equal(streakOf(['2026-12-15', '2026-12-14'], hoje), 2); // hoje ainda não leu: a sequência de ontem continua
  assert.equal(streakOf(['2026-12-16', '2026-12-14'], hoje), 1); // um dia sem leitura zera
  assert.equal(streakOf(['2026-12-13'], hoje), 0);
  assert.equal(streakOf([], hoje), 0);
});
