import { currentUser, json, randomToken, CREATOR_ID } from '../_auth.js';

// Lista do Skoob num link, feita pela extensão: https://retrobookapp.pages.dev/importar/<código>. Fica no R2 (binding IMAGES), em csv/<código>.
// Só a conta de quem criou o RetroBook gera links. Quem tem o link baixa ou importa, até a validade: o código tem 256 bits e não dá para adivinhar.
const HOURS = 48, MAX = 10_000_000, TOKEN = /^[\w-]{43}$/;
const expired = o => Date.now() - o.uploaded.getTime() > HOURS * 36e5;

// POST /api/csv?perfil=<nome no Skoob> (corpo: o CSV) -> { url, ate }
export async function onRequestPost({ request, env, waitUntil }) {
  // Outro site não consegue mandar este cabeçalho sem a nossa permissão (CORS); a extensão consegue.
  if (request.headers.get('X-RB-Extensao') !== '1') return json({ error: 'Pedido inválido.' }, 403);
  const user = await currentUser(env, request);
  if (!user) return json({ error: 'Entre na sua conta do RetroBook neste navegador e tente de novo.' }, 401);
  if (user.id !== CREATOR_ID) return json({ error: 'Esta conta não pode gerar links.' }, 403);
  if (!env.IMAGES) return json({ error: 'O armazenamento de arquivos não está ligado.' }, 503);
  if (Number(request.headers.get('Content-Length')) > MAX) return json({ error: 'Arquivo grande demais.' }, 413);
  const csv = (await request.text()).replace(/^\uFEFF/, ''); // o Node tira esta marca, a Cloudflare não
  if (csv.length > MAX) return json({ error: 'Arquivo grande demais.' }, 413);
  if (!/^Título,Autor,/.test(csv)) return json({ error: 'Este arquivo não é uma lista do Skoob.' }, 400);
  const token = randomToken(), now = Date.now();
  await env.IMAGES.put(`csv/${token}`, `\uFEFF${csv}`, { // o Excel precisa da marca para ler os acentos
    httpMetadata: { contentType: 'text/csv; charset=utf-8' }, customMetadata: { perfil: encodeURIComponent((new URL(request.url).searchParams.get('perfil') || '').slice(0, 80)) } });
  waitUntil(clean(env));
  return json({ url: `${new URL(request.url).origin}/importar/${token}`, ate: now + HOURS * 36e5 });
}

// GET /api/csv?t=<código> -> o arquivo, para baixar ou importar
export async function onRequestGet({ request, env, waitUntil }) {
  const t = new URL(request.url).searchParams.get('t') || '', key = `csv/${t}`;
  const o = TOKEN.test(t) && env.IMAGES ? await env.IMAGES.get(key) : null;
  if (!o || expired(o)) { if (o) waitUntil(env.IMAGES.delete(key)); return json({ error: 'Este link não vale mais.' }, 404); }
  return new Response(o.body, { headers: {
    'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="skoob-para-retrobook.csv"', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-RB-Perfil': o.customMetadata?.perfil || '',
  } });
}

// shortcut: os vencidos param de abrir na hora, mas só são apagados quando um link novo é gerado; se sobrar muito, criar uma regra de validade no R2.
async function clean(env) {
  for (let cursor; ;) {
    const l = await env.IMAGES.list({ prefix: 'csv/', cursor }), old = l.objects.filter(expired).map(o => o.key);
    if (old.length) await env.IMAGES.delete(old);
    if (!l.truncated) return;
    cursor = l.cursor;
  }
}
