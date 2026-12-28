-- Catálogo próprio de livros. Banco separado do das contas (binding CATALOG): a busca por texto usa tabela virtual, e o "d1 export" não copia banco que tem uma.
-- As linhas saem de catalogo/para-o-site.py; as capas ficam no R2, em catalogo/<capa>.
CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY, isbn TEXT, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', publisher TEXT NOT NULL, genres TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, year TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', saga TEXT NOT NULL DEFAULT '', volume TEXT NOT NULL DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS books_isbn ON books(isbn) WHERE isbn IS NOT NULL;
CREATE INDEX IF NOT EXISTS books_title ON books(title COLLATE NOCASE);
-- País de cada autor, com o nome que está em assets/world.json. key: o nome sem acento, espaço nem pontuação. Sai de catalogo/autores/.
CREATE TABLE IF NOT EXISTS authors (key TEXT PRIMARY KEY, name TEXT NOT NULL, country TEXT NOT NULL) WITHOUT ROWID;
CREATE VIRTUAL TABLE IF NOT EXISTS books_fts USING fts5(title, author, content='books', content_rowid='id', tokenize='unicode61 remove_diacritics 2');
