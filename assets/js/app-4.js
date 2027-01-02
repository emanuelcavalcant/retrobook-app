// Rede social: Feed (Para você / Seguindo), rodinhas de leitura, seguir pessoas, curtir, repostar e Livros.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmt = n => Number(n).toLocaleString('pt-BR');
  const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const PAL = [['#6B3A2A', '#1F1B18'], ['#1F4E79', '#0E1A2B'], ['#3E7356', '#14241B'], ['#7B4BAE', '#211433'], ['#B4552F', '#3A1A0E']];
  const AV = ['#B4552F', '#7B4BAE', '#1F4E79', '#3E7356', '#C2410C', '#DB2777', '#0E8A5F'];
  const ICON = {
    heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    repost: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 1 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 23-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    trash: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
    save: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    comment: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/></svg>',
    share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  };
  function toast(msg) {
    document.querySelectorAll('.rbf-toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'rbf-toast'; t.setAttribute('role', 'status'); t.textContent = msg; t.popover = 'manual';
    document.body.appendChild(t); t.showPopover?.(); // popover: aparece também por cima de uma janela aberta
    setTimeout(() => t.remove(), 2800);
  }
  function cover(b, w) {
    const [c1, c2] = PAL[hash(b.title || '') % PAL.length];
    return `<div class="rbf-cover"${w ? ` style="width:${w}px"` : ''}><div class="ph" style="--c1:${c1};--c2:${c2}">${esc(b.title)}</div>${b.cover ? `<img src="${esc(window.rbThumb(b.cover))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</div>`;
  }
  const stars = n => `<span class="rbf-stars" aria-label="${Number(n).toLocaleString('pt-BR')} de 5 estrelas">${window.rbStarText ? window.rbStarText(n) : '★'.repeat(Math.round(n))}</span>`;
  const initials = n => (n || '?').split(/\s+/).filter(w => /\p{L}/u.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const av = (p, cls = '') => p.avatar
    ? `<img class="rbf-av ${cls}" src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">`
    : `<span class="rbf-av ${cls}" style="background:${AV[hash(p.handle || p.name) % AV.length]}" aria-hidden="true">${esc(initials(p.name))}</span>`;
  function ago(ms) {
    const s = (Date.now() - ms) / 1000;
    if (s < 60) return 'agora'; if (s < 3600) return `${Math.floor(s / 60)} min`; if (s < 86400) return `${Math.floor(s / 3600)} h`;
    if (s < 604800) return `${Math.floor(s / 86400)} d`;
    const d = new Date(ms);
    return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
  }
  const signedIn = () => Boolean(window.rbMe);
  function needLogin() {
    toast('Entre com o Google para participar.');
    document.querySelector('.app-nav-item[data-view="about"]')?.click();
  }
  async function call(method, path, body) {
    const r = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }).catch(() => { throw new TypeError('Sem internet agora. Tente de novo quando a conexão voltar.'); });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Não foi possível concluir. Verifique a internet e tente de novo.');
    return d;
  }

  // ---------- Desenho de um post ----------
  const ACT = { review: 'resenhou', reading: 'está lendo', retro: 'publicou a Retrospectiva', sticker: 'terminou um livro', text: '', citation: 'citou um livro', streak: 'está em sequência', quote: 'repostou com comentário', comment: 'comentou' };
  const act = p => p.kind === 'reading' && p.pct === 100 ? 'terminou um livro' : p.kind === 'sticker' && p.pct != null ? 'está lendo' : p.kind === 'text' && p.title ? 'falou sobre um livro' : ACT[p.kind] || '';
  const who = p => `data-user="${esc(p.handle || '')}"`;
  // Foto com círculo = a pessoa tem story (está lendo um livro ou publicou um nas últimas 24 horas): tocar abre o story; sem story, abre o perfil. O nome sempre abre o perfil.
  const photo = p => (p.story || p.fresh) && (p.handle || p.mine) ? `class="rbf-who has-story" ${who(p)} data-story="${esc(p.story || '')}" data-name="${esc(p.name)}"${p.mine ? ' data-mine' : ''} aria-label="Ver o story de ${esc(p.name)}"` : `class="rbf-who" ${who(p)} aria-label="Ver perfil de ${esc(p.name)}"`;
  const head = (p, sm) => `<div class="rbf-head"><button type="button" ${photo(p)}>${av(p, sm ? 'sm' : '')}</button>
    <div class="rbf-meta"><p class="rbf-line1"><button type="button" class="rbf-who rbf-name" ${who(p)}>${esc(p.name)}</button> <span class="act">${act(p)}</span></p>
      <small>${p.handle ? `@${esc(p.handle)} · ` : ''}<time datetime="${new Date(p.createdAt).toISOString()}">${ago(p.createdAt)}</time>${p.readAt ? ` · lido em ${new Date(p.readAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</small></div>
    ${!sm && !p.mine && !p.following && p.handle ? `<button type="button" class="rbf-follow" data-follow="${esc(p.handle)}">Seguir</button>` : ''}</div>`;
  // Texto longo: mostra o começo e o botão "Ver mais". Quem já foi aberto continua aberto quando a lista é redesenhada.
  const LONG = 500, opened = new Set();
  function textOf(p, tag = 'p', cls = 'rbf-text') {
    const s = p.body || '';
    if (s.length <= LONG || opened.has(p.id)) return `<${tag} class="${cls}">${esc(s)}</${tag}>`;
    const cut = s.slice(0, LONG).replace(/[\s.,;:!?]+\S*$|[\uD800-\uDBFF]$/, '');
    return `<${tag} class="${cls}">${esc(cut)}<span data-dots>…</span><span data-rest hidden>${esc(s.slice(cut.length))}</span></${tag}><button type="button" class="rbf-vermais" data-more="${p.id}">Ver mais</button>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-more]'); if (!b) return;
    const box = b.previousElementSibling, from = box.offsetHeight;
    opened.add(Number(b.dataset.more));
    box.querySelector('[data-dots]').remove(); box.querySelector('[data-rest]').hidden = false; b.remove();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    box.style.overflow = 'hidden';
    box.animate([{ height: `${from}px` }, { height: `${box.offsetHeight}px` }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => { box.style.overflow = ''; };
  });
  function body(p) {
    if ((p.kind === 'text' && !p.title) || p.kind === 'quote' || p.kind === 'comment') return textOf(p);
    if (p.kind === 'citation' || p.kind === 'text') return `<figure class="rbf-cite${p.kind === 'text' ? ' is-talk' : ''}">${textOf(p, p.kind === 'text' ? 'p' : 'blockquote', 'rbf-cite-t')}
      <figcaption class="rbf-book">${cover(p)}<div><h3>${esc(p.title)}</h3>${p.author ? `<div class="au">${esc(p.author)}</div>` : ''}${p.extra?.page ? `<div class="au">Página ${fmt(p.extra.page)}</div>` : ''}</div></figcaption></figure>`;
    if (p.kind === 'streak') return `<div class="rbf-streak">${window.rbFlame.svg}<p><b>${fmt(p.extra.streak)}</b> dias seguidos lendo</p></div>`;
    if (p.kind === 'sticker') return `<img class="rbf-sticker" src="/api/img?p=${p.id}" alt="Adesivo de ${esc(p.title || 'livro')}" loading="lazy" width="1500" height="500">`;
    if (p.kind === 'retro') {
      const x = p.extra || {};
      return `<div class="rbf-retro"><p class="rbf-eyebrow" style="color:rgba(255,255,255,.65)">Retrospectiva literária</p><h3>${esc(x.label || 'Minhas leituras')}</h3>
        <div class="nums">${(x.nums || []).slice(0, 3).map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
        <div class="covers">${(x.covers || []).slice(0, 6).map(c => cover({ title: '', cover: c }, 44)).join('')}</div></div>${p.body ? textOf(p) : ''}`;
    }
    return `<div class="rbf-book">${cover(p)}<div><h3>${esc(p.title)}</h3>${p.author ? `<div class="au">${esc(p.author)}</div>` : ''}
      ${p.rating ? `<div style="margin-top:6px">${stars(p.rating)}</div>` : ''}
      ${p.pct != null ? `<div class="rbf-pct"><div class="rbf-bar" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso"><i style="width:${p.pct}%"></i></div><b>${p.pct}%</b></div>` : ''}
      ${p.body ? textOf(p) : ''}</div></div>`;
  }
  // Livro já está numa estante sua (Quero ler ou outra lista): o ícone de salvar aparece preenchido. Mesma chave do servidor (shelves.js).
  const shelfKey = (title, author) => `${title}|${author || ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9|]+/g, ' ').trim();
  const isSaved = t => Boolean(shelves?.some(s => !s.owned && !s.abandoned && s.books.some(b => b.key === shelfKey(t.title, t.author))));
  const foot = t => `<div class="rbf-foot">
      <button type="button" data-like aria-pressed="${t.liked}" aria-label="Curtir">${ICON.heart}<span>${t.likes}</span></button>
      <button type="button" data-comments aria-label="Comentários">${ICON.comment}<span>${t.comments || 0}</span></button>
      <button type="button" data-repost aria-pressed="${t.reposted}" aria-haspopup="menu" aria-label="Repostar">${ICON.repost}<span>${t.reposts}</span></button>
      <button type="button" data-share aria-label="Compartilhar em formato story" title="Compartilhar">${ICON.share}</button>
      ${t.title ? `<button type="button" data-save aria-pressed="${isSaved(t)}" aria-label="Salvar ${esc(t.title)} numa estante" title="${isSaved(t) ? 'Salvo nas suas estantes' : 'Salvar em Quero ler'}">${ICON.save}</button>` : ''}
      ${t.mine && t.kind !== 'repost' ? `<button type="button" data-del style="margin-left:auto" aria-label="Apagar post">${ICON.trash}</button>` : ''}
    </div>`;

  // ---------- Compartilhar um post como story (9:16) ----------
  async function sharePostStory(t, quoted, by) {
    if (!window.rbPostStory) return;
    // Citação: o modelo padrão e os dois Resenha. Resenha: só os dois. Os outros posts têm um modelo só.
    const models = { citation: ['padrao', 'escuro', 'claro'], review: ['escuro', 'claro'] }[t.kind] || ['padrao'], NAMES = { padrao: 'Padrão', escuro: 'Escuro', claro: 'Claro' };
    let model = t.kind === 'review' && document.documentElement.dataset.theme !== 'dark' ? 'claro' : models[0], blob = null, url = '';
    const done = new Map(); // modelo -> { blob, url }, para não montar de novo ao trocar
    window.rbOpenDialog('Compartilhar post', `<div class="rbf-share">
      <div class="rbp-dlg-head"><h3>Compartilhar como story</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      ${models.length > 1 ? `<div class="format-tabs rbf-share-tabs${models.length > 2 ? ' is-3' : ''}" role="group" aria-label="Modelo do story">${models.map(m => `<button type="button" data-model="${m}">${NAMES[m]}</button>`).join('')}</div>` : ''}
      <div class="rbf-share-pv" aria-live="polite"></div>
      <div class="rbf-share-acts"><button type="button" class="gf-apk-pill" data-dl disabled>Baixar</button><button type="button" class="gf-pill" data-go disabled>Compartilhar</button></div></div>`, async d => {
      d.addEventListener('close', () => done.forEach(x => URL.revokeObjectURL(x.url)));
      const name = `retrobook-post-${t.id}.png`, pv = d.querySelector('.rbf-share-pv');
      d.addEventListener('click', async e => {
        const pick = e.target.closest('[data-model]'); if (pick) { if (pick.dataset.model !== model) { model = pick.dataset.model; show(); } return; }
        if (!blob) return;
        if (e.target.closest('[data-dl]')) { if (await window.rbDownloadFile(blob, name) === 'saved') toast('Imagem pronta! Confira nos seus downloads.'); return; }
        if (e.target.closest('[data-go]')) {
          const file = new File([blob], name, { type: 'image/png' });
          try {
            if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'RetroBook' });
            else if (await window.rbDownloadFile(blob, name) === 'saved') toast('Story salvo. Abra o Instagram e escolha a imagem.');
          } catch (ex) { if (ex.name !== 'AbortError') toast('Não foi possível compartilhar. Use Baixar.'); }
        }
      });
      async function show() {
        const m = model, ready = on => d.querySelectorAll('[data-dl], [data-go]').forEach(b => { b.disabled = !on; });
        d.querySelectorAll('[data-model]').forEach(b => { b.classList.toggle('active', b.dataset.model === m); b.setAttribute('aria-pressed', b.dataset.model === m); });
        blob = null; ready(false);
        try {
          if (!done.has(m)) {
            pv.innerHTML = '<p class="rbp-hint">Montando o story…</p>';
            const made = await (m === 'padrao' ? window.rbPostStory(t, quoted, by) : window.rbPostResenha(t, m === 'escuro'));
            if (!d.open) return;
            if (!done.has(m)) done.set(m, { blob: made, url: URL.createObjectURL(made) });
          }
          if (m !== model) return; // trocou de modelo enquanto este era montado
          ({ blob, url } = done.get(m)); pv.innerHTML = `<img src="${url}" alt="Prévia do story do post">`; ready(true);
        } catch { if (m === model) pv.innerHTML = '<p class="rbp-hint">Não foi possível montar o story. Tente de novo.</p>'; }
      }
      show();
    });
  }

  window.rbShareStreak = streak => sharePostStory({ id: 'sequencia', kind: 'streak', name: window.rbMe.name, handle: window.rbMe.handle, avatar: window.rbMe.avatar, extra: { streak } });

  // ---------- Lista de posts (Feed e aba Republicados do Perfil usam a mesma) ----------
  const lists = new Set();
  const reloadAll = () => lists.forEach(l => l.el.isConnected && l.load(true));
  window.rbReloadFeed = () => reloadAll();
  // O que foi repostado com comentário: um post, ou um comentário (tocar nele abre a conversa).
  const quoted = (p, o) => {
    const c = p.comment;
    if (c && !c.hidden) return `<div class="rbf-quoted">${head(c, true)}<button type="button" class="rbf-q-open" data-qpost="${c.postId}" data-qcm="${c.id}" aria-label="Ver o comentário no post">${textOf(c)}</button></div>`;
    if (o) return `<div class="rbf-quoted">${head(o, true)}${body(o)}${o.kind === 'quote' ? quoted(o, null) : ''}</div>`;
    return `<div class="rbf-quoted rbf-empty" style="padding:14px">${c?.hidden === 'private' ? 'Este perfil é privado.' : p.refId ? 'Esse post não está mais disponível.' : 'Esse comentário não está mais disponível.'}</div>`;
  };
  function makeList(el, path, empty) {
    const L = { el, posts: [], refs: new Map(), more: false, loading: false };
    const postHtml = p => {
      const o = p.refId ? L.refs.get(p.refId) : null;
      if (p.kind === 'repost') {
        if (!o) return '';
        return `<article class="rbf-card rbf-post" data-id="${o.id}" data-by="${esc(p.mine ? 'Você' : p.name)}"><div class="rbf-tag">${ICON.repost.replace(/18/g, '14')}${p.mine ? 'Você repostou' : `${esc(p.name)} repostou`} • ${ago(p.createdAt)}</div>${head(o)}${body(o)}${o.comment ? quoted(o, null) : ''}${foot(o)}</article>`;
      }
      const inner = p.kind === 'quote'
        ? `${head(p)}${textOf(p)}${quoted(p, o)}`
        : `${head(p)}${body(p)}`;
      return `<article class="rbf-card rbf-post" data-id="${p.id}">${inner}${foot(p)}</article>`;
    };
    // Rolagem infinita: quando o fim da lista aparece na tela, carrega mais.
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && L.more && !L.loading) L.load(false); }, { rootMargin: '600px 0px' });
    L.render = () => {
      el.innerHTML = L.posts.map(postHtml).join('') || `<div class="rbf-card rbf-empty">${empty()}</div>`;
      if (L.more) { el.insertAdjacentHTML('beforeend', '<div class="rbf-more" aria-live="polite">Carregando mais…</div>'); io.disconnect(); io.observe(el.lastElementChild); }
      else if (L.posts.length > 2) el.insertAdjacentHTML('beforeend', '<p class="rbf-end">Você chegou ao fim. Volte mais tarde para ver novos posts.</p>');
    };
    L.load = async reset => {
      if (L.loading) return; L.loading = true;
      const swap = reset && L.ready; // já há posts na tela: eles ficam até os novos chegarem
      if (reset && !swap) el.innerHTML = '<div class="rbp-wait is-tall" role="status" aria-label="Carregando…"><i></i></div>'.repeat(2);
      try {
        const last = !reset && L.posts.length ? L.posts[L.posts.length - 1].id : 0;
        const d = await call('GET', path(last));
        if (reset) { L.posts = []; L.refs = new Map(); }
        L.posts = L.posts.concat(d.posts); d.refs.forEach(r => L.refs.set(r.id, r)); L.more = d.more; L.ready = true;
        L.render();
        if (swap && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
        if (!shelves && signedIn()) shelvesCall().catch(() => {}); // para saber quais livros já estão salvos
      } catch (e) {
        if (swap) toast(e.message); // sem internet: continua o que já estava na tela
        else el.innerHTML = `<div class="rbf-card rbf-empty">${esc(e.message)}<br><button type="button" class="rbf-btn sm" data-retry style="margin-top:12px">Tentar de novo</button></div>`;
      } finally { L.loading = false; }
    };
    const find = id => L.posts.find(p => p.id === id && p.kind !== 'repost') || L.refs.get(id);
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-retry]')) return L.load(true);
      const art = e.target.closest('article[data-id]'); if (!art) return;
      const t = find(Number(art.dataset.id)); if (!t) return;
      const qc = e.target.closest('[data-qcm]'); if (qc) return openPost(Number(qc.dataset.qpost), Number(qc.dataset.qcm));
      if (e.target.closest('[data-save], .rbf-book .rbf-cover')) return window.rbSaveBook({ title: t.title, author: t.author, cover: t.cover });
      if (e.target.closest('[data-like]')) {
        const on = !t.liked; t.liked = on; t.likes += on ? 1 : -1; L.render();
        try { const d = await call('PUT', '/api/likes', { postId: t.id, on }); t.likes = d.likes; L.render(); }
        catch (ex) { t.liked = !on; t.likes += on ? -1 : 1; L.render(); toast(ex.message); }
        return;
      }
      if (e.target.closest('[data-comments]')) return L.onComments ? L.onComments() : openComments(t, n => { t.comments = n; L.render(); });
      if (e.target.closest('[data-share]')) return sharePostStory(t, t.refId ? L.refs.get(t.refId) : t.comment?.hidden ? null : t.comment || null, art.dataset.by || '');
      if (e.target.closest('[data-del]')) {
        if (!await window.rbPopup({ title: 'Apagar este post?', text: 'Não dá para desfazer.', ok: 'Apagar', cancel: 'Cancelar' })) return;
        try { await call('DELETE', `/api/posts?id=${t.id}`); toast('Post apagado'); const d = el.closest('dialog'); if (d) { lists.delete(L); d.close(); } reloadAll(); } catch (ex) { toast(ex.message); }
        return;
      }
      const rp = e.target.closest('[data-repost]');
      if (rp) {
        closeMenus();
        const m = document.createElement('div'); m.className = 'rbf-menu'; m.setAttribute('role', 'menu');
        m.innerHTML = `${t.reposted
          ? '<button type="button" role="menuitem" data-rp="undo">Desfazer repost<small>Tira esse post do seu perfil</small></button>'
          : '<button type="button" role="menuitem" data-rp="plain">Repostar<small>Compartilha com quem te segue, porque você concorda</small></button>'}
          <button type="button" role="menuitem" data-rp="quote">Repostar com comentário<small>Dê o seu ponto de vista sobre essa avaliação</small></button>`;
        rp.parentElement.appendChild(m); m.querySelector('button').focus();
        m.addEventListener('click', async ev => {
          const k = ev.target.closest('[data-rp]')?.dataset.rp; closeMenus(); if (!k) return;
          try {
            if (k === 'plain') { await call('POST', '/api/posts', { kind: 'repost', refId: t.id }); toast('Repostado no seu perfil'); reloadAll(); }
            if (k === 'undo') { await call('DELETE', `/api/posts?repostOf=${t.id}`); toast('Repost desfeito'); reloadAll(); }
            if (k === 'quote') openQuote(t);
          } catch (ex) { toast(ex.message); }
        });
      }
    });
    lists.add(L);
    return L;
  }
  const closeMenus = () => document.querySelectorAll('.rbf-menu').forEach(m => m.remove());
  document.addEventListener('click', e => { if (!e.target.closest('.rbf-menu, [data-repost], [data-cdots], [data-dots], [data-rbp-action="menu"]')) closeMenus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });

  function openQuote(o, done) { // o: um post, ou um comentário (kind 'comment')
    const cm = o.kind === 'comment';
    window.rbOpenDialog('Repostar com comentário', `<form>
      <div class="rbp-dlg-head"><h3>Repostar com comentário</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <textarea name="body" maxlength="1000" required placeholder="${cm ? 'Escreva a sua resposta a esse comentário' : 'O que você achou dessa avaliação? Concorda, discorda?'}" aria-label="Seu comentário" style="width:100%;min-height:110px"></textarea>
      <div class="rbf-quoted" style="margin-top:12px">${head(o, true)}${body(o)}</div>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Repostar</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err');
      setTimeout(() => f.body.focus(), 50);
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        try { await call('POST', '/api/posts', { kind: 'quote', [cm ? 'commentId' : 'refId']: o.id, body: f.body.value.trim() }); d.close(); done?.(); toast('Repostado com o seu comentário'); reloadAll(); }
        catch (ex) { err.textContent = ex.message; err.hidden = false; }
        finally { btn.disabled = false; }
      });
    });
  }

  // ---------- Comentários de um post ----------
  const WAIT = '<div class="rbp-wait is-rows" role="status" aria-label="Carregando…"><i></i><i></i></div>';
  const cmSeen = new Map(); // id do post -> comentários já vistos ou que vieram com as notificações: aparecem na hora e se atualizam por trás
  function openComments(t, onCount) {
    window.rbOpenDialog('Comentários', `<form>
      <div class="rbp-dlg-head"><h3>Comentários</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="rbf-cm-list" data-list></div>
      <p class="rbp-err" hidden></p>
      <div class="rbf-cm-form"><textarea name="body" maxlength="500" placeholder="Escreva um comentário…" aria-label="Escrever um comentário" required></textarea>
        <button type="submit" class="gf-pill">Enviar</button></div>
    </form>`, d => { comments(d, t.id, onCount, { count: t.comments }); });
  }
  // @ de quem foi mencionado ou respondido vira link para o perfil. "@ana." no fim da frase vale como ana.
  const withTags = c => esc(c.body).replace(/@([a-z0-9._]{3,20})/gi, (all, h) => {
    const low = h.toLowerCase(), k = [low, low.replace(/\.+$/, '')].find(x => c.tags.includes(x));
    return k ? `<button type="button" class="rbf-who rbf-at" data-user="${esc(k)}">@${h.slice(0, k.length)}</button>${h.slice(k.length)}` : all;
  });
  const SHUT = { private: 'Este perfil é privado', gone: 'Comentário indisponível' }; // comentário que você não pode ver, mas tem respostas
  const LOCK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
  const DOTS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  // Um comentário ou uma resposta. n: quantas respostas (null na própria resposta).
  const cmRow = (c, n) => c.hidden ? `<div class="rbf-cm is-shut" data-c="${c.id}"><span class="rbf-av sm">${LOCK}</span><div class="rbf-cm-b"><p>${SHUT[c.hidden]}</p></div></div>` : `<div class="rbf-cm" data-c="${c.id}">
      <button type="button" class="rbf-who" data-user="${esc(c.handle || '')}" aria-label="Ver perfil de ${esc(c.name)}">${av(c, 'sm')}</button>
      <div class="rbf-cm-b"><div class="rbf-cm-top"><button type="button" class="rbf-who rbf-name" data-user="${esc(c.handle || '')}"><b>${esc(c.name)}</b></button><small>${ago(c.createdAt)}</small>${c.author ? '<span class="rbf-cm-au">Autor</span>' : ''}
          ${c.mine ? `<button type="button" class="rbf-cm-dots" data-cdots aria-haspopup="menu" aria-label="Opções do comentário">${DOTS}</button>` : ''}</div>
        <p>${withTags(c)}</p>
        <div class="rbf-cm-acts"><button type="button" data-clike aria-pressed="${c.liked}" aria-label="Curtir comentário">${ICON.heart}${c.likes || ''}</button>
          <button type="button" data-creply aria-label="${n ? `Ver ${n} ${n === 1 ? 'resposta' : 'respostas'} e responder` : 'Responder'}">${ICON.comment}${n || ''}</button>
          <button type="button" data-cquote aria-label="Repostar com a sua resposta">${ICON.repost}${c.reposts || ''}</button></div></div></div>`;
  // Liga a lista e o campo de comentários que já estão na janela d. Devolve a promessa da primeira carga. cid: comentário para mostrar (senão, vai para o fim). count: quantos o post diz ter. one: a janela de um post só, que rola inteira.
  function comments(d, postId, onCount, { cid, count, one } = {}) {
      let list = cmSeen.get(postId) || (count === 0 ? [] : null), replyTo = null, first = true, asked = 0;
      const f = d.querySelector('form'), box = d.querySelector('[data-list]'), err = d.querySelector('.rbp-err'), ta = f.body;
      const flipped = new Set(); // comentários com as respostas abertas; nos que você não pode ver elas já vêm abertas, e aqui ficam os que você fechou
      const isOpen = c => flipped.has(c.id) !== Boolean(c.hidden), flip = (c, on = !isOpen(c)) => { if (on !== isOpen(c)) flipped.has(c.id) ? flipped.delete(c.id) : flipped.add(c.id); };
      const find = id => list?.find(x => x.id === Number(id)), rootOf = c => c.parentId ? find(c.parentId) : c;
      const reveal = id => { const c = find(id), r = c?.parentId && rootOf(c); if (r) flip(r, true); };
      f.querySelector('.rbf-cm-form').insertAdjacentHTML('afterbegin', '<div class="rbf-cm-to" hidden><span></span><button type="button" data-cto-x aria-label="Cancelar a resposta">✕</button></div><div class="rbf-cm-sug" role="group" aria-label="Mencionar" hidden></div>');
      const toBox = f.querySelector('.rbf-cm-to'), sug = f.querySelector('.rbf-cm-sug');
      const draw = () => {
        cmSeen.set(postId, list);
        const kids = new Map(); for (const c of list) if (c.parentId) (kids.get(c.parentId) || kids.set(c.parentId, []).get(c.parentId)).push(c);
        box.innerHTML = list.filter(c => !c.parentId).map(c => {
          const rs = kids.get(c.id) || [], open = rs.length && isOpen(c);
          return `<div class="rbf-th${open ? ' is-open' : ''}">${cmRow(c, rs.length)}${open ? `<div class="rbf-cm-rs">${rs.map(r => cmRow(r, null)).join('')}</div>` : ''}
            ${rs.length ? `<button type="button" class="rbf-cm-more" data-cmore="${c.id}" aria-expanded="${Boolean(open)}">${open ? 'Ocultar respostas' : `Ver ${rs.length} ${rs.length === 1 ? 'resposta' : 'respostas'}`}</button>` : ''}</div>`;
        }).join('') || '<p class="rbp-hint" style="text-align:center;padding:18px 0">Ninguém comentou ainda. Seja a primeira pessoa!</p>';
        onCount && onCount(list.filter(c => !c.hidden).length);
      };
      const load = () => call('GET', `/api/comments?post=${postId}`).then(r => {
        const same = JSON.stringify(r.comments) === JSON.stringify(list); list = r.comments; if (first) reveal(cid);
        if (!same || !box.childElementCount) draw();
        if (first && !one) box.scrollTop = box.scrollHeight; first = false;
      }).catch(ex => { if (!list) box.innerHTML = `<p class="rbp-hint">${esc(ex.message)}</p>`; });
      if (list) { reveal(cid); draw(); } else box.innerHTML = WAIT;
      const ready = load();
      const target = c => { // para quem vai a resposta (null: comentário novo). Numa resposta, o @ já entra no texto.
        const old = replyTo?.parentId ? `@${replyTo.handle} ` : ''; if (old && ta.value.startsWith(old)) ta.value = ta.value.slice(old.length);
        replyTo = c; toBox.hidden = !c; if (!c) return;
        toBox.querySelector('span').textContent = `Respondendo a ${c.name}`;
        if (c.parentId && c.handle && !c.mine) ta.value = `@${c.handle} ${ta.value}`;
      };
      d.addEventListener('click', async e => {
        if (e.target.closest('.rbf-who[data-user]')) { d.close(); return; } // o clique abre o perfil (atalho geral)
        if (e.target.closest('[data-cto-x]')) return target(null);
        const pick = e.target.closest('[data-at]'); if (pick) return putAt(pick.dataset.at);
        if (!list) return;
        const more = e.target.closest('[data-cmore]');
        if (more) { const c = find(more.dataset.cmore); flip(c); if (!isOpen(c) && replyTo && rootOf(replyTo) === c) target(null); return draw(); }
        const row = e.target.closest('[data-c]'), c = row && find(row.dataset.c); if (!c || c.hidden) return;
        if (e.target.closest('[data-clike]')) {
          if (!signedIn()) return needLogin();
          const on = !c.liked; c.liked = on; c.likes += on ? 1 : -1; draw();
          try { c.likes = (await call('PUT', '/api/comments', { commentId: c.id, on })).likes; draw(); } catch (ex) { c.liked = !on; c.likes += on ? -1 : 1; draw(); toast(ex.message); }
          return;
        }
        if (e.target.closest('[data-creply]')) { // o balão mostra as respostas e já deixa pronto para responder; de novo, fecha
          const has = !c.parentId && list.some(x => x.parentId === c.id);
          if (has && isOpen(c) && replyTo === c) { flip(c, false); target(null); return draw(); }
          if (has) { flip(c, true); draw(); }
          target(c); if (!has) ta.focus(); // com respostas para ler, o teclado não sobe por cima delas
          return;
        }
        if (e.target.closest('[data-cquote]')) return openQuote({ ...c, kind: 'comment' }, () => { c.reposts++; draw(); });
        if (e.target.closest('[data-cdots]')) {
          const had = row.querySelector('.rbf-menu'); closeMenus(); if (had) return;
          row.querySelector('.rbf-cm-top').insertAdjacentHTML('beforeend', `<div class="rbf-menu" role="menu"><button type="button" role="menuitem" data-cdel>Apagar comentário</button></div>`);
          return row.querySelector('[data-cdel]').focus();
        }
        if (e.target.closest('[data-cdel]')) {
          closeMenus(); const n = list.filter(x => x.parentId === c.id).length;
          if (!await window.rbPopup({ title: c.parentId ? 'Apagar esta resposta?' : 'Apagar este comentário?', text: n ? 'As respostas a ele também serão apagadas. Não dá para desfazer.' : 'Não dá para desfazer.', ok: 'Apagar', cancel: 'Cancelar' })) return;
          try { await call('DELETE', `/api/comments?id=${c.id}`); if (replyTo && (replyTo.id === c.id || replyTo.parentId === c.id)) target(null); list = list.filter(x => x.id !== c.id && x.parentId !== c.id); draw(); load(); } catch (ex) { toast(ex.message); }
        }
      });
      // Digitou @: sugere na hora quem já está na conversa e completa com a busca de leitores.
      const atNow = () => /(?:^|[^\w.@])@([a-z0-9._]{0,20})$/i.exec(ta.value.slice(0, ta.selectionStart))?.[1].toLowerCase();
      const showAt = people => { sug.hidden = !people.length; sug.innerHTML = people.slice(0, 4).map(p => `<button type="button" data-at="${esc(p.handle)}">${av(p, 'sm')}<span><b>${esc(p.name)}</b><small>@${esc(p.handle)}</small></span></button>`).join(''); };
      const putAt = h => { const at = ta.selectionStart, a = ta.value.slice(0, at).replace(/@[a-z0-9._]*$/i, `@${h} `); ta.value = a + ta.value.slice(at).replace(/^ /, ''); ta.focus(); ta.setSelectionRange(a.length, a.length); showAt([]); };
      ta.addEventListener('input', () => {
        const t = atNow(), run = ++asked; if (t === undefined) return showAt([]);
        const near = [...new Map((list || []).filter(c => c.handle && !c.mine && (c.handle.includes(t) || c.name.toLowerCase().includes(t))).map(c => [c.handle, c])).values()];
        showAt(near);
        if (t.length > 1) setTimeout(() => run === asked && call('GET', `/api/social?list=search&q=${encodeURIComponent(t)}`).then(r => { if (run === asked) showAt([...near, ...r.people.filter(p => !p.me && !near.some(n => n.handle === p.handle))]); }).catch(() => {}), 180);
      });
      d.addEventListener('keydown', e => { if (e.key === 'Escape' && !sug.hidden) { e.preventDefault(); showAt([]); } });
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        if (!signedIn()) return needLogin();
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        try {
          const { id } = await call('POST', '/api/comments', { postId, body: ta.value.trim(), parentId: replyTo?.id });
          asked++; showAt([]); target(null); ta.value = '';
          await load(); reveal(id); draw();
          box.querySelector(`[data-c="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
        finally { btn.disabled = false; }
      });
      return ready;
  }

  // ---------- Um post só, com os comentários embaixo (ao tocar numa notificação) ----------
  function openPost(id, cid) {
    window.rbOpenDialog('Post', `<div class="rbf-one">
      <div class="rbp-dlg-head"><h3>Post</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div data-post></div>
      <form class="rbf-one-cm" hidden><h4>Comentários</h4><div class="rbf-cm-list" data-list></div><p class="rbp-err" hidden></p>
        <div class="rbf-cm-form"><textarea name="body" maxlength="500" placeholder="Escreva um comentário…" aria-label="Escrever um comentário" required></textarea><button type="submit" class="gf-pill">Enviar</button></div></form></div>`, async d => {
      const f = d.querySelector('form'), L = makeList(d.querySelector('[data-post]'), () => `/api/posts?id=${id}`, () => 'Esse post não existe mais.');
      d.addEventListener('close', () => lists.delete(L));
      L.onComments = () => f.body.focus();
      const cur = () => { const p = L.posts[0]; return p?.kind === 'repost' ? L.refs.get(p.refId) : p; }; // no repost simples, os comentários são os do post original
      const had = notePosts.get(id); // já veio com as notificações: mostra na hora e atualiza por trás
      if (had) { L.posts = [had.post]; had.refs.forEach(r => L.refs.set(r.id, r)); L.ready = true; L.render(); }
      const fresh = L.load(true); if (!had) await fresh;
      d.addEventListener('close', () => L.posts[0] && notePosts.set(id, { post: L.posts[0], refs: [...L.refs.values()] }));
      const t = cur(); if (!t) return L.posts[0] && L.render();
      f.hidden = false;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const show = () => cid && setTimeout(() => { // dá tempo de ver o post antes de descer
        const c = d.querySelector(`[data-c="${cid}"]:not(.is-target)`); if (!c) return;
        c.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); c.classList.add('is-target');
      }, calm ? 0 : 350);
      const ready = comments(d, t.id, n => { const c = cur(); if (c && c.comments !== n) { c.comments = n; L.render(); } }, { cid, count: t.comments, one: true });
      show(); ready.then(show); // de novo se o comentário só chegou agora
    });
  }

  // ---------- Notificações (sininho do feed) ----------
  const bell = document.getElementById('rbfBell');
  const setBadge = n => { const b = bell?.querySelector('b'); if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } };
  // A lista carrega junto com o site e se atualiza a cada minuto e ao voltar para o app: a aba do sininho só mostra o que já está aqui.
  let notes = null, notesRun = null; const notePosts = new Map(); // id -> { post, refs } dos posts citados nas notificações
  const notesOpen = () => document.body.dataset.view === 'feed' && !$('rbfNotes').hidden;
  const loadNotes = () => notesRun ||= call('GET', '/api/notifications').then(d => { notes = d.items; setBadge(d.unread); warmPosts(); return notes; }).finally(() => { notesRun = null; });
  const refreshBell = () => { if (signedIn()) (notesOpen() ? showNotes() : loadNotes()).catch(() => {}); };
  window.rbLoadNotes = refreshBell; if (signedIn()) refreshBell();
  setInterval(() => document.visibilityState === 'visible' && refreshBell(), 60000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refreshBell());
  const asked = new Set(); // 'post:comentário' já pedidos: um comentário novo num post já guardado busca de novo
  function warmPosts() { // os posts das notificações com os comentários, num pedido só, para abrirem na hora
    const want = (notes || []).filter(n => n.open && !asked.has(`${n.open}:${n.cid || ''}`)), ids = [...new Set(want.map(n => n.open))].slice(0, 30); if (!ids.length) return;
    const keys = want.filter(n => ids.includes(n.open)).map(n => `${n.open}:${n.cid || ''}`); keys.forEach(k => asked.add(k));
    call('GET', `/api/posts?id=${ids.join(',')}`).then(r => {
      r.posts.forEach(post => notePosts.set(post.id, { post, refs: r.refs.filter(x => x.id === post.refId) }));
      Object.entries(r.comments).forEach(([id, list]) => cmSeen.set(Number(id), list));
    }).catch(() => keys.forEach(k => asked.delete(k)));
  }
  const snip = (s, n = 70) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const endsIn = day => { const n = Math.round((Date.parse(day) - Date.parse(new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }))) / 864e5); return n > 1 ? `acaba em ${n} dias` : n === 1 ? 'acaba amanhã' : 'acaba hoje'; };
  function noteText(n) {
    const who = `<b>${esc(n.name)}</b>`, what = n.title ? `<q>${esc(snip(n.title, 50))}</q>` : n.postBody ? `<q>${esc(snip(n.postBody, 50))}</q>` : '';
    return { follow_request: `${who} pediu para seguir você`, follow: `${who} começou a seguir você`, like: `${who} curtiu seu post ${what}`, repost: `${who} repostou seu post ${what}`,
      quote: `${who} repostou com comentário: <q>${esc(snip(n.text))}</q>`, comment: `${who} comentou: <q>${esc(snip(n.text))}</q>`,
      mention: `${who} mencionou você em um comentário: <q>${esc(snip(n.text, 40))}</q>`, reply: `${who} respondeu seu comentário: <q>${esc(snip(n.text, 40))}</q>`, comment_quote: `${who} repostou seu comentário: <q>${esc(snip(n.text, 40))}</q>`,
      comment_like: `${who} curtiu seu comentário <q>${esc(snip(n.text, 50))}</q>`,
      contact: `${who} mandou uma mensagem pelo Contato: <q>${esc(snip(n.text))}</q>`,
      club_ask: `${who} pediu para entrar no clube <b>${esc(n.clubName)}</b>`, club_in: `Seu pedido foi aceito: você está no clube ${who}`, club_poll: `${who} abriu uma enquete para escolher a próxima leitura`,
      club_reading: `${who} começou a ler ${what}`, club_place: `Você ficou em <b>${n.place}º lugar</b> na leitura de ${what} no ${who} e ganhou ${[0, 25, 15, 10][n.place]}% de XP a mais`, club_end: `${who}: a leitura de ${what} ${n.end && endsIn(n.end)}` }[n.type] || who;
  }
  // Hoje, últimas 24 horas (o que é de ontem) e o resto. Pedidos para seguir ficam no topo até serem respondidos.
  function noteGroups(list, now = new Date()) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), g = [['Pedidos para seguir', []], ['Pedidos para entrar no clube', []], ['Hoje', []], ['Últimas 24 horas', []], ['Anteriores', []]];
    for (const n of list) g[n.type === 'follow_request' ? 0 : n.type === 'club_ask' ? 1 : n.at >= day ? 2 : n.at > now - 864e5 ? 3 : 4][1].push(n);
    return g.filter(([, l]) => l.length);
  }
  // A aba do sininho, no lugar dos posts.
  let noteItems = [], drawn = null;
  function drawNotes() {
    const now = JSON.stringify(notes); if (now === drawn) return; drawn = now; noteItems = [];
    const row = n => { const i = noteItems.push(n) - 1, who = `${av(n, 'sm')}
        <span><p>${noteText(n)}</p><small>${ago(n.at)}</small></span>`; return ['follow_request', 'club_ask'].includes(n.type) ? `<div class="rbf-note is-ask${n.unread ? ' unread' : ''}" data-n="${i}"><button type="button" class="rbf-ask-who">${who}</button>
        <div class="rbf-ask-acts"><button type="button" class="rbf-btn primary sm" data-accept="1">Aceitar</button><button type="button" class="rbf-btn sm" data-accept="">Recusar</button></div></div>` : `<button type="button" class="rbf-note${n.unread ? ' unread' : ''}" data-n="${i}">${who}</button>`; };
    $('rbfNotesList').innerHTML = noteGroups(notes).map(([h, l]) => `<h4>${h}</h4>${l.map(row).join('')}`).join('')
      || '<p class="rbp-hint" style="text-align:center;padding:24px 0">Nada por aqui ainda. Quando alguém seguir, curtir, repostar ou comentar, aparece aqui.</p>';
  }
  async function showNotes() {
    if (notes) drawNotes(); else $('rbfNotesList').innerHTML = WAIT;
    try {
      await loadNotes(); if (!notesOpen()) return;
      drawNotes(); pushNudge();
      if (notes.some(n => n.unread)) call('PUT', '/api/notifications').then(() => setBadge(0)).catch(() => {});
    } catch (ex) { if (!notes) $('rbfNotesList').innerHTML = `<p class="rbp-hint">${esc(ex.message)}</p>`; }
  }
  $('rbfNotes').addEventListener('click', async e => {
    const el = e.target.closest('[data-n]'); if (!el) return;
    const n = noteItems[+el.dataset.n], b = e.target.closest('[data-accept]');
    if (b) {
      const acts = b.parentElement, yes = b.dataset.accept === '1'; acts.querySelectorAll('button').forEach(x => { x.disabled = true; });
      try { await (n.club ? call('PUT', '/api/clubs', { id: n.club, user: n.user, act: yes ? 'approve' : 'refuse' }) : call('PUT', '/api/follows', { handle: n.handle, accept: yes })); acts.innerHTML = `<small>${yes ? 'Pedido aceito' : 'Pedido recusado'}</small>`; notes = notes.filter(x => !(x.type === n.type && x.handle === n.handle && x.club === n.club)); window.rbRefreshCounts?.(); }
      catch (ex) { toast(ex.message); acts.querySelectorAll('button').forEach(x => { x.disabled = false; }); }
      return;
    }
    if (e.target.closest('.rbf-ask-acts')) return;
    if (n.club && n.type !== 'club_ask') window.rbOpenClub(n.club); else if (n.open) openPost(n.open, n.cid); else if (n.handle) openUser(n.handle, n);
  });

  // ---------- Notificação no celular (Web Push; servidor em functions/_push.js, texto montado no sw.js) ----------
  // No app Android o WebView não recebe push: lá a opção explica que é pelo navegador do celular.
  const pushOk = () => !document.body.classList.contains('is-app') && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushSub = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
  const keepLang = () => window.caches?.open('rb-pref').then(c => c.put('/lang', new Response(window.rbLang || 'pt-BR'))).catch(() => {}); // o sw.js escreve no idioma do site
  const PUSH_MSG = {
    app: 'No app, as notificações ainda não chegam no celular. Para receber, abra o RetroBook no navegador do celular e ative aqui.',
    ios: 'No iPhone, adicione o RetroBook à Tela de Início (no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início). Abra pelo ícone e ative aqui.',
    none: 'Este navegador não recebe notificações. Abra o RetroBook no Chrome para ativar.',
    denied: 'As notificações estão bloqueadas para o RetroBook neste navegador. Libere nas configurações do navegador e volte aqui.',
    on: 'Ativadas neste aparelho. Você recebe um aviso quando alguém curte, comenta, responde, menciona, reposta ou segue você.',
    off: 'Receba um aviso no celular quando alguém curtir, comentar, responder, mencionar, repostar ou seguir você, mesmo com o RetroBook fechado.',
  };
  window.rbPush = {
    async state() { // app, ios (iPhone fora da Tela de Início), none, denied, on ou off
      if (document.body.classList.contains('is-app')) return 'app';
      if (!pushOk()) return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : 'none';
      if (Notification.permission === 'denied') return 'denied';
      return Notification.permission === 'granted' && await pushSub().catch(() => null) ? 'on' : 'off';
    },
    async on() { // só depois de um toque: é aí que o navegador pergunta se pode
      if (await Notification.requestPermission() !== 'granted') throw new Error('As notificações ficaram bloqueadas. Libere nas configurações do navegador para este site.');
      const reg = await navigator.serviceWorker.ready, { key } = await call('GET', '/api/push');
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
      await call('POST', '/api/push', { endpoint: sub.endpoint }); keepLang();
    },
    async off() { const sub = await pushSub(); if (sub) { await call('DELETE', '/api/push', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } },
    async draw(box) { // Configurações > Conta
      const s = await this.state();
      box.innerHTML = `${['on', 'off'].includes(s) ? `<div class="rbp-row-btns"><button type="button" data-push-act>${s === 'on' ? 'Desativar' : 'Ativar notificações'}</button></div>` : ''}<p class="rbp-hint">${PUSH_MSG[s]}</p><p class="rbp-err" hidden></p>`;
      box.querySelector('[data-push-act]')?.addEventListener('click', async e => {
        e.currentTarget.disabled = true; let err = '';
        try { await (s === 'on' ? this.off() : this.on()); } catch (ex) { err = ex.message; }
        await this.draw(box); if (err) { const p = box.querySelector('.rbp-err'); p.textContent = err; p.hidden = false; }
      });
    },
  };
  if (pushOk() && Notification.permission === 'granted') keepLang();
  // No sininho, uma vez: pergunta se quer receber no celular. "Agora não" não pergunta de novo neste aparelho.
  async function pushNudge() {
    const el = $('rbfNotesList'); let no = ''; try { no = localStorage.getItem('rb_push_nao'); } catch {}
    if (no || el.querySelector('.rbf-push') || await window.rbPush.state() !== 'off') return;
    el.insertAdjacentHTML('afterbegin', `<div class="rbf-note is-ask rbf-push"><p>Receber estas notificações no celular, mesmo com o RetroBook fechado?</p>
      <div class="rbf-ask-acts"><button type="button" class="rbf-btn primary sm" data-push-yes>Ativar</button><button type="button" class="rbf-btn sm" data-push-no>Agora não</button></div></div>`);
  }
  $('rbfNotes').addEventListener('click', async e => {
    const yes = e.target.closest('[data-push-yes]'), box = e.target.closest('.rbf-push'); if (!box || !(yes || e.target.closest('[data-push-no]'))) return;
    if (!yes) { try { localStorage.setItem('rb_push_nao', '1'); } catch {} return box.remove(); }
    yes.disabled = true;
    try { await window.rbPush.on(); box.remove(); toast('Pronto! As notificações vão chegar neste celular.'); } catch (ex) { toast(ex.message); yes.disabled = false; }
  });
  // Tocou na notificação do celular: abre o sininho (pelo endereço /feed#notificacoes ou, com o site já aberto, pela mensagem do sw.js).
  const openBell = () => { if (!signedIn() || !bell) return; if (document.body.dataset.view !== 'feed') document.querySelector('.app-nav-item[data-view="feed"], .mtb-btn[data-view="feed"]')?.click(); if (tab !== 'notes') bell.click(); };
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.rb === 'notificacoes') openBell(); });
  if (location.hash === '#notificacoes') { // espera a conta carregar (até 10 s)
    history.replaceState(history.state, '', location.pathname + location.search);
    let n = 0; const t = setInterval(() => { if (signedIn() || ++n > 40) { clearInterval(t); openBell(); } }, 250);
  }

  // ---------- Seguir e cartão da pessoa ----------
  async function follow(handle, on) {
    try { const d = await call('PUT', '/api/follows', { handle, on }); window.rbPeopleStale?.(); toast(on ? d.user.followed ? `Agora você segue @${handle}` : `Pedido enviado para @${handle}` : d.canceled ? 'Pedido cancelado' : `Você deixou de seguir @${handle}`); reloadAll(); loadRings(); return d.user; }
    catch (ex) { toast(ex.message); return null; }
  }
  window.rbFollow = follow;
  const openUser = (handle, seed) => window.rbOpenProfileOf(handle, seed);
  // Nome e foto que já estão ao lado do que foi tocado: o perfil abre na hora com eles.
  const seedOf = w => { const box = w.closest('.rbf-head, .rbf-cm') || w; return { name: box.querySelector('.rbf-name')?.textContent || w.dataset.name, avatar: box.querySelector('.rbf-who img')?.getAttribute('src') }; };
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-follow]'); if (f) { f.disabled = true; follow(f.dataset.follow, true); return; }
    const w = e.target.closest('.rbf-who[data-user]'); if (w && 'story' in w.dataset) openStoryFrom(w); else if (w?.dataset.user) openUser(w.dataset.user, seedOf(w));
  });
  async function openStoryFrom(w) {
    if ('mine' in w.dataset && window.rbOpenMyStory()) return;
    const handle = w.dataset.user; if (!handle) return;
    w.disabled = true; // dois toques não abrem dois stories
    try {
      const lib = await call('GET', `/api/library?handle=${encodeURIComponent(handle)}`), titles = w.dataset.story.split('\n'), now = lib.books.filter(x => x.status === 'reading' && titles.includes(x.title));
      if (!now.length && !lib.stories?.length) return openUser(handle, seedOf(w)); // terminou ou largou o livro depois que o feed carregou
      window.rbOpenStoryOf({ name: w.dataset.name, handle, avatar: w.querySelector('img')?.getAttribute('src'), updatedAt: lib.updatedAt, theme: lib.theme }, now, lib.dayPages, lib.stories);
    } catch (ex) { toast(ex.message); } finally { w.disabled = false; }
  }

  // ---------- Feed: Para você / Seguindo ----------
  let tab = sessionStorage.getItem('rb_feed_tab') || 'foryou';
  const genres = () => (window.rbTopGenres ? window.rbTopGenres() : []).slice(0, 6).join(',');
  // Uma lista para cada aba: trocar de aba mostra o que já está carregado. Só recarrega ao tocar na aba aberta ou no ícone do Feed.
  const feeds = {
    foryou: makeList($('rbfFeed'), last => `/api/posts?tab=foryou&genres=${encodeURIComponent(genres())}${last ? `&exclude=${feeds.foryou.posts.map(p => p.id).join(',')}` : ''}`,
      () => 'Ainda não há posts de outros leitores. Volte mais tarde!'),
    following: makeList($('rbfFollowing'), last => `/api/posts?tab=following${last ? `&before=${last}` : ''}`,
      () => 'Aqui aparecem os seus posts e os de quem você segue, do mais novo para o mais antigo. Siga leitores na aba Para você.'),
  };
  if (!feeds[tab]) tab = 'foryou';
  feeds.notes = { el: $('rbfNotes'), load: showNotes }; // sem "ready": entrar na aba sempre confere se chegou algo novo. Ao recarregar a página, o Feed volta nos posts
  // A pessoa pediu para atualizar: os posts descem um pouco, a bolinha gira nesse espaço e, quando os novos entram, tudo volta.
  const paintBusy = () => $('rbfTabs').classList.toggle('is-busy', Boolean(feeds[tab].busy));
  async function refreshFeed() {
    const L = feeds[tab]; if (L.busy) return;
    L.busy = true; paintBusy();
    await Promise.all([L.load(true), new Promise(r => setTimeout(r, 700))]); // no mínimo 0,7 s, para não piscar com internet rápida
    L.busy = false; paintBusy();
  }
  // Tocar no ícone do Feed quando já está nele: volta ao topo e atualiza (no Para você, embaralha de novo).
  document.addEventListener('click', e => {
    if (!e.target.closest('.mtb-btn[data-view="feed"], .app-nav-item[data-view="feed"]') || document.body.dataset.view !== 'feed') return;
    scrollTo({ top: 0, behavior: 'smooth' }); refreshFeed(); loadRings();
  }, true);
  function paintTabs() {
    document.querySelectorAll('#rbfTabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
    for (const k in feeds) feeds[k].el.hidden = k !== tab;
    paintBusy();
  }
  $('rbfTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    if (b === bell && !signedIn()) return needLogin();
    if (b === bell) window.rbNotesTab?.('you'); // entrar pelo sininho sempre mostra primeiro as suas
    const again = b.dataset.tab === tab; if (tab === 'notes' && !again) notes = notes?.map(n => ({ ...n, unread: false })) || null; // saiu das notificações: já foram vistas
    tab = b.dataset.tab; if (tab !== 'notes') sessionStorage.setItem('rb_feed_tab', tab); paintTabs();
    const up = (again && tab !== 'notes' ? $('rbfCompose') : feeds[tab].el).getBoundingClientRect().top - $('rbfTabs').getBoundingClientRect().bottom - 14;
    if (up < 0) scrollBy({ top: up, behavior: again ? 'smooth' : 'auto' }); // no meio da lista: volta ao começo dela (ao atualizar, até as abas, onde a bolinha aparece)
    if (again) refreshFeed(); else if (!feeds[tab].ready) feeds[tab].load(true); // tocar de novo na aba atualiza (no Para você, embaralha)
  });

  // Rodinhas: a sua leitura atual e a de quem você segue.
  let rings = [], ringsAt = Date.now(), ownStories = [];
  const onAir = list => (list || []).filter(s => Date.now() - s.createdAt < 864e5); // saem do ar em 24 horas, mesmo com a página aberta
  window.rbMyStories = () => onAir(ownStories);
  async function loadRings() {
    if (!signedIn()) return;
    ringsAt = Date.now();
    const had = window.rbMyStories().length;
    try { const r = await call('GET', '/api/posts?tab=rings'); rings = r.posts; ownStories = r.mine || []; } catch { rings = []; }
    renderRings();
    if (!had !== !window.rbMyStories().length && document.body.dataset.view === 'books') window.rbRenderProfile?.(); // o círculo na foto do próprio perfil
  }
  const myReads = () => (window.rbMyBooks ? window.rbMyBooks() : []).filter(b => b.status === 'reading'); // deste aparelho ou, sem CSV aqui, a da conta
  // O seu story (bolinha do feed, foto do perfil e foto dos seus posts). Devolve false se não há leitura em andamento nem story no ar.
  window.rbOpenMyStory = () => { const now = myReads(), some = now.length + window.rbMyStories().length > 0; if (some) openStories(myStory(now)); return some; };
  function renderRings() {
    const me = window.rbMe, now = myReads()[0], mine = window.rbMyStories().length; // sem leitura em andamento, o círculo de quem tem story fica cheio
    $('rbfRings').innerHTML = (me ? `<div class="rbf-ring-me"><button type="button" class="rbf-ring" data-ring-me aria-label="Ver o seu story"><span class="r${now || mine ? '' : ' off'}" style="--p:${now ? now.pct ?? 0 : 100}">${av({ name: me.name, handle: me.handle, avatar: me.avatar })}</span><span class="n">Seu story</span></button><button type="button" class="rbf-ring-add" data-ring-add aria-label="Publicar no story"><span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg></span></button></div>` : '')
      + rings.map((p, i) => `<button type="button" class="rbf-ring" data-ring="${i}" title="${esc(p.name)}"><span class="r" style="--p:${p.title ? p.pct ?? 0 : 100}">${av(p)}</span><span class="n">${esc(p.name.split(' ')[0])}</span></button>`).join('');
  }
  $('rbfRings').addEventListener('click', e => {
    if (e.target.closest('[data-ring-me]')) {
      if (!window.rbOpenMyStory()) openNewStory();
      return;
    }
    if (e.target.closest('[data-ring-add]')) return openNewStory();
    const r = e.target.closest('[data-ring]'); if (!r) return;
    openStories(rings[Number(r.dataset.ring)]);
  });

  // Os stories da própria pessoa, montados com o que já está no aparelho: os livros "lendo" e as páginas de cada dia desta semana.
  const myStory = books => ({ mine: true, ...storyOf({ ...(window.rbMe || { name: 'Você' }), theme: { accent: localStorage.getItem('rb_accent'), palette: localStorage.getItem('rb_palette') } }, books, window.rbReadingLog ? window.rbReadingLog().dayPages : {}, ownStories) });
  // Foto do perfil de outra pessoa: o mesmo story da bolinha, mesmo sem seguir.
  window.rbOpenStoryOf = (person, books, dayPages, stories) => openStories(storyOf(person, books, dayPages, stories));
  function storyOf(who, books, week, stories) {
    const d = new Date(), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);
    const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    return { name: who.name || who.handle, handle: who.handle, avatar: who.avatar, theme: who.theme, createdAt: who.updatedAt, books: books.map(b => {
        const pages = Number(b.pages) || 0, cur = Number(b.currentPage) || 0;
        return { title: b.title, author: b.author, cover: b.coverUrl, pct: b.pct ?? (pages ? Math.round(cur / pages * 100) : 0), body: pages ? `Página ${cur} de ${pages}` : '' };
      }),
      stories, week, weekStart: iso(mon) };
  }

  // Stories de uma pessoa: primeiro as citações e comentários das últimas 24 horas, do mais antigo para o mais novo; depois, o que fica sempre: cada livro que ela está lendo, um por tela (porcentagem e página sobem de 0 até o valor de agora);
  // por último, páginas lidas em cada dia desta semana, de segunda a domingo, com o dia em que ela mais leu em destaque. Zera toda segunda.
  // Tudo vem da estante e dos dias de leitura dela: mudam sozinhos quando ela atualiza o progresso.
  const STORY_MS = 8000;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el, to, ms = 1400) {
    if (!el) return;
    if (still()) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const tick = now => { const k = Math.min(1, (now - t0) / ms); el.textContent = fmt(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    el.textContent = '0'; requestAnimationFrame(tick);
  }
  function weekRows(p) {
    const key = d => d.toISOString().slice(0, 10), mon = p.weekStart ? new Date(`${p.weekStart}T12:00:00Z`) : (() => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d; })();
    return ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((l, i) => { const d = new Date(mon); d.setUTCDate(mon.getUTCDate() + i); return { l, n: Number(p.week?.[key(d)]) || 0 }; });
  }
  const DAY_NAMES = { Seg: 'segunda', Ter: 'terça', Qua: 'quarta', Qui: 'quinta', Sex: 'sexta', 'Sáb': 'sábado', Dom: 'domingo' };
  function openStories(p) {
    const books = (p.books || [p]).slice(0, 10).map(b => ({ ...b, pct: Math.max(0, Math.min(100, Number(b.pct) || 0)), at: /Página (\d+) de (\d+)/i.exec(b.body || '') })); // p.books falta em quem só tem o post de leitura
    const says = onAir(p.stories), slides = [...says, ...books]; if (!slides.length) return loadRings(); // saiu do ar com a página aberta
    const week = weekRows(p), total = week.reduce((s, w) => s + w.n, 0), max = Math.max(...week.map(w => w.n)), best = max > 0 ? week.find(w => w.n === max) : null;
    const top = (sub, tag) => `<div class="rbf-st-top"><${p.handle ? 'button type="button" data-st-user' : 'div'} class="rbf-st-who"><b>${esc(p.name)}</b><small>${sub}</small></${p.handle ? 'button' : 'div'}>${tag || ''}<button type="button" class="rbf-st-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    const box = window.rbOpenDialog(`Stories de ${p.name}`, `<div class="rbf-st">
      <div class="rbf-st-bg" aria-hidden="true">${slides.map((b, i) => b.cover ? `<img src="${esc(b.cover)}" data-bg="${i}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '').join('')}</div>
      <div class="rbf-st-bars" aria-hidden="true">${'<span><i></i></span>'.repeat(slides.length + (books.length ? 1 : 0))}</div>
      ${says.map(s => `<div class="rbf-st-in rbf-st-say" data-st hidden>
        ${top(saidAt(s, p.mine))}
        <div class="rbf-st-cover">${cover(s)}</div>
        <blockquote class="${s.body.length > 260 ? 's' : s.body.length > 110 ? 'm' : ''}" data-no-i18n>${s.kind === 'citation' ? `“${esc(s.body.replace(/^["“”]+|["“”]+$/g, ''))}”` : esc(s.body)}</blockquote>
        <p class="rbf-st-au"><b data-no-i18n>${esc(s.title)}</b>${s.author ? `<br><span data-no-i18n>${esc(s.author)}</span>` : ''}${s.page ? `<br><span>página ${fmt(s.page)}</span>` : ''}</p>
        ${p.mine ? `<button type="button" class="rbf-st-save" data-st-del="${s.id}">Apagar</button>` : '<button type="button" class="rbf-st-save" data-save-book>＋ Quero ler</button>'}
      </div>`).join('')}${books.map(b => `<div class="rbf-st-in" data-st hidden>
        ${top(p.mine ? 'sua leitura atual' : `está lendo • ${ago(p.createdAt)}`)}
        <div class="rbf-st-cover">${cover(b)}</div>
        <h3>${esc(b.title)}</h3>${b.author ? `<p class="rbf-st-au">${esc(b.author)}</p>` : ''}
        <div class="rbf-st-ring" style="--p:0">${av(p)}</div>
        <p class="rbf-st-pct"><span data-count="${b.pct}">0</span>% <span>lido</span></p>
        ${b.at ? `<p class="rbf-st-pg">página <b data-count="${Number(b.at[1])}">0</b> de ${fmt(b.at[2])}</p>` : (b.body ? `<p class="rbf-st-pg">${esc(b.body)}</p>` : '')}
        ${p.mine ? '' : '<button type="button" class="rbf-st-save" data-save-book>＋ Quero ler</button>'}
      </div>`).join('')}
      ${books.length ? `<div class="rbf-st-in rbf-st-wk" data-st hidden>
        ${top('páginas lidas esta semana')}
        <p class="rbf-st-wk-total"><b data-count="${total}">0</b><span>${total === 1 ? 'página' : 'páginas'} desde segunda</span></p>
        <div class="rbf-st-week">${week.map(w => `<div class="${best === w ? 'best' : ''}"><b>${w.n ? fmt(w.n) : ''}</b><span class="bar"><i style="--h:${max ? Math.max(4, Math.round(w.n / max * 100)) : 4}%"></i></span><span>${w.l}</span></div>`).join('')}</div>
        <p class="rbf-st-wk-best">${best ? `Dia em que mais leu: <b>${DAY_NAMES[best.l]}</b>, com ${fmt(best.n)} ${best.n === 1 ? 'página' : 'páginas'}` : 'Ainda sem páginas registradas esta semana'}</p>
      </div>` : ''}
      <button type="button" class="rbf-st-nav prev" data-st-nav="-1" aria-label="Story anterior"></button>
      <button type="button" class="rbf-st-nav next" data-st-nav="1" aria-label="Próximo story"></button>
    </div>`, d => {
      d.classList.add('rbf-st-dlg'); d.tabIndex = -1; d.querySelectorAll('[data-save-book]').forEach((btn, i) => window.rbPaintWant?.(btn, slides[i]));
      for (const k of ['accent', 'palette']) if (p.theme?.[k]) d.dataset[k] = p.theme[k]; // as cores de quem é o story
      const views = d.querySelectorAll('[data-st]'), bars = d.querySelectorAll('.rbf-st-bars i'), bgs = d.querySelectorAll('[data-bg]');
      let at = -1, anim = null;
      const show = i => {
        if (i < 0) i = 0;
        if (i >= views.length) return d.open && d.close();
        at = i; anim?.cancel();
        views.forEach((v, k) => { v.hidden = k !== i; });
        bgs.forEach(g => { g.hidden = Number(g.dataset.bg) !== Math.min(i, slides.length - 1); }); // a semana fica com o fundo do último livro
        bars.forEach((b, k) => { b.getAnimations().forEach(a => a.cancel()); b.style.width = k < i ? '100%' : '0%'; });
        anim = bars[i].animate([{ width: '0%' }, { width: '100%' }], { duration: STORY_MS + (says[i]?.body.length || 0) * 35, easing: 'linear', fill: 'forwards' });
        anim.onfinish = () => show(at + 1);
        const v = views[i];
        v.querySelectorAll('[data-count]').forEach(el => countUp(el, Number(el.dataset.count)));
        const say = v.querySelector('blockquote'); if (say) { say.classList.toggle('rola', say.scrollHeight > say.clientHeight + 1); return; }
        if (i < slides.length) { // o anel laranja enche junto com a porcentagem
          const ring = v.querySelector('.rbf-st-ring'), { pct } = slides[i];
          if (still()) ring.style.setProperty('--p', pct);
          else { const t0 = performance.now(); const tick = now => { const k = Math.min(1, (now - t0) / 1400); ring.style.setProperty('--p', (pct * (1 - (1 - k) ** 3)).toFixed(1)); if (k < 1 && ring.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
        } else v.querySelectorAll('.rbf-st-week i').forEach((el, k) => { el.style.height = '0%'; requestAnimationFrame(() => setTimeout(() => { el.style.height = el.style.getPropertyValue('--h'); }, 60 + k * 70)); });
      };
      d.addEventListener('click', e => {
        if (e.target.closest('[data-save-book]')) { const { title, author, cover } = slides[at]; d.close(); window.rbSaveBook && window.rbSaveBook({ title, author, cover }); return; }
        const del = e.target.closest('[data-st-del]'); if (del) { d.close(); removeStory(Number(del.dataset.stDel)); return; }
        if (e.target.closest('[data-st-user]')) { // nome no topo: abre o perfil da pessoa (se já está nele, só fecha o story)
          d.close(); if (decodeURIComponent(location.pathname).toLowerCase() !== `/@${p.handle.toLowerCase()}`) openUser(p.handle, { name: p.name, avatar: p.avatar }); return;
        }
        const nav = e.target.closest('[data-st-nav]'); if (nav) show(at + Number(nav.dataset.stNav));
      });
      d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
      const clock = setInterval(() => says.forEach((s, i) => { const el = views[i].querySelector('.rbf-st-who small'), t = saidAt(s, p.mine); if (el.dataset.t !== t) { el.dataset.t = t; el.textContent = t; } }), 1000); // o tempo de postado anda com o story aberto
      d.addEventListener('close', () => { anim?.cancel(); clearInterval(clock); });
      show(0);
    });
    box.focus(); // sem isso o navegador foca o nome no topo e desenha um contorno nele
  }

  // Publicar no story: citação ou comentário sobre um livro, no ar por 24 horas.
  const units = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const since = ms => { const s = Math.max(0, Math.floor((Date.now() - ms) / 1000)); return s < 5 ? 'agora' : s < 60 ? units(s, 'segundo', 'segundos') : s < 3600 ? units(Math.floor(s / 60), 'minuto', 'minutos') : units(Math.floor(s / 3600), 'hora', 'horas'); };
  const saidAt = (s, mine) => `${mine ? '' : s.kind === 'citation' ? 'citou um livro • ' : 'falou sobre um livro • '}${since(s.createdAt)}`;
  function openNewStory() {
    if (!signedIn()) return needLogin();
    window.rbOpenDialog('Publicar no story', `<form class="rbp-bked rbp-reg">
      <div class="rbp-dlg-head"><h3>Publicar no story</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="rbf-st-new"><button type="button" data-kind="cite">${$('rbfCite').innerHTML}<b>Citação</b></button><button type="button" data-kind="talk">${$('rbfTalk').innerHTML}<b>Falar sobre um livro</b></button></div>
      <p class="rbp-hint">Fica no ar por 24 horas.</p></form>`, d => d.addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (b) { d.close(); openBookPost(b.dataset.kind === 'cite', true); } }));
  }
  async function removeStory(id) {
    if (!await window.rbPopup({ title: 'Apagar este story?', text: 'Não dá para desfazer.', ok: 'Apagar', cancel: 'Cancelar' })) return;
    try { await call('DELETE', `/api/stories?id=${id}`); toast('Story apagado'); } catch (ex) { toast(ex.message); }
    loadRings();
  }

  // Escrever um post de texto.
  const compose = $('rbfCompose');
  compose.addEventListener('submit', async e => {
    e.preventDefault();
    const text = compose.body.value.trim(); if (!text) return compose.body.focus();
    const btn = compose.querySelector('[type="submit"]'); btn.disabled = true;
    if (await window.rbPost({ kind: 'text', body: text })) compose.body.value = '';
    btn.disabled = false;
  });

  // Os seus livros que batem com o que foi digitado (título, autor ou ISBN, em qualquer ordem): primeiro os certos, depois os parecidos (uma letra de diferença).
  // sure: algum bate de verdade, então ainda não precisa procurar fora da estante.
  const flat = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function matchOwn(typed, books) {
    const words = flat(typed).split(/[^a-z0-9]+/).filter(Boolean), code = window.rbIsbn13(typed), sure = [], close = [];
    const near = (a, w) => { // letra trocada, sobrando ou faltando; número tem de ser igual
      if (a.length < 4 || /\d/.test(a)) return false;
      let i = 0; while (i < a.length && a[i] === w[i]) i++;
      return [[1, 1], [1, 0], [0, 1]].some(([x, y]) => w.slice(i + y).startsWith(a.slice(i + x)));
    };
    for (const b of books) {
      const text = flat(`${b.title} ${b.author}`), parts = text.split(/[^a-z0-9]+/);
      if ((code && window.rbIsbn13(b.isbn) === code) || words.every(a => text.includes(a))) sure.push(b);
      else if (words.every(a => text.includes(a) || parts.some(w => near(a, w)))) close.push(b);
    }
    return { own: [...sure, ...close], sure: sure.length > 0 };
  }
  // Citação ou post sobre um livro: escolhe o livro (da estante ou buscando), escreve, informa a página se quiser e publica.
  function openBookPost(cite, story) { // story: vai para o story de 24 horas em vez do feed
    if (!signedIn()) return needLogin();
    const all = window.rbMyBooks ? window.rbMyBooks() : [], reading = b => b.status === 'reading'; // o que está lendo primeiro, depois os lidos do mais recente ao mais antigo
    const mine = [...all.filter(reading), ...window.rbByRecent(all.filter(b => !reading(b)))].map(b => ({ title: b.title, author: b.author || '', cover: b.coverUrl || '', genre: b.genre || '', pages: b.pages || 0, isbn: b.isbn || '' }));
    const name = story && cite ? 'Citação no story' : story ? 'Falar sobre um livro no story' : cite ? 'Postar citação' : 'Falar sobre um livro';
    let list = [], picked = null, timer;
    window.rbOpenDialog(name, `<form class="rbp-bked rbp-reg">
      <div class="rbp-dlg-head"><h3>${name}</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div data-step="pick"><label class="rbp-reg-l"><span class="rbp-flabel">De qual livro?</span><span class="rbp-input"><input name="q" type="search" placeholder="Digite o nome do livro" autocomplete="off"></span></label>
        <div class="rbp-reg-res" data-res></div></div>
      <div data-step="write" hidden><button type="button" class="rbf-cite-book" data-back></button>
        <label class="rbp-reg-l"><span class="rbp-flabel">${cite ? 'Citação' : 'O que você quer dizer?'}</span><textarea name="body" maxlength="${story ? 500 : 1000}" placeholder="${cite ? 'Digite o trecho como está no livro' : 'Fale o que quiser sobre esse livro'}"></textarea></label>
        <label class="rbp-reg-l rbf-cite-pg"><span class="rbp-flabel">Página (opcional)</span><span class="rbp-input"><input name="page" type="number" inputmode="numeric" min="1" max="20000" step="1"></span></label>${story ? '<p class="rbp-hint">Fica no ar por 24 horas.</p>' : ''}</div>
      <div class="actions" data-step="write" hidden><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Publicar</button></div></form>`, d => {
      const f = d.querySelector('form'), res = d.querySelector('[data-res]'), q = f.elements.q;
      if (!cite && !story) f.elements.body.value = compose.body.value; // o que já estava escrito no compositor vai junto
      const step = n => d.querySelectorAll('[data-step]').forEach(x => { x.hidden = x.dataset.step !== n; });
      const draw = note => { res.innerHTML = list.map((b, i) => `<button type="button" class="rbp-reg-item" data-i="${i}">${cover(b, 44)}<span><strong>${esc(b.title)}</strong><small>${esc(b.author)}</small></span></button>`).join('') + (note ? `<p class="rbp-hint">${note}</p>` : ''); };
      // Enquanto o texto bate com um livro seu, mostra só os seus (e o botão para procurar fora); quando deixa de bater, procura fora sozinho.
      const search = out => {
        clearTimeout(timer); const t = q.value.trim(), { own, sure } = matchOwn(t, mine);
        list = own;
        if (t.length < 3) return draw(own.length ? '' : 'Digite o nome do livro para buscar.');
        if (sure && !out) { draw(); res.insertAdjacentHTML('beforeend', '<button type="button" class="rbf-vermais" data-out>Buscar outros livros</button>'); return; }
        draw('Buscando outros livros…');
        timer = setTimeout(async () => {
          const found = await window.rbLookupIsbn(t).then(r => r || window.rbSearchBooks(t)).catch(() => []); // null: não é ISBN
          if (q.value.trim() !== t || !d.open) return;
          const has = new Set(own.map(b => flat(b.title)));
          list = [...own, ...found.filter(b => !has.has(flat(b.title))).map(b => ({ title: b.title, author: b.author || '', cover: b.coverUrl || '', genre: b.genre || '', pages: b.pages || 0 }))];
          draw(list.length ? '' : 'Nenhum livro encontrado. Tente outro título.');
        }, out ? 0 : 450);
      };
      q.addEventListener('input', () => search()); search();
      d.addEventListener('click', e => {
        if (e.target.closest('[data-back]')) { step('pick'); q.focus(); return; }
        if (e.target.closest('[data-out]')) return search(true);
        const it = e.target.closest('[data-i]'); if (!it) return;
        picked = list[+it.dataset.i];
        d.querySelector('[data-back]').innerHTML = `${cover(picked, 44)}<span><strong>${esc(picked.title)}</strong><small>${esc(picked.author)}</small></span><em>Trocar</em>`;
        step('write'); f.elements.body.focus();
      });
      f.addEventListener('submit', async e => {
        e.preventDefault(); if (!picked) return;
        const text = f.elements.body.value.trim(); if (!text) return f.elements.body.focus();
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        const post = { kind: cite ? 'citation' : 'text', title: picked.title, author: picked.author, cover: picked.cover, genre: picked.genre, body: text, page: Number(f.elements.page.value) || null };
        if (story) {
          try { await call('POST', '/api/stories', post); d.close(); toast('Publicado no story'); await loadRings(); scrollTo({ top: 0, behavior: 'smooth' }); } catch (ex) { toast(ex.message); }
        } else if (await window.rbPost(post)) { if (!cite) compose.body.value = ''; d.close(); }
        btn.disabled = false;
      });
    });
  }
  $('rbfCite').addEventListener('click', () => openBookPost(true));
  $('rbfTalk').addEventListener('click', () => openBookPost(false));

  // Usado pelo Perfil (resenha, progresso), Livros e Estúdio para publicar.
  window.rbPost = async payload => {
    if (!signedIn()) { needLogin(); return false; }
    try {
      if (payload.sticker) {
        const s = payload.sticker, q = new URLSearchParams({ title: s.title, author: s.author, cover: s.cover, genre: s.genre, ...(s.pct != null && { pct: s.pct }) });
        const r = await fetch(`/api/posts?${q}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': s.blob.type }, body: s.blob });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Não foi possível publicar.');
      } else await call('POST', '/api/posts', payload);
      toast('Publicado no feed');
      tab = 'following'; sessionStorage.setItem('rb_feed_tab', tab); paintTabs(); reloadAll(); loadRings();
      return true;
    } catch (e) { toast(e.message); return false; }
  };

  // Aba "Republicados" do Perfil.
  window.rbMountReposts = (el, handle) => { // handle: perfil de outra pessoa
    if (handle && !signedIn()) { el.innerHTML = '<div class="rbf-card rbf-empty">Entre com o Google para ver os republicados.</div>'; return; }
    const L = makeList(el, last => `/api/posts?tab=reposts${handle ? `&handle=${encodeURIComponent(handle)}` : ''}${last ? `&before=${last}` : ''}`,
      () => handle ? 'Nada republicado ainda.' : 'Você ainda não repostou nada. Os reposts e reposts com comentário que você fizer no feed aparecem aqui.');
    L.load(true);
  };

  window.rbMountMine = (el, handle) => {
    if (handle && !signedIn()) { el.innerHTML = '<div class="rbf-card rbf-empty">Entre com o Google para ver as postagens.</div>'; return; }
    const L = makeList(el, last => `/api/posts?tab=mine${handle ? `&handle=${encodeURIComponent(handle)}` : ''}${last ? `&before=${last}` : ''}`,
      () => handle ? 'Nenhuma postagem ainda.' : 'Você ainda não postou nada. O que você publicar no feed aparece aqui.');
    L.load(true);
  };

  window.rbFeedShow = () => { if (tab === 'notes') showNotes(); if (Date.now() - ringsAt > 60000) loadRings(); renderRings(); $('rbfComposeAv').innerHTML = window.rbMe ? av({ name: window.rbMe.name, handle: window.rbMe.handle, avatar: window.rbMe.avatar }) : ''; };
  window.rbFeedRefreshRail = window.rbFeedShow;
  setTimeout(() => window.rbOpenFromUrl(), 0); // a página abriu num link de perfil: /@usuario (ou o antigo ?u=usuario)
  window.rbOnLogin = () => { paintTabs(); window.rbFeedShow(); loadRings(); feeds[tab].load(true).then(() => feeds[tab === 'foryou' ? 'following' : 'foryou'].load(true)); }; // a outra aba vem logo depois, para já estar pronta
  paintTabs();


  // ---------- Estantes: Quero ler + estantes da pessoa ----------
  let shelves = null, shelvesEl = null, organizing = null, shelfOrder = []; // shelfOrder: ordem dos blocos de Minhas estantes no perfil
  let shelvesGet = null;
  async function shelvesCall(body) {
    const req = body ? call('POST', '/api/shelves', body) : (shelvesGet ||= call('GET', '/api/shelves').finally(() => { shelvesGet = null; }));
    const res = await req; shelves = res.shelves; shelfOrder = res.order || shelfOrder; renderShelves(); window.rbShelvesChanged?.();
    lists.forEach(l => l.el.isConnected && l.posts.length && l.render()); // ícone de salvar dos posts
    return shelves;
  }
  window.rbMyShelves = () => shelves;
  window.rbMyShelfOrder = () => shelfOrder;
  const shelfCover = b => window.rbShelfCover ? window.rbShelfCover(b) : cover(b); // capa em pé, igual à estante de Lidos e Meus livros
  window.rbShelvesCall = body => shelvesCall(body);
  window.rbToast = msg => toast(msg);
  // to: 'want', 'owned', 'abandoned' ou o número da estante. Sem to, abre o resumo do livro para a pessoa escolher. Devolve true quando salvou.
  window.rbSaveBook = async (book, to) => {
    if (!book?.title) return;
    if (!to) return window.rbOpenOtherBook({ title: book.title, author: book.author || '', coverUrl: book.cover || '', isbn: book.isbn || '' });
    if (!signedIn()) return void needLogin();
    try {
      if (!shelves) await shelvesCall();
      const st = to === 'want' && window.rbBookState?.(book); if (st === 'read' || st === 'reading') return void toast(st === 'read' ? 'Você já leu este livro' : 'Você já está lendo este livro');
      await shelvesCall({ action: 'add', ...(to === 'want' ? {} : /^\d+$/.test(to) ? { shelfId: Number(to) } : { [to]: true }), book }); window.rbKeepIsbn?.(book);
      toast(to === 'want' ? `“${book.title}” salvo em Quero ler` : `Salvo em ${shelves.find(s => to === 'owned' || to === 'abandoned' ? s[to] : s.id === Number(to))?.name}`); return true;
    } catch (ex) { toast(ex.message); }
  };
  // Estantes de outra pessoa (a API já tira as privadas): só ver e salvar o livro numa estante sua.
  // O perfil (app-2.js) já põe os blocos na ordem da pessoa; aqui cada estante entra no seu lugar (data-shelf-slot).
  window.rbShowShelvesOf = (el, list) => {
    const books = [];
    el.querySelectorAll('[data-shelf-slot]').forEach(slot => {
      const s = list.find(x => String(x.id) === slot.dataset.shelfSlot); if (!s) return;
      slot.innerHTML = `<section class="rbf-card rbf-pad rbf-shelf">
        <div class="rbf-shelf-h"><div><h4>${s.kind === 'want' ? '📌 ' : ''}${esc(s.name)}</h4><small>${s.books.length} ${s.books.length === 1 ? 'livro' : 'livros'}</small></div></div>
        ${s.books.length ? `<div class="rbp-shelf rbp-estante">${s.books.map(b => `<button type="button" class="rbp-shelf-btn" data-save-i="${books.push(b) - 1}" title="Ver ${esc(b.title)}">${shelfCover(b)}</button>`).join('')}</div>` : '<p class="rbf-legal">Estante vazia.</p>'}
      </section>`;
    });
    el.onclick = e => { const b = books[e.target.closest('[data-save-i]')?.dataset.saveI]; if (b) window.rbOpenOtherBook({ title: b.title, author: b.author, coverUrl: b.cover }); };
  };
  window.rbMountShelves = async el => {
    shelvesEl = el;
    if (shelves) return renderShelves();
    try { await shelvesCall(); } catch (ex) { el.insertAdjacentHTML('beforeend', `<div class="rbf-card rbf-empty">${esc(ex.message)}</div>`); }
  };
  function renderShelves() {
    if (!shelvesEl || !shelvesEl.isConnected || !shelves) return;
    shelvesEl.querySelectorAll('[data-shelf-slot]').forEach(slot => { // o perfil (app-2.js) já pôs os blocos na ordem escolhida
      const s = shelves.find(x => String(x.id) === slot.dataset.shelfSlot); if (!s) return;
      slot.innerHTML = `<section class="rbf-card rbf-pad rbf-shelf" data-sid="${s.id}">
        <div class="rbf-shelf-h"><div><h4>${s.kind === 'want' ? '📌 ' : ''}${esc(s.name)}${s.private ? '<span class="rbf-lock" title="Estante privada: só você vê" aria-label="privada">🔒</span>' : ''}</h4><small>${s.books.length} ${s.books.length === 1 ? 'livro' : 'livros'}${s.private ? ' • só você vê' : ''}</small></div>
          <div class="rbf-shelf-tools">
            <button type="button" data-sh="edit" aria-label="Editar estante ${esc(s.name)}" title="Renomear ou deixar privada">Editar</button>
            <button type="button" data-sh="org" class="${organizing === s.id ? 'on' : ''}">${organizing === s.id ? 'Concluir' : 'Organizar'}</button>
          </div></div>
        ${organizing === s.id
          ? `<ol class="rbf-org">${s.books.map((b, j) => `<li>${cover({ ...b, cover: window.rbMyCover(b) }, 34)}<span>${esc(b.title)}<small>${esc(b.author || '')}</small></span>
              <button type="button" data-bk="up" data-j="${j}" ${j === 0 ? 'disabled' : ''} aria-label="Subir ${esc(b.title)}">↑</button>
              <button type="button" data-bk="down" data-j="${j}" ${j === s.books.length - 1 ? 'disabled' : ''} aria-label="Descer ${esc(b.title)}">↓</button>
              <button type="button" data-bk="del" data-j="${j}" aria-label="Tirar ${esc(b.title)} da estante"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>`).join('') || '<li class="rbf-legal">Nenhum livro nesta estante.</li>'}</ol>
`
          : s.books.length
            ? `<div class="rbp-shelf rbp-estante">${s.books.map((b, j) => `<button type="button" class="rbp-shelf-btn" data-sh-book="${j}" title="${esc(b.title)}">${shelfCover({ ...b, cover: window.rbMyCover(b) })}</button>`).join('')}</div>`
            : `<p class="rbf-legal">Estante vazia. Salve livros do feed nela.</p>`}
      </section>`;
    });
  }
  document.addEventListener('click', async e => {
    if (!shelvesEl || !shelvesEl.contains(e.target)) return;
    const sh = e.target.closest('[data-sh]')?.dataset.sh, bk = e.target.closest('[data-bk]');
    const sec = e.target.closest('[data-sid]'), s = sec && shelves.find(x => x.id === Number(sec.dataset.sid));
    try {
      if (sh === 'new') { const name = await window.rbPopup({ title: 'Nova estante', text: 'Que nome ela vai ter?', ok: 'Criar', cancel: 'Cancelar', value: '' }); if (name) { await shelvesCall({ action: 'create', name }); toast('Estante criada'); } return; }
      if (sh === 'order') return editOrder();
      if (!s) return;
      const sb = e.target.closest('[data-sh-book]');
      if (sb) return window.rbOpenMyShelfBook?.(s.books[Number(sb.dataset.shBook)], s);
      if (sh === 'org') { organizing = organizing === s.id ? null : s.id; renderShelves(); }
      if (sh === 'edit') editShelf(s);
      if (bk) {
        const j = Number(bk.dataset.j), keys = s.books.map(b => b.key);
        if (bk.dataset.bk === 'del') await shelvesCall({ action: 'remove', shelfId: s.id, key: keys[j] });
        else { const k = bk.dataset.bk === 'up' ? j - 1 : j + 1; [keys[j], keys[k]] = [keys[k], keys[j]]; await shelvesCall({ action: 'sort', shelfId: s.id, keys }); }
      }
    } catch (ex) { toast(ex.message); }
  });

  // Mudar ordem: os blocos que o perfil mostra (Top 3, Lidos e Meus livros, Abandonados e as estantes), com setas, como o Organizar.
  function editOrder() {
    const items = [...shelvesEl.querySelectorAll(':scope > [data-block]')].map(el => ({ k: el.dataset.block, name: el.dataset.name }));
    window.rbOpenDialog('Mudar ordem', `<form>
      <div class="rbp-dlg-head"><h3>Ordem das estantes</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <p class="rbp-hint" style="margin:4px 0 14px">Use as setas. Quem visita seu perfil vê nesta ordem.</p>
      <ol class="rbf-org" data-list></ol>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const ol = d.querySelector('[data-list]'), err = d.querySelector('.rbp-err');
      const paint = () => { ol.innerHTML = items.map((it, j) => `<li><span>${esc(it.name)}</span>
        <button type="button" data-mv="-1" data-j="${j}" ${j === 0 ? 'disabled' : ''} aria-label="Subir ${esc(it.name)}">↑</button>
        <button type="button" data-mv="1" data-j="${j}" ${j === items.length - 1 ? 'disabled' : ''} aria-label="Descer ${esc(it.name)}">↓</button></li>`).join(''); };
      paint();
      ol.addEventListener('click', e => {
        const b = e.target.closest('[data-mv]'); if (!b) return;
        const j = Number(b.dataset.j), k = j + Number(b.dataset.mv);
        [items[j], items[k]] = [items[k], items[j]]; paint();
        ol.querySelector(`[data-j="${k}"][data-mv="${b.dataset.mv}"]:not(:disabled)`)?.focus();
      });
      d.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const keys = items.map(it => it.k), kept = [...['top', 'read', 'ab'], ...shelfOrder].filter(k => !keys.includes(k)); // o que não aparece agora guarda o lugar no fim
        try { await shelvesCall({ action: 'blocks', order: [...keys, ...kept] }); d.close(); toast('Ordem salva'); }
        catch (ex) { err.textContent = ex.message; err.hidden = false; }
      });
    });
  }

  function editShelf(s) {
    window.rbOpenDialog('Editar estante', `<form>
      <div class="rbp-dlg-head"><h3>Editar estante</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <label class="rbp-flabel" for="rbfShName">Nome</label>
      <div class="rbp-input"><input id="rbfShName" name="name" maxlength="40" required value="${esc(s.name)}"></div>
      <label class="rbf-share" style="margin-top:16px"><input type="checkbox" name="priv" ${s.private ? 'checked' : ''}> Estante privada 🔒</label>
      <p class="rbp-hint">Privada: só você vê, quando entra na sua conta. Ninguém mais, nem quem segue você.</p>
      <p class="rbp-err" hidden></p>
      <div class="actions">${s.kind === 'custom' ? '<button type="button" class="gf-apk-pill" data-del-shelf style="margin-right:auto">Apagar</button>' : ''}<button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err');
      const run = async fn => { err.hidden = true; try { await fn(); d.close(); } catch (ex) { err.textContent = ex.message; err.hidden = false; } };
      f.addEventListener('submit', e => { e.preventDefault(); run(async () => {
        const name = f.elements.name.value.trim();
        if (name !== s.name) await shelvesCall({ action: 'rename', id: s.id, name });
        if (f.elements.priv.checked !== s.private) await shelvesCall({ action: 'private', id: s.id, on: f.elements.priv.checked });
        toast(f.elements.priv.checked ? 'Estante salva • só você vê' : 'Estante salva');
      }); });
      d.querySelector('[data-del-shelf]')?.addEventListener('click', async () => {
        if (await window.rbPopup({ title: `Apagar a estante “${s.name}”?`, text: 'Os livros dela saem só desta lista.', ok: 'Apagar', cancel: 'Cancelar' })) run(async () => { organizing = null; await shelvesCall({ action: 'delete', id: s.id }); toast('Estante apagada'); });
      });
    });
  }

  // ---------- Livros: busca por nome/ISBN (Hardcover pelo site; se falhar, Open Library + Google Books) ----------
  const isISBN = q => /^(97[89])?\d{9}[\dX]$/i.test(q.replace(/[-\s]/g, ''));
  const getJSON = (url, ms = 9000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(url, { signal: c.signal, referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.json() : null).catch(() => null).finally(() => clearTimeout(t)); };
  let results = [], seq = 0;
  async function search(q) {
    $('rbfQ').value = q;
    const my = ++seq, out = $('rbfResults');
    out.innerHTML = `<p class="rbf-status">Buscando “${esc(q)}”…</p>`;
    const clean = q.replace(/[-\s]/g, ''), isbn = isISBN(q);
    const hc = await window.rbSearchHardcover(q);
    if (my !== seq) return;
    if (hc.length) return showResults(q, hc.map(b => ({ title: b.title, author: b.author, year: b.year, pages: b.pages, genre: b.genre, isbn: b.isbn13 || b.isbn10, cover: b.coverUrl, publisher: b.publisher })));
    const [ol, gb] = await Promise.all([
      getJSON(`https://openlibrary.org/search.json?${isbn ? `isbn=${clean}` : `title=${encodeURIComponent(q)}`}&limit=18&fields=key,title,author_name,first_publish_year,isbn,cover_i,number_of_pages_median,subject`),
      getJSON(`https://www.googleapis.com/books/v1/volumes?q=${isbn ? `isbn:${clean}` : encodeURIComponent(q)}&maxResults=18&langRestrict=pt&printType=books`),
    ]);
    if (my !== seq) return;
    const list = [], seen = new Set();
    const add = b => { const k = `${b.title}|${b.author || ''}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9|]/g, ''); if (b.title && !seen.has(k)) { seen.add(k); list.push(b); } };
    (gb?.items || []).forEach(it => {
      const v = it.volumeInfo || {}, ids = v.industryIdentifiers || [];
      add({ title: v.title, author: (v.authors || []).join(', '), year: (v.publishedDate || '').slice(0, 4), pages: v.pageCount, genre: (v.categories || [])[0] || '',
        isbn: (ids.find(i => i.type === 'ISBN_13') || ids.find(i => i.type === 'ISBN_10') || {}).identifier,
        cover: v.imageLinks?.thumbnail?.replace('http://', 'https://').replace('&edge=curl', ''), desc: v.description, publisher: v.publisher });
    });
    (ol?.docs || []).forEach(d => add({ title: d.title, author: (d.author_name || []).slice(0, 2).join(', '), year: d.first_publish_year, pages: d.number_of_pages_median, genre: (d.subject || [])[0] || '',
      isbn: (d.isbn || []).find(i => i.length === 13) || (d.isbn || [])[0], cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '' }));
    if (!list.length) (await window.rbIsbnBR(q)).forEach(b => add({ ...b, isbn: clean, cover: b.coverUrl }));
    if (my !== seq) return;
    showResults(q, list);
  }
  function showResults(q, list) {
    const out = $('rbfResults');
    results = list.slice(0, 24);
    out.innerHTML = results.length
      ? `<p class="rbf-eyebrow" style="margin-bottom:14px">${results.length} ${results.length === 1 ? 'resultado' : 'resultados'} para “${esc(q)}”</p><div class="rbf-results">${results.map((b, i) => `<button type="button" class="rbf-result" data-i="${i}">${cover(b)}<b>${esc(b.title)}</b><span>${esc(b.author || 'Autor desconhecido')}${b.year ? ` • ${esc(b.year)}` : ''}</span>${b.publicDomain || b.ebook === 'public' ? '<span class="rbf-free">⬇ Grátis</span>' : ''}</button>`).join('')}</div>`
      : `<p class="rbf-status">Nada encontrado para “${esc(q)}”. ${isISBN(q) ? 'Tente pelo nome do livro.' : 'Tente sem acentos ou pelo ISBN.'}</p>`;
  }
  $('rbfSearch').addEventListener('submit', e => { e.preventDefault(); const q = $('rbfQ').value.trim(); if (q) { $('rbfQ').blur(); search(q); } }); // blur: fecha o teclado do celular
  $('menuBusca').addEventListener('click', e => {
    const c = e.target.closest('[data-q]'); if (c) search(c.dataset.q);
    const r = e.target.closest('.rbf-result'); if (r) openBook(results[r.dataset.i]);
  });

  function openBook(b) {
    const meta = [b.year, b.pages ? `${b.pages} páginas` : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');
    window.rbOpenDialog(b.title, `<div class="rbf-bk">
      <button type="button" class="rbp-x rbf-bk-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="rbf-bk-top">${cover(b)}<div class="rbf-bk-info"><h3>${esc(b.title)}</h3>${b.author ? `<p class="rbf-bk-au">${esc(b.author)}</p>` : ''}
        ${meta ? `<div class="rbf-bk-meta">${meta}</div>` : ''}${b.isbn ? `<p class="rbf-bk-isbn">ISBN ${esc(b.isbn)}</p>` : ''}</div></div>
      <div class="rbf-bk-acts"><button type="button" class="rbf-btn primary" data-act="add">Adicionar à biblioteca</button><button type="button" class="rbf-btn" data-act="want">Quero ler</button><button type="button" class="rbf-btn" data-act="story">Gerar story</button></div>
    </div>`, d => {
      window.rbPaintWant?.(d.querySelector('[data-act="want"]'), b);
      window.rbSynMount?.(d.querySelector('.rbf-bk-top'), b, b.desc);
      d.addEventListener('click', e => {
        const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
        d.close();
        if (a === 'add' && !signedIn()) return needLogin();
        const isbn = String(b.isbn || '');
        if (a === 'add') window.rbRegisterReading({ title: b.title, author: b.author || '', coverUrl: b.cover || '', pages: b.pages || '', genre: b.genre || '', isbn13: isbn.length === 13 ? isbn : '', isbn10: isbn.length === 10 ? isbn : '' });
        if (a === 'want') window.rbSaveBook({ title: b.title, author: b.author || '', cover: b.cover || '' }, 'want');
        if (a === 'story') window.rbBookStory({ title: b.title, author: b.author || '', coverUrl: b.cover || '', pages: b.pages || 0, genre: b.genre || '', isbn13: isbn.length === 13 ? isbn : '', isbn10: isbn.length === 10 ? isbn : '' });
      });
    });
  }
})();
