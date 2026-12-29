// Painel do dono, aba Catálogo: busca por nome, autor ou ISBN, filtro por editora, e nada sem a chave.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { DatabaseSync } from 'node:sqlite';
import { onRequestGet } from '../functions/api/painel.js';
const d = new DatabaseSync(':memory:'); d.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
[['9788501115553', 'O príncipe cruel (Vol. 1 O Povo do Ar)', 'Holly Black', 'Galera'], ['9786559814848', 'O príncipe cruel (Edição de colecionador)', 'Holly Black', 'Galera'], ['9788535914849', 'Dom Casmurro', 'Machado de Assis', 'Penguin-Companhia'], [null, 'Sem código', "Joana d'Arc", 'Record'], ['9788500000003', '1984', 'George Orwell', 'Cia']]
  .forEach((r, i) => d.prepare('INSERT INTO books (id, isbn, title, author, publisher) VALUES (?, ?, ?, ?, ?)').run(i + 1, ...r));
for (let i = 6; i < 66; i++) d.prepare("INSERT INTO books (id, title, author, publisher) VALUES (?, ?, 'Zé', 'Zahar')").run(i, `Zebra ${i}`);
d.exec('INSERT INTO books_fts(rowid, title, author) SELECT id, title, author FROM books');
const st = s => ({ bind: (...a) => ({ s, a, all: async () => ({ results: d.prepare(s).all(...a) }) }), all: async () => ({ results: d.prepare(s).all() }) });
const env = { ADMIN_KEY: 'k', CATALOG: { prepare: st, batch: list => Promise.all(list.map(x => x.all())) } };
const get = async (q, key = 'k') => { const r = await onRequestGet({ env, request: new Request(`https://x/api/painel?aba=catalogo&${q}`, { headers: { Authorization: `Bearer ${key}` } }) }); return { status: r.status, ...await r.json() }; };
const isbns = r => r.livros.map(b => b.isbn);

test('nome sem acento e pela metade, autor e ISBN (inteiro, com traço, de 10 ou só o começo)', async () => {
  assert.equal((await get('q=principe+cru')).total, 2); assert.equal((await get('q=holly+cruel')).total, 2);
  for (const q of ['9788535914849', '978-85-359-1484-9', '8535914846', '97885359', '9788535914']) assert.deepEqual(isbns(await get(`q=${q}`)), ['9788535914849'], q);
  assert.deepEqual(isbns(await get('q=1984')), ['9788500000003']);
  assert.equal((await get('q=nada+disso')).total, 0); assert.equal((await get('q=%25%22*')).total, 0); assert.equal((await get('q=' + encodeURIComponent("d'arc"))).total, 1);
});
test('editora sozinha ou junto da busca, páginas de 50 e lista de editoras com a contagem', async () => {
  assert.equal((await get('editora=Galera')).total, 2); assert.equal((await get('q=principe&editora=Record')).total, 0);
  const a = await get('editora=Zahar'), b = await get('editora=Zahar&pagina=2'); assert.deepEqual([a.total, a.livros.length, b.livros.length], [60, 50, 10]);
  assert.deepEqual((await get('editoras=1')).editoras.map(e => [e.nome, e.n]), [['Cia', 1], ['Galera', 2], ['Penguin-Companhia', 1], ['Record', 1], ['Zahar', 60]]);
});
test('sem a chave certa não mostra nada', async () => { const r = await get('q=dom', 'errada'); assert.equal(r.status, 401); assert.equal(r.livros, undefined); });
