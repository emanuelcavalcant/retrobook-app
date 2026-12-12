-- Páginas avançadas por livro em cada dia: base da previsão de término. Sem ela o site funciona, só a previsão fica desligada.
CREATE TABLE IF NOT EXISTS book_days (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, day TEXT NOT NULL, pages INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, book_key, day));
