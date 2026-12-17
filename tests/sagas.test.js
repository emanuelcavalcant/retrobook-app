// Sagas: o livro lido que a pessoa põe pelo + Volume ocupa o volume escolhido, sem cadeado. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const corte = (de, ate) => { const i = src.indexOf(de), f = src.indexOf(ate, i); assert.ok(i >= 0 && f > i, `Trecho não encontrado: ${de}`); return src.slice(i, f); };
const codigo = corte('  const volOf =', '  // ---------- Saga dos livros de Meus livros') + corte('  const bookKey =', '\n');

// cat: {id: [títulos]}; edits: o que está em saga_vols; devolve a saga com o volume `pos`.
function saga({ read = [], owned = [], cat = {}, edits = [] }) {
  const fora = { window: {}, other: null, me: {}, abandonedList: [], ownedUnread: () => owned, ownedSagaOf: () => null, withCustom: b => b, customId: () => false, fetch: () => new Promise(() => {}),
    seriesOf: t => (/\(([^()]*?),?\s*#[\d.]+\)\s*$/.exec(t) || [])[1] || '' };
  const run = vm.runInNewContext(`(() => { ${codigo}
    return (cat, edits, read) => { for (const [id, v] of cat) sagaVols.set(id, v); sagaEdits = edits; return sagaGroups(read, []); }; })()`, fora);
  return run(Object.entries(cat).map(([id, ts]) => [Number(id), { name: `Saga ${id}`, vols: ts.map((title, k) => ({ pos: k + 1, title, author: 'Ana Lima' })) }]), edits, read);
}
const livro = (title, id, pos, mais) => ({ title, author: 'Ana Lima', status: 'read', date: '', ...(id ? { saga: { id, name: `Saga ${id}`, pos, total: 3 } } : {}), ...mais });
const posto = (title, pos, mais) => ({ saga: 'id:1', pos, title, author: 'Ana Lima', cover: '', pages: 0, hidden: false, ...mais });
const confere = (gs, pos, title) => {
  const g = gs.find(g => g.skey === 'id:1'), v = g?.vols.filter(x => x.pos === pos);
  assert.equal(v?.length, 1, `volume ${pos}: ${JSON.stringify(gs.map(g => [g.skey, g.vols.map(x => [x.pos, !!x.lock, x.title || x.b.title])]))}`);
  assert.equal(!!v[0].lock, false, `volume ${pos} com cadeado`); assert.equal(v[0].b.title, title);
  assert.equal(g.vols.filter(x => x.b?.title === title).length, 1);
};
const base = [livro('Alfa', 1, 1), livro('Beta', 1, 2)], cat = { 1: ['Alfa', 'Beta', 'Gama'] };

test('livro lido sem saga no catálogo', () => confere(saga({ read: [...base, livro('Delta')], cat, edits: [posto('Delta', 4)] }), 4, 'Delta'));
test('livro que o catálogo põe em outro número', () => confere(saga({ read: [...base, livro('Delta', 1, 1)], cat, edits: [posto('Delta', 4)] }), 4, 'Delta'));
test('livro que o catálogo põe em outra saga, com mais livros', () => confere(saga({ read: [...base, livro('Delta', 2, 1), livro('Zeta', 2, 2), livro('Eta', 2, 3)], cat: { ...cat, 2: ['Delta', 'Zeta', 'Eta', 'Teta'] }, edits: [posto('Delta', 4)] }), 4, 'Delta'));
test('o livro posto continua na saga dele no catálogo', () => {
  const gs = saga({ read: [...base, livro('Delta', 2, 1), livro('Zeta', 2, 2)], cat: { ...cat, 2: ['Delta', 'Zeta'] }, edits: [posto('Delta', 4)] });
  assert.deepEqual([...gs.find(g => g.skey === 'id:2').vols].map(x => [x.pos, !!x.lock]), [[1, false], [2, false]]);
});
test('livro posto no lugar de outro que você leu', () => confere(saga({ read: [...base, livro('Delta')], cat, edits: [posto('Delta', 2)] }), 2, 'Delta'));
test('livro posto numa saga sem número no catálogo', () => {
  const read = [livro('Alfa', 0, 0, { series: 'Mar' }), livro('Beta', 0, 0, { series: 'Mar' }), livro('Delta', 2, 1)];
  const g = saga({ read, edits: [posto('Delta', 3, { saga: 'n:mar' })] }).find(g => g.skey === 'n:mar');
  assert.ok(g.vols.some(x => x.pos === 3 && !x.lock && x.b.title === 'Delta'));
});
test('mesmo começo, sem a pessoa pôr nada', () => {
  const g = saga({ read: [livro('Saga: Alfa', 1, 1), livro('Saga: Gama')], cat: { 1: ['Saga: Alfa', 'Saga: Beta', 'Saga: Gama'] } })[0];
  assert.deepEqual([...g.vols].map(x => [x.pos, !!x.lock]), [[1, false], [2, true], [3, false]]);
});
test('título com o mesmo começo dos outros volumes', () => confere(saga({ read: [livro('Saga: Alfa', 1, 1), livro('Saga: Beta', 1, 2), livro('Saga: Delta')], cat: { 1: ['Saga: Alfa', 'Saga: Beta', 'Saga: Gama'] }, edits: [posto('Saga: Delta', 4)] }), 4, 'Saga: Delta'));
test('volume com número quebrado', () => confere(saga({ read: [...base, livro('Delta')], cat, edits: [posto('Delta', 1.5)] }), 1.5, 'Delta'));
test('livro tirado da saga e posto de novo', () => confere(saga({ read: [...base, livro('Delta')], cat, edits: [posto('Delta', 4), { saga: 'id:1', pos: -1, title: 'delta::ana lima', hidden: true }] }), 4, 'Delta'));
test('livro com o título da saga no fim', () => confere(saga({ read: [...base, livro('Delta (Outra, #7)')], cat, edits: [posto('Delta', 4)] }), 4, 'Delta (Outra, #7)'));
test('o que não foi lido continua com cadeado', () => {
  const g = saga({ read: base, cat, edits: [posto('Delta', 4)] })[0];
  assert.deepEqual([...g.vols].map(x => [x.pos, !!x.lock]), [[1, false], [2, false], [3, true], [4, true]]);
});
test('sagas de A a Z pelo nome que a pessoa deu, sem ligar para quantos leu', () => {
  const gs = saga({ read: [...base, livro('Delta', 2, 1), livro('Teta', 3, 1)], cat: { ...cat, 2: ['Delta', 'Zeta'], 3: ['Teta', 'Iota'] },
    edits: [posto('Verão', 0), posto('Água', 0, { saga: 'id:2' }), posto('Bosque', 0, { saga: 'id:3' })] });
  assert.deepEqual([...gs].map(g => g.name), ['Água', 'Bosque', 'Verão']);
});

// Story de saga: no máximo 12 capas, as mais recentes primeiro.
test('story da saga: até 12 capas, do volume mais recente ao mais antigo', () => {
  const src1 = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8'), i = src1.indexOf('  function sagaRecent(');
  const sagaRecent = vm.runInNewContext(`(${src1.slice(i, src1.indexOf('\n  }', i) + 4).trim()})`);
  const vols = (n, lidos, lendo) => Array.from({ length: n }, (_, k) => ({ v: k + 1, lock: k >= lidos && k + 1 !== lendo, now: k + 1 === lendo }));
  const nums = l => [...sagaRecent(l)].map(b => b.v);
  assert.deepEqual(nums(vols(42, 42)), [42, 41, 40, 39, 38, 37, 36, 35, 34, 33, 32, 31]);
  assert.deepEqual(nums(vols(115, 30, 31)), [31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20]);
  assert.deepEqual(nums(vols(42, 3)), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(nums(vols(9, 9)), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(nums(vols(2, 1)), [2, 1]);
});
