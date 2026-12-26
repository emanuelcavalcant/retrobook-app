-- Notificação no celular (Web Push). Rode uma vez no console do D1, ANTES de publicar o código que usa isto.
-- push_subs: cada navegador ou celular em que a pessoa ativou as notificações (endpoint é o endereço do serviço de push do navegador).
CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON push_subs(user_id);
-- push_vapid: o par de chaves do RetroBook para assinar os avisos. O próprio site cria na primeira vez; uma linha só (id 1).
CREATE TABLE IF NOT EXISTS push_vapid (id INTEGER PRIMARY KEY CHECK (id = 1), pub TEXT NOT NULL, jwk TEXT NOT NULL);
