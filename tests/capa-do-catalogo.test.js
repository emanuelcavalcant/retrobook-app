// Livro sem capa ganha a do nosso catálogo na leitura; animação de conquista só conta como vista quando a tela sabe mostrar. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fillCovers } from '../functions/_catalogo.js';
import { onRequestPut } from '../functions/api/achievements.js';

const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../db/catalogo.sql', import.meta.url), 'utf8'));
[['9788535914849', 'Dom Casmurro', 'Machado de Assis', 'Seguinte', 'Infantojuvenil', 'a.webp', ''], ['9786555524000', 'Dom Casmurro (Nova edição)', 'Machado de Assis', 'Principis', 'Clássico', 'b.webp', ''],
  [null, 'Na colônia penal', 'Franz Kafka', 'Quadrinhos na Cia', 'Quadrinhos', 'c.webp', ''], [null, 'Saga: O império Vol. 1', 'Ana Lima', 'Panini', 'Quadrinhos', 'd.webp', '1'], [null, 'Saga: O império Vol. 2', 'Ana Lima', 'Panini', 'Quadrinhos', 'e.webp', '2'],
  [null, 'Élfica (Vol. 1)', 'Ana Lima', 'Rocco', '', 'f.webp', '1'], [null, 'Élfica (Vol. 2)', 'Ana Lima', 'Rocco', '', 'g.webp', '2'], ['9780000000002', 'Sem arquivo', 'Ana Lima', 'Rocco', '', '', '']].forEach((r, i) =>
  db.prepare('INSERT INTO books (id, isbn, title, author, publisher, genres, cover, volume) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(i + 1, ...r));
db.exec('INSERT INTO books_fts(rowid, title, author) SELECT id, title, author FROM books');
const CATALOG = { prepare: s => ({ bind: (...a) => ({ all: async () => ({ results: db.prepare(s).all(...a) }) }) }) };
const capa = async (title, author, isbn = '', cover = '') => { const [b] = await fillCovers({ CATALOG }, [{ title, author, isbn, cover }], 'https://x'); return b.cover.replace('https://x/api/capa?c=', ''); };

test('capa vazia: primeiro o ISBN, depois o nome com o autor; a que já existe fica', async () => {
  assert.equal(await capa('Outro nome', 'X', '85-359-1484-9'), 'a.webp'); assert.equal(await capa('DOM CASMURRO', 'Machado de Assis'), 'b.webp', 'a adulta antes da juvenil');
  assert.equal(await capa('Dom Casmurro', 'Assis', '9789999999991'), 'b.webp', 'ISBN de uma edição que não temos'); assert.equal(await capa('Dom Casmurro', 'Machado de Assis', '', 'https://z/minha.jpg'), 'https://z/minha.jpg');
  assert.equal(await capa('Dom Casmurro', ''), ''); assert.equal(await capa('Dom Casmurro', 'Outra Pessoa'), ''); assert.equal(await capa('Sem arquivo', 'Ana Lima', '9780000000002'), '');
});
test('capa vazia: nunca a de outro volume, nem a de quadrinhos no lugar do livro', async () => {
  assert.equal(await capa('Saga - O Império vol. 2', 'Ana Lima'), 'e.webp'); assert.equal(await capa('Saga - O Império vol. 3', 'Ana Lima'), '');
  assert.equal(await capa('Élfica (Série #2)', 'Ana Lima'), 'g.webp'); assert.equal(await capa('Élfica (Série #3)', 'Ana Lima'), ''); assert.equal(await capa('Élfica', 'Ana Lima'), '', 'não diz qual volume');
  assert.equal(await capa('Na colônia penal', 'Franz Kafka'), ''); assert.equal(await capa('Na colônia penal (Quadrinhos)', 'Franz Kafka'), 'c.webp');
  assert.equal(await capa('"); DROP TABLE books --', 'Ana Lima'), ''); assert.equal((await fillCovers({}, [{ title: 'Dom Casmurro', author: 'Machado de Assis', cover: '' }], 'https://x'))[0].cover, '', 'catálogo fora do ar');
});
test('aba aberta com o site antigo não gasta a animação das conquistas de países', async () => {
  const sql = readFileSync(new URL('../functions/api/achievements.js', import.meta.url), 'utf8'); assert.match(sql, /seen = 1 WHERE user_id = \? AND seen = 0 AND kind/);
  const visto = async seen => {
    const d = new DatabaseSync(':memory:'); d.exec("CREATE TABLE achievements (user_id, kind, seen); CREATE TABLE achievement_state (user_id, level); INSERT INTO achievements VALUES (1,'livros',0),(1,'paises',0),(1,'foco',0),(2,'livros',0)");
    const DB = { prepare: s => ({ bind: (...a) => ({ first: async () => ({ id: 1 }), all: async () => ({ results: [] }), run: async () => {}, s, a }) }), batch: async l => l.forEach(x => d.prepare(x.s).run(...x.a)) };
    const r = await onRequestPut({ env: { DB }, request: new Request('https://x/api/achievements', { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: 'rb_session=abc', Origin: 'https://x' }, body: JSON.stringify({ seen, level: 3 }) }) });
    assert.equal(r.status, 200); return d.prepare('SELECT user_id || kind AS k FROM achievements WHERE seen = 1 ORDER BY kind').all().map(x => x.k);
  };
  assert.deepEqual(await visto(true), ['1foco', '1livros']); assert.deepEqual(await visto(['paises', 'x']), ['1paises']); assert.deepEqual(await visto([]), []);
});
