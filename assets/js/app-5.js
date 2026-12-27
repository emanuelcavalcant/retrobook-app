// Story 9:16 (1080 × 1920) de um post do feed, para compartilhar no Instagram ou onde quiser.
// Modelo próprio: fundo escuro com a capa desfocada, cartão claro no centro com quem postou e o conteúdo.
(() => {
  const W = 1080, H = 1920, CARD_X = 90, CARD_W = 900, PAD = 64, INNER = CARD_W - PAD * 2;
  const ACT = { review: 'resenhou', reading: 'está lendo', retro: 'publicou a Retrospectiva', sticker: 'terminou um livro', text: 'postou', citation: 'citou um livro', streak: 'está em sequência', quote: 'repostou com comentário' };
  const AV = ['#B4552F', '#0A6EBD', '#7C3AED', '#0E8A5F', '#DB2777', '#D62828', '#EA580C'];
  const hash = s => [...String(s || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  // Cores do story: seguem o tema que a pessoa está usando no site (claro ou escuro).
  const THEMES = {
    light: { fg: '#1F1B18', muted: '#7A6E64', body: '#3A322C', card: '#FFFFFF', quote: '#F1EBE2', track: '#E9E1D6', ph: '#D9CFC2', bg1: '#F6EEE3', bg2: '#E7D8C6', veil: 'rgba(251,248,243,.55)', brand: '#1F1B18', book: '#C2410C', flame: ['#94300A', '#C2410C', '#FF9A2E', '#FFE08A', '#FF9A2E00'], foot: 'rgba(31,27,24,.8)', foot2: 'rgba(31,27,24,.55)', shadow: 'rgba(80,50,20,.22)' },
    dark: { fg: '#F5EFE8', muted: '#A89C91', body: '#DDD3C9', card: '#211D1A', quote: '#2D2824', track: '#3A332E', ph: '#3A332E', bg1: '#3A2418', bg2: '#14110F', veil: 'rgba(15,12,10,.45)', brand: 'rgba(255,255,255,.92)', book: '#F2A365', flame: ['#C2410C', '#EA580C', '#FF9A2E', '#FFE08A', '#FF9A2E00'], foot: 'rgba(255,255,255,.85)', foot2: 'rgba(255,255,255,.6)', shadow: 'rgba(0,0,0,.45)' }
  };
  let T = THEMES.dark;
  // Citação: as cores que estão valendo no site (claro/escuro, paleta e cor de destaque), já resolvidas pelo navegador.
  function siteTheme(base) {
    const el = document.body.appendChild(document.createElement('i'));
    const get = v => { el.style.color = v; return getComputedStyle(el).color; }, tint = n => get(`color-mix(in srgb, var(--accent) ${n}%, var(--bg))`);
    const fg = get('var(--text)'), muted = get('var(--muted)'), soft = get('var(--surface-soft)');
    const out = { ...base, fg, muted, body: fg, card: get('var(--surface)'), quote: soft, track: soft, ph: soft, bg1: tint(22), bg2: tint(5), veil: 'transparent', brand: fg, book: get('var(--accent)'), foot: fg, foot2: muted };
    el.remove(); return out;
  }
  const load = url => (url && window.rbLoadImage ? window.rbLoadImage(url) : Promise.resolve(null)).catch(() => null);

  function lines(c, text, maxW, max) { text = globalThis.rbT ? rbT(text) : text;
    const out = [];
    for (const para of String(text || '').split(/\n+/)) {
      let cur = '';
      for (const w of para.split(/\s+/).filter(Boolean)) {
        const t = cur ? `${cur} ${w}` : w;
        if (c.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; }
      }
      if (cur) out.push(cur);
    }
    if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…'; }
    return out;
  }
  function round(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function cover(c, img, x, y, w, h, r = 14) {
    c.save(); round(c, x, y, w, h, r); c.clip();
    if (img) { const k = Math.max(w / img.naturalWidth, h / img.naturalHeight); c.drawImage(img, x + (w - img.naturalWidth * k) / 2, y + (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k); }
    else { c.fillStyle = T.ph; c.fillRect(x, y, w, h); }
    c.restore();
  }
  // Capa desfocada sem depender do filtro do canvas (o iPhone ignora c.filter): reduz a imagem e amplia de novo, suavizando.
  const BG_BLUR = 14; // quanto maior, mais desfocado
  function softCover(c, img, x, y, w, h, k) {
    const step = (src, sw, sh) => { const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(sw)); t.height = Math.max(1, Math.round(sh)); const tc = t.getContext('2d'); tc.imageSmoothingQuality = 'high'; tc.drawImage(src, 0, 0, t.width, t.height); return t; };
    const big = document.createElement('canvas'); big.width = Math.round(w / 2); big.height = Math.round(h / 2); cover(big.getContext('2d'), img, 0, 0, big.width, big.height, 0);
    let small = big; for (let f = 2; f < k; f *= 2) small = step(small, small.width / 2, small.height / 2); // reduz aos poucos para não serrilhar
    small = step(small, w / k, h / k);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(small, x, y, w, h);
  }
  function avatar(c, p, img, x, y, size) {
    c.save(); c.beginPath(); c.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); c.closePath();
    if (img) { c.clip(); cover(c, img, x, y, size, size, 0); }
    else {
      c.fillStyle = AV[hash(p.handle || p.name) % AV.length]; c.fill();
      c.fillStyle = '#fff'; c.font = `700 ${Math.round(size * 0.4)}px "Plus Jakarta Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText((p.name || p.handle || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(), x + size / 2, y + size / 2 + 2);
    }
    c.restore();
  }

  // Mede (draw = false) ou desenha (draw = true) o conteúdo de um post a partir de y; devolve a altura usada.
  function content(c, p, imgs, x, y, w, draw, small) {
    const k = small ? 0.82 : 1, f = n => Math.round(n * k);
    let h = 0;
    const text = (str, font, color, lh, max) => {
      c.font = font; const ls = lines(c, str, w, max);
      if (draw) { c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'top'; ls.forEach((l, i) => c.fillText(l, x, y + h + i * lh)); }
      h += ls.length * lh;
    };
    // Texto livre: diminui a letra até o texto inteiro caber na altura; só corta se nem na menor couber.
    const fit = (str, fontOf, color, sizes, lh, maxH) => {
      const sz = sizes.find(n => { c.font = fontOf(n); return lines(c, str, w, 999).length * n * lh <= maxH; }) || sizes[sizes.length - 1];
      text(str, fontOf(sz), color, Math.round(sz * lh), Math.floor(maxH / Math.round(sz * lh)));
    };
    if ((p.kind === 'text' && !p.title) || p.kind === 'comment') { fit(p.body, n => `500 ${n}px "Plus Jakarta Sans", sans-serif`, T.fg, small ? [36] : [44, 40, 36, 33, 30], 1.34, small ? 300 : 980); return h; }
    if (p.kind === 'citation' || p.kind === 'text') { // texto sobre um livro: igual à citação, sem as aspas e com a fonte da resenha
      const cite = p.kind === 'citation';
      if (cite && draw) { c.fillStyle = T.book; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `600 ${f(190)}px "Fraunces", Georgia, serif`; c.fillText('“', x + c.measureText('“').actualBoundingBoxLeft, y + f(144)); }
      if (cite) h += f(104);
      fit(p.body, n => cite ? `italic 500 ${n}px "Fraunces", Georgia, serif` : `500 ${n}px "Plus Jakarta Sans", sans-serif`, T.fg, small ? [38] : [76, 68, 60, 54, 48, 43, 38, 34, 30], 1.3, small ? 250 : cite ? 720 : 820);
      h += f(44);
      const cw = f(116), ch = Math.round(cw * 1.5), tx = x + cw + f(28), tw = w - cw - f(28), rows = [];
      c.font = `600 ${f(38)}px "Fraunces", Georgia, serif`; lines(c, p.title, tw, 2).forEach(l => rows.push([l, c.font, T.fg, f(46)]));
      c.font = `500 ${f(28)}px "Plus Jakarta Sans", sans-serif`; [p.author, p.extra?.page && `Página ${Number(p.extra.page).toLocaleString('pt-BR')}`].filter(Boolean).forEach(t => rows.push([lines(c, t, tw, 1)[0], c.font, T.muted, f(38)]));
      if (draw) {
        cover(c, imgs.cover, x, y + h, cw, ch, 10);
        let ty = y + h + (ch - rows.reduce((a, r) => a + r[3], 0)) / 2; c.textAlign = 'left'; c.textBaseline = 'top';
        rows.forEach(([t, font, color, lh]) => { c.font = font; c.fillStyle = color; c.fillText(t, tx, ty); ty += lh; });
      }
      return h + ch;
    }
    if (p.kind === 'streak') { // chama, número e os 7 últimos dias
      if (draw) {
        const mid = x + w / 2, sz = f(230) / 80, n = String(p.extra.streak), dot = f(66), step = (w - dot) / 6;
        c.save(); c.translate(mid - 32 * sz, y + f(20)); c.scale(sz, sz); window.rbFlame.draw(c, T.flame); c.restore();
        c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = T.book; c.font = `600 ${f(300)}px "Fraunces", Georgia, serif`; c.fillText(n, mid, y + f(510));
        c.fillStyle = T.fg; c.font = `700 ${f(50)}px "Plus Jakarta Sans", sans-serif`; c.fillText('dias seguidos lendo', mid, y + f(600));
        window.rbFlame.week(p.createdAt).forEach((l, i) => {
          const cx = x + dot / 2 + i * step; c.beginPath(); c.arc(cx, y + f(706), dot / 2, 0, Math.PI * 2); c.fillStyle = T.book; c.fill();
          c.fillStyle = T.muted; c.font = `700 ${f(28)}px "Plus Jakarta Sans", sans-serif`; c.fillText(l, cx, y + f(786));
        });
      }
      return f(800);
    }
    if (p.kind === 'sticker') {
      const sh = Math.round(w / 3);
      if (draw) cover(c, imgs.sticker, x, y, w, sh, 18);
      return sh;
    }
    if (p.kind === 'retro') {
      const x2 = p.extra || {};
      text(x2.label || 'Minhas leituras', `600 ${f(52)}px "Fraunces", Georgia, serif`, T.fg, f(62), 2);
      h += f(16);
      const nums = (x2.nums || []).slice(0, 3), colW = w / Math.max(1, nums.length);
      if (draw) nums.forEach(([v, l], i) => {
        c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = T.fg; c.font = `800 ${f(54)}px "Plus Jakarta Sans", sans-serif`; c.fillText(String(v), x + i * colW, y + h);
        c.fillStyle = T.muted; c.font = `500 ${f(26)}px "Plus Jakarta Sans", sans-serif`; c.fillText(String(l), x + i * colW, y + h + f(64));
      });
      h += nums.length ? f(110) : 0;
      const cw = Math.round((w - 5 * 12) / 6), covers = imgs.covers || [];
      if (covers.length) { if (draw) covers.forEach((img, i) => cover(c, img, x + i * (cw + 12), y + h, cw, cw * 1.5, 8)); h += cw * 1.5; }
      if (p.body) { h += f(26); text(p.body, `500 ${f(38)}px "Plus Jakarta Sans", sans-serif`, T.body, f(52), 4); }
      return h;
    }
    // Post de livro (resenha, leitura): capa + título + autor + estrelas/progresso + texto
    const cw = small ? 150 : 240, ch = Math.round(cw * 1.5), tx = x + cw + f(36), tw = w - cw - f(36);
    if (draw) cover(c, imgs.cover, x, y, cw, ch);
    let th = 0;
    const side = (str, font, color, lh, max) => {
      c.font = font; const ls = lines(c, str, tw, max);
      if (draw) { c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'top'; ls.forEach((l, i) => c.fillText(l, tx, y + th + i * lh)); }
      th += ls.length * lh;
    };
    side(p.title || '', `600 ${f(46)}px "Fraunces", Georgia, serif`, T.fg, f(54), 4);
    if (p.author) { th += 6; side(p.author, `500 ${f(30)}px "Plus Jakarta Sans", sans-serif`, T.muted, f(40), 2); }
    if (p.rating) {
      th += f(14);
      if (draw) { // 5 estrelas apagadas; por cima, a parte da nota (meia estrela corta no meio)
        c.font = `${f(40)}px sans-serif`; c.textBaseline = 'top';
        const all = '★★★★★', w = c.measureText(all).width, part = Math.round(p.rating * 2) / 2 / 5;
        c.fillStyle = 'rgba(217,149,59,.3)'; c.fillText(all, tx, y + th);
        c.save(); c.beginPath(); c.rect(tx, y + th - f(4), w * part, f(56)); c.clip(); c.fillStyle = '#D9953B'; c.fillText(all, tx, y + th); c.restore(); }
      th += f(48);
    }
    if (p.pct != null) {
      th += f(18);
      if (draw) {
        round(c, tx, y + th, tw - f(110), f(16), f(8)); c.fillStyle = T.track; c.fill();
        round(c, tx, y + th, Math.max(f(16), (tw - f(110)) * p.pct / 100), f(16), f(8)); c.fillStyle = '#EA580C'; c.fill();
        c.fillStyle = T.fg; c.font = `800 ${f(34)}px "Plus Jakarta Sans", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'right'; c.fillText(`${p.pct}%`, tx + tw, y + th + f(8));
      }
      th += f(24);
    }
    h = Math.max(ch, th);
    if (p.body && p.kind !== 'reading') { h += f(34); text(p.body, `500 ${f(38)}px "Plus Jakarta Sans", sans-serif`, T.body, f(52), small ? 4 : 7); }
    else if (p.body) { h += f(28); text(p.body, `500 ${f(32)}px "Plus Jakarta Sans", sans-serif`, T.muted, f(44), 2); }
    return h;
  }
  function header(c, p, img, x, y, draw, small) {
    const size = small ? 64 : 96, f = n => Math.round(n * (small ? 0.82 : 1));
    if (draw) {
      avatar(c, p, img, x, y, size);
      c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillStyle = T.fg; c.font = `800 ${f(38)}px "Plus Jakarta Sans", sans-serif`;
      const nx = x + size + 24, name = p.name || p.handle || '';
      c.fillText(name, nx, y + (small ? 4 : 10));
      c.fillStyle = T.muted; c.font = `500 ${f(28)}px "Plus Jakarta Sans", sans-serif`;
      c.fillText(`${p.handle ? `@${p.handle} · ` : ''}${p.kind === 'reading' && p.pct === 100 ? 'terminou um livro' : p.kind === 'sticker' && p.pct != null ? 'está lendo' : p.kind === 'text' && p.title ? 'falou sobre um livro' : ACT[p.kind] || ''}`, nx, y + (small ? 4 : 10) + f(48));
    }
    return size;
  }

  window.rbPostStory = async (t, quoted, by) => {
    await document.fonts?.ready;
    T = document.documentElement.dataset.theme === 'dark' ? THEMES.dark : THEMES.light;
    const solo = t.kind === 'citation' || (t.kind === 'text' && t.title); // o texto é o foco: cores do site e sem a capa no fundo, que atrapalhava a leitura
    if (solo) T = siteTheme(T);
    const book = quoted && !t.title ? quoted : t;
    const [avImg, coverImg, stickerImg, qAv, qCover, qSticker, ...retroCovers] = await Promise.all([
      load(t.avatar), load(t.cover), t.kind === 'sticker' ? load(`/api/img?p=${t.id}`) : null,
      quoted ? load(quoted.avatar) : null, quoted ? load(quoted.cover) : null, quoted?.kind === 'sticker' ? load(`/api/img?p=${quoted.id}`) : null,
      ...((t.kind === 'retro' ? t.extra?.covers : quoted?.kind === 'retro' ? quoted.extra?.covers : []) || []).slice(0, 6).map(load)
    ]);
    const imgs = { cover: coverImg, sticker: stickerImg, covers: retroCovers.filter(Boolean) };
    const qImgs = { cover: qCover, sticker: qSticker, covers: imgs.covers };
    const bgImg = solo ? null : coverImg || qCover;

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    // Fundo: a capa desfocada (ou um degradê quente) com um véu escuro
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (bgImg) { c.save(); c.globalAlpha = T === THEMES.dark ? 0.75 : 0.5; softCover(c, bgImg, -200, -200, W + 400, H + 400, BG_BLUR); c.restore(); }
    c.fillStyle = T.veil; c.fillRect(0, 0, W, H);

    // Medir o cartão para centralizar
    const quoteText = t.kind === 'quote';
    const headH = header(c, t, null, 0, 0, false), gap = 40;
    let bodyH = quoteText ? 0 : content(c, t, imgs, 0, 0, INNER, false);
    if (quoteText) {
      c.font = '500 44px "Plus Jakarta Sans", sans-serif';
      bodyH = lines(c, t.body, INNER, 6).length * 60 + 36 + (quoted ? 48 + header(c, quoted, null, 0, 0, false, true) + 28 + content(c, quoted, qImgs, 0, 0, INNER - 96, false, true) : 0);
    }
    const tagH = by ? 70 : 0, cardH = PAD + tagH + headH + gap + bodyH + PAD;
    const cardY = Math.max(300, Math.round((H - cardH) / 2) - 20);

    // Marca no topo
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = T.brand;
    c.font = 'italic 600 54px "Fraunces", Georgia, serif'; const wr = c.measureText('Retro').width;
    c.font = '800 54px "Plus Jakarta Sans", sans-serif'; const wb = c.measureText('Book').width;
    c.textAlign = 'left'; c.font = 'italic 600 54px "Fraunces", Georgia, serif'; c.fillText('Retro', (W - wr - wb) / 2, 200);
    c.font = '800 54px "Plus Jakarta Sans", sans-serif'; c.fillStyle = T.book; c.fillText('Book', (W - wr - wb) / 2 + wr, 200);

    // Cartão
    c.save(); c.shadowColor = T.shadow; c.shadowBlur = 70; c.shadowOffsetY = 30;
    round(c, CARD_X, cardY, CARD_W, cardH, 48); c.fillStyle = T.card; c.fill(); c.restore();
    let y = cardY + PAD; const x = CARD_X + PAD;
    if (by) {
      c.fillStyle = T.muted; c.font = '600 28px "Plus Jakarta Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillText(`⟲  ${by} repostou`, x, y); y += tagH;
    }
    y += header(c, t, avImg, x, y, true) + gap;
    if (quoteText) {
      c.font = '500 44px "Plus Jakarta Sans", sans-serif'; c.fillStyle = T.fg; c.textAlign = 'left'; c.textBaseline = 'top';
      const ls = lines(c, t.body, INNER, 6); ls.forEach((l, i) => c.fillText(l, x, y + i * 60)); y += ls.length * 60 + 36;
      if (quoted) {
        const qh = 48 + header(c, quoted, null, 0, 0, false, true) + 28 + content(c, quoted, qImgs, 0, 0, INNER - 96, false, true);
        round(c, x, y, INNER, qh, 32); c.fillStyle = T.quote; c.fill();
        let qy = y + 24; const qx = x + 48;
        qy += header(c, quoted, qAv, qx, qy, true, true) + 28;
        content(c, quoted, qImgs, qx, qy, INNER - 96, true, true);
      }
    } else content(c, t, imgs, x, y, INNER, true);

    // Rodapé
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = T.foot; c.font = '700 34px "Plus Jakarta Sans", sans-serif'; c.fillText('Veja no RetroBook', W / 2, H - 170);
    c.fillStyle = T.foot2; c.font = '500 30px "JetBrains Mono", monospace'; c.fillText('retrobookapp.pages.dev', W / 2, H - 120);
    return new Promise(r => cv.toBlob(r, 'image/png'));
  };
})();
