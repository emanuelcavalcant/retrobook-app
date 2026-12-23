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
  shelf_order   TEXT           -- ordem dos blocos de Minhas estantes no perfil (JSON: "top", "read", "ab" e ids de estantes)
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
  rating     REAL NOT NULL CHECK (rating BETWEEN 0.5 AND 5),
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
