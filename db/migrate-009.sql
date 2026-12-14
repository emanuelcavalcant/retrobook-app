-- Perfil privado: quem pediu para seguir espera aqui até a pessoa aceitar. Todo mundo começa como público (private = 0).
ALTER TABLE users ADD COLUMN private INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS follow_requests (follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (follower_id, followee_id), CHECK (follower_id <> followee_id));
CREATE INDEX IF NOT EXISTS idx_follow_requests_followee ON follow_requests(followee_id);
