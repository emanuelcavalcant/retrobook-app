// Helpers shared by the /api functions. No route: this file exports no onRequest handler.
export const SESSION_COOKIE = 'rb_session';
export const STATE_COOKIE = 'rb_oauth_state';
export const FLAG_COOKIE = 'rb_in'; // readable by the page, so it only calls /api/me when someone is logged in
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

export function getCookie(request, name) {
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export function cookie(name, value, maxAge, httpOnly = true) {
  return `${name}=${value}; Path=/; Secure; SameSite=Lax; Max-Age=${maxAge}${httpOnly ? '; HttpOnly' : ''}`;
}

export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function currentUser(env, request) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const hash = await sha256(token), find = bio => env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.avatar_url, u.photo_at, u.handle, u.handle_set_at, u.display_name, u.banner, u.private, u.created_at${bio}
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(hash, Date.now()).first();
  return find(', u.bio').catch(e => { if (!/no such column/i.test(String(e?.message))) throw e; return find(''); }); // sem a migrate-023, todo mundo continua entrando
}

export const HANDLE_LOCK_MS = 30 * 24 * 60 * 60 * 1000;

// Public shape of the logged-in person, used by /api/me and after profile edits.
// Número da conta de quem criou o RetroBook: só ela leva a tag Criador no perfil (o @ pode mudar de dono; o número, não).
export const CREATOR_ID = 1;

export function publicUser(u) {
  return {
    name: u.display_name || u.name, email: u.email,
    avatar: u.photo_at ? `/api/img?u=${u.id}&k=avatar&v=${u.photo_at}` : u.avatar_url, hasPhoto: Boolean(u.photo_at),
    handle: u.handle, banner: u.banner, bio: u.bio || '', private: !!u.private, creator: u.id === CREATOR_ID,
    handleChangeAt: u.handle && u.handle_set_at ? u.handle_set_at + HANDLE_LOCK_MS : null
  };
}

// Cores da conta {theme, accent, palette}, ou null se a pessoa nunca escolheu (ou o banco ainda está sem a migrate-010).
export const bioOf = (env, id) => env.DB.prepare('SELECT bio FROM users WHERE id = ?').bind(id).first().then(r => r?.bio || '', () => ''); // sem a migrate-023: vazia
export const themeOf = (env, id) => env.DB.prepare('SELECT theme, accent, palette FROM user_theme WHERE user_id = ?').bind(id).first().catch(() => null);

// Reads a small JSON body; returns null if it is not JSON or too big.
export async function readJson(request, max = 4000) {
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return null;
  const raw = await request.text();
  if (raw.length > max) return null;
  try { const d = JSON.parse(raw); return d && typeof d === 'object' ? d : null; } catch { return null; }
}

// Leitura feita sem internet e enviada depois: ago = há quantos ms ela foi salva no aparelho (até 30 dias). Sem ago, é agora.
export const whenOf = d => Date.now() - (Number.isInteger(d?.ago) && d.ago > 0 ? Math.min(d.ago, 30 * 864e5) : 0);

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

// Trecho SQL: a pessoa (coluna informada) pediu para excluir a conta. Nos 30 dias de espera ela some para todo mundo; entrar de novo (signIn) traz tudo de volta.
// O delete_at de fora (NULL) vale quando o banco ainda não tem a coluna da migrate-015: ninguém está saindo e nada quebra.
export const LEAVING = col => `EXISTS (SELECT 1 FROM (SELECT NULL AS delete_at) WHERE (SELECT delete_at FROM users lv WHERE lv.id = ${col}) IS NOT NULL)`;

// id de quem tem esse @ (perfil público), ou null.
// Com request: devolve null também se quem pede e essa pessoa se bloquearam (para quem foi bloqueado, o perfil some).
export async function userIdByHandle(env, handle, request) {
  const h = String(handle || '').toLowerCase().slice(0, 40);
  const id = h ? (await env.DB.prepare(`SELECT id FROM users u WHERE handle = ? AND NOT ${LEAVING('u.id')}`).bind(h).first())?.id ?? null : null;
  if (!id || !request) return id;
  const me = await currentUser(env, request);
  return me && await isBlocked(env, me.id, id) ? null : id;
}

