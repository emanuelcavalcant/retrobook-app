// Cria pessoas com sessão aberta e monta pedidos como o navegador faria.
import { sha256 } from '../../functions/_auth.js';

let n = 0;
export async function pessoa(env, { handle, privado = false } = {}) {
  n++;
  const now = Date.now(), token = `token-${n}`;
  const { id } = env.DB.sqlite.prepare(`INSERT INTO users (google_sub, name, created_at, last_login_at, handle, private)
    VALUES (?, ?, ?, ?, ?, ?) RETURNING id`).get(`g${n}`, `Pessoa ${n}`, now, now, handle || `pessoa${n}`, privado ? 1 : 0);
  env.DB.sqlite.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(await sha256(token), id, now, now + 864e5);
  return { id, token, handle: handle || `pessoa${n}` };
}

export function pedido(path, { quem, method = 'GET', body } = {}) {
  const headers = {};
  if (quem) headers.Cookie = `rb_session=${quem.token}`;
  if (body) headers['Content-Type'] = 'application/json';
  return new Request(`https://retrobook.test${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
}
