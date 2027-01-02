-- Stories de 24 horas: citação (citation) ou comentário sobre um livro (text). Pode rodar mais de uma vez. Sem esta tabela o site segue igual, só sem publicar no story.
-- O que passou de 24 horas não aparece mais e é apagado na próxima visita de qualquer pessoa (api/me.js). page NULL = a pessoa não informou.
CREATE TABLE IF NOT EXISTS stories (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, page INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_stories_user ON stories(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_stories_at ON stories(created_at);
