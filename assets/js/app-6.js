// Animações de leitura: páginas registradas, livro concluído e mais um dia na sequência. Uma cena depois da outra, na mesma janela.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmt = n => Number(n).toLocaleString('pt-BR');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OUT = 'cubic-bezier(.2,.8,.2,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)';
  // Foguinho da sequência ("Brasa"), numa caixa 64 x 80: pontos do contorno e do miolo (um M e depois curvas C). k alarga.
  const widen = (p, k) => p.map((v, i) => i % 2 ? v : 32 + (v - 32) * (1 + (k - 1) * Math.min(1, (p[i + 1] + 8) / 42))); // mais no corpo, menos na ponta
  const BODY = widen([33, 2, 36, 15, 56, 24, 56, 47, 56, 65, 45, 78, 32, 78, 19, 78, 8, 65, 8, 48, 8, 37, 14, 30, 19, 23, 20, 29, 22, 32, 25, 34, 25, 21, 27, 11, 33, 2], 1.2);
  const CORE = widen([33, 38, 35, 46, 44, 50, 44, 61, 44, 70, 39, 76, 32, 76, 25, 76, 20, 70, 20, 62, 20, 56, 23, 53, 26, 49, 27, 52, 28, 53, 30, 54, 30, 48, 31, 43, 33, 38].map((v, i) => i % 2 ? 78 + (v - 78) * 1.12 : 32 + (v - 32) * 1.12), 1.2);
  // Um quadro da chama: a onda nasce na base, parada, e cresce até a ponta (top). amp 0 = desenho parado.
  const wave = (p, amp, t, top) => p.reduce((d, x, i) => {
    if (i % 2) return d;
    const y = p[i + 1], f = Math.max(0, (78 - y) / (78 - top)) ** 1.6;
    return `${d}${i === 0 ? 'M' : i === 2 ? 'C' : ' '}${(x + amp * f * (Math.sin(t + y * .075) + .45 * Math.sin(2 * t + y * .13))).toFixed(1)} ${(y - amp * .7 * f * Math.sin(2 * t + 1 + x * .05)).toFixed(1)}`;
  }, '') + 'Z';
  const flamePath = (p, amp, phase, top, fill) => `<path fill="${fill}" d="${wave(p, 0, 0, top)}">${still() ? '' : `<animate attributeName="d" dur="2.4s" repeatCount="indefinite" values="${Array.from({ length: 17 }, (_, n) => wave(p, amp, n / 8 * Math.PI + phase, top)).join(';')}"/>`}</path>`;
  let flameId = 0; // cada foguinho na tela tem os próprios degradês
  const flame = () => { const n = ++flameId; return `<svg class="rb-flame" viewBox="-6.4 0 76.8 80" aria-hidden="true"><defs>
    <linearGradient id="rbfl-a${n}" x1="0" y1="0" x2="0" y2="1"><stop class="deep" offset="0"/><stop class="main" offset=".42"/><stop class="mid" offset="1"/></linearGradient>
    <radialGradient id="rbfl-b${n}" cx=".5" cy=".72" r=".6"><stop class="core" offset="0"/><stop class="core" offset=".45" stop-opacity=".75"/><stop class="mid" offset="1" stop-opacity="0"/></radialGradient>
    <radialGradient id="rbfl-c${n}"><stop class="main" offset="0" stop-opacity=".42"/><stop class="main" offset="1" stop-opacity="0"/></radialGradient></defs>
    <circle class="halo" cx="32" cy="50" r="50" fill="url(#rbfl-c${n})"/><circle class="spark" cx="18" cy="30" r="2"/><circle class="spark" cx="45" cy="28" r="2.4"/><circle class="spark" cx="34" cy="14" r="1.7"/>
    ${flamePath(BODY, 4.5, 0, 2, `url(#rbfl-a${n})`)}${flamePath(CORE, 3.5, -1, 33, `url(#rbfl-b${n})`)}</svg>`; };
  // Parado, nas imagens para compartilhar. colors: [ponta, cor principal, base, miolo, base transparente].
  function drawFlame(c, [deep, main, mid, core, clear]) {
    const a = c.createLinearGradient(0, 2, 0, 78), b = c.createRadialGradient(32, 64, 0, 32, 64, 26);
    a.addColorStop(0, deep); a.addColorStop(.42, main); a.addColorStop(1, mid); b.addColorStop(0, core); b.addColorStop(.3, core); b.addColorStop(1, clear);
    [[BODY, a], [CORE, b]].forEach(([p, fill]) => { c.fillStyle = fill; c.fill(new Path2D(wave(p, 0, 0, 0))); });
  }
  // Iniciais dos 7 dias que terminam em `at`.
  const lastWeek = (at = Date.now()) => Array.from({ length: 7 }, (_, i) => new Date(at - (6 - i) * 864e5).toLocaleDateString('pt-BR', { weekday: 'narrow', timeZone: 'America/Sao_Paulo' }));
  window.rbFlame = { get svg() { return flame(); }, draw: drawFlame, week: lastWeek }; // também usada no post e no story da sequência
  const move = (el, frames, o) => el && !still() && el.animate(frames, { fill: 'backwards', easing: OUT, duration: 500, ...o });
  // Número que sobe de `a` até `b`.
  function count(el, a, b, ms, delay = 0) {
    if (still()) { el.textContent = fmt(b); return; }
    el.textContent = fmt(a); const t0 = performance.now() + delay;
    const tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = fmt(Math.round(a + (b - a) * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  const SCENES = {
    pages({ cover, title, from, to, total }) {
      const a = from / total * 100, b = to / total * 100;
      return { ms: 2600, say: `${fmt(to - from)} páginas registradas`, html: `<div class="rbc-cover">${cover}</div>
        <p class="rbc-big">+<span data-n></span></p><p class="rbc-sub">${to - from === 1 ? 'página lida' : 'páginas lidas'}</p>
        <div class="rbc-bar"><i style="width:${b}%"></i></div><p class="rbc-note"><b>${Math.round(b)}%</b> de ${esc(title)}</p>`,
        play(el) {
          move(el.querySelector('.rbc-cover'), [{ transform: 'translateY(26px) rotate(-9deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: SPRING });
          count(el.querySelector('[data-n]'), 0, to - from, 900, 220);
          move(el.querySelector('.rbc-bar i'), [{ width: `${a}%` }, { width: `${b}%` }], { duration: 1100, delay: 260 });
        } };
    },
    finish({ cover, title, total, post }) {
      return { ms: 5000, post, say: `Livro concluído: ${title}`, html: `<div class="rbc-burst" aria-hidden="true"></div><div class="rbc-cover is-big">${cover}</div>
        <p class="rbc-title">Livro <em>concluído!</em></p><p class="rbc-note"><b>${esc(title)}</b>${total ? `<br>${fmt(total)} páginas` : ''}</p>`,
        play(el) {
          move(el.querySelector('.rbc-cover'), [{ transform: 'translateY(90px) scale(.7) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(-8px) scale(1.04) rotate(2deg)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 900 });
          el.querySelectorAll('.rbc-title, .rbc-note').forEach((x, i) => move(x, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 520 + i * 120 }));
          if (still()) return;
          const box = el.querySelector('.rbc-burst'), colors = ['#B85D3B', '#3F634D', '#D9953B', '#E9C9A8'];
          for (let i = 0; i < 34; i++) { // papeizinhos saem de trás da capa e caem
            const p = document.createElement('i'), ang = i / 34 * Math.PI * 2 + Math.random() * .3, far = 110 + Math.random() * 110, x = Math.cos(ang) * far, y = Math.sin(ang) * far * .9 - 40, spin = (Math.random() - .5) * 720;
            p.style.background = colors[i % 4]; if (i % 3 === 0) p.style.borderRadius = '50%'; box.append(p);
            p.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 0 }, { transform: `translate(${x}px,${y}px) rotate(${spin / 2}deg) scale(1)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${x * 1.15}px,${y + 190}px) rotate(${spin}deg) scale(.9)`, opacity: 0 }], { duration: 1900 + Math.random() * 900, delay: 380 + Math.random() * 120, easing: OUT, fill: 'both' });
          }
        } };
    },
    streak({ streak }) {
      const on = Math.min(7, streak), week = lastWeek();
      return { ms: 3200, post: { kind: 'streak' }, share: streak % 7 ? 0 : streak, say: `Sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'}`, html: `<div class="rbc-flame">${flame()}</div>
        <p class="rbc-big rbc-roll">${streak > 1 && !still() ? `<span class="old">${fmt(streak - 1)}</span>` : ''}<span class="new">${fmt(streak)}</span></p>
        <p class="rbc-sub">${streak === 1 ? 'dia de leitura. Sua sequência começou!' : 'dias seguidos lendo'}</p>
        <div class="rbc-week" aria-hidden="true">${week.map((w, i) => `<span class="${i >= 7 - on ? 'on' : ''}"><i></i>${w}</span>`).join('')}</div>`,
        play(el) {
          move(el.querySelector('.rbc-flame'), [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.14)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 700 });
          const old = el.querySelector('.old');
          old?.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 420, delay: 620, fill: 'both', easing: OUT });
          move(el.querySelector('.new'), [{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: old ? 680 : 200, easing: SPRING });
          el.querySelectorAll('.rbc-week .on').forEach((x, i) => move(x.querySelector('i'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 420, delay: (i === on - 1 ? 980 : 260) + i * 50, easing: SPRING }));
        } };
    }
  };

  // scenes: [['pages', {...}], ['finish', {...}], ['streak', {...}]]. Cada uma fica até tocar em Continuar; Esc fecha.
  window.rbCelebrate = scenes => {
    const list = scenes.map(([k, data]) => SCENES[k](data)); if (!list.length) return;
    const d = document.createElement('dialog');
    d.className = 'rbc'; d.setAttribute('aria-label', list.map(s => s.say).join('. '));
    d.innerHTML = '<div class="rbc-card"><div class="rbc-scene"></div><div class="rbc-acts" hidden></div><button type="button" class="rbc-go">Continuar</button></div>';
    const box = d.querySelector('.rbc-scene'), acts = d.querySelector('.rbc-acts'); let streak = 0, post = null;
    const next = () => {
      const s = list.shift();
      if (!s) { if (still() || !d.open) return d.close(); d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).onfinish = () => d.close(); return; }
      box.innerHTML = s.html; s.play(box);
      // Livro terminado: publicar no feed. De 7 em 7 dias de sequência: compartilhar no feed ou em story.
      const finished = s.post?.kind === 'reading'; post = s.post; streak = s.share || 0; acts.hidden = !streak && !finished;
      acts.innerHTML = finished ? '<button type="button" class="gf-pill" data-feed>Publicar no feed</button>' : '<button type="button" class="gf-pill" data-share>Compartilhar</button>';
    };
    acts.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('share' in b.dataset) { acts.innerHTML = '<button type="button" class="gf-pill" data-feed>Publicar no feed</button><button type="button" class="gf-apk-pill" data-story>Gerar story</button>'; acts.firstChild.focus(); }
      if ('story' in b.dataset) window.rbShareStreak(streak);
      if ('feed' in b.dataset) { b.disabled = true; b.textContent = 'Publicando…'; const ok = await window.rbPost(post); b.disabled = ok; b.textContent = ok ? 'Publicado' : 'Publicar no feed'; }
    });
    d.querySelector('.rbc-go').addEventListener('click', next);
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal(); next();
  };
})();
