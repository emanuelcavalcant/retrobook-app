-- Contato: as mensagens que as pessoas mandam para o dono do site, lidas no painel (api/painel.js). Pode rodar mais de uma vez.
-- email: o que a pessoa escreveu para receber a resposta. images: quantas imagens foram junto (ficam no R2, em contact/<id>/<n>). status: nova, lida, andamento ou concluida.
CREATE TABLE IF NOT EXISTS contact_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, body TEXT NOT NULL, email TEXT NOT NULL, device TEXT NOT NULL DEFAULT '', images INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'nova', created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_contact_messages_user ON contact_messages(user_id, created_at);
