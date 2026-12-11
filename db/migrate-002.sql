ALTER TABLE users ADD COLUMN handle TEXT;
ALTER TABLE users ADD COLUMN handle_set_at INTEGER;
ALTER TABLE users ADD COLUMN display_name TEXT;
ALTER TABLE users ADD COLUMN banner TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_handle ON users(handle);
CREATE TABLE IF NOT EXISTS handle_history (handle TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, released_at INTEGER NOT NULL, PRIMARY KEY (handle, user_id));
CREATE TABLE IF NOT EXISTS reviews (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, title TEXT NOT NULL, author TEXT, cover_url TEXT, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, book_key));
CREATE TABLE IF NOT EXISTS book_edits (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, pages INTEGER NOT NULL, current_page INTEGER, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, book_key));
