// Conquistas: cartas, painel ao lado de Minhas sagas, destaques do perfil, animação, nível e o story de cada uma.
// As contas são do servidor (functions/_conquistas.js); aqui ficam os nomes, os desenhos e as telas.
(() => {
const $ = i => document.getElementById('rba-' + i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
// Cores de cada grau: 0 ainda não ganhou, 1 a 4 Bronze a Diamante, 5 rara, 6 secreta.
const TOM = ['--f1:#6c6a72;--f2:#5f5d66;--ln:#b9b7c0;--m:#8d8b95', '--f1:#a8714d;--f2:#925e3d;--ln:#f0cba9;--m:#d98a4e', '--f1:#929299;--f2:#7f7f87;--ln:#ececf0;--m:#f4b836', '--f1:#c99a3c;--f2:#b3852c;--ln:#fff0bd;--m:#ffd257', '--f1:#74b3c6;--f2:#5d9cb1;--ln:#e6fbff;--m:#c8f3ff', '--f1:#8f76bf;--f2:#7b62ab;--ln:#ece0ff;--m:#f4b836', '--f1:#565266;--f2:#474356;--ln:#f0d48c;--m:#f4b836'];
// ---------- Desenho das cartas (SVG): centro em 0,0, área útil de ±70 x ±80 ----------
const p = (d, f = 'none', w = 4, x = '') => `<path d="${d}" fill="${f}" stroke="var(--k)" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const ci = (x, y, r, f, w = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="var(--k)" stroke-width="${w}"/>`;
const rc = (x, y, w, h, r, f, s = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="var(--k)" stroke-width="${s}"/>`;
const K = 'var(--k)', C = 'var(--c)', Y = 'var(--y)', O = 'var(--o)', G = 'var(--g)';
const star = (x, y, r, f = C, q = .16) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, R = i % 2 ? r * q * 1.5 : r; d += `${i ? 'L' : 'M'}${(x + R * Math.cos(a)).toFixed(1)} ${(y + R * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="${f}"/>`; };
const star5 = (x, y, r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, R = i % 2 ? r * .47 : r; d += `${i ? 'L' : 'M'}${(x + R * Math.cos(a)).toFixed(1)} ${(y + R * Math.sin(a)).toFixed(1)}`; } return p(d + 'Z', f, 3.5); };
const at = (x, y, r, s, g) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${g}</g>`;
const mir = g => g + `<g transform="scale(-1 1)">${g}</g>`;
const leaf = (f = G) => p('M0 0C-11-9-10-25 0-34 10-25 11-9 0 0Z', f, 3) + p('M0-3V-22', 'none', 2);
const ramo = at(0, 0, -62, 1, leaf()) + at(-3, -6, -28, 1, leaf()) + at(2, 2, -96, .85, leaf());
const livro = (x, y, w, h, f) => rc(x, y, w, h, 4, f) + p(`M${x + w - 5} ${y + 4.5}H${x + 14}q-5 ${h / 2 - 4.5} 0 ${h - 9}H${x + w - 5}Z`, C, 2.5) + p(`M${x + 22} ${y + h / 2}H${x + w - 14}`, 'none', 1.8);
const aberto = p('M0 46C-20 32-44 32-66 40V-10C-44-18-20-18 0-4 20-18 44-18 66-10V40C44 32 20 32 0 46Z', O) + mir(p('M0 36C-18 24-38 24-58 30V-18C-38-25-18-24 0-9Z', C) + p('M-48-6q18-4 36 5M-48 6q18-4 36 5M-48 18q18-4 36 5', 'none', 2.2));
// retrato do álbum: fundo, cabelo atrás, pele, cabelo na frente
const retrato = (x, y, bg, tras, pele, frente) => at(x, y, 0, 1, rc(-21, -25, 42, 50, 5, bg, 3.5) + tras + p('M-16 23C-16 10-9 7 0 7 9 7 16 10 16 23Z', K, 2) + ci(0, -5, 10.5, pele, 3) + frente);
// clube: gente em volta do livro e livros com carinha
const pessoa = (x, y, s, cabelo, pele, roupa, frente) => at(x, y, 0, s, p('M-25 34C-25 10-14 4 0 4 14 4 25 10 25 34Z', roupa) + cabelo + ci(0, -14, 16, pele) + frente + ci(-5.5, -13, 1.8, K, 0) + ci(5.5, -13, 1.8, K, 0) + p('M-5-7Q0-2 5-7', 'none', 2.4));
const carinha = (x, y, r, f) => at(x, y, r, 1, rc(-15, -28, 30, 58, 5, f) + p('M-8-28V30', 'none', 2.5) + ci(-1, -8, 2, K, 0) + ci(8, -8, 2, K, 0) + p('M-1-1Q3.500 5 8-1', 'none', 2.6));
const braco = d => p(d, 'none', 17) + p(d, 'none', 10, 'style="stroke:var(--o)"');
const ART = {
  livros: rc(-50, -62, 100, 122, 11, O) + p('M-34-62V60', 'none', 3.5) + rc(-34, 46, 84, 14, 3, C, 3.5) + p('M-26 53H44', 'none', 1.8) +
    p('M-27-2Q8-13 44-2 47 38 8 40-30 38-27-2Z', K) + p('M-23 0l8 15 8-17 8 17 8-17 8 17 8-17 8 17 6-15', C, 2.5) + p('M-13 34l7-13 7 15 7-15 7 15 7-15 8 12', C, 2.5) + p('M2 26H20V76L11 67 2 76Z', '#d8452f', 3.5) +
    ci(-9, -31, 14, C) + ci(27, -31, 14, C) + ci(-6, -28, 5.5, K, 0) + ci(24, -28, 5.5, K, 0) + ci(-8, -30, 1.8, C, 0) + ci(22, -30, 1.8, C, 0) + p('M-27-49L-2-40M45-49L20-40', 'none', 5) + at(-44, 56, 0, 1, ramo),
  paginas: at(4, -10, 7, 1, p('M-14 46L-34 62-56 56M16 46L30 66 52 58', 'none', 15) + p('M-14 46L-34 62-52 57M16 46L30 66 48 59', 'none', 7, 'style="stroke:var(--c)"') + p('M-62 46l12 4-2 14q-14 4-18-6Z', O) + p('M46 50l10-8q14 4 12 16l-18 8Z', O) +
    p('M-40-6L-58 10-48 24M42-8L60-20 52-36', 'none', 13) + p('M-40-6L-58 10-48 24M42-8L60-20 52-36', 'none', 5.5, 'style="stroke:var(--c)"') + rc(-42, -58, 84, 106, 10, '#5fae86') + p('M-28-58V48', 'none', 3) + p('M-28 34H42V40Q42 48 34 48H-28Z', C, 3) + p('M-42-44H42V-28H-42Z', Y) + p('M-42-40L-62-48-58-34-66-26-42-31Z', Y, 3) +
    ci(-4, -9, 10, C, 3.5) + ci(24, -9, 10, C, 3.5) + ci(-1, -8, 4.2, K, 0) + ci(27, -8, 4.2, K, 0) + p('M-2 12Q12 28 26 12Z', K, 3)) + p('M-76-6H-62M-78 14H-68M-74 32H-64', 'none', 3.5),
  chama: p('M0-84C20-62 24-52 20-42 17-32 8-28 0-28-8-28-17-32-20-42-23-54-6-62 0-84Z', O) + p('M1-62C10-50 12-46 10-40 8-34-8-34-10-40-11-47-2-50 1-62Z', Y, 3) + p('M0-28V-18', 'none', 4) +
    p('M-20-14Q0-24 20-14V34H-20Z', C) + p('M-20-14Q0-24 20-14V4q-5 8-9 0V0q-4-6-7 0V14q-5 7-9 0V-2q-4-5-7 0V6q-4 6-8 0Z', '#fff', 3) +
    p('M34 26a13 12 0 1 1 6 20', 'none', 9) + p('M34 26a13 12 0 1 1 6 20', 'none', 3, 'style="stroke:var(--y)"') + p('M-42 30H42Q36 46 20 46H-20Q-36 46-42 30Z', Y) + livro(-54, 46, 104, 17, G) + livro(-46, 63, 104, 17, O),
  generos: ci(0, -66, 9, 'none', 5) + rc(-9, -60, 18, 12, 3, Y) + ci(0, 6, 60, Y) + ci(0, 6, 47, C) + [...Array(24)].map((_, i) => `<path d="M0-41V-${i % 6 ? 37 : 32}" transform="translate(0 6) rotate(${i * 15})" stroke="var(--k)" stroke-width="${i % 6 ? 2 : 4}"/>`).join('') +
    [45, 135, 225, 315].map(a => at(0, 6, a, 1, p('M0 0L-6-8 0-24 6-8Z', G, 2.5))).join('') + at(0, 6, 28, 1, p('M0-37L11 0H-11Z', O, 3.5) + p('M0 37L11 0H-11Z', K, 3.5)) + ci(0, 6, 5.5, Y, 3) + at(-46, 58, 0, .95, ramo),
  autor: at(-2, 14, 30, 1, p('M0 0C-7-16-28-34-22-66-18-86-4-96 6-106 22-84 26-46 0 0Z', C) + p('M0 8C1-30 0-60 4-88', 'none', 3) + p('M-22-58L-8-46M-21-42L-7-30M20-66L6-52M17-46L4-33', 'none', 2.6) + p('M6-106C-4-96-14-88-19-76L4-84 18-82C15-92 11-99 6-106Z', Y, 3)) +
    p('M-26 12H24V22Q46 30 46 50V66Q46 76 36 76H-38Q-48 76-48 66V50Q-48 30-26 22Z', C) + p('M-46 48Q-24 40-1 48T44 48V66Q44 74 36 74H-38Q-46 74-46 66Z', O, 3) + rc(-30, 6, 58, 12, 4, Y) + at(-46, 70, 0, .8, ramo),
  autores: rc(-60, -66, 120, 134, 10, O) + rc(-50, -58, 104, 118, 5, C, 3) + p('M-60-40H-68M-60 0H-68M-60 40H-68', 'none', 5) +
    retrato(-23, -28, Y, '', C, p('M-11-8C-12-22 12-22 11-8 5-14-5-14-11-8Z', K, 2) + p('M-5 1Q0-3 5 1', 'none', 3)) + retrato(27, -28, G, p('M-13 10C-18-22 18-22 13 10Z', '#8a4a24', 3), '#e9b98d', p('M-10-9C-4-10 3-13 5-16 9-13 10-10 10-7', '#8a4a24', 2)) +
    retrato(-23, 30, '#e59a86', ci(0, -15, 8, K, 2), '#a86b42', p('M-10-7C-10-19 10-19 10-7 4-12-4-12-10-7Z', K, 2)) + retrato(27, 30, '#8fbdd0', '', '#f3cfa6', p('M-10-8C-10-19 10-19 10-8Z', '#b9b4bd', 2.5) + ci(-4.5, -4, 3.6, C, 2) + ci(4.5, -4, 3.6, C, 2) + p('M-7 3C-6 12 6 12 7 3 3 6-3 6-7 3Z', '#b9b4bd', 2)) + star(66, -74, 11, Y, .2) + star(-70, -78, 7),
  sagas: rc(-7, -72, 14, 34, 4, O) + p('M-7-62L7-56M-7-52L7-46', 'none', 2.5) + ci(0, -77, 9, Y) + p('M-36-42Q-42-28-32-28H32Q42-28 36-42 24-36 0-36-24-36-36-42Z', Y) + p('M-10-28H10V66L0 82-10 66Z', C) + p('M0-20V70', 'none', 2.5) + ci(0, -33, 4, O, 2.5) +
    livro(-52, 0, 104, 19, G) + livro(-58, 19, 104, 19, O) + livro(-48, 38, 104, 19, Y) + at(-46, 64, 0, .9, ramo) + p('M-26-14L-36-20M26-14L36-20M-24-6H-36', 'none', 3),
  foco: p('M-32-56C-32-20-6-14-6 0-6 14-32 20-32 56H32C32 20 6 14 6 0 6-14 32-20 32-56Z', C) + p('M-25-26C-18-14-4-12 0 0 4-12 18-14 25-26Q0-34-25-26Z', O, 3) + p('M-28 54C-24 38-10 34 0 24 10 34 24 38 28 54Z', O, 3) + p('M0 2V22', 'none', 2.5, 'stroke-dasharray="1 5"') +
    p('M-40-52V52M40-52V52', 'none', 7) + rc(-50, -72, 100, 16, 6, Y) + rc(-50, 56, 100, 16, 6, Y) + p('M-22-48C-22-34-16-28-12-24', 'none', 3, 'style="stroke:#fff"') + at(-46, 62, 0, 1, ramo),
  critica: p('M-58-62H46Q60-62 60-48V14Q60 28 46 28H-12L-36 52V28H-58Q-72 28-72 14V-48Q-72-62-58-62Z', C) + star5(-6, -28, 25, Y) + p('M-50 8H36M-50 18H8', 'none', 3.5) + at(44, 40, 38, 1, p('M-9-52H9V22L0 40-9 22Z', O) + p('M-9-52H9V-40H-9Z', '#e88fa0', 3) + p('M-9 22L0 40 9 22Z', C, 3) + p('M0-38V20', 'none', 2)) + star(-52, -76, 7, Y, .2) + star(66, -72, 9, Y, .2),
  beta: p('M-14-58V-22L-50 44Q-58 66-38 66H38Q58 66 50 44L14-22V-58Z', C) + p('M-31 12Q-14 2 0 11T31 12L48 45Q54 62 38 63H-38Q-54 62-48 45Z', '#a884ea', 3) + ci(-17, 38, 7, C, 2.5) + ci(13, 28, 5, C, 2.5) + ci(20, 48, 8, C, 2.5) + rc(-20, -64, 40, 12, 5, Y) + p('M-10-64V-76H10V-64Z', O) + ci(-26, -44, 5, '#c7aef5', 2.5) + ci(30, -60, 7, '#c7aef5', 2.5) + at(-44, 58, 0, .95, ramo),
  anonovo: at(0, 36, 0, .82, aberto) + [...Array(12)].map((_, i) => at(0, -34, i * 30, 1, p(`M0-14V-${i % 2 ? 30 : 40}`, 'none', 5, `style="stroke:var(--${i % 2 ? 'o' : 'y'})"`) + ci(0, i % 2 ? -36 : -47, 3, C, 2))).join('') + star(0, -34, 15, C, .3) + star(-54, -20, 9, Y, .2) + star(54, -14, 11, Y, .2) + star(-46, -66, 7),
  fenix: p('M0 20C-16 40-20 58-12 82-4 70-3 62 0 56 3 62 4 70 12 82 20 58 16 40 0 20Z', O) + mir(p('M-8 32C-24 40-34 54-34 70-22 64-12 54-6 44Z', Y, 3.5) + p('M-8-8C-24-42-50-58-76-60-72-46-76-40-80-32-70-26-72-18-72-8-60-4-60 4-56 14-38 24-16 18-6 10Z', O) + p('M-14 0C-26-22-42-34-58-38-54-26-56-22-56-14-48-10-46-4-40 6-30 10-20 10-14 0Z', Y, 3)) +
    p('M0-54C14-50 15-38 11-28 18-6 14 22 0 34-14 22-18-6-11-28-15-38-14-50 0-54Z', C) + p('M0-54C-8-62-6-72 0-80 6-72 8-62 0-54Z', Y, 3) + p('M-5-36L0-27 5-36Z', O, 2.5) + ci(-5, -41, 1.8, K, 0) + ci(5, -41, 1.8, K, 0) + p('M-6-10Q0-4 6-10M-7 2Q0 8 7 2M-5 14Q0 19 5 14', 'none', 2.4),
  natal: rc(-46, -34, 92, 100, 9, '#c9402f') + p('M-31-34V66', 'none', 3) + p('M-31 53H46V58Q46 66 38 66H-31Z', C, 3) + p('M0-34V53M-46 8H46', 'none', 17) + p('M0-34V51M-44 8H44', 'none', 9, 'style="stroke:var(--y)"') + p('M0-36C-16-66-44-66-42-48-40-34-18-32 0-34 18-32 40-34 42-48 44-66 16-66 0-36Z', Y) + p('M-8-38C-18-52-30-54-31-47-30-41-18-38-8-38ZM8-38C18-52 30-54 31-47 30-41 18-38 8-38Z', O, 2.5) + ci(0, -37, 9, Y) + star(-58, -66, 11, C, .22) + star(56, -74, 8, C) + star(62, -10, 8, Y, .2) + star(-62, 0, 7),
  dose: at(-26, 2, -13, 1, rc(-28, -52, 56, 104, 7, G) + p('M-17-52V52', 'none', 3) + p('M-17 40H28V45Q28 52 21 52H-17Z', C, 3) + star5(6, -12, 16, Y)) + at(28, 2, 11, 1, rc(-28, -52, 56, 104, 7, O) + p('M-17-52V52', 'none', 3) + p('M-17 40H28V45Q28 52 21 52H-17Z', C, 3) + star5(6, -12, 16, Y)) + p('M0-78V-66M-24-76L-19-66M24-76L19-66', 'none', 4),
  malabar: braco('M-22 48Q-34 74-54 66-66 58-56 48') + braco('M22 48Q34 74 54 66 66 58 56 48') + braco('M-8 52Q-10 76-26 76') + braco('M8 52Q10 76 26 76') + braco('M-26 34Q-58 32-52-10') + braco('M26 34Q58 32 52-10') +
    p('M-36 18C-36-18-20-30 0-30S36-18 36 18C36 40 28 54 0 54S-36 40-36 18Z', O) + ci(-13, 12, 10.5, '#fff', 3.5) + ci(13, 12, 10.5, '#fff', 3.5) + p('M-2.5 11h5', 'none', 3) + ci(-11, 8, 5, K, 0) + ci(11, 8, 5, K, 0) + ci(-9.4, 6, 1.7, '#fff', 0) + ci(12.6, 6, 1.7, '#fff', 0) +
    ci(-25, 27, 4.5, '#e88fa0', 0) + ci(25, 27, 4.5, '#e88fa0', 0) + p('M-8 29Q0 41 8 29Z', K, 2.5) + ci(-14, -14, 3, '#a94f18', 0) + ci(-5, -20, 2.2, '#a94f18', 0) +
    [[-52, -34, -16, G], [0, -60, 6, Y], [52, -34, 16, '#7d9cc4']].map(([x, y, r, f]) => at(x, y, r, 1, rc(-16, -20, 32, 40, 5, f, 3.5) + p('M-9-20V20', 'none', 2.5) + p('M-9 13H16V15Q16 20 11 20H-9Z', C, 2.5) + p('M-2-9H9M-2-2H6', 'none', 2.5))).join('') +
    star(-30, -66, 8, C, .2) + star(32, -68, 7, Y, .2),
  semculpa: at(0, 6, -8, 1, rc(-46, -54, 92, 112, 10, '#7d9cc4') + p('M-30-54V58', 'none', 3) + p('M-30 44H46V49Q46 58 37 58H-30Z', C, 3) + p('M-16-14q8 9 16 0M16-14q8 9 16 0', 'none', 4.5) + p('M0 12q8 8 16 0', 'none', 4) + ci(-14, 6, 5, '#e88fa0', 0) + ci(30, 6, 5, '#e88fa0', 0) + at(26, -40, 35, 1, rc(-17, -7, 34, 14, 7, C, 3) + rc(-6, -7, 12, 14, 0, Y, 2))) + p('M44-72H58L44-56H58M62-50H72L62-39H72', 'none', 4),
  coracao: p('M0 62C-62 24-74-8-62-34-50-58-14-58 0-28 14-58 50-58 62-34 74-8 62 24 0 62Z', '#d8452f') + p('M-48-20C-46-34-36-40-26-38', 'none', 5, 'style="stroke:#fff"') + star5(0, 8, 23, Y) + star5(-36, -4, 11, Y) + star5(36, -4, 11, Y) + star5(-21, 32, 8, Y) + star5(21, 32, 8, Y),
  implacavel: at(-7, 2, -6, 1, p('M0-66L-17-22-64-20-28 9-40 54 0 28 6 6-7-8 7-28Z', Y)) + at(10, 6, 9, 1, p('M0-66L17-22 64-20 28 9 40 54 0 28 6 6-7-8 7-28Z', '#77727f')) + p('M-58-52L-46-42M58-54L48-44M0 52V68M-20 54L-28 66M20 56L28 68', 'none', 4),
  az: at(-28, 22, -7, 1, rc(-34, -34, 68, 68, 9, Y) + rc(-25, -25, 50, 50, 5, C, 2.5) + p('M-14 17L0-17 14 17M-9 6H9', 'none', 7)) + at(34, 28, 6, 1, rc(-32, -32, 64, 64, 9, G) + rc(-23, -23, 46, 46, 5, C, 2.5) + p('M-12-14H12L-12 14H12', 'none', 7)) + at(2, -44, 4, 1, rc(-29, -29, 58, 58, 8, O) + rc(-21, -21, 42, 42, 5, C, 2.5) + p('M-11 12V-12L0 3 11-12V12', 'none', 6)),
  obsessao: p('M-50-32A62 62 0 0 1 48-34M58-4A62 62 0 0 1 14 62M-20 60A62 62 0 0 1-60 0', 'none', 14) + p('M-50-32A62 62 0 0 1 48-34M58-4A62 62 0 0 1 14 62M-20 60A62 62 0 0 1-60 0', 'none', 6, 'style="stroke:var(--y)"') + p('M58-50L60-22 34-28Z', Y, 3.5) + p('M26 48L2 62 22 78Z', Y, 3.5) + p('M-74 8L-60-14-46 8Z', Y, 3.5) + rc(-29, -38, 58, 74, 7, O) + p('M-17-38V36', 'none', 3) + p('M-17 25H29V30Q29 36 22 36H-17Z', C, 3) + p('M6-2C-10-12-9-26 0-26 4-26 6-22 6-20 6-22 8-26 12-26 21-26 22-12 6-2Z', '#f7a1a8', 3),
  segredo: p('M-28-10V-34A28 30 0 0 1 28-34V-10', 'none', 17) + p('M-28-10V-34A28 30 0 0 1 28-34V-10', 'none', 8, 'style="stroke:var(--c)"') + rc(-48, -14, 96, 80, 14, Y) + rc(-38, -4, 76, 60, 8, 'none', 2.5) + p('M0 10A11 11 0 0 1 6 30L10 46H-10L-6 30A11 11 0 0 1 0 10Z', K) + star(-56, -44, 12, C, .2) + star(56, -52, 9, Y, .2) + at(-44, 62, 0, .95, ramo),
  // Leitor de Clube: três leitores em volta do mesmo livro
  clube: pessoa(-40, -22, .95, p('M-19 6C-26-36 26-36 19 6Z', '#8a4a24', 3.500), '#e9b98d', '#8fbdd0', p('M-15-16C-10-34 12-34 15-17 6-20-2-26-5-25-7-20-11-17-15-16Z', '#8a4a24', 2.5)) +
    pessoa(40, -22, .95, '', '#a86b42', Y, p('M-16-15C-20-38 20-38 16-15 10-23-10-23-16-15Z', K, 2)) + pessoa(0, -38, 1.05, ci(0, -34, 8, '#d8452f', 3.500), C, '#d8452f', p('M-16-16C-18-37 18-37 16-16 8-20 3-26 0-27-3-26-8-20-16-16Z', '#d8452f', 2.5)) + at(0, 30, 0, 1.02, aberto) + star(-62, -66, 9, C, .2) + star(62, -66, 9, Y, .2),
  // Pódio: um livro com coroa no degrau mais alto
  podio: rc(-66, 18, 44, 52, 4, '#c3c6cf') + rc(22, 32, 44, 38, 4, '#d98a4e') + rc(-24, -4, 48, 74, 4, Y) + p('M-5 18L2 13V40M-6 40H10', 'none', 5) + p('M-52 36Q-51 29-44 29-36 30-37 37-38 42-51 52H-36', 'none', 4.5) + p('M37 44Q44 39 49 44 51 50 43 51 52 52 50 58 45 64 36 59', 'none', 4.5) +
    at(0, -34, 0, 1, rc(-19, -28, 38, 56, 5, O) + p('M-10-28V28', 'none', 2.5) + ci(0, -5, 2.2, K, 0) + ci(11, -5, 2.2, K, 0) + p('M0 3Q5.500 10 11 3', 'none', 2.8)) + p('M-17-62L-21-84-8-74 0-88 8-74 21-84 17-62Z', Y, 3.500) + livro(-60, 5, 32, 13, G) + livro(28, 19, 32, 13, '#8fbdd0') + star(-46, -42, 12, C, .22) + star(46, -34, 10, Y, .22) + star(50, -66, 7),
  // Anfitrião: a casa com um livro aberto de telhado
  anfitriao: rc(-46, -20, 92, 86, 4, C) + rc(-15, 14, 30, 52, 3, '#d8452f') + ci(8, 42, 2.8, Y, 2) + rc(-39, 6, 18, 22, 3, Y, 3) + p('M-30 6V28M-39 17H-21', 'none', 2.2) + rc(21, 6, 18, 22, 3, Y, 3) + p('M30 6V28M21 17H39', 'none', 2.2) +
    rc(24, -72, 14, 30, 2, O) + p('M0-76L-74-24-62-8 0-50 62-8 74-24Z', O) + mir(p('M0-68L-62-25-57-17 0-57Z', C, 2.8) + p('M-8-57L-52-26', 'none', 1.8)) + p('M0-3C-9-10-13-18-7-22-3-24 0-20 0-18 0-20 3-24 7-22 13-18 9-10 0-3Z', '#d8452f', 2.8) + p('M-62 68H62', 'none', 6) + at(-50, 66, 0, .9, ramo) + at(50, 66, 0, .9, mir(ramo).slice(ramo.length)) + star(-58, -62, 9, C, .2),
  // No Último Minuto: despertador tocando em cima do livro
  minuto: mir(p('M-46-46C-52-66-28-78-14-62Z', O) + p('M-28 32L-40 46', 'none', 9)) + rc(-5, -74, 10, 14, 3, Y, 3.500) + ci(0, -10, 48, Y) + ci(0, -10, 37, C) + [...Array(12)].map((_, i) => `<path d="M0-32V-${i % 3 ? 29 : 25}" transform="translate(0 -10) rotate(${i * 30})" stroke="var(--k)" stroke-width="${i % 3 ? 2.5 : 4}"/>`).join('') +
    p('M0-10L-15-36A30 30 0 0 1 0-40Z', '#d8452f', 0) + p('M0-10V-29', 'none', 6) + p('M0-10L-15-36', 'none', 4) + ci(0, -10, 4.5, O, 3) + livro(-56, 44, 112, 22, G) + p('M34 44H48V78L41 71 34 78Z', '#d8452f', 3.500) + p('M-62-34L-72-40M-64-18H-76M62-34L72-40M64-18H76', 'none', 4.5),
  // Casa Cheia: os livros do clube todos no sofá
  cheia: p('M-54-16Q-54-34-36-34H36Q54-34 54-16V40H-54Z', '#7d9cc4') + carinha(-33, -13, -5, O) + carinha(33, -13, 5, G) + carinha(0, -20, 0, Y) + rc(-48, 18, 96, 28, 8, '#a9c3e0') + p('M0 18V46', 'none', 3) + mir(p('M-70 14Q-70 0-58 0-46 0-46 14V54H-70Z', '#7d9cc4') + p('M-60 54V66', 'none', 8)) + rc(-50, 42, 100, 13, 4, '#7d9cc4') + star(-44, -66, 9, C, .2) + star(2, -74, 11, Y, .2) + star(46, -64, 8, C, .2),
  verso: at(0, 16, 0, 1.05, p('M0 46C-20 32-44 32-66 40V-10C-44-18-20-18 0-4 20-18 44-18 66-10V40C44 32 20 32 0 46Z', K) + mir(p('M0 36C-18 24-38 24-58 30V-18C-38-25-18-24 0-9Z', 'var(--ln)'))) + star(0, -46, 26, 'var(--ln)', .2) + star(-38, -38, 9, 'var(--ln)') + star(38, -38, 9, 'var(--ln)')
};
{ // Passaporte Literário (um desenho para cada grau) e Volta ao Mundo Completa. terra: contornos do assets/world.json num globo visto de cima do Atlântico, raio 100.
const terra = 'M97 4L98 7L98 12L98 15L97 19L96 22L96 19L95 15L94 11L95 8L95 5ZM49 -38L45 -35L46 -32L45 -28L39 -28L43 -28L43 -32L45 -36L48 -38ZM-65 -74L-62 -78L-59 -80L-56 -82L-53 -84L-50 -86L-40 -92L-34 -94L-36 -91L-33 -91L-30 -90L-26 -92L-27 -89L-24 -91L-26 -88L-30 -87L-33 -86L-36 -85L-39 -83L-41 -81L-39 -78L-39 -75L-35 -76L-32 -78L-31 -81L-27 -84L-24 -84L-23 -81L-20 -81L-18 -78L-16 -76L-15 -72L-18 -71L-21 -70L-26 -70L-29 -69L-33 -66L-30 -68L-26 -69L-26 -65L-23 -65L-27 -63L-30 -64L-30 -67L-33 -65L-37 -64L-40 -63L-43 -63L-47 -61L-46 -64L-47 -67L-49 -69L-52 -71L-56 -72L-59 -72L-63 -73ZM-15 -71L-13 -68L-16 -66L-20 -67L-17 -71ZM-18 -92L-15 -91L-13 -88L-16 -87L-18 -84L-22 -84L-25 -86L-22 -87L-19 -89L-23 -91L-21 -93L-18 -93ZM-65 -74L-61 -73L-58 -72L-54 -71L-51 -70L-48 -69L-46 -67L-47 -63L-49 -61L-46 -61L-42 -63L-39 -64L-35 -64L-32 -66L-30 -64L-33 -62L-35 -61L-38 -59L-41 -57L-43 -55L-45 -51L-48 -49L-51 -48L-54 -45L-55 -42L-55 -38L-56 -35L-57 -38L-57 -42L-60 -44L-63 -44L-66 -43L-71 -43L-73 -39L-75 -42L-75 -45L-77 -48L-80 -50L-81 -53L-79 -58L-78 -60L-75 -63L-73 -66L-71 -69L-68 -72ZM-23 59L-23 63L-21 66L-21 69L-26 70L-28 73L-28 76L-27 80L-29 83L-32 83L-34 80L-35 76L-37 73L-38 70L-39 67L-39 63L-41 59L-41 56L-40 52L-39 49L-38 46L-35 47L-30 49L-26 51L-26 54L-22 55L-20 52L-21 57ZM-44 39L-42 42L-41 45L-39 49L-40 52L-41 56L-41 59L-40 62L-38 66L-38 69L-37 73L-35 76L-34 80L-33 83L-28 84L-32 85L-34 83L-37 80L-38 77L-38 74L-40 71L-42 67L-42 63L-42 59L-43 54L-44 48L-44 45L-45 40ZM94 11L94 15L94 18L93 22L92 26L90 23L89 20L87 17L82 16L84 13L85 10L86 6L87 2L87 -1L87 -4L91 -4L93 -6L95 -3L95 0L95 3L95 7ZM99 9L97 4L97 0L97 -3L97 -6L99 -4L99 3L99 6L99 9ZM91 -10L90 -13L88 -16L88 -19L87 -23L86 -30L85 -34L89 -35L92 -32L94 -28L95 -24L95 -20L95 -17L96 -13L95 -16L94 -19L94 -16L92 -13L90 -11ZM86 -30L88 -23L87 -19L88 -16L88 -12L86 -9L82 -10L82 -13L81 -16L80 -19L80 -23L79 -29L77 -33L82 -32ZM69 -72L71 -70L74 -67L72 -68L69 -69L67 -72L64 -75L61 -76L57 -78L55 -80L51 -81L48 -83L45 -86L41 -88L37 -90L33 -92L37 -92L40 -90L43 -89L40 -91L36 -92L40 -91L36 -93L32 -95L29 -96L32 -95L37 -93L34 -94L30 -95L26 -96L23 -97L20 -98L16 -99L13 -99L9 -100L6 -100L3 -100L-0 -100L-6 -100L-11 -99L-14 -99L-18 -98L-21 -98L-24 -97L-29 -96L-25 -97L-22 -97L-19 -98L-22 -97L-18 -98L-15 -99L-11 -99L-7 -100L-4 -100L-1 -100L3 -100L-0 -100L-4 -100L-1 -100L4 -100L8 -100L12 -99L8 -100L4 -100L8 -100L12 -99L16 -99L20 -98L24 -97L27 -96L32 -95L35 -94L38 -93L41 -91L44 -90L47 -88L50 -87L53 -85L56 -83L59 -81L62 -79L64 -76L67 -74ZM33 -92L34 -89L36 -87L39 -84L41 -82L37 -82L34 -84L33 -88L30 -92ZM-1 -97L3 -98L6 -97L9 -95L10 -92L9 -89L6 -88L2 -86L-1 -84L-2 -81L-5 -82L-7 -85L-8 -88L-5 -90L-7 -93L-10 -94L-7 -96L-4 -97ZM75 52L80 46L83 46L86 43L88 40L87 45L86 48L84 51L81 54L79 57L76 59L73 60L74 56ZM-81 -51L-79 -49L-76 -48L-77 -44L-75 -42L-75 -39L-75 -36L-76 -33L-76 -29L-75 -25L-72 -26L-70 -29L-66 -30L-67 -26L-69 -24L-72 -23L-74 -20L-76 -22L-79 -22L-82 -25L-84 -27L-84 -31L-83 -35L-83 -38L-83 -41L-82 -44L-81 -48L-83 -45L-84 -41L-85 -37L-85 -41L-85 -44L-83 -48ZM-23 59L-20 60L-17 61L-17 65L-20 65L-23 63L-24 60ZM-16 64L-19 61L-22 59L-20 55L-18 53L-20 49L-22 47L-25 47L-26 43L-26 40L-27 37L-31 35L-32 33L-36 31L-39 29L-41 26L-44 28L-47 28L-50 26L-52 23L-51 20L-49 17L-46 12L-47 8L-44 6L-41 8L-38 7L-38 3L-34 2L-31 1L-31 5L-29 8L-26 6L-23 6L-20 6L-18 4L-15 7L-15 10L-11 11L-8 12L-4 14L1 16L6 17L9 19L12 20L13 23L11 27L8 29L6 32L5 37L5 40L2 45L0 48L-4 49L-7 50L-10 53L-10 56L-13 60L-15 63ZM-45 28L-42 27L-39 26L-37 31L-34 32L-31 33L-30 37L-27 38L-25 42L-29 42L-33 44L-35 46L-38 46L-42 43L-43 40L-44 35L-44 32ZM-47 16L-51 18L-52 21L-51 24L-48 26L-45 28L-44 31L-45 34L-44 37L-47 39L-50 36L-53 34L-55 32L-58 26L-60 23L-62 19L-63 16L-59 16L-57 13L-55 10L-52 13L-48 13ZM-42 7L-47 6L-47 9L-47 16L-48 13L-52 13L-53 10L-56 8L-60 6L-58 2L-58 -1L-58 -5L-55 -8L-52 -11L-48 -13L-50 -10L-51 -7L-50 -4L-47 -3L-44 -2L-43 1L-43 5ZM-57 -7L-60 -7L-62 -5L-65 -7L-62 -8L-59 -8ZM-65 -11L-68 -12L-70 -16L-67 -17L-64 -18L-65 -15L-65 -12ZM-63 -19L-66 -18L-69 -15L-71 -18L-69 -20L-66 -20ZM-74 -19L-73 -22L-72 -24L-71 -21L-72 -18ZM-32 1L-35 2L-39 2L-36 5L-40 7L-43 5L-43 1L-43 -2L-46 -2L-50 -3L-50 -7L-51 -10L-48 -11L-49 -8L-46 -11L-43 -9L-39 -8L-35 -9L-32 -7L-31 -4L-33 -1ZM-25 6L-28 7L-31 5L-30 2L-33 -1L-31 -2L-28 -3L-26 -0L-27 3ZM-21 6L-24 6L-27 4L-26 1L-23 -0L-21 3ZM-16 3L-18 5L-21 6L-21 3L-21 -0L-17 2ZM48 -71L51 -69L53 -66L55 -63L51 -62L47 -62L45 -66L42 -68L41 -71L44 -73L46 -72ZM-55 9L-57 13L-59 16L-62 15L-61 12L-63 9L-61 6L-58 7ZM-60 -32L-56 -31L-53 -29L-51 -27L-55 -26L-56 -29L-59 -30L-63 -30L-60 -32ZM89 40L88 36L90 33L91 30L92 33L90 37ZM88 40L86 43L84 46L81 48L82 41L85 36L88 34L88 38ZM80 46L77 52L75 50L76 47L77 43L77 39L77 35L83 34L86 34L83 41ZM42 -15L41 -18L44 -20L47 -17L49 -14L44 -13ZM50 -13L48 -16L51 -18L57 -19L55 -28L53 -34L60 -31L65 -28L67 -26L69 -22L66 -19L63 -18L61 -15L58 -12L57 -9L54 -11L51 -13ZM40 -27L45 -28L46 -32L45 -35L49 -36L55 -34L55 -28L57 -20L51 -18L48 -17L46 -19L43 -19L41 -22L41 -25ZM70 -4L68 -9L67 -12L68 -14L71 -12L70 -9ZM77 -33L79 -31L80 -26L80 -21L81 -18L77 -17L74 -17L70 -17L70 -13L67 -15L65 -18L68 -20L68 -26L72 -30L74 -34ZM70 -4L70 -7L70 -11L70 -15L73 -17L76 -16L79 -17L82 -15L81 -11L80 -8L78 -5L77 -2L74 -0L72 -4ZM81 -16L82 -13L82 -10L83 -7L83 -4L84 -1L85 3L81 2L78 -0L77 -3L78 -6L80 -9L81 -12L81 -15ZM66 -11L67 -8L67 -5L66 -1L63 -1L63 -5L62 -9L64 -11ZM55 -9L58 -10L61 -9L63 -6L62 -3L59 -0L56 -2L55 -6L55 -9ZM46 -13L50 -13L53 -13L55 -10L55 -6L52 -6L50 -9L47 -6L46 -9L46 -12ZM55 -5L56 -1L53 -1L51 -4L54 -4ZM47 -6L49 -9L52 -7L51 -3L48 -5ZM59 -10L60 -14L62 -17L65 -18L67 -15L67 -12L62 -11L60 -8ZM93 -6L91 -4L87 -4L87 -1L85 1L84 -2L83 -5L84 -8L86 -10L88 -14L90 -11L92 -8ZM87 -1L87 2L86 5L85 10L84 13L81 14L80 11L83 9L83 5L82 2L85 -0ZM80 2L83 3L83 7L83 10L81 12L78 10L78 6ZM94 18L95 21L95 24L92 28L90 32L89 34L86 31L88 26L90 23L92 26L93 22L93 19ZM95 22L98 19L97 23L96 27L95 30L93 34L91 37L90 41L88 44L86 47L88 43L89 40L90 37L91 34L93 31L94 26L93 30L95 27L95 24ZM81 16L85 16L85 19L88 17L89 21L89 24L86 31L85 35L79 35L78 31L79 28L81 25L81 22L81 18ZM67 -45L66 -48L63 -50L62 -54L65 -52L68 -48L68 -45ZM49 -38L50 -42L52 -44L54 -46L53 -49L54 -52L57 -54L60 -55L63 -52L63 -49L67 -45L69 -41L70 -38L72 -36L72 -30L70 -27L66 -27L60 -31L55 -34ZM41 -82L39 -84L37 -86L34 -89L31 -91L36 -89L39 -87L42 -84L46 -81L43 -81ZM59 -77L62 -75L65 -74L67 -71L66 -68L64 -71L61 -71L58 -74L59 -77ZM53 -78L56 -76L58 -74L55 -73L52 -75L49 -77L52 -78ZM66 -68L68 -66L65 -66L62 -68L60 -71L63 -71ZM49 -77L52 -75L53 -72L55 -69L52 -70L48 -71L46 -74L45 -77L48 -77ZM79 -60L79 -57L76 -57L73 -59L71 -62L72 -65L75 -64L78 -61ZM45 -53L43 -57L43 -60L40 -61L43 -63L47 -63L51 -62L51 -58L52 -55L49 -53ZM54 -68L57 -68L60 -64L62 -62L66 -61L67 -57L64 -60L61 -61L58 -63L55 -65L53 -66ZM37 -75L34 -77L32 -79L36 -78L39 -77L42 -75L40 -72L37 -73ZM33 -92L37 -90L40 -89L44 -87L46 -85L42 -85L40 -87L37 -89L34 -91ZM-26 43L-25 47L-22 47L-20 49L-20 52L-22 55L-26 54L-24 51L-28 49L-33 46L-32 43L-28 42ZM85 -47L84 -50L87 -48L89 -45L91 -42L92 -39L93 -36L95 -32L96 -29L94 -32L92 -35L90 -39L88 -42L86 -45ZM52 -51L55 -47L53 -44L51 -42L48 -41L48 -37L45 -34L43 -30L39 -28L40 -32L41 -35L43 -38L45 -40L46 -44L46 -47L48 -50L52 -51ZM91 -36L88 -35L83 -39L80 -45L79 -48L81 -50L84 -48L86 -44L83 -47L85 -44L88 -41L90 -37ZM85 -34L86 -30L82 -32L78 -35L74 -34L72 -36L70 -40L68 -44L67 -47L70 -49L72 -47L76 -46L75 -49L78 -49L80 -45L83 -39ZM99 -14L99 -8L99 -5L97 -8L96 -10L96 -14L95 -17L95 -21L97 -19L98 -15ZM95 -3L93 -6L92 -8L90 -11L91 -15L94 -14L94 -18L95 -15L96 -11L97 -8L97 -4ZM27 -17L30 -14L31 -7L31 -4L35 -4L29 -4ZM73 7L75 10L75 16L74 19ZM-34 -14L-32 -11L-32 -4L-32 -1L-29 -1L-34 -1ZM-32 -13L-29 -10L-30 -3L-30 0L-26 0L-32 -0ZM-35 -17L-32 -14L-32 -8L-33 -4L-29 -4L-35 -4ZM-35 -20L-33 -17L-33 -11L-34 -8L-30 -7L-36 -8ZM49 -61L52 -60L54 -55L57 -53L54 -52ZM-36 -11L-33 -8L-33 -1L-33 2L-30 2L-36 2ZM-35 -13L-32 -10L-33 -3L-33 -0L-29 0L-35 -0Z';
const AZ = '#4f7fa8', MAR = '#8fbdd0', VM = '#c9402f', VD = '#3f8a63', RX = '#7b62ab';
const globo = (x, y, r, mar = MAR, t = G, w = 4) => at(x, y, 0, 1, ci(0, 0, r, mar, 0) + `<g transform="scale(${r / 100})"><path d="${terra}" fill="${t}" stroke="${K}" stroke-width="${250 / r}" stroke-linejoin="round"/><path d="${terra}" fill="${t}" stroke="${t}" stroke-width="${90 / r}" stroke-linejoin="round"/></g>` +
  `<path d="M${-r * .72} ${-r * .3}A${r * .78} ${r * .78} 0 0 1 ${-r * .3} ${-r * .72}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${r * .09}" stroke-linecap="round"/>` + ci(0, 0, r, 'none', w));
// Carimbo: só a tinta, sem o contorno preto das cartas. Caixa de ±16.
const FIG = {
  torre: 'M-7 9L0-10 7 9M-4 2H4M-5.5 5.5H5.5', torii: 'M-10-7Q0-10 10-7M-8-2H8M-6-7V9M6-7V9', piramide: 'M-10 7L-2-8 6 7ZM3 1L6-4 11 7H6',
  aviao: 'M0-10C2-10 2-6 2-3L10 3V5.5L2 3V7L5 9.5H-5L-2 7V3L-10 5.5V3L-2-3C-2-6-2-10 0-10Z', palmeira: 'M-1 10Q-2 2 1-4M1-4Q-6-9-9-2M1-4Q8-9 10-2M1-4Q-3-11-8-9M1-4Q5-11 9-9', monte: 'M-10 7Q-6 7-4-1T2-7 6 3 10 7Z' };
const carimbo = (x, y, a, s, cor, fig, forma = 'o', w = 2.6) => { const cheio = fig === 'aviao';
  const b = { o: '<circle r="16"/><circle r="12.5" stroke-width="1.2"/>', q: '<rect x="-17" y="-14" width="34" height="28" rx="3"/><rect x="-14" y="-11" width="28" height="22" rx="1.5" stroke-width="1.2"/>', h: '<path d="M-9-15H9L18 0 9 15H-9L-18 0Z"/>' }[forma] || '';
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${b}<path d="${FIG[fig]}" transform="scale(.9)" ${cheio ? `fill="${cor}" stroke-width="1"` : ''}/></g>`; };
const aberto = f => p('M0 46C-20 32-44 32-66 40V-10C-44-18-20-18 0-4 20-18 44-18 66-10V40C44 32 20 32 0 46Z', f, 5) + mir(p('M0 36C-18 24-38 24-58 30V-18C-38-25-18-24 0-9Z', C, 5) + p('M-48-6q18-4 36 5M-48 6q18-4 36 5M-48 18q18-4 36 5', 'none', 3));
const tinta = (d, cor, w = 5) => p(d, 'none', w + 6) + p(d, 'none', w, `style="stroke:${cor}"`); // traço colorido com contorno
const fechado = rc(-41, -58, 88, 122, 8, C, 3.5) + p('M-38 58H44M-38 54H45', 'none', 1.5) + rc(-46, -64, 88, 122, 9, AZ) + p('M-35-64V58', 'none', 3) +
  ci(3, -14, 25, Y, 3.5) + at(3, -14, 45, 1.7, p(FIG.aviao, C, 2)) + p('M-17 24H23', 'none', 6, 'style="stroke:var(--y)"') + p('M-9 35H15', 'none', 4, 'style="stroke:var(--y)"') + p('M-14-50H20', 'none', 4, 'style="stroke:var(--y)"');
const olhos = (x, y, d, r) => [-d, d].map(k => ci(x + k, y, r, '#fff', 3) + ci(x + k + r * .15, y + r * .1, r * .55, K, 0) + ci(x + k + r * .35, y - r * .2, r * .2, '#fff', 0)).join('');
const bochecha = (x, y, d, r) => ci(x - d, y, r, '#e88fa0', 0) + ci(x + d, y, r, '#e88fa0', 0);
const nuvem = (x, y, e) => at(x, y, 0, e, p('M-22 9Q-31 8-29-1-27-9-18-8-14-20-2-18 8-17 11-9 23-12 26-2 27 9 17 9Z', C, 3.5));
const lombada = (x, y, a, w, h, f) => at(x, y, a, 1, rc(-w / 2, -h, w, h, 2.5, f, 3.5) + p(`M${-w / 2} ${-h + 9}H${w / 2}M${-w / 2} ${-h + 15}H${w / 2}`, 'none', 2));
const passageiro = (x, y, a, f) => at(x, y, a, .7, rc(-15, -28, 30, 58, 5, f) + p('M-8-28V30', 'none', 3) + ci(-1, -12, 2.8, K, 0) + ci(9, -12, 2.8, K, 0) + p('M-1-4Q4 3 9-4', 'none', 3));
Object.assign(ART, {
  // Bronze: o único passaporte
  paises1: at(-3, 2, -7, 1, fechado) + at(37, 44, 0, 1, ci(0, 0, 27, C, 4) + carimbo(0, 0, -14, 1.25, VM, 'torre')) + at(-50, 62, 0, .9, ramo),
  // Prata: a mala cheia de livros, dando tchau
  paises2: at(-2, 2, -5, 1, tinta('M-22-20V-76H22V-20', Y, 4) + lombada(-29, -14, -9, 15, 40, VM) + lombada(-12, -14, -2, 14, 50, G) + lombada(5, -14, 3, 16, 43, AZ) + lombada(25, -14, 11, 15, 47, Y) +
    tinta('M46 22Q66 18 64-6', O, 6) + ci(64, -10, 7.5, O, 3.5) + tinta('M-46 24Q-62 30-58 46', O, 6) + ci(-57, 48, 7, O, 3.5) +
    ci(-26, 67, 8, '#77727f') + ci(26, 67, 8, '#77727f') + rc(-48, -20, 96, 84, 15, O) + p('M-48-3H48', 'none', 3) + rc(-9, -10, 18, 13, 3, Y, 3) + olhos(0, 18, 16, 9.5) + bochecha(0, 32, 29, 5) + p('M-10 32Q0 46 10 32Z', VM, 3) +
    at(-32, 50, -12, .55, star5(0, 0, 17, Y)) + at(33, 50, 10, .62, ci(0, 0, 16, C, 4) + carimbo(0, 0, 0, .75, AZ, 'palmeira', 'x', 3.4))) + p('M74-22L79-29M77-10H84', 'none', 4),
  // Ouro: livros passeando de balão
  paises3: nuvem(-52, 2, .9) + p('M-12 9L-29 56M12 9L29 56', 'none', 3.5) + passageiro(-10, 46, -5, G) + passageiro(11, 45, 6, AZ) + rc(-28, 58, 56, 28, 7, '#a86b42') + p('M-28 67H28M-28 76H28M-10 58V86M10 58V86', 'none', 2) + rc(-31, 54, 62, 8, 4, Y, 3.5) +
    at(0, -12, 0, .87, p('M0-88C44-88 64-60 58-32 52-8 25 10 15 26H-15C-25 10-52-8-58-32-64-60-44-88 0-88Z', VM) + mir(p('M0-88C-26-88-42-60-38-32-34-6-16 12-10 26H0Z', C, 3.5)) + p('M0-88C16-88 22-60 20-32 17-6 8 12 5 26H-5C-8 12-17-6-20-32-22-60-16-88 0-88Z', VM, 3.5) +
    p('M-57-30Q-47-20-38-30-28-18-19-30-9-18 0-30 9-18 19-30 28-18 38-30 47-20 57-30', 'none', 8) + p('M-57-30Q-47-20-38-30-28-18-19-30-9-18 0-30 9-18 19-30 28-18 38-30 47-20 57-30', 'none', 3, 'style="stroke:var(--y)"')) + nuvem(57, 26, .85) + nuvem(-52, 64, .75) + p('M52-2q5-6 9 0 5-6 9 0M-74-50q4-5 7 0 4-5 7 0', 'none', 3),
  // Diamante: livro de dobradura, com o mundo saltando das páginas
  paises4: nuvem(-52, -44, .72) + '<path d="M-14-64Q12-58 34-68" fill="none" stroke="var(--c)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 7"/>' + at(53, -72, 66, 1.6, p(FIG.aviao, '#fff', 2.4)) +
    at(0, 48, 0, 1, p('M0 40C-22 26-50 26-76 34V2C-50-8-22-6 0 8 22-6 50-8 76 2V34C50 26 22 26 0 40Z', VM) + mir(p('M0 31C-20 19-42 19-67 25V-6C-42-15-20-13 0 1Z', C, 3.5)) + p('M0 1V31', 'none', 3)) +
    at(0, 42, 0, 1.12, p('M-30 6C-18-6-13-34 0-36 13-34 18-6 30 6Q0 12-30 6Z', G, 3.5) + p('M-6-34L-5-59-28-61V-68L-6-71H6L28-68V-61L5-59 6-34Z', C, 3.2) + ci(0, -77, 6, C, 3.2) + p('M0-58V-38', 'none', 1.8)) +
    at(-46, 50, 0, 1, p('M-19 0C-10-20-5-42-3-70H3C5-42 10-20 19 0H9Q0-18-9 0Z', O, 3.5) + p('M-11-22H11M-6-42H6M0-70V-80', 'none', 3.5)) +
    at(47, 50, 0, 1, rc(-11, -62, 22, 62, 2, '#e3bd77', 3.5) + p('M-4-30V-6M4-30V-6', 'none', 2.2) + ci(0, -47, 8, C, 3) + p('M0-52V-47H4', 'none', 2.2) + p('M-14-62L0-86 14-62Z', VD, 3.5)) +
    at(-20, 64, 0, 1, p('M-21 0L-2-27 19 0Z', Y, 3.5) + p('M-2-27L4 0M-11-13H1M-17-6H3', 'none', 1.8)) + at(23, 63, 0, 1, tinta('M-10-20V0M10-20V0M-11-12H11M-16-23Q0-19 16-23', VM, 3.5)),
  // Rara: o próprio planeta, de capa e coroa, lendo
  mundo: p('M-24-46C-58-14-70 26-66 62-52 54-40 58-30 66-18 56 18 56 30 66 40 58 52 54 66 62 70 26 58-14 24-46Z', VM) + p('M-46 6C-54 24-56 40-55 52M46 6C54 24 56 40 55 52', 'none', 2.5) +
    tinta('M-15 26V62M15 26V62', AZ, 6) + mir(p('M-6 74V64Q-8 58-15 58-22 58-22 64-34 65-34 74Z', Y, 3.5)) + globo(0, -18, 47) + ci(-17, -26, 13, '#fff', 3.5) + ci(17, -26, 13, '#fff', 3.5) + ci(-14, -21, 7, K, 0) + ci(14, -21, 7, K, 0) + ci(-11.5, -24, 2.5, '#fff', 0) + ci(16.5, -24, 2.5, '#fff', 0) +
    bochecha(0, -8, 32, 5.5) + p('M-8-9Q0 0 8-9', 'none', 4) + p('M-25-59L-31-86-14-74 0-92 14-74 31-86 25-59Q0-67-25-59Z', Y) + ci(-31, -87, 4, VM, 3) + ci(0, -93, 4.5, G, 3) + ci(31, -87, 4, VM, 3) +
    tinta('M-44-4Q-60 10-42 26M44-4Q60 10 42 26', AZ, 6) + at(0, 22, 0, .66, aberto(O)) + ci(-42, 26, 7, C, 3.5) + ci(42, 26, 7, C, 3.5) + star5(-63, -50, 9, Y) + star5(63, -50, 9, Y) + star(-60, -18, 8) + star(61, -20, 8),
});
}
{ // Palavra Cumprida: o calendário de 2027 todo marcado e um livro de medalha
const alg = { 2: 'M0 5Q1-2 8-2 16-2 15 6 14 12 0 21H16', 0: 'M8-2Q0-2 0 10T8 21 16 10 8-2Z', 7: 'M0-2H16L6 21' };
const num = [...'2027'].map((n, i) => at(-46 + i * 25, -52, 0, 1, p(alg[n], 'none', 9.5) + p(alg[n], 'none', 4.5, 'style="stroke:var(--c)"'))).join('');
const dia = (x, y) => p('M' + x + ' ' + y + 'l4 5 8-10', 'none', 4, 'style="stroke:#3f8a63"');
ART.palavra = rc(-60, -62, 126, 124, 10, '#a98f6a') + rc(-64, -68, 126, 124, 10, C) + p('M-64-24V-58Q-64-68-54-68H52Q62-68 62-58V-24Z', '#d8452f') + num +
  [-42, -14, 14, 42].map(x => rc(x - 4, -80, 8, 20, 4, Y, 3)).join('') + p('M-64 2H62M-64 28H62M-32-24V56M-1-24V56M30-24V56', 'none', 1.6, 'stroke-opacity=".35"') +
  [[-54, -11], [-23, -11], [9, -11], [41, -11], [-54, 15], [41, 15], [-54, 42], [41, 42]].map(d => dia(...d)).join('') +
  p('M-24 26Q-42 18-44-2M28 26Q46 18 48-2', 'none', 11) + p('M-24 26Q-42 18-44-2M28 26Q46 18 48-2', 'none', 5, 'style="stroke:var(--o)"') + ci(-44, -5, 7, C, 3.5) + ci(48, -5, 7, C, 3.5) +
  p('M-10 66V80H-18M14 66V80H22', 'none', 8) + rc(-28, -8, 60, 78, 7, O) + p('M-17-8V70', 'none', 3) + p('M-17 58H32V63Q32 70 25 70H-17Z', C, 3) +
  ci(-4, 9, 7.5, '#fff', 3) + ci(18, 9, 7.5, '#fff', 3) + ci(-3, 8, 3.8, K, 0) + ci(19, 8, 3.8, K, 0) + ci(-1.5, 6.5, 1.4, '#fff', 0) + ci(20.5, 6.5, 1.4, '#fff', 0) + ci(-10, 20, 4, '#e88fa0', 0) + ci(25, 20, 4, '#e88fa0', 0) + p('M-1 20Q7 31 15 20Z', K, 2.5) +
  p('M-1 32L4 44 10 44 15 32Z', '#4f7fa8', 2.5) + ci(7, 48, 9, Y, 3) + star5(7, 48, 5, C) +
  star(-68, -30, 9, Y, .2) + star(74, -44, 10, C, .2) + star(74, 34, 8, Y, .2) + star(-72, 62, 8, C, .2);
}
let DEFS = '';
{ // moldura
  let raios = ''; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, b = a + Math.PI / 20; raios += `M0 0L${(260 * Math.cos(a)).toFixed(1)} ${(260 * Math.sin(a)).toFixed(1)}L${(260 * Math.cos(b)).toFixed(1)} ${(260 * Math.sin(b)).toFixed(1)}Z`; }
  const face = 'M44 14H196V24H216V44H226V301H216V321H196V331H44V321H24V301H14V44H24V24H44Z';
  const los = (x, y, r, f = 'var(--ln)') => `<path d="M${x} ${y - r}L${x + r} ${y} ${x} ${y + r} ${x - r} ${y}Z" fill="${f}"/>`;
  const q = g => ['', 'translate(240 0) scale(-1 1)', 'translate(0 345) scale(1 -1)', 'translate(240 345) scale(-1 -1)'].map(t => `<g transform="${t}">${g}</g>`).join('');
  DEFS = `<clipPath id="rba-cf"><path d="${face}"/></clipPath><radialGradient id="rba-lz"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<g id="rba-base"><rect x="1" y="1" width="238" height="343" rx="15" fill="#1c1a21" stroke="#46424f" stroke-width="2"/><path d="${face}" fill="var(--f2)"/><g clip-path="url(#rba-cf)"><path d="${raios}" transform="translate(120 176)" fill="var(--f1)"/><ellipse cx="120" cy="176" rx="150" ry="175" fill="url(#rba-lz)"/></g><path d="${face}" fill="none" stroke="var(--ln)" stroke-width="2"/><path d="${face}" transform="translate(120 172.5) scale(.925 .95) translate(-120 -172.5)" fill="none" stroke="var(--ln)" stroke-width="1.2" opacity=".55"/><circle cx="120" cy="180" r="97" fill="var(--ln)" fill-opacity=".13" stroke="var(--ln)" stroke-opacity=".6" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round"/>${q(los(20, 20, 6.5))}</g>
<g id="rba-orn">${star(92, 47, 8)}${star(148, 47, 8)}${star(68, 66, 5, Y)}${star(172, 66, 5, Y)}${star(94, 302, 8)}${star(146, 302, 8)}${star(120, 314, 5, Y)}</g>
<g id="rba-crista"><g transform="translate(120 12)">${p('M-9 4H9V31L0 23-9 31Z', '#d8452f', 2.8)}${p('M0 13C-11 6-24 6-35 10V-12C-24-16-11-16 0-8 11-16 24-16 35-12V10C24 6 11 6 0 13Z', 'var(--m)', 3)}${mir(p('M0 7C-9 1-20 1-29 4V-13C-20-16-9-14 0-6Z', C, 2.5) + p('M-23-7q9-1 17 3M-23-1q9-1 17 3', 'none', 1.6))}</g></g>` +
    Object.entries(ART).map(([k, v]) => `<g id="rba-a-${k}">${v}</g>`).join('');
}
const pontos = g => g > 0 && g < 5 ? [...Array(g)].map((_, i) => { const x = 120 + (i - (g - 1) / 2) * 14; return `<path d="M${x} 333.500l4.5 4.5-4.5 4.5-4.5-4.500Z" fill="var(--ln)"/>`; }).join('') : '';
// `ini`: iniciais do autor no tinteiro de Discípulo de <autor>
const carta = (art, g, ini = '') => `<svg xmlns="http://www.w3.org/2000/svg" style="${TOM[g]}" viewBox="0 0 240 345" aria-hidden="true"><use href="#rba-base"/><use href="#rba-orn" class="rba-orn"/><use href="#rba-a-${art}" transform="translate(120 180) scale(1.1)"/>${ini && art === 'autor' ? `<g transform="translate(119 243)"><rect x="-27" y="-14" width="54" height="29" rx="6" fill="var(--c)" stroke="var(--k)" stroke-width="3"/><text y="8.5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="22" fill="var(--k)">${ini}</text></g>` : ''}<use href="#rba-crista"/>${pontos(g)}</svg>`;
// Leque simétrico de 1 a 5 cartas, centrado e escalado para caber em W x H. ord[0] = carta da frente.
function leque(n, W, H, ab = 1) {
  const passo = [0, 0, 15, 17, 13, 11][n] * ab, R = 1.55, r = 345 / 240, meio = (n - 1) / 2, impar = n % 2;
  let c = [...Array(n)].map((_, i) => { const a = (i - meio) * passo, q = a * Math.PI / 180, f = impar && i === meio && n > 1; return { a, x: R * 1.35 * Math.sin(q), y: R * 1.35 * (1 - Math.cos(q)) - (f ? .03 : 0), s: f ? 1.06 : 1 }; });
  let X = [9, -9], Yy = [9, -9];
  for (const k of c) { const q = k.a * Math.PI / 180, w = k.s / 2 * (Math.abs(Math.cos(q)) + r * Math.abs(Math.sin(q))), h = k.s / 2 * (Math.abs(Math.sin(q)) + r * Math.abs(Math.cos(q))); X = [Math.min(X[0], k.x - w), Math.max(X[1], k.x + w)]; Yy = [Math.min(Yy[0], k.y - h - .04), Math.max(Yy[1], k.y + h)]; }
  const w = Math.min(W / (X[1] - X[0]), H / (Yy[1] - Yy[0])), my = (Yy[0] + Yy[1]) / 2;
  c = c.map((k, i) => ({ a: k.a, x: k.x * w, y: (k.y - my) * w, s: k.s, d: Math.abs(i - meio - (impar ? 0 : .1)) })).sort((a, b) => a.d - b.d);
  return { w, h: w * r, c };
}
const lequeHTML = (cs, W, H) => { const L = leque(cs.length, W, H, .68); return cs.map(([art, g, ini], i) => { const k = L.c[i]; return `<div class="rba-cd" style="width:${L.w}px;height:${L.h}px;z-index:${9 - i};transform:translate(-50%,-50%) translate(${k.x}px,${k.y}px) rotate(${k.a}deg) scale(${k.s})">${carta(art, g, ini)}</div>`; }).join(''); };

// ---------- Lista ----------
const GR = ['', 'Bronze', 'Prata', 'Ouro', 'Diamante', 'Rara', 'Secreta'], nf = n => Number(n).toLocaleString('pt-BR');
const um = (s, p) => v => v === '1' ? `1 ${s}` : `${v} ${p}`;
const Q = { // metas: as mesmas de GOALS em functions/_conquistas.js
  livros: ['Devorador de Livros', [5, 25, 100, 300], um('livro lido', 'livros lidos')], paginas: ['Maratonista de Páginas', [1e3, 1e4, 5e4, 15e4], um('página lida', 'páginas lidas')],
  chama: ['Chama Acesa', [7, 30, 100, 365], um('dia seguido lendo', 'dias seguidos lendo')], generos: ['Andarilho dos Gêneros', [3, 6, 10, 15], um('gênero lido', 'gêneros diferentes lidos')],
  autor: ['Discípulo', [3, 5, 7, 15]], autores: ['Colecionador de Autores', [10, 30, 75, 150], um('autor lido', 'autores diferentes lidos')],
  sagas: ['Caçador de Sagas', [1, 3, 10, 25], um('saga concluída', 'sagas concluídas')], foco: ['Mestre do Foco', [5, 25, 100, 500], um('hora no Foco', 'horas no Foco')],
  critica: ['Crítico Literário', [1, 10, 50, 150], um('resenha escrita', 'resenhas escritas')],
  clube: ['Leitor de Clube', [1, 5, 15, 40], um('leitura de clube concluída', 'leituras de clube concluídas')], podio: ['Pódio', [1, 3, 10, 25], um('pódio em leitura de clube', 'pódios em leituras de clube')],
  anfitriao: ['Anfitrião', [1, 3, 10, 20], um('leitura do seu clube concluída por 4 pessoas ou mais', 'leituras dos seus clubes concluídas por 4 pessoas ou mais')],
  paises: ['Passaporte Literário', [5, 15, 40, 90], um('país lido', 'países diferentes lidos')],
};
// Frase de cada grau.
const FRASES = { paises: ['', 'O primeiro carimbo a gente não esquece', 'A mala já vive pronta', 'Cada livro leva para mais longe', 'Abriu o livro, saiu o mundo'] };
const RARAS = { beta: ['Beta Tester', 'Testou o RetroBook antes de todo mundo'] };
// Rara que se ganha lendo: aparece para todos, com o quanto falta.
const MUNDO = { nome: 'Volta ao Mundo Completa', como: 'Leu autores dos 193 países da ONU', frase: 'O planeta inteiro virou seu fã', m: [193] };
const SEC = { // nome, dica, como ganhou
  anonovo: ['Ano Novo, Livro Novo', 'Começou com o pé direito', 'Leu no dia 1º de janeiro'], fenix: ['Fênix', 'Todo fim tem volta', 'Voltou depois de 30 dias parado e leu 7 dias seguidos'],
  natal: ['Noite Feliz', 'Uma data especial', 'Leu no dia 25 de dezembro'], dose: ['Dose Dupla', 'Dois de uma vez', 'Terminou dois livros no mesmo dia'],
  malabar: ['Malabarista', 'Um livro só é pouco', 'Leu 3 livros ao mesmo tempo'],
  semculpa: ['Sem Culpa', 'Nem todo livro é para você', 'Colocou o primeiro livro em Abandonados'], coracao: ['Coração Mole', 'Tudo é cinco estrelas', 'Deu nota 5 a 20 livros'],
  implacavel: ['Implacável', 'Sem piedade', 'Deu meia estrela a um livro'], az: ['Do A ao Z', 'Quase o alfabeto inteiro', 'Leu títulos que começam com 20 letras diferentes'], obsessao: ['Obsessão', 'Um só, mas que livro', 'Leu o mesmo livro 3 vezes'],
  minuto: ['No Último Minuto', 'Por um triz', 'Concluiu o livro do clube no último dia do prazo'], cheia: ['Casa Cheia', 'Ninguém ficou para trás', 'Participou de uma leitura de clube que todos concluíram'],
  palavra: ['Palavra Cumprida', 'Prometeu e leu', 'Completou a meta de leitura de 2027'],
};
const INVISIVEL = ['palavra']; // nem como "???" nem na conta das secretas: só aparece para quem já ganhou
const iniciais = nome => { const w = String(nome || '').split(/[,;&]/)[0].match(/[\p{L}]+/gu) || []; return ((w[0]?.[0] || '') + (w.length > 1 ? w.at(-1)[0] : '')).toUpperCase(); };
// Do que o servidor mandou para as cartas da tela. visita: perfil de outra pessoa, só as que ela tem; a secreta chega como "s0", sem nome, se você não tiver a mesma.
function lista(d, visita) {
  const tem = new Map(d.items.map(i => [i.k, i])), ia = tem.get('autor'), autor = ia?.v > 1 ? ia.author : ''; // com um livro de cada, ainda não há autor preferido
  const q = Object.entries(Q).map(([k, [nome, m, f]]) => { const i = tem.get(k) || { g: 0, v: 0 };
    return { k, art: k, tipo: 'q', frase: FRASES[k]?.[i.g], g: i.g, v: i.v, m, tem: i.g > 0, ini: k === 'autor' ? iniciais(autor) : '', nome: k !== 'autor' ? nome : autor ? `Discípulo de ${autor}` : 'Discípulo de um autor', f: f || um(`livro ${autor ? `de ${autor}` : 'do mesmo autor'} lido`, `livros ${autor ? `de ${autor}` : 'do mesmo autor'} lidos`) }; });
  const r = Object.entries(RARAS).map(([k, [nome, como]]) => ({ k, art: k, tipo: 'r', g: 5, nome, como, tem: tem.has(k) }));
  const mu = tem.get('mundo'); if (mu) r.push({ ...MUNDO, k: 'mundo', art: 'mundo', tipo: 'm', g: 5, v: mu.v, f: Q.paises[2], tem: mu.g > 0 });
  const s = visita ? d.items.filter(i => SEC[i.k] || /^s\d+$/.test(i.k)).map(({ k }) => ({ k, tipo: 's', g: 6, tem: true, ...(SEC[k] ? { art: k, nome: SEC[k][0], como: SEC[k][2] } : { art: 'segredo', nome: 'Conquista secreta', oculta: true }) }))
    : Object.entries(SEC).filter(([k]) => tem.has(k) || !INVISIVEL.includes(k)).map(([k, [nome, dica, como]]) => tem.has(k) ? { k, art: k, tipo: 's', g: 6, nome, como, tem: true } : { k, art: 'verso', tipo: 's', g: 6, nome: '???', dica, tem: false });
  return [...q, ...r, ...s].filter(a => a.tem || (!visita && a.tipo !== 'r'));
}
const cartas = a => !a.tem ? [['verso', 0]] : a.tipo === 'q' ? Array.from({ length: a.g }, (_, i) => [a.k === 'paises' ? `paises${a.g - i}` : a.art, a.g - i, a.ini]) : [[a.art, a.g]];
// No perfil, no máximo 2 cartas: a mais recente na frente e a anterior atrás.
const tile = (a, { barra = false, attr = '' } = {}) => { const prox = a.m?.[a.tem ? a.g : 0];
  const sub = a.tipo === 's' && !a.tem ? a.dica : a.tem ? GR[a.g] : `${nf(a.v)} de ${nf(a.m[0])}`;
  return `<button type="button" class="rba-t${a.tem ? '' : ' is-off'}" data-rba="${a.k}" ${attr}><span class="rba-fan" data-n="${esc(JSON.stringify(cartas(a).slice(0, 2)))}"></span><b>${esc(a.nome)}</b><small>${esc(sub)}</small>${barra && prox ? `<span class="rba-bar" role="img" aria-label="${nf(a.v)} de ${nf(prox)}"><i style="width:${Math.min(100, a.v / prox * 100)}%"></i></span>` : ''}</button>`; };
// Brilho na carta da frente das que a pessoa tem. Dentro da carta, para balançar junto (CSS em index.html).
const ajustar = r => r.querySelectorAll('.rba-fan[data-n]').forEach(f => { if (!f.clientWidth) return; f.innerHTML = lequeHTML(JSON.parse(f.dataset.n), f.clientWidth, f.clientHeight - 2);
  if (!f.closest('.is-off')) f.firstElementChild.insertAdjacentHTML('beforeend', '<span class="rba-sw"><i></i></span>'); });

// Janela da animação e os desenhos que as cartas usam: entram na página uma vez só.
const defs = () => { if ($('df')) return; const s = document.createElement('div'); s.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs id="rba-df">${DEFS}</defs></svg>`; document.body.append(s.firstChild); };
// Entrada (sem login): as três cartas de exemplo
if (!document.body.classList.contains('is-member')) { defs(); document.querySelectorAll('#viewHome [data-carta]').forEach(e => { const [art, g] = e.dataset.carta.split(','); e.innerHTML = carta(art, +g); }); }
function montar() {
  defs(); if ($('ov')) return $('ov');
  const ov = document.createElement('dialog'); ov.id = 'rba-ov'; ov.className = 'rba'; ov.setAttribute('aria-label', 'Conquista');
  ov.innerHTML = '<div class="rba-glow"></div><canvas id="rba-c1"></canvas><div id="rba-st"></div><canvas id="rba-c2"></canvas><div id="rba-tx" aria-live="polite"></div><button type="button" id="rba-cl" aria-label="Fechar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  document.body.append(ov); x1 = $('c1').getContext('2d'); x2 = $('c2').getContext('2d');
  $('cl').onclick = fechar; ov.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  // Primeiro toque pula para o fim da animação; o segundo fecha. Na fila, só Continuar (próxima) ou o X (pula o resto).
  ov.onclick = e => { if (e.target.closest('button') || !S) return; const t = (performance.now() - S.t0) / 1000; if (t < 2.4 && S.tem) S.t0 = performance.now() - 2600; else if (!S.naFila) fechar(); };
  ov.addEventListener('close', () => { const s = S; cancelAnimationFrame(raf); S = null; ov.style.opacity = ''; $('st').innerHTML = ''; if (s?.naFila) s.segue ? proxima() : fila = []; });
  return ov;
}

// ---------- animação: tudo é função de t (segundos), então dá para pular e conferir quadro a quadro ----------
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pr = (t, a, b) => cl((t - a) / (b - a)), out = x => 1 - (1 - x) ** 3, ino = x => x * x * (3 - 2 * x), back = x => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
const calmo = matchMedia('(prefers-reduced-motion: reduce)'), rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const COR = { 0: '#3a3942', 1: '#7d4a28', 2: '#5e5a66', 3: '#8f6a1c', 4: '#1f6379', 5: '#4f3787', 6: '#6d5420' }, FA = { 0: '#c9c7d0', 1: '#f0a96c', 2: '#f4b836', 3: '#ffd257', 4: '#a5ebff', 5: '#cdb2ff', 6: '#f4b836' };
let S = null, raf = 0, x1, x2;
function abrir(a, visita, naFila = false) {
  const ov = montar(), cs = cartas(a), n = cs.length; ov.style.cssText = `${TOM[a.tem ? a.g : 0]};--gl:${COR[a.tem ? a.g : 0]}`; if (!ov.open) ov.showModal();
  const W = ov.clientWidth, H = ov.clientHeight, L = leque(n, Math.min(W - 32, 470), Math.min(H * (naFila ? .38 : .46), 370), n > 3 ? .85 : 1), cy = Math.max(H * .37, L.h / 2 + 70);
  const rw = Math.min(W - 16, 460), rh = rw * 84 / 340, fs = Math.min(20, 236 / (a.nome.length * .56));
  $('st').innerHTML = cs.map(([art, g, ini], i) => `<div class="rba-cd" style="width:${L.w}px;height:${L.h}px;margin:${cy - L.h / 2}px 0 0 ${-L.w / 2}px;z-index:${9 - i}">${carta(art, g, ini)}${i ? '' : `<div class="vs" style="position:absolute;inset:0">${carta('verso', 0)}</div><div class="sh"><i></i></div><div class="fl"></div>`}</div>`).join('') +
    (n > 1 ? `<svg id="rba-rb" viewBox="0 0 340 84" style="width:${rw}px;height:${rh}px;margin-left:${-rw / 2}px;top:${cy + L.h * .5 - rh * .45}px;z-index:20;overflow:visible"><g fill="#131218" stroke="${FA[a.g]}" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"><path d="M60 24L4 20 18 41 6 64 60 66Z"/><path d="M280 24L336 20 322 41 334 64 280 66Z"/><path d="M34 56L60 66V54Z"/><path d="M306 56L280 66V54Z"/><path d="M34 9Q170 31 306 9V56Q170 80 34 56Z" fill="#1c1a21"/></g><path id="rba-rp" d="M40 39Q170 62 300 39" fill="none"/><text fill="#fbf0dd" font-family="Inter,sans-serif" font-weight="700" font-size="${fs}" text-anchor="middle"><textPath href="#rba-rp" startOffset="50%">${esc(a.nome)}</textPath></text></svg>` : '');
  const prox = a.m && a.m[a.g], falta = prox && `Próximo grau: ${GR[a.g + 1]}, com ${a.f(nf(prox))}`;
  const como = a.oculta ? 'O motivo é segredo.' : !a.tem ? (a.tipo === 's' ? a.dica : `Ganhe com ${a.f(nf(a.m[0]))}`) : a.como || a.f(nf(a.v));
  $('tx').innerHTML = (n > 1 ? '' : `<h2>${esc(a.nome)}</h2>`) + `<div id="rba-gr">${a.tem ? GR[a.g] : a.tipo === 's' ? 'Secreta' : 'Ainda não ganhou'}</div>${a.tem && a.frase ? `<p class="rba-fr">${a.frase}</p>` : ''}<p>${como}</p>` + (a.oculta ? '<small>Continue lendo para descobrir como ganhar.</small>' : a.tem && falta && !visita ? `<small>${falta}</small>` : '') + (a.tem && !visita ? '<button id="rba-sh">Compartilhar conquista</button>' : '');
  if (naFila) { $('tx').insertAdjacentHTML('beforeend', '<button class="rba-go" id="rba-co">Continuar</button>'); $('co').onclick = () => { S.segue = true; fechar(); }; }
  if ($('sh')) $('sh').onclick = () => compartilhar(() => story(a, como), 'conquista', a.tipo === 's' ? 'Story: Conquista secreta' : `Story: ${a.nome}, ${GR[a.g]}. ${como}`);
  $('tx').style.top = cy + L.h / 2 + (n > 1 ? rh * .55 + 26 : 34) + 'px';
  const d = Math.min(devicePixelRatio || 1, 2); for (const c of [$('c1'), $('c2')]) { c.width = W * d; c.height = H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
  S = { a, naFila, n, L, cy, W, H, fita: n > 1 ? [cy + L.h * .5 + rh * .05, rh * .5, rw * .43] : [cy + L.h * .5 + 90, 72, W * .45], cor: FA[a.tem ? a.g : 0], cd: [...$('st').querySelectorAll('.rba-cd')], t0: performance.now(), fim: 0, tem: a.tem, U: L.h / 345 };
  cancelAnimationFrame(raf); if (calmo.matches) { quadro(4.2); S.parado = true; } else roda(); $('cl').focus({ preventScroll: true });
}
const roda = () => { if (!S || S.parado) return; const n = performance.now(); if (S.fim && n - S.fim > 880) return fechar(true); quadro((n - S.t0) / 1000, S.fim ? (n - S.fim) / 880 : 0); raf = requestAnimationFrame(roda); };
function fechar(ja) { if (!S) return; if (ja === true || calmo.matches) { $('ov').close(); } else if (!S.fim) S.fim = performance.now(); }
const st4 = (x, X, Y, r, c, al) => { if (al <= .01 || r <= .2) return; x.globalAlpha = al; x.fillStyle = c; x.beginPath(); x.moveTo(X, Y - r); x.quadraticCurveTo(X + r * .14, Y - r * .14, X + r * .72, Y); x.quadraticCurveTo(X + r * .14, Y + r * .14, X, Y + r); x.quadraticCurveTo(X - r * .14, Y + r * .14, X - r * .72, Y); x.quadraticCurveTo(X - r * .14, Y - r * .14, X, Y - r); x.fill(); };
const risco = (x, cx, cy, a, r1, r2, w, c, al) => { if (al <= .01) return; x.globalAlpha = al; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); x.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); x.stroke(); };
const anel = (x, X, Y, r, w, c, al) => { if (al <= .01 || r <= 0) return; x.globalAlpha = al; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(X, Y, r, 0, 7); x.stroke(); };
function quadro(t, sai = 0) {
  const { cd, L, n, cy, W, H, cor, tem, U } = S, F = 1.67, cx = W / 2, f = L.c[0];
  // carta da frente: entra girando, assenta, vira no instante F
  const ent = pr(t, .05, .8), esc0 = t < .33 ? .42 * out(pr(t, .05, .33)) : .42 + .58 * back(pr(t, .33, .85)), ab = tem ? back(pr(t, F + .03, F + .5)) : 0;
  let ry = 540 * (1 - out(ent)) - 0, rz = 34 * (1 - out(ent)) - 9 * Math.sin(Math.PI * pr(t, .45, 1.15)) + 5 * Math.sin(Math.PI * pr(t, 1, 1.75)), verso = true;
  if (tem && t > 1.38) { if (t < F) ry = 90 * pr(t, 1.38, F) ** 2; else { ry = -90 * (1 - back(pr(t, F, F + .32))); verso = false; } }
  const some = ino(pr(sai, 0, .38)), junta = ino(pr(sai, .1, .52)), q9 = pr(sai, .4, 1), enc = Math.max(0, 1 - (2.2 * q9 ** 3 - 1.2 * q9 ** 2)); // saída: a faixa some, as cartas se juntam e encolhem
  const vivo = pr(t, 3, 4.5) * (1 - junta); ry += vivo * 7 * Math.sin((t - 3) * 1.1); rz += vivo * .8 * Math.sin((t - 3) * .8);
  const sc = esc0 * enc, abre = ab * (1 - junta), vai = ino(pr(sai, .6, 1)); rz += 34 * q9 * q9; $('ov').style.opacity = 1 - pr(sai, .86, 1);
  cd.forEach((e, i) => { const k = L.c[i], y = k.y * abre, x = k.x * abre;
    if (i) { e.style.visibility = tem && t > F + .03 && !q9 ? '' : 'hidden'; e.style.transform = `translate(${x}px,${y}px) rotate(${k.a * abre + vivo * .5 * Math.sin(t * .8 + i)}deg) scale(${1 + (k.s - 1) * abre})`; e.style.filter = `brightness(${.72 + .1 * Math.sin(Math.PI * pr((t - 3 - i * .35) % 6, 1.9, 2.7))})`; }
    else { e.style.transform = `translate(${x}px,${y}px) rotateY(${ry}deg) rotate(${rz + k.a * abre}deg) scale(${sc * (1 + (k.s - 1) * abre)})`; const v = Math.abs(((ry % 180) + 180) % 180 - 90); e.style.filter = v < 28 && t < 2.1 ? `blur(${(28 - v) / 11}px)` : 'none'; } });
  cd[0].querySelector('.vs').style.visibility = verso ? 'inherit' : 'hidden';
  cd[0].querySelector('.fl').style.opacity = tem ? (t < F ? pr(t, 1.45, F) * .9 : .95 * (1 - out(pr(t, F + .12, 3))) ) : 0;
  const br = (t - 1.02) % 6; cd[0].querySelector('.sh i').style.transform = `translateX(${-160 + 520 * (t > 4.5 ? ino(pr(br, 3.9, 4.9)) : 0)}%) skewX(-18deg)`;
  const rb = $('rb'); if (rb) { const o = t < F ? 0 : back(pr(t, F + .03, F + .5)); rb.style.visibility = o ? '' : 'hidden'; rb.style.transform = `scaleX(${o * (1 - some)})`; }
  const ti = tem ? 2.05 : 1.05; [...$('tx').children].forEach((e, i) => { const q = out(pr(t, ti + i * .12, ti + .45 + i * .12)); e.style.opacity = q * (1 - some); e.style.transform = `translateY(${14 * (1 - q)}px)`; });
  // desenho
  x1.clearRect(0, 0, W, H); x2.clearRect(0, 0, W, H); x1.lineCap = x2.lineCap = 'round'; const fx = cx + f.x * abre, fy = cy + f.y * abre, bom = 1 - vai;
  for (let i = 0; i < 46; i++) st4(x1, rnd(i) * W, rnd(i + 99) * H, 1.5 + 4 * rnd(i + 7) ** 3, i % 4 ? '#e9e2d4' : cor, (.18 + .32 * Math.abs(Math.sin(t * .9 + i))) * bom);
  const u = pr(t, 0, .55); for (let i = 0; i < 12; i++) risco(x1, cx, cy, i * Math.PI / 6 + .12, U * (16 + 120 * out(u)), U * (44 + 122 * out(u)) - U * 14 * u, U * 7 * (1 - .5 * u), '#eceaf0', (1 - pr(t, .33, .55)));
  const z = pr(sai, .72, 1); if (z) for (let i = 0; i < 12; i++) risco(x1, cx, cy, i * Math.PI / 6 + .12, U * (130 - 105 * z), U * (165 - 118 * z), U * 6 * (1 - .4 * z), cor, Math.sin(Math.PI * z));
  anel(x2, cx, cy, U * (12 + 34 * out(pr(t, .08, .5))), U * 5 * (1 - pr(t, .2, .6)) + .4, '#fff', 1 - pr(t, .35, .65));
  for (let i = 0; i < 10; i++) { const q = pr(t, .55, 1); risco(x1, cx, cy, i * Math.PI / 5 - .3, U * (150 + 50 * out(q)), U * (182 + 44 * out(q)), U * 7 * (1 - q) + .1, cor, q ? 1 - q : 0); }
  [[118, -178, 28, .42], [78, -205, 17, .46], [172, -204, 9, .55], [-128, 118, 22, .5], [-172, 86, 14, .56], [-100, 146, 46, .74], [132, -96, 52, .6]].forEach(([X, Y, r, d], i) => { const q = pr(t, d, d + .75); if (q && q < 1) anel(i < 5 ? x2 : x1, cx + X * U, cy + Y * U, r * U * (.5 + .6 * out(q)), U * 4.5 * (1 - q) + .5, i === 6 ? cor : '#e6e3ea', 1 - q * q); });
  if (tem && t > F - .12) {
    const q = pr(t, F, 3.3), al = (1 - q) ** 1.3; // raios
    if (t > F) for (let i = 0; i < 44; i++) { const a = i * Math.PI / 22 + .05, m = (i % 2 ? 330 : 255) * (.85 + .3 * rnd(i)) * out(pr(t, F, F + .45)) * U; risco(x1, fx, fy, a, 60 * U, m, U * (i % 2 ? 2 : 3.6), i % 3 ? cor : '#fff', al * .85); }
    const b = 1 - pr(t, F - .02, F + .3); if (b) { x2.globalAlpha = b * pr(t, F - .12, F); const g = x2.createRadialGradient(fx, fy, 0, fx, fy, 130 * U); g.addColorStop(0, '#fff'); g.addColorStop(.35, cor); g.addColorStop(1, 'transparent'); x2.fillStyle = g; x2.fillRect(0, 0, W, H); }
    anel(x1, fx, fy, U * (150 + 95 * out(pr(t, F + .05, F + .7))), 2.5 * (1 - pr(t, F + .1, F + .9)), '#fff', 1 - pr(t, F + .3, F + .9));
    if (t > F) for (let i = 0; i < 74; i++) { const e = t - F, vida = 1 + 1.5 * rnd(i + 5), z = e / vida; if (z > 1) continue; const a = rnd(i) * 6.283, D = (70 + 270 * rnd(i + 31)) * U * (1 - Math.exp(-3.6 * e)), X = fx + D * Math.cos(a) * 1.05, Y = fy + D * Math.sin(a) + 26 * e * e * U; const tam = (3 + 13 * rnd(i + 77) ** 2.4) * U * 1.25; st4(x2, X, Y, tam * (1 - z * .4), ['#fff', cor, '#fff3cf'][i % 3], (1 - z) * (.65 + .35 * Math.sin(e * 14 + i))); }
    const v = pr(t, 2.2, 3) * bom; for (let i = 0; i < 22; i++) { const a = i * 2.399, R = (n > 1 ? [250, 200] : [165, 215]), X = cx + Math.cos(a) * R[0] * U * (.92 + .32 * rnd(i + 3)), Y = cy + Math.sin(a) * R[1] * U * (.92 + .22 * rnd(i + 8)) - ((t * 5 + i * 9) % 26) * U; if (S.fita && Math.abs(Y - S.fita[0]) < S.fita[1] && Math.abs(X - cx) < S.fita[2]) continue; st4(x2, X, Y, U * (4 + 12 * rnd(i + 17) ** 2), i % 3 ? '#fff4dc' : cor, v * Math.max(0, Math.sin(t * 1.5 + i * 1.7))); }
  }
  x1.globalAlpha = x2.globalAlpha = 1;
}
// ---------- Story da conquista (1080 x 1920). Só existe aqui, no botão da conquista ----------
const VARS = ':root{--k:#1c1a21;--c:#fbf0dd;--y:#f4b836;--o:#d8702c;--g:#9fce8e}';
const imagem = (art, g, ini) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml,' + encodeURIComponent(carta(art, g, ini).replace('viewBox="0 0 240 345" aria-hidden="true">', `viewBox="-20 -20 280 385" width="1120" height="1540"><style>${VARS}</style><defs>${DEFS}</defs>`)); });
const FONTES = () => Promise.all(['800 80px Inter', '700 40px Inter', '600 40px Inter', '500 36px Inter', '600 90px Fraunces', 'italic 600 60px Fraunces', '800 60px "Plus Jakarta Sans"'].map(f => document.fonts.load(f, 'Aã Яя'))); // com o russo junto: as letras dele vêm em outro arquivo
function perfil(x, EU, cx, cy, cor, fraca, fundo, anelCor) { // foto, nome e @, centralizados
  x.textAlign = 'left'; x.font = '800 46px Inter'; let nome = EU.nome; while (nome.length > 1 && x.measureText(nome).width > 620) nome = nome.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; const wn = x.measureText(nome).width; x.font = '500 36px Inter'; const w = 132 + 26 + Math.max(wn, x.measureText(EU.arroba).width), x0 = cx - w / 2, X = x0 + 66;
  x.fillStyle = fundo; x.beginPath(); x.arc(X, cy, 62, 0, 7); x.fill();
  if (EU.foto) { x.save(); x.clip(); { const f = EU.foto, l = Math.min(f.width, f.height); x.drawImage(f, (f.width - l) / 2, (f.height - l) / 2, l, l, X - 62, cy - 62, 124, 124); } x.restore(); } else { x.strokeStyle = cor; x.lineWidth = 6; x.beginPath(); x.arc(X, cy - 15, 18, 0, 7); x.stroke(); x.beginPath(); x.arc(X, cy + 42, 32, Math.PI * 1.03, Math.PI * 1.97); x.stroke(); }
  x.strokeStyle = anelCor; x.lineWidth = 6; x.beginPath(); x.arc(X, cy, 63, 0, 7); x.stroke();
  x.fillStyle = cor; x.font = '800 46px Inter'; x.fillText(nome, x0 + 158, cy - 4); x.fillStyle = fraca; x.font = '500 36px Inter'; x.fillText(EU.arroba, x0 + 158, cy + 44);
}
function marca(x, cx, y, cor, cor2) {
  x.textAlign = 'left'; x.font = 'italic 600 58px Fraunces'; const r = x.measureText('Retro').width; x.font = '800 56px "Plus Jakarta Sans"'; const x0 = cx - (r + x.measureText('Book').width + 4) / 2;
  x.fillStyle = cor2; x.fillText('Book', x0 + r + 4, y); x.font = 'italic 600 58px Fraunces'; x.fillStyle = cor; x.fillText('Retro', x0, y);
}
async function story(a, como) {
  const s = a.tipo === 's' ? { ...a, nome: 'Conquista secreta', art: 'segredo' } : a, motivo = a.tipo === 's' ? 'O motivo é segredo.' : como; // a secreta nunca leva nome, desenho ou motivo
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 1080, H = c.height = 1920, cor = FA[a.g];
  const EU = await eu(); await FONTES();
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#24222c'); g.addColorStop(.7, '#0c0b0f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W / 2, 852, 60, W / 2, 852, 900); g.addColorStop(0, COR[a.g]); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.lineCap = 'round'; const cy = 852; for (let i = 0; i < 44; i++) risco(x, W / 2, cy, i * Math.PI / 22 + .05, 250, Math.min((i % 2 ? 640 : 500) * (.88 + .24 * rnd(i)), 418 / Math.abs(Math.sin(i * Math.PI / 22 + .05))), i % 2 ? 4 : 8, i % 3 ? cor : '#fff', .5);
  const cs = cartas(s).slice(0, 2), L = leque(cs.length, 800, 740), im = await Promise.all(cs.map(k => imagem(...k)));
  x.globalAlpha = 1; for (let i = cs.length - 1; i >= 0; i--) { const k = L.c[i]; x.save(); x.translate(W / 2 + k.x, cy + k.y); x.rotate(k.a * Math.PI / 180); x.scale(k.s, k.s); x.shadowColor = '#000a'; x.shadowBlur = 50; x.shadowOffsetY = 18; x.drawImage(im[i], -L.w * 140 / 240, -L.h * 192.5 / 345, L.w * 280 / 240, L.h * 385 / 345); x.restore(); }
  for (let i = 0; i < 60; i++) { const X = rnd(i) * W, Y = rnd(i + 50) * 1230; if (Math.abs(X - W / 2) < 400 && Math.abs(Y - cy) < 430 || Y < 440 && Math.abs(X - W / 2) < 400) continue; st4(x, X, Y, 5 + 26 * rnd(i + 9) ** 3, i % 3 ? '#fff4dc' : cor, .9); }
  x.globalAlpha = 1; perfil(x, EU, W / 2, 262, '#fbf0dd', '#c9bfb2', '#24222c', cor); x.textAlign = 'center'; x.fillStyle = '#fbf0dd'; x.font = '600 44px Inter'; x.fillText('Ganhei uma conquista', W / 2, 408);
  const linhas = (txt, max) => { txt = globalThis.rbT ? rbT(txt) : txt; const o = ['']; for (const p of txt.split(' ')) { const t = (o.at(-1) + ' ' + p).trim(); if (o.at(-1) && x.measureText(t).width > max) o.push(p); else o[o.length - 1] = t; } return o; };
  let y = 1346; x.font = '800 82px Inter'; for (const l of linhas(s.nome, 900)) { x.fillText(l, W / 2, y); y += 92; }
  x.font = '700 38px Inter'; const gw = x.measureText(GR[a.g]).width + 76; y -= 32; x.strokeStyle = x.fillStyle = cor; x.lineWidth = 3; x.beginPath(); x.roundRect(W / 2 - gw / 2, y, gw, 70, 35); x.stroke(); x.fillText(GR[a.g], W / 2, y + 48);
  y += 132; x.fillStyle = '#fbf0dd'; x.font = '600 44px Inter'; const texto = [a.frase, motivo].filter(Boolean).map(t => linhas(t, 860));
  if (y + 58 * texto.flat().length > 1720) texto.shift(); // nome em duas linhas: a frase sai para não encostar na marca
  for (const l of texto.flat()) { x.fillText(l, W / 2, y); y += 58; }
  marca(x, W / 2, 1758, '#fbf0dd', '#E08A62');
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
// Quem está na conta, para o topo do story.
const eu = async () => { const m = window.rbMe || {}; return { nome: m.name || 'Leitor', arroba: m.handle ? `@${m.handle}` : '', foto: m.avatar ? await window.rbLoadImage(m.avatar).catch(() => null) : null }; };
// modelos: [[chave, nome]] quando há mais de um design; gerar(chave) monta cada um, e as miniaturas embaixo trocam o que vai ser compartilhado.
async function compartilhar(gerar, arquivo, alt, modelos) {
  const d = document.createElement('dialog'); d.className = 'rba rba-sd'; d.setAttribute('aria-label', 'Story'); let blob;
  d.innerHTML = '<div data-pv><p role="status">Montando o story…</p></div><button type="button" class="rba-ok" data-go hidden>Compartilhar</button><button type="button" class="rba-go" data-x>Voltar</button>';
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  const go = d.querySelector('[data-go]'), nome = `retrobook-${arquivo}.png`; d.querySelector('[data-x]').onclick = () => d.close();
  go.onclick = async () => { const png = new File([blob], nome, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [png] })) await navigator.share({ files: [png] }); else if (await window.rbDownloadFile(blob, nome) === 'saved') window.rbToast?.('Imagem salva. Abra o Instagram e crie o Story.'); }
    catch (ex) { if (ex.name !== 'AbortError') window.rbToast?.('Não foi possível compartilhar. Tente de novo.'); } };
  if (modelos) { d.classList.add('tem-mods'); d.querySelector('[data-pv]').insertAdjacentHTML('afterend', `<div class="rba-mods" role="group" aria-label="Escolher o design">${modelos.map(([k, n]) => `<button type="button" data-mod="${k}" aria-pressed="false" disabled><i></i>${n}</button>`).join('')}</div>`); }
  const prontos = {}, mostra = k => { blob = prontos[k].blob; d.querySelector('[data-pv]').innerHTML = `<img src="${prontos[k].url}" alt="${esc(alt)}">`; go.hidden = false; d.querySelectorAll('[data-mod]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mod === k)); };
  d.addEventListener('click', e => { const b = e.target.closest('[data-mod]'); if (b) mostra(b.dataset.mod); });
  for (const [k] of modelos || [['']]) { // um por vez: o primeiro já aparece enquanto os outros são montados
    try { const b = await gerar(k); if (!d.open) return; prontos[k] = { blob: b, url: URL.createObjectURL(b) }; d.addEventListener('close', () => URL.revokeObjectURL(prontos[k].url));
      const bt = d.querySelector(`[data-mod="${k}"]`); if (bt) { bt.disabled = false; bt.querySelector('i').outerHTML = `<img src="${prontos[k].url}" alt="">`; } if (!blob) { mostra(k); go.focus(); } }
    catch (ex) { console.error('Story:', ex); d.querySelector(`[data-mod="${k}"]`)?.remove(); }
  }
  if (!blob) d.querySelector('[data-pv]').innerHTML = '<p role="status">Não foi possível montar o story. Volte e tente de novo.</p>';
}
window.rbStoryKit = { compartilhar, eu }; // o story da meta (app-12.js) usa as mesmas peças
// ---------- Subir de nível: a janela e os movimentos da sequência (app-6.js) ----------
const TITULOS = [[50, 'Lenda do RetroBook'], [40, 'Guardião da Biblioteca'], [30, 'Mago dos Capítulos'], [20, 'Cavaleiro das Letras'], [10, 'Explorador de Estantes'], [5, 'Escudeiro das Páginas'], [0, 'Aprendiz de Leitor']];
const titulo = n => TITULOS.find(([m]) => n >= m)[1], xpDe = n => 80 * n * n, OUT = 'cubic-bezier(.2,.8,.2,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)';
const EMB = ['M32 78C22 70 12 69 1 72V38C12 35 22 36 32 44 42 36 52 35 63 38V72C52 69 42 70 32 78Z', 'M32 1l4.7 10.2 11.1 1.3-8.2 7.6 2.2 11L32 25.600l-9.8 5.5 2.2-11-8.2-7.6 11.1-1.300Z'];
const move = (el, f, o) => el && !calmo.matches && el.animate(f, { fill: 'backwards', easing: OUT, duration: 500, ...o });
function subir(n, xp, to) {
  const d = document.createElement('dialog'), novo = titulo(n) !== titulo(n - 1); d.className = 'rbc'; d.setAttribute('aria-label', `Nível ${n}, ${titulo(n)}`);
  const pct = n < 50 ? Math.max(3, Math.min(100, (xp - xpDe(n)) / (to - xpDe(n)) * 100)) : 100;
  d.innerHTML = `<div class="rbc-card"><div class="rbc-scene"><div class="rba-emb"><svg viewBox="0 0 64 80" aria-hidden="true"><path class="f1" d="${EMB[0]}"/><path class="f3" d="M32 46V74"/><path class="f2" d="${EMB[1]}"/></svg></div><p class="rbc-sub">Nível</p>
    <p class="rbc-big rbc-roll rba-roll"><span class="old">${n - 1}</span><span class="new">${n}</span></p><p class="rba-nt">${titulo(n)}</p><p class="rbc-note">${novo ? 'Você ganhou um título novo!' : 'Você subiu de nível!'}</p>
    <div class="rbc-bar"><i style="width:${pct}%"></i></div><p class="rbc-note">${n < 50 ? `Faltam ${nf(to - xp)} XP para o nível ${n + 1}` : 'Você chegou ao nível mais alto'}</p></div><div class="rbc-acts"><button type="button" class="gf-pill" data-share>Compartilhar</button></div><button type="button" class="rbc-go">Continuar</button></div>`;
  let segue = false; d.addEventListener('close', () => { d.remove(); segue ? proxima() : fila = []; }); document.body.append(d); d.showModal(); const e = q => d.querySelector(q);
  move(e('.rba-emb'), [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.14)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 700 });
  if (calmo.matches) e('.old').remove(); else {
    e('.f1').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04,.95)' }, { transform: 'scale(.97,1.04)' }, { transform: 'scale(1)' }], { duration: 1500, iterations: Infinity, easing: 'ease-in-out' });
    e('.f2').animate([{ transform: 'none' }, { transform: 'translateY(-5px) rotate(9deg) scale(1.07)' }, { transform: 'translateY(0) rotate(-7deg)' }, { transform: 'none' }], { duration: 1500, iterations: Infinity, easing: 'ease-in-out' });
    e('.old').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 420, delay: 620, fill: 'both', easing: OUT });
  }
  move(e('.new'), [{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: 680, easing: SPRING });
  move(e('.rba-nt'), [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 940 });
  move(e('.rbc-bar i'), [{ width: '88%' }, { width: '100%', offset: .45 }, { width: '0%', offset: .46 }, { width: `${pct}%` }], { duration: 1300, delay: 200 });
  e('[data-share]').onclick = () => compartilhar(() => storyNivel(n), 'nivel', `Story: cheguei ao nível ${n}, ${titulo(n)}`);
  e('.rbc-go').onclick = () => { segue = true; if (calmo.matches) return d.close(); d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => d.close(); };
}
async function storyNivel(n) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 1080, H = c.height = 1920; const EU = await eu(); await FONTES();
  const g = x.createRadialGradient(W * .55, H, 80, W / 2, H * .6, 1500); g.addColorStop(0, '#d08a4a'); g.addColorStop(.6, '#a2482c'); g.addColorStop(1, '#7c3220'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FBF9F5'; x.shadowColor = '#0005'; x.shadowBlur = 70; x.shadowOffsetY = 26; x.beginPath(); x.roundRect(90, 300, 900, 1250, 64); x.fill(); x.shadowColor = 'transparent';
  perfil(x, EU, W / 2, 450, '#1C1917', '#6E6761', '#F2EDE4', '#D9953B');
  const z = 3.7; x.save(); x.translate(W / 2 - 32 * z, 610); x.scale(z, z); x.fillStyle = '#B4552F'; x.fill(new Path2D(EMB[0])); x.strokeStyle = '#FBF9F5'; x.lineWidth = 2.5; x.lineCap = 'round'; x.stroke(new Path2D('M32 46V74')); x.fillStyle = '#F2B24C'; x.fill(new Path2D(EMB[1])); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#1C1917'; x.font = '700 50px Inter'; x.fillText('Cheguei ao nível', W / 2, 1010); x.fillStyle = '#B4552F'; x.font = '600 330px Fraunces'; x.fillText(n, W / 2, 1290);
  x.fillStyle = '#1C1917'; x.font = '800 58px Inter'; x.fillText(titulo(n), W / 2, 1425);
  marca(x, W / 2, 1672, '#FBF9F5', '#F6C98F'); return new Promise(ok => c.toBlob(ok, 'image/png'));
}

// ---------- Várias novidades: uma por vez; a próxima só abre no Continuar ----------
let fila = [];
const proxima = () => fila.shift()?.();

// ---------- Dados ----------
let minhas = null, delas = { handle: null, d: null }, timer = 0, pedindo = false, redesenho = null, quieto = false;
const VAZIO = { level: 1, xp: 0, from: 0, to: 320, items: [], picks: [] };
const pegar = (q, op) => fetch(`/api/achievements${q}`, { credentials: 'same-origin', ...op }).then(r => r.ok ? r.json() : null).then(d => d && !d.off ? d : null).catch(() => null);
// As suas: junto vai o país dos autores que não estão no nosso catálogo, já achado pelo Mapa de leituras neste aparelho (rb_author_country, app-2.js).
const pegarMinhas = () => { let c = []; try { c = Object.entries(JSON.parse(localStorage.getItem('rb_author_country') || '{}')).filter(x => x[1]).slice(-2000); } catch {}
  return c.length ? pegar('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ countries: Object.fromEntries(c) }) }) : pegar(''); };
const gravar = body => fetch('/api/achievements', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const ocupada = () => document.querySelector('dialog[open]') || document.body.classList.contains('is-splashing');
const redesenha = () => { quieto = true; try { redesenho?.(); } finally { quieto = false; } };
// Abre a fila quando a tela estiver livre: depois da abertura do site e sem outra janela por cima.
let espera = 0;
const mostrar = d => { clearTimeout(espera); if (ocupada() || pedindo) return espera = setTimeout(() => mostrar(d), 500);
  const l = lista(d, false), novas = d.news.map(k => l.find(a => a.k === k && a.tem)).filter(Boolean); fila = novas.map(a => () => abrir(a, false, true)); if (d.up) fila.push(() => subir(d.up, d.xp, d.to));
  if (!fila.length) return;
  proxima(); gravar({ seen: novas.map(a => a.k), level: d.level }).catch(() => {}); // só as que esta versão do site sabe mostrar; as outras esperam a próxima
};
// Depois de cada mudança no perfil, confere se há novidade. Espera fecharem as janelas abertas (livro concluído, sequência...) para nunca cobrir uma com outra.
const conferir = (ms = 1200) => { clearTimeout(timer); timer = setTimeout(() => document.querySelector('dialog[open]') || pedindo ? conferir(700) : carregar(), ms); };
async function carregar() {
  pedindo = true; const d = await pegarMinhas(); pedindo = false; if (!d) return;
  const mudou = JSON.stringify({ ...d, news: 0, up: 0 }) !== JSON.stringify({ ...minhas, news: 0, up: 0 }); minhas = d; guardar(); if (mudou) redesenha();
  if (!d.news.length && !d.up) return;
  mostrar(d);
}
// A última versão fica no aparelho, com o @ do dono: ao recarregar, as conquistas aparecem junto com o perfil e a resposta do servidor só atualiza.
const guardar = () => { try { if (window.rbMe?.handle) localStorage.setItem('rb_awards', JSON.stringify({ de: window.rbMe.handle, d: minhas })); } catch {} };
const guardada = () => { try { const g = JSON.parse(localStorage.getItem('rb_awards') || 'null'); return g && g.de === window.rbMe?.handle ? g.d : null; } catch { return null; } };
const dados = handle => handle ? (delas.handle === handle ? delas.d : null) : (minhas ||= guardada());
if (/(?:^|;\s*)rb_in=1/.test(document.cookie)) carregar(); // já pede ao abrir o site, sem esperar o perfil ser desenhado

function escolher() {
  const d = document.createElement('dialog'), l = lista(minhas, false).filter(a => a.tem); let sel = [...minhas.picks]; d.className = 'rbp-dialog'; d.setAttribute('aria-label', 'Escolher destaques');
  d.innerHTML = `<div class="rba-pk"><h3>Escolha até 3 destaques</h3><div class="rba-grid"></div><p role="alert" hidden></p><button type="button" class="gf-pill" data-ok>Pronto</button></div>`;
  const g = d.querySelector('.rba-grid'), ok = d.querySelector('[data-ok]'), err = d.querySelector('[role=alert]');
  g.innerHTML = l.map(a => tile(a, { attr: `aria-pressed="${sel.includes(a.k)}"` })).join('');
  g.onclick = e => { const t = e.target.closest('[data-rba]'); if (!t) return; const k = t.dataset.rba; if (sel.includes(k)) sel = sel.filter(x => x !== k); else if (sel.length < 3) sel.push(k); else return; t.setAttribute('aria-pressed', sel.includes(k)); ok.disabled = !sel.length; };
  ok.onclick = async () => { ok.disabled = true; const r = await gravar({ picks: sel }).catch(() => null); if (r?.ok) { minhas = { ...minhas, picks: sel }; guardar(); d.close(); redesenha(); } else { err.textContent = 'Não foi possível salvar. Tente de novo.'; err.hidden = false; ok.disabled = false; } };
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); ajustar(d);
  d.tabIndex = -1; d.focus(); // senão o navegador contorna a primeira carta, e ela parece escolhida
}

// Como funciona o XP. Os valores são os de functions/_conquistas.js (base, GRADE_XP e SECRET_XP): mudou lá, muda aqui.
function explicar() {
  const d = document.createElement('dialog'), n = minhas.level, atual = TITULOS.find(([m]) => n >= m)[0]; d.className = 'rbp-dialog'; d.setAttribute('aria-labelledby', 'rba-xh');
  const linhas = x => `<dl>${x.map(([a, b, v]) => `<div><dt>${a}<small>${b}</small></dt><dd>+${v}</dd></div>`).join('')}</dl>`;
  d.innerHTML = `<div class="rba-xp"><div class="rba-head"><h3 id="rba-xh">Como funciona o XP?</h3><button type="button" class="rbp-x" data-ok aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p>XP são os pontos que você ganha por ler. Quanto mais XP, maior o seu nível. Tudo é somado sozinho, com o que você registra no RetroBook.</p>
    <h4>O que dá XP</h4>${linhas([['Cada página lida', 'Entra quando você conclui o livro', 1], ['Concluir um livro', 'Releitura também conta', 50], ['Cada dia de leitura', 'Basta registrar que leu naquele dia', 5], ['Escrever uma resenha', 'Só a nota, sem texto, não conta', 20], ['Completar uma saga', 'Todos os volumes lidos. Sagas criadas por leitores não contam', 200]])}
    <p class="rba-xe"><b>Exemplo:</b> um livro de 300 páginas, lido em 10 dias e com resenha, dá 300 + 50 + 50 + 20 = <b>420 XP</b>.</p>
    <h4>No Clube do Livro, XP em dobro</h4><p>O clube começa a ler quando tem pelo menos 4 membros. Toque em Participar na leitura atual do clube e conclua o livro até ela acabar. As páginas e a conclusão valem o dobro:</p>
    ${linhas([['Cada página lida', 'Entra quando você conclui o livro', 2], ['Concluir o livro', 'Durante a leitura do clube', 100]])}
    <p class="rba-xe"><b>Exemplo:</b> um livro de 300 páginas dá 600 + 100 = <b>700 XP</b>, em vez de 350.</p>
    <p>No fim da leitura, o pódio do ranking do clube ganha ainda mais em cima desse XP: 25% para o 1º lugar, 15% para o 2º e 10% para o 3º. Vale a partir de 4 participantes.</p>
    <p>Não concluiu a tempo? Quando a leitura do clube acaba, as páginas que você leu nela contam como XP normal, sem dobrar. Dias de leitura, resenha e conquistas não dobram, e o mesmo livro em dois clubes dobra uma vez só.</p>
    <h4>Conquistas também dão XP</h4>${linhas([['Bronze', '', 25], ['Prata', '', 75], ['Ouro', '', 200], ['Diamante', '', 500], ['Secreta', '', 150], ['Volta ao Mundo Completa', '', 1000]])}
    <p>Cada grau soma com o anterior: quem chega ao Ouro ganhou 25 + 75 + 200 = 300 XP. As insígnias de edição limitada, como a Beta Tester, não dão XP.</p>
    <h4>Os níveis</h4><p>São 50 níveis, e cada um pede um pouco mais que o anterior. No caminho, seu título muda:</p>
    <ol>${[...TITULOS].reverse().map(([m, t]) => `<li${m === atual ? ' aria-current="true"' : ''}><span>${t}${m === atual ? '<small>Você está aqui</small>' : ''}</span><small>${m ? `Nível ${m}, ${nf(xpDe(m))} XP` : 'Nível 1'}</small></li>`).join('')}</ol>
    <h4>Bom saber</h4><ul><li>O tempo no Foco não vira XP direto, mas conta para a conquista Mestre do Foco.</li><li>Se você apagar um livro ou mandar para Abandonados, o XP dele sai. As conquistas que você já ganhou ficam.</li></ul>
    <button type="button" class="gf-pill" data-ok>Entendi</button></div>`;
  d.onclick = e => { if (e.target === d || e.target.closest('[data-ok]')) d.close(); };
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); d.tabIndex = -1; d.focus(); d.scrollTop = 0;
}

const LAPIS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>';
window.rbAwards = {
  check: () => conferir(300), // o Mapa de leituras achou país novo
  // Perfil de outra pessoa: vem junto com a estante e as resenhas, para o perfil já abrir completo.
  load: handle => pegar(`?handle=${encodeURIComponent(handle)}`).then(d => () => { delas = { handle, d: d || VAZIO }; }),
  // Selo "Nv 14" no avatar.
  badge: handle => { const d = dados(handle); return d ? `<span class="rba-nv" title="${titulo(d.level)}">Nv ${d.level}</span>` : ''; },
  // Os 3 destaques, no lugar em que ficava a chamada da Nossa Retrospectiva.
  highlights: handle => { const d = dados(handle); if (!d?.picks.length) return ''; const l = lista(d, !!handle), p = d.picks.map(k => l.find(a => a.k === k)).filter(Boolean);
    return `<section class="rbp-card rba rba-hl" data-rba-box><div class="rba-head"><h3>Destaques</h3>${handle ? '' : `<button type="button" class="rba-pen" data-rba-pick aria-label="Escolher destaques">${LAPIS}</button>`}</div><div class="rba-grid">${p.map(a => tile(a)).join('')}</div></section>`; },
  panel: (handle, nome) => { const d = dados(handle); if (!d) return '<section class="rbp-card"><p class="rbp-sub" role="status">Carregando as conquistas…</p></section>';
    const l = lista(d, !!handle), de = t => l.filter(a => a.tipo === t), q = de('q'), r = de('r'), m = de('m'), s = de('s'), n = x => x.filter(a => a.tem).length, op = { barra: !handle };
    const caixa = (h, x) => x.length ? `<section class="rbp-card rba" data-rba-box><h3>${h}</h3><div class="rba-grid">${x.map(a => tile(a, op)).join('')}</div></section>` : '';
    const nivel = `<section class="rbp-card rba-lv"><h3>Nível ${d.level}, ${titulo(d.level)}</h3>${handle ? '' : d.level < 50 ? `<div class="rbp-bar"><i style="width:${Math.max(0, Math.min(100, (d.xp - d.from) / (d.to - d.from) * 100))}%"></i></div><p class="rbp-sub">${nf(d.xp)} de ${nf(d.to)} XP. Faltam ${nf(d.to - d.xp)} para o nível ${d.level + 1}.</p>` : `<p class="rbp-sub">${nf(d.xp)} XP. Você chegou ao nível mais alto.</p>`}${handle ? '' : '<button type="button" class="rba-xpq" data-rba-xp>Como funciona o XP?</button>'}</section>`;
    if (handle && !l.length) return nivel + `<section class="rbp-card"><p class="rbp-sub">${nome} ainda não ganhou conquistas.</p></section>`;
    return nivel + caixa(handle ? `${n(q)} ${n(q) === 1 ? 'conquista' : 'conquistas'}` : `${n(q)} de ${q.length} conquistas`, q) + caixa('Rara', m) + caixa('Edição limitada', r) + caixa(handle ? `${s.length} ${s.length === 1 ? 'secreta' : 'secretas'}` : `${n(s)} de ${s.length} secretas`, s); },
  // Chamado no fim de cada desenho do perfil. handle: perfil de outra pessoa, ou null no seu.
  mount(box, handle, desenha) {
    redesenho = desenha; defs(); ajustar(box);
    if (handle) { if (delas.handle !== handle) { delas = { handle, d: null }; pegar(`?handle=${encodeURIComponent(handle)}`).then(d => { if (delas.handle !== handle) return; delas.d = d || VAZIO; if (box.querySelector('.rbp-head') && box.classList.contains('is-other')) redesenha(); }); } }
    else { delas = { handle: null, d: null }; if (!quieto) conferir(); }
  },
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-rba-pick]')) return escolher();
  if (e.target.closest('[data-rba-xp]')) return explicar();
  const t = e.target.closest('[data-rba-box] [data-rba]'); if (!t) return;
  const d = delas.handle ? delas.d : minhas, a = d && lista(d, !!delas.handle).find(x => x.k === t.dataset.rba); if (a) abrir(a, !!delas.handle);
});
addEventListener('resize', () => { const b = document.getElementById('rbProfile'); if (b) ajustar(b); });
})();
