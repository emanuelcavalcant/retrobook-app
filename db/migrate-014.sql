-- Ao vivo: quem está com o timer do Foco correndo agora. Uma linha por pessoa; some no pause ou quando o aviso vence (until).
-- Sem esta tabela o site funciona igual, só sem o "Ao vivo" no card Lendo agora do perfil.
CREATE TABLE IF NOT EXISTS focus_live (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL);
