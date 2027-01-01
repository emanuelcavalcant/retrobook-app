// Conquistas e nível: só as contas, sem banco (as rotas ficam em api/achievements.js). Testes: tests/conquistas.test.js
import { isPerson } from './_catalogo.js';
import { ONU, paisOnu } from './_paises.js';
export const GOALS = { livros: [5, 25, 100, 300], paginas: [1000, 10000, 50000, 150000], chama: [7, 30, 100, 365], generos: [3, 6, 10, 15], autor: [3, 5, 7, 15], autores: [10, 30, 75, 150], sagas: [1, 3, 10, 25], foco: [5, 25, 100, 500], critica: [1, 10, 50, 150], clube: [1, 5, 15, 40], podio: [1, 3, 10, 25], anfitriao: [1, 3, 10, 20], paises: [5, 15, 40, 90] };
export const WORLD = 'mundo'; // rara que se ganha lendo: um autor de cada país da ONU
export const GRANTED = ['beta']; // só entram pelo banco, dadas a uma pessoa
export const SECRETS = ['anonovo', 'fenix', 'natal', 'dose', 'malabar', 'semculpa', 'coracao', 'implacavel', 'az', 'obsessao', 'minuto', 'cheia', 'palavra'];
export const PALAVRA = 2027; // Palavra Cumprida: completar a meta deste ano, e só dele. Invisível até ser ganha (app-9.js) e fora do registro de atualizações.
export const isKind = k => k in GOALS || k === WORLD || GRANTED.includes(k) || SECRETS.includes(k);
const GRADE_XP = [25, 75, 200, 500], SECRET_XP = 150, WORLD_XP = 1000;

export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const xpFor = n => 80 * n * n; // XP para chegar ao nível n
export const levelOf = xp => Math.min(50, Math.max(1, Math.floor(Math.sqrt(xp / 80))));

// Maior sequência de dias seguidos, e se houve volta: 30 dias ou mais sem ler e depois 7 seguidos.
export function runs(days) {
  let best = 0, run = 0, prev = null, back = false, phoenix = false;
  for (const t of [...new Set(days)].map(d => Date.parse(d) / 864e5).filter(Number.isFinite).sort((a, b) => a - b)) {
    if (prev !== null && t === prev + 1) run++; else { back = prev !== null && t - prev > 30; run = 1; }
    if (back && run >= 7) phoenix = true;
    best = Math.max(best, run); prev = t;
  }
  return { best, phoenix };
}

