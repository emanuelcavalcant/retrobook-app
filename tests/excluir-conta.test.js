// Excluir minha conta: some tudo da pessoa e nada de quem fica. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { deleteAccount, purgeDue, onRequestPost } from '../functions/api/account.js';
import { signIn, sha256 } from '../functions/_auth.js';

// Banco de verdade (SQLite) com a cara do D1: prepare().bind().run/all/first e batch.
function d1(fk) {
  const db = new DatabaseSync(':memory:');
  db.exec(`PRAGMA foreign_keys = ${fk ? 'ON' : 'OFF'};` + readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    run: async () => db.prepare(sql).run(...args),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async () => db.prepare(sql).get(...args) ?? null,
  });
  return { db, DB: { prepare: sql => stmt(sql), batch: async list => { for (const s of list) await s.run(); } } };
}

function seed(db) {
  const t = 1;
  db.exec(`
    INSERT INTO users (id, google_sub, email, name, created_at, last_login_at, handle) VALUES (1, 'g1', 'ana@x', 'Ana', 1, 1, 'ana'), (2, 'g2', 'bia@x', 'Bia', 1, 1, 'bia');
    INSERT INTO sessions VALUES ('s1', 1, ${t}, 9e15), ('s2', 2, ${t}, 9e15);
    INSERT INTO handle_history VALUES ('aninha', 1, ${t});
    INSERT INTO posts (id, user_id, kind, body, ref_id, created_at) VALUES (10, 1, 'text', 'oi', NULL, ${t}), (11, 1, 'sticker', '', NULL, ${t}), (12, 1, 'review', '', NULL, ${t}),
      (20, 2, 'text', 'da Bia', NULL, ${t}), (21, 2, 'repost', '', 10, ${t});
    INSERT INTO likes VALUES (2, 10, ${t}), (1, 20, ${t});
    INSERT INTO comments (id, post_id, user_id, body, created_at) VALUES (30, 10, 2, 'Bia no post da Ana', ${t}), (31, 20, 1, 'Ana no post da Bia', ${t}), (32, 20, 2, 'Bia no próprio', ${t});
    INSERT INTO comment_likes VALUES (1, 32, ${t}), (2, 31, ${t});
    INSERT INTO follows VALUES (1, 2, ${t}), (2, 1, ${t});
    INSERT INTO follow_requests VALUES (1, 2, ${t});
    INSERT INTO blocks VALUES (2, 1, ${t});
    INSERT INTO user_images VALUES (1, 'avatar', 'image/png', x'00', ${t});
    INSERT INTO shelves (id, user_id, name, created_at) VALUES (40, 1, 'Quero ler', ${t});
    INSERT INTO shelf_books VALUES (40, 'k', 'Livro', '', '', 0, ${t});
    INSERT INTO reading_days VALUES (1, '2026-12-01', 10);
    INSERT INTO user_library VALUES (1, '[]', ${t});
    INSERT INTO reviews VALUES (1, 'k', 'Livro', '', '', 4, '', ${t}, ${t});
    INSERT INTO book_edits VALUES (1, 'k', 100, 10, ${t});
    INSERT INTO book_covers VALUES (1, 'h', 'k', 'image/png', x'00', ${t});
    INSERT INTO book_days VALUES (1, 'k', '2026-12-01', 10);
    INSERT INTO user_theme VALUES (1, 'dark', '', '');
    INSERT INTO focus_sessions (user_id, book_key, day, seconds, pages, created_at) VALUES (1, 'k', '2026-12-01', 60, 2, ${t});
    INSERT INTO focus_live VALUES (1, 'k', ${t}, ${t});
    INSERT INTO saga_vols (user_id, saga, pos, created_at) VALUES (1, 'x', 1, ${t});
    INSERT INTO custom_sagas (id, user_id, name, created_at) VALUES (50, 1, 'Saga da Ana', ${t});
    INSERT INTO custom_saga_vols VALUES (50, 1, 'Vol 1', '', '', 0, '', 'vol 1');`);
}

