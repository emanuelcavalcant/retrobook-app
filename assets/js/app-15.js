// O story da meta do ano (1080 x 1920) em 4 designs. Quem monta os dados é o app-12.js; a janela com a escolha é a do app-9.js (rbStoryKit.compartilhar).
(() => {
const W = 1080, H = 1920, tr = s => window.rbT ? window.rbT(s) : s, serifa = (t, em) => `${em ? 'italic 500' : '600'} ${t}px Fraunces, Georgia, serif`;
const MAD = { tampo: '#E3C79E', quina: '#F2DDBB', f1: '#CFA877', f2: '#B98F5E', sombra: 'rgba(84,55,26,.30)' };
const rgba = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;
const mistura = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, '0')).join('');
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
const sombra = (x, b, dy, c) => { x.shadowBlur = b; x.shadowOffsetY = dy; x.shadowColor = c; };
let grao; function papel(x) { if (!grao) { grao = document.createElement('canvas'); grao.width = grao.height = 240; const g = grao.getContext('2d'), d = g.createImageData(240, 240); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 31; d.data[i + 1] = 27; d.data[i + 2] = 24; d.data[i + 3] = Math.random() * 9; } g.putImageData(d, 0, 0); } x.fillStyle = x.createPattern(grao, 'repeat'); x.fillRect(0, 0, W, H); }
const luz = (x, cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H); };
function partes(x, y, ps) { // pedaços de fontes diferentes na mesma linha, centralizados. ps: [texto, fonte, cor, espaço antes]
  x.textAlign = 'left'; const ws = ps.map(p => { x.font = p[1]; return x.measureText(p[0]).width + (p[3] || 0); }); let X = (W - ws.reduce((a, b) => a + b)) / 2;
  ps.forEach((p, i) => { x.font = p[1]; x.fillStyle = p[2]; x.fillText(p[0], X + (p[3] || 0), y); X += ws[i]; });
}
const marca = (x, y, c1, c2) => partes(x, y, [['Retro', 'italic 600 58px Fraunces', c1], ['Book', '800 56px "Plus Jakarta Sans"', c2, 4]]);
function selo(x, y, txt, fundo, cor) { x.font = '700 40px Inter'; const w = x.measureText(txt).width + 92; x.fillStyle = fundo; rr(x, (W - w) / 2, y, w, 88, 44); x.fill(); x.fillStyle = cor; x.textAlign = 'center'; x.fillText(txt, W / 2, y + 58); }
function tabua(x, X, Y, w, m, k) { // tampo, quina, frente e a sombra que ela faz na parede
  let g = x.createLinearGradient(0, Y + 34 * k, 0, Y + 66 * k); g.addColorStop(0, m.sombra); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(X, Y + 34 * k, w, 32 * k);
  x.fillStyle = m.tampo; x.fillRect(X, Y - 8 * k, w, 18 * k); x.fillStyle = m.quina; x.fillRect(X, Y + 10 * k, w, 3 * k); g = x.createLinearGradient(0, Y + 13 * k, 0, Y + 36 * k); g.addColorStop(0, m.f1); g.addColorStop(1, m.f2); x.fillStyle = g; x.fillRect(X, Y + 13 * k, w, 23 * k);
}
const lugar = (x, fundo, traco, num, ponto = true) => (X, Y, w, h, n) => { x.fillStyle = fundo; rr(x, X, Y, w, h, w * .06); x.fill(); if (ponto) x.setLineDash([w * .09, w * .08]); x.strokeStyle = traco; x.lineWidth = Math.max(1.5, w * .028); x.stroke(); x.setLineDash([]); x.fillStyle = num; x.textAlign = 'center'; x.font = `600 ${w * .42}px Fraunces, Georgia, serif`; x.fillText(n, X + w / 2, Y + h / 2 + w * .14); };
const fundoPapel = (x, C, f = 1) => { x.fillStyle = '#FAF9F6'; x.fillRect(0, 0, W, H); luz(x, 960, 200, 900, C, .22 * f); luz(x, 60, 1000, 850, mistura(C, '#ffffff', .25), .13 * f); luz(x, 980, 1760, 850, C, .16 * f); papel(x); };
const rodape = (x, d, C) => { selo(x, 1616, d.fim, C, '#fff'); marca(x, 1794, '#1F1B18', C); };
const quadro = (x, X, Y, w, h, r, cor, dentro) => { x.save(); sombra(x, 60, 26, 'rgba(70,45,20,.3)'); x.fillStyle = cor; rr(x, X, Y, w, h, r); x.fill(); x.restore(); x.save(); rr(x, X, Y, w, h, r); x.clip(); dentro(); x.restore(); };
const parede = (x, X, Y, w, h, c0, c1) => { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, c0); g.addColorStop(.14, c1); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(X, Y, w, h); };
const acaso = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const cabe = (x, t, max) => { if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1).trimEnd(); return t + '…'; };
const ajusta = (x, t, fonte, tam, max) => { for (x.font = fonte(tam); tam > 20 && x.measureText(t).width > max; x.font = fonte(--tam)); return tam; };
// "Minha *meta de 2027*": o ano fica em itálico na cor da conta, onde quer que ele caia em cada idioma.
const pedacos = d => { const m = d.meta.match(new RegExp(`(de )?${d.ano}`)), i = m ? m.index : d.meta.length, f = m ? i + m[0].length : i; return [[d.meta.slice(0, i), 0], [d.meta.slice(i, f), 1], [d.meta.slice(f), 0]].flatMap(([t, em]) => t.trim().split(/\s+/).filter(Boolean).map(t => ({ t, em }))); };
function linhas(x, d, tam, max, ate) { // quebra o título em até `ate` linhas, diminuindo se precisar. O ano não se separa do "de"
  const ps = pedacos(d).reduce((o, p) => { const u = o.at(-1); if (p.em && u?.em) u.t += ` ${p.t}`; else o.push({ ...p }); return o; }, []);
  for (;; tam -= 2) { const l = [[]]; let X = 0, largo = 0; for (const p of ps) { x.font = serifa(tam, p.em); const w = x.measureText(p.t).width; if (w > max) largo = 1; if (X && X + w > max) { l.push([]); X = 0; } l.at(-1).push(p); X += x.measureText(p.t + ' ').width; } if (!largo && l.length <= ate || tam < 40) return { l, t: tam }; }
}
const CAPAS = ['#7A3B2E', '#2F4A43', '#33415C', '#6B4A2B', '#5E4A6E'];
const corDe = (b, i) => { if (b.im) try { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(b.im, 0, 0, 1, 1); const [r, g, a] = x.getImageData(0, 0, 1, 1).data, k = Math.min(1, 120 / (.3 * r + .59 * g + .11 * a + 1)); return '#' + [r, g, a].map(v => Math.round(Math.min(255, v * k * 1.05)).toString(16).padStart(2, '0')).join(''); } catch {} return CAPAS[i % 5]; };
function capa(x, b, X, Y, w, h, i) { // como na estante do perfil: dobra da lombada, brilho e sombra. Sem imagem, uma encadernação com o título
  const r = Math.max(3, w * .03); x.save(); sombra(x, w * .16, w * .05, 'rgba(30,18,8,.45)'); x.fillStyle = CAPAS[i % 5]; rr(x, X, Y, w, h, r); x.fill(); x.restore(); x.save(); rr(x, X, Y, w, h, r); x.clip();
  if (b.im) { const e = Math.max(w / b.im.width, h / b.im.height); x.drawImage(b.im, X + (w - b.im.width * e) / 2, Y + (h - b.im.height * e) / 2, b.im.width * e, b.im.height * e); }
  else { const t = w * .15; x.font = serifa(t); x.fillStyle = '#FFF6E6'; x.textAlign = 'center'; const l = ['']; for (const p of b.titulo.split(' ')) { const j = `${l.at(-1)} ${p}`.trim(); if (l.at(-1) && x.measureText(j).width > w * .76) l.push(p); else l[l.length - 1] = j; } l.slice(0, 5).forEach((s, k) => x.fillText(cabe(x, s, w * .78), X + w * .54, Y + h * .3 + k * t * 1.16)); }
  let g = x.createLinearGradient(X, 0, X + w, 0); [[0, 'rgba(0,0,0,.28)'], [.015, 'rgba(255,255,255,.28)'], [.04, 'rgba(255,255,255,.06)'], [.055, 'rgba(0,0,0,.26)'], [.075, 'rgba(255,255,255,.2)'], [.13, 'rgba(255,255,255,0)']].forEach(s => g.addColorStop(...s)); x.fillStyle = g; x.fillRect(X, Y, w, h);
  g = x.createLinearGradient(X, Y, X + w, Y + h); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(X, Y, w, h); x.restore();
}
function rosto(x, d, X, cy, r, C, fundo) {
  x.save(); x.fillStyle = fundo; x.beginPath(); x.arc(X, cy, r, 0, 7); x.fill();
  if (d.foto) { x.clip(); const f = d.foto, l = Math.min(f.width, f.height); x.drawImage(f, (f.width - l) / 2, (f.height - l) / 2, l, l, X - r, cy - r, r * 2, r * 2); } else { x.fillStyle = C; x.textAlign = 'center'; x.font = serifa(r * 1.06); x.fillText([...d.nome.trim()][0]?.toUpperCase() || '?', X, cy + r * .36); }
  x.restore(); x.strokeStyle = C; x.lineWidth = 6; x.beginPath(); x.arc(X, cy, r + 3, 0, 7); x.stroke();
}
function topo(x, d, C) {
  x.font = '800 46px Inter'; const nome = cabe(x, d.nome, 640), wn = x.measureText(nome).width; x.font = '500 36px Inter'; const x0 = (W - 158 - Math.max(wn, x.measureText(d.arroba).width)) / 2;
  rosto(x, d, x0 + 66, 252, 62, C, '#fff'); x.textAlign = 'left'; x.fillStyle = '#1F1B18'; x.font = '800 46px Inter'; x.fillText(nome, x0 + 158, 248); x.fillStyle = '#726962'; x.font = '500 36px Inter'; x.fillText(d.arroba, x0 + 158, 296);
  const { l, t } = linhas(x, d, 76, 940, 1); partes(x, 436, l[0].map((p, i) => [p.t, serifa(t, p.em), p.em ? C : '#1F1B18', i ? t * .25 : 0]));
}
const conta = (x, d, C) => { const f = z => [[d.num, serifa(220 * z), C], [d.txt, serifa(72 * z), '#1F1B18', 28 * z]]; let z = 1; const larg = () => f(z).reduce((a, p) => (x.font = p[1], a + x.measureText(p[0]).width + (p[3] || 0)), 0); while (larg() > 940) z -= .02; partes(x, 640, f(z)); };
// Os livros vão de ponta a ponta: a folga dos lados é igual à folga entre eles. Meta pequena: o quadro encolhe em vez de sobrar parede.
const encaixe = (n, PW, PH) => { for (let c = Math.min(n, 3); ; c++) { const f = Math.ceil(n / c), v = Math.max(8, 26 - c), w = Math.min(330, (PW - v * (c + 1)) / c), k = Math.min(1, Math.max(.32, w / 100)), h = Math.min(w * 1.5, PH / f - 45 * k); if (h >= w * 1.4) return { c, f, v, w, h, k, cel: Math.min(PH / f, h + 110 * k) }; } };

