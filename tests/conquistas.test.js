// Conquistas: contas, o que fica guardado e o que o visitante recebe. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ONU, paisOnu } from '../functions/_paises.js';
import { GOALS, measure, combine, forVisitors, picksOf, runs, levelOf } from '../functions/_conquistas.js';

const book = (title, author, o = {}) => ({ title, author, status: 'read', pages: 100, ...o });
const seq = (from, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10));
const item = (c, k) => c.items.find(i => i.k === k);

test('maior sequência e Fênix', () => {
  assert.deepEqual(runs(seq('2026-01-01', 7)), { best: 7, phoenix: false });
  assert.deepEqual(runs([...seq('2026-01-01', 2), ...seq('2026-03-01', 7)]), { best: 7, phoenix: true });
  assert.equal(runs([...seq('2026-01-01', 2), ...seq('2026-01-20', 7)]).phoenix, false);
});
test('Discípulo segue o autor mais lido, com 3, 5, 7 e 15 livros', () => {
  const m = measure({ books: [1, 2, 3, 4, 5].map(n => book(`A${n}`, 'Agatha Christie')).concat(book('X', 'Outro')) }), c = combine(m);
  assert.deepEqual(item(c, 'autor'), { k: 'autor', g: 2, v: 5, author: 'Agatha Christie' });
  assert.equal(item(c, 'autores').v, 2);
});
test('abandonado não conta como lido e libera Sem Culpa', () => {
  const m = measure({ books: [book('A', 'B')], abandoned: [{ title: 'A', author: 'B' }] });
  assert.equal(m.values.livros, 0); assert.deepEqual(m.secrets, ['semculpa']);
});
test('releitura: soma as páginas, o livro conta uma vez, e três leituras dão Obsessão', () => {
  const m = measure({ books: [book('A', 'B', { past: [{ date: '01/02/2025' }, { date: '01/02/2024' }] })] });
  assert.equal(m.values.livros, 1); assert.equal(m.values.paginas, 300); assert.ok(m.secrets.includes('obsessao'));
});
test('Malabarista: 3 livros diferentes em Lendo ao mesmo tempo, e fica guardada', () => {
  const l = (t, o) => book(t, 'B', { status: 'reading', ...o }), tem = (books, abandoned) => measure({ books, abandoned }).secrets.includes('malabar');
  assert.ok(tem([l('A'), l('C'), l('D', { past: [{ date: '01/02/2025' }] })]));
  assert.ok(!tem([l('A'), l('C'), book('D', 'B')])); assert.ok(!tem([l('A'), l('C'), l('c')])); // lido não conta; outra edição do mesmo livro também não
  assert.ok(!tem([l('A'), l('C'), l('D')], [{ title: 'D', author: 'B' }]));
  assert.ok(item(combine(measure({}), [{ kind: 'malabar', grade: 1 }]), 'malabar'));
});
test('saga só conta com todos os volumes', () => {
  const s = pos => ({ saga: { id: 9, pos, total: 2 } });
  assert.equal(measure({ books: [book('A', 'B', s(1))] }).values.sagas, 0);
  assert.equal(measure({ books: [book('A', 'B', s(1)), book('C', 'B', s(2))] }).values.sagas, 1);
});
test('conquista guardada não some quando o livro é apagado', () => {
  const c = combine(measure({}), [{ kind: 'autor', grade: 1, note: 'Agatha Christie' }, { kind: 'autor', grade: 2, note: 'Agatha Christie' }, { kind: 'natal', grade: 1 }, { kind: 'beta', grade: 1 }, { kind: 'inventada', grade: 1 }]);
  assert.deepEqual(item(c, 'autor'), { k: 'autor', g: 2, v: 5, author: 'Agatha Christie' });
  assert.ok(item(c, 'natal') && item(c, 'beta')); assert.equal(item(c, 'inventada'), undefined); assert.equal(c.fresh.length, 0);
});
test('visitante não descobre qual é a secreta', () => {
  const c = combine(measure({ days: ['2026-12-25'] })), v = forVisitors(c.items, ['natal']);
  assert.deepEqual(v.picks, ['s0']); assert.ok(!JSON.stringify(v).includes('natal'));
});
test('a secreta aparece só para o visitante que tem a mesma', () => {
  const v = forVisitors([{ k: 'natal', g: 1 }, { k: 'dose', g: 1 }], ['natal', 'dose'], ['dose', 'beta']);
  assert.deepEqual(v.picks, ['s0', 'dose']); assert.deepEqual(v.items.map(i => i.k), ['s0', 'dose']);
});
test('destaque salvo que a pessoa não tem é ignorado', () => {
  const items = [{ k: 'livros', g: 2 }, { k: 'foco', g: 0 }];
  assert.deepEqual(picksOf('["foco","livros"]', items), ['livros']); assert.deepEqual(picksOf('quebrado', items), ['livros']);
});
test('sem escolha, destaca as 3 mais importantes; com escolha, respeita', () => {
  const items = [{ k: 'livros', g: 3, v: 146 }, { k: 'paginas', g: 2, v: 44274 }, { k: 'autor', g: 3, v: 14 }, { k: 'foco', g: 0, v: 0 }, { k: 'dose', g: 1 }, { k: 'beta', g: 1 }];
  assert.deepEqual(picksOf(null, items), ['beta', 'autor', 'livros']); assert.deepEqual(picksOf('["dose"]', items), ['dose']);
});
test('níveis', () => assert.deepEqual([0, 2000, 8000, 32000, 1e7].map(levelOf), [1, 5, 10, 20, 50]));
test('Passaporte Literário: país do autor, uma vez cada, só livro lido e só país da ONU', () => {
  const books = [book('A', 'Ana'), book('B', 'Ana'), book('C', 'Bia'), book('D', 'Cid'), book('E', 'Edu'), book('F', 'Fê', { status: 'reading' }), book('G', 'Gil'), book('H', 'constructor')];
  const countries = { Ana: 'Brasil', Bia: 'União Soviética', Cid: 'Rússia', Edu: 'Palestina', 'Fê': 'Japão', Gil: '' };
  const c = combine(measure({ books, countries }));
  assert.deepEqual(item(c, 'paises'), { k: 'paises', g: 0, v: 2 }); assert.deepEqual(item(c, 'mundo'), { k: 'mundo', g: 0, v: 2 });
});
test('Volta ao Mundo Completa só com os 193, e não some depois', () => {
  const all = [...ONU], of = n => ({ books: all.slice(0, n).map((p, i) => book(`L${i}`, `Autor ${i}`)), countries: Object.fromEntries(all.map((p, i) => [`Autor ${i}`, p])) });
  const quase = combine(measure(of(192))), tudo = combine(measure(of(193)));
  assert.equal(all.length, 193); assert.equal(item(quase, 'paises').g, 4); assert.equal(item(quase, 'mundo').g, 0); assert.equal(item(tudo, 'mundo').g, 1);
  assert.ok(tudo.fresh.some(f => f.kind === 'mundo')); assert.equal(tudo.xp - quase.xp, 1000 + 150); // a conquista, mais as páginas e a conclusão do livro que faltava
  assert.deepEqual(item(combine(measure({}), [{ kind: 'mundo', grade: 1 }]), 'mundo'), { k: 'mundo', g: 1, v: 193 });
  assert.ok(!forVisitors(quase.items, []).items.some(i => i.k === 'mundo'));
});
test('os países antigos do mapa valem igual na conquista', () => {
  const { alias } = JSON.parse(readFileSync(new URL('../assets/world.json', import.meta.url), 'utf8'));
  for (const [a, b] of Object.entries(alias)) assert.equal(paisOnu(a), ONU.has(b) ? b : '', a);
});
test('as metas da tela são as mesmas do servidor', () => {
  const s = readFileSync(new URL('../assets/js/app-9.js', import.meta.url), 'utf8');
  assert.match(s, /paises: \['Passaporte Literário', \[5, 15, 40, 90\]/); assert.deepEqual(GOALS.paises, [5, 15, 40, 90]);
});
