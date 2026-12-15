// Animações de leitura: páginas registradas, livro concluído e mais um dia na sequência. Uma cena depois da outra, na mesma janela.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmt = n => Number(n).toLocaleString('pt-BR');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OUT = 'cubic-bezier(.2,.8,.2,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)';
  const FLAME_PATHS = ['M33 2c3 13 23 22 23 45 0 18-11 31-24 31S8 65 8 48c0-11 6-18 11-25 1 6 3 9 6 11 0-13 2-23 8-32z', 'M33 38c2 8 11 12 11 23 0 9-5 15-12 15s-12-6-12-14c0-6 3-9 6-13 1 3 2 4 4 5 0-6 1-11 3-16z'];
  const FLAME = `<svg viewBox="0 0 64 80" aria-hidden="true">${FLAME_PATHS.map((d, i) => `<path class="f${i + 1}" d="${d}"/>`).join('')}</svg>`;
  // Iniciais dos 7 dias que terminam em `at`.
  const lastWeek = (at = Date.now()) => Array.from({ length: 7 }, (_, i) => new Date(at - (6 - i) * 864e5).toLocaleDateString('pt-BR', { weekday: 'narrow', timeZone: 'America/Sao_Paulo' }));
  window.rbFlame = { svg: FLAME, paths: FLAME_PATHS, week: lastWeek }; // também usada no post e no story da sequência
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
      return { ms: 3200, post: { kind: 'streak' }, share: streak % 7 ? 0 : streak, say: `Sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'}`, html: `<div class="rbc-flame">${FLAME}</div>
        <p class="rbc-big rbc-roll">${streak > 1 && !still() ? `<span class="old">${fmt(streak - 1)}</span>` : ''}<span class="new">${fmt(streak)}</span></p>
        <p class="rbc-sub">${streak === 1 ? 'dia de leitura. Sua sequência começou!' : 'dias seguidos lendo'}</p>
        <div class="rbc-week" aria-hidden="true">${week.map((w, i) => `<span class="${i >= 7 - on ? 'on' : ''}"><i></i>${w}</span>`).join('')}</div>`,
        play(el) {
          move(el.querySelector('.rbc-flame'), [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.14)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 700 });
          if (!still()) el.querySelectorAll('.rbc-flame path').forEach((p, i) => p.animate([{ transform: 'scale(1)' }, { transform: 'scale(.95,1.07) skewX(2deg)' }, { transform: 'scale(1.03,.97) skewX(-2deg)' }, { transform: 'scale(1)' }], { duration: 900 + i * 220, iterations: Infinity, easing: 'ease-in-out' }));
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
