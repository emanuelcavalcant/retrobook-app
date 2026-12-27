-- Biografia do perfil (até 160 caracteres) e, por garantia, as tabelas das sagas (012 e 013), que só são criadas se faltarem.
-- Rode uma vez no console do D1: na segunda vez, a última linha avisa que a coluna já existe.
CREATE TABLE IF NOT EXISTS saga_vols (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, saga TEXT NOT NULL, pos REAL NOT NULL, title TEXT NOT NULL DEFAULT '', author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, saga, pos));
CREATE TABLE IF NOT EXISTS custom_sagas (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, name TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS custom_saga_vols (saga_id INTEGER NOT NULL REFERENCES custom_sagas(id) ON DELETE CASCADE, pos REAL NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, isbn TEXT NOT NULL DEFAULT '', tkey TEXT NOT NULL, PRIMARY KEY (saga_id, pos));
CREATE INDEX IF NOT EXISTS custom_saga_vols_isbn ON custom_saga_vols (isbn);
CREATE INDEX IF NOT EXISTS custom_saga_vols_tkey ON custom_saga_vols (tkey);
ALTER TABLE users ADD COLUMN bio TEXT;
