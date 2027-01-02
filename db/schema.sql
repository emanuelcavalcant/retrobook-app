-- RetroBook: tabelas do login. Rode uma vez no console do D1 (Cloudflare > D1 > retrobook > Console).
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub    TEXT NOT NULL UNIQUE, -- id do login: o 'sub' do Google, ou 'fb:<id>' para quem entra com o Facebook
  email         TEXT,
  name          TEXT,
  avatar_url    TEXT,
  created_at    INTEGER NOT NULL,
  last_login_at INTEGER NOT NULL,
  handle        TEXT,          -- @usuário (minúsculo, único)
  handle_set_at INTEGER,       -- quando o @ foi escolhido/trocado (trava de 30 dias)
  display_name  TEXT,          -- nome editado pela pessoa (o "name" vem do Google a cada login)
  banner        TEXT,          -- capa do perfil: "preset:<id>", URL https ou /api/img (enviada)
  photo_at      INTEGER,       -- versão da foto enviada; sem ela, usa avatar_url do Google
  notif_seen_at INTEGER NOT NULL DEFAULT 0, -- notificações vistas até (ms)
  private       INTEGER NOT NULL DEFAULT 0, -- 1 = só quem foi aceito vê o perfil
  delete_at     INTEGER,       -- Excluir minha conta: apagada nesta data (ms), se a pessoa não entrar de novo antes
  shelf_order   TEXT,          -- ordem dos blocos de Minhas estantes no perfil (JSON: "top", "read", "ab" e ids de estantes)
  bio           TEXT           -- biografia do perfil
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_handle ON users(handle);

-- @ que a pessoa já usou e trocou: ela nunca pode voltar a ele (outras pessoas podem).
CREATE TABLE IF NOT EXISTS handle_history (
  handle      TEXT NOT NULL,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  released_at INTEGER NOT NULL,
  PRIMARY KEY (handle, user_id)
);

-- Só o hash do token fica salvo: mesmo quem ler o banco não consegue entrar na conta de ninguém.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Resenhas: uma por livro por pessoa (book_key = título + autor normalizados).
CREATE TABLE IF NOT EXISTS reviews (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_key   TEXT NOT NULL,
  title      TEXT NOT NULL,
  author     TEXT,
  cover_url  TEXT,
  rating     REAL NOT NULL CHECK (rating = 0 OR rating BETWEEN 0.5 AND 5), -- 0 = resenha importada sem nota
  body       TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, book_key)
);

-- Páginas da edição e página atual corrigidas pela pessoa.
CREATE TABLE IF NOT EXISTS book_edits (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, pages INTEGER NOT NULL, current_page INTEGER, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, book_key));

-- Rede social: posts do feed (resenha, progresso, retrospectiva, texto, repost e repost com comentário) e curtidas.
-- repost/quote apontam para o post original em ref_id; um repost simples por pessoa por post.
CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('review','reading','retro','sticker','text','repost','quote')), book_title TEXT, book_author TEXT, book_cover TEXT, book_genre TEXT, rating INTEGER, pct INTEGER, body TEXT NOT NULL DEFAULT '', extra TEXT, ref_id INTEGER REFERENCES posts(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, comment_id INTEGER REFERENCES comments(id) ON DELETE SET NULL);
CREATE INDEX IF NOT EXISTS idx_posts_ref ON posts(ref_id);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id, id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_one_repost ON posts(user_id, ref_id) WHERE kind = 'repost';
CREATE TABLE IF NOT EXISTS likes (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, post_id));
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
CREATE TABLE IF NOT EXISTS follows (follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (follower_id, followee_id), CHECK (follower_id <> followee_id));
CREATE INDEX IF NOT EXISTS idx_follows_followee ON follows(followee_id);

