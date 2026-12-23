-- Respostas, menções e repost de comentário. Rode uma vez no console do D1, ANTES de publicar o código que usa isto.
ALTER TABLE comments ADD COLUMN parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE;
ALTER TABLE posts ADD COLUMN comment_id INTEGER REFERENCES comments(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_posts_comment ON posts(comment_id);
CREATE TABLE IF NOT EXISTS comment_notes (comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('reply','mention')), PRIMARY KEY (comment_id, user_id));
CREATE INDEX IF NOT EXISTS idx_comment_notes_user ON comment_notes(user_id);
