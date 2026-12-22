// Minhas estantes: Top 3, Lidos | Meus livros, Abandonados e as estantes na ordem que a pessoa escolheu. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cleanOrder } from '../functions/api/shelves.js';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const i = src.indexOf('  const sortBlocks ='), f = src.indexOf('  const BLOCK_NAMES', i);
assert.ok(i >= 0 && f > i, 'sortBlocks não encontrado');
const inVm = vm.runInNewContext(`${src.slice(i, f)}; sortBlocks`), sortBlocks = (k, s) => [...inVm(k, s)]; // lista do vm vira lista daqui
const KEYS = ['top', 'read', 'ab', '12', '15'];

test('sem ordem salva: a de sempre', () => assert.deepEqual(sortBlocks(KEYS, []), KEYS));
test('segue a ordem salva', () => assert.deepEqual(sortBlocks(KEYS, ['15', 'ab', 'top', 'read', '12']), ['15', 'ab', 'top', 'read', '12']));
test('estante nova (fora da ordem salva) fica no fim', () => assert.deepEqual(sortBlocks([...KEYS, '20'], ['15', 'ab', 'top', 'read', '12']), ['15', 'ab', 'top', 'read', '12', '20']));
test('bloco que não aparece agora não atrapalha', () => assert.deepEqual(sortBlocks(['top', 'read', '12'], ['ab', '12', 'read', 'top']), ['12', 'read', 'top']));
test('servidor só guarda chaves válidas, sem repetir', () => assert.deepEqual(cleanOrder(['ab', 'ab', 'x', 12, '<b>', 'top']), ['ab', '12', 'top']));
test('servidor ignora o que não é lista', () => assert.deepEqual(cleanOrder('top'), []));
