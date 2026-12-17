-- Foco: sessões cronometradas de leitura (tempo e páginas lidas). Base da previsão de término pelo tempo por página.
-- Sem esta tabela o site funciona; o Foco salva a página, só a previsão pelo tempo fica de fora.
CREATE TABLE IF NOT EXISTS focus_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, day TEXT NOT NULL, seconds INTEGER NOT NULL, pages INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS focus_sessions_user_book ON focus_sessions (user_id, book_key);
