-- ISBN dos livros que ficam fora das leituras (Meus livros, Quero ler, listas e volumes de saga). Pode rodar mais de uma vez.
CREATE TABLE IF NOT EXISTS book_isbn (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, isbn TEXT NOT NULL DEFAULT '', PRIMARY KEY (user_id, book_key));
