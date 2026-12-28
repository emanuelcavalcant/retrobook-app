// Trocar edição: as edições do nosso catálogo aparecem antes das de fora. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8'), pega = re => re.exec(src)[0];
const oursFirst = new Function(`${pega(/const nk = [\s\S]*?;(?=\r?\n)/)}\n${pega(/const oursFirst = .*;/)}\nreturn oursFirst;`)();

test('as nossas edições do mesmo autor vêm na frente', () => {
  const l = [['fora1', '', 'Dostoevsky'], ['receitas', 'RetroBook', 'Outra Pessoa'], ['nossa1', 'RetroBook', 'Fiódor Dostoiévski'], ['fora2', 'Hardcover', 'Fiódor Dostoiévski'], ['nossa2', 'RetroBook', 'Dostoievski']].map(([title, source, author]) => ({ title, source, author }));
  assert.deepEqual(oursFirst(l, 'Fiódor Dostoiévski').map(e => e.title), ['nossa1', 'nossa2', 'fora1', 'receitas', 'fora2']);
  assert.deepEqual(oursFirst(l, '').map(e => e.title), l.map(e => e.title)); // sem autor, fica a ordem da busca
});
