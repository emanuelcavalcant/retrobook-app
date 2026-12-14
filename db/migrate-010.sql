-- Cores da conta (tema, cor de destaque e paleta): valem em qualquer navegador e aparecem para quem visita o perfil.
CREATE TABLE IF NOT EXISTS user_theme (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, theme TEXT NOT NULL, accent TEXT NOT NULL, palette TEXT NOT NULL);
