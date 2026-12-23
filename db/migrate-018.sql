-- Conquistas e nível. Rode uma vez no console do D1. Sem estas tabelas o site segue igual, só sem as conquistas.
-- kind: qual conquista (lista em functions/_conquistas.js). grade: 1 Bronze, 2 Prata, 3 Ouro, 4 Diamante (raras e secretas: sempre 1). seen 0 = a animação ainda não apareceu.
CREATE TABLE IF NOT EXISTS achievements (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, grade INTEGER NOT NULL DEFAULT 1, note TEXT, seen INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, kind, grade));
-- picks: os 3 destaques do perfil (JSON). level: maior nível já mostrado.
CREATE TABLE IF NOT EXISTS achievement_state (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, picks TEXT, level INTEGER NOT NULL DEFAULT 1);