// Livro do clube: a conclusão (dd/mm/aaaa) caiu dentro da participação {since, until}, em AAAA-MM-DD.
const iso = d => /^\d{2}\/\d{2}\/\d{4}$/.test(d || '') ? d.split('/').reverse().join('-') : '';
const inside = (c, day) => day >= c.since && day <= c.until;
export const finishes = b => [...(b.past || []), ...(b.status === 'read' ? [b] : [])].map(r => iso(r.date));
export const finishedIn = (b, c) => finishes(b).some(day => inside(c, day));
export const sameBook = (a, b) => norm(a.title) === norm(b.title) && norm(a.author) === norm(b.author);
export const deviceKey = b => `${b.title}::${b.author || ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9:]+/g, ' ').trim(); // a mesma chave do app-2.js, usada em book_days

const PODIUM = [0, .25, .15, .1]; // 1º, 2º e 3º lugar: a mais em cima do XP da leitura, já em dobro
// XP do Clube do Livro, somado ao normal. Concluiu durante a leitura do clube: páginas e conclusão valem de novo (dobro), uma vez por conclusão, mesmo em dois clubes.
// Não concluiu e a leitura do clube acabou: as páginas lidas nela já entram como XP normal; quando concluir o livro, entram só pela conclusão.
export function clubXp(books, clubs, bookDays) {
  let xp = 0;
  for (const b of books) {
    const mine = clubs.filter(c => sameBook(c, b)); if (!mine.length) continue;
    const ends = finishes(b);
    const full = (b.pages || 0) + 50;
    xp += ends.filter(day => mine.some(c => inside(c, day))).length * full;
    // Pódio: uma vez por leitura do clube; terminou o livro uma vez em dois clubes, vale o melhor lugar.
    const won = new Set(mine.filter(c => c.place && ends.some(day => inside(c, day)))), used = new Set();
    for (const day of ends) { const best = [...won].filter(c => !used.has(c) && inside(c, day)).sort((a, c) => a.place - c.place)[0]; if (best) { xp += Math.round(full * 2 * PODIUM[best.place]); mine.filter(c => inside(c, day)).forEach(c => used.add(c)); } }
    if (b.status !== 'reading') continue;
    const last = ends.sort().at(-1) || '', k = deviceKey(b);
    const pages = bookDays.filter(d => d.k === k && d.day > last && mine.some(c => c.over && inside(c, d.day))).reduce((s, d) => s + d.pages, 0);
    xp += Math.max(0, Math.min(b.pages || 0, pages));
  }
  return xp;
}

// books: user_library. days: AAAA-MM-DD. seconds: total do Foco. reviews: [{title, author, rating, body}]. abandoned: [{title, author}]. clubs: participações {title, author, since, until, over, place, last: último dia do prazo, full: todos concluíram}. hosted: leituras dos clubes que a pessoa criou concluídas por 4 ou mais. bookDays: [{k, day, pages}]. countries: {nome do autor: país}. promise: a menor meta de livros de 2027, ou 0.
export function measure({ books = [], days = [], seconds = 0, reviews = [], abandoned = [], clubs = [], bookDays = [], hosted = 0, countries = {}, promise = 0 }) {
  const key = b => `${norm(b.title)}|${norm(b.author)}`, left = new Set(abandoned.map(key)), rate = new Map(reviews.map(r => [key(r), r.rating]));
  const list = books.filter(b => !left.has(key(b))), read = list.filter(b => b.status === 'read' || b.past?.length);
  // Cada leitura terminada: as antigas (past) e a de agora, se já acabou.
  const readings = list.flatMap(b => [...(b.past || []).map(p => ({ b, date: p.date })), ...(b.status === 'read' ? [{ b, date: b.date }] : [])]);
  const authors = new Map(), genres = new Set(), letters = new Set(), lands = new Set(), onDay = new Map(), sagas = new Map();
  for (const b of read) {
    const a = norm(b.author), g = norm(b.genre), l = norm(b.title)[0];
    if (isPerson(b.author)) { const x = authors.get(a) || authors.set(a, { name: b.author, n: 0 }).get(a); x.n++; const land = Object.hasOwn(countries, b.author) && paisOnu(countries[b.author]); if (land) lands.add(land); }
    if (g) genres.add(g);
    if (/[a-z]/.test(l || '')) letters.add(l);
    // shortcut: usa a saga gravada no livro; volumes corrigidos à mão e sagas criadas por leitores não entram. Passar a conta de Minhas sagas para cá se fizer falta.
    if (b.saga?.id && b.saga.total > 1 && b.saga.pos >= 1) { const s = sagas.get(b.saga.id) || sagas.set(b.saga.id, { total: 0, pos: new Set() }).get(b.saga.id); s.total = Math.max(s.total, b.saga.total); s.pos.add(b.saga.pos); }
  }
  for (const r of readings) if (/^\d{2}\/\d{2}\/\d{4}$/.test(r.date || '')) (onDay.get(r.date) || onDay.set(r.date, new Set()).get(r.date)).add(key(r.b));
  const top = [...authors.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'pt-BR'))[0], { best, phoenix } = runs(days), rating = b => rate.get(key(b)) || b.rating || 0;
  const written = reviews.filter(r => String(r.body || '').trim()).length;
  const ends = c => list.filter(b => sameBook(c, b)).flatMap(finishes).filter(day => inside(c, day)), closed = clubs.filter(c => ends(c).length); // leituras de clube concluídas
  const values = {
    livros: read.length, paginas: readings.reduce((s, r) => s + (r.b.pages || 0), 0), chama: best, generos: genres.size, autor: top?.n || 0, autores: authors.size,
    sagas: [...sagas.values()].filter(s => s.pos.size >= s.total).length, foco: Math.floor(seconds / 3600), critica: written,
    clube: closed.length, podio: clubs.filter(c => c.place).length, anfitriao: hosted, paises: lands.size,
  };
  const secret = {
    anonovo: days.some(d => d.endsWith('-01-01')), natal: days.some(d => d.endsWith('-12-25')), fenix: phoenix, dose: [...onDay.values()].some(s => s.size > 1), semculpa: abandoned.length > 0,
    coracao: read.filter(b => rating(b) === 5).length >= 20, implacavel: reviews.some(r => r.rating === .5) || read.some(b => rating(b) === .5), az: letters.size >= 20,
    malabar: new Set(list.filter(b => b.status === 'reading').map(key)).size >= 3, // edições do mesmo livro contam uma vez
    obsessao: list.some(b => (b.past?.length || 0) + (b.status === 'read') >= 3),
    palavra: promise > 0 && list.filter(b => [...(b.past || []), ...(b.status === 'read' ? [b] : [])].some(r => r.year === PALAVRA)).length >= promise,
    minuto: closed.some(c => c.last && ends(c).includes(c.last)), cheia: closed.some(c => c.full),
  };
  return { values, author: top?.name || '', secrets: SECRETS.filter(k => secret[k]), base: values.paginas + readings.length * 50 + new Set(days).size * 5 + written * 20 + values.sagas * 200 + clubXp(list, clubs, bookDays) };
}

// Junta o que a pessoa tem agora com o que já estava guardado (rows): conquista ganha não some se um livro for apagado.
export function combine(m, rows = []) {
  const had = new Map(rows.filter(r => isKind(r.kind)).map(r => [`${r.kind}:${r.grade}`, r])), fresh = [], items = [];
  const add = (kind, grade, note = null) => { if (!had.has(`${kind}:${grade}`)) fresh.push({ kind, grade, note }); };
  for (const [k, goals] of Object.entries(GOALS)) {
    const now = goals.filter(n => m.values[k] >= n).length;
    for (let g = 1; g <= now; g++) add(k, g, k === 'autor' ? m.author : null);
    const g = Math.max(now, ...rows.filter(r => r.kind === k).map(r => r.grade)), kept = g > now && had.get(`${k}:${g}`);
    items.push({ k, g, v: Math.max(m.values[k], goals[g - 1] || 0), ...(k === 'autor' ? { author: (kept && kept.note) || m.author } : {}) });
  }
  for (const k of SECRETS) { if (m.secrets.includes(k)) add(k, 1); if (m.secrets.includes(k) || had.has(`${k}:1`)) items.push({ k, g: 1 }); }
  const world = m.values.paises >= ONU.size; if (world) add(WORLD, 1);
  items.push(world || had.has(`${WORLD}:1`) ? { k: WORLD, g: 1, v: ONU.size } : { k: WORLD, g: 0, v: m.values.paises });
  for (const k of GRANTED) if (had.has(`${k}:1`)) items.push({ k, g: 1 });
  const xp = m.base + items.reduce((s, i) => s + (i.k in GOALS ? GRADE_XP.slice(0, i.g).reduce((a, b) => a + b, 0) : SECRETS.includes(i.k) ? SECRET_XP : i.k === WORLD && i.g ? WORLD_XP : 0), 0);
  return { items, fresh, xp, level: levelOf(xp) };
}

// Para quem visita: a secreta vira "s0", "s1"... sem dizer qual é, a não ser que o visitante também a tenha (seen). picks acompanha a troca.
export function forVisitors(items, picks, seen = []) {
  const alias = new Map(items.filter(i => SECRETS.includes(i.k) && !seen.includes(i.k)).map((i, n) => [i.k, `s${n}`]));
  return { items: items.filter(i => i.g).map(i => alias.has(i.k) ? { k: alias.get(i.k), g: 1 } : i), picks: picks.map(k => alias.get(k) || k) };
}
// Da mais importante para a menos: rara, Diamante, Ouro, secreta, Prata, Bronze. Empate: a que passou mais da meta do grau.
const weight = i => GRANTED.includes(i.k) || i.k === WORLD ? 6 : SECRETS.includes(i.k) ? 2.5 : i.g;
const over = i => GOALS[i.k] ? i.v / GOALS[i.k][i.g - 1] : 0;
export const byWeight = items => items.filter(i => i.g).sort((a, b) => weight(b) - weight(a) || over(b) - over(a));
// Destaques: os escolhidos que a pessoa ainda tem; sem escolha, os 3 mais importantes (mudam sozinhos conforme ela ganha outros).
export function picksOf(saved, items) {
  let list = []; try { list = JSON.parse(saved || '[]'); } catch {}
  const have = items.filter(i => i.g), ok = (Array.isArray(list) ? list : []).filter(k => have.some(i => i.k === k)).slice(0, 3);
  return ok.length ? ok : byWeight(items).slice(0, 3).map(i => i.k);
}