// Bloqueio vale nos dois sentidos: nenhum dos dois vê, segue, curte, comenta ou reposta o outro. Conta em exclusão (b) conta como bloqueada.
export async function isBlocked(env, a, b) {
  return !!(await env.DB.prepare(`SELECT 1 WHERE EXISTS (SELECT 1 FROM blocks WHERE (blocker_id = ?1 AND blocked_id = ?2) OR (blocker_id = ?2 AND blocked_id = ?1)) OR ${LEAVING('?2')}`).bind(a, b).first());
}
// Trecho SQL: o autor (coluna informada) não tem bloqueio com ?1 (quem está vendo) nem está excluindo a conta.
export const NOT_BLOCKED = col => `NOT EXISTS (SELECT 1 FROM blocks bk WHERE (bk.blocker_id = ?1 AND bk.blocked_id = ${col}) OR (bk.blocker_id = ${col} AND bk.blocked_id = ?1)) AND NOT ${LEAVING(col)}`;

// Limite contra spam, por conta. Vai no WHERE do INSERT, para pedidos ao mesmo tempo não passarem por cima dele.
// shortcut: comments não tem índice por pessoa (a conta lê a tabela toda); criar idx_comments_user(user_id, created_at) se passar de uns 10 mil comentários.
const LIMITS = { comments: [10, 200], posts: [10, 60], stories: [10, 30], follows: [30, 200], follow_requests: [30, 200], club_members: [10, 50], club_asks: [10, 50], club_messages: [20, 500], contact_messages: [3, 10] }; // [por minuto, por dia]
export const hasRoom = (table, userId) => {
  const n = ms => `(SELECT COUNT(*) FROM ${table} WHERE ${table.startsWith('follow') ? 'follower_id' : 'user_id'} = ${Number(userId)} AND created_at > ${Date.now() - ms})`;
  return `${n(6e4)} < ${LIMITS[table][0]} AND ${n(864e5)} < ${LIMITS[table][1]}`;
};
export const tooFast = () => json({ error: 'Você fez isso muitas vezes seguidas. Espere um pouco e tente de novo.' }, 429);

// Perfil privado: só a própria pessoa e quem ela aceitou veem estante, posts e o resto. meId 0 = visitante.
export const CAN_SEE = col => `(${col} = ?1 OR NOT EXISTS (SELECT 1 FROM users pu WHERE pu.id = ${col} AND pu.private = 1) OR EXISTS (SELECT 1 FROM follows pf WHERE pf.follower_id = ?1 AND pf.followee_id = ${col}))`;
// Quando a pessoa começou e terminou cada livro: só ela e quem a segue veem, mesmo em perfil público.
export const seesDates = async (env, meId, id) => meId === id || !!meId && !!await env.DB.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?').bind(meId, id).first();
export async function canSee(env, meId, id) {
  return !!(await env.DB.prepare(`SELECT ${CAN_SEE('?2')} AS ok`).bind(meId || 0, id).first()).ok;
}
// Trecho SQL: ?1 vê o comentário (c = apelido da tabela). Comentário de perfil privado só aparece para quem foi aceito e para quem está na conversa: o dono do post, quem foi respondido e quem foi mencionado.
export const SEES_COMMENT = c => `(${NOT_BLOCKED(`${c}.user_id`)} AND (${CAN_SEE(`${c}.user_id`)} OR EXISTS (SELECT 1 FROM posts op WHERE op.id = ${c}.post_id AND op.user_id = ?1) OR EXISTS (SELECT 1 FROM comment_notes cn WHERE cn.comment_id = ${c}.id AND cn.user_id = ?1)))`;
// O post de `owner` não aparece para `meId`: bloqueio ou perfil privado.
export const isHidden = async (env, meId, owner) => await isBlocked(env, meId, owner) || !await canSee(env, meId, owner);
// Para os GET ?handle=<@> do perfil: {id, me} (me: quem está vendo, 0 = visitante) ou {error: resposta pronta} (não existe, bloqueio ou privado).
// Tudo numa consulta só: abrir um perfil chama isto em cinco rotas ao mesmo tempo.
export async function profileOf(env, request, handle) {
  const me = (await currentUser(env, request))?.id || 0, h = String(handle || '').toLowerCase().slice(0, 40);
  const u = h && await env.DB.prepare(`SELECT u.id, ${CAN_SEE('u.id')} AS ok FROM users u WHERE u.handle = ?2 AND ${NOT_BLOCKED('u.id')}`).bind(me, h).first();
  if (!u) return { error: json({ error: 'Pessoa não encontrada.' }, 404) };
  return u.ok ? { id: u.id, me } : { error: json({ error: 'Este perfil é privado.' }, 403) };
}

