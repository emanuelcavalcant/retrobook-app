// Sagas: o livro lido que a pessoa põe pelo + Volume ocupa o volume escolhido, sem cadeado. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8');
const corte = (de, ate) => { const i = src.indexOf(de), f = src.indexOf(ate, i); assert.ok(i >= 0 && f > i, `Trecho não encontrado: ${de}`); return src.slice(i, f); };
const codigo = corte('  // Mangá e HQ trazem', '  // ---------- Saga dos livros de Meus livros') + corte('  const bookKey =', '\n');

// cat: {id: [títulos]}; edits: o que está em saga_vols; devolve a saga com o volume `pos`.
// made: sagas criadas pela pessoa, {'c7': [[pos, título], ...]}.
function saga({ read = [], owned = [], cat = {}, edits = [], made = {}, listas = [], trocas = {}, editados = {} }) {
  const criadas = Object.entries(made).map(([id, vs]) => [id, { name: `Criada ${id}`, vols: vs.map(([pos, title]) => ({ pos, title, author: 'Ana Lima', isbns: [] })) }]);
  const fora = { window: {}, other: null, me: {}, abandonedList: [], ownedUnread: () => owned, ownedSagaOf: () => null, aliases: new Map(Object.entries(trocas)), shelvesNow: () => [{ books: listas }], shelfBook: b => ({ coverUrl: b.cover || '', ...b, ...editados[b.title] }), withCustom: b => b, customId: id => typeof id === 'string', ownSagas: () => criadas, fetch: () => new Promise(() => {}),
    seriesOf: t => (/\(([^()]*?),?\s*#[\d.]+\)\s*$/.exec(t) || [])[1] || '' };
  const run = vm.runInNewContext(`(() => { ${codigo}
    return (cat, edits, read, made) => { for (const [id, v] of cat) sagaVols.set(id, v); for (const [id, v] of made) sagaVols.set(id, v); sagaEdits = edits; return sagaGroups(read, []); }; })()`, fora);
  return run(Object.entries(cat).map(([id, ts]) => [Number(id), { name: `Saga ${id}`, vols: ts.map((title, k) => ({ pos: k + 1, title, author: 'Ana Lima' })) }]), edits, read, criadas);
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

test('mangá e HQ sem saga no catálogo: a saga e o número saem do título', () => {
  const g = saga({ read: ['Naruto Gold, Vol. 17', 'Naruto Gold - Vol. 18', 'Naruto Gold Volume 2', '1984', 'Fahrenheit 451', 'Box Naruto Gold Vol. 1-3'].map(t => livro(t)) });
  assert.equal(g.length, 1); assert.equal(g[0].name, 'Naruto Gold');
  assert.deepEqual([...g[0].vols].map(x => x.pos), [2, 17, 18]);
  assert.equal(saga({ read: [livro('Absolute Batman #6'), livro('Absolute Batman #7')] })[0].name, 'Absolute Batman');
});

// Servidor: sem ISBN, ou com ISBN que o catálogo não tem, a saga vem pelo título e autor.
test('saga pelo título quando o ISBN não resolve; erro do catálogo não fica guardado', async () => {
  const guardado = new Map();
  globalThis.caches = { default: { match: async k => guardado.get(k.url)?.clone(), put: async (k, v) => { guardado.set(k.url, v); } } };
  const serie = { book_series: [{ position: 1, series: { id: 6370, name: 'Attack on Titan', primary_books_count: 34 } }] };
  let pedidos = 0, cai = true; const antes = globalThis.fetch;
  globalThis.fetch = async (_, { body }) => {
    pedidos++; const { query, variables } = JSON.parse(body);
    if (query.includes('title: {_in') && cai) return new Response('', { status: 429 });
    const todas = [{ title: 'Ataque dos Titãs, Vol. 1', isbn_13: null, book: { contributions: [{ author: { name: 'Hajime Isayama' } }], ...serie } }];
    return Response.json({ data: { editions: query.includes('title: {_in') ? todas.filter(e => variables.i.includes(e.title)) : [] } });
  };
  try {
    const { seriesOfBooks } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../functions/_series.js', import.meta.url), 'utf8')));
    const env = { HARDCOVER_TOKEN: 'x' }, t = 'Ataque dos Titãs, Vol. 1';
    const livros = [{ title: t, author: 'Isayama Hajime', isbn: '' }, { title: t, author: 'Outra Pessoa', isbn: '9786555120000' }];
    assert.equal((await seriesOfBooks(env, livros, 1))(livros[0]), undefined);
    cai = false;
    const acha = await seriesOfBooks(env, livros, 1);
    assert.equal(acha(livros[0]).id, 6370); assert.equal(acha(livros[1]), undefined);
    const n = pedidos; await seriesOfBooks(env, livros, 1); assert.equal(pedidos, n); // já guardado
  } finally { globalThis.fetch = antes; delete globalThis.caches; }
});

test('um livro só de cada saga: a saga existe antes de o catálogo chegar, para ser perguntada, e depois traz os outros volumes', () => {
  assert.equal(saga({ read: [livro('Alfa', 1, 1)] })[0].id, 1);
  assert.deepEqual([...saga({ read: [livro('Alfa', 1, 1)], cat })[0].vols].map(x => !!x.lock), [false, true, true]);
  assert.match(src, /loadSagaVols\(\[\.\.\.new Set\(found\./); // o painel pergunta por todas, não só pelas que já aparecem
});

// Sagas que a pessoa criou.
const ve = g => [...g.vols].map(x => [x.pos, x.lock ? 'falta' : x.b.title]);
test('saga criada aparece mesmo com os livros em outra saga do catálogo, e fica no lugar dela', () => {
  const gs = saga({ read: base, cat, made: { c7: [[1, 'Alfa'], [2, 'Beta'], [3, 'Outro']] } });
  assert.deepEqual(gs.map(g => g.skey).join(), 'id:c7'); assert.equal(gs[0].name, 'Criada c7');
  assert.equal(JSON.stringify(ve(gs[0])), JSON.stringify([[1, 'Alfa'], [2, 'Beta'], [3, 'falta']]));
});
test('saga criada só com livros que a pessoa não tem também aparece', () => {
  const gs = saga({ made: { c7: [[1, 'Um'], [2, 'Dois']] } });
  assert.equal(gs.length, 1); assert.equal(gs[0].total, 2);
});
test('saga do catálogo com outros livros da pessoa continua', () => {
  const gs = saga({ read: [...base, livro('Gama', 1, 3)], cat, made: { c7: [[1, 'Alfa'], [2, 'Beta']] } });
  assert.equal(gs.map(g => g.skey).sort().join(), 'id:1,id:c7');
});
test('volume posto pelo + numa saga criada', () => {
  const gs = saga({ read: [...base, livro('Delta')], cat, edits: [posto('Delta', 3, { saga: 'id:c7' })], made: { c7: [[1, 'Alfa'], [2, 'Beta']] } });
  assert.equal(JSON.stringify(ve(gs.find(g => g.skey === 'id:c7'))), JSON.stringify([[1, 'Alfa'], [2, 'Beta'], [3, 'Delta']]));
});

// Busca do Criar saga: só os livros que batem com o texto; livro sem ISBN não pode aparecer para qualquer busca.
test('busca nos livros da pessoa', () => {
  const isbn = corte('  const isbn13 = v', '  window.rbIsbn13');
  const busca = vm.runInNewContext(`(() => { const cleanTitle = t => t; ${isbn} ${corte('  const bookKey =', '\n')} ${corte('  const myMatches =', '  // + Volume')} return myMatches; })()`, {
    ownedList: [{ title: 'Saga', author: 'Brian K. Vaughan', isbn: '' }],
    myBooks: () => [{ title: 'Berserk', author: 'Kentaro Miura', isbn: '' }, { title: 'Verity', author: 'Colleen Hoover', isbn: '9788501117847' }, { title: 'Bom Dia, Verônica', author: 'Raphael Montes' }] });
  const de = q => busca(q).map(b => b.title).join('|');
  assert.equal(de('ver'), 'Verity|Bom Dia, Verônica'); assert.equal(de('montes veronica'), 'Bom Dia, Verônica');
  assert.equal(de('harry potter'), ''); assert.equal(de('!!'), ''); assert.equal(de('berserk'), 'Berserk'); assert.equal(de('saga'), 'Saga');
  assert.equal(de('978-85-01-11784-7'), 'Verity');
});
test('saga apagada some, com ou sem o número do catálogo, e pode ser criada de novo', () => {
  const some = (saga1, title) => ({ saga: saga1, pos: 0, title, hidden: true });
  assert.equal(saga({ read: base, cat, edits: [some('id:1', 'Saga 1')] }).length, 0);
  assert.equal(saga({ read: base, cat, edits: [some('n:saga 1', 'Saga 1')] }).length, 0);
  assert.equal(saga({ read: base, cat, edits: [some('id:1', 'Criada c7')], made: { c7: [[1, 'Alfa'], [2, 'Beta']] } }).map(g => g.skey).join(), 'id:c7');
  assert.equal(saga({ made: { c7: [[1, 'Alfa'], [2, 'Beta']] }, edits: [some('id:c7', '')] }).length, 0);
});
test('volume com cadeado usa a capa, o nome e as páginas do livro que está em Quero ler', () => {
  const vol = (listas, mais) => { const x = saga({ read: base, cat, listas, ...mais })[0].vols.find(x => x.pos === 3); return [x.lock, x.title, x.cover, x.pages, x.renamed].join('|'); };
  const quero = (title, author = 'Ana Lima') => [{ title, author, coverUrl: '/api/img?nova', pages: 321 }];
  assert.equal(vol(quero('Gama')), 'true|Gama|/api/img?nova|321|false');
  assert.equal(vol(quero('Gama', 'Outra Pessoa')), 'true|Gama|||false'); // mesmo nome, outro autor
  assert.equal(vol(quero('Gama: o guia')), 'true|Gama|||false');
  assert.equal(vol(quero('Saga 1, Vol. 3')), 'true|Saga 1, Vol. 3|/api/img?nova|321|false');
  assert.equal(vol(quero('Saga 1, Vol. 4')), 'true|Gama|||false');
  assert.equal(vol(quero('Nome novo'), { trocas: { 'gama::ana lima': 'nome novo::ana lima' } }), 'true|Nome novo|/api/img?nova|321|true');
});
test('volume bloqueado editado direto na saga', () => {
  const x = saga({ read: base, cat, editados: { Gama: { coverUrl: '/api/img?minha', pages: 99 } } })[0].vols.find(x => x.pos === 3);
  assert.deepEqual([x.lock, x.title, x.cover, x.pages], [true, 'Gama', '/api/img?minha', 99]);
});
test('livro renomeado continua na saga criada', () => {
  const gs = saga({ read: [livro('Nome novo')], made: { c7: [[1, 'Alfa'], [2, 'Beta']] }, trocas: { 'alfa::ana lima': 'nome novo::ana lima' } });
  assert.equal(JSON.stringify(ve(gs[0])), JSON.stringify([[1, 'Nome novo'], [2, 'falta']]));
});
