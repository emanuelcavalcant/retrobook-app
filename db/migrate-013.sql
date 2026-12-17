-- Sagas que leitores criam quando o catálogo não acha. Valem para todo mundo: quem tiver o mesmo livro (ISBN, ou título e autor) vê a saga.
-- A saga criada não muda depois: renomear, pôr ou tirar volume fica só no perfil de quem mexeu (saga_vols, saga "id:c<id>").
-- Um livro fica em uma saga criada só (a primeira). user_id = quem criou; se a conta for apagada, a saga continua.
CREATE TABLE IF NOT EXISTS custom_sagas (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, name TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS custom_saga_vols (saga_id INTEGER NOT NULL REFERENCES custom_sagas(id) ON DELETE CASCADE, pos REAL NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, isbn TEXT NOT NULL DEFAULT '', tkey TEXT NOT NULL, PRIMARY KEY (saga_id, pos));
CREATE INDEX IF NOT EXISTS custom_saga_vols_isbn ON custom_saga_vols (isbn);
CREATE INDEX IF NOT EXISTS custom_saga_vols_tkey ON custom_saga_vols (tkey);
