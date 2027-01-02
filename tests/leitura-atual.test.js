// Leitura atual nas bolinhas do feed: o livro abandonado continua "lendo" na estante salva e não pode aparecer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allReads, currentReads } from '../functions/api/posts.js';
import { bookKey } from '../functions/api/shelves.js';

const A = { uid: 1, title: 'Livro Largado', author: 'Autora A' }, B = { uid: 1, title: 'Livro Novo', author: 'Autor B' };
const left = (uid, b) => ({ uid, k: bookKey(b.title, b.author) });

test('abandonou um e começou outro: vale o novo', () => assert.equal(currentReads([A, B], [left(1, A)]).get(1), B));
test('sem abandonados vale o primeiro', () => assert.equal(currentReads([A, B], []).get(1), A));
test('só tinha o abandonado: fica sem leitura atual', () => assert.equal(currentReads([A], [left(1, A)]).size, 0));
test('o abandono de uma pessoa não mexe na leitura de outra', () => assert.equal(currentReads([A, { ...A, uid: 2 }], [left(1, A)]).get(2).uid, 2));
test('lendo três: o story recebe os três, menos o abandonado', () => assert.deepEqual(allReads([A, B, { ...B, title: 'Terceiro' }], [left(1, A)]).get(1).map(b => b.title), ['Livro Novo', 'Terceiro']));