for (const fk of [true, false]) test(`apaga tudo da conta, deixa o resto (chaves estrangeiras ${fk ? 'ligadas' : 'desligadas'})`, async () => {
  const { db, DB } = d1(fk);
  seed(db);
  const gone = [];
  const IMAGES = { delete: async k => gone.push(...[k].flat()), list: async () => ({ objects: [{ key: 'cover/1/h' }], truncated: false }) };
  await deleteAccount({ DB, IMAGES }, 1);

  const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all().map(r => r.name);
  for (const name of tables) for (const { name: col } of db.prepare(`PRAGMA table_info(${name})`).all()) {
    if (!/^(user_id|follower_id|followee_id|blocker_id|blocked_id)$/.test(col) && !(name === 'users' && col === 'id')) continue;
    assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${name} WHERE ${col} = 1`).get().n, 0, `${name}.${col} ainda tem a conta`);
  }
  const ids = (sql) => db.prepare(sql).all().map(r => Object.values(r)[0]);
  assert.deepEqual(ids('SELECT id FROM posts ORDER BY id'), [20]); // o repost da Bia de um post da Ana sai junto
  assert.deepEqual(ids('SELECT id FROM comments ORDER BY id'), [32]);
  assert.deepEqual(ids('SELECT post_id FROM likes'), []);
  assert.deepEqual(ids('SELECT comment_id FROM comment_likes'), []);
  assert.deepEqual(ids('SELECT shelf_id FROM shelf_books'), []);
  assert.deepEqual(ids('SELECT token_hash FROM sessions'), ['s2']);
  assert.deepEqual(db.prepare('SELECT id, user_id FROM custom_sagas').all().map(r => ({ ...r })), [{ id: 50, user_id: null }]); // a saga fica para os outros, sem dono
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM custom_saga_vols').get().n, 1);
  assert.deepEqual(gone.sort(), ['avatar/1', 'banner/1', 'cover/1/h', 'post/11']);
});

const post = async (DB, confirm) => {
  await DB.prepare('UPDATE sessions SET token_hash = ? WHERE user_id = 1').bind(await sha256('tok')).run();
  const request = new Request('https://x/api/account', { method: 'POST', headers: { Cookie: 'rb_session=tok', 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm }) });
  return onRequestPost({ request, env: { DB } });
};

test('sem a palavra de confirmação não marca nada', async () => {
  const { db, DB } = d1(true);
  seed(db);
  assert.equal((await post(DB, 'sim')).status, 400);
  assert.equal(db.prepare('SELECT delete_at FROM users WHERE id = 1').get().delete_at, null);
});

test('excluir marca para 30 dias e tira de todos os aparelhos; entrar de novo cancela', async () => {
  const { db, DB } = d1(true);
  seed(db);
  const r = await post(DB, 'EXCLUIR');
  assert.equal(r.status, 200);
  const at = db.prepare('SELECT delete_at FROM users WHERE id = 1').get().delete_at;
  assert.ok(Math.abs(at - (Date.now() + 30 * 864e5)) < 60e3);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = 1').get().n, 0);
  await purgeDue({ DB }); // ainda dentro dos 30 dias: nada some
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = 1').get().n, 3);
  await signIn({ DB }, { sub: 'g1', email: 'ana@x', name: 'Ana' });
  assert.equal(db.prepare('SELECT delete_at FROM users WHERE id = 1').get().delete_at, null);
});

test('depois dos 30 dias sem entrar, a conta é apagada', async () => {
  const { db, DB } = d1(true);
  seed(db);
  db.exec(`UPDATE users SET delete_at = ${Date.now() - 1} WHERE id = 1; UPDATE users SET delete_at = ${Date.now() + 864e5} WHERE id = 2;`);
  await purgeDue({ DB });
  assert.deepEqual(db.prepare('SELECT id FROM users').all().map(r => r.id), [2]);
});
