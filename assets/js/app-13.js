// Primeiros passos: uma volta pelas cinco abas, com a aba de verdade ao fundo. Abre sozinho uma vez, em conta criada há menos de um dia e sem livros (loadLibrary, no app-2.js); depois, em Configurações > Conta.
(() => {
  const C = ['record/9788501117847', 'arqueiro/9786555655063', 'companhia-das-letras/9788584391509', 'companhia-das-letras/9788535911695', 'record/9786558380542', 'rocco/9786555950205'], capa = (i, s = '') => `<img class="pp-capa" src="/api/capa?c=${encodeURIComponent(C[i] + '.webp')}" alt="" style="${s}">`;
  const ls = { get: () => { try { return localStorage.getItem('rb_tour'); } catch { return '1'; } }, set: v => { try { localStorage.setItem('rb_tour', v); } catch {} } };
  const OI = { en: 'Hi, {0}!', es: '¡Hola, {0}!', fr: 'Bonjour {0} !', it: 'Ciao, {0}!', 'pt-PT': 'Olá, {0}!', ru: 'Привет, {0}!' }[window.rbLang] || 'Oi, {0}!'; // curto demais para o tradutor (i18n.js)
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, pc = () => innerWidth > 960, $ = s => document.querySelector(s);
  const estrela = n => `<svg viewBox="0 0 24 24" fill="currentColor" style="--n:${n}"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z"/></svg>`;
  const PASSOS = [
    { p: 'Quer ver como o RetroBook funciona? São cinco abas, uma frase para cada.', ok: 'Quero ver', pula: 'Pular',
      cena: () => `<div class="pp-leque">${[[-12, 10], [-5, 0], [5, 0], [12, 10]].map(([r, y], i) => capa(i, `--r:${r}deg;--y:${y}px`)).join('')}</div>` },
    { v: 'feed', h: 'Feed', p: 'Veja o que as pessoas estão lendo e conte a sua leitura. Os avisos chegam no sininho.',
      cena: () => `<div class="pp-branco pp-post">${capa(0)}<b data-no-i18n>Clara</b><small>terminou de ler</small><div class="pp-astros">${[0, 1, 2, 3, 4].map(estrela).join('')}</div><div class="pp-gosto"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.200-8.500 11.200z"/></svg><span data-conta="12,13,1600">13</span></div></div>` },
    { v: 'club', h: 'Clube', p: 'Entre em um clube ou crie o seu. Vocês escolhem o livro, leem juntos e conversam no chat.',
      cena: () => `<div class="pp-clube">${capa(3)}<div class="pp-gente">${[['L', 82], ['R', 61], ['B', 44]].map(([l, p], n) => `<div style="--p:${p}%;--n:${n}"><b>${l}</b><i></i></div>`).join('')}</div></div><span class="pp-branco pp-fala">E esse final?</span>` },
    { v: 'menu', h: 'Menu', p: 'Aqui você cria sua meta do ano, busca ou sorteia um livro e faz Stories das suas leituras no Estúdio.',
      cena: () => `<div class="pp-tres"><div class="pp-branco" style="--n:0"><div class="pp-anel"><svg viewBox="0 0 90 90"><circle cx="45" cy="45" r="40"/><circle class="v" cx="45" cy="45" r="40"/></svg><b data-conta="0,7,500,1100">7</b></div><span>Meta</span></div><div class="pp-branco" style="--n:1"><div class="pp-vira">${[1, 4, 5].map((c, n) => capa(c, `--n:${n}`)).join('')}</div><span>Sorteio</span></div><div class="pp-branco" style="--n:2"><div class="pp-story"><b>2026</b>${capa(2)}<i></i></div><span>Estúdio</span></div></div>` },
    { v: 'focus', h: 'Foco', p: 'Ligue o timer quando for ler. Ao parar, diga em que página ficou e o seu tempo fica guardado.',
      cena: () => '<div class="pp-foco"><b data-conta="0,1500,100,1500" data-hora>25:00</b><span class="pp-branco">Parei na página 48</span></div>' },
    { v: 'about', h: 'Perfil', p: 'Sua estante, seus números e suas conquistas ficam aqui. Agora só faltam os seus livros.', ok: 'Trazer livros', pula: 'Depois', com: 'Sua estante, seus números e suas conquistas ficam aqui.',
      cena: () => `<div class="pp-eu"><div class="pp-linha">${[0, 1, 2, 3, 4].map(i => capa(i, `--n:${i}`)).join('')}</div><div class="pp-branco pp-nums"><p><b data-conta="0,24,400,900">24</b>lidos</p><p><b data-conta="0,7310,400,900">${(7310).toLocaleString('pt-BR')}</b>páginas</p><p><b>${(4.6).toLocaleString('pt-BR')}</b>nota média</p></div></div>` },
  ];
  let i = 0, el, nova, indo = false, relogio = [];
  const temLivros = () => !!window.rbMyBooks?.().length, ir = v => { indo = true; aba(v)?.click(); indo = false; };
  const aba = v => [...document.querySelectorAll(`${pc() ? '.app-nav-item' : '.mtb-btn'}[data-view="${v}"]`)].find(b => b.offsetWidth);
  function conta(box) { relogio.forEach(cancelAnimationFrame); relogio = []; if (calmo) return;
    box.querySelectorAll('[data-conta]').forEach((e, k) => { const [de, ate, espera, dura = 1] = e.dataset.conta.split(',').map(Number), t0 = performance.now() + espera, mostra = n => { e.textContent = 'hora' in e.dataset ? `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}` : n.toLocaleString('pt-BR'); };
      const anda = t => { const p = Math.min(1, Math.max(0, (t - t0) / dura)); mostra(Math.round(de + (ate - de) * (1 - (1 - p) ** 3))); if (p < 1) relogio[k] = requestAnimationFrame(anda); }; mostra(de); relogio[k] = requestAnimationFrame(anda); }); }
  function arruma() { // a seta aponta para a aba do passo
    if (!el) return; const b = PASSOS[i].v && aba(PASSOS[i].v), card = el.querySelector('.pp-card'); if (!b) return card.style.removeProperty('--l');
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2; let l = card.offsetLeft;
    if (pc()) { l = Math.max(16, Math.min(innerWidth - 436, x - 210)); card.style.setProperty('--l', `${l}px`); }
    card.style.setProperty('--x', `${Math.max(30, Math.min(card.offsetWidth - 30, x - l))}px`);
  }
  function vai(n, clicou) {
    if (n >= PASSOS.length) return fim(!temLivros()); const ida = n >= i; i = Math.max(0, n); const s = PASSOS[i], q = x => el.querySelector(x);
    el.dataset.i = i; if (s.v && !clicou && document.body.dataset.view !== s.v) ir(s.v); scrollTo(0, 0);
    const cena = q('.pp-cena'), velho = cena.querySelector('.pp-quadro:not(.sai)'); if (velho) { velho.classList.add('sai'); setTimeout(() => velho.remove(), calmo ? 0 : 220); }
    const novo = document.createElement('div'); novo.className = 'pp-quadro'; novo.style.setProperty('--de', ida ? '28px' : '-28px'); novo.innerHTML = s.cena(); cena.append(novo); conta(novo);
    const cheio = s.com && temLivros(), nome = (window.rbMe?.name || '').trim().split(/\s+/)[0], h = q('h2'); h.toggleAttribute('data-no-i18n', !s.h); h.textContent = s.h || (nome ? OI.replace('{0}', nome) : 'RetroBook');
    q('.pp-txt p').textContent = cheio ? s.com : s.p; q('.pp-vai').textContent = cheio ? 'Concluir' : s.ok || 'Próximo'; q('.pp-pula').textContent = s.pula || 'Pular'; q('.pp-pula').style.visibility = cheio ? 'hidden' : '';
    el.querySelectorAll('.pp-pontos i').forEach((p, k) => p.classList.toggle('on', k === i - 1)); arruma(); setTimeout(arruma, 320); q('.pp-card').focus({ preventScroll: true });
  }
  function fim(livros) {
    if (!el) return; const e = el; el = null; relogio.forEach(cancelAnimationFrame); e.classList.remove('is-on'); setTimeout(() => e.remove(), 380); document.documentElement.classList.remove('pp-on'); const m = $('main.app-content'); if (m) m.inert = false;
    if (livros) { if (document.body.dataset.view !== 'about') ir('about'); setTimeout(() => { const g = $('#rbProfile .rbp-guide'); if (g) { g.classList.add('pp-acha'); g.querySelector('[data-rbp-action="import"]')?.focus({ preventScroll: true }); } }, 500); }
    else if (nova) { if (i && i < PASSOS.length - 1) ir('feed'); window.rbToast?.('Para rever, abra Configurações > Conta.'); }
  }
  function abre(primeira) {
    if (el) return; nova = primeira; i = 0; el = document.createElement('div'); el.className = 'pp';
    el.innerHTML = `<div class="pp-veu"></div><section class="pp-card" role="dialog" aria-modal="true" aria-labelledby="ppH" tabindex="-1"><div class="pp-cena" aria-hidden="true"></div><div class="pp-txt" aria-live="polite"><h2 id="ppH"></h2><p></p></div><div class="pp-pe"><button type="button" class="pp-pula"></button><span class="pp-pontos" aria-hidden="true">${'<i></i>'.repeat(PASSOS.length - 1)}</span><button type="button" class="pp-vai"></button></div><span class="pp-seta"></span></section>`;
    document.body.append(el); document.documentElement.classList.add('pp-on'); const m = $('main.app-content'); if (m) m.inert = true;
    el.querySelector('.pp-vai').onclick = () => vai(i + 1); el.querySelector('.pp-pula').onclick = () => fim(false);
    let x0 = null; const c = el.querySelector('.pp-card'); c.addEventListener('pointerdown', e => { x0 = e.clientX; }); el.addEventListener('pointerup', e => { if (el && x0 !== null) { const d = e.clientX - x0; if (d < -50 && i < PASSOS.length - 1) vai(i + 1); else if (d > 50 && i) vai(i - 1); } x0 = null; });
    vai(0); requestAnimationFrame(() => requestAnimationFrame(() => el?.classList.add('is-on')));
  }
  // Tocar em qualquer aba pula direto para a explicação dela
  document.addEventListener('click', e => { if (!el || indo) return; const v = e.target.closest('.mtb-btn, .app-nav-item')?.dataset.view, n = PASSOS.findIndex(p => p.v && p.v === v); if (n > 0) vai(n, true); });
  document.addEventListener('keydown', e => { if (!el) return; if (e.key === 'Escape') { if (e.isTrusted) fim(false); /* o voltar do navegador (app-2) manda um Esc de mentira */ } else if (e.key === 'ArrowRight' && i < PASSOS.length - 1) vai(i + 1); else if (e.key === 'ArrowLeft' && i) vai(i - 1); });
  addEventListener('resize', arruma);
  addEventListener('popstate', () => setTimeout(() => { if (!el) return; const n = PASSOS.findIndex(p => p.v && p.v === document.body.dataset.view); if (n > 0) vai(n, true); else fim(false); }, 60)); // voltar do celular
  // Parte 2, "Onde fica cada coisa": um destaque nos botões de verdade. Abre sozinha quando os primeiros livros chegam na conta nova (renderProfile, no app-2.js, chama books()).
  // É um <dialog> aberto por último: fica por cima das janelas do site e tudo atrás fica parado, então nada é salvo sem querer.
  const P = '#rbProfile ', J = 'dialog[open]:not(.pp2) ', ATALHO = n => `${P}[data-rbp-action="shelf-view"][data-v="${n}"]`;
  const eu = () => { if (document.body.dataset.view !== 'about' || $('#rbProfile.is-other')) ir('about'); };
  const estante = v => { eu(); $(`${P}[data-rbp-tab="shelf"]`)?.click(); if ($(ATALHO(v))?.getAttribute('aria-pressed') !== 'true') $(ATALHO(v))?.click(); };
  const janela = (acao, abrir) => { eu(); if (jan !== acao || !$(J)) { fechaJan(); abrir(); jan = $(J) ? acao : ''; } };
  const perfil = () => janela('perfil', () => window.rbOpenEditProfile?.()), ajustes = v => { janela('ajustes', () => window.rbOpenSettings?.()); $(`${J}input[name="tab"][value="${v}"]`)?.click(); };
  const COISAS = [
    { t: 'Seu perfil', h: 'Comece pelos três pontinhos', p: 'Editar perfil e Configurações ficam aqui, no seu Perfil.', faz: eu, alvo: [`${P}[data-rbp-action="menu"]`] },
    { h: 'Nome e @usuário', p: 'O @ é o seu endereço no RetroBook. Depois de trocar, só dá para mudar de novo em 30 dias.', j: 'perfil', faz: perfil, alvo: [`${J}#rbpName`, `${J}#rbpHandle`], bloco: '.rbp-form-sec' },
    { h: 'Biografia', p: 'Conte quem você é em até 160 letras. Ela aparece embaixo do seu nome.', j: 'perfil', faz: perfil, alvo: [`${J}#rbpBio`], bloco: '.rbp-form-sec' },
    { h: 'Foto de perfil', p: 'Escolha uma foto do celular e ajuste o enquadramento.', j: 'perfil', faz: perfil, alvo: [`${J}[data-upload="avatar"]`], bloco: '.rbp-photo-row' },
    { h: 'Capa do perfil', p: 'Envie uma imagem sua ou use a capa de um livro da sua estante.', j: 'perfil', faz: perfil, alvo: [`${J}#rbpBannerSec`] },
    { t: 'Cores e configurações', h: 'Claro ou escuro', p: 'Em Configurações, na parte Aparência, você troca o tema e o idioma.', j: 'ajustes', faz: () => ajustes('look'), alvo: [`${J}input[name="theme"]`], bloco: '.rbp-form-sec' },
    { h: 'Suas cores', p: 'Mude a paleta e a cor de destaque. Quem visita o seu perfil vê essas cores.', j: 'ajustes', faz: () => ajustes('look'), alvo: [`${J}input[name="accent"]`], bloco: '.rbp-accents' },
    { h: 'Conta e Seus dados', p: 'Em Conta ficam privacidade, notificações e login. Em Seus dados, importar e exportar leituras.', j: 'ajustes', faz: () => ajustes('account'), alvo: [`${J}.rbp-set-tabs`] },
    { t: 'Livros e estantes', h: 'Toque em um livro', p: 'Você vê os detalhes dele. No lápis, muda capa, nota, páginas e edição.', faz: () => estante('all'), alvo: [`${P}.rbp-panel [data-rbp-action="book"]`] },
    { h: 'Crie estantes', p: 'Separe os livros do seu jeito, como “Emprestados” ou “Para as férias”.', faz: () => estante('all'), alvo: [`${P}[data-sh="new"]`] },
    { h: 'Escreva resenhas', p: 'Nesta aba ficam os livros que você já leu. Dê a nota e conte o que achou.', faz: () => { estante('all'); $(`${P}[data-rbp-tab="reviews"]`)?.click(); }, alvo: [`${P}[data-rbp-tab="reviews"]`] },
    { t: 'Sagas', h: 'Suas sagas', p: 'O RetroBook junta os volumes sozinho. Eles ficam aqui, em Minhas sagas.', faz: () => estante('sagas'), alvo: [ATALHO('sagas')] },
    { h: 'Criar uma saga', p: 'Faltou alguma? Crie por aqui e coloque os volumes.', faz: () => estante('sagas'), alvo: [`${P}[data-rbp-action="saga-create"]`] },
    { h: 'Editar uma saga', p: 'No lápis você muda o nome da saga ou apaga.', sem: 'Quando você tiver uma saga, um lápis aparece ao lado do nome dela. Nele você muda o nome ou apaga.', faz: () => estante('sagas'), alvo: [`${P}[data-rbp-action="saga-name"]`], senao: ATALHO('sagas') },
    { h: 'Volume que falta', p: 'No fim da fila, o + Volume coloca na saga um livro que não apareceu.', faz: () => estante('sagas'), alvo: [`${P}[data-rbp-action="saga-add"]`], senao: ATALHO('sagas') },
    { t: 'Citações e posts', h: 'Poste uma citação', p: 'Toque nas aspas, escolha o livro e escreva o trecho. Depois dá para compartilhar em formato story.', faz: () => ir('feed'), alvo: ['#rbfCite'] },
    { h: 'Fale sobre um livro', p: 'Este é para comentar um livro que você está lendo ou já leu.', faz: () => ir('feed'), alvo: ['#rbfTalk'] }
  ];
  let g, k = -1, jan = '', laco = 0;
  const fechaJan = () => { document.querySelectorAll(J).forEach(d => d.close()); jan = ''; };
  const alvos = s => { const l = s.alvo.map(a => [...document.querySelectorAll(a)].find(x => x.offsetWidth || x.closest(s.bloco || 'x')?.offsetWidth)).filter(Boolean); return s.bloco ? l.map(x => x.closest(s.bloco) || x) : l; };
  function segue() { // o destaque acompanha o botão, mesmo se o perfil for desenhado de novo ou a tela virar
    if (!g) return; laco = requestAnimationFrame(segue); if (k < 0) return;
    const s = COISAS[k], furo = g.querySelector('.pp2-furo'), card = g.querySelector('.pp2-card'), l = alvos(s), l2 = l.length || !s.senao ? l : [$(s.senao)].filter(Boolean); furo.hidden = !l2.length;
    const texto = !l.length && s.sem || s.p, p = card.querySelector('p'); if (p.dataset.de !== texto) { p.dataset.de = texto; p.textContent = texto; }
    if (!l2.length) { card.style.transform = `translateY(${Math.round((innerHeight - card.offsetHeight) / 2)}px)`; return; }
    if (g.dataset.rola !== String(k)) { g.dataset.rola = k; l2[0].scrollIntoView({ block: 'center' }); }
    const r = l2.map(x => x.getBoundingClientRect()), x0 = Math.max(4, Math.min(...r.map(b => b.left)) - 8), y0 = Math.max(4, Math.min(...r.map(b => b.top)) - 8), x1 = Math.min(innerWidth - 4, Math.max(...r.map(b => b.right)) + 8), y1 = Math.min(innerHeight - 4, Math.max(...r.map(b => b.bottom)) + 8);
    const h = card.offsetHeight, w = card.offsetWidth, cabe = innerHeight - y1 - 14 >= h + 10, y = cabe ? y1 + 14 : y0 - 14 >= h + 10 ? y0 - 14 - h : y0 > innerHeight - y1 ? 10 : innerHeight - h - 10;
    const css = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`; if (furo.dataset.css !== css) { furo.dataset.css = css; furo.style.cssText = css; }
    card.style.transform = `translate(${Math.round(Math.max(14, Math.min(innerWidth - w - 14, (x0 + x1 - w) / 2)))}px,${Math.round(y)}px)`;
  }
  function mostra(n) {
    if (n >= COISAS.length) return acaba(); k = Math.max(0, n); const s = COISAS[k];
    if (jan && jan !== s.j) fechaJan();
    s.faz(); if (g.open) g.close(); g.showModal(); // volta para cima da janela que acabou de abrir
    g.classList.remove('is-capa'); g.dataset.rola = ''; g.querySelector('.pp2-card h2').textContent = s.h; g.querySelector('.pp2-barra i').style.width = `${(k + 1) / COISAS.length * 100}%`;
    g.querySelector('.pp2-volta').hidden = !k; g.querySelector('.pp2-card .pp-vai').textContent = k === COISAS.length - 1 ? 'Concluir' : 'Próximo'; g.querySelector('.pp2-card').focus({ preventScroll: true });
  }
  function acaba() { if (!g) return; const d = g; g = null; cancelAnimationFrame(laco); fechaJan(); if (d.open) d.close(); d.remove(); window.rbToast?.('Para rever, abra Configurações > Conta.'); }
  function coisas() {
    if (g || el) return; k = -1; jan = ''; g = document.createElement('dialog'); g.className = 'pp pp2 is-on is-capa'; g.setAttribute('aria-label', 'Onde fica cada coisa');
    g.innerHTML = `<div class="pp2-furo" hidden></div><section class="pp2-lista"><h2>Onde fica cada coisa</h2><p>Veja tudo em sequência ou toque no que quer aprender.</p><ul>${COISAS.map((s, n) => s.t ? `<li><button type="button" data-n="${n}"><span>${s.t}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></li>` : '').join('')}</ul><div class="pp-pe"><button type="button" class="pp-pula">Pular</button><button type="button" class="pp-vai" data-n="0">Ver tudo</button></div></section>
      <section class="pp2-card" tabindex="-1" aria-live="polite"><div class="pp2-barra" aria-hidden="true"><i></i></div><h2></h2><p></p><div class="pp-pe"><button type="button" class="pp-pula">Pular</button><span><button type="button" class="pp2-volta">Voltar</button><button type="button" class="pp-vai">Próximo</button></span></div></section>`;
    g.addEventListener('click', e => { const b = e.target.closest('button'), f = e.target.closest('.pp2-furo'); if (f) return mostra(k + 1); if (!b) return; if (b.dataset.n) mostra(+b.dataset.n); else if (b.matches('.pp-pula')) acaba(); else mostra(k + (b.matches('.pp2-volta') ? -1 : 1)); });
    g.addEventListener('keydown', e => { if (k < 0) return; if (e.key === 'ArrowRight') mostra(k + 1); else if (e.key === 'ArrowLeft' && k) mostra(k - 1); });
    g.addEventListener('close', () => { if (g && !g.open) acaba(); }); // Esc ou o voltar do celular
    document.body.append(g); g.showModal(); segue();
  }
  // Espera a abertura do site, a janela do @, a importação e o aviso de conquista saírem da frente.
  function quandoLivre(abrir) { let n = 0; const livre = () => !document.body.classList.contains('is-splashing') && !el && !g && !$('dialog[open], #loadingPanel:not(.hidden), #studioUploadModal:not(.hidden), #rbBusyModal:not(.hidden)'); const t = setInterval(() => { n = livre() ? n + 1 : 0; if (n > 5) { clearInterval(t); abrir(); } }, 300); }
  // rb_tour: '1' = já viu as abas, espera os livros; '2' = já viu tudo. Marca ao abrir: recarregar no meio não começa de novo. Conta antiga não tem nada marcado e nunca vê sozinha.
  let esperando = false;
  const primeira = () => { if (ls.get() || esperando) return; esperando = true; quandoLivre(() => { esperando = false; ls.set('1'); abre(true); }); };
  const livros = () => { if (esperando || ls.get() !== '1' || !temLivros()) return; esperando = true; quandoLivre(() => { esperando = false; ls.set('2'); coisas(); }); };
  window.rbTour = { open: () => abre(false), first: primeira, books: livros, where: coisas };
})();
