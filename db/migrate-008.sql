-- Meia estrela: a nota das resenhas passa a aceitar de 0,5 a 5 (antes, de 1 a 5). Copia as resenhas para a tabela nova sem perder nada.
-- Sem ela o site funciona e aceita meias de 1,5 a 4,5; só a nota de meia estrela sozinha (0,5) fica de fora.
CREATE TABLE reviews_new (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, title TEXT NOT NULL, author TEXT, cover_url TEXT, rating REAL NOT NULL CHECK (rating BETWEEN 0.5 AND 5), body TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, book_key));
INSERT INTO reviews_new (user_id, book_key, title, author, cover_url, rating, body, created_at, updated_at) SELECT user_id, book_key, title, author, cover_url, rating, body, created_at, updated_at FROM reviews;
DROP TABLE reviews;
ALTER TABLE reviews_new RENAME TO reviews;
