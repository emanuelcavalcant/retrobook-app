// Notificação no celular (Web Push). Sem rota: este arquivo não exporta onRequest.
// O aviso vai vazio, sem texto: o sw.js busca /api/notifications e mostra a notificação mais nova. Assim não precisa criptografar nada.
// As chaves VAPID se criam sozinhas no primeiro uso e ficam no D1 (push_vapid, db/migrate-021.sql). Sem a tabela, nada é enviado e nada quebra.

const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Só os serviços de push dos navegadores (Chrome/Android, Firefox, Safari/iPhone, Edge): o servidor nunca chama outro endereço.
export const PUSH_HOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
export const okEndpoint = e => { try { const u = new URL(e); return u.protocol === 'https:' && PUSH_HOST.test(u.hostname) && e.length <= 800; } catch { return false; } };

// {pub, key}: a chave pública (vai para o navegador) e a privada (assina). Cria as duas na primeira vez.
export async function vapid(env) {
  let row = await env.DB.prepare('SELECT pub, jwk FROM push_vapid WHERE id = 1').first();
  if (!row) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
    const pub = b64u(await crypto.subtle.exportKey('raw', k.publicKey)), jwk = JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey));
    await env.DB.prepare('INSERT INTO push_vapid (id, pub, jwk) VALUES (1, ?, ?) ON CONFLICT DO NOTHING').bind(pub, jwk).run();
    row = await env.DB.prepare('SELECT pub, jwk FROM push_vapid WHERE id = 1').first(); // duas chamadas ao mesmo tempo: vale a que gravou primeiro
  }
  return { pub: row.pub, key: await crypto.subtle.importKey('jwk', JSON.parse(row.jwk), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
}

async function jwt(key, aud) {
  const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const head = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://retrobookapp.pages.dev' })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head)); // já vem no formato r||s do JWT
  return `${head}.${b64u(sig)}`;
}

async function send(env, ids) {
  ids = [...new Set(ids.filter(Number.isInteger))]; if (!ids.length) return;
  const { results: subs } = await env.DB.prepare(`SELECT endpoint FROM push_subs WHERE user_id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
  if (!subs.length) return;
  const { pub, key } = await vapid(env), tokens = new Map();
  await Promise.all(subs.map(async ({ endpoint }) => {
    const aud = new URL(endpoint).origin;
    if (!tokens.has(aud)) tokens.set(aud, jwt(key, aud));
    const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: `vapid t=${await tokens.get(aud)}, k=${pub}`, TTL: '86400', Urgency: 'normal' }, body: '' }).catch(() => null);
    if (r && (r.status === 404 || r.status === 410)) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(endpoint).run(); // a pessoa desativou ou trocou de navegador
  }));
}

// Avisa essas pessoas (ids) por trás, sem atrasar a resposta. Erro aqui nunca derruba a curtida, o comentário etc.
export function pushTo(ctx, ids) {
  const p = send(ctx.env, ids).catch(() => {});
  if (ctx.waitUntil) ctx.waitUntil(p);
  return p;
}
