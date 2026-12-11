-- Perfil público: estante privada e cópia da estante de leituras (lidos/lendo) para outras pessoas verem.
-- Rodar depois do migrate-003.sql.
ALTER TABLE shelves ADD COLUMN private INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS user_library (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