// Cria ou atualiza a pessoa pelos dados do Google (ou do Facebook, com sub 'fb:<id>') e abre uma sessão. Devolve os cookies de login.
// Se o login (sub) foi ligado a uma conta em Configurações → Contas de login, entra nessa conta.
export async function signIn(env, info) {
  const now = Date.now();
  const linked = await env.DB.prepare('SELECT user_id FROM user_logins WHERE sub = ?').bind(String(info.sub)).first().catch(noLogins);
  if (linked) await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now, linked.user_id).run();
  const user = linked ? { id: linked.user_id } : await env.DB.prepare(
    `INSERT INTO users (google_sub, email, name, avatar_url, created_at, last_login_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?5)
     ON CONFLICT(google_sub) DO UPDATE SET
       email = excluded.email, name = excluded.name,
       avatar_url = excluded.avatar_url, last_login_at = excluded.last_login_at
     RETURNING id`
  ).bind(String(info.sub), info.email || null, info.name || null, info.picture || null, now).first();
  // Pediu para excluir a conta e entrou de novo antes dos 30 dias: a exclusão é cancelada.
  await env.DB.prepare('UPDATE users SET delete_at = NULL WHERE id = ? AND delete_at IS NOT NULL').bind(user.id).run()
    .catch(e => { if (!/no such column: delete_at/i.test(String(e?.message))) throw e; }); // banco ainda sem a migrate-015
  const token = randomToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(user.id, now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .bind(await sha256(token), user.id, now, now + SESSION_SECONDS * 1000)
  ]);
  return [cookie(SESSION_COOKIE, token, SESSION_SECONDS), cookie(FLAG_COOKIE, '1', SESSION_SECONDS, false)];
}

// Banco ainda sem a migrate-017: ninguém tem login extra.
const noLogins = e => { if (/no such table: user_logins/i.test(String(e?.message))) return null; throw e; };

// Logins da conta: o principal (users.google_sub) e os ligados depois. sub do Google, ou 'fb:<id>' do Facebook.
export async function loginsOf(env, id) {
  const main = await env.DB.prepare('SELECT google_sub AS sub, email FROM users WHERE id = ?').bind(id).first();
  const { results = [] } = await env.DB.prepare('SELECT sub, email FROM user_logins WHERE user_id = ? ORDER BY created_at').bind(id).all().catch(noLogins) || {};
  return [main, ...results].filter(Boolean).map(l => ({ provider: l.sub.startsWith('fb:') ? 'facebook' : 'google', email: l.email || null }));
}

// Fim do login do Google ou do Facebook. state 'link.<...>' = a pessoa já entrou e quer ligar este login à conta dela.
export async function finishLogin(env, request, origin, state, info) {
  if (!state.startsWith('link.')) return backToSite(origin, await signIn(env, info));
  const me = await currentUser(env, request);
  if (!me) return backToSite(origin, [], true);
  const sub = String(info.sub);
  const owner = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ?').bind(sub).first()
    || await env.DB.prepare('SELECT user_id AS id FROM user_logins WHERE sub = ?').bind(sub).first().catch(noLogins);
  if (owner) return backToSite(origin, [], owner.id === me.id ? 'ligada' : 'usada'); // já é desta conta, ou já entra em outra
  try {
    await env.DB.prepare('INSERT INTO user_logins (sub, user_id, email, created_at) VALUES (?, ?, ?, ?)').bind(sub, me.id, info.email || null, Date.now()).run();
  } catch (e) { noLogins(e); return backToSite(origin, [], true); } // banco ainda sem a migrate-017
  return backToSite(origin, [], 'ligada');
}

// Volta para o site depois do login (Google ou Facebook), com os cookies da sessão ou o aviso (?login=erro|ligada|usada).
export function backToSite(origin, cookies, error) {
  const headers = new Headers({ Location: `${origin}/${error ? `?login=${error === true ? 'erro' : error}` : ''}#home` });
  headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0));
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

// Capa de livro aceita: link https ou capa enviada pela própria pessoa (/api/img?...).
export const safeCover = v => (typeof v === 'string' && (v.startsWith('https://') || v.startsWith('/api/img?')) ? v.trim().slice(0, 600) : '');
