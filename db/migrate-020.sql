-- Clube do Livro. Rode uma vez no console do D1, ANTES de publicar o código que usa isto.
-- clubs.user_id: quem criou o clube. photo_at / cover_at: versão da foto e da capa (as imagens ficam no R2).
CREATE TABLE IF NOT EXISTS clubs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, name TEXT NOT NULL, photo_at INTEGER, cover_at INTEGER, banner TEXT, private INTEGER NOT NULL DEFAULT 0, poll TEXT, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_clubs_owner ON clubs(user_id);
-- club_members.approved 1 = entrou porque um pedido foi aceito (vira aviso no sino).
CREATE TABLE IF NOT EXISTS club_members (club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, admin INTEGER NOT NULL DEFAULT 0, approved INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, PRIMARY KEY (club_id, user_id));
CREATE INDEX IF NOT EXISTS idx_club_members_user ON club_members(user_id, created_at);
-- club_asks: pedidos para entrar. created_at 0 = expulso ou recusado: para voltar, precisa pedir, mesmo no clube aberto.
CREATE TABLE IF NOT EXISTS club_asks (club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (club_id, user_id));
CREATE INDEX IF NOT EXISTS idx_club_asks_user ON club_asks(user_id, created_at);
-- clubs.banner: a capa. NULL = automática (capa da leitura do clube), 'img' = imagem enviada, 'preset:<nome>' ou endereço https de uma capa de livro.
-- clubs.poll: enquete aberta, JSON {at, end, books}. club_votes.book: posição do livro na enquete aberta.
CREATE TABLE IF NOT EXISTS club_votes (club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book INTEGER NOT NULL, PRIMARY KEY (club_id, user_id));
-- Leituras do clube. Dias em AAAA-MM-DD (Brasília); start_day NULL = escolhida, ainda sem data; end_day NULL = sem prazo; closed 1 = encerrada antes do prazo.
-- club_id fica NULL quando o clube é excluído: o XP que os leitores já ganharam continua valendo.
-- by_id: quem definiu a leitura (essa pessoa não recebe o aviso).
-- voters: quem votou na enquete que escolheu o livro, JSON [user_id]. settled 1 = a leitura acabou e o ranking dela foi guardado em club_readers: points, e place de 1 a 3 no pódio. readers e finished: quantos participaram e quantos concluíram.
CREATE TABLE IF NOT EXISTS club_readings (id INTEGER PRIMARY KEY AUTOINCREMENT, club_id INTEGER REFERENCES clubs(id) ON DELETE SET NULL, by_id INTEGER REFERENCES users(id) ON DELETE SET NULL, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', start_day TEXT, end_day TEXT, settled INTEGER NOT NULL DEFAULT 0, readers INTEGER, finished INTEGER, voters TEXT, closed INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_club_readings_club ON club_readings(club_id, start_day);
-- Quem participa de cada leitura. title e author: o livro como está na estante da pessoa. left_day: saiu do clube nesse dia.
-- hidden 1 = a pessoa escondeu o próprio progresso dos outros membros.
CREATE TABLE IF NOT EXISTS club_readers (reading_id INTEGER NOT NULL REFERENCES club_readings(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', joined TEXT NOT NULL, left_day TEXT, points INTEGER, place INTEGER, hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (reading_id, user_id));
CREATE INDEX IF NOT EXISTS idx_club_readers_user ON club_readers(user_id);
-- Conversa do clube.
-- upto: mensagem com spoiler, até que ponto do livro da leitura reading_id, de 0 a 10000 (10000 = o livro todo). NULL = sem spoiler.
CREATE TABLE IF NOT EXISTS club_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, reading_id INTEGER REFERENCES club_readings(id) ON DELETE SET NULL, upto INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_club_messages_club ON club_messages(club_id, id);
CREATE INDEX IF NOT EXISTS idx_club_messages_user ON club_messages(user_id, created_at);