-- Pedidos para seguir perfis privados (users.private = 1), até a pessoa aceitar ou recusar.
CREATE TABLE IF NOT EXISTS follow_requests (follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (follower_id, followee_id), CHECK (follower_id <> followee_id));
CREATE INDEX IF NOT EXISTS idx_follow_requests_followee ON follow_requests(followee_id);

-- Foto e capa enviadas pela pessoa (photo_at = versão da foto; sem ela, usa a foto do Google).
CREATE TABLE IF NOT EXISTS user_images (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('avatar','banner')), mime TEXT NOT NULL, data BLOB NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, kind));

-- Estantes ("Quero ler" + as criadas pela pessoa, com ordem) e dias com leitura registrada (sequência).
CREATE TABLE IF NOT EXISTS shelves (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'custom' CHECK (kind IN ('want','custom')), position INTEGER NOT NULL DEFAULT 0, private INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_shelves_user ON shelves(user_id, position);
CREATE TABLE IF NOT EXISTS shelf_books (shelf_id INTEGER NOT NULL REFERENCES shelves(id) ON DELETE CASCADE, book_key TEXT NOT NULL, title TEXT NOT NULL, author TEXT, cover TEXT, position INTEGER NOT NULL DEFAULT 0, added_at INTEGER NOT NULL, PRIMARY KEY (shelf_id, book_key));
CREATE TABLE IF NOT EXISTS reading_days (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, pages INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day));
CREATE TABLE IF NOT EXISTS post_images (post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE, mime TEXT NOT NULL, data BLOB NOT NULL);
-- Cópia da estante de leituras (lidos/lendo) que o aparelho da pessoa envia, para o perfil público.
CREATE TABLE IF NOT EXISTS user_library (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, created_at INTEGER NOT NULL, parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_posts_comment ON posts(comment_id);
-- Quem é avisado de cada comentário: a pessoa respondida ou as mencionadas com @ (uma linha, um aviso por pessoa).
CREATE TABLE IF NOT EXISTS comment_notes (comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('reply','mention')), PRIMARY KEY (comment_id, user_id));
CREATE INDEX IF NOT EXISTS idx_comment_notes_user ON comment_notes(user_id);
CREATE TABLE IF NOT EXISTS comment_likes (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, comment_id));
CREATE TABLE IF NOT EXISTS blocks (blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (blocker_id, blocked_id));
CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks(blocked_id);
-- ISBN dos livros fora das leituras; o dos lidos e lendo fica em user_library (migrate-024).
CREATE TABLE IF NOT EXISTS book_isbn (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, isbn TEXT NOT NULL DEFAULT '', PRIMARY KEY (user_id, book_key));
CREATE TABLE IF NOT EXISTS book_covers (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, hash TEXT NOT NULL, book_key TEXT NOT NULL, mime TEXT NOT NULL, data BLOB NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, hash));
-- Páginas avançadas por livro em cada dia (previsão de término).
CREATE TABLE IF NOT EXISTS book_days (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, day TEXT NOT NULL, pages INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, book_key, day));
-- Cores da conta (tema, cor de destaque e paleta): valem em qualquer navegador e aparecem para quem visita o perfil.
CREATE TABLE IF NOT EXISTS user_theme (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, theme TEXT NOT NULL, accent TEXT NOT NULL, palette TEXT NOT NULL);
-- Foco: sessões cronometradas de leitura (previsão de término pelo tempo por página).
CREATE TABLE IF NOT EXISTS focus_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, day TEXT NOT NULL, seconds INTEGER NOT NULL, pages INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS focus_sessions_user_book ON focus_sessions (user_id, book_key);
-- Volumes que a pessoa pôs ou tirou de uma saga (por cima do catálogo).
CREATE TABLE IF NOT EXISTS saga_vols (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, saga TEXT NOT NULL, pos REAL NOT NULL, title TEXT NOT NULL DEFAULT '', author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, saga, pos));
-- Sagas criadas pelos leitores (migrate-013).
CREATE TABLE IF NOT EXISTS custom_sagas (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, name TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS custom_saga_vols (saga_id INTEGER NOT NULL REFERENCES custom_sagas(id) ON DELETE CASCADE, pos REAL NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, isbn TEXT NOT NULL DEFAULT '', tkey TEXT NOT NULL, PRIMARY KEY (saga_id, pos));
CREATE INDEX IF NOT EXISTS custom_saga_vols_isbn ON custom_saga_vols (isbn);
CREATE INDEX IF NOT EXISTS custom_saga_vols_tkey ON custom_saga_vols (tkey);
-- Ao vivo: quem está com o timer do Foco correndo agora (migrate-014).
CREATE TABLE IF NOT EXISTS focus_live (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, book_key TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL);
-- Logins extras da mesma conta (outra conta Google ou o Facebook), ligados em Configurações (migrate-017).
CREATE TABLE IF NOT EXISTS user_logins (sub TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, email TEXT, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_user_logins_user ON user_logins(user_id);

-- Conquistas e nível (functions/_conquistas.js)
-- kind: qual conquista (lista em functions/_conquistas.js). grade: 1 Bronze, 2 Prata, 3 Ouro, 4 Diamante (raras e secretas: sempre 1). seen 0 = a animação ainda não apareceu.
CREATE TABLE IF NOT EXISTS achievements (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, grade INTEGER NOT NULL DEFAULT 1, note TEXT, seen INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, kind, grade));
-- picks: os 3 destaques do perfil (JSON). level: maior nível já mostrado.
CREATE TABLE IF NOT EXISTS achievement_state (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, picks TEXT, level INTEGER NOT NULL DEFAULT 1);

-- Clube do Livro (migrate-020). user_id: quem criou o clube.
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
-- Notificação no celular. push_subs: cada navegador ou celular em que a pessoa ativou as notificações (endpoint é o endereço do serviço de push do navegador).
CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON push_subs(user_id);
-- push_vapid: o par de chaves do RetroBook para assinar os avisos. O próprio site cria na primeira vez; uma linha só (id 1).
CREATE TABLE IF NOT EXISTS push_vapid (id INTEGER PRIMARY KEY CHECK (id = 1), pub TEXT NOT NULL, jwk TEXT NOT NULL);
-- Metas de leitura. Pode rodar mais de uma vez. Sem esta tabela o site segue igual, só sem guardar metas.
-- kind: ano (livros no ano), paginas (por dia), dias (na semana), paises e generos (novos no ano), saga (terminar). year: 0 nas que não têm ano.
-- ref: o que torna a meta única. No ano, o próprio número (dá para ter mais de uma); na saga, a chave dela; nas outras, vazio. title: nome da saga. hidden 1 = a meta do ano não aparece no perfil.
CREATE TABLE IF NOT EXISTS goals (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, year INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL, ref TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, UNIQUE (user_id, kind, year, ref));
-- Contato: as mensagens que as pessoas mandam para o dono do site, lidas no painel (api/painel.js). Pode rodar mais de uma vez.
-- email: o que a pessoa escreveu para receber a resposta. images: quantas imagens foram junto (ficam no R2, em contact/<id>/<n>). status: nova, lida, andamento ou concluida.
CREATE TABLE IF NOT EXISTS contact_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, body TEXT NOT NULL, email TEXT NOT NULL, device TEXT NOT NULL DEFAULT '', images INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'nova', created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_contact_messages_user ON contact_messages(user_id, created_at);
-- Stories de 24 horas: citação (citation) ou comentário sobre um livro (text). Pode rodar mais de uma vez. Sem esta tabela o site segue igual, só sem publicar no story.
-- O que passou de 24 horas não aparece mais e é apagado na próxima visita de qualquer pessoa (api/me.js). page NULL = a pessoa não informou.
CREATE TABLE IF NOT EXISTS stories (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, page INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_stories_user ON stories(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_stories_at ON stories(created_at);
