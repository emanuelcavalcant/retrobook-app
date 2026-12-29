import { sha256, readJson } from '../_auth.js';
import { deleteMessages, imageKey, noContact } from './contact.js';
import { browse, publishers } from '../_catalogo.js';
import { currentReads } from './posts.js';

// Painel do dono: contas novas, posts novos e quem atualizou os stories, para um HTML guardado fora do site.
// GET /api/painel?aba=contas|posts|stories&limit=50 com o cabeçalho "Authorization: Bearer <chave>".
// GET /api/painel?aba=catalogo&q=&editora=&pagina=1 -> {total, livros}; com editoras=1, também {editoras: [{nome, n}]}.
// GET /api/painel?aba=mensagens&situacao=&antes=<id> -> {novas, contas: {situação: quantas}, itens}: o que chegou pelo Contato. aba=imagem&id=&n= -> a imagem n da mensagem.
// POST /api/painel {acao: 'situacao', id, situacao} | {acao: 'apagar', id} | {acao: 'tester', id, on}: tester dá ou tira a insígnia Beta Tester de quem escreveu a mensagem.
// A chave fica só na variável ADMIN_KEY do Cloudflare (nunca no repositório). Sem ela, a rota não existe.
// Devolve só o que o painel mostra. Nunca o e-mail da conta: nas mensagens vai o que a pessoa escreveu para receber a resposta.
const SITE = 'https://retrobookapp.pages.dev';
const DAY = 86_400_000;
const CORS = {
  'Access-Control-Allow-Origin': '*', // a chave vai no cabeçalho, não em cookie: o HTML pode estar em qualquer lugar
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};
const reply = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const foto = u => u.photo_at ? `${SITE}/api/img?u=${u.id}&k=avatar&v=${u.photo_at}` : (u.avatar_url || null);
const pessoa = u => ({ handle: u.handle || null, foto: foto(u), perfil: u.handle ? `${SITE}/@${u.handle}` : null, privado: !!u.private });
// Quantos desde 24 h, 7 dias e 30 dias, pela coluna de data (ms) da consulta.
const counts = (env, sql, now) => env.DB.prepare(`SELECT COUNT(*) AS total, SUM(t >= ?1) AS dia, SUM(t >= ?2) AS semana, SUM(t >= ?3) AS mes FROM (${sql})`)
  .bind(now - DAY, now - 7 * DAY, now - 30 * DAY).first();
const num = c => ({ total: c?.total || 0, dia: c?.dia || 0, semana: c?.semana || 0, mes: c?.mes || 0 });

export const onRequestOptions = ({ env }) => env.ADMIN_KEY ? new Response(null, { status: 204, headers: CORS }) : new Response('Not found', { status: 404 });

// Resposta pronta para quem não tem a chave, ou null.
async function barred(request, env) {
  if (!env.ADMIN_KEY) return new Response('Not found', { status: 404 });
  const sent = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  // Compara os hashes para o tempo da comparação não entregar a chave aos poucos.
  return !sent || await sha256(sent) !== await sha256(env.ADMIN_KEY) ? reply({ error: 'Chave errada.' }, 401) : null;
}
const SITUACOES = ['nova', 'lida', 'andamento', 'concluida'];

export async function onRequestPost({ request, env }) {
  const no = await barred(request, env); if (no) return no;
  const d = await readJson(request, 1000), id = Number.isInteger(d?.id) ? d.id : 0;
  const m = id && await env.DB.prepare('SELECT user_id FROM contact_messages WHERE id = ?').bind(id).first();
  if (!m) return reply({ error: 'Esta mensagem não existe mais.' }, 404);
  if (d.acao === 'situacao' && SITUACOES.includes(d.situacao)) await env.DB.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').bind(d.situacao, id).run();
  else if (d.acao === 'apagar') await deleteMessages(env, 'id', id);
  else if (d.acao === 'tester') await (d.on ? env.DB.prepare("INSERT OR IGNORE INTO achievements (user_id, kind, grade, created_at) VALUES (?, 'beta', 1, ?)").bind(m.user_id, Date.now()) : env.DB.prepare("DELETE FROM achievements WHERE user_id = ? AND kind = 'beta'").bind(m.user_id)).run(); // a animação aparece quando a pessoa entrar
  else return reply({ error: 'Pedido inválido.' }, 400);
  return reply({ ok: true });
}

