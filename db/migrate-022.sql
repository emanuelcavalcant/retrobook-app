-- Resenha importada sem estrelas: a nota passa a aceitar 0 (sem nota). Copia as resenhas para a tabela nova sem perder nada.
-- Sem ela o site funciona; só as resenhas sem estrelas ficam fora da aba Resenhas (entram como post).
CREATE TABLE reviews_new (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, title TEXT NOT NULL, author TEXT, cover_url TEXT, rating REAL NOT NULL CHECK (rating = 0 OR rating BETWEEN 0.5 AND 5), body TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, book_key));
INSERT INTO reviews_new (user_id, book_key, title, author, cover_url, rating, body, created_at, updated_at) SELECT user_id, book_key, title, author, cover_url, rating, body, created_at, updated_at FROM reviews;
DROP TABLE reviews;
ALTER TABLE reviews_new RENAME TO reviews;
