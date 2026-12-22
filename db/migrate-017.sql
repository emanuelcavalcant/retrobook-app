-- Contas de login: ligar outra conta Google ou o Facebook à mesma conta do RetroBook. Rode uma vez no console do D1.
CREATE TABLE IF NOT EXISTS user_logins (sub TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, email TEXT, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_user_logins_user ON user_logins(user_id);