export async function onRequestGet({ request, env }) {
  const no = await barred(request, env); if (no) return no;

  const q = new URL(request.url).searchParams, aba = q.get('aba') || 'contas';
  const limit = Math.min(Math.max(Number(q.get('limit')) || 50, 1), 200), now = Date.now();

  if (aba === 'contas') {
    const [rows, c] = await Promise.all([
      env.DB.prepare('SELECT id, handle, avatar_url, photo_at, private, created_at FROM users ORDER BY created_at DESC, id DESC LIMIT ?').bind(limit).all(),
      counts(env, 'SELECT created_at AS t FROM users', now),
    ]);
    return reply({ now, ...num(c), itens: rows.results.map(u => ({ ...pessoa(u), em: u.created_at })) });
  }

  if (aba === 'posts') {
    // Sem reposts simples (só repetem o original) e sem resenhas importadas (têm a data antiga do Skoob).
    const WHERE = "p.kind <> 'repost' AND json_extract(p.extra, '$.imported') IS NULL";
    const [rows, c] = await Promise.all([
      env.DB.prepare(`SELECT p.kind, p.book_title AS livro, p.rating, p.body, p.extra, p.created_at, u.id, u.handle, u.avatar_url, u.photo_at, u.private
        FROM posts p JOIN users u ON u.id = p.user_id WHERE ${WHERE} ORDER BY p.created_at DESC, p.id DESC LIMIT ?`).bind(limit).all(),
      counts(env, `SELECT p.created_at AS t FROM posts p WHERE ${WHERE}`, now),
    ]);
    return reply({ now, ...num(c), itens: rows.results.map(r => {
      let extra = null; try { extra = r.extra ? JSON.parse(r.extra) : null; } catch {}
      const tipo = r.kind === 'text' && extra?.cite ? 'citation' : r.kind === 'text' && extra?.streak ? 'streak' : r.kind;
      return { ...pessoa(r), em: r.created_at, tipo, livro: r.livro || null, nota: r.rating || null, texto: String(r.body || '').slice(0, 180) };
    }) });
  }

  if (aba === 'stories') {
    // O story de cada pessoa é o livro "lendo" da estante e as páginas da semana (as rodinhas do feed).
    // Última atualização = a mais recente entre salvar a estante e atualizar o progresso de um livro.
    const LAST = `SELECT u.id, u.handle, u.avatar_url, u.photo_at, u.private,
        MAX(COALESCE(l.updated_at, 0), COALESCE((SELECT MAX(e.updated_at) FROM book_edits e WHERE e.user_id = u.id), 0)) AS t,
        (SELECT MAX(r.day) FROM reading_days r WHERE r.user_id = u.id AND r.pages > 0) AS dia_leitura
      FROM users u LEFT JOIN user_library l ON l.user_id = u.id`;
    const [rows, c] = await Promise.all([
      env.DB.prepare(`SELECT * FROM (${LAST}) WHERE t > 0 ORDER BY t DESC LIMIT ?`).bind(limit).all().then(r => r.results),
      counts(env, `SELECT t FROM (${LAST}) WHERE t > 0`, now),
    ]);
    const ids = rows.map(r => r.id), at = ids.map(() => '?').join(',');
    let lendo = new Map();
    if (ids.length) {
      const [reading, left] = (await env.DB.batch([
        `SELECT l.user_id AS uid, json_extract(j.value, '$.title') AS title, json_extract(j.value, '$.author') AS author, json_extract(j.value, '$.pct') AS pct
          FROM user_library l, json_each(l.data) j WHERE l.user_id IN (${at}) AND json_extract(j.value, '$.status') = 'reading' ORDER BY l.user_id, j.key`,
        `SELECT s.user_id AS uid, b.book_key AS k FROM shelf_books b JOIN shelves s ON s.id = b.shelf_id
          WHERE s.user_id IN (${at}) AND s.kind = 'custom' AND lower(trim(s.name)) = 'abandonados'`,
      ].map(sql => env.DB.prepare(sql).bind(...ids)))).map(r => r.results);
      lendo = currentReads(reading, left);
    }
    return reply({ now, ...num(c), itens: rows.map(u => {
      const b = lendo.get(u.id);
      return { ...pessoa(u), em: u.t, livro: b?.title || null, pct: b ? Math.round(b.pct || 0) : null, diaLeitura: u.dia_leitura || null };
    }) });
  }

  if (aba === 'mensagens') {
    const situacao = q.get('situacao') || '', antes = Number(q.get('antes')) || Number.MAX_SAFE_INTEGER;
    const [n, rows] = await Promise.all([
      env.DB.prepare('SELECT status, COUNT(*) AS n FROM contact_messages GROUP BY status').all().catch(noContact),
      env.DB.prepare(`SELECT m.id AS mid, m.kind, m.body, m.email, m.device, m.images, m.status, m.created_at AS em, u.id, u.handle, COALESCE(u.display_name, u.name) AS nome, u.avatar_url, u.photo_at, u.private,
          EXISTS (SELECT 1 FROM achievements a WHERE a.user_id = u.id AND a.kind = 'beta') AS tester
        FROM contact_messages m JOIN users u ON u.id = m.user_id WHERE m.id < ?1 AND (?2 = '' OR m.status = ?2) ORDER BY m.id DESC LIMIT ?3`).bind(antes, situacao, limit).all().catch(noContact),
    ]);
    return reply({ now, contas: Object.fromEntries(n.results.map(r => [r.status, r.n])), itens: rows.results.map(m => ({ ...pessoa(m), id: m.mid, nome: m.nome || '', tipo: m.kind, texto: m.body, email: m.email, aparelho: m.device, imagens: m.images, situacao: m.status, em: m.em, tester: !!m.tester })) });
  }

  if (aba === 'imagem') {
    const img = await env.IMAGES?.get(imageKey(Number(q.get('id')) || 0, Number(q.get('n')) || 0));
    return img ? new Response(img.body, { headers: { ...CORS, 'Content-Type': img.httpMetadata?.contentType || 'image/jpeg', 'Cache-Control': 'no-store' } }) : reply({ error: 'Imagem não encontrada.' }, 404);
  }

  if (aba === 'catalogo') {
    const get = k => (q.get(k) || '').slice(0, 200), pagina = Math.min(Math.max(Math.floor(Number(q.get('pagina'))) || 1, 1), 5000);
    const [found, editoras] = await Promise.all([browse(env, { q: get('q'), editora: get('editora'), pagina }), q.get('editoras') === '1' ? publishers(env) : null]);
    return reply({ now, ...found, ...(editoras && { editoras }) });
  }

  return reply({ error: 'Aba desconhecida.' }, 400);
}
