// Link da lista do Skoob (/api/csv): só o criador gera, vale 48 horas e os vencidos são apagados. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sha256 } from '../functions/_auth.js';
import { onRequestGet, onRequestPost } from '../functions/api/csv.js';

const CSV = '\uFEFFTítulo,Autor,ISBN\r\nDuna,Frank Herbert,\r\n', box = new Map(), users = { [await sha256('dono')]: 1, [await sha256('outra')]: 2 }, late = [];
const env = {
  DB: { prepare: () => ({ bind: h => ({ first: async () => users[h] ? { id: users[h] } : null }) }) },
  IMAGES: {
    put: async (k, v, o) => box.set(k, { key: k, body: v, uploaded: new Date(), ...o }), get: async k => box.get(k) || null,
    delete: async k => [k].flat().forEach(x => box.delete(x)), list: async ({ prefix }) => ({ objects: [...box.values()].filter(o => o.key.startsWith(prefix)), truncated: false })
  }
};
const waitUntil = p => late.push(p);
const post = async (who, body = CSV, h = { 'X-RB-Extensao': '1' }) => { const r = await onRequestPost({ env, waitUntil, request: new Request('https://x.test/api/csv?perfil=12-Jos%C3%A9', { method: 'POST', headers: { ...h, ...(who && { Cookie: `rb_session=${who}` }) }, body }) }); return { s: r.status, ...await r.json() }; };
const get = t => onRequestGet({ env, waitUntil, request: new Request(`https://x.test/api/csv?t=${t}`) });

test('só a conta do criador, pela extensão e com uma lista do Skoob', async () => {
  assert.equal((await post(null)).s, 401); assert.equal((await post('outra')).s, 403);
  assert.equal((await post('dono', CSV, {})).s, 403); assert.equal((await post('dono', '<html>')).s, 400);
  assert.equal(box.size, 0);
});
test('o link devolve o mesmo arquivo; vencido ou inventado não abre', async () => {
  box.set('avatar/1', { key: 'avatar/1', uploaded: new Date(0) });
  const d = await post('dono'), t = d.url.split('/importar/')[1]; assert.equal(d.s, 200); assert.ok(d.ate - Date.now() > 47 * 36e5);
  const r = await get(t); assert.equal(Buffer.from(await r.arrayBuffer()).toString(), CSV); assert.equal(decodeURIComponent(r.headers.get('X-RB-Perfil')), '12-José');
  assert.equal((await get('../avatar/1')).status, 404); assert.equal((await get('a'.repeat(43))).status, 404);
  box.get(`csv/${t}`).uploaded = new Date(Date.now() - 47 * 36e5); assert.equal((await get(t)).status, 200);
  box.get(`csv/${t}`).uploaded = new Date(Date.now() - 49 * 36e5); assert.equal((await get(t)).status, 404);
});
test('gerar um link novo apaga os vencidos, e só eles', async () => {
  const a = (await post('dono')).url.split('/').pop(), b = (await post('dono')).url.split('/').pop();
  box.get(`csv/${a}`).uploaded = new Date(0); await post('dono'); await Promise.all(late);
  assert.deepEqual([box.has(`csv/${a}`), box.has(`csv/${b}`), box.has('avatar/1')], [false, true, true]);
});
