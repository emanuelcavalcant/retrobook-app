// Story 9:16 (1080 × 1920) de um post do feed, para compartilhar no Instagram ou onde quiser.
// Modelo próprio: fundo escuro com a capa desfocada, cartão claro no centro com quem postou e o conteúdo.
(() => {
  const W = 1080, H = 1920, CARD_X = 90, CARD_W = 900, PAD = 64, INNER = CARD_W - PAD * 2;
  const ACT = { review: 'resenhou', reading: 'está lendo', retro: 'publicou a Retrospectiva', sticker: 'terminou um livro', text: 'postou', quote: 'repostou com comentário' };
  const AV = ['#B4552F', '#0A6EBD', '#7C3AED', '#0E8A5F', '#DB2777', '#D62828', '#EA580C'];
  const hash = s => [...String(s || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const load = url => (url && window.rbLoadImage ? window.rbLoadImage(url) : Promise.resolve(null)).catch(() => null);

  function lines(c, text, maxW, max) {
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
    else { c.fillStyle = '#D9CFC2'; c.fillRect(x, y, w, h); }
    c.restore();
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
    if (p.kind === 'text') { text(p.body, `500 ${f(44)}px "Plus Jakarta Sans", sans-serif`, '#1F1B18', f(60), small ? 6 : 12); return h; }
    if (p.kind === 'sticker') {
      const sh = Math.round(w / 3);
      if (draw) cover(c, imgs.sticker, x, y, w, sh, 18);
      return sh;
    }
    if (p.kind === 'retro') {
      const x2 = p.extra || {};
      text(x2.label || 'Minhas leituras', `600 ${f(52)}px "Fraunces", Georgia, serif`, '#1F1B18', f(62), 2);
      h += f(16);
      const nums = (x2.nums || []).slice(0, 3), colW = w / Math.max(1, nums.length);
      if (draw) nums.forEach(([v, l], i) => {
        c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#1F1B18'; c.font = `800 ${f(54)}px "Plus Jakarta Sans", sans-serif`; c.fillText(String(v), x + i * colW, y + h);
        c.fillStyle = '#7A6E64'; c.font = `500 ${f(26)}px "Plus Jakarta Sans", sans-serif`; c.fillText(String(l), x + i * colW, y + h + f(64));
      });
      h += nums.length ? f(110) : 0;
      const cw = Math.round((w - 5 * 12) / 6), covers = imgs.covers || [];
      if (covers.length) { if (draw) covers.forEach((img, i) => cover(c, img, x + i * (cw + 12), y + h, cw, cw * 1.5, 8)); h += cw * 1.5; }
      if (p.body) { h += f(26); text(p.body, `500 ${f(38)}px "Plus Jakarta Sans", sans-serif`, '#3A322C', f(52), 4); }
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
    side(p.title || '', `600 ${f(46)}px "Fraunces", Georgia, serif`, '#1F1B18', f(54), 4);
    if (p.author) { th += 6; side(p.author, `500 ${f(30)}px "Plus Jakarta Sans", sans-serif`, '#7A6E64', f(40), 2); }
    if (p.rating) {
      th += f(14);
      if (draw) { c.font = `${f(40)}px sans-serif`; c.textBaseline = 'top'; c.fillStyle = '#D9953B'; c.fillText('★'.repeat(p.rating), tx, y + th); c.fillStyle = 'rgba(217,149,59,.3)'; c.fillText('★'.repeat(5 - p.rating), tx + c.measureText('★'.repeat(p.rating)).width, y + th); }
      th += f(48);
    }
    if (p.pct != null) {
      th += f(18);
      if (draw) {
        round(c, tx, y + th, tw - f(110), f(16), f(8)); c.fillStyle = '#E9E1D6'; c.fill();
        round(c, tx, y + th, Math.max(f(16), (tw - f(110)) * p.pct / 100), f(16), f(8)); c.fillStyle = '#EA580C'; c.fill();
        c.fillStyle = '#1F1B18'; c.font = `800 ${f(34)}px "Plus Jakarta Sans", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'right'; c.fillText(`${p.pct}%`, tx + tw, y + th + f(8));
      }
      th += f(24);
    }
    h = Math.max(ch, th);
    if (p.body && p.kind !== 'reading') { h += f(34); text(p.body, `500 ${f(38)}px "Plus Jakarta Sans", sans-serif`, '#3A322C', f(52), small ? 4 : 7); }
    else if (p.body) { h += f(28); text(p.body, `500 ${f(32)}px "Plus Jakarta Sans", sans-serif`, '#7A6E64', f(44), 2); }
    return h;
  }
  function header(c, p, img, x, y, draw, small) {
    const size = small ? 64 : 96, f = n => Math.round(n * (small ? 0.82 : 1));
    if (draw) {
      avatar(c, p, img, x, y, size);
      c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillStyle = '#1F1B18'; c.font = `800 ${f(38)}px "Plus Jakarta Sans", sans-serif`;
      const nx = x + size + 24, name = p.name || p.handle || '';
      c.fillText(name, nx, y + (small ? 4 : 10));
      c.fillStyle = '#7A6E64'; c.font = `500 ${f(28)}px "Plus Jakarta Sans", sans-serif`;
      c.fillText(`${p.handle ? `@${p.handle} · ` : ''}${ACT[p.kind] || ''}`, nx, y + (small ? 4 : 10) + f(48));
    }
    return size;
  }

  window.rbPostStory = async (t, quoted, by) => {
    await document.fonts?.ready;
    const book = quoted && !t.title ? quoted : t;
    const [avImg, coverImg, stickerImg, qAv, qCover, qSticker, ...retroCovers] = await Promise.all([
      load(t.avatar), load(t.cover), t.kind === 'sticker' ? load(`/api/img?p=${t.id}`) : null,
      quoted ? load(quoted.avatar) : null, quoted ? load(quoted.cover) : null, quoted?.kind === 'sticker' ? load(`/api/img?p=${quoted.id}`) : null,
      ...((t.kind === 'retro' ? t.extra?.covers : quoted?.kind === 'retro' ? quoted.extra?.covers : []) || []).slice(0, 6).map(load)
    ]);
    const imgs = { cover: coverImg, sticker: stickerImg, covers: retroCovers.filter(Boolean) };
    const qImgs = { cover: qCover, sticker: qSticker, covers: imgs.covers };
    const bgImg = coverImg || qCover;

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    // Fundo: a capa desfocada (ou um degradê quente) com um véu escuro
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3A2418'); g.addColorStop(1, '#14110F');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (bgImg) { c.save(); c.filter = 'blur(60px) saturate(1.3)'; c.globalAlpha = 0.75; cover(c, bgImg, -200, -200, W + 400, H + 400, 0); c.restore(); }
    c.fillStyle = 'rgba(15,12,10,.45)'; c.fillRect(0, 0, W, H);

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
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = 'rgba(255,255,255,.92)';
    c.font = 'italic 600 54px "Fraunces", Georgia, serif'; const wr = c.measureText('Retro').width;
    c.font = '800 54px "Plus Jakarta Sans", sans-serif'; const wb = c.measureText('Book').width;
    c.textAlign = 'left'; c.font = 'italic 600 54px "Fraunces", Georgia, serif'; c.fillText('Retro', (W - wr - wb) / 2, 200);
    c.font = '800 54px "Plus Jakarta Sans", sans-serif'; c.fillStyle = '#F2A365'; c.fillText('Book', (W - wr - wb) / 2 + wr, 200);

    // Cartão
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 70; c.shadowOffsetY = 30;
    round(c, CARD_X, cardY, CARD_W, cardH, 48); c.fillStyle = '#FBF8F3'; c.fill(); c.restore();
    let y = cardY + PAD; const x = CARD_X + PAD;
    if (by) {
      c.fillStyle = '#7A6E64'; c.font = '600 28px "Plus Jakarta Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillText(`⟲  ${by} repostou`, x, y); y += tagH;
    }
    y += header(c, t, avImg, x, y, true) + gap;
    if (quoteText) {
      c.font = '500 44px "Plus Jakarta Sans", sans-serif'; c.fillStyle = '#1F1B18'; c.textAlign = 'left'; c.textBaseline = 'top';
      const ls = lines(c, t.body, INNER, 6); ls.forEach((l, i) => c.fillText(l, x, y + i * 60)); y += ls.length * 60 + 36;
      if (quoted) {
        const qh = 48 + header(c, quoted, null, 0, 0, false, true) + 28 + content(c, quoted, qImgs, 0, 0, INNER - 96, false, true);
        round(c, x, y, INNER, qh, 32); c.fillStyle = '#F1EBE2'; c.fill();
        let qy = y + 24; const qx = x + 48;
        qy += header(c, quoted, qAv, qx, qy, true, true) + 28;
        content(c, quoted, qImgs, qx, qy, INNER - 96, true, true);
      }
    } else content(c, t, imgs, x, y, INNER, true);

    // Rodapé
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '700 34px "Plus Jakarta Sans", sans-serif'; c.fillText('Veja no RetroBook', W / 2, H - 170);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '500 30px "JetBrains Mono", monospace'; c.fillText('retrobookapp.pages.dev', W / 2, H - 120);
    return new Promise(r => cv.toBlob(r, 'image/png'));
  };
})();