const DESENHOS = {
  // A estante de madeira do perfil, com um lugar por livro
  estante(x, d, C) {
    fundoPapel(x, d.C); topo(x, d, C); conta(x, d, C); const X0 = 48, PW = 984, G = encaixe(d.n, PW, 860), PH = G.cel * G.f, Y0 = 712 + (860 - PH) / 2, cheia = Math.min(G.c, d.n), x0 = X0 + (PW - cheia * G.w - (cheia - 1) * G.v) / 2, pe = f => Y0 + (f + 1) * G.cel - 36 * G.k, vazio = lugar(x, 'rgba(255,252,245,.75)', 'rgba(150,112,70,.6)', '#8A6338');
    quadro(x, X0, Y0, PW, PH, 32, '#F0E6D6', () => { parede(x, X0, Y0, PW, PH, '#E6D8C2', '#F1E7D7'); for (let f = 0; f < G.f; f++) tabua(x, X0, pe(f), PW, MAD, G.k);
      for (let i = 0; i < d.n; i++) { const X = x0 + i % G.c * (G.w + G.v), Y = pe(Math.floor(i / G.c)) - G.h; d.lidos[i] ? capa(x, d.lidos[i], X, Y, G.w, G.h, i) : vazio(X, Y, G.w, G.h, i + 1); } });
    rodape(x, d, C);
  },
  pilha(x, d, C) {
    fundoPapel(x, d.C); const base = 1620, alto = 1390, h = Math.min(92, alto / d.n), L = 500, X0 = 520;
    let g; tabua(x, 0, base + 8, W, { ...MAD, sombra: 'rgba(84,55,26,.22)' }, 1.5);
    for (let i = 0; i < d.n; i++) { const w = L - 20 - acaso(i) * 90, X = X0 + (L - w) * (.2 + .6 * acaso(i + 40)), Y = base - (i + 1) * h, b = d.lidos[i], r = Math.min(9, h * .2);
      if (b) { const c = corDe(b, i); x.fillStyle = c; rr(x, X, Y + .5, w, h - 1, r); x.fill(); x.save(); rr(x, X, Y + .5, w, h - 1, r); x.clip();
        g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.25, 'rgba(255,255,255,.05)'); g.addColorStop(.7, 'rgba(0,0,0,.06)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(X, Y, w, h);
        x.fillStyle = 'rgba(255,238,205,.75)'; for (const e of [22, 30, w - 25, w - 33]) x.fillRect(X + e, Y, 3, h); x.restore();
        if (h > 22) { x.fillStyle = '#FFF6E6'; x.textAlign = 'center'; x.font = `600 ${Math.min(32, h * .52)}px Fraunces, Georgia, serif`; x.fillText(cabe(x, b.titulo, w - 100), X + w / 2, Y + h / 2 + Math.min(32, h * .52) * .33); }
      } else { x.fillStyle = 'rgba(255,255,255,.62)'; rr(x, X, Y + 2, w, h - 4, r); x.fill(); x.strokeStyle = rgba(C, .5); x.lineWidth = h > 20 ? 2.5 : 1.2; if (h > 16) x.setLineDash([9, 7]); x.stroke(); x.setLineDash([]);
        if (h > 22) { x.fillStyle = C; x.textAlign = 'center'; x.font = `600 ${Math.min(30, h * .52)}px Fraunces, Georgia, serif`; x.fillText(i + 1, X + w / 2, Y + h / 2 + Math.min(30, h * .52) * .35); } } }
    // à esquerda, tudo alinhado na mesma régua
    const M = 72, linha = (t, y, f, c, e = 0) => { x.font = f; x.fillStyle = c; x.textAlign = 'left'; x.letterSpacing = `${e}px`; const b = x.measureText(t).actualBoundingBoxLeft; x.fillText(t, M + b, y); x.letterSpacing = '0px'; };
    rosto(x, d, M + 62, 310, 62, C, '#fff');
    const fn = z => `800 ${z}px Inter`; let tn = 42; for (x.font = fn(tn); tn > 30 && x.measureText(d.nome).width > 400; x.font = fn(--tn)); linha(cabe(x, d.nome, 400), 438, fn(tn), '#1F1B18'); x.font = '500 34px Inter'; linha(cabe(x, d.arroba, 400), 488, '500 34px Inter', '#726962');
    const ls = linhas(x, d, 124, 420, 3); ls.l.forEach((l, k) => { let X = M; l.forEach(p => { x.font = serifa(ls.t, p.em); x.fillStyle = p.em ? C : '#1F1B18'; x.fillText(p.t, X, 930 - (ls.l.length - 1 - k) * ls.t * .94); X += x.measureText(p.t + ' ').width; }); });
    linha(d.num, 1246, serifa(d.num.length > 2 ? 230 : 320), C, -10); linha(d.txt, 1330, serifa(ajusta(x, d.txt, serifa, 62, 420)), '#1F1B18');
    let tf = 36; x.font = '700 36px Inter'; while (x.measureText(d.fim).width > 346) x.font = `700 ${--tf}px Inter`; const w = x.measureText(d.fim).width + 64; x.fillStyle = '#1F1B18'; rr(x, M, 1400, w, 80, 40); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(d.fim, M + 32, 1440 + tf * .36);
    marca(x, 1800, '#1F1B18', C);
  },
  ficha(x, d, C) {
    let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, mistura(d.C, '#ffffff', .08)); g.addColorStop(1, mistura(d.C, '#1F0E05', .22)); x.fillStyle = g; x.fillRect(0, 0, W, H); papel(x);
    const X = 72, Y = 190, w = 936, h = 1470, T = '#3A2A1C', L = 'rgba(58,42,28,.34)', J = '"JetBrains Mono"';
    x.save(); x.translate(W / 2, 925); x.rotate(-.018); x.translate(-W / 2, -925); x.save(); sombra(x, 40, 18, 'rgba(40,15,0,.4)'); x.fillStyle = '#EADBBB'; rr(x, X + 8, Y + 10, w, h, 22); x.fill(); x.restore(); x.restore();
    x.save(); sombra(x, 50, 22, 'rgba(40,15,0,.42)'); x.fillStyle = '#FAF1DE'; rr(x, X, Y, w, h, 22); x.fill(); x.restore(); x.save(); rr(x, X, Y, w, h, 22); x.clip(); papel(x); papel(x); x.restore();
    x.fillStyle = mistura(d.C, '#1F0E05', .1); x.beginPath(); x.arc(W / 2, Y + 58, 21, 0, 7); x.fill(); x.strokeStyle = 'rgba(58,42,28,.35)'; x.lineWidth = 3; x.stroke();
    x.textAlign = 'center'; x.fillStyle = T; ajusta(x, tr('Ficha de leitura'), serifa, 74, w - 120); x.fillText(tr('Ficha de leitura'), W / 2, Y + 172);
    const campo = (r, v, x0, x1, y) => { x.textAlign = 'left'; x.font = `600 26px ${J}`; x.fillStyle = '#7C6647'; x.fillText(r, x0, y); const a = x.measureText(r).width + 18; x.fillStyle = T; x.font = `700 32px ${J}`; x.fillText(cabe(x, v, x1 - x0 - a), x0 + a, y); x.fillStyle = L; x.fillRect(x0 + a - 6, y + 13, x1 - x0 - a + 6, 2.5); };
    campo(tr('Leitor'), d.nome, X + 48, X + 496, Y + 262); campo('', d.arroba, X + 504, X + w - 48, Y + 262);
    x.textAlign = 'left'; x.fillStyle = C; x.font = serifa(190); x.letterSpacing = '-6px'; const b = x.measureText(d.num).width; x.fillText(d.num, X + 44, Y + 450); x.letterSpacing = '0px'; x.fillStyle = T; const vao = w - b - 110, it = z => serifa(z, 1); x.font = serifa(ajusta(x, d.txt, serifa, 58, vao)); x.fillText(d.txt, X + 66 + b, Y + 450); x.font = it(ajusta(x, d.meta, it, 58, vao)); x.fillText(d.meta, X + 66 + b, Y + 374);
    x.fillStyle = C; x.fillRect(X, Y + 500, w, 5); x.fillRect(X, Y + 512, w, 2.5);
    // tabela: linhas de lado a lado, como a ficha pautada
    const TX = X + 28, TY = Y + 540, TW = w - 56, TH = 850; let m = null; for (let c = 1; c <= d.n; c++) { const f = Math.ceil(d.n / c), cw = TW / c, ch = Math.min(TH / f, cw * 1.72), n = Math.min(cw, ch / 1.5) * (d.n % c ? 1 : 1.06); if (!m || n > m.n) m = { c, f, cw, ch, n }; }
    const alt = m.f * m.ch, y0 = TY + (TH - alt) / 2; x.strokeStyle = L; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= m.f; i++) { x.moveTo(TX, y0 + i * m.ch); x.lineTo(TX + TW, y0 + i * m.ch); } for (let i = 0; i <= m.c; i++) { x.moveTo(TX + i * m.cw, y0); x.lineTo(TX + i * m.cw, y0 + alt); } x.stroke();
    for (let i = 0; i < d.n; i++) { const cx = TX + (i % m.c + .5) * m.cw, cy = y0 + (Math.floor(i / m.c) + .5) * m.ch, b = d.lidos[i]; if (b) { const cw = Math.min(m.cw - 14, (m.ch - 14) / 1.5); capa(x, b, cx - cw / 2, cy - cw * .75, cw, cw * 1.5, i); } else { x.fillStyle = 'rgba(58,42,28,.62)'; x.textAlign = 'center'; const t = Math.min(m.cw * .34, m.ch * .4); x.font = `700 ${t}px ${J}`; x.fillText(i + 1, cx, cy + t * .36); } }
    // carimbo
    const fim = d.fim.toUpperCase(); x.save(); x.translate(W / 2 + 190, Y + h - 2); x.rotate(-.05); x.font = `800 38px ${J}`; const s = x.measureText(fim).width + 68; x.fillStyle = '#FAF1DE'; rr(x, -s / 2, -52, s, 104, 14); x.fill(); x.strokeStyle = C; x.lineWidth = 6; x.stroke(); x.lineWidth = 2.5; rr(x, -s / 2 + 11, -41, s - 22, 82, 8); x.stroke(); x.fillStyle = C; x.textAlign = 'center'; x.fillText(fim, 0, 13); x.restore();
    marca(x, 1806, d.T, d.T);
  },
  trilha(x, d, C) {
    fundoPapel(x, d.C); topo(x, d, C); conta(x, d, C); const X0 = 70, PW = 940, Y0 = 716, PH = 860; let m = null;
    for (let c = Math.min(2, d.n); c <= d.n; c++) { const f = Math.ceil(d.n / c), cw = PW / c, ch = Math.min(PH / f, 230), n = Math.min(cw, ch * .8) * (d.n % c ? 1 : 1.05); if (!m || n > m.n) m = { c, f, cw, ch, n }; }
    const { c, f, cw, ch } = m, y0 = Y0 + (PH - f * ch) / 2, R = Math.min(cw, ch * .8) * .37, P = Array.from({ length: d.n }, (_, i) => { const r = Math.floor(i / c), q = i % c, k = r % 2 ? c - 1 - q : q; return [X0 + (k + .5) * cw, y0 + (r + .5) * ch + Math.sin((k + .5) / c * Math.PI * 2 + r) * ch * .07]; });
    const passa = ate => { x.beginPath(); P.slice(0, ate).forEach(([X, Y], i) => { if (!i) return x.moveTo(X, Y); const [a, b] = P[i - 1]; if (i % c) x.lineTo(X, Y); else { const lado = Math.floor(i / c) % 2 ? 1 : -1, u = Math.min(cw * .5 + 34, ch * .62) * lado; x.bezierCurveTo(a + u, b, X + u, Y, X, Y); } }); };
    x.lineJoin = x.lineCap = 'round'; const esp = Math.max(10, R * .62); passa(d.n); x.save(); sombra(x, 18, 8, 'rgba(90,55,20,.22)'); x.strokeStyle = '#fff'; x.lineWidth = esp + 12; x.stroke(); x.restore(); x.strokeStyle = mistura('#FFFFFF', C, .16); x.lineWidth = esp; x.stroke(); x.setLineDash([.1, esp * .8]); x.strokeStyle = rgba(C, .65); x.lineWidth = esp * .26; x.stroke(); x.setLineDash([]);
    const tem = d.lidos.length; if (tem > 1) { passa(tem); x.strokeStyle = C; x.lineWidth = esp; x.stroke(); }
    P.forEach(([X, Y], i) => { const b = d.lidos[i], fim = i === d.n - 1, r = fim ? R * 1.28 : R; let mastro = [X + r * .55, Y - r * .8]; if (b) { const w = Math.min(cw * .72, ch * .8 / 1.5); x.save(); x.fillStyle = '#fff'; sombra(x, 14, 6, 'rgba(60,35,10,.35)'); rr(x, X - w / 2 - 5, Y - w * .75 - 5, w + 10, w * 1.5 + 10, 8); x.fill(); x.restore(); capa(x, b, X - w / 2, Y - w * .75, w, w * 1.5, i); mastro = [X + w * .3, Y - w * .75 - 5]; } else {
      x.save(); sombra(x, 14, 5, 'rgba(90,55,20,.28)'); x.fillStyle = fim ? C : '#fff'; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.restore(); x.strokeStyle = fim ? '#fff' : C; x.lineWidth = Math.max(2.5, R * .1); x.beginPath(); x.arc(X, Y, r, 0, 7); x.stroke();
      x.textAlign = 'center'; x.fillStyle = fim ? '#fff' : C; x.font = `600 ${r * (d.n > 99 ? .72 : .92)}px Fraunces, Georgia, serif`; x.fillText(i + 1, X, Y + r * .32); }
      if (fim) { const [a, b] = mastro, z = Math.max(r * .6, Math.min(r * 1.15, ch - R - r * .9)); x.strokeStyle = '#1F1B18'; x.lineWidth = Math.max(3, R * .11); x.beginPath(); x.moveTo(a, b); x.lineTo(a, b - z); x.stroke(); x.fillStyle = '#1F1B18'; x.beginPath(); x.moveTo(a, b - z); x.lineTo(a + z * .85, b - z * .72); x.lineTo(a, b - z * .42); x.fill(); } });
    rodape(x, d, C);
  },
  // Meta grande demais para um lugar por livro (mais de 120): o número e uma barra
  numero(x, d, C) {
    fundoPapel(x, d.C); topo(x, d, C); ajusta(x, d.num, serifa, 460, 900); x.textAlign = 'center'; x.fillStyle = C; x.fillText(d.num, W / 2, 1010); x.fillStyle = '#1F1B18'; x.font = serifa(84); x.fillText(d.txt, W / 2, 1140);
    x.fillStyle = '#E6D8C2'; rr(x, 90, 1270, 900, 44, 22); x.fill(); if (d.lidos.length) { x.fillStyle = C; rr(x, 90, 1270, Math.max(44, 900 * Math.min(1, d.feitos / d.n)), 44, 22); x.fill(); } rodape(x, d, C);
  },
};
// A cor da conta vira hex por um pixel (o CSS pode devolver color-mix) e escurece no papel até dar para ler: o âmbar e o lilás são claros.
const hex = c => { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return '#' + [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); };
const brilho = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const noPapel = c => { // desce só a luminosidade (HSL): misturar com preto deixaria a cor apagada
  const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), D = M - m, L = (M + m) / 2, S = D && D / (1 - Math.abs(2 * L - 1)), T = !D ? 0 : 60 * (M === r ? ((g - b) / D + 6) % 6 : M === g ? (b - r) / D + 2 : (r - g) / D + 4);
  let h = c; for (let l = L; l > .1 && .935 / (brilho(h) + .05) < 3.1; l -= .02) h = hex(`hsl(${T} ${S * 100}% ${l * 100}%)`); return h; };
const FONTES = () => Promise.all([serifa(60), serifa(60, 1), 'italic 600 60px Fraunces', '800 46px Inter', '700 40px Inter', '500 36px Inter', '800 56px "Plus Jakarta Sans"', '600 30px "JetBrains Mono"', '700 30px "JetBrains Mono"', '800 30px "JetBrains Mono"'].map(f => document.fonts.load(f, 'Aã Яя'))).catch(() => {});
window.rbMetaStory = {
  modelos: [['estante', 'Estante'], ['pilha', 'Pilha'], ['ficha', 'Ficha'], ['trilha', 'Trilha']],
  // d: { n, feitos, ano, meta, num, txt, fim, nome, arroba, foto, C, T, lidos: [{ im, titulo }] }
  async desenhar(k, d) { await FONTES(); const c = document.createElement('canvas'); c.width = W; c.height = H; const C = hex(d.C); DESENHOS[d.n > 120 ? 'numero' : k](c.getContext('2d'), { ...d, C }, noPapel(C)); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png')); },
};
})();
