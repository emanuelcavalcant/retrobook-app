import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../assets/js/app-2.js', import.meta.url), 'utf8').replace(/\r/g, '');
const cut = (a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, a); return src.slice(i, src.indexOf(b, i)); };

test('gênero em inglês soma no nome em português, e o desconhecido fica como veio', () => {
  const genrePt = new Function(`${cut('const GENRE_PT', 'const hbars')} return genrePt;`)();
  assert.deepEqual(['Fantasy', 'Fantasia', 'Manga', 'Mangá', 'Culinária', '', undefined].map(genrePt), ['Fantasia', 'Fantasia', 'Mangá', 'Mangá', 'Culinária', '', undefined]);
});

// 60 autores fora do nosso catálogo: todos são procurados, de 25 em 25, e a busca para sem internet ou se a pessoa sair.
async function run({ offline = false, leave = false } = {}) {
  const store = {}, localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  let searches = 0;
  const fetch = async u => {
    if (u === '/api/catalogo') return { ok: true, json: async () => ({ countries: { Nosso: 'Brasil' } }) };
    if (offline) { if (/wbsearch/.test(u)) searches++; throw new Error('rede'); }
    const q = new URL(u).searchParams, ids = (q.get('ids') || '').split('|');
    if (q.get('action') === 'wbsearchentities') { searches++; return { json: async () => ({ search: [{ id: q.get('search'), description: 'escritor' }] }) }; }
    if (q.get('props') === 'claims') return { json: async () => ({ entities: Object.fromEntries(ids.map(i => [i, { claims: { P27: [{ mainsnak: { datavalue: { value: { id: 'Q1' } } } }] } }])) }) };
    return { json: async () => ({ entities: { Q1: { labels: { pt: { value: 'Gana' } } } } }) };
  };
  const authorCountries = new Function('fetch', 'localStorage', `${cut('const COUNTRY_KEY', '// Contornos dos países')} return authorCountries;`)(fetch, localStorage);
  const map = await authorCountries(['Nosso', ...Array.from({ length: 60 }, (_, i) => `Autor ${i}`)], () => !leave);
  return { searches, found: Object.values(map).filter(c => c === 'Gana').length, ours: map.Nosso };
}
test('procura o país de todos os autores', async () => {
  assert.deepEqual(await run(), { searches: 60, found: 60, ours: 'Brasil' });
  assert.deepEqual(await run({ offline: true }), { searches: 25, found: 0, ours: 'Brasil' });
  assert.deepEqual(await run({ leave: true }), { searches: 0, found: 0, ours: 'Brasil' });
});
