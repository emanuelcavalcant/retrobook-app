// Login com Google (Cloudflare Pages Functions + D1). Só chama o servidor quando há alguém logado.
(() => {
  const $ = id => document.getElementById(id);
  const loginBtn = $('profileLoginBtn'), logoutBtn = $('profileLogoutBtn');
  let myCounts = null; // seus seguidores/seguindo (do /api/follows)
  const sagaOpen = new Set(); // sagas grandes (mais de 6 volumes) que a pessoa abriu com "Ver todos"
  let me = null, showAllRead = false, shelfView = 'all', readView = '', sagaFilter = '', activeTab = 'shelf', statsYear = 'all', statsGroup = 'pace', readingDays = [], dayPages = {}, bookDays = {}, focusData = {}, daysLoaded = false;
  let other = null, myLibrary = null; // other: perfil de outra pessoa aberto agora; myLibrary: cópia da sua estante salva na conta
  let reviews = null, reviewsError = false, shelfByKey = new Map(); // reviews: Map(bookKey -> review) once loaded
  // Notas de meia em meia estrela (0,5 a 5). As estrelas cheias, a metade pintada e as vazias.
  const half = r => Math.round((Number(r) || 0) * 2) / 2;
  const fmtRate = r => half(r).toLocaleString('pt-BR');
  window.rbStarText = r => { const h = half(r), full = Math.floor(h), mid = h % 1 ? 1 : 0; return `${'★'.repeat(full)}${mid ? '<b class="rb-half">★</b>' : ''}<s>${'★'.repeat(5 - full - mid)}</s>`; };
  // Onde o dedo tocou na estrela: até um pouco depois do meio é meia; mais à direita, a estrela inteira.
  const tapRate = (e, btn) => { const n = Number(btn.dataset.n), r = btn.getBoundingClientRect(); return e.detail && e.clientX < r.left + r.width * 0.6 ? n - 0.5 : n; };
  // AMEI: acima das 5 estrelas. A nota continua 5 (médias e estatísticas iguais) e o livro da estante ganha loved: true.
  const amei = b => Boolean(b?.loved) && half(b.rating) >= 5;
  // ODIEI: abaixo de meia estrela. A nota fica 0,5 (a menor que existe, e é assim que entra nas médias) e o livro ganha hated: true.
  const odiei = b => Boolean(b?.hated) && half(b.rating) > 0 && half(b.rating) <= 0.5;
  // ODIEI e AMEI no seletor: só o ícone, ao lado das estrelas; vazio (cinza) até ser escolhido, aí preenche com a cor dele.
  const HEART = 'M12 20.5s-7.5-4.6-9.6-9.2C.9 7.9 3 4.5 6.5 4.5c2.1 0 3.6 1.2 5.5 3.2 1.9-2 3.4-3.2 5.5-3.2 3.5 0 5.6 3.4 4.1 6.8-2.1 4.6-9.6 9.2-9.6 9.2z';
  const MOOD_BTN = {
    odiei: `<button type="button" class="rbp-mood is-odiei" data-odiei aria-pressed="false" aria-label="ODIEI" title="ODIEI"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/><path d="M12.6 6.4 10.4 10l3 2.2-2.4 4.6" fill="none" stroke="var(--surface, #fff)" stroke-width="1.8" stroke-linejoin="round"/></svg></button>`,
    amei: `<button type="button" class="rbp-mood is-amei" data-amei aria-pressed="false" aria-label="AMEI" title="AMEI"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg></button>` };
  const paintStars = (btns, v) => btns.forEach((x, i) => { x.classList.toggle('on', i + 1 <= v); x.classList.toggle('half', v === i + 0.5); });
  const openFocusView = () => document.querySelector('.app-nav-item[data-view="focus"]')?.click();
  const openProfile = () => document.querySelector('.app-nav-item[data-view="about"]')?.click();
  // Cada página (/feed, /livros… em app-1) e cada perfil (/@usuario) tem o seu link, que continua aberto ao recarregar. Chamado pelo switchAppView.
  // Trocar de página cria um passo no histórico (o voltar do navegador funciona); ao abrir o site ou voltar, só acerta o endereço.
  const handleInUrl = () => { const u = new URL(location.href), m = /^\/(?:@|%40)([a-z0-9._]{3,20})\/?$/i.exec(u.pathname); return (m ? m[1] : u.searchParams.get('u') || '').toLowerCase(); };
  let routing = !!handleInUrl(); // a página abriu num link de perfil que ainda está carregando: não mexe no endereço
  let shownPage = '', popping = false; // shownPage: última página com o endereço certo; popping: veio do voltar/avançar do navegador
  window.rbSyncUrl = () => {
    if (routing || location.protocol === 'file:') return;
    const view = document.body.dataset.view, about = view === 'about';
    if (about && !other) preloadPeople(me?.handle);
    if (about && !other && !me && document.body.classList.contains('is-member')) return; // o seu perfil, com a conta ainda carregando
    const h = about ? (other || me)?.handle : '', u = new URL(location.href), old = u.pathname + u.search;
    const page = `${view}:${(about && other?.handle) || ''}`, isNew = shownPage && page !== shownPage && !popping; shownPage = page;
    u.pathname = h ? `/@${h}` : window.rbPagePath(view); u.searchParams.delete('u'); u.hash = '';
    if (u.pathname + u.search === old) return;
    history[isNew ? 'pushState' : 'replaceState'](isNew && about && other ? { rbProfile: true } : null, '', u);
  };

  // No perfil de outra pessoa valem as cores dela; ao sair, voltam as suas. rbVisitTheme é lido pelo rbApplyTheme (no <head>).
  window.rbSyncTheme = () => {
    const t = (document.body.dataset.view === 'about' && other?.theme) || null;
    if (t === (window.rbVisitTheme || null)) return;
    window.rbVisitTheme = t;
    // A troca de cores some devagar (cross-fade da página inteira), sem o corte seco; sem View Transitions ou com movimento reduzido, troca na hora.
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return window.rbApplyTheme();
    const d = document.documentElement; d.classList.add('rb-tema-fade');
    document.startViewTransition(() => window.rbApplyTheme()).finished.finally(() => d.classList.remove('rb-tema-fade'));
  };

  // shortcut: Google bloqueia login dentro do WebView do APK; no app mostramos um aviso até ter navegador externo + deep link.
  // Roda no fim do script (boot()), depois de todas as funções e constantes existirem.
  // No app Android o Google não deixa entrar pela página: usamos a escolha de conta do próprio celular
  // (plugin SocialLogin) e o servidor confere o idToken em /api/auth/app.
  const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
  async function appLogin() {
    const note = $('profileNote');
    try {
      const { clientId } = await (await fetch('/api/auth/app')).json();
      await SocialLogin.initialize({ google: { webClientId: clientId } });
      const r = await SocialLogin.login({ provider: 'google', options: {} });
      const res = await fetch('/api/auth/app', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: r?.result?.idToken }) });
      if (!res.ok) throw new Error('server');
      sessionStorage.setItem('rb_after_login', '1');
      location.reload();
    } catch (e) {
      if (/cancel/i.test(String(e?.message || e))) return; // a pessoa fechou a escolha de conta
      openProfile(); note.textContent = 'Não foi possível entrar com o Google. Tente de novo.';
    }
  }
  function boot() {
  if (document.body.classList.contains('is-app')) {
    if (!SocialLogin) { // APK antigo, sem o login nativo
      loginBtn.hidden = true;
      $('profileNote').textContent = 'Atualize o aplicativo para entrar com o Google.';
      return;
    }
    document.body.classList.add('app-login');
    document.addEventListener('click', e => { if (e.target.closest('a[href="/api/auth/login"]')) { e.preventDefault(); appLogin(); } }, true);
  }
  for (const b of [loginBtn, $('profileFbBtn')]) b.addEventListener('click', () => sessionStorage.setItem('rb_after_login', '1'));
  const linkMsg = { ligada: ['Conta conectada', 'Agora você também entra neste perfil com ela. Ela aparece em Configurações, em Contas de login.'],
    usada: ['Essa conta já tem outro perfil', 'Ela já entra em outro perfil do RetroBook, então não dá para ligar aqui. Entre com ela e exclua aquele perfil antes, se quiser juntar.'] }[new URLSearchParams(location.search).get('login')];
  if (linkMsg) { history.replaceState(null, '', location.pathname + location.hash); window.rbPopup({ title: linkMsg[0], text: linkMsg[1] }); }
  if (new URLSearchParams(location.search).get('login') === 'erro') {
    history.replaceState(null, '', location.pathname + location.hash);
    if (/(?:^|;\s*)rb_in=1/.test(document.cookie)) window.rbPopup({ title: 'Não deu certo', text: 'Não foi possível conectar a conta. Tente de novo.' }); // erro ao ligar um login, já dentro da conta
    else { openProfile(); $('profileNote').textContent = 'Não foi possível entrar. Tente novamente.'; }
  }
  // No aplicativo Android ainda não: a página guardada pode abrir sem o login do celular. shortcut: liberar depois de testar no aparelho.
  if (!document.body.classList.contains('is-app')) navigator.serviceWorker?.register('/sw.js').catch(() => {});
  if (!/(?:^|;\s*)rb_in=1/.test(document.cookie)) return dropCopy(), sessionStorage.removeItem('rb_after_follow'); // desistiu do login: não segue ninguém depois

  getMine('/api/me')
    .then(r => r.ok ? r.json() : { user: null, down: true })
    .then(async ({ user, theme, down }) => {
      if (!user) { if (!down) dropCopy(); document.body.classList.remove('is-member'); if (!other && !routing && /^(feed|menu|goals|books|focus|club)$/.test(document.body.dataset.view)) window.rbStartView(); else { window.rbMarkNav(); window.rbSyncUrl(); } return; } // a sessão venceu: Feed, Menu, Livros, Foco e Clube são só de quem entrou
      if (user.avatar) {
        $('mtbProfileAvatar').src = user.avatar;
        $('mtbProfileAvatar').hidden = false;
        $('mtbProfileIcon').style.display = 'none';
      }
      me = user; window.rbMe = user; window.rbLoadNotes?.(); useAccountTheme(theme); syncLive();
      document.querySelector('.rb-profile-card').hidden = true;
      $('rbProfile').hidden = false;
      renderProfile(); window.rbSyncUrl();
      if (stale && !routing && /^(feed|menu|goals|club|home)$/.test(document.body.dataset.view)) openFocusView(); // sem internet, só o Foco e o Perfil têm o que mostrar
      if (!stale && pending().length) await flushPend().catch(() => {}); // antes de carregar, para já vir tudo certo
      loadBookEdits(); loadLibrary(); booted = true; saidSent();
      window.rbOnLogin && window.rbOnLogin();
      if (sessionStorage.getItem('rb_after_login')) { sessionStorage.removeItem('rb_after_login'); openProfile(); }
      const toFollow = sessionStorage.getItem('rb_after_follow'); sessionStorage.removeItem('rb_after_follow'); // tocou em Seguir antes de entrar
      if (toFollow) window.rbOpenProfileOf(toFollow).then(() => { if (other?.handle === toFollow && !asked(other) && !other.blocked) toggleFollow(); });
      // Primeiro acesso: pede o @ uma vez por visita até a pessoa escolher.
      if (!user.handle && !sessionStorage.getItem('rb_handle_asked')) { sessionStorage.setItem('rb_handle_asked', '1'); openPickHandle(); }
    })
    .catch(() => {});
  }

  async function logout() {
    if (!await window.rbPopup({ title: 'Sair da sua conta?', text: 'Seus livros continuam salvos. É só entrar de novo com o Google para ver tudo.', ok: 'Sair', cancel: 'Cancelar' })) return;
    if (pending().length) await flushPend().catch(() => {});
    await window.rbPush?.off().catch(() => {}); // o celular para de receber as notificações desta conta
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); } catch { return oops(NO_NET, 'Você ainda está na conta'); }
    await dropCopy();
    lsSet('rb_guide', ''); lsSet('rb_tour', ''); lsSet('rb_awards', ''); lsSet('rb_visita', ''); // os primeiros passos são de quem estava na conta
    if (themeSaved) THEME_KEYS.forEach(k => lsSet(k, '')); // as cores estão na conta: não passam para a próxima pessoa que entrar aqui
    location.replace('/'); // o endereço ainda é o do perfil: recarregar abriria o perfil como visitante
  }
  logoutBtn.addEventListener('click', logout);

  // ---------- Perfil do leitor ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmt = n => Number(n).toLocaleString('pt-BR');
  // E-book: o progresso é pedido e mostrado em %, mas fica salvo como página (pct × total), e assim a barra, a previsão, o Foco e as estatísticas seguem iguais.
  // shortcut: em edição com menos de 100 páginas a % digitada pode voltar 1 ponto diferente; guardar a % se isso incomodar.
  const isEbook = b => b?.format === 'ebook';
  const pctOf = (cur, pages) => pages ? Math.min(100, Math.round(cur / pages * 100)) : 0;
  const pageOf = (pct, pages) => Math.round(pct / 100 * pages);
  const spotTxt = (b, cur, pages) => isEbook(b) ? `${pctOf(cur, pages)}% lido` : `Página ${fmt(cur)} de ${fmt(pages)}`;
  window.rbSpotTxt = spotTxt;
  const num = (v, text = fmt(v)) => `<span data-n="${v}">${text}</span>`; // número que sobe de 0 nas estatísticas (watchStats)
  const COLORS = ['var(--accent)', 'var(--sage)', 'var(--amber)', '#7A5C8E', '#4F7CA0', '#C46A8B'];
  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  // A imagem da capa não abriu: no lugar dela fica o título, como nos livros sem capa.
  window.rbNoCover = img => { const d = document.createElement('div'); d.className = 'ph'; d.append(Object.assign(document.createElement('b'), { textContent: img.alt })); img.replaceWith(d); };
  const cover = (b, extra = '') => `<div class="rbp-cover" data-key="${esc(bookKey(b))}">${b.coverUrl
    ? `<img src="${esc(window.rbThumb(b.coverUrl))}" alt="${esc(b.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="rbNoCover(this)">`
    : `<div class="ph"><b>${esc(b.title)}</b>${esc(b.author)}</div>`}${extra}</div>`;
  // Lidos do mais recente ao mais antigo; sem data vão no fim, em ordem alfabética. seq: a ordem que veio do servidor, no perfil de quem você não segue (sem datas).
  const byRecent = list => {
    const when = b => dateOf(b.date)?.getTime() ?? 0;
    return [...list].sort((x, y) => when(y) - when(x) || (x.seq ?? 0) - (y.seq ?? 0) || x.title.localeCompare(y.title, 'pt-BR'));
  };
  window.rbByRecent = byRecent;
  // Releitura: o livro é um só e guarda as leituras já terminadas em `past` ([{start, date, year}], da mais antiga à mais nova).
  // readingsOf: uma cópia por leitura terminada (of = o livro da estante). booksOnce: cada livro uma vez, com a leitura mais nova.
  const readingsOf = list => list.flatMap(b => [...(b.past || []).map((p, i) => ({ ...b, ...p, of: b, status: 'read', month: dateOf(p.date)?.getMonth() ?? null, currentPage: b.pages, pct: null, past: b.past.slice(0, i) })),
    ...(b.status === 'read' ? [b] : [])]);
  const booksOnce = list => [...new Map(list.map(r => [r.of || r, r])).values()];
  window.rbReadings = readingsOf;
  const countBy = (list, fn) => {
    const m = new Map();
    list.forEach(b => { const k = fn(b); if (k) m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  // Gênero que veio em inglês de outra fonte soma no nome que o nosso catálogo usa; os que não estão aqui ficam como vieram.
  const GENRE_PT = { fantasy: 'Fantasia', 'epic fantasy': 'Fantasia', 'sword and sorcery': 'Fantasia', 'dark fantasy': 'Fantasia Sombria', 'young adult': 'Jovem Adulto', 'young adult fiction': 'Jovem Adulto', 'juvenile fiction': 'Infantojuvenil',
    manga: 'Mangá', comics: 'Quadrinhos', 'graphic novels': 'Quadrinhos', 'comics & graphic novels': 'Quadrinhos', classics: 'Clássico', 'clássicos': 'Clássico', mystery: 'Mistério', thriller: 'Suspense', horror: 'Terror', 'science fiction': 'Ficção Científica',
    adventure: 'Aventura', lgbtq: 'LGBTQIA+', 'historical fiction': 'Ficção Histórica', 'contemporary': 'Ficção Contemporânea', psychology: 'Psicologia', philosophy: 'Filosofia', history: 'História', poetry: 'Poesia', essays: 'Ensaios e Crítica',
    biography: 'Biografia e Memórias', 'biografia & memórias': 'Biografia e Memórias', religion: 'Religião', 'self-help': 'Desenvolvimento Pessoal', nonfiction: 'Não Ficção', fiction: 'Ficção', dystopian: 'Distopia', 'literatura infanto-juvenil': 'Infantojuvenil' };
  const genrePt = g => GENRE_PT[(g || '').trim().toLowerCase()] || g;
  const hbars = (rows, total) => rows.map(([name, n], i) => `
    <div class="rbp-hbar"><strong>${esc(name)}</strong><small>${num(n)} • ${n / total < 0.005 ? '&lt;1' : num(Math.round(n / total * 100))}%</small>
      <div class="rbp-bar"><i style="width:${Math.max(4, n / rows[0][1] * 100)}%;background:${COLORS[i % COLORS.length]}"></i></div></div>`).join('');
  const card = (label, title, body) => `<section class="rbp-card"><p class="rbp-label">${label}</p><h3 class="rbp-title">${title}</h3>${body}</section>`;
  // Texto do seu perfil ou do perfil de outra pessoa.
  const T = (mine, theirs) => other ? theirs : mine;
  const first = () => esc((other?.name || '').split(' ')[0]);

  // Previsão de término "no seu ritmo": ritmo = páginas avançadas nos últimos 14 dias ÷ dias em que houve leitura (dia sem leitura não conta).
  // Hoje ainda não acabou: só entra na média se aumentar o ritmo, e o que falta ler hoje já conta para o término.
  function finishEstimate(b, log, today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })) {
    const days = Object.keys(log || {}), left = b.pages - b.currentPage;
    const sum = days.reduce((s, d) => s + log[d], 0);
    if (!days.length || sum <= 0 || !b.pages || left <= 0) return null;
    const now = log[today] || 0; // now < 0: correção de página, não leitura
    const past = days.filter(d => d !== today && log[d] > 0).length, read = past + (now > 0 ? 1 : 0);
    // Arredondado como aparece na tela, para a data sempre bater com o número mostrado.
    const pace = Math.max(1, Math.round(Math.max(sum / read, past && now >= 0 ? (sum - now) / past : 0)));
    const n = left <= pace ? 0 : Math.ceil((left - Math.max(0, pace - Math.max(0, now))) / pace);
    return { pace, days: n, date: new Date(Date.parse(today) + n * 864e5) };
  }
  window.rbFinishEstimate = finishEstimate;
  // Previsão pelo Foco: tempo por página das sessões cronometradas × páginas que faltam = tempo de leitura que falta.
  // A data sai do tempo lido no Foco por dia em que você leu (últimos 14 dias, dia sem Foco não conta), com a mesma regra de hoje do finishEstimate:
  // o que falta cabe num dia seu de leitura e no tempo até a meia-noite? Termina hoje, mesmo que você já tenha lido a sua média.
  function focusEstimate(b, f, at = Date.now()) {
    const today = new Date(at).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), left = b.pages - b.currentPage;
    if (!f || f.pages < 1 || f.sec < 1 || !b.pages || left <= 0) return null;
    const perPage = f.sec / f.pages, leftSec = Math.round(left * perPage), days = Object.keys(f.days || {}).filter(d => f.days[d] > 0);
    if (!days.length) return { perPage, leftSec, date: null };
    const sum = days.reduce((s, d) => s + f.days[d], 0), now = f.days[today] || 0, past = days.length - (now > 0 ? 1 : 0);
    const perDay = Math.max(60, sum / days.length, past ? (sum - now) / past : 0);
    const night = (Date.parse(`${today}T00:00:00-03:00`) + 864e5 - at) / 1000, room = Math.min(night, Math.max(0, perDay - now));
    const n = leftSec <= Math.min(night, perDay) ? 0 : Math.ceil((leftSec - room) / perDay);
    return { perPage, leftSec, perDay, days: n, date: new Date(Date.parse(today) + n * 864e5) };
  }
  window.rbFocusEstimate = focusEstimate;
  // 3725 s -> "1 h 2 min"; por página: 90 s -> "1 min 30 s".
  const dur = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  window.rbDur = dur;
  const perPageTxt = s => { s = Math.max(1, Math.round(s)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`; };
  // Data curta ("1 de jan."); o ano só aparece quando falta quase um ano ou mais.
  const whenHtml = e => e.days < 2 ? `Termina <b>${e.days ? 'amanhã' : 'hoje'}</b>`
    : `Termina por volta de <b>${e.date.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(e.days < 300 ? {} : { year: 'numeric' }) })}</b>`;
  function estimateHtml(b) {
    if (other || b.pct === null || b.pct >= 100) return '';
    // Curto de propósito. Com o Foco, o tempo de leitura que falta vem entre parênteses logo depois da data; sem ele, uma linha com o ritmo em páginas.
    const f = focusEstimate(b, focusData[bookKey(b)]), e = f?.date ? f : finishEstimate(b, bookDays[bookKey(b)]);
    if (!e && !f) return '<p class="rbp-eta">Atualize o progresso para ver quando termina.</p>';
    if (f && e) return `<p class="rbp-eta">${whenHtml(e)} (~${dur(f.leftSec).replace(/ /g, '\u00a0')})</p>`; // o tempo não quebra no meio
    const sub = f ? `Faltam ~${dur(f.leftSec)} de leitura` : isEbook(b) ? `~${Math.max(1, pctOf(e.pace, b.pages))}% por dia` : `${fmt(e.pace)} ${e.pace > 1 ? 'páginas' : 'página'} por dia`;
    return `<p class="rbp-eta">${e ? `${whenHtml(e)}<small>${sub}</small>` : sub}</p>`;
  }

  const emptyShelf = () => `<section class="rbp-card rbp-empty">
      <p class="rbp-label">Sua estante</p>
      <h3 class="rbp-title">Sua estante ainda está vazia</h3>
      <p class="rbp-sub">Importe o CSV do Maratona.app ou do Skoob e seu perfil se monta sozinho: livros lidos, leituras atuais e estatísticas.</p>
      <p class="rbp-sub" style="margin-top:8px">Não usa nenhum desses? Registre sua primeira leitura.</p>
      <div class="rbp-empty-actions">
        <button type="button" class="gf-pill" data-rbp-action="import">Importar minha estante <b aria-hidden="true">→</b></button>
        <button type="button" class="gf-apk-pill" data-rbp-action="register">Registrar primeira leitura</button>
      </div></section>`;
  // ---------- Primeira visita: trazer os livros, escolher os favoritos e criar a primeira arte ----------
  // Só começa em conta que entrou sem nenhum livro. Fica neste aparelho: rb_guide = 'on', 'sem-top' (pulou os favoritos) ou 'fim'.
  const endGuide = () => { if (lsGet('rb_guide')) { lsSet('rb_guide', 'fim'); renderProfile(); } };
  window.rbGuideArt = () => { if (me && myBooks().length) endGuide(); };
  const GUIDE_DO = { // ações dos passos, no Perfil e no Feed
    import: () => importCsv(), register: () => openRegisterReading(), 'edit-top': () => openEditTop(), 'guide-end': endGuide,
    'guide-skip': () => { lsSet('rb_guide', 'sem-top'); renderProfile(); },
    'guide-art': () => window.rbStudioArt(myBooks().some(b => b.status === 'read' && b.year) ? 'annual' : 'single')
  };
  $('rbfGuide').addEventListener('click', e => GUIDE_DO[e.target.closest('[data-rbp-action]')?.dataset.rbpAction]?.());
  function guideCard() {
    const at = lsGet('rb_guide'); if (!me || other || !at || at === 'fim') return '';
    const books = notAbandoned(myBooks()), read = books.some(b => b.status === 'read');
    const top = books.some(b => b.top), step = !books.length ? 1 : read && !top && at !== 'sem-top' ? 2 : 3;
    const btn = (action, label, main) => `<button type="button" class="${main ? 'gf-pill' : 'gf-apk-pill'}" data-rbp-action="${action}">${label}</button>`;
    const steps = [
      ['Traga seus livros', 'Importe a lista do Maratona.app, do Skoob ou de uma planilha, ou registre uma leitura.', btn('import', 'Importar lista', true) + btn('register', 'Registrar leitura')],
      ['Escolha seus favoritos', step === 3 && !top ? (read ? 'Você pulou este passo. Dá para escolher depois, no Top 3.' : 'Você escolhe quando terminar o primeiro livro.') : 'Três livros que abrem o seu perfil.', btn('edit-top', 'Escolher', true) + btn('guide-skip', 'Pular')],
      ['Crie sua primeira arte', 'Um Story pronto com as suas leituras.', btn('guide-art', 'Criar arte', true)]];
    return `<section class="rbp-card rbp-guide" aria-label="Primeiros passos"><div class="rbp-top-head"><div><p class="rbp-label">Primeiros passos</p><h3 class="rbp-title">${step === 1 ? 'Comece em três passos' : step === 2 ? 'Seus livros chegaram!' : 'Falta só a sua arte'}</h3></div>
      ${X_BTN.replace('data-close aria-label="Fechar"', 'data-rbp-action="guide-end" aria-label="Fechar os primeiros passos"')}</div>
      <ol>${steps.map(([t, p, b], i) => { const n = i + 1, done = n < step && (n !== 2 || top);
        return `<li class="${done ? 'is-done' : n === step ? 'is-now' : ''}"${n === step ? ' aria-current="step"' : ''}><i${done ? ' role="img" aria-label="Feito"' : ' aria-hidden="true"'}>${done ? '✓' : n}</i><div><b>${t}</b>${done ? '' : `<p>${p}</p>`}${n === step ? `<div class="rbp-guide-go">${b}</div>` : ''}</div></li>`; }).join('')}</ol></section>`;
  }
  // Minhas estantes: Top 3, Lidos | Meus livros, Abandonados e as estantes da pessoa, na ordem que ela escolheu (Mudar ordem, no app-4.js).
  // O que não está na ordem salva (estante nova) fica no fim, na ordem de sempre.
  const sortBlocks = (keys, saved) => { const at = k => { const i = (saved || []).indexOf(k); return i < 0 ? 1e4 + keys.indexOf(k) : i; }; return [...keys].sort((a, b) => at(a) - at(b)); };
  const BLOCK_NAMES = { top: 'Top 3 livros', read: 'Lidos e Meus livros', ab: 'Abandonados' };
  function shelvesWrap(blocks = {}) {
    const vis = shelvesNow().filter(s => !s.owned && !s.abandoned), byId = new Map(vis.map(s => [String(s.id), s])); // Meus livros e Abandonados vêm nos próprios blocos
    const keys = sortBlocks([...Object.keys(BLOCK_NAMES).filter(k => blocks[k]), ...byId.keys()], other ? other.shelfOrder : window.rbMyShelfOrder?.());
    if (other && !keys.length) return '';
    const head = `<div class="rbf-shelves-head"><div><p class="rbp-label">${other ? 'Estantes' : 'Minhas estantes'}</p><h3 class="rbp-title" style="margin:0">${other ? `Estantes de ${first()}` : 'Seus livros e listas'}</h3></div>
      ${other ? '' : `<div class="rbf-shelves-acts">${keys.length > 1 ? '<button type="button" class="rbf-btn sm" data-sh="order">Mudar ordem</button>' : ''}<button type="button" class="rbf-btn sm primary" data-sh="new">+ Nova estante</button></div>`}</div>`;
    return `<div id="rbpShelves" class="rbf-list">${head}${keys.map(k => byId.has(k)
      ? `<div data-block="${k}" data-name="${esc(byId.get(k).name)}" data-shelf-slot="${k}" style="display:contents"></div>` // o app-4.js desenha a estante aqui
      : `<div data-block="${k}" data-name="${BLOCK_NAMES[k]}" style="display:contents">${blocks[k]}</div>`).join('')}
      ${other || vis.some(s => s.kind === 'want') ? '' : '<p class="rbf-legal">Viu um livro legal? Toque em “Quero ler” e a estante aparece aqui.</p>'}</div>`;
  }
  function shelfPanel(books, read, reading) {
    const none = !books.length && !ownedUnread(read, reading).length; // quem só tem livros não lidos também vê a estante
    if (none && other) {
      return `<section class="rbp-card rbp-empty"><p class="rbp-label">Estante</p><h3 class="rbp-title">Estante vazia</h3>
        <p class="rbp-sub">${first()} ainda não importou as leituras.</p></section>` + shelvesWrap();
    }
    if (none) return (guideCard() ? '' : emptyShelf()) + shelvesWrap(); // os primeiros passos, no topo do perfil, já pedem os livros
    const seg = `<div class="rbp-seg is-tres" role="tablist" aria-label="Estante">${[['all', 'Estante'], ['sagas', 'Minhas sagas'], ['awards', 'Conquistas']].map(([v, l]) =>
      `<button type="button" role="tab" data-rbp-action="shelf-view" data-v="${v}" aria-selected="${shelfView === v}">${l}</button>`).join('')}</div>`;
    if (shelfView === 'sagas') return seg + sagasPanel(read, reading) + (books.length ? '' : shelvesWrap());
    if (shelfView === 'awards') return seg + (window.rbAwards?.panel(other?.handle, first()) || '');
    let html = seg; const blocks = {};
    if (reading.length) {
      const live = liveNow(), liveBook = live && reading.find(b => bookKey(b) === live.bookKey); // o livro do Foco vem primeiro
      html += card(liveBook ? '<span class="rbp-live"><i aria-hidden="true"></i>Ao vivo</span>' : 'Lendo agora',
        liveBook ? `Lendo neste momento há <em data-live-since="${live.since}">${clock(Math.max(0, Date.now() - live.since))}</em>` : `${reading.length === 1 ? T('Sua leitura atual', 'Leitura atual') : `${reading.length} leituras em andamento`}`,
        (liveBook ? [liveBook, ...reading.filter(b => b !== liveBook)] : reading).slice(0, 3).map(b => `<div class="rbp-reading" data-key="${esc(bookKey(b))}">${cover(b)}<div class="rbp-read-info">
          <h4>${esc(b.title)}</h4><p>${esc(b.author)}</p>
          ${b.pct !== null
            ? `<div class="rbp-row"><div class="rbp-bar" role="progressbar" aria-valuenow="${b.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${b.pct}%"></i></div><b>${b.pct}%</b></div>
               <p class="rbp-pages">${b.past?.length ? 'Releitura • ' : ''}${isEbook(b) ? `E-book • ${b.pct}% lido` : `${fmt(b.currentPage)} de ${fmt(b.pages)} páginas`}</p>${estimateHtml(b)}`
            : `<p class="rbp-pages">Lendo • informe o total de páginas da sua edição</p>`}
        </div>
          <div class="rbp-upd-row"><button type="button" class="rbp-chipbtn rbp-upd" ${other ? 'aria-haspopup="dialog">Ver livro' : 'data-rbp-action="pages"><span aria-hidden="true">+</span>Atualizar progresso'}</button>${!other && b.pct !== null ? `${((on = focusRun()?.key === bookKey(b)) => `<button type="button" class="rbp-chipbtn rbp-upd rbp-focus-btn${on ? ' is-on' : ''}" data-rbp-action="focus" title="${on ? 'Voltar ao Foco' : 'Foco: timer de leitura'}">${FOCUS_ICON}Modo foco</button>`)()}` : ''}</div></div>`).join('')); // os botões ficam embaixo, da capa até a porcentagem
    }
    const top = topThree(read), picked = read.some(b => b.top);
    if (top.length || (read.length && !other)) {
      blocks.top = `<section class="rbp-card"><div class="rbp-top-head"><div><p class="rbp-label">Top 3 livros</p><h3 class="rbp-title">${!top.length ? 'Escolha seus livros favoritos' : picked ? T('Seus livros favoritos', `Livros favoritos de ${first()}`) : T('Suas leituras mais bem avaliadas', 'Leituras mais bem avaliadas')}</h3></div>
        ${other ? '' : `<button type="button" class="rbp-chipbtn" data-rbp-action="edit-top">${top.length ? 'Editar' : 'Escolher'}</button>`}</div>
        ${top.length ? `<div class="rbp-shelf rbp-estante rbp-top3">${top.map((b, i) => `<button type="button" class="rbp-shelf-btn" data-key="${esc(bookKey(b))}" title="${esc(b.title)}">${amei(b) ? '<span class="rbp-etq is-stars is-amei" role="img" aria-label="AMEI">♥ AMEI</span>' : odiei(b) ? '<span class="rbp-etq is-stars is-odiei" role="img" aria-label="ODIEI">💔 ODIEI</span>' : b.rating > 0 ? `<span class="rbp-etq is-stars" role="img" aria-label="Nota ${b.rating.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de 5"><i style="--nota:${Math.min(100, b.rating * 20)}%">★★★★★</i></span>` : ''}${cover(b)}<span class="rbp-plq">${i + 1}º</span></button>`).join('')}</div>` : ''}</section>`;
    }
    // Card dos lidos com a chave Lidos | Meus livros: Meus livros junta os lidos, o que está lendo e os que a pessoa tem e ainda não leu.
    const mine = minePanel(read, reading), view = readView || (books.length ? 'read' : 'mine'); // só com não lidos, abre direto em Meus livros
    if (read.length || mine.count) {
      const shelf = view === 'mine' ? mine.shelf : [...reading.map(b => ({ ...b, now: true })), ...byRecent(read.filter(b => !b.of))]; // relendo: aparece só entre os que está lendo
      const shown = showAllRead ? shelf : shelf.slice(0, 15); // 15 enche as prateleiras de 3 (celular) e de 5 (computador)
      const add = other ? '' : '<button type="button" class="gf-pill rbp-mine-add" data-rbp-action="mine-add" aria-label="Adicionar livro" title="Adicionar livro"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>';
      const sw = `<div class="rbp-seg rbp-read-seg"><div role="tablist" aria-label="Livros">${[['read', 'Lidos'], ['mine', 'Meus livros']].map(([v, l]) =>
        `<button type="button" role="tab" data-rbp-action="read-view" data-v="${v}" aria-selected="${view === v}">${l}</button>`).join('')}</div>${add}</div>`;
      const sub = view === 'mine' ? `<p class="rbp-sub rbp-read-sub">${mine.count} ${mine.count === 1 ? 'livro' : 'livros'}: ${read.length} ${read.length === 1 ? 'lido' : 'lidos'}${mine.fresh ? `, ${mine.fresh} lendo` : ''}, ${mine.unread} ${mine.unread === 1 ? 'não lido' : 'não lidos'}</p>`
        : `<p class="rbp-sub rbp-read-sub">${read.length} ${read.length === 1 ? 'livro lido' : 'livros lidos'}</p>`;
      const pct = view === 'mine' ? donePct(read.length, mine.count) : null;
      const empty = view === 'mine' && !mine.unread && !other ? '<p class="rbp-hint" style="margin:0 0 12px">Toque no + para colocar os livros que você tem e ainda não leu.</p>' : '';
      blocks.read = `<section class="rbp-card"><div class="rbp-mine-head">${sw}</div>${sub}${pct === null ? '' : doneBar(pct)}${empty}
        <div class="rbp-shelf rbp-estante">${shown.map(b => b.owned
          ? `<button type="button" class="rbp-shelf-btn" data-rbp-action="owned-book" data-i="${b.i}" title="${esc(b.title)} • não lido"><span class="rbp-etq">Não lido</span>${cover(b)}</button>`
          : `<button type="button" class="rbp-shelf-btn" data-rbp-action="book" data-key="${esc(bookKey(b))}" title="${esc(b.title)} • ${b.pages ? fmt(b.pages) + ' páginas' : 'sem páginas'}">${b.now ? `<span class="rbp-etq is-now">${b.past?.length ? 'Relendo' : 'Lendo'}</span>` : view === 'mine' ? readTag(b) : rateTag(b)}${cover(b)}</button>`).join('')}</div>
         ${shelf.length > 15 ? `<button type="button" class="rbp-more" data-rbp-action="more">${showAllRead ? 'Mostrar menos' : `Ver todos (${shelf.length})`}</button>` : ''}</section>`;
    }
    if (abandonedList.length) {
      blocks.ab = card('Abandonados', `${abandonedList.length} ${abandonedList.length === 1 ? 'livro abandonado' : 'livros abandonados'}`,
        `<div class="rbp-shelf rbp-estante is-velha">${abandonedList.map(b => `<button type="button" class="rbp-shelf-btn rbp-ab" data-rbp-action="ab-book" data-i="${b.i}" title="${esc(b.title)} • abandonado"><span class="rbp-etq">Abandonado</span>${cover(b)}</button>`).join('')}</div>`);
    }
    return html + shelvesWrap(blocks);
  }

  // ---------- Livro chegando na estante: quem acabou de entrar (ou de ser terminado) desce até a prateleira quando ela aparece na tela ----------
  const LAND_MS = 700, landing = new Map(); // chave do livro -> quando começou a descer (0 = ainda esperando)
  let landIO = null;
  function landBooks() {
    landIO?.disconnect(); if (!landing.size || other) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return landing.clear();
    const drop = el => {
      const k = el.dataset.key, t0 = landing.get(k) || performance.now(); landing.set(k, t0); el.style.visibility = '';
      const a = el.animate([{ transform: 'translateY(-64px)', opacity: 0, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', opacity: 1, offset: 0.55, easing: 'ease-out' },
        { transform: 'translateY(-7px)', offset: 0.76, easing: 'ease-in' }, { transform: 'none' }], LAND_MS);
      a.currentTime = performance.now() - t0; a.onfinish = () => landing.delete(k);
    };
    landIO = new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting && !document.querySelector('dialog[open]')) { io.unobserve(e.target); drop(e.target); } }), { threshold: 0.5 });
    $('rbProfile').querySelectorAll('.rbp-estante:not(.rbp-top3, .is-velha) .rbp-cover').forEach(el => {
      if (!landing.has(el.dataset.key)) return;
      if (landing.get(el.dataset.key)) return drop(el); // o perfil foi redesenhado no meio: continua de onde estava
      el.style.visibility = 'hidden'; landIO.observe(el);
    });
  }
  document.addEventListener('close', () => setTimeout(landBooks), true); // pop-up fechado: a estante voltou a aparecer

  // ---------- Top 3: os livros que a pessoa escolheu (b.top = 1, 2 ou 3, salvo com a estante); lugar vazio fica com o mais bem avaliado ----------
  function topThree(read) {
    const slots = [1, 2, 3].map(n => read.find(b => b.top === n)), used = new Set(slots.filter(Boolean).map(bookKey));
    const best = read.filter(b => b.rating > 0).sort((a, b) => b.rating - a.rating).filter(b => { const k = bookKey(b); return !used.has(k) && used.add(k); });
    return slots.map(b => b || best.shift()).filter(Boolean);
  }
  function openEditTop() {
    const seen = new Set(), read = byRecent(booksOnce(readingsOf(window.rbMyBooks()))).filter(b => { const k = bookKey(b); return !seen.has(k) && seen.add(k); });
    const byKey = new Map(read.map(b => [bookKey(b), b]));
    const now = topThree(read), slots = [0, 1, 2].map(i => now[i] ? bookKey(now[i]) : ''); // abre com os mesmos três que o perfil mostra
    let at = Math.max(0, slots.indexOf(''));
    openDialog('Editar Top 3', `<form class="rbp-topf">
      <div class="rbp-dlg-head"><h3>Seu Top 3</h3>${X_BTN}</div>
      <p class="rbp-hint">Toque num lugar e depois no livro. Lugar vazio fica com o seu livro mais bem avaliado.</p>
      <div class="rbp-top3" data-slots></div>
      <div class="rbp-input"><input name="q" type="search" placeholder="Buscar nos seus lidos" aria-label="Buscar nos seus lidos" autocomplete="off"></div>
      <div class="rbp-shelf rbp-top-list" data-list></div>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err'), list = d.querySelector('[data-list]');
      const drawSlots = () => { d.querySelector('[data-slots]').innerHTML = slots.map((k, i) => `<div class="rbp-top-slot"><button type="button" class="rbp-shelf-btn" data-slot="${i}" aria-pressed="${at === i}" aria-label="${i + 1}º lugar: ${k ? esc(byKey.get(k).title) : 'vazio'}">${k
        ? cover(byKey.get(k), `<span class="rbp-rank">#${i + 1}</span>`) : `<div class="rbp-cover rbp-top-empty"><span>${i + 1}º</span></div>`}</button>${k ? `<button type="button" class="rbp-bked-link" data-off="${i}">Tirar</button>` : ''}</div>`).join(''); };
      const drawList = () => {
        const flat = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
        const q = flat(f.q.value), hits = read.filter(b => flat(`${b.title} ${b.author}`).includes(q)).slice(0, 60); // shortcut: 60 capas por vez; o resto pela busca
        list.innerHTML = hits.length ? hits.map(b => { const k = bookKey(b), n = slots.indexOf(k) + 1; return `<button type="button" class="rbp-shelf-btn" data-pick="${esc(k)}" title="${esc(b.title)}">${cover(b, n ? `<span class="rbp-rank">#${n}</span>` : '')}</button>`; }).join('') : '<p class="rbp-hint">Nenhum livro lido com esse nome.</p>';
      };
      drawSlots(); drawList();
      f.q.addEventListener('input', drawList);
      d.addEventListener('click', e => {
        const s = e.target.closest('[data-slot]'), off = e.target.closest('[data-off]'), p = e.target.closest('[data-pick]');
        if (s) { at = Number(s.dataset.slot); return drawSlots(); }
        if (off) { at = Number(off.dataset.off); slots[at] = ''; }
        else if (p) {
          const from = slots.indexOf(p.dataset.pick); // livro que já está em outro lugar: os dois trocam
          if (from >= 0) slots[from] = slots[at];
          slots[at] = p.dataset.pick;
          const free = slots.indexOf(''); if (free >= 0) at = free;
        } else return;
        drawSlots(); drawList();
      });
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        const books = myBooks().map(b => ({ ...b, top: slots.indexOf(bookKey(b)) + 1 }));
        try { await api('/api/library', books); myLibrary = books; if (window.rbShelfFromCsv) mergeBase = books; d.close(); renderProfile(); }
        catch (ex) { err.textContent = ex.message || 'Não foi possível salvar. Tente de novo.'; err.hidden = false; btn.disabled = false; }
      });
    });
  }

  // ---------- Meus livros: os lidos, o que está lendo e os que a pessoa tem e ainda não leu ----------
  // Os não lidos ficam na estante "Meus livros" (na conta); quem adiciona é a própria pessoa, buscando por nome ou ISBN.
  let ownedList = [], abandonedList = [], shelvesAsked = false;
  window.rbShelvesChanged = () => { if ((activeTab === 'shelf' || activeTab === 'stats') && !other) renderProfile(); };
  function shelvesNow() {
    const list = other ? other.shelves : window.rbMyShelves?.();
    if (!other && !list && !shelvesAsked && window.rbShelvesCall) { shelvesAsked = true; window.rbShelvesCall().catch(() => {}); }
    return list || [];
  }
  // Abandonados: estante "Abandonados" da conta. Esses livros saem de Lendo e de Lidos.
  // Livro de estante com as edições da pessoa (capa trocada e páginas da edição).
  const shelfBook = (b, sh, i, extra) => {
    const x = { title: b.title, author: b.author || '', coverUrl: b.cover || '', cover0: b.cover || '', pages: 0, key: b.key, shelfId: sh.id, i, ...extra };
    const e = window.rbBookEdits.get(bookKey(x)); if (!e) return x;
    if (e.pages) x.pages = e.pages;
    if (e.cover) x.coverUrl = e.cover;
    if (e.isbn != null) x.isbn = e.isbn;
    return x;
  };
  function abandonedOf() {
    const ab = shelvesNow().find(sh => sh.abandoned);
    abandonedList = (ab?.books || []).map((b, i) => shelfBook(b, ab, i, { abandoned: true }));
    return abandonedList;
  }
  const notAbandoned = list => { const ks = new Set(abandonedList.map(bookKey)); return ks.size ? list.filter(b => !ks.has(bookKey(b))) : list; };
  // Ao importar o CSV: os não lidos vão para Meus livros e os abandonados para Abandonados.
  // Resenhas do CSV, em levas: vão para as avaliações e viram posts com a data da resenha ou, sem ela, a da leitura.
  // Livro do arquivo do Skoob só com estrelas também vai para as avaliações, sem virar post.
  async function importReviews(list) {
    const iso = s => (s || '').split('/').reverse().join('-'), rows = list.map(b => ({ bookKey: bookKey(b), title: b.title, author: b.author || '',
      cover: String(b.coverUrl || '').startsWith('https://') ? b.coverUrl : '', genre: b.genreResolved || b.explicitGenre || '', rating: half(b.rating), body: b.review, date: iso(b.reviewDate || b.dateFormatted || b.startDateFormatted) }));
    let added = 0; const written = rows.some(r => r.body);
    try {
      for (let i = 0; i < rows.length; i += 40) {
        const r = await fetch('/api/reviews', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reviews: rows.slice(i, i + 40) }) });
        if (!r.ok) throw new Error(r.status);
        added += (await r.json()).added;
      }
      if (written) window.rbToast?.(added ? `${added} ${added === 1 ? 'resenha importada' : 'resenhas importadas'}` : 'Suas resenhas já estavam no RetroBook');
    } catch { window.rbToast?.('Algumas resenhas não entraram. Importe o arquivo de novo: nada se repete.'); }
    loadReviews();
  }
  // Comentários do histórico e citações do Skoob viram posts na data original. Em ordem, para os do mesmo dia não se embaralharem.
  async function importSkoobPosts(list) {
    const rows = list.flatMap(b => (b.posts || []).map(p => ({ ...p, title: b.title, author: b.author || '', cover: String(b.coverUrl || '').startsWith('https://') ? b.coverUrl : '', genre: b.genreResolved || b.explicitGenre || '' })))
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    try { for (let i = 0; i < rows.length; i += 40) await api('/api/skoob', { posts: rows.slice(i, i + 40) }, 'POST'); }
    catch { window.rbToast?.('Alguns posts do Skoob não entraram. Importe o arquivo de novo: nada se repete.'); }
  }
  // Histórico do Skoob: cada registro marca o dia como lido e soma as páginas avançadas desde o registro anterior do livro (o primeiro é só o ponto de partida).
  async function importDays(list) {
    const days = {};
    for (const b of list) { let last = 0; for (const r of b.readLog || []) { days[r.date] = (days[r.date] || 0) + (last && r.page > last ? r.page - last : 0); last = Math.max(last, r.page); } }
    const rows = Object.entries(days).map(([day, pages]) => ({ day, pages }));
    if (!rows.length) return;
    try {
      const { days: added } = await api('/api/skoob', { days: rows.sort((a, b) => a.day < b.day ? -1 : 1).slice(-3000) }, 'POST'); // o servidor compara as sequências e fica com a maior
      if (added) loadBookEdits();
    } catch { window.rbToast?.('Os dias de leitura do Skoob não entraram. Importe o arquivo de novo: nada se repete.'); }
  }
  // A página que veio no CSV vira o ponto de partida do livro na conta: sem ela, a próxima atualização não teria de onde contar as páginas.
  const pageKnown = new Set(); // livros com página no CSV: não pergunta "Em qual página você está?"
  async function importPages(list) {
    const mine = new Map([...(mergeBase || []), ...(myLibrary || [])].map(b => [bookKey(b), b]));
    const rows = list.filter(b => b.status === 'currently-reading' && b.hasCsvProgress && b.pages > 0 && b.currentPage > 0 && mine.get(bookKey(b))?.status !== 'read');
    rows.forEach(b => pageKnown.add(bookKey(b)));
    for (const b of rows) {
      const k = bookKey(b), e = window.rbBookEdits.get(k);
      try {
        if (!(e?.currentPage >= b.currentPage)) { const { book } = await api('/api/books', { bookKey: k, pages: b.pages, currentPage: Math.min(b.currentPage, b.pages), baseline: true }); window.rbBookEdits.set(k, { ...e, ...book }); }
        (b.src || b).hasCsvProgress = false; // daqui em diante vale a página da conta
      } catch {}
    }
    if (rows.length) { window.rbRefreshStats?.(); window.rbSyncLibrary(); }
  }
  // O autor faz parte da chave do livro: o que a conta já tem (mesmo nome, ou mesmo título e ISBN) entra com o autor de lá, senão viraria um segundo livro, sem a resenha e os dias.
  // keepAuthor: a busca de capas não troca o autor pela grafia do nosso catálogo.
  function keepAuthors(list, mine) {
    const keys = new Set(mine.map(bookKey)), code = b => isbn13(anIsbn(b) || window.rbBookEdits.get(bookKey(b))?.isbn), same = b => `${code(b)}|${bookKey({ title: b.title })}`;
    const byIsbn = new Map(mine.filter(code).map(b => [same(b), b.author || '']));
    for (const b of list) {
      if (!keys.has(bookKey(b)) && !aliases.has(bookKey(b))) { if (!code(b) || !byIsbn.has(same(b))) continue; b.author = byIsbn.get(same(b)); }
      b.keepAuthor = true;
    }
  }
  window.rbKeepAuthors = async list => {
    if (!me) return;
    if (!window.rbMyShelves?.()) await window.rbShelvesCall?.().catch(() => {});
    keepAuthors(list, [...(mergeBase || []), ...(shelvesNow() || []).flatMap(sh => sh.books)]);
  };
  window.rbImportExtras = async (list, withReviews) => {
    if (!me || !window.rbShelvesCall) return;
    if (!window.rbMyShelves()) await window.rbShelvesCall().catch(() => {});
    // Livro com o nome trocado aqui entra com o nome novo (senão voltaria repetido); o excluído não volta.
    const known = new Map([...myBooks(), ...(shelvesNow() || []).flatMap(sh => sh.books)].map(b => [bookKey(b), b]));
    list = list.flatMap(b => {
      const k = bookKey(b); if (known.has(k) || !aliases.has(k)) return [b];
      const now = known.get(aliases.get(k)); return now ? [{ ...b, title: now.title, author: now.author || '', src: b }] : [];
    });
    await importPages(list);
    await importDays(list);
    if (withReviews) await importSkoobPosts(list);
    const reviewed = list.filter(b => b.title && (withReviews && b.review || b.fromSkoob && b.status === 'read' && half(b.rating))).map(b => withReviews ? b : { ...b, review: '' });
    if (reviewed.length) await importReviews(reviewed);
    if (withReviews && list.some(b => b.posts?.length)) window.rbReloadFeed?.();
    const rows = list.filter(b => ['to-read', 'owned', 'dnf'].includes(b.status) && b.title);
    const have = new Set([...(mergeBase || []), ...(myLibrary || []), ...abandonedList].map(bookKey)); // já lido, lendo ou abandonado na conta: não volta para Quero ler
    const pick = f => rows.filter(f).map(b => ({ title: b.title, author: b.author || '', cover: String(b.coverUrl || '').startsWith('https://') ? b.coverUrl : '' }));
    const unread = pick(b => b.status === 'owned' || (b.status === 'to-read' && b.owned)), want = pick(b => b.status === 'to-read' && !have.has(bookKey(b))), dnf = pick(b => b.status === 'dnf');
    try {
      if (unread.length) await window.rbShelvesCall({ action: 'addMany', owned: true, books: unread });
      if (want.length) await window.rbShelvesCall({ action: 'addMany', want: true, books: want });
      if (dnf.length) await window.rbShelvesCall({ action: 'addMany', abandoned: true, books: dnf });
    } catch {}
    await saveIsbns(rows.map(b => ({ bookKey: bookKey(b), isbn: anIsbn(b) })), true).catch(() => {});
    // Páginas: as do CSV; sem elas, busca pelo ISBN. Livro que já tem páginas salvas na conta fica como está.
    const todo = rows.filter(b => !window.rbBookEdits.get(bookKey(b))?.pages);
    for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(async b => {
      let isbns = b.isbns || [], pages = b.pages > 0 ? b.pages : 0;
      if (!pages && !isbns.length) { const ed = await window.rbFindEdition?.(b.title, b.author).catch(() => null); isbns = ed?.isbns || []; pages = ed?.pages || 0; } // sem ISBN: acha a edição pelo nome
      if (!pages && isbns.length) pages = await window.rbFindPages?.(isbns).catch(() => 0);
      if (pages > 0 && pages <= 20000) await savePagesOnly(bookKey(b), Math.round(pages));
    }));
    if (todo.length) renderProfile();
  };
  // Os livros de Meus livros que a pessoa ainda não leu (nem está lendo nem abandonou).
  function ownedUnread(read, reading) {
    const owned = shelvesNow().find(sh => sh.owned);
    const have = new Set([...read, ...reading, ...abandonedList].map(bookKey));
    ownedList = (owned?.books || []).filter(b => !have.has(bookKey(b))).map((b, i) => shelfBook(b, owned, i, { owned: true }));
    return ownedList;
  }
  // Etiqueta dos lidos em Meus livros: "Lido - 4,5 ★" ou, sem nota, só "Lido".
  const readTag = b => amei(b) ? '<span class="rbp-etq is-amei" role="img" aria-label="Lido, AMEI">Lido <i>♥</i></span>' : odiei(b) ? '<span class="rbp-etq is-odiei" role="img" aria-label="Lido, ODIEI">Lido <i>💔</i></span>' : b.rating > 0 ? `<span class="rbp-etq is-nota" role="img" aria-label="Lido, nota ${fmtRate(b.rating)} de 5">Lido - ${fmtRate(b.rating)} <i>★</i></span>` : '<span class="rbp-etq">Lido</span>';
  // Na aba Lidos o marca-página traz só a nota (ou o AMEI); sem nota, "Lido".
  const rateTag = b => amei(b) ? '<span class="rbp-etq is-amei" role="img" aria-label="AMEI"><i>♥</i> AMEI</span>' : odiei(b) ? '<span class="rbp-etq is-odiei" role="img" aria-label="ODIEI"><i>💔</i> ODIEI</span>' : b.rating > 0 ? `<span class="rbp-etq is-nota" role="img" aria-label="Nota ${fmtRate(b.rating)} de 5">${fmtRate(b.rating)} <i>★</i></span>` : '<span class="rbp-etq">Lido</span>';
  function minePanel(read, reading) {
    ownedUnread(read, reading);
    // Ordem: lendo, depois os não lidos, depois os lidos do mais recente ao mais antigo.
    const shelf = [...reading.map(b => ({ ...b, now: true })), ...ownedList, ...byRecent(read.filter(b => !b.of))];
    const fresh = reading.filter(b => !b.past?.length).length; // quem está relendo já conta nos lidos
    return { shelf, fresh, unread: ownedList.length, count: read.length + fresh + ownedList.length };
  }
  // Progresso da prateleira: lidos ÷ todos de Meus livros (lidos, lendo e não lidos). Arredonda para baixo: 100% só com tudo lido.
  // No perfil de outra pessoa, só quando a estante Meus livros dela está visível; sem ela, pareceria que a pessoa leu tudo.
  const donePct = (done, count) => count && (!other || shelvesNow().some(sh => sh.owned)) ? Math.floor(done / count * 100) : null;
  const doneBar = pct => `<div class="rbp-row rbp-done"><div class="rbp-bar" role="progressbar" aria-label="Progresso da prateleira" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><b>${num(pct)}% concluído</b></div>`;
  function shelfProgressCard(read, reading) {
    const { count } = minePanel(read, reading), pct = donePct(read.length, count), left = count - read.length;
    return pct === null ? '' : card('Progresso da prateleira', `${T('Você', first())} já leu <em>${num(read.length)} de ${fmt(count)}</em> ${count === 1 ? 'livro' : 'livros'} que tem`,
      `${doneBar(pct)}<p class="rbp-sub">${left ? `${left === 1 ? 'Falta 1 livro' : `Faltam ${fmt(left)} livros`} para terminar a prateleira` : 'Prateleira completa: todos os livros foram lidos'}</p>`);
  }
  // Começar a ler (de Meus livros) ou voltar a ler (de Abandonados): o livro entra em Lendo e sai da estante de onde veio.
  async function startReading(b) {
    const k = bookKey(b), prev = myBooks().find(x => bookKey(x) === k);
    const e = window.rbBookEdits.get(k) || {}, pages = e.pages || b.pages || prev?.pages || 0;
    const cur = prev?.status === 'reading' ? Math.min(prev.currentPage || 0, pages || Infinity) : 0;
    const today = new Date().toLocaleDateString('sv-SE').split('-').reverse().join('/');
    const book = { title: b.title, author: b.author || '', coverUrl: String(b.cover0 || b.coverUrl || '').startsWith('https://') ? (b.cover0 || b.coverUrl) : (prev?.coverUrl || ''), pages,
      isbn: prev?.isbn || e.isbn || '', genre: prev?.genre || '', start: prev?.status === 'reading' && prev.start ? prev.start : today, status: 'reading', rating: 0,
      date: '', year: null, month: null, series: prev?.series || '', saga: prev?.saga || null, ...(prev?.past?.length ? { past: prev.past } : {}), currentPage: cur, pct: pages ? Math.round(cur / pages * 100) : null };
    const books = [...myBooks().filter(x => bookKey(x) !== k), book];
    const r = await putLibrary(books);
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Não foi possível salvar. Tente de novo.');
    landing.set(k, 0);
    myLibrary = books; if (window.rbShelfFromCsv) mergeBase = books;
    applySagas(await r.json().catch(() => null));
    if (pages && !prev) { const { book: ed } = await api('/api/books', { bookKey: k, pages, currentPage: 0, baseline: true }); window.rbBookEdits.set(ed.bookKey, { ...(window.rbBookEdits.get(ed.bookKey) || {}), ...ed }); }
    await window.rbShelvesCall({ action: 'remove', shelfId: b.shelfId, key: b.key }); // já renderiza de novo
  }
  // Pop-up de um livro de Meus livros (não lido) ou de Abandonados: detalhes, lápis para capa e páginas, e começar ou voltar a ler.
  function openShelfBook(b) {
    if (other) return openOtherBook(b);
    const owned = !!b.owned, inSaga = takeSagaHere();
    openDialog(b.title, `<div class="rbp-bk">
      <div class="rbp-bk-bar"><button type="button" class="rbp-x" data-edit aria-label="Editar livro" title="Editar livro">${PENCIL}</button>${X_BTN}</div>
      <div class="rbp-bk-hero">${cover(b)}<h3>${esc(b.title)}</h3>${b.author ? `<p>${esc(b.author)}</p>` : ''}</div>
      <dl class="rbp-bk-facts">${bookFacts({ pages: b.pages, isbn: b.isbn, mine: true })}</dl>
      <p class="rbp-hint" style="text-align:center;margin-top:14px">${owned ? 'Está em Meus livros, ainda não lido.' : 'Você abandonou este livro.'}</p>
      <button type="button" class="gf-pill rbp-bk-want" data-start>${owned ? 'Começar a ler' : 'Voltar a ler'}</button>
      ${owned ? '' : '<button type="button" class="gf-apk-pill rbp-bk-want" data-back style="margin-top:8px">Tirar de Abandonados</button>'}
      ${sagaOutBtn(inSaga)}
    </div>`, d => {
      d.addEventListener('click', async e => {
        if (e.target.closest('[data-edit]')) { d.close(); return openBookEdit(b); }
        if (e.target.closest('[data-out]')) { d.close(); return sagaDrop(inSaga); }
        if (e.target.closest('[data-start]')) {
          const btn = e.target.closest('[data-start]'); btn.disabled = true;
          try { await startReading(b); d.close(); window.rbToast?.(`“${b.title}” agora está em Lendo`); }
          catch (ex) { btn.disabled = false; window.rbToast?.(ex.message); }
        }
        if (e.target.closest('[data-back]')) {
          d.close();
          try { await window.rbShelvesCall({ action: 'remove', shelfId: b.shelfId, key: b.key }); window.rbToast?.(`“${b.title}” saiu de Abandonados`); } catch (ex) { window.rbToast?.(ex.message); }
        }
      });
      window.rbSynMount?.(d.querySelector('.rbp-bk-hero'), b);
      if (b.pages || !window.rbSearchBooks) return;
      const plain = x => bookKey({ title: String(x || '').replace(/\s*[(:].*$/, '') });
      window.rbSearchBooks(`${b.title} ${b.author || ''}`.trim()).then(list => {
        const hit = list.find(x => plain(x.title) === plain(b.title) && x.pages);
        if (hit) { b.pages = hit.pages; d.querySelector('.rbp-bk-facts').innerHTML = bookFacts({ pages: hit.pages, year1: hit.year, isbn: b.isbn, mine: true }); }
      }).catch(() => {});
    });
  }
  const openOwnedBook = openShelfBook, openAbandonedBook = openShelfBook;
  // ISBN dos livros fora das leituras (o dos lidos e lendo fica no próprio livro). keep: só preenche os que não têm.
  const anIsbn = b => [b.isbn13, b.isbn, b.isbn10, ...(b.isbns || [])].map(i => String(i || '').replace(/[\s-]/g, '').toUpperCase()).find(i => /^(\d{9}[\dX]|\d{13})$/.test(i)) || '';
  async function saveIsbns(list, keep) {
    const books = [...new Map(list.filter(x => x.bookKey && (!keep || (x.isbn && window.rbBookEdits.get(x.bookKey)?.isbn == null))).map(x => [x.bookKey, x])).values()];
    for (let i = 0; i < books.length; i += 500) {
      const part = books.slice(i, i + 500);
      await api('/api/books', { action: 'isbn', books: part, ...(keep ? { keep } : {}) }, 'POST');
      part.forEach(x => window.rbBookEdits.set(x.bookKey, { ...(window.rbBookEdits.get(x.bookKey) || { bookKey: x.bookKey }), isbn: x.isbn }));
    }
  }
  // Livro que entrou numa lista já com ISBN: guarda junto.
  window.rbKeepIsbn = b => saveIsbns([{ bookKey: bookKey(b), isbn: anIsbn(b) }], true).catch(() => {});
  // Páginas de um livro que ainda não está sendo lido (Meus livros, Abandonados): fica nas correções, sem página atual.
  async function savePagesOnly(k, pages) {
    try { const { book: ed } = await api('/api/books', { bookKey: k, pages, currentPage: null, baseline: true }); window.rbBookEdits.set(ed.bookKey, { ...(window.rbBookEdits.get(ed.bookKey) || {}), ...ed }); } catch {}
  }
  // O + de Lidos e Meus livros: busca por nome, ISBN ou câmera; Adicionar pergunta se a pessoa já leu ou se tem e não leu.
  function openAddOwned() {
    openDialog('Adicionar livro', `<form class="rbp-mine-form">
      <div class="rbp-dlg-head"><h3>Adicionar livro</h3>${X_BTN}</div>
      <p class="rbp-hint" style="margin:2px 0 12px">Busque pelo nome do livro, pelo autor ou pelo ISBN.</p>
      <div class="rbp-ask-in" style="margin:0"><div class="rbp-input"><input name="q" type="search" placeholder="Ex.: O Rei Perverso ou 9788501116536" autocomplete="off" enterkeyhint="search" required></div>
        <button type="submit" class="gf-pill">Buscar</button></div>
      <button type="button" class="rbp-chipbtn" data-scan style="justify-content:center;min-height:44px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8V5a1 1 0 0 1 1-1h3M17 4h3a1 1 0 0 1 1 1v3M21 16v3a1 1 0 0 1-1 1h-3M7 20H4a1 1 0 0 1-1-1v-3M7 8v8M10.5 8v8M14 8v8M17 8v8"/></svg>Ler código de barras</button>
      <div class="rbp-mine-results" data-results></div>
    </form>`, d => {
      const f = d.querySelector('form'), box = d.querySelector('[data-results]');
      let found = [];
      setTimeout(() => f.q.focus(), 50);
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const q = f.q.value.trim(); if (!q) return;
        box.innerHTML = '<p class="rbp-hint rbp-mine-wait">Buscando…</p>';
        // Cada edição vem numa linha, com o número de páginas, para escolher a edição certa.
        try { found = await window.rbSearchHardcover(q, true); if (!found.length && window.rbSearchBooks) found = await window.rbSearchBooks(q); } catch { found = []; }
        found = found.slice(0, 12);
        const mine = new Set([...myBooks().map(bookKey), ...ownedList.map(bookKey)]);
        box.innerHTML = found.length ? found.map((b, i) => `<div class="rbp-mine-hit">${cover({ title: b.title, author: b.author, coverUrl: b.coverUrl })}
            <div><b>${esc(b.title)}</b><span>${esc(b.author || '')}</span>
              <span class="rbp-mine-ed">${b.pages ? `<strong>${fmt(b.pages)} páginas</strong>` : 'Páginas não informadas'}${b.publisher ? ` • ${esc(b.publisher)}` : ''}${b.year ? ` • ${esc(b.year)}` : ''}</span></div>
            ${mine.has(bookKey(b)) ? '<em>Já está</em>' : `<button type="button" class="rbp-chipbtn" data-add="${i}">Adicionar</button>`}</div>`).join('')
          : '<p class="rbp-hint rbp-mine-wait">Nenhum livro encontrado. Tente outro nome ou o ISBN com 13 números.</p>';
      });
      box.addEventListener('click', e => {
        const btn = e.target.closest('[data-add]'); if (!btn) return;
        openRegisterReading(found[Number(btn.dataset.add)], () => btn.replaceWith(Object.assign(document.createElement('em'), { textContent: 'Adicionado' })));
      });
    });
  }

  // ---------- Minhas sagas: todos os volumes de cada saga juntos, na ordem da saga ----------
  // De onde vem a saga: o lugar na saga que o catálogo achou pelo ISBN (b.saga), a série do CSV ou "(Saga, #2)" no título. Nada precisa ser importado de novo.
  // Mangá e HQ trazem a saga e o número no título: "Naruto Gold, Vol. 17", "Absolute Batman #6", "Berserk - Volume 3".
  const volTitle = t => { const m = /^(.*?[\p{L}\p{N}!?.)])[\s,:;–—-]*(?:\bvol(?:ume)?\b\.?|\btomo\b|#)\s*(\d{1,3}(?:\.\d)?)(?!\d|[\d.]*\s*[-–]\s*\d)/iu.exec(t || ''); return m && !seriesOf(t) ? { name: m[1].trim(), pos: Number(m[2]) } : null; };
  const volOf = t => Number((/#\s*([\d.]+)\)\s*$/.exec(t || '') || [])[1]) || volTitle(t)?.pos || 0;
  const cleanTitle = t => String(t || '').replace(/\s*\([^()]*#\s*[\d.]+\)\s*$/, '');
  const sagaKnown = b => b.saga?.name || b.series || seriesOf(b.title);
  const sagaRaw = b => sagaKnown(b) || volTitle(b.title)?.name || '';
  const sagaPt = n => (window.rbSagaPt ? window.rbSagaPt(n) : n);
  // Nome comparável: sem acento, sem pontuação, sem artigo e sem "saga/série/trilogia" ("O Povo do Ar" = "Povo do Ar").
  const nk = t => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ')} `
    .replace(/ (the|a|an|o|os|as|um|uma|series|serie|saga|trilogy|trilogia) /g, ' ').replace(/ (the|a|an|o|os|as|um|uma|series|serie|saga|trilogy|trilogia) /g, ' ').trim();
  // Volumes de cada saga no catálogo (para mostrar bloqueados os que ainda não foram lidos). null = carregando, false = sem dados.
  const sagaVols = new Map(), sagaByName = new Map(); // sagaByName: nome comparável -> número da saga no catálogo (0 = não achou)
  let sagaTries = 0;
  // Volumes que você pôs numa saga (o catálogo não conhecia) ou tirou dela: /api/saga-vols, só no seu perfil. null = ainda não veio.
  let sagaEdits = null, sagaEditsBusy = false, sagaEditsOff = false;
  function loadSagaEdits(rerender) {
    if (sagaEdits || sagaEditsBusy || sagaEditsOff || !me) return;
    sagaEditsBusy = true;
    fetch('/api/saga-vols', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => {
      sagaEditsBusy = false;
      if (!d?.vols) { sagaEditsOff = true; return; }
      sagaEdits = d.vols; if (d.vols.length) rerender();
    });
  }
  // Sagas apagadas do perfil (pos 0 com hidden): as suas vêm de sagaEdits; as de quem você visita, de /api/custom-sagas.
  const goneBy = new Map(); // @ do perfil -> [{saga, title}]
  const isGone = g => (other ? goneBy.get(other.handle) || [] : (sagaEdits || []).filter(e => !e.pos && e.hidden))
    .some(e => e.saga === g.skey || (e.title && !String(g.id).startsWith('c') && [g.auto, ...g.names].some(n => nk(n) === nk(e.title)))); // pelo nome também: o número só vem depois que o catálogo responde
  const editsOf = skey => (other ? [] : (sagaEdits || []).filter(v => v.saga === skey));
  // Catálogo da saga com as suas correções: volume que você pôs entra (no lugar do que tinha o mesmo número), o que você tirou sai.
  function withEdits(base, skey) {
    const ed = editsOf(skey).filter(e => e.pos > 0); if (!ed.length) return base; // pos 0 guarda o nome que você deu à saga
    const out = new Map((base?.vols || []).map(v => [v.pos, v]));
    for (const e of ed) {
      if (e.hidden) out.delete(e.pos);
      else out.set(e.pos, { pos: e.pos, title: e.title, author: e.author, cover: e.cover, pages: e.pages, mine: true });
    }
    return { name: base?.name || '', vols: [...out.values()].sort((a, b) => a.pos - b.pos) };
  }
  function loadSagaVols(ids, groups) {
    const todo = ids.filter(id => !sagaVols.has(id)).slice(0, 30);
    // Saga que só tem o nome (veio da série do CSV): procura pelo nome, em inglês primeiro.
    const named = groups.filter(g => !g.id && g.names.length && !sagaByName.has(nk(g.names[0]))).slice(0, 15);
    if ((!todo.length && !named.length) || sagaTries > 6) return;
    todo.forEach(id => sagaVols.set(id, null));
    named.forEach(g => g.names.forEach(n => sagaByName.set(nk(n), null)));
    const qs = new URLSearchParams({ ids: todo.join(',') });
    const tries = g => [...new Set(g.names.flatMap(n => [window.rbSagaEn?.(n), n, sagaPt(n)]).filter(Boolean))].slice(0, 3).join('|');
    named.forEach(g => qs.append('n', tries(g)));
    fetch(`/api/sagas?${qs}`).then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => {
      d = d || { error: 'rede' }; sagaTries = d.error ? sagaTries + 1 : 0; // só desiste depois de erros seguidos, não de muitas sagas
      let got = false;
      Object.entries(d?.sagas || {}).forEach(([id, v]) => { if (v?.vols?.length) { sagaVols.set(Number(id), v); got = true; } });
      todo.forEach(id => { if (!sagaVols.get(id)) sagaVols.set(id, d?.error ? undefined : false); });
      named.forEach(g => { const id = Number(d?.byName?.[tries(g)]) || 0; g.names.forEach(n => (id || !d?.error ? sagaByName.set(nk(n), id) : sagaByName.delete(nk(n)))); got = got || !!id; });
      todo.forEach(id => { if (sagaVols.get(id) === undefined) sagaVols.delete(id); }); // erro do catálogo: tenta de novo na próxima vez que abrir a aba
      const rerender = () => { if (activeTab === 'shelf' && shelfView === 'sagas') renderProfile(); };
      if (got || !d.error) rerender(); else loadGoogle(rerender); // sem erro: desenha de novo para pedir o próximo lote
    });
  }
  // Mesma saga com o nome em inglês num livro e em português no outro ("The Chronicles of Narnia" e "As Crônicas de Nárnia"):
  // junta quando o autor é o mesmo e os nomes têm uma palavra própria em comum ("narnia") ou são quase iguais ("chronicles narnia" / "cronicas narnia").
  const GENERIC = new Set('chronicles cronicas cronica books livro livros series serie cycle ciclo universe universo world mundo tales contos stories historias historia legends lendas novels romances collection colecao edition edicao volume volumes'.split(' '));
  const sagaWords = n => nk(n).split(' ').filter(w => w.length >= 5 && !/^\d+$/.test(w) && !GENERIC.has(w));
  const lastName = a => String(a || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]+/g, ' ').trim().split(/\s+/).pop() || '';
  const near = (x, y) => { // parecido de 0 a 1 (distância de edição)
    if (!x || !y) return 0; const d = Array.from({ length: y.length + 1 }, (_, j) => j);
    for (let i = 1; i <= x.length; i++) { let prev = d[0]; d[0] = i; for (let j = 1; j <= y.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1)); prev = t; } }
    return 1 - d[y.length] / Math.max(x.length, y.length);
  };
  // ISBN comparável: sempre os 13 dígitos (o de 10 vira 978...).
  const isbn13 = v => {
    const d = String(v || '').replace(/[^0-9X]/gi, '').toUpperCase();
    if (d.length === 13) return d;
    if (d.length !== 10) return '';
    const b = '978' + d.slice(0, 9), sum = [...b].reduce((t, c, k) => t + Number(c) * (k % 2 ? 3 : 1), 0);
    return b + ((10 - (sum % 10)) % 10);
  };
  window.rbIsbn13 = isbn13;
  // Todos os nomes de um volume: o do catálogo, o original e os das outras edições em português ("Algum dia" e "Someday").
  const volTitles = v => [v.title, v.alt, ...(v.titles || [])].filter(Boolean);
  // O livro lido é este volume? Pelo ISBN de alguma edição dele, ou pelo título em qualquer idioma (os das outras edições, só do mesmo autor).
  const isVol = (v, b) => isVolNow(v, b) || oldNames(b).some(o => isVolNow(v, o));
  // Nomes que o livro tinha antes de você editar: o volume da saga continua sendo ele.
  // shortcut: ficam só neste aparelho (aliases); o volume com cadeado é gravado na conta por keepRenamed.
  let oldMap = null; const oldOf = new WeakMap();
  function oldNames(b) {
    if (other || !aliases.size) return [];
    if (!oldMap) { oldMap = new Map(); for (const [from, to] of aliases) if (to) { const i = from.lastIndexOf('::'); oldMap.set(to, [...(oldMap.get(to) || []), { title: from.slice(0, i).trim(), author: from.slice(i + 2).trim() }]); } }
    if (!oldOf.has(b)) oldOf.set(b, bookKey(b));
    return oldMap.get(oldOf.get(b)) || [];
  }
  // Livro de uma lista sua (Quero ler e as que você criou) que é este volume: mesmo título em alguma edição, ou mesma série e número, e autor parecido.
  function listedVol(v, list, names) {
    const words = a => nk(a).split(' ').filter(w => w.length > 2), titles = volTitles(v).map(t => nk(cleanTitle(t))), volIsbns = new Set([v.isbn, ...(v.isbns || [])].map(isbn13).filter(Boolean));
    const fits = b => {
      const a = words(b.author), va = words(v.author), t = nk(cleanTitle(b.title)), n = volTitle(b.title);
      if (b.isbn && volIsbns.has(isbn13(b.isbn))) return true;
      if (a.length && va.length && !a.some(w => va.includes(w))) return false;
      return !!t && (titles.includes(t) || titles.includes(nk(b.title.replace(/\s*\([^)]*\)/g, ''))) || (n?.pos === v.pos && [...names, ...volTitles(v).map(x => volTitle(x)?.name)].some(x => x && nk(x) === nk(n.name))));
    };
    const now = list.find(fits); if (now) return { b: now };
    const was = list.find(b => oldNames(b).some(fits)); return was ? { b: was, renamed: true } : null;
  }
  // Volume com cadeado cujo livro você renomeou numa lista: guarda o nome novo na saga, para valer em todos os seus aparelhos.
  const keptNames = new Set();
  async function keepRenamed(groups) {
    for (const g of groups) for (const x of g.vols) {
      const k = `${g.skey}:${x.pos}:${x.title}`; if (!x.renamed || !sagaEdits || keptNames.has(k)) continue;
      keptNames.add(k);
      const d = await api('/api/saga-vols', { action: 'add', saga: g.skey, pos: x.pos, title: x.title, author: x.author || '', cover: x.cover0 || '', pages: x.pages || 0 }, 'POST').catch(() => null);
      if (d?.vols) sagaEdits = d.vols;
    }
  }
  const isVolNow = (v, b) => {
    const i = isbn13(b.isbn); if (i && (v.isbns || []).some(x => isbn13(x) === i)) return true;
    const t = [nk(cleanTitle(b.title)), nk(String(cleanTitle(b.title)).split(/[:(\[]| - | – /)[0])];
    if ([v.title, v.alt].some(x => x && t.includes(nk(x)))) return true;
    return !!(v.titles || []).length && lastName(b.author) === lastName(v.author) && v.titles.some(x => t.includes(nk(x)) || t.includes(nk(String(x).split(/[:(\[]| - | – /)[0])));
  };
  const bare = n => nk(n).split(' ').filter(w => !['of', 'de', 'do', 'da', 'dos', 'das', 'e', 'and'].includes(w)).join(' ');
  // Também junta quando o nome da saga num idioma é o título de um volume no outro: a saga "Todo Dia" e o livro "Todo dia" de "Every Day".
  function sameSagaOtherLang(books, find, par, namesOf, tk) {
    const roots = new Map(); // raiz -> { names, authors, titles }
    books.forEach((b, i) => {
      if (b.pin) return; // posto pela pessoa: não serve de pista para juntar duas sagas
      const r = find(i), g = roots.get(r) || roots.set(r, { names: new Set(), authors: new Set(), titles: new Set() }).get(r);
      namesOf(b).forEach(n => g.names.add(n)); const a = lastName(b.author); if (a) g.authors.add(a);
      for (const t of [nk(cleanTitle(b.title)), tk(cleanTitle(b.title))]) if (t) g.titles.add(t);
      const cat = b.saga?.id && sagaVols.get(b.saga.id);
      if (cat) for (const v of cat.vols) for (const t of volTitles(v)) { g.titles.add(nk(t)); g.titles.add(tk(t)); }
    });
    const list = [...roots.entries()].filter(([, g]) => g.authors.size && (g.names.size || g.titles.size));
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
      const [ra, a] = list[x], [rb, b] = list[y];
      if (find(ra) === find(rb) || ![...a.authors].some(w => b.authors.has(w))) continue;
      const wa = new Set([...a.names].flatMap(sagaWords)), words = [...b.names].flatMap(sagaWords).some(w => wa.has(w));
      const close = [...a.names].some(n => [...b.names].some(m => near(bare(n), bare(m)) >= 0.75));
      const named = [...a.names].some(n => b.titles.has(nk(n))) || [...b.names].some(n => a.titles.has(nk(n)));
      if (words || close || named) par[find(rb)] = find(ra);
    }
  }
  // ---------- Google Books: livro lido que ficou sem saga, de um autor que tem saga na estante ----------
  const gbInfo = new Map(); // bookKey -> o que o Google diz do livro (null = carregando ou não achou)
  const PAUSE = 6e5; // uma falha (internet, cota) pausa a busca por 10 minutos, não até a página recarregar
  let gbOff = 0, gbAsk = []; // gbOff: Google sem cota até essa hora; gbAsk: livros a perguntar, montado pelo addByGoogle
  // Compara cada livro sem saga com as sagas do mesmo autor (títulos, ISBNs e nome da saga em inglês ou português) e junta na que bater melhor.
  // Devolve Map(livro -> {num, sure}) com o volume dele na saga, quando dá para saber.
  function addByGoogle(books, find, par, namesOf) {
    const pos = new Map(), sagas = new Map(), loose = [];
    const inSaga = new Set(books.flatMap((b, i) => (b.saga?.id || sagaRaw(b) ? [find(i)] : [])));
    books.forEach((b, i) => {
      const r = find(i); if (!inSaga.has(r)) return loose.push([b, i]);
      const g = sagas.get(r) || sagas.set(r, { authors: new Set(), names: new Set(), titles: new Set(), vols: [], ids: new Set() }).get(r);
      if (lastName(b.author)) g.authors.add(lastName(b.author));
      g.titles.add(cleanTitle(b.title));
      const id = b.saga?.id || namesOf(b).map(n => sagaByName.get(nk(n))).find(Boolean), cat = id && sagaVols.get(id);
      for (const n of [...namesOf(b), cat?.name]) if (n) [n, sagaPt(n), window.rbSagaEn?.(n)].forEach(x => x && g.names.add(x));
      if (cat && !g.ids.has(id)) { g.ids.add(id); g.vols.push(...cat.vols); cat.vols.forEach(v => volTitles(v).forEach(t => g.titles.add(t))); }
    });
    gbAsk = [];
    for (const [b, i] of loose) {
      const near = [...sagas].filter(([, g]) => g.authors.has(lastName(b.author))); if (!near.length) continue;
      const info = gbInfo.get(bookKey(b)); if (info === undefined) gbAsk.push(b); if (!info) continue;
      let best = null;
      for (const [r, g] of near) {
        const v = g.vols.find(v => info.titles.some(title => isVol(v, { title, author: b.author })) || info.isbns.some(isbn => isVol(v, { title: '', isbn, author: b.author })));
        const hit = v ? { score: 3, num: v.pos, sure: true } : window.rbSagaCheck?.(info, [...g.names], [...g.titles]);
        if (hit && (!best || hit.score > best.score)) best = { ...hit, r };
      }
      if (best) { par[find(i)] = find(best.r); if (best.num) pos.set(b, best); }
    }
    return pos;
  }
  function loadGoogle(rerender) {
    const ask = gbAsk.slice(0, 10); if (Date.now() < gbOff || !ask.length) return;
    ask.forEach(b => gbInfo.set(bookKey(b), null));
    const part = v => String(v || '').replace(/\|/g, ' ');
    const qs = new URLSearchParams(ask.map(b => ['b', [isbn13(b.isbn), part(cleanTitle(b.title)), part(b.author)].join('|')]));
    fetch(`/api/gbooks?${qs}`).then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => {
      if (!d || d.error) gbOff = Date.now() + PAUSE; // sem cota ou sem internet
      ask.forEach((b, k) => gbInfo.set(bookKey(b), d?.books?.[k] || null));
      rerender(); // mostra o que entrou e pergunta os próximos
    });
  }
  // Os livros seus que você pôs numa saga pelo + Volume: uma cópia de cada, presa ao volume escolhido (pin = a linha de saga_vols).
  // A sua escolha vale mais que o número e a saga do catálogo; o livro continua também na saga dele, se tiver outra.
  function pinnedBooks(books, tk) {
    return (other ? [] : sagaEdits || []).filter(e => e.pos > 0 && !e.hidden && nk(e.title)).flatMap(e => {
      const t = nk(e.title), a = lastName(e.author), title = b => cleanTitle(b.title);
      const same = books.filter(b => nk(title(b)) === t), mine = same.filter(b => lastName(b.author) === a);
      // Sem título igual, aceita o mesmo livro com ou sem subtítulo, do mesmo autor e ainda sem saga no catálogo.
      const hit = mine.length ? mine : same.length ? same : books.filter(b => a && !b.saga?.id && lastName(b.author) === a && (tk(title(b)) === t || nk(title(b)) === tk(e.title)));
      return hit.map(b => ({ ...b, saga: null, series: '', pin: e }));
    });
  }
  // Junta na mesma saga os livros que têm o mesmo número de saga do catálogo, o mesmo nome (em inglês ou português)
  // ou o título de um dos volumes dela. Antes, "The Folk of the Air" e "O Povo do Ar" viravam duas sagas.
  function sagaGroups(read, reading) {
    const made = ownSagas(), mineIds = new Set(made.map(([id]) => id));
    // Todos os livros entram: o que não tem saga nenhuma ainda pode cair numa pelo título de um dos volumes dela no catálogo.
    // Os de Meus livros que a pessoa tem e não leu também: ocupam o lugar do volume (etiqueta "Não lido", sem cadeado), mas não contam como lidos.
    const books = [...read, ...reading, ...ownedUnread(read, reading).map(b => { const s = ownedSagaOf(b); return { ...b, status: 'unread', ...(s ? { saga: s, series: s.name } : {}) }; })];
    // Sagas que a pessoa criou: sempre aparecem no perfil dela, mesmo com livros que o catálogo põe em outra saga ou que ela ainda não tem.
    const listed = shelvesNow().filter(sh => !sh.owned && !sh.abandoned).flatMap(sh => sh.books.map((b, i) => shelfBook(b, sh, i)));
    const sameBook = (v, b) => sameName(v, b) || oldNames(b).some(o => sameName(v, o)), sameName = (v, b) => { const i = isbn13(b.isbn), a = lastName(v.author), c = lastName(b.author); return (i && (v.isbns || []).includes(i)) || (nk(cleanTitle(b.title)) === nk(v.title) && (!a || !c || a === c)); };
    const inMade = new Set(), madeBooks = made.map(([id, s]) => books.flatMap(b => { const v = !inMade.has(bookKey(b)) && s.vols.find(x => sameBook(x, b)); return v ? [{ ...b, saga: { id, name: s.name, pos: v.pos, total: s.vols.length }, series: s.name }] : []; }));
    madeBooks.flat().forEach(b => inMade.add(bookKey(b)));
    books.forEach((b, i) => { books[i] = withCustom(b, mineIds); });
    const tk = t => nk(String(t || '').split(/[:(\[]| - | – /)[0]); // título sem subtítulo
    const pins = pinnedBooks(books, tk), pinId = b => b.pin.saga.replace(/^id:/, '');
    books.push(...pins.filter(b => !mineIds.has(pinId(b))));
    made.forEach(([id], k) => madeBooks[k].push(...pins.filter(b => pinId(b) === id)));
    const par = books.map((_, i) => i), find = i => (par[i] === i ? i : (par[i] = find(par[i])));
    const owner = new Map();
    const link = (key, i) => { if (!key || key.endsWith(':')) return; if (owner.has(key)) par[find(i)] = find(owner.get(key)); else owner.set(key, i); };
    const namesOf = b => b.pin ? [] : b.saga?.id ? [b.saga.name, b.series, seriesOf(b.title)].filter(Boolean) : [b.series, sagaRaw(b)].filter(Boolean);
    books.forEach((b, i) => {
      if (b.saga?.id) link(`id:${b.saga.id}`, i);
      for (const n of namesOf(b)) { link(`n:${nk(n)}`, i); link(`n:${nk(sagaPt(n))}`, i); }
    });
    // Nome tirado só do título ("Contos, Vol. 2"): a saga achada pelo nome precisa ser do mesmo autor.
    const byName = (n, bs) => { const id = sagaByName.get(n); return id && (bs.some(sagaKnown) || sagaVols.get(id)?.vols?.some(v => bs.some(b => lastName(b.author) && lastName(b.author) === lastName(v.author)))) ? id : 0; };
    for (const n of sagaByName.keys()) if (owner.has(`n:${n}`)) { const at = owner.get(`n:${n}`), id = byName(n, books.filter((_, i) => find(i) === find(at))); if (id) link(`id:${id}`, at); }
    for (const [id, s] of sagaVols) if (s && owner.has(`id:${id}`)) for (const v of s.vols) for (const t of [v.title, v.alt]) if (t) { link(`t:${nk(t)}`, owner.get(`id:${id}`)); link(`t:${tk(t)}`, owner.get(`id:${id}`)); }
    books.forEach((b, i) => { if (b.pin && owner.has(b.pin.saga)) link(b.pin.saga, i); });
    books.forEach((b, i) => { if (b.pin) return; link(`t:${nk(cleanTitle(b.title))}`, i); link(`t:${tk(cleanTitle(b.title))}`, i); });
    // Livro lido com o nome em português quando o catálogo da saga só tem o nome em inglês: entra pelo ISBN ou pelo título de outra edição.
    for (const [id, s] of sagaVols) if (s && owner.has(`id:${id}`)) for (const v of s.vols) books.forEach((b, i) => { if (!b.pin && !b.saga?.id && isVol(v, b)) par[find(i)] = find(owner.get(`id:${id}`)); });
    sameSagaOtherLang(books, find, par, namesOf, tk);
    const gbPos = addByGoogle(books, find, par, namesOf);
    const byRoot = new Map();
    books.forEach((b, i) => { const r = find(i); (byRoot.get(r) || byRoot.set(r, []).get(r)).push(b); });
    // O grupo automático que só tem livros de sagas criadas pela pessoa sai: a dela fica no lugar.
    const auto = [...byRoot.values()].filter(bs => bs.some(b => !b.pin && (b.saga?.id || sagaRaw(b))) && !bs.every(b => inMade.has(bookKey(b))));
    return [...auto.map(bs => [bs]), ...made.map(([id], k) => [madeBooks[k], id])].map(([bs, madeId]) => {
      const count = new Map();
      bs.forEach(b => b.saga?.id && count.set(b.saga.id, (count.get(b.saga.id) || 0) + 1));
      const names = [...new Set(bs.flatMap(namesOf))];
      const size = id => sagaVols.get(id)?.vols?.length || Math.max(0, ...bs.filter(b => b.saga?.id === id).map(b => b.saga.total || 0));
      // Empate (um livro em cada idioma): fica o catálogo mais completo, para os volumes que faltam aparecerem.
      const id = madeId || [...count].sort((x, y) => y[1] - x[1] || size(y[0]) - size(x[0]))[0]?.[0] || names.map(n => byName(nk(n), bs)).find(Boolean) || 0, base = id ? sagaVols.get(id) : null;
      // Nome em português quando algum dos nomes tem tradução; senão o da série do CSV (que costuma vir em português); senão o do catálogo.
      const asTitle = names.find(n => bs.some(b => tk(cleanTitle(b.title)) === nk(n))); // "Todo Dia", quando o livro lido se chama "Todo dia"
      const name = (customId(id) && base?.name) || names.map(sagaPt).find((p, k) => p && p !== names[k]) || asTitle || bs.map(b => b.series).find(Boolean) || names[0] || base?.name || '';
      const skey = id ? `id:${id}` : `n:${nk(name)}`, cat = withEdits(base, skey), myName = editsOf(skey).find(e => !e.pos && e.title)?.title || '';
      // Título inteiro antes do título sem subtítulo: em "Saga: Parte 1" e "Saga: Parte 2" o começo é igual.
      const catPos = b => cat ? cat.vols.find(v => [v.title, v.alt].some(t => t && nk(t) === nk(cleanTitle(b.title))))?.pos || volTitle(b.title)?.pos || cat.vols.find(v => [v.title, v.alt].some(t => tk(t) && tk(t) === tk(cleanTitle(b.title))))?.pos || cat.vols.find(v => isVol(v, b))?.pos || 0 : 0;
      const posOf = b => b.pin?.pos || (b.saga?.pos && b.saga.id === id ? b.saga.pos : 0) || catPos(b) || volOf(b.title) || b.saga?.pos || 0;
      const seen = new Set(); // releitura: o mesmo volume aparece uma vez só (o lido antes do "lendo", e os dois antes do não lido)
      const rank = b => ({ read: 0, reading: 1 })[b.status] ?? 2;
      // Número que veio do Google: o do catálogo vale sempre; o lido na descrição só se nenhum outro livro já estiver nesse lugar.
      const out = new Set(editsOf(skey).filter(e => e.pos < 0).map(e => e.title)); // livros seus que você tirou desta saga
      const pinned = new Set(bs.filter(b => b.pin).map(bookKey)); // posto por você: vale a cópia presa ao volume, mesmo que já tenha saído da saga antes
      const placed = bs.filter(b => b.pin || !(pinned.has(bookKey(b)) || out.has(bookKey(b)))).map(b => ({ b, pos: posOf(b) })), taken = new Set(placed.map(x => x.pos));
      for (const x of placed) { const p = !x.pos && gbPos.get(x.b); if (p && (p.sure || !taken.has(p.num))) { x.pos = p.num; taken.add(p.num); } }
      const vols = placed
        .sort((x, y) => (x.pos || 1e4) - (y.pos || 1e4) || rank(x.b) - rank(y.b) || !!y.b.pin - !!x.b.pin || x.b.title.localeCompare(y.b.title, 'pt-BR'))
        .filter(x => { const k = x.pos ? `#${x.pos}` : bookKey(x.b); return !seen.has(k) && seen.add(k); });
      const have = new Set(vols.map(x => x.pos));
      const locked = cat ? cat.vols.filter(v => !have.has(v.pos)).map(v => {
        // Está numa lista sua: vale o que você editou lá (capa, nome, autor e páginas). Senão, o que você editou no próprio volume.
        const hit = listedVol(v, listed, [name, ...names, base?.name]), b = hit?.b || (other ? null : shelfBook({ title: v.title, author: v.author, cover: v.cover }, {}, 0));
        return { lock: true, pos: v.pos, title: b?.title || v.title, cover: b?.coverUrl || v.cover, cover0: v.cover, author: b?.author || v.author, pages: b?.pages || v.pages, isbn: b?.isbn ?? v.isbn ?? (v.isbns?.length === 1 ? v.isbns[0] : ''), mine: !!v.mine, renamed: !!hit?.renamed };
      }) : [];
      const all = [...vols, ...locked].sort((x, y) => (x.pos || 1e4) - (y.pos || 1e4));
      const done = vols.filter(x => x.b.status === 'read').length;
      const total = cat ? Math.max(cat.vols.length, ...vols.map(x => Math.floor(x.pos)))
        : Math.max(0, ...bs.filter(b => !id || b.saga?.id === id).map(b => b.saga?.total || 0), ...vols.map(x => Math.floor(x.pos)));
      return { made: !!madeId, key: madeId ? skey : `n:${nk(name)}`, skey, id, names, name: myName || name, auto: name, total, vols: all, done, reading: vols.some(x => x.b.status === 'reading') };
    }).filter(g => !isGone(g)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')); // de A a Z, pelo nome que aparece na tela
  }
  // ---------- Saga dos livros de Meus livros: eles só têm título e autor. Acha a edição (ISBN) pelo nome e pergunta ao catálogo a saga dela. ----------
  // Fica guardado no aparelho: bookKey -> [saga ou 0, quando]. "Não tem saga" é perguntado de novo depois de 7 dias.
  const OWN_KEY = 'rb-owned-saga-v1', OWN_TTL = 7 * 864e5;
  const ownSaga = (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(OWN_KEY) || '{}'))); } catch { return new Map(); } })();
  let ownBusy = false, ownOff = 0;
  const ownedSagaOf = b => ownSaga.get(bookKey(b))?.[0] || null;
  async function findOwnedSagas(list, rerender) {
    if (ownBusy || Date.now() < ownOff || !window.rbFindEdition) return;
    const now = Date.now(), known = e => e && (e[0] || now - e[1] < OWN_TTL);
    const todo = list.filter(b => !sagaKnown(b) && !known(ownSaga.get(bookKey(b)))).slice(0, 12);
    if (!todo.length) return;
    ownBusy = true; let got = false;
    try {
      const eds = await Promise.all(todo.map(b => window.rbFindEdition(b.title, b.author).catch(() => null)));
      const isbnsOf = e => [...new Set((e?.isbns || []).map(i => String(i).replace(/[^0-9X]/gi, '').toUpperCase()).filter(Boolean))].slice(0, 2);
      const all = [...new Set(eds.flatMap(isbnsOf))];
      const d = all.length ? await fetch(`/api/sagas?${new URLSearchParams({ i: all.join(',') })}`, { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null) : { byIsbn: {} };
      if (!d || d.error || !d.byIsbn) { ownOff = Date.now() + PAUSE; return; } // sem catálogo agora
      todo.forEach((b, k) => { const s = isbnsOf(eds[k]).map(i => d.byIsbn[i]).find(Boolean) || 0; ownSaga.set(bookKey(b), [s, now]); got = got || !!s; });
      try { localStorage.setItem(OWN_KEY, JSON.stringify(Object.fromEntries([...ownSaga].slice(-3000)))); } catch {}
    } finally { ownBusy = false; }
    if (got) rerender(); else findOwnedSagas(list, rerender);
  }
  // Livros lidos e lendo que ainda estão sem saga: o servidor procura na estante já salva, sem enviar a deste aparelho.
  let readAskAt = 0;
  async function findReadSagas(list) {
    if (Date.now() < readAskAt || !list.some(b => !b.saga?.id)) return;
    readAskAt = Date.now() + PAUSE;
    if (applySagas(await api('/api/library', {}, 'POST').catch(() => null))) renderProfile();
  }
  const lockedVols = new Map(); // volume bloqueado -> dados do livro, para abrir os detalhes
  const sagaShares = new Map(); // saga do seu perfil -> o que vai no story dela
  const shareSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  // Story da saga: completa vira "Saga concluída" com todas as capas; faltando livro, "Saga em andamento" com todos os volumes, os que faltam apagados e com cadeado.
  function shareSaga(g) {
    if (!g || !g.books.length || !window.rbSagaStory) return;
    let blob, url;
    const name = `retrobook-saga-${nk(g.name).trim().replace(/ +/g, '-') || 'saga'}.png`;
    openDialog('Compartilhar saga', `<div class="rbf-share">
      <div class="rbp-dlg-head"><h3>${g.complete ? 'Saga concluída' : 'Saga em andamento'}</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="rbf-share-pv"><p class="rbp-hint">Montando o story…</p></div>
      <div class="rbf-share-acts"><button type="button" class="gf-apk-pill" data-dl disabled>Baixar</button><button type="button" class="gf-pill" data-go disabled>Compartilhar</button></div></div>`, async d => {
      d.addEventListener('close', () => url && URL.revokeObjectURL(url));
      d.addEventListener('click', async e => {
        if (!blob) return;
        if (e.target.closest('[data-dl]')) { if (await window.rbDownloadFile(blob, name) === 'saved') window.rbToast?.('Imagem pronta! Confira nos seus downloads.'); return; }
        if (!e.target.closest('[data-go]')) return;
        const file = new File([blob], name, { type: 'image/png' });
        try {
          if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'RetroBook' });
          else if (await window.rbDownloadFile(blob, name) === 'saved') window.rbToast?.('Story salvo. Abra o Instagram e escolha a imagem.');
        } catch (ex) { if (ex.name !== 'AbortError') window.rbToast?.('Não foi possível compartilhar. Use Baixar.'); }
      });
      try {
        blob = await window.rbSagaStory(g);
        url = URL.createObjectURL(blob);
        d.querySelector('.rbf-share-pv').innerHTML = `<img src="${url}" alt="Prévia do story da saga ${esc(g.name)}">`;
        d.querySelectorAll('[data-dl], [data-go]').forEach(b => { b.disabled = false; });
      } catch { d.querySelector('.rbf-share-pv').innerHTML = '<p class="rbp-hint">Não foi possível montar o story. Tente de novo.</p>'; }
    });
  }
  const sagaAdd = new Map(); // saga do seu perfil -> {skey, name, next}: para o + Volume
  async function sagaEdit(body) {
    try { const d = await api('/api/saga-vols', body, 'POST'); sagaEdits = d.vols || []; renderProfile(); return true; }
    catch (ex) { oops(ex.message); return false; }
  }
  // Os livros da pessoa que batem com o que foi digitado: cada palavra começa uma palavra do título ou do autor, ou é o mesmo ISBN.
  const myMatches = q => {
    const words = t => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()}`;
    const i = isbn13(q), w = words(q).trim().split(' ').filter(Boolean);
    const fits = b => (i && isbn13(b.isbn) === i) || (w.length > 0 && (t => w.every(x => t.includes(` ${x}`)))(words(`${cleanTitle(b.title)} ${b.author || ''}`)));
    return [...new Map([...myBooks(), ...ownedList].filter(fits).map(b => [bookKey(b), b])).values()].slice(0, 30);
  };
  // + Volume: escolhe o número e o livro (os seus primeiro, depois a busca). Fica só no seu perfil.
  function openSagaAdd(g) {
    if (!g) return;
    openDialog('Adicionar volume', `<form class="rbp-mine-form">
      <div class="rbp-dlg-head"><h3>Adicionar volume</h3>${X_BTN}</div>
      <p class="rbp-hint" style="margin:2px 0 12px">${esc(g.name)}: escolha o número do volume e busque o livro.</p>
      <div class="rbp-ask-in" style="margin:0"><div class="rbp-input rbp-volnum"><input name="pos" type="number" inputmode="decimal" min="0.1" max="999" step="0.1" value="${g.next}" aria-label="Número do volume" required></div>
        <div class="rbp-input"><input name="q" type="search" placeholder="Nome do livro ou ISBN" autocomplete="off" enterkeyhint="search" required></div>
        <button type="submit" class="gf-pill">Buscar</button></div>
      <div class="rbp-mine-results" data-results></div>
    </form>`, d => {
      const f = d.querySelector('form'), box = d.querySelector('[data-results]');
      let found = [];
      setTimeout(() => f.q.focus(), 50);
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const q = f.q.value.trim(); if (!q) return;
        box.innerHTML = '<p class="rbp-hint rbp-mine-wait">Buscando…</p>';
        const mine = myMatches(q);
        // ISBN (10 ou 13, com ou sem hífen): busca o código em todas as fontes; nome: catálogo e, se não achar, Google Books e Open Library.
        const byIsbn = window.rbLookupIsbn ? await window.rbLookupIsbn(q).catch(() => []) : null;
        let more = byIsbn || [];
        if (!byIsbn) try { more = await window.rbSearchHardcover(q, true); if (!more.length && window.rbSearchBooks) more = await window.rbSearchBooks(q); } catch {}
        const seen = new Set(mine.map(bookKey));
        found = [...mine.map(b => ({ ...b, yours: true })), ...more.filter(b => !seen.has(bookKey(b))).slice(0, 12)];
        // Não achou o livro certo: entra com o nome digitado (sem capa), para o volume ficar salvo na saga do mesmo jeito.
        if (!byIsbn) found.push({ title: q, author: '', typed: true });
        box.innerHTML = (found.some(b => !b.typed) ? '' : `<p class="rbp-hint rbp-mine-wait">${byIsbn ? 'Nenhum livro com esse ISBN. Tente pelo nome do livro.' : 'Nenhum livro encontrado com esse nome.'}</p>`)
          + found.map((b, i) => `<div class="rbp-mine-hit">${cover({ title: b.title, author: b.author, coverUrl: b.coverUrl })}
            <div><b>${esc(cleanTitle(b.title))}</b><span>${esc(b.typed ? 'Usar o nome que você digitou' : b.author || '')}</span>${b.yours ? '<span class="rbp-mine-ed">Na sua estante</span>' : ''}</div>
            <button type="button" class="rbp-chipbtn" data-add="${i}">Adicionar</button></div>`).join('');
      });
      box.addEventListener('click', async e => {
        const btn = e.target.closest('[data-add]'); if (!btn) return;
        const b = found[Number(btn.dataset.add)], pos = Math.round(Number(f.pos.value) * 10) / 10;
        if (!(pos > 0)) return f.pos.reportValidity();
        btn.disabled = true;
        // Escolheu na busca um livro que já é seu (mesmo ISBN, outro título): guarda o nome do seu, para o volume saber que você leu.
        const codes = [b.isbn, b.isbn13, b.isbn10, ...(b.isbns || [])].map(isbn13).filter(Boolean), own = myBooks().find(x => codes.includes(isbn13(x.isbn))) || b;
        if (await sagaEdit({ action: 'add', saga: g.skey, pos, title: cleanTitle(own.title), author: own.author || '', cover: b.coverUrl || '', pages: b.pages || 0 })) {
          d.close(); window.rbToast?.(`Vol. ${pos.toLocaleString('pt-BR')} entrou em ${g.name}`);
        } else btn.disabled = false;
      });
    });
  }
  const editSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
  // Editar a saga: o nome (vale só no seu perfil e nos stories; vazio volta ao automático) ou apagar.
  async function sagaErase(g) {
    if (!await window.rbPopup({ title: `Apagar a saga “${g.name}”?`, text: 'Ela sai do seu perfil. Os livros continuam na sua estante.', ok: 'Apagar', cancel: 'Cancelar', danger: true })) return;
    if (!await sagaEdit({ action: 'erase', saga: g.skey, title: g.auto })) return;
    const id = /^id:c(\d+)$/.exec(g.skey)?.[1];
    if (id) { madeBy.set('', (madeBy.get('') || []).filter(x => x !== Number(id))); customHit.clear(); customOff = 0; renderProfile(); } // era criada: os livros podem voltar para a saga do catálogo
    window.rbToast?.('Saga apagada');
  }
  async function openSagaName(g) {
    if (!g) return;
    const v = await window.rbPopup({ title: 'Nome da saga', ok: 'Salvar', cancel: 'Cancelar', value: g.name, max: 120, del: 'Apagar saga' });
    if (v === false) return sagaErase(g);
    if (v === null) return;
    const title = v.trim() === g.auto ? '' : v.trim();
    if (await sagaEdit({ action: 'name', saga: g.skey, title })) window.rbToast?.(title ? 'Nome da saga salvo' : 'A saga voltou ao nome original');
  }
  // Livro seu (lido, lendo ou não lido) aberto de dentro de uma saga: guarda de qual saga veio, para os detalhes oferecerem tirar.
  const sagaBookOut = new Map(); let sagaHere = null;
  const takeSagaHere = () => { const s = sagaHere; sagaHere = null; return s; };
  const sagaOutBtn = s => (s ? '<button type="button" class="rbp-bk-out" data-out>Não é desta saga</button>' : '');
  async function sagaDrop(s) {
    if (!await window.rbPopup({ title: `Tirar “${s.title}” desta saga?`, text: 'Ele sai desta saga só no seu perfil e continua na sua estante.', ok: 'Tirar', cancel: 'Cancelar', danger: true })) return;
    if (s.pin && !await sagaEdit({ action: 'undo', saga: s.pin.saga, pos: s.pin.pos })) return; // posto pelo + Volume: tira também o volume
    if (await sagaEdit({ action: 'drop', saga: s.skey, key: s.key })) window.rbToast?.(`“${s.title}” saiu da saga`);
  }
  // Tirar um volume que não é da saga (do catálogo ou um que você pôs).
  async function sagaOut(v) {
    const n = v.sagaOut.pos.toLocaleString('pt-BR');
    if (!await window.rbPopup({ title: `Tirar o Vol. ${n}?`, text: 'Ele sai desta saga só no seu perfil.', ok: 'Tirar', cancel: 'Cancelar', danger: true })) return;
    if (await sagaEdit({ action: v.sagaOut.mine ? 'undo' : 'hide', saga: v.sagaOut.skey, pos: v.sagaOut.pos })) window.rbToast?.(`Vol. ${n} saiu da saga`);
  }
  // ---------- Sagas criadas pelos leitores (/api/custom-sagas): quando o catálogo não acha, alguém cria com o nome certo, ----------
  // e quem tiver um dos livros (mesmo ISBN, ou mesmo título e autor) vê a saga também. A saga criada não muda: o que cada um renomeia,
  // põe ou tira fica só no próprio perfil (saga_vols com saga "id:c<id>"). Ficam em sagaVols com o número "c<id>", como uma saga do catálogo.
  const customHit = new Map(); // bookKey -> [id, volume] ou 0 (não está em saga criada)
  let customBusy = false, customOff = 0;
  const customId = id => typeof id === 'string' && id[0] === 'c';
  const madeBy = new Map(); // @ do perfil ('' = o seu) -> números das sagas que essa pessoa criou
  const ownSagas = () => (madeBy.get(other?.handle || '') || []).map(id => [`c${id}`, sagaVols.get(`c${id}`)]).filter(([, s]) => s?.vols?.length);
  function withCustom(b, skip) {
    if (b.saga?.id) return b; // saga do catálogo vale primeiro
    const h = customHit.get(bookKey(b)), s = h && !skip?.has(`c${h[0]}`) && sagaVols.get(`c${h[0]}`);
    return s ? { ...b, saga: { id: `c${h[0]}`, name: s.name, pos: h[1], total: s.vols.length }, series: s.name } : b;
  }
  async function loadCustomSagas(list, rerender) {
    if (customBusy || Date.now() < customOff) return;
    const todo = [...new Map(list.filter(b => !b.saga?.id && !customHit.has(bookKey(b))).map(b => [bookKey(b), b])).values()].slice(0, 600);
    const whose = other?.handle || '';
    if (!todo.length && madeBy.has(whose)) return;
    customBusy = true;
    const d = await api('/api/custom-sagas', { action: 'find', ...(whose && { handle: whose }), books: todo.map(b => ({ isbn: b.isbn || '', title: cleanTitle(b.title), author: b.author || '' })) }, 'POST').catch(() => null);
    customBusy = false;
    if (!d?.hits) { customOff = Date.now() + PAUSE; return; } // sem internet ou sem a tabela
    Object.entries(d.sagas || {}).forEach(([id, s]) => sagaVols.set(`c${id}`, s));
    todo.forEach((b, k) => customHit.set(bookKey(b), d.hits[k] || 0));
    madeBy.set(whose, d.own || []); if (whose) goneBy.set(whose, d.gone || []);
    if (d.hits.some(Boolean) || d.own?.length || d.gone?.length || whose !== (other?.handle || '')) rerender();
  }
  // Criar saga: nome + volumes (os seus livros primeiro, depois a busca). Pode ter um volume só: os outros entram depois pelo + Volume.
  function openSagaCreate() {
    const vols = []; let found = [];
    const next = () => Math.floor(Math.max(0, ...vols.map(v => v.pos))) + 1;
    openDialog('Criar saga', `<form class="rbp-mine-form rbp-saga-form">
      <div class="rbp-dlg-head"><h3>Criar saga</h3>${X_BTN}</div>
      <p class="rbp-hint" style="margin:2px 0 12px">Quem tiver um destes livros (mesmo ISBN, ou mesmo título e autor) vai ver a saga no perfil. Depois de criada, o que você mudar vale só no seu perfil.</p>
      <div class="rbp-input"><input name="name" maxlength="120" placeholder="Nome da saga" aria-label="Nome da saga" autocomplete="off"></div>
      <p class="rbp-flabel" style="margin:14px 0 6px">Volumes</p><div class="rbp-mine-results rbp-saga-picked" data-picked></div>
      <div class="rbp-ask-in" style="margin:10px 0 0"><div class="rbp-input rbp-volnum"><input name="pos" type="number" inputmode="decimal" min="0.1" max="999" step="0.1" value="1" aria-label="Número do volume"></div>
        <div class="rbp-input"><input name="q" type="search" placeholder="Nome do livro ou ISBN" autocomplete="off" enterkeyhint="search"></div>
        <button type="button" class="gf-apk-pill" data-find>Buscar</button></div>
      <div class="rbp-mine-results" data-results></div>
      <p class="rbp-hint rbp-saga-err" data-err hidden></p>
      <div class="actions" style="margin-top:14px"><button type="submit" class="gf-pill" data-save>Criar saga</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), box = d.querySelector('[data-results]'), picked = d.querySelector('[data-picked]'), err = d.querySelector('[data-err]');
      const draw = () => {
        vols.sort((a, b) => a.pos - b.pos);
        picked.innerHTML = vols.length ? vols.map((v, i) => `<div class="rbp-mine-hit">${cover({ title: v.title, author: v.author, coverUrl: v.cover })}
            <div><b>Vol. ${v.pos.toLocaleString('pt-BR')} • ${esc(v.title)}</b><span>${esc(v.author || '')}</span></div>
            <button type="button" class="rbp-chipbtn" data-del="${i}" aria-label="Tirar ${esc(v.title)}">Tirar</button></div>`).join('')
          : '<p class="rbp-hint rbp-mine-wait">Busque e adicione os livros da saga, cada um com o número do volume. Pode começar com um só e pôr os outros depois, mesmo sem ter lido.</p>';
        f.pos.value = next();
        err.hidden = true;
      };
      const search = async () => {
        const q = f.q.value.trim(); if (!q) return f.q.focus();
        const mine = myMatches(q); hits(mine, [], '<p class="rbp-hint rbp-mine-wait">Buscando…</p>');
        let more = [];
        try { more = await window.rbSearchHardcover(q, true); if (!more.length && window.rbSearchBooks) more = await window.rbSearchBooks(q); } catch {}
        if (f.q.value.trim() !== q) return; // já digitou outra coisa
        // Não achou o livro certo: entra com o nome digitado (sem capa), para a saga poder ser criada do mesmo jeito.
        const typed = isbn13(q) ? [] : [{ title: q, author: '', typed: true }];
        hits(mine, [...more.slice(0, 12), ...typed], mine.length || more.length ? '' : '<p class="rbp-hint rbp-mine-wait">Nenhum livro encontrado. Tente outro nome ou o ISBN.</p>');
      };
      // Primeiro os livros da sua estante, depois os de fora.
      const hits = (mine, more, note = '') => {
        const seen = new Set(mine.map(bookKey));
        found = [...mine.map(b => ({ ...b, yours: true })), ...more.filter(b => !seen.has(bookKey(b)))];
        box.innerHTML = found.map((b, i) => `<div class="rbp-mine-hit">${cover({ title: b.title, author: b.author, coverUrl: b.coverUrl })}
            <div><b>${esc(cleanTitle(b.title))}</b><span>${esc(b.typed ? 'Usar o nome que você digitou' : b.author || '')}</span>${b.yours ? '<span class="rbp-mine-ed">Na sua estante</span>' : ''}</div>
            <button type="button" class="rbp-chipbtn" data-add="${i}">Adicionar</button></div>`).join('') + note;
      };
      f.q.addEventListener('input', () => { const q = f.q.value.trim(); hits(q.length > 1 ? myMatches(q) : [], []); }); // os seus já vão aparecendo enquanto digita
      draw(); setTimeout(() => f.name.focus(), 50);
      f.name.addEventListener('input', draw);
      f.q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
      f.querySelector('[data-find]').addEventListener('click', search);
      d.addEventListener('click', e => {
        const del = e.target.closest('[data-del]'); if (del) { vols.splice(Number(del.dataset.del), 1); return draw(); }
        const add = e.target.closest('[data-add]'); if (!add) return;
        const b = found[Number(add.dataset.add)], pos = Math.round(Number(f.pos.value) * 10) / 10;
        if (!(pos > 0)) return f.pos.reportValidity();
        const i = vols.findIndex(v => v.pos === pos); if (i >= 0) vols.splice(i, 1); // mesmo número: troca o livro
        vols.push({ pos, title: cleanTitle(b.title), author: b.author || '', cover: b.coverUrl || '', pages: b.pages || 0, isbn: b.isbn13 || b.isbn || (b.isbns || [])[0] || '' });
        box.innerHTML = ''; f.q.value = ''; draw(); f.q.focus();
      });
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const name = f.name.value.trim(), miss = !name ? 'Dê um nome à saga.' : !vols.length ? 'Adicione pelo menos 1 livro: busque o livro e toque em Adicionar.' : '';
        if (miss) { err.textContent = miss; err.hidden = false; return (name ? f.q : f.name).focus(); }
        const btn = f.querySelector('[data-save]'); btn.disabled = true; err.hidden = true;
        try {
          const r = await api('/api/custom-sagas', { action: 'create', name, vols }, 'POST');
          sagaVols.set(`c${r.id}`, r.saga); customHit.clear(); customOff = 0; // pergunta de novo: seus livros entram na saga nova
          madeBy.set('', [...(madeBy.get('') || []), r.id]); sagaFilter = `id:c${r.id}`; // abre já na saga criada
          d.close(); window.rbToast?.(`Saga ${name} criada`); renderProfile();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
      });
    });
  }
  const lockSvg = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  // Saga com mais de 2 prateleiras aparece reduzida, com "Ver todos", para as outras sagas não ficarem lá embaixo.
  // 5 livros por prateleira na tela larga e 3 no celular: a mesma medida do .rbp-estante no CSS.
  const wideShelf = matchMedia('(min-width: 640px)'), sagaMax = () => (wideShelf.matches ? 10 : 6);
  wideShelf.addEventListener?.('change', () => { if (activeTab === 'shelf' && shelfView === 'sagas') renderProfile(); });
  // Abre ou fecha a saga grande; ao fechar, volta para o começo dela.
  function sagaMore(e) {
    const k = e.target.closest('[data-saga]').dataset.saga, open = !sagaOpen.has(k);
    open ? sagaOpen.add(k) : sagaOpen.delete(k); renderProfile();
    if (!open) [...document.querySelectorAll('.rbp-saga [data-rbp-action="saga-more"]')].find(b => b.dataset.saga === k)?.closest('.rbp-saga')?.scrollIntoView({ block: 'start' });
  }
  function sagasPanel(read, reading) {
    // Pergunta ao catálogo por todas, também a que só tem um livro seu: os outros volumes vêm de lá. Só depois some a que ficou com um livro só.
    const found = sagaGroups(read, reading), all = found.filter(g => g.vols.length >= (g.made ? 1 : 2) && (g.made || g.total >= 2)); // a que a pessoa criou aparece mesmo com um volume
    const rerender = () => { if (activeTab === 'shelf' && shelfView === 'sagas') renderProfile(); };
    if (!other) keepRenamed(all);
    window.rbSagaPtFill?.([...new Set(all.flatMap(g => g.names))], rerender);
    loadSagaVols([...new Set(found.map(g => g.id).filter(Boolean))], found);
    findOwnedSagas(ownedList, rerender); // livros que você tem e não leu: descobre de que saga são
    if (!other) { loadSagaEdits(rerender); findReadSagas([...read, ...reading]); }
    loadCustomSagas([...read, ...reading, ...ownedList], rerender); // sagas que leitores criaram, pelos ISBNs e títulos dos seus livros
    if (![...sagaVols.values(), ...sagaByName.values()].includes(null)) loadGoogle(rerender); // só depois do catálogo, para perguntar ao Google apenas o que sobrou
    if (!all.length) return card('Minhas sagas', 'Nenhuma saga por aqui ainda', `<p class="rbp-sub">${T('Quando você ler ou tiver livros de uma saga, eles aparecem aqui juntos, na ordem dos volumes.', `Quando ${first()} ler ou tiver livros de uma saga, eles aparecem aqui.`)}</p>${other ? '' : '<button type="button" class="gf-pill" style="margin-top:14px" data-rbp-action="saga-create">Criar saga</button>'}`);
    if (sagaFilter && !all.some(g => g.key === sagaFilter)) sagaFilter = '';
    const chips = `<div class="rbp-years rbp-sagachips" role="group" aria-label="Filtrar por saga">${other ? '' : '<button type="button" class="rbp-saga-plus" data-rbp-action="saga-create" aria-label="Criar saga" title="Criar saga"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>'}${[['', `Todas (${all.length})`], ...all.map(g => [g.key, g.name])]
      .map(([v, l]) => `<button type="button" data-rbp-action="saga-filter" data-saga="${esc(v)}" aria-pressed="${sagaFilter === v}">${esc(l)}</button>`).join('')}</div>`;
    const n1 = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    const vol = x => (x.pos ? `<span class="rbp-rank">Vol. ${n1(x.pos)}</span>` : '');
    // Livro seu na saga: ao abrir, os detalhes trazem "Não é desta saga" (só no seu perfil).
    const sout = (g, b) => { if (other) return ''; const id = String(sagaBookOut.size); sagaBookOut.set(id, { skey: g.skey, key: bookKey(b), title: cleanTitle(b.title), pin: b.pin }); return ` data-sout="${id}"`; };
    sagaBookOut.clear();
    return chips + (sagaFilter ? all.filter(g => g.key === sagaFilter) : all).map(g => {
      const full = g.total > 1 && g.done >= g.total;
      if (!other) sagaAdd.set(g.key, { skey: g.skey, name: g.name, auto: g.auto, next: Math.floor(Math.max(0, ...g.vols.map(x => x.pos || 0))) + 1 });
      if (!other) sagaShares.set(g.key, { name: g.name, complete: full, books: full ? g.vols.filter(x => !x.lock && x.b.status === 'read').map(x => x.b)
        : g.vols.map(x => x.lock ? { lock: true, title: x.title, author: x.author || '', coverUrl: x.cover || '', pages: x.pages || 0 }
          : x.b.owned ? { lock: true, title: x.b.title, author: x.b.author || '', coverUrl: x.b.coverUrl || '', pages: 0 } : x.b) }); // no story, o que você tem e não leu ainda falta ler
      return `<section class="rbp-card rbp-saga"><div class="rbp-top-head"><div><p class="rbp-label">Saga${full ? ' • completa' : ''}</p>
        <h3 class="rbp-title">${esc(g.name)}</h3></div>${other ? '' : `<div class="rbp-saga-acts">${!g.done && !g.reading ? '' : `<button type="button" class="rbp-chipbtn rbp-iconbtn" data-rbp-action="saga-share" data-saga="${esc(g.key)}" aria-label="Compartilhar a saga ${esc(g.name)} em formato story" title="Compartilhar">${shareSvg}</button>`}<button type="button" class="rbp-chipbtn rbp-iconbtn" data-rbp-action="saga-name" data-saga="${esc(g.key)}" aria-label="Editar a saga ${esc(g.name)}" title="Editar saga">${editSvg}</button></div>`}</div>
        <p class="rbp-sub">${g.total > 1 ? `${g.done} de ${g.total} volumes lidos` : `${g.done} ${g.done === 1 ? 'volume lido' : 'volumes lidos'}`}</p>
        ${g.total > 1 ? `<div class="rbp-bar" style="margin:10px 0 2px"><i style="width:${Math.min(100, Math.round(g.done / g.total * 100))}%"></i></div>` : ''}
        <div class="rbp-shelf rbp-estante">${(g.vols.length > sagaMax() && !sagaOpen.has(g.key) ? g.vols.slice(0, sagaMax()) : g.vols).map(x => x.lock
          ? (lockedVols.set(`${g.id}:${x.pos}`, { title: x.title, author: x.author || '', coverUrl: x.cover || '', cover0: x.cover0 || '', pages: x.pages || 0, isbn: x.isbn || '', ...(other ? {} : { sagaOut: { skey: g.skey, pos: x.pos, mine: x.mine } }) }),
            `<button type="button" class="rbp-shelf-btn rbp-locked" data-rbp-action="saga-vol" data-vol="${g.id}:${x.pos}" title="${esc(x.title)}, você ainda não tem">${cover({ title: x.title, author: x.author || '', coverUrl: x.cover }, `${vol(x)}<span class="rbp-lock">${lockSvg}</span>`)}</button>`)
          : x.b.owned ? `<button type="button" class="rbp-shelf-btn" data-rbp-action="owned-book" data-i="${x.b.i}"${sout(g, x.b)} title="${esc(cleanTitle(x.b.title))} • não lido"><span class="rbp-etq">Não lido</span>${cover(x.b, vol(x))}</button>`
          : `<button type="button" class="rbp-shelf-btn" data-rbp-action="book" data-key="${esc(bookKey(x.b))}"${sout(g, x.b)} title="${esc(cleanTitle(x.b.title))}">${x.b.status === 'reading' ? '<span class="rbp-etq is-now">Lendo</span>' : readTag(x.b)}${cover(x.b, vol(x))}</button>`).join('')}${other || (g.vols.length > sagaMax() && !sagaOpen.has(g.key)) ? ''
          : `<button type="button" class="rbp-shelf-btn rbp-saga-add" data-rbp-action="saga-add" data-saga="${esc(g.key)}" title="Adicionar volume à saga"><span class="rbp-cover"><span class="rbp-plus" aria-hidden="true">+</span><b>Volume</b></span></button>`}</div>${g.vols.length > sagaMax()
          ? `<button type="button" class="rbp-more" data-rbp-action="saga-more" data-saga="${esc(g.key)}" aria-expanded="${sagaOpen.has(g.key)}">${sagaOpen.has(g.key) ? 'Ver menos' : `Ver todos os ${g.vols.length} volumes`}</button>` : ''}</section>`;
    }).join('');
  }

  const bookKey = b => `${b.title}::${b.author || ''}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9:]+/g, ' ').trim();
  const starsHtml = (r, loved, hated) => loved && half(r) >= 5 ? '<span class="stars rb-amei" aria-label="AMEI">♥ AMEI</span>' : hated && half(r) <= 0.5 ? '<span class="stars rb-odiei" aria-label="ODIEI">💔 ODIEI</span>' : `<span class="stars" aria-label="${fmtRate(r)} de 5 estrelas">${window.rbStarText(r)}</span>`;
  const lovedIn = (read, k, f = 'loved') => read.some(b => bookKey(b) === k && b[f]);

  let reviewsLoading = false;
  async function loadReviews() {
    if (reviewsLoading) return;
    reviewsLoading = true; reviewsError = false;
    try {
      const r = await fetch('/api/reviews', { credentials: 'same-origin' });
      if (!r.ok) throw new Error(r.status);
      reviews = new Map((await r.json()).reviews.map(x => [x.bookKey, x]));
    } catch { reviewsError = !reviews; } // já tinha as resenhas: ficam as que estão na tela
    reviewsLoading = false;
    window.rbRedrawStudio?.(); // a resenha aparece no story do livro
    renderProfile(); // as notas das estrelas entram na nota média, no top 3 e nas estatísticas
  }

  // Avaliações pela data em que você leu o livro (a que está no livro), não pelo dia em que deu a nota.
  // Do mais recente ao mais antigo, com o ano em cima; livro sem data de leitura vai no fim, pelo dia da nota.
  function byReadYear(list, read, row) {
    const readOn = new Map();
    read.forEach(b => { const d = dateOf(b.date), k = bookKey(b); if (d && !(readOn.get(k) > d)) readOn.set(k, d); });
    const items = list.map(r => ({ r, d: readOn.get(r.bookKey) || null })).sort((x, y) =>
      (x.d ? 0 : 1) - (y.d ? 0 : 1) || (y.d ? y.d - x.d : 0) || new Date(y.r.updatedAt) - new Date(x.r.updatedAt));
    const day = t => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
    let year = null;
    return items.map(({ r, d }) => {
      const y = d ? String(d.getFullYear()) : other && !other.followed ? String(new Date(r.updatedAt).getFullYear()) : 'Sem data de leitura';
      const head = y !== year ? `<p class="rbp-rev-year">${y}</p>` : '';
      year = y;
      return head + row(r, d ? `Lido em ${day(d)}` : `Avaliado em ${day(r.updatedAt)}`);
    }).join('');
  }

  const quickStars = (b, key) => `<div class="rbp-qstars" role="group" aria-label="Nota para ${esc(b.title)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= half(b.rating) ? 'on' : n - 0.5 === half(b.rating) ? 'half' : ''}" data-rbp-action="quick-rate" data-key="${esc(key)}" data-n="${n}" aria-label="${n} ${n === 1 ? 'estrela' : 'estrelas'} (toque no meio para meia)">★</button>`).join('')}</div>`;
  // A capa da resenha é a do livro hoje (a que a pessoa trocou), não a do dia em que ela avaliou.
  const revCover = r => (!other && window.rbBookEdits.get(r.bookKey)?.cover) || shelfByKey.get(r.bookKey)?.coverUrl || r.coverUrl;
  function reviewsPanel(read) {
    if (other) {
      const list = [...other.reviews.values()];
      return list.length
        ? card('Resenhas', `${list.length} ${list.length === 1 ? 'resenha escrita' : 'resenhas escritas'}`, byReadYear(list, read, (r, d) => `<article class="rbp-review">${cover({ title: r.title, author: r.author, coverUrl: revCover(r) })}<div>
            <h4>${esc(r.title)}</h4><p class="by">${esc(r.author || '')}</p>${r.rating ? starsHtml(r.rating, lovedIn(read, r.bookKey), lovedIn(read, r.bookKey, 'hated')) : '<span class="rbp-norate">Sem nota</span>'}
            ${r.body ? `<blockquote>${esc(r.body)}</blockquote>` : ''}
            <div class="meta"><span>${d}</span></div></div></article>`))
        : `<section class="rbp-card rbp-empty"><p class="rbp-label">Resenhas</p><h3 class="rbp-title">Nenhuma resenha ainda</h3><p class="rbp-sub">${first()} ainda não escreveu resenhas.</p></section>`;
    }
    if (reviewsError) return card('Resenhas', 'Não foi possível carregar suas resenhas', `<button type="button" class="rbp-more" data-rbp-action="reload-reviews">Tentar de novo</button>`);
    if (!reviews) { loadReviews(); return card('Resenhas', 'Carregando suas resenhas…', ''); }
    let html = '';
    // Sem nota primeiro; os que já vieram com nota na lista ficam depois, com as estrelas acesas, só para quem quiser escrever.
    const pending = byRecent(read.filter(b => !reviews.has(bookKey(b)))), unrated = pending.filter(b => !half(b.rating)), todo = [...unrated, ...pending.filter(b => half(b.rating))];
    if (todo.length) {
      // Dá para só tocar nas estrelas (nota sem texto) ou abrir a resenha completa, que é opcional.
      html += card('Para avaliar', unrated.length ? `Você terminou <em>${unrated.length} ${unrated.length === 1 ? 'livro' : 'livros'}</em> sem nota` : `<em>${todo.length} ${todo.length === 1 ? 'livro' : 'livros'}</em> com nota e sem resenha`,
        `<p class="rbp-sub" style="margin:-6px 0 12px">Toque nas estrelas para dar só a nota: no meio da estrela vale meia. A resenha escrita é opcional.</p>
         <div class="rbp-todo">${todo.map(b => `<div class="rbp-todo-it"><button type="button" data-rbp-action="review" data-key="${esc(bookKey(b))}">${cover(b)}</button>
           ${quickStars(b, bookKey(b))}
           <button type="button" class="rbp-todo-w" data-rbp-action="review" data-key="${esc(bookKey(b))}">+ Escrever resenha</button></div>`).join('')}</div>`);
    }
    const list = [...reviews.values()];
    if (list.length) {
      const written = list.filter(r => r.body).length, onlyStars = list.length - written;
      html += card('Suas avaliações', [written && `${written} ${written === 1 ? 'resenha escrita' : 'resenhas escritas'}`, onlyStars && `${onlyStars} ${onlyStars === 1 ? 'nota' : 'notas'} sem texto`].filter(Boolean).join(' • '),
        byReadYear(list, read, (r, d) => `<article class="rbp-review">${cover({ title: r.title, author: r.author, coverUrl: revCover(r) })}<div>
          <h4>${esc(r.title)}</h4><p class="by">${esc(r.author || '')}</p>${r.rating ? starsHtml(r.rating, lovedIn(read, r.bookKey), lovedIn(read, r.bookKey, 'hated')) : quickStars(r, r.bookKey) + '<span class="rbp-norate">Sem nota</span>'}
          ${r.body ? `<blockquote>${esc(r.body)}</blockquote>` : ''}
          <div class="meta"><span>${d}</span>
            <button type="button" data-rbp-action="edit" data-key="${esc(r.bookKey)}">${r.body ? 'Editar' : 'Escrever resenha'}</button>
            <button type="button" data-rbp-action="delete" data-key="${esc(r.bookKey)}">Apagar</button></div>
        </div></article>`));
    } else if (!todo.length) {
      html += `<section class="rbp-card rbp-empty"><p class="rbp-label">Resenhas</p><h3 class="rbp-title">Nenhuma resenha ainda</h3>
        <p class="rbp-sub">Quando terminar um livro, ele aparece aqui para você dar sua nota e escrever o que achou. Importe sua estante para começar.</p>
        <div class="rbp-empty-actions"><button type="button" class="gf-pill" data-rbp-action="import">Importar minha estante <b aria-hidden="true">→</b></button></div></section>`;
    }
    return html;
  }

  // Nota só com as estrelas: salva direto, sem abrir a janela. A resenha importada sem nota mantém o texto.
  async function quickRate(b, rating, group) {
    if (group) paintStars(group.querySelectorAll('button'), rating); group?.querySelectorAll('button').forEach(x => { x.disabled = true; });
    const old = reviews?.get(bookKey(b)), payload = { bookKey: bookKey(b), title: b.title, author: b.author || '', coverUrl: b.coverUrl || '', rating, body: old?.body || '' };
    try {
      const r = await fetch('/api/reviews', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || '');
      const { updatedAt } = await r.json();
      if (reviews) reviews = new Map([...reviews, [payload.bookKey, { ...payload, createdAt: old?.createdAt || updatedAt, updatedAt }]]);
      setTimeout(renderProfile, 350); window.rbSyncLibrary();
    } catch (ex) { group?.querySelectorAll('button').forEach(x => { x.classList.remove('on', 'half'); x.disabled = false; }); oops(ex.message || 'Não foi possível salvar a nota. Verifique a internet e tente de novo.'); }
  }

  // Janela de escrever/editar resenha (um <dialog> só, reaproveitado).
  let dlg, editing = null;
  function openReviewDialog(book, existing) {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'rbp-dialog';
      dlg.setAttribute('aria-labelledby', 'rbpDlgTitle');
      dlg.innerHTML = `<form method="dialog">
        <header><div id="rbpDlgCover"></div><div><h3 id="rbpDlgTitle"></h3><p id="rbpDlgAuthor"></p></div></header>
        <fieldset class="rbp-pick" id="rbpDlgStars"><legend>Sua nota <span id="rbpDlgRate"></span></legend><input type="hidden" name="rating" value=""><span class="rbp-pick-stars">${MOOD_BTN.odiei}${[1, 2, 3, 4, 5].map(n =>
          `<button type="button" data-n="${n}" aria-label="${n} ${n === 1 ? 'estrela' : 'estrelas'} (toque no meio para meia)">★</button>`).join('')}${MOOD_BTN.amei}</span></fieldset>
        <textarea name="body" maxlength="2000" placeholder="Resenha opcional: o que você achou do livro? Personagens, final, o que ficou com você…" aria-label="Sua resenha (opcional)"></textarea>
        <span class="rbp-count" id="rbpDlgCount">0/2000</span>
        <label class="rbf-share"><input type="checkbox" name="share"> Postar no feed</label>
        <p class="rbp-err" id="rbpDlgErr" hidden></p>
        <div class="actions"><button type="button" class="gf-apk-pill" value="cancel" id="rbpDlgCancel">Cancelar</button><button type="submit" class="gf-pill" id="rbpDlgSave">Publicar resenha</button></div>
      </form>`;
      document.body.appendChild(dlg);
      const form = dlg.querySelector('form'), stars = dlg.querySelector('#rbpDlgStars');
      const heart = stars.querySelector('[data-amei]'), hate = stars.querySelector('[data-odiei]');
      const paint = () => {
        const v = Number(form.rating.value || 0), on = v === 5 && dlg._loved, off = v === 0.5 && dlg._hated;
        paintStars(stars.querySelectorAll('[data-n]'), off ? 0 : v); heart.setAttribute('aria-pressed', String(on));
        hate.setAttribute('aria-pressed', String(off)); // ODIEI fica antes da primeira estrela: abaixo de meia
        $('rbpDlgRate').textContent = on ? '• AMEI' : off ? '• ODIEI' : v ? `• ${fmtRate(v)}` : '';
      };
      heart.addEventListener('click', () => { const was = Number(form.rating.value) === 5 && dlg._loved; dlg._loved = !was; dlg._hated = false; form.rating.value = '5'; paint(); dlg._label?.(); }); // AMEI já marca as 5 estrelas
      hate.addEventListener('click', () => { const was = Number(form.rating.value) === 0.5 && dlg._hated; dlg._hated = !was; form.rating.value = was ? '' : '0.5'; paint(); dlg._label?.(); });
      dlg._paint = paint;
      stars.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; dlg._hated = false; form.rating.value = String(tapRate(e, b)); paint(); dlg._label?.(); });
      form.body.addEventListener('input', () => { $('rbpDlgCount').textContent = `${form.body.value.length}/2000`; dlg._label(); });
      $('rbpDlgCancel').addEventListener('click', () => dlg.close());
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const rating = Number(form.rating.value || 0), err = $('rbpDlgErr');
        if (!rating) { err.textContent = 'Escolha uma nota de meia a 5 estrelas.'; err.hidden = false; return; }
        const payload = { ...editing, rating, body: form.body.value.trim() };
        $('rbpDlgSave').disabled = true;
        try {
          const r = await fetch('/api/reviews', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || '');
          const { updatedAt } = await r.json();
          if (reviews) {
            const prev = reviews.get(payload.bookKey);
            reviews.delete(payload.bookKey); // reinsere no topo da lista
            reviews = new Map([[payload.bookKey, { ...payload, createdAt: prev?.createdAt || updatedAt, updatedAt }], ...reviews]);
          }
          if (form.share.checked && window.rbPost) window.rbPost({ kind: 'review', title: payload.title, author: payload.author, cover: payload.coverUrl, genre: editing.genre || (window.rbGenreOf && window.rbGenreOf(payload.title)) || '', rating, body: payload.body });
          const loved = rating === 5 && dlg._loved, hated = rating === 0.5 && dlg._hated, lib = myBooks().find(x => bookKey(x) === payload.bookKey);
          if (lib && (Boolean(lib.loved) !== loved || Boolean(lib.hated) !== hated)) await changeBook(payload.bookKey, { loved: loved || undefined, hated: hated || undefined });
          dlg.close(); renderProfile(); window.rbSyncLibrary();
        } catch (ex) { err.textContent = ex.message || 'Não foi possível salvar. Verifique a internet e tente de novo.'; err.hidden = false; }
        finally { $('rbpDlgSave').disabled = false; }
      });
      dlg._paint = paint;
      // Sem texto, o botão salva só a nota.
      dlg._label = () => { $('rbpDlgSave').textContent = form.body.value.trim() ? (editing?.existing ? 'Salvar alterações' : 'Publicar resenha') : 'Salvar só a nota'; };
    }
    const form = dlg.querySelector('form');
    editing = { bookKey: existing?.bookKey || bookKey(book), title: book.title, author: book.author || '', coverUrl: book.coverUrl || '' };
    Object.defineProperty(editing, 'genre', { value: book.genre || '', enumerable: false }); // vai para o post do feed, não para a resenha
    Object.defineProperty(editing, 'existing', { value: Boolean(existing), enumerable: false });
    $('rbpDlgCover').innerHTML = cover(book);
    $('rbpDlgTitle').textContent = book.title;
    $('rbpDlgAuthor').textContent = book.author || '';
    form.reset();
    const start = existing?.rating || half(book.rating);
    const libBook = myBooks().find(x => bookKey(x) === editing.bookKey);
    dlg._loved = Boolean(libBook?.loved); dlg._hated = Boolean(libBook?.hated);
    form.rating.value = start ? String(start) : ''; dlg._paint();
    form.body.value = existing?.body || '';
    form.share.checked = !existing;
    $('rbpDlgCount').textContent = `${form.body.value.length}/2000`;
    $('rbpDlgErr').hidden = true;
    dlg._label();
    dlg._paint();
    dlg.showModal();
  }

  // ---------- Janelas: configurações, editar perfil, escolher @ ----------
  const X_BTN = '<button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  function openDialog(label, html, setup) {
    const d = document.createElement('dialog');
    d.className = 'rbp-dialog';
    d.setAttribute('aria-label', label);
    d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); });
    setup && setup(d);
    d.showModal();
    return d;
  }
  // Avisos e perguntas do próprio app, no lugar das janelas do navegador. ok/cancel: textos dos botões; value: mostra um campo de texto.
  // Devolve o texto digitado, true (confirmou), false (tocou em `del`, o apagar embaixo dos botões) ou null (cancelou, fechou ou apertou Esc).
  window.rbPopup = ({ title, text = '', ok = 'Entendi', cancel = '', value, danger, max = 40, del = '' }) => new Promise(resolve => {
    let res = null; const field = value !== undefined;
    openDialog(title, `<form class="rbp-pop">
      <h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}
      ${field ? `<div class="rbp-input"><input name="v" maxlength="${max}" required aria-label="${esc(title)}" value="${esc(value)}"></div>` : ''}
      <div class="actions">${cancel ? `<button type="button" class="gf-apk-pill" data-close>${esc(cancel)}</button>` : ''}<button type="submit" class="gf-pill${danger ? ' rbp-danger-pill' : ''}"${field ? '' : ' autofocus'}>${esc(ok)}</button></div>${del ? `<button type="button" class="rbp-bk-out" data-del>${esc(del)}</button>` : ''}</form>`, d => {
      d.classList.add('is-pop');
      d.querySelector('[data-del]')?.addEventListener('click', () => { res = false; d.close(); });
      d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); res = field ? e.target.elements.v.value.trim() || null : true; d.close(); });
      d.addEventListener('close', () => resolve(res));
    });
  });
  // Tag Criador na capa do perfil de quem fez o RetroBook.
  const openCreator = p => openDialog('Criador do RetroBook', `<div class="rbp-pop rbp-maker-pop">
      <div class="rb-profile-avatar">${p.avatar ? `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">` : NO_PHOTO}</div>
      <h3>${esc(p.name)}</h3><small>Criador do RetroBook</small>
      <p>Sou leitor, do Maranhão. O RetroBook começou com uma ideia simples: fazer retrospectivas de leitura mais bonitas.</p>
      <p>Hoje ele é uma rede social para quem ama livros. Aqui você organiza sua estante, acompanha cada leitura, participa de clubes do livro e encontra outros leitores.</p>
      <p>Que bom ter você aqui! 🧡</p>
      <div class="actions"><button type="button" class="gf-pill" data-close autofocus>Entendi</button></div></div>`, d => d.classList.add('is-pop'));
  const oops = (text, title = 'Algo deu errado') => window.rbPopup({ title, text });
  // Termos e privacidade numa janela, nas cores da pessoa. O texto vem de privacidade.html, que continua valendo como página: mudou lá, muda aqui.
  let legalRun = null;
  const loadLegal = () => legalRun ||= fetch('/privacidade').then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => {
    const m = new DOMParser().parseFromString(t, 'text/html').querySelector('main'), h1 = m.querySelector('h1'), title = h1.textContent;
    m.querySelector('.back').remove(); h1.remove();
    m.querySelectorAll('h2, h3').forEach(h => { const n = document.createElement(h.matches('h2') ? 'h4' : 'h5'); if (h.id) n.dataset.sec = h.id; n.textContent = h.textContent; h.replaceWith(n); });
    m.querySelectorAll('nav a').forEach(l => { const b = document.createElement('button'); b.type = 'button'; b.dataset.to = l.hash.slice(1); b.textContent = l.textContent; l.replaceWith(b); });
    return { title, html: m.innerHTML };
  }).catch(e => { legalRun = null; throw e; });
  setTimeout(() => loadLegal().catch(() => {}), 4000); // já deixa pronto, para abrir na hora
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="/privacidade"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    loadLegal().then(({ title, html }) => {
      const d = openDialog(title, `<div class="rba-xp rbp-legal-dlg"><div class="rba-head"><h3>${esc(title)}</h3>${X_BTN}</div>${html}<button type="button" class="gf-pill" data-close>Entendi</button></div>`);
      d.addEventListener('click', ev => {
        if (ev.target === d) return d.close();
        const to = ev.target.closest('[data-to]'); if (to) d.querySelector(`[data-sec="${to.dataset.to}"]`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      d.tabIndex = -1; d.focus(); d.scrollTop = 0;
    }).catch(() => { location.href = a.href; });
  });
  const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
  // Cores: o aparelho guarda uma cópia (a página abre já com elas) e a conta leva para os outros navegadores.
  const THEME_KEYS = ['rb_theme', 'rb_accent', 'rb_palette'];
  let themeSaved = false, themeQueue = Promise.resolve();
  const myTheme = () => ({ theme: lsGet('rb_theme') || 'auto', accent: lsGet('rb_accent') || '', palette: lsGet('rb_palette') || '' });
  // Uma por vez, sempre com a escolha mais nova, para uma resposta atrasada não gravar a cor antiga. Devolve true se salvou.
  const saveTheme = () => (themeQueue = themeQueue.then(() => api('/api/profile', { theme: myTheme() })).then(() => (themeSaved = true), () => false));
  function useAccountTheme(t) {
    lsSet('rb_visita', '');
    if (!t) { if (THEME_KEYS.some(lsGet)) saveTheme(); return; } // escolheu antes de as cores irem para a conta: envia as deste aparelho
    themeSaved = true;
    lsSet('rb_theme', t.theme === 'auto' ? '' : t.theme); lsSet('rb_accent', t.accent); lsSet('rb_palette', t.palette);
    window.rbApplyTheme();
  }
  const ACCENTS = [['', 'Padrão', '#B4552F'], ['azul', 'Azul', '#0A6EBD'], ['lilas', 'Lilás', '#A9A3F5'], ['roxo', 'Roxo', '#7C3AED'], ['esmeralda', 'Esmeralda', '#0E8A5F'],
    ['rosa', 'Rosa', '#DB2777'], ['vermelho', 'Vermelho', '#D62828'], ['laranja', 'Laranja', '#EA580C'], ['ambar', 'Âmbar', '#F2BE22']];
  const PALETTES = [['', 'Padrão', '#151210', '#F7F4EE'], ['suave', 'Suave', '#1D1D22', '#F3F2F6'], ['sobria', 'Sóbria', '#0E0E0F', '#ECECE9']];
  const BANNERS = [['terracota', 'Terracota'], ['por-do-sol', 'Pôr do sol'], ['salvia', 'Sálvia'], ['oceano', 'Oceano'], ['ameixa', 'Ameixa'], ['noite', 'Noite'], ['papel', 'Papel']];
  const dateBR = ms => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

  async function api(path, body, method = 'PUT', wait) {
    if (stale && !wait) throw new TypeError(NO_NET); // só o envio da fila (que tem wait) grava antes de recarregar; o resto poderia ficar pela metade
    let r, data;
    try {
      r = await fetch(path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: limit(wait) });
      data = await r.json().catch(e => { if (isOffline(e)) throw e; return {}; });
    } catch (e) { throw isOffline(e) ? new TypeError(NO_NET) : e; }
    if (!r.ok) throw Object.assign(new Error(data.error || 'Não foi possível salvar. Tente de novo.'), { status: r.status });
    return data;
  }

  // ---------- Sem internet ----------
  // A última resposta da conta (quem é, estante, páginas) fica neste aparelho: sem internet o site abre com ela e vai para o Foco.
  // As leituras salvas nesse tempo entram numa fila (rb_pend) e vão para a conta quando a conexão volta. O sw.js guarda a página em si.
  const COPY = 'rb-conta', WAIT = 8e3, limit = ms => ms ? AbortSignal.timeout?.(ms) : undefined;
  const isOffline = e => e instanceof TypeError || /^(Timeout|Abort)Error$/.test(e?.name);
  let stale = false; // abriu com a cópia guardada: até conferir com o servidor, a estante daqui pode ser velha e não pode ser salva por cima
  const patient = sessionStorage.getItem('rb_volta'); sessionStorage.removeItem('rb_volta'); // acabou de recarregar porque a rede voltou: se ela for lenta, espera mais em vez de cair na cópia outra vez
  const copyBox = async () => { try { return await caches.open(COPY); } catch { return null; } };
  async function getMine(path) {
    const box = await copyBox(), old = await box?.match(path);
    if (stale && old) return old; // a rede já falhou nesta abertura: não espera de novo
    try {
      const r = await fetch(path, { credentials: 'same-origin', signal: limit(old && (path === '/api/me' && !patient ? WAIT / 2 : 3 * WAIT)) }), body = await r.text();
      if (r.ok) await box?.put(path, new Response(body)).catch(() => {});
      return new Response(body, { status: r.status });
    } catch (e) { if (!old) throw e; stale = true; return old; }
  }
  const dropCopy = async () => { try { await caches.delete(COPY); } catch {} };
  // Troca a cópia da estante na conta. fresh: a lista acabou de vir do servidor.
  const putLibrary = async (books, fresh) => {
    if (stale && !fresh) throw new TypeError(NO_NET);
    return fetch('/api/library', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(books), signal: limit(fresh && 3 * WAIT) }).catch(() => { throw new TypeError(NO_NET); });
  };
  const NO_NET = 'Sem internet agora. Tente de novo quando a conexão voltar.';
  // {u: e-mail do dono, at: quando salvou, key, pages, to: página em que parou, turn: mudou a página, secs, read: páginas da sessão do Foco}
  const allPend = () => { try { return JSON.parse(lsGet('rb_pend') || '[]'); } catch { return []; } };
  const pending = () => allPend().filter(i => i.u === me?.email);
  const setPend = l => lsSet('rb_pend', l.length ? JSON.stringify(l) : '');
  const closeBook = (books, k, pages, day) => {
    const [y, m, d] = day.split('-').map(Number);
    return books.map(x => bookKey(x) === k && x.status === 'reading' ? { ...x, status: 'read', pages, currentPage: pages, pct: null, date: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`, year: y, month: m - 1 } : x);
  };
  const isEnd = i => i.turn && i.to === i.pages;
  const withPendEnds = books => pending().filter(isEnd).reduce((l, i) => closeBook(l, i.key, i.pages, isoDay(i.at)), books);
  // Mostra aqui o que ainda não chegou na conta: página, dia de leitura e tempo no Foco (a mesma conta do servidor).
  function applyPend(i) {
    const day = isoDay(i.at), e = window.rbBookEdits.get(i.key) || {};
    if (i.turn) {
      const n = e.currentPage == null ? 0 : i.to - e.currentPage;
      window.rbBookEdits.set(i.key, { ...e, bookKey: i.key, pages: i.pages, currentPage: i.to });
      bookDays = { ...bookDays, [i.key]: { ...bookDays[i.key], [day]: (bookDays[i.key]?.[day] || 0) + n } };
      dayPages = { ...dayPages, [day]: Math.max(0, (dayPages[day] || 0) + n) };
      if (!readingDays.includes(day)) readingDays = [day, ...readingDays].sort().reverse();
    }
    if (i.read > 0 && i.secs >= 30) {
      const f = focusData[i.key] || { sec: 0, pages: 0, days: {} };
      focusData = { ...focusData, [i.key]: { sec: f.sec + i.secs, pages: f.pages + i.read, days: { ...f.days, [day]: (f.days[day] || 0) + i.secs } } };
    }
  }
  async function sendReading(i, late) {
    const ago = late ? { ago: Math.max(1, Date.now() - i.at) } : {};
    const page = i.turn ? await api('/api/books', { bookKey: i.key, pages: i.pages, currentPage: i.to, ...ago }, 'PUT', WAIT) : {};
    const foco = i.read > 0 && i.secs >= 30 ? await api('/api/focus', { bookKey: i.key, seconds: i.secs, pages: i.read, at: i.at, ...ago }, 'POST', WAIT) : {}; // menos de 30 s: clique sem querer, não entra no tempo por página
    return { ...page, focus: foco.focus };
  }
  // Salva uma leitura. Sem internet (ou com outras na frente), guarda no aparelho e devolve {kept: true}.
  async function saveReading(i) {
    i = { u: me.email, at: Date.now(), ...i };
    if (!stale && pending().length) await flushPend().catch(() => {});
    if (!stale && !pending().length) {
      try { return await sendReading(i); } catch (e) { if (!isOffline(e)) throw e; }
    }
    setPend([...allPend(), i]);
    if (!allPend().some(x => x.at === i.at && x.u === i.u)) throw new Error('Sem internet, e não há espaço neste aparelho para guardar a leitura. Tente de novo quando a conexão voltar.');
    applyPend(i);
    if (isEnd(i)) { myLibrary = closeBook(myBooks(), i.key, i.pages, isoDay(i.at)); if (window.rbShelfFromCsv) mergeBase = myLibrary; landing.set(i.key, 0); }
    paintPend();
    return { kept: true };
  }
  const PEND_MSG = 'Salvo no aparelho. Vai para a sua conta quando a internet voltar.';
  function paintPend() {
    const el = document.querySelector('#focusRoot [data-off]'), n = pending().length; if (!el) return;
    el.hidden = !n && !stale;
    el.textContent = n ? `${n === 1 ? '1 leitura salva' : `${n} leituras salvas`} no aparelho. ${n === 1 ? 'Vai' : 'Vão'} para a sua conta quando a internet voltar.` : 'Você está sem internet. Pode ler e salvar normalmente.';
  }
  // Envia a fila, em ordem. Falhou no meio: fica tudo guardado e o envio repetido não conta duas vezes (ver PUT /api/books e POST /api/focus).
  let flushing = null;
  const flushPend = () => flushing ||= (navigator.locks ? navigator.locks.request('rb-pend', sendPend) : sendPend()).finally(() => { flushing = null; });
  const waits = s => s === 401 || s === 429 || s >= 500; // vale tentar de novo depois; outro erro nunca vai passar
  async function sendPend() {
    const list = pending(); if (!list.length && !stale) return;
    const r = await fetch('/api/me', { credentials: 'same-origin', signal: limit(WAIT) }), who = r.ok ? (await r.json()).user : undefined;
    if (who === undefined) return;
    if (who?.email === me.email && list.length) {
      const pages = new Map(); // onde cada livro ficou na conta
      for (const i of list) {
        try { const { book } = await sendReading(i, true); if (book) pages.set(i.key, { ...book, end: isEnd(i) && book.currentPage === book.pages ? isoDay(i.at) : pages.get(i.key)?.end }); }
        catch (e) { if (isOffline(e) || waits(e.status)) throw e; console.error('leitura recusada', e); }
      }
      if (pages.size) { // a estante que os outros veem: parte da que está na conta agora, nunca da cópia daqui
        const l = await fetch('/api/library', { credentials: 'same-origin', signal: limit(3 * WAIT) }); if (!l.ok) throw new Error('estante');
        let books = (await l.json()).books || [];
        for (const [k, b] of pages) books = b.end && b.currentPage === b.pages ? closeBook(books, k, b.pages, b.end)
          : books.map(x => bookKey(x) === k && x.status === 'reading' && b.currentPage != null ? { ...x, pages: b.pages, currentPage: b.currentPage, pct: Math.round(b.currentPage / b.pages * 100) } : x);
        if (books.length) { const p = await putLibrary(books, true); if (waits(p.status)) throw new Error('estante'); if (window.rbShelfFromCsv) mergeBase = books; }
      }
      const sent = new Set(list.map(i => i.at));
      setPend(allPend().filter(i => i.u !== me.email || !sent.has(i.at)));
      try { sessionStorage.setItem('rb_sent', String(list.length)); } catch {}
    }
    if (stale) return reloadWhenFree();
    if (booted) { loadBookEdits(); loadLibrary(); saidSent(); }
    paintPend();
  }
  let booted = false;
  function saidSent() {
    const n = Number(sessionStorage.getItem('rb_sent')); if (!n) return;
    sessionStorage.removeItem('rb_sent'); window.rbToast?.(n === 1 ? 'Sua leitura sem internet já está na conta' : `Suas ${n} leituras sem internet já estão na conta`);
  }
  // Abriu com a cópia e a internet voltou: recarrega tudo do servidor, mas nunca no meio de algo que a pessoa está fazendo.
  let freeTimer = 0;
  function reloadWhenFree() {
    clearTimeout(freeTimer);
    if (document.querySelector('dialog[open]') || document.activeElement?.matches('input, textarea, select') || $('focusRoot').dataset.stage === 'ask' || document.body.dataset.view === 'studio' || [...document.querySelectorAll('textarea')].some(t => t.value !== t.defaultValue)) freeTimer = setTimeout(reloadWhenFree, 3000);
    else { sessionStorage.setItem('rb_volta', '1'); location.reload(); }
  }
  const tryFlush = () => { if (me && !document.hidden && (stale || pending().length)) flushPend().catch(() => {}); };
  addEventListener('online', tryFlush); document.addEventListener('visibilitychange', tryFlush); setInterval(tryFlush, 20e3); // o aviso de "online" do celular nem sempre vem
  function loadLibrary() {
    return getMine('/api/library').then(r => r.ok ? r.json() : null).then(d => {
      const goals = () => window.rbGoals?.set(d.goals);
      if (d?.goals) window.rbGoals ? goals() : addEventListener('DOMContentLoaded', () => { goals(); renderProfile(); }, { once: true }); // a resposta chegou antes do app-12
      if (d?.books?.length) { myLibrary = withPendEnds(d.books); renderProfile(); window.rbFeedRefreshRail?.(); }
      else if (d && !lsGet('rb_guide')) { lsSet('rb_guide', 'on'); renderProfile(); } // conta nova: mostra os primeiros passos
      if (d && !d.books?.length && me?.isNew) window.rbTour ? window.rbTour.first() : addEventListener('DOMContentLoaded', () => window.rbTour?.first(), { once: true });
      window.rbMenuFan?.(); // capas da pessoa nas cartas do Menu
      window.rbClubShelf?.();
    }).catch(() => {});
  }


  function openSettings() {
    const guest = !document.body.classList.contains('is-member'), own = !guest || lsGet('rb_visita'); // sem login, a entrada é clara e laranja até a pessoa escolher
    const theme = own ? lsGet('rb_theme') || 'auto' : 'light', accent = own && lsGet('rb_accent') || (guest ? 'laranja' : ''), palette = own && lsGet('rb_palette') || '';
    openDialog('Configurações', `<form method="dialog">
      <div class="rbp-dlg-head"><h3>Configurações</h3>${X_BTN}</div>
      ${me ? `<fieldset class="rbp-seg rbp-set-tabs"><legend style="position:absolute;left:-9999px">Parte das configurações</legend>
        ${[['look', 'Aparência'], ['account', 'Conta'], ['data', 'Seus dados']].map(([v, t], i) => `<label><input type="radio" name="tab" value="${v}" ${i ? '' : 'checked'}>${t}</label>`).join('')}
      </fieldset>` : ''}
      <div class="rbp-set-panel" data-panel="look">
      <div class="rbp-form-sec"><h4>Idioma</h4>
        <label class="rbp-input"><select name="rb-lang" aria-label="Idioma"><option value="">Automático (idioma do aparelho)</option>
          ${[['pt-BR', 'Português (Brasil)'], ['pt-PT', 'Português (Portugal)'], ['en', 'English'], ['es', 'Español'], ['it', 'Italiano'], ['fr', 'Français'], ['ru', 'Русский']].map(([v, t]) => `<option value="${v}" data-no-i18n ${window.rbLangSaved === v ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
        <p class="rbp-hint">No automático, o RetroBook usa o idioma do seu celular ou computador. A escolha fica salva neste aparelho.</p>
      </div>
      <div class="rbp-form-sec"><h4>Tema</h4>
        <fieldset class="rbp-seg"><legend class="rbp-flabel" style="position:absolute;left:-9999px">Tema</legend>
          ${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, t]) => `<label><input type="radio" name="theme" value="${v}" ${theme === v ? 'checked' : ''}>${t}</label>`).join('')}
        </fieldset>
        <p class="rbp-hint">Automático segue o modo claro/escuro do seu celular ou computador.</p>
      </div>
      <div class="rbp-form-sec"><h4>Paleta de cores</h4>
        <fieldset class="rbp-palettes"><legend style="position:absolute;left:-9999px">Paleta de cores</legend>
          ${PALETTES.map(([v, t, dk, lt]) => `<label><input type="radio" name="palette" value="${v}" ${palette === v ? 'checked' : ''}>
            <span class="pv" style="--pv-dk:${dk};--pv-lt:${lt}"><i></i><i></i></span>${t}</label>`).join('')}
        </fieldset>
        <p class="rbp-hint">Padrão é o visual de sempre. Suave e Sóbria são variações, no claro e no escuro.</p>
      </div>
      <div class="rbp-form-sec"><h4>Cor de destaque</h4>
        <fieldset class="rbp-accents"><legend style="position:absolute;left:-9999px">Cor de destaque</legend>
          ${ACCENTS.filter(([v]) => v || !guest).map(([v, t, c]) => `<label><input type="radio" name="accent" value="${v}" ${accent === v ? 'checked' : ''}><span class="dot" style="--c:${c}"></span>${t}</label>`).join('')}
        </fieldset>
        <p class="rbp-hint">Troca todos os tons de destaque do app pela cor escolhida. Seus Stories do Estúdio não mudam; a citação compartilhada no modelo Padrão usa essas cores.</p>
      </div>
      <p class="rbp-hint" data-theme-note>${me ? 'Suas cores ficam salvas na conta: valem em qualquer navegador, e quem visita seu perfil vê ele assim.' : 'Tema e cor ficam salvos neste aparelho.'}</p>
      </div>
      ${me ? `<div class="rbp-set-panel" data-panel="account" hidden>
      <div class="rbp-form-sec"><h4>Perfil</h4><div class="rbp-row-btns">
        <button type="button" data-act="edit">Editar perfil, @usuário e capa</button><button type="button" data-act="tour">Ver os primeiros passos</button><button type="button" data-act="where">Onde fica cada coisa</button><button type="button" data-act="contact">Contato</button></div></div>
      <div class="rbp-form-sec"><h4>Privacidade do perfil</h4>
        <fieldset class="rbp-seg is-two"><legend style="position:absolute;left:-9999px">Privacidade do perfil</legend>
          ${[['0', 'Público'], ['1', 'Privado']].map(([v, t]) => `<label><input type="radio" name="priv" value="${v}" ${me.private === (v === '1') ? 'checked' : ''}>${t}</label>`).join('')}
        </fieldset>
        <p class="rbp-hint">No privado, as pessoas pedem para seguir e você aceita ou recusa nas notificações. Quem não foi aceito vê só seu nome, seguidores, lidos, páginas e nota média. Quem já segue você continua seguindo.</p>
        <p class="rbp-err" hidden></p>
        <div class="rbp-row-btns"><button type="button" data-act="blocked">Bloqueados</button></div></div>
      <div class="rbp-form-sec"><h4>Notificações no celular</h4><div data-push><p class="rbp-hint">Carregando…</p></div></div>
      <div class="rbp-form-sec"><h4>Contas de login</h4><div class="rbp-logins" data-logins><p class="rbp-hint">Carregando…</p></div>
        <p class="rbp-hint">${document.body.classList.contains('is-app') ? 'Para conectar outra conta, abra o RetroBook no navegador.' : 'Conecte outra conta Google<span data-fb> ou o Facebook</span> para entrar no mesmo perfil por qualquer uma delas.'}</p></div>
      <div class="rbp-form-sec"><div class="rbp-row-btns"><button type="button" class="danger" data-act="logout">Sair da conta</button></div></div>
      </div>
      <div class="rbp-set-panel" data-panel="data" hidden>
      <div class="rbp-form-sec"><h4>Suas leituras</h4><div class="rbp-row-btns">
        <button type="button" data-act="import">Importar leituras (CSV)</button>
        <button type="button" data-act="export">Exportar leituras (CSV)</button></div>
        <p class="rbp-hint">Importe o CSV do Maratona, do Skoob ou um exportado daqui. O CSV exportado sai no formato do Goodreads, que o Skoob, o Maratona e outros apps aceitam importar.</p></div>
      <div class="rbp-form-sec"><h4>Apagar</h4><div class="rbp-row-btns">
        <button type="button" class="danger" data-act="clear">Limpar dados de leitura</button>
        <button type="button" class="danger" data-act="delete-account">Excluir minha conta</button></div></div>
      </div>` : ''}
      <p class="rbp-legal"><a href="/privacidade">Termos de uso e privacidade</a></p>
    </form>`, d => {
      d.addEventListener('change', e => {
        if (e.target.name === 'tab') return d.querySelectorAll('[data-panel]').forEach(el => { el.hidden = el.dataset.panel !== e.target.value; });
        if (guest && !lsGet('rb_visita') && /^(theme|accent|palette)$/.test(e.target.name)) { lsSet('rb_theme', 'light'); lsSet('rb_accent', ''); lsSet('rb_palette', ''); lsSet('rb_visita', '1'); }
        if (e.target.name === 'theme') lsSet('rb_theme', e.target.value === 'auto' ? '' : e.target.value);
        if (e.target.name === 'accent') lsSet('rb_accent', e.target.value);
        if (e.target.name === 'palette') lsSet('rb_palette', e.target.value);
        if (e.target.name === 'priv') return savePrivacy(e.target.value === '1');
        window.rbApplyTheme && window.rbApplyTheme();
        if (me && ['theme', 'accent', 'palette'].includes(e.target.name)) saveTheme().then(ok => { if (!ok) d.querySelector('[data-theme-note]').textContent = 'Não foi possível salvar as cores na conta. Elas valem só neste aparelho por enquanto.'; });
      });
      const savePrivacy = async on => {
        const radios = d.querySelectorAll('[name="priv"]'), err = d.querySelector('.rbp-err'); err.hidden = true;
        radios.forEach(r => { r.disabled = true; });
        try { me = window.rbMe = (await api('/api/profile', { private: on })).user; renderProfile(); refreshMyCounts(); }
        catch (ex) { radios[me.private ? 1 : 0].checked = true; err.textContent = ex.message; err.hidden = false; }
        radios.forEach(r => { r.disabled = false; });
      };
      if (me) renderLogins(d.querySelector('[data-logins]'));
      if (me) window.rbPush?.draw(d.querySelector('[data-push]'));
      d.addEventListener('click', e => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (act === 'edit') { d.close(); openEditProfile(); }
        if (act === 'tour') { d.close(); window.rbTour?.open(); }
        if (act === 'where') { d.close(); window.rbTour?.where(); }
        if (act === 'contact') { d.close(); window.rbContact?.(); }
        if (act === 'logout') { d.close(); logout(); }
        if (act === 'import') { d.close(); importCsv(); }
        if (act === 'export') exportCsv();
        if (act === 'blocked') { d.close(); openBlocked(); }
        if (act === 'clear') { d.close(); openClearData(); }
        if (act === 'delete-account') { d.close(); openDeleteAccount(); }
      });
    });
  }

  // Configurações → Contas de login: o que já entra nesta conta tem ✓; o resto tem Conectar (no site; o app não abre o login pela página).
  async function renderLogins(box) {
    let logins;
    try { logins = (await (await fetch('/api/auth/logins', { credentials: 'same-origin' })).json()).logins; } catch {}
    if (!logins) { box.innerHTML = '<p class="rbp-hint">Não foi possível carregar suas contas de login.</p>'; return; }
    box.innerHTML = [['google', 'Google', '/api/auth/login?link=1'], ['facebook', 'Facebook', '/api/auth/facebook?link=1']].map(([p, name, href]) => {
      const mine = logins.filter(l => l.provider === p);
      const fb = p === 'facebook' ? ' data-fb' : ''; // escondidos enquanto o Facebook está desligado (index.html), menos um Facebook já conectado
      return `<div class="rbp-login${mine.length ? ' is-on' : ''}"${mine.length ? '' : fb}><span class="rbp-login-name">${name}</span>
        <span class="rbp-login-who">${mine.length ? mine.map(l => `<span><i aria-hidden="true">✓</i> ${esc(l.email || 'Conectado')}</span>`).join('') : 'Não conectado'}</span>
        <a class="rbp-chipbtn" href="${href}" data-site-only${fb}>${mine.length ? 'Adicionar outra' : 'Conectar'}</a></div>`;
    }).join('');
  }

  function openEditProfile(focus, draft) {
    const locked = me.handle && me.handleChangeAt && Date.now() < me.handleChangeAt;
    const current = (me.banner || '');
    const covers = [...new Set((window.rbGetShelf ? window.rbGetShelf() : []).map(b => b.coverUrl).filter(u => u && u.startsWith('https://')))].slice(0, 7);
    if (current.startsWith('https://') && !covers.includes(current)) covers.unshift(current); // sem ela na lista, salvar apagaria a capa escolhida
    const opt = (val, inner, style = '') => `<label ${style}><input type="radio" name="banner" value="${esc(val)}" ${current === val ? 'checked' : ''} aria-label="${esc(inner.replace(/<[^>]+>/g, '') || 'Capa de livro')}">${inner}</label>`;
    openDialog('Editar perfil', `<form>
      <div class="rbp-dlg-head"><h3>Editar perfil</h3>${X_BTN}</div>
      <div class="rbp-form-sec"><label class="rbp-flabel" for="rbpName">Nome</label>
        <div class="rbp-input"><input id="rbpName" name="name" maxlength="50" value="${esc(me.name || '')}" autocomplete="name"></div></div>
      <div class="rbp-form-sec"><label class="rbp-flabel" for="rbpHandle">@usuário</label>
        <div class="rbp-input"><b>@</b><input id="rbpHandle" name="handle" maxlength="21" value="${esc(me.handle || '')}" ${locked ? 'disabled' : ''} autocapitalize="none" autocomplete="username" spellcheck="false"></div>
        <p class="rbp-hint">${locked
          ? `Você poderá trocar o @ a partir de <b>${dateBR(me.handleChangeAt)}</b>.`
          : 'Único no RetroBook. Depois de escolher, só dá para trocar após 30 dias, e você não poderá voltar a um @ que já usou.'}</p></div>
      <div class="rbp-form-sec"><label class="rbp-flabel" for="rbpBio">Biografia</label>
        <textarea id="rbpBio" name="bio" class="rbp-bio-in" maxlength="160" rows="3" placeholder="Conte um pouco sobre você">${esc(me.bio || '')}</textarea>
        <span class="rbp-count" data-bio-n></span></div>
      <div class="rbp-form-sec"><span class="rbp-flabel">Foto de perfil</span>
        <div class="rbp-photo-row"><span class="rbp-photo">${me.avatar ? `<img src="${esc(me.avatar)}" alt="" referrerpolicy="no-referrer">` : ''}</span>
          <div style="display:grid;gap:6px;justify-items:start"><button type="button" class="rbp-chipbtn" data-upload="avatar">Trocar foto</button>
          ${me.hasPhoto ? '<button type="button" class="rbp-linkbtn" data-remove-photo>Usar a foto do Google</button>' : ''}</div></div>
        <p class="rbp-hint">Formato quadrado, 400 × 400 px. Você ajusta o enquadramento depois de escolher.</p></div>
      <div class="rbp-form-sec" id="rbpBannerSec"><span class="rbp-flabel">Capa do perfil</span>
        <button type="button" class="rbp-chipbtn" data-upload="banner" style="justify-self:start">Enviar imagem da galeria</button>
        <p class="rbp-hint">Tamanho ideal: 1500 × 500 px (formato 3:1). Você arrasta e dá zoom para ajustar, e o que ficar no quadro é o que aparece no perfil.</p>
        <fieldset class="rbp-banners"><legend style="position:absolute;left:-9999px">Capa do perfil</legend>
          ${opt('', '<span class="none">Automática</span>')}
          ${current.startsWith('/api/img') ? opt(current, '', `style="background-image:url('${esc(current)}')" title="Sua imagem"`) : ''}
          ${BANNERS.map(([id, t]) => opt(`preset:${id}`, '', `class="preset-${id}" title="${t}"`).replace('aria-label="Capa de livro"', `aria-label="${t}"`)).join('')}
          ${covers.map(u => opt(u, '', `style="background-image:url('${esc(u)}')" title="Capa de livro"`)).join('')}
        </fieldset>
        <p class="rbp-hint">Automática usa a capa do livro que você está lendo. Você também pode escolher uma capa da sua estante.</p></div>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const form = d.querySelector('form'), err = d.querySelector('.rbp-err');
      const countBio = () => { d.querySelector('[data-bio-n]').textContent = `${form.bio.value.length}/160`; };
      form.bio.addEventListener('input', countBio);
      if (draft) for (const k in draft) form[k].value = draft[k];
      countBio();
      const reopen = to => { const typed = { name: form.name.value, bio: form.bio.value, handle: form.handle.value }; d.close(); renderProfile(); openEditProfile(to, typed); }; // a foto vale na hora: o que já foi digitado continua
      if (focus === 'banner') setTimeout(() => d.querySelector('#rbpBannerSec').scrollIntoView({ block: 'center' }), 50);
      d.addEventListener('click', async e => {
        const up = e.target.closest('[data-upload]');
        if (up) {
          const kind = up.dataset.upload;
          const blob = await pickAndCrop(kind === 'avatar' ? { aspect: 1, w: 400, h: 400, round: true, title: 'Ajustar foto' } : { aspect: 3, w: 1500, h: 500, title: 'Ajustar capa', fx: true });
          if (!blob) return;
          up.disabled = true;
          try {
            const r = await fetch(`/api/img?k=${kind}`, { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': blob.type }, body: blob });
            const data = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(data.error || 'Não foi possível enviar a imagem.');
            me = data.user; window.rbMe = me; syncAvatar(); reopen(kind === 'banner' ? 'banner' : undefined);
          } catch (ex) { err.textContent = ex.message; err.hidden = false; up.disabled = false; }
        }
        if (e.target.closest('[data-remove-photo]')) {
          try {
            const r = await fetch('/api/img?k=avatar', { method: 'DELETE', credentials: 'same-origin' });
            me = (await r.json()).user; window.rbMe = me; syncAvatar(); reopen();
          } catch { err.textContent = 'Não foi possível remover. Tente de novo.'; err.hidden = false; }
        }
      });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        err.hidden = true;
        const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
        try {
          const name = form.name.value.trim(), banner = form.banner.value, bio = form.bio.value.trim();
          if (name !== me.name || banner !== (me.banner || '') || bio !== (me.bio || '')) me = (await api('/api/profile', { name, banner, bio })).user;
          const h = form.handle && !form.handle.disabled ? form.handle.value.trim().replace(/^@+/, '').toLowerCase() : '';
          if (h && h !== me.handle) {
            if (me.handle && !await window.rbPopup({ title: `Trocar @${me.handle} por @${h}?`, text: `Você não poderá voltar para @${me.handle} e só poderá trocar de novo em 30 dias.`, ok: 'Trocar', cancel: 'Cancelar' })) { btn.disabled = false; return; }
            me = (await api('/api/handle', { handle: h })).user; window.rbSyncUrl();
          }
          d.close(); renderProfile();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
        finally { btn.disabled = false; }
      });
    });
  }

  function syncAvatar() {
    if (!me.avatar) return;
    $('mtbProfileAvatar').src = me.avatar;
    $('mtbProfileAvatar').hidden = false;
    $('mtbProfileIcon').style.display = 'none';
  }

  // Escolhe uma imagem e deixa a pessoa arrastar/dar zoom dentro do quadro. Devolve um JPEG do tamanho pedido.
  function pickAndCrop(o) {
    return new Promise(resolve => {
      const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.hidden = true;
      document.body.appendChild(input); // solto na memória, o navegador podia descartá-lo com a galeria aberta e a foto escolhida se perdia
      input.addEventListener('cancel', () => { input.remove(); resolve(null); });
      input.addEventListener('change', () => {
        input.remove();
        const file = input.files[0]; if (!file) return resolve(null);
        const img = new Image(), url = URL.createObjectURL(file);
        img.onerror = () => { URL.revokeObjectURL(url); oops('Não foi possível abrir essa imagem.'); resolve(null); };
        img.onload = () => {
          let done = false;
          openDialog(o.title, `<form>
            <div class="rbp-dlg-head"><h3>${o.title}</h3>${X_BTN}</div>
            <div class="rbp-crop${o.round ? ' round' : ''}" style="aspect-ratio:${o.aspect}${o.aspect < 1 ? `;margin-inline:auto;width:min(100%, max(180px, (100dvh - 340px) * ${o.aspect}))` : ''}"><img src="${url}" alt="" draggable="false"><i class="shade"></i></div>
            <label class="rbp-flabel" for="rbpZoom">Zoom</label>
            <input id="rbpZoom" type="range" min="1" max="4" step="0.01" value="1" style="accent-color:var(--accent)">
            ${o.fx ? `<label class="rbp-flabel" for="rbpLight">Luz</label>
            <div class="rbp-crop-range"><span>Escurecer</span><input id="rbpLight" type="range" min="-60" max="60" step="1" value="0"><span>Clarear</span></div>
            <label class="rbp-flabel" for="rbpBlur">Desfoque</label>
            <div class="rbp-crop-range"><span>Nítida</span><input id="rbpBlur" type="range" min="0" max="30" step="1" value="0"><span>Desfocada</span></div>` : ''}
            <p class="rbp-hint">Arraste a imagem para enquadrar.</p>
            <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Usar imagem</button></div>
          </form>`, d => {
            const box = d.querySelector('.rbp-crop'), el = box.querySelector('img'), zoom = d.querySelector('#rbpZoom');
            const light = d.querySelector('#rbpLight'), blurIn = d.querySelector('#rbpBlur'), shade = box.querySelector('.shade');
            let z = 1, x = 0, y = 0, W = 0, H = 0, base = 1, lum = 0, blur = 0;
            // Luz: véu preto (escurecer) ou branco (clarear), igual na prévia e na imagem final. Desfoque em px da imagem final.
            const veil = () => lum < 0 ? `rgba(0,0,0,${-lum / 100})` : `rgba(255,255,255,${lum / 100 * 0.7})`;
            const paintFx = () => { shade.style.background = lum ? veil() : ''; el.style.filter = blur ? `blur(${blur * W / o.w}px)` : ''; };
            light?.addEventListener('input', () => { lum = Number(light.value); paintFx(); });
            blurIn?.addEventListener('input', () => { blur = Number(blurIn.value); paintFx(); });
            const clamp = () => { const s = base * z; x = Math.min(0, Math.max(W - img.width * s, x)); y = Math.min(0, Math.max(H - img.height * s, y)); };
            const paint = () => { clamp(); const s = base * z; el.style.width = `${img.width * s}px`; el.style.transform = `translate(${x}px, ${y}px)`; };
            const fit = () => { W = box.clientWidth; H = box.clientHeight; base = Math.max(W / img.width, H / img.height); x = (W - img.width * base * z) / 2; y = (H - img.height * base * z) / 2; paint(); };
            requestAnimationFrame(fit);
            zoom.addEventListener('input', () => {
              const old = base * z, cx = W / 2, cy = H / 2;
              z = Number(zoom.value); const s = base * z;
              x = cx - (cx - x) * s / old; y = cy - (cy - y) * s / old; paint();
            });
            let drag = null;
            box.addEventListener('pointerdown', e => { drag = { px: e.clientX, py: e.clientY, x, y }; box.setPointerCapture(e.pointerId); });
            box.addEventListener('pointermove', e => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; paint(); });
            box.addEventListener('pointerup', () => { drag = null; });
            d.addEventListener('close', () => { URL.revokeObjectURL(url); if (!done) resolve(null); });
            d.querySelector('form').addEventListener('submit', e => {
              e.preventDefault();
              const s = base * z, c = document.createElement('canvas'); c.width = o.w; c.height = o.h;
              const ctx = c.getContext('2d'), sx = -x / s, sy = -y / s, sw = W / s, sh = H / s;
              ctx.drawImage(img, sx, sy, sw, sh, 0, 0, o.w, o.h);
              if (blur) {
                if ('filter' in ctx) { // desenha com sobra nas bordas para o desfoque não escurecer os cantos
                  const m = blur * 2, k = sw / o.w;
                  ctx.filter = `blur(${blur}px)`;
                  ctx.drawImage(img, sx - m * k, sy - m * k, sw + 2 * m * k, sh + 2 * m * k, -m, -m, o.w + 2 * m, o.h + 2 * m);
                  ctx.filter = 'none';
                } else { // navegador sem filtro no canvas (Safari antigo): reduz e amplia, que dá um desfoque parecido
                  const t = document.createElement('canvas'), f = 1 / (1 + blur / 3);
                  t.width = Math.max(1, Math.round(o.w * f)); t.height = Math.max(1, Math.round(o.h * f));
                  t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
                  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(t, 0, 0, o.w, o.h);
                }
              }
              if (lum) { ctx.fillStyle = veil(); ctx.fillRect(0, 0, o.w, o.h); }
              window.rbWebp(c).then(b => { done = true; d.close(); resolve(b); });
            });
          });
        };
        img.src = url;
      });
      input.click();
    });
  }

  function openPickHandle() {
    const suggestion = (me.name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 20);
    openDialog('Escolha seu @usuário', `<form>
      <div class="rbp-dlg-head"><h3>Escolha seu @usuário</h3>${X_BTN}</div>
      <p class="rbp-hint" style="font-size:14px">É assim que as pessoas vão encontrar você no RetroBook. Ele é único: quem escolher primeiro fica com ele.</p>
      <div class="rbp-input"><b>@</b><input name="handle" maxlength="21" value="${esc(suggestion)}" autocapitalize="none" spellcheck="false" aria-label="@usuário" required></div>
      <p class="rbp-hint">3 a 20 caracteres: letras sem acento, números, ponto ou _. Depois de escolher, só dá para trocar após 30 dias.</p>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Agora não</button><button type="submit" class="gf-pill">Confirmar @</button></div>
    </form>`, d => {
      const form = d.querySelector('form'), err = d.querySelector('.rbp-err');
      form.addEventListener('submit', async e => {
        e.preventDefault();
        err.hidden = true;
        try { me = (await api('/api/handle', { handle: form.handle.value })).user; window.rbSyncUrl(); d.close(); renderProfile(); }
        catch (ex) { err.textContent = ex.message; err.hidden = false; }
      });
    });
  }
  $('settingsBtn').addEventListener('click', openSettings);
  window.rbOpenSettings = openSettings; window.rbOpenEditProfile = () => openEditProfile(); // para o guia do app-13

  // ---------- Páginas da edição e progresso (salvos na conta) ----------
  window.rbBookEdits = new Map();
  window.rbBookKey = b => bookKey(b);
  // O mesmo livro, mesmo que a outra pessoa tenha outra edição: ISBN igual, ou título igual (sem o "#1" da série e sem "(edição...)") e autor compatível.
  const plainTitle = t => nk(cleanTitle(t).replace(/\s*\([^()]*\b(edi[çc][ãa]o|edition|capa)\b[^()]*\)/gi, ''));
  function sameWork(a, b) {
    const codes = x => [x.isbn, x.isbn13, x.isbn10].map(isbn13).filter(Boolean), mine = codes(b);
    if (codes(a).some(c => mine.includes(c))) return true;
    const x = lastName(a.author), y = lastName(b.author), t = plainTitle(a.title);
    return Boolean(t.trim()) && t === plainTitle(b.title) && (!x || !y || x === y);
  }
  // O que este livro é para você: 'reading', 'read', 'have' (tem e não leu), 'want' ou ''. Vale também no perfil de outra pessoa.
  window.rbBookState = b => {
    if (!me) return '';
    const shelves = window.rbMyShelves?.() || [], now = aliases.get(bookKey(b)), is = x => sameWork(b, x) || (now && bookKey(x) === now);
    const on = f => shelves.some(s => f(s) && s.books.some(is));
    const st = on(s => s.abandoned) ? [] : myBooks().filter(is).map(x => x.status); // abandonado: pode voltar para o Quero ler
    return st.includes('reading') ? 'reading' : st.includes('read') ? 'read' : on(s => s.owned) ? 'have' : on(s => s.kind === 'want') ? 'want' : '';
  };
  // Botão Quero ler: se o livro já é seu, diz o que ele é em vez de oferecer de novo.
  const BOOK_STATE = { reading: '✓ Você está lendo', read: '✓ Você já leu', have: '✓ Já está nos seus livros', want: '✓ Na sua lista Quero ler' };
  window.rbPaintWant = (btn, b) => {
    const paint = () => { const st = window.rbBookState(b); if (st) { btn.textContent = BOOK_STATE[st]; btn.disabled = true; } };
    paint(); if (me && !window.rbMyShelves?.()) window.rbShelvesCall?.().then(paint, () => {});
  };
  function loadBookEdits() {
    return getMine('/api/books').then(r => r.ok ? r.json() : null).then(d => {
      daysLoaded = Boolean(d); readingDays = d?.days || []; dayPages = d?.dayPages || {}; bookDays = d?.bookDays || {}; focusData = d?.focus || {}; refreshMyCounts(); paintPend();
      (d?.covers || []).forEach(c => window.rbBookEdits.set(c.bookKey, { ...(window.rbBookEdits.get(c.bookKey) || { bookKey: c.bookKey }), cover: c.cover }));
      (d?.isbns || []).forEach(c => window.rbBookEdits.set(c.bookKey, { ...(window.rbBookEdits.get(c.bookKey) || { bookKey: c.bookKey }), isbn: c.isbn }));
      const wait = d ? pending() : [];
      if (!d?.books?.length && !d?.covers?.length && !wait.length) return renderProfile();
      (d.books || []).forEach(e => window.rbBookEdits.set(e.bookKey, { ...(window.rbBookEdits.get(e.bookKey) || {}), ...e }));
      wait.forEach(applyPend);
      window.rbRefreshStats && window.rbRefreshStats();
      renderProfile();
    }).catch(() => {});
  }
  window.rbReadingLog = () => ({ days: readingDays, dayPages, bookDays, focus: focusData });
  // Marca hoje como dia de leitura também aqui (o servidor já marcou). Devolve a sequência nova, ou 0 se hoje já contava.
  function markToday(pages = 0) {
    if (!daysLoaded) return 0; // sem saber os dias anteriores, o número sairia errado
    const k = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), fresh = !readingDays.includes(k);
    if (fresh) readingDays = [k, ...readingDays];
    if (pages) dayPages = { ...dayPages, [k]: Math.max(0, (dayPages[k] || 0) + pages) };
    return fresh ? streakOf(readingDays) : 0;
  }
  const streakScene = n => n ? [['streak', { streak: n }]] : [];
  // Post de progresso; na última página vira "terminou um livro".
  const readingPost = (b, pages, cur) => ({ kind: 'reading', title: b.title, author: b.author || '', cover: b.coverUrl || '', genre: b.genre || (window.rbGenreOf && window.rbGenreOf(b.title)) || '',
    pct: Math.min(100, Math.round(cur / pages * 100)), body: cur === pages ? `${fmt(pages)} páginas lidas.` : isEbook(b) ? `${pctOf(cur, pages)}% do e-book.` : `Página ${cur} de ${pages}.` });
  // Depois de salvar a página: `b` é o livro como estava antes; `counted` = páginas que o servidor somou no dia.
  function celebrateProgress(b, pages, cur, counted) {
    const n = markToday(counted), from = Math.min(b.currentPage || 0, pages), scene = { cover: cover(b), title: b.title, from, to: cur, total: pages };
    // Ordem: progresso, depois livro concluído (se chegou na última página), depois a sequência (só na primeira leitura do dia).
    return () => window.rbCelebrate([...(cur > from ? [['pages', scene]] : []), ...(cur > from && cur === pages ? [['finish', { ...scene, post: readingPost(b, pages, cur) }]] : []), ...streakScene(n)]);
  }
  // Chegou na última página: o livro sai de Lendo e vai para os lidos, com a data de hoje.
  async function finishBook(b, pages, cur) {
    if (!pages || cur !== pages) return;
    const k = bookKey(b), all = myBooks(), prev = all.find(x => bookKey(x) === k);
    if (!prev || prev.status !== 'reading') return;
    const books = closeBook(all, k, pages, isoDay(Date.now()));
    const r = await putLibrary(books);
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'O progresso foi salvo, mas não deu para mover o livro para os lidos. Tente de novo.');
    myLibrary = books; if (window.rbShelfFromCsv) mergeBase = books; landing.set(k, 0);
    applySagas(await r.json().catch(() => null));
  }
  function openPagesDialog(b) {
    const key = bookKey(b), reading = b.status === 'reading', ebook = reading && isEbook(b);
    return openDialog(`Páginas de ${b.title}`, `<form>
      <div class="rbp-dlg-head"><h3>${reading ? 'Atualizar progresso' : 'Páginas da sua edição'}</h3>${X_BTN}</div>
      <p class="rbp-hint" style="font-size:14px"><b>${esc(b.title)}</b>${b.author ? ` • ${esc(b.author)}` : ''}</p>
      <div class="rbp-form-sec"><label class="rbp-flabel" for="rbpPages">Total de páginas da sua edição</label>
        <div class="rbp-input"><input id="rbpPages" name="pages" type="number" inputmode="numeric" min="1" max="20000" step="1" value="${b.pages || ''}" required></div>
        <p class="rbp-hint">O número do ISBN pode ser de outra edição. O que você salvar aqui vale só no seu perfil e entra nas suas estatísticas e na retrospectiva.</p></div>
      ${reading ? `<div class="rbp-form-sec"><label class="rbp-flabel" for="rbpCur">${ebook ? 'Quantos % do e-book você já leu' : 'Página em que você está'}</label>
        <div class="rbp-input"><input id="rbpCur" name="cur" type="number" inputmode="numeric" min="0"${ebook ? ' max="100"' : ''} step="1" value="${ebook ? pctOf(b.currentPage || 0, b.pages) : b.currentPage || 0}" required>${ebook ? '<b>%</b>' : ''}</div>
        <div class="rbp-row" style="margin-top:10px"><div class="rbp-bar"><i id="rbpPctBar"></i></div><b id="rbpPct">0%</b></div></div>
        <label class="rbf-share"><input type="checkbox" name="share"${lsGet('rb_share_progress') ? ' checked' : ''}> Postar o progresso no feed</label>` : ''}
      <p class="rbp-err" hidden></p>
      <div class="actions">${reading ? '<button type="button" class="gf-apk-pill rbp-done-btn" data-done>Terminei</button>' : ''}<button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const form = d.querySelector('form'), err = d.querySelector('.rbp-err');
      const curPage = () => { const c = Number(form.cur.value) || 0; return ebook ? pageOf(Math.min(100, c), Number(form.pages.value) || 0) : c; }; // e-book: % vira página
      const paint = () => {
        if (!form.cur) return;
        const p = Number(form.pages.value) || 0, c = curPage();
        if (!ebook) form.cur.max = p || '';
        const pct = pctOf(c, p);
        d.querySelector('#rbpPct').textContent = `${pct}%`;
        d.querySelector('#rbpPctBar').style.width = `${pct}%`;
        form.share.closest('label').hidden = p > 0 && c === p; // livro terminado: publicar fica na comemoração
      };
      form.addEventListener('input', paint); paint();
      // Terminei: vai direto para a última página e salva.
      d.querySelector('[data-done]')?.addEventListener('click', () => { if (form.pages.reportValidity()) { form.cur.value = ebook ? 100 : form.pages.value; paint(); form.requestSubmit(); } });
      form.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
        try {
          const body = { bookKey: key, pages: Number(form.pages.value), currentPage: form.cur ? curPage() : null };
          const { book, bookDays: bd, counted, kept } = reading ? await saveReading({ key, pages: body.pages, to: body.currentPage, turn: true, secs: 0, read: 0 }) : await api('/api/books', body);
          if (kept) {
            window.rbRefreshStats?.(); d.close(); renderProfile();
            return window.rbToast?.(form.share?.checked && body.currentPage !== body.pages ? `${PEND_MSG} O post no feed não foi feito.` : PEND_MSG);
          }
          bookDays = bd || bookDays;
          const party = body.currentPage !== null && celebrateProgress(b, body.pages, body.currentPage, counted);
          window.rbBookEdits.set(key, { ...(window.rbBookEdits.get(key) || {}), ...book });
          if (reading) await finishBook(b, body.pages, body.currentPage);
          window.rbRefreshStats && window.rbRefreshStats();
          if (form.share && body.currentPage !== body.pages) lsSet('rb_share_progress', form.share.checked ? '1' : ''); // lembra a última escolha
          if (form.share?.checked && window.rbPost && body.currentPage !== body.pages) window.rbPost(readingPost(b, body.pages, body.currentPage));
          d.close(); renderProfile(); window.rbFeedRefreshRail && window.rbFeedRefreshRail(); window.rbSyncLibrary();
          party && party();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
        finally { btn.disabled = false; }
      });
    });
  }

  // ---------- Foco: timer de leitura. Play na página em que começa; no pause pergunta a página em que parou, salva o progresso
  // e guarda a sessão (tempo e páginas) para a previsão de término pelo tempo por página. ----------
  // A sessão em andamento fica neste aparelho (rb-focus-run): sair da tela ou recarregar a página não perde o tempo.
  // {key, from, acc: ms já contados, at: quando o play começou (null = pausado)}
  const FOCUS_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/></svg>';
  const focusRun = () => { try { return JSON.parse(lsGet('rb-focus-run') || 'null'); } catch { return null; } };
  const setFocusRun = r => { lsSet('rb-focus-run', r ? JSON.stringify(r) : ''); syncLive(); };
  // Ao vivo: enquanto o timer corre, o servidor sabe que a pessoa está lendo e o perfil dela mostra "Ao vivo" no Lendo agora.
  // since: quando a sessão começou sem contar as pausas (o mesmo tempo do relógio do Foco). Avisa de novo a cada minuto.
  let liveSent = false, liveBeat = 0;
  function syncLive(gone) {
    clearTimeout(liveBeat);
    const r = me && !gone ? focusRun() : null, opt = { credentials: 'same-origin', keepalive: true };
    if (!r?.at) { if (liveSent) { liveSent = false; fetch('/api/focus', { ...opt, method: 'DELETE' }).catch(() => {}); } return; }
    liveSent = true;
    fetch('/api/focus', { ...opt, method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookKey: r.key, since: r.at - r.acc, away: document.hidden }) }).catch(() => {});
    liveBeat = setTimeout(syncLive, 60e3);
  }
  addEventListener('pagehide', () => liveSent && syncLive(true)); // fechou o site ou o app: some na hora
  addEventListener('pageshow', e => e.persisted && syncLive());
  document.addEventListener('visibilitychange', () => { if (liveSent) syncLive(); if (!document.hidden && other) pollLive(); }); // tela apagada: o aviso vale mais tempo
  // No perfil de outra pessoa: pergunta a cada 25 s se ela está lendo agora. No seu, vale o timer deste aparelho.
  let liveOf = null, livePoll = 0;
  function pollLive() {
    clearTimeout(livePoll);
    const h = other?.handle; if (!h) return;
    if (!document.hidden && document.body.dataset.view === 'about') fetch(`/api/focus?handle=${encodeURIComponent(h)}`, { credentials: 'same-origin' })
      .then(r => r.ok ? r.json() : null).then(d => {
        const live = d?.live?.bookKey ? { bookKey: d.live.bookKey, since: Number(d.live.since) } : null;
        if (other?.handle !== h || JSON.stringify(live) === JSON.stringify(liveOf)) return;
        liveOf = live; if (activeTab === 'shelf' && shelfView === 'all') renderProfile();
      }).catch(() => {});
    livePoll = setTimeout(pollLive, 25e3);
  }
  const liveNow = () => { if (other) return liveOf; const r = focusRun(); return r?.at ? { bookKey: r.key, since: r.at - r.acc } : null; };
  setInterval(() => document.querySelectorAll('[data-live-since]').forEach(el => { el.textContent = clock(Math.max(0, Date.now() - Number(el.dataset.liveSince))); }), 1000);
  const clock = ms => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60, p = n => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`; };
  // A área Foco (/foco): o livro que está lendo, o timer e o tempo de leitura. O botão do card "Lendo agora" abre esta mesma tela.
  let focusKey = '', focusTick = 0;
  const isoDay = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  async function openFocus(b) {
    const run = focusRun();
    if (run && run.key !== bookKey(b)) { // outro livro já está no Foco
      const t = myBooks().find(x => bookKey(x) === run.key)?.title || 'outro livro';
      if (!await window.rbPopup({ title: 'Trocar o livro do Foco?', text: `Há uma sessão aberta de ${t}. O tempo dela não vai ser salvo.`, ok: 'Trocar', cancel: 'Cancelar' })) return;
      setFocusRun(null);
    }
    focusKey = bookKey(b); renderFocus(true);
    document.querySelector('.app-nav-item[data-view="focus"]')?.click();
  }
  // Tempo de hoje, ritmo, o que falta e os últimos 7 dias. O tempo do dia soma todos os livros.
  function focusStats(b) {
    const perDay = d => Object.values(focusData).reduce((s, f) => s + (f.days?.[d] || 0), 0), now = Date.now();
    const week = Array.from({ length: 7 }, (_, i) => { const t = now - (6 - i) * 864e5; return { t, sec: perDay(isoDay(t)) }; });
    const f = b && focusEstimate(b, focusData[bookKey(b)]), max = Math.max(...week.map(d => d.sec)), total = week.reduce((s, d) => s + d.sec, 0);
    const tile = (label, v, sub) => `<div class="rbp-card"><p class="rbp-label">${label}</p><b>${v}</b><small>${sub}</small></div>`;
    return `<div class="rbp-fa-tiles">
        ${tile('Hoje', week[6].sec ? dur(week[6].sec) : '0 min', 'de leitura no Foco')}
        ${tile('Seu ritmo', f ? perPageTxt(f.perPage) : '—', f ? 'por página neste livro' : 'aparece depois da primeira sessão')}
        ${tile('Para terminar', f ? `~${dur(f.leftSec)}` : '—', f?.date ? whenHtml(f) : 'a previsão usa o seu ritmo')}
      </div>
      <section class="rbp-card"><p class="rbp-label">Últimos 7 dias</p><h3 class="rbp-title">${total ? `Você leu <em>${dur(total)}</em> no Foco` : 'Seu tempo de leitura vai aparecer aqui'}</h3>
        <div class="rbp-cols">${week.map(d => `<div><span>${d.sec ? dur(d.sec) : ''}</span><i style="height:${d.sec ? Math.max(8, d.sec / max * 100) : 3}%;background:${d.sec ? 'var(--accent)' : 'var(--border-strong)'}"></i>${new Date(d.t).toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' }).replace('.', '')}</div>`).join('')}</div></section>`;
  }
  // force: monta de novo. Sem ele, uma sessão em andamento (ou o campo que a pessoa está preenchendo) fica como está e só os números mudam.
  function renderFocus(force) {
    const root = $('focusRoot');
    if (!me) return;
    const reading = notAbandoned(myBooks()).filter(b => b.status === 'reading'), by = k => reading.find(b => bookKey(b) === k);
    let run = focusRun();
    let book = (run && by(run.key)) || by(focusKey) || reading[0];
    const stageNow = root.dataset.stage, key = book ? bookKey(book) : '';
    if (!force && root.firstChild && (stageNow === 'done' || (root.dataset.key === key && (['run', 'ask'].includes(stageNow) || root.contains(document.activeElement))))) {
      if (book) root.querySelector('[data-stats]').innerHTML = focusStats(book);
      return;
    }
    clearInterval(focusTick); root.dataset.key = key; root.dataset.stage = '';
    if (!book) {
      root.innerHTML = `<section class="rbp-card rbp-empty"><p class="rbp-label">Foco</p><h3 class="rbp-title">Nenhum livro em leitura</h3>
        <p class="rbp-sub">Comece a ler um livro para marcar o seu tempo de leitura aqui.</p>
        <div class="rbp-empty-actions"><button type="button" class="gf-pill" data-fa="find">Buscar um livro</button></div></section>`;
      return;
    }
    if (run && run.key !== key) run = null;
    const elapsed = () => run ? run.acc + (run.at ? Date.now() - run.at : 0) : 0, hasPages = book.pages > 0;
    const eb = isEbook(book), shown = pg => eb ? pctOf(pg, book.pages) : pg; // e-book: os campos são em %, a sessão guarda páginas
    const others = reading.filter(b => b !== book);
    root.innerHTML = `<form class="rbp-card rbp-fa" novalidate>
        <div class="rbp-fa-book">${cover(book)}<div><p class="rbp-label">Lendo agora</p><h3>${esc(book.title)}</h3><p>${esc(book.author || '')}</p><p data-where></p></div></div>
        <div class="rbp-fa-timer">
          <div class="rbp-fa-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="55" pathLength="100" data-ring/></svg>
            <p class="rbp-focus-clock" role="timer" aria-live="off" data-clock>00:00</p><small data-pct></small></div>
          <div data-stagebox></div><p class="rbp-err" role="alert" hidden></p><p class="rbp-hint rbp-focus-off" role="status" data-off hidden></p>
        </div>
      </form>
      ${others.length ? `<section class="rbp-card rbp-fa-more"><p class="rbp-label">Trocar de livro</p><div>${others.map(b => `<button type="button" data-fa="pick" data-key="${esc(bookKey(b))}">${cover(b)}<span>${esc(b.title)}</span></button>`).join('')}</div></section>` : ''}
      <div data-stats class="rbp-fa-stats">${focusStats(book)}</div>`;
    const q = x => root.querySelector(x), form = q('form'), stage = q('[data-stagebox]'), err = q('.rbp-err'), clk = q('[data-clock]');
    const paintClock = () => { clk.textContent = clock(elapsed()); };
    const fail = t => { err.textContent = t; err.hidden = false; };
    const where = () => {
      const pct = hasPages ? pctOf(book.currentPage || 0, book.pages) : 0;
      q('[data-where]').textContent = hasPages ? spotTxt(book, book.currentPage || 0, book.pages) : 'Sem o total de páginas';
      q('[data-pct]').textContent = hasPages ? `${pct}% do livro` : ''; q('[data-ring]').style.strokeDasharray = `${pct} 100`;
    };
    const show = name => {
      err.hidden = true; clearInterval(focusTick); paintClock(); where(); root.dataset.stage = name;
      if (name === 'ready') stage.innerHTML = hasPages ? `<label class="rbp-fa-page" for="rbfFrom">${eb ? 'Começar em (%)' : 'Começar na página'} <input id="rbfFrom" name="from" type="number" inputmode="numeric" min="0" max="${eb ? 100 : book.pages}" step="1" value="${shown(book.currentPage || 0)}"></label>
        <button type="submit" class="gf-pill rbp-focus-go">▶ Começar a ler</button>`
        : `<p class="rbp-hint">Informe quantas páginas tem a sua edição para usar o timer.</p><button type="button" class="gf-pill rbp-focus-go" data-fa="pages">Informar páginas</button>`;
      if (name === 'run') {
        stage.innerHTML = `<p class="rbp-hint rbp-focus-from">Começou ${eb ? `em ${shown(run.from)}%` : `na página ${fmt(run.from)}`}. Boa leitura!</p><button type="button" class="gf-pill rbp-focus-go" data-go="pause">❚❚ Pausar</button>`;
        focusTick = setInterval(paintClock, 500);
      }
      if (name === 'ask') stage.innerHTML = `<label class="rbp-fa-page" for="rbfTo">${eb ? 'Em quantos % você parou?' : 'Em que página você parou?'} <input id="rbfTo" name="to" type="number" inputmode="numeric" min="0" max="${eb ? 100 : book.pages}" step="1" value="${shown(run.from)}" required></label>
        <div class="actions"><button type="button" class="gf-apk-pill" data-go="resume">Voltar ao timer</button><button type="submit" class="gf-pill">Salvar</button></div>`;
    };
    const done = (read, secs) => {
      const end = book.currentPage >= book.pages;
      stage.innerHTML = `<div class="rbp-focus-sum">${read > 0 ? `<p>Você leu <b>${eb ? `${Math.max(1, pctOf(read, book.pages))}% do e-book` : `${fmt(read)} ${read > 1 ? 'páginas' : 'página'}`}</b> em <b>${dur(secs)}</b>.</p>` : `<p>${eb ? 'Nenhum avanço' : 'Nenhuma página nova'} nesta sessão.</p>`}${end ? '<p><b>Livro concluído!</b></p>' : ''}</div>
        <button type="button" class="gf-pill rbp-focus-go" data-go="again">${end ? 'Ler outro livro' : 'Continuar lendo'}</button>`;
      where(); clk.textContent = clock(secs * 1000); root.dataset.stage = 'done'; q('[data-stats]').innerHTML = focusStats(book);
    };
    const badPage = n => !Number.isInteger(n) || n < 0 || n > book.pages;
    const typed = el => { const v = el.value.trim() ? Number(el.value) : NaN; return eb ? (Number.isInteger(v) && v >= 0 && v <= 100 ? pageOf(v, book.pages) : NaN) : v; };
    const badMsg = () => eb ? 'Informe uma porcentagem de 0 a 100.' : `Informe uma página de 0 a ${fmt(book.pages)}.`;
    form.addEventListener('click', e => {
      const go = e.target.closest('[data-go]')?.dataset.go; if (!go) return;
      if (go === 'pause') { run = { ...run, acc: elapsed(), at: null, sid: 0 }; setFocusRun(run); show('ask'); form.to.focus(); form.to.select(); }
      if (go === 'resume') { run = { ...run, at: Date.now() }; setFocusRun(run); show('run'); }
      if (go === 'again') renderFocus(true);
    });
    form.addEventListener('submit', async e => {
      e.preventDefault(); err.hidden = true;
      if (root.dataset.stage === 'ready' && form.from) {
        const from = typed(form.from);
        if (badPage(from)) return fail(badMsg());
        if (from >= book.pages) return fail(eb ? 'Com 100% o e-book já está lido.' : 'Essa é a última página do livro.');
        run = { key, from, acc: 0, at: Date.now() }; setFocusRun(run); show('run'); return renderProfile();
      }
      if (root.dataset.stage !== 'ask') return;
      const to = typed(form.to), secs = Math.round(elapsed() / 1000), read = to - run.from;
      if (badPage(to)) return fail(badMsg());
      const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
      let party = null;
      try {
        if (!run.sid) { run.sid = Date.now(); setFocusRun(run); }
        const turn = to !== (book.currentPage || 0), { book: ed, bookDays: bd, counted, focus, kept } = await saveReading({ at: run.sid, key, pages: book.pages, to, turn, secs, read }); // sid: salvar de novo depois de um erro é a mesma sessão
        focusData = focus || focusData; bookDays = bd || bookDays;
        if (turn && !kept) {
          party = celebrateProgress(book, book.pages, to, counted);
          window.rbBookEdits.set(key, { ...(window.rbBookEdits.get(key) || {}), ...ed });
          await finishBook(book, book.pages, to);
        }
        setFocusRun(null); run = null;
        book = { ...book, currentPage: to, pct: Math.round(to / book.pages * 100) };
      } catch (ex) { fail(ex.message); btn.disabled = false; return; }
      done(read, secs);
      renderProfile(); window.rbRefreshStats && window.rbRefreshStats(); window.rbFeedRefreshRail && window.rbFeedRefreshRail(); window.rbSyncLibrary();
      party && party();
    });
    show(!run ? 'ready' : run.at ? 'run' : 'ask'); paintPend();
  }
  window.rbShowFocus = () => renderFocus($('focusRoot').dataset.stage === 'done');
  $('focusRoot').addEventListener('click', e => {
    const b = e.target.closest('[data-fa]'); if (!b) return;
    const find = k => myBooks().find(x => bookKey(x) === k);
    if (b.dataset.fa === 'find') document.querySelector('.app-nav-item[data-view="books"]')?.click();
    if (b.dataset.fa === 'pick') { const x = find(b.dataset.key); if (x) openFocus(x); }
    if (b.dataset.fa === 'pages') { const x = find($('focusRoot').dataset.key); if (x) openPagesDialog(x); }
  });

  // ---------- Pop-up do livro: resumo, datas, dias de leitura; lápis para trocar capa e páginas ----------
  const fmtDate = d => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
  const PENCIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  // Em que ponto da leitura a pessoa está (só em livro que está sendo lido).
  const readingNow = b => b.status === 'reading' && b.pct != null ? `<div class="rbp-bk-now"><p>${other ? `${first()} está lendo` : 'Você está lendo'}${b.currentPage && b.pages ? ` • ${isEbook(b) ? `${b.pct}% do e-book` : `página ${fmt(b.currentPage)} de ${fmt(b.pages)}`}` : ''}</p>
    <div class="rbp-row"><div class="rbp-bar" role="progressbar" aria-label="Progresso da leitura" aria-valuenow="${b.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${b.pct}%"></i></div><b>${b.pct}%</b></div></div>` : '';
  // Formato da leitura (livro físico ou e-book): fica no livro da estante de leituras e só aparece quando a pessoa abre o livro.
  // Nota num <select> (Adicionar livro): ♥ AMEI no topo, acima de 5 estrelas, e 💔 ODIEI no fim, abaixo de meia. "amei" salva nota 5 e loved.
  const RATE_OPTS = (cur, none = true) => [...(none ? [['0', 'Sem nota']] : []), ['amei', '♥ AMEI'], ...[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map(n => [String(n), `${n.toLocaleString('pt-BR')} ${n > 1 ? 'estrelas' : 'estrela'}`]), ['odiei', '💔 ODIEI']]
    .map(([v, l]) => `<option value="${v}"${v === String(cur) ? ' selected' : ''}>${l}</option>`).join('');
  const FMT_SEG = (ebook, attrs = '') => `<div class="rbp-fmt"${attrs}><span class="rbp-flabel">Formato</span>
    <fieldset class="rbp-seg" style="grid-template-columns:1fr 1fr"><legend style="position:absolute;left:-9999px">Formato</legend>
      <label><input type="radio" name="fmt" value="paper"${ebook ? '' : ' checked'}>Livro físico</label><label><input type="radio" name="fmt" value="ebook"${ebook ? ' checked' : ''}>E-book</label></fieldset></div>`;
  // Dados do livro, no seu perfil e no de quem você segue. Sem status (livro só de uma lista): páginas e gênero.
  const bookFacts = b => {
    const start = dateOf(b.start), end = b.status === 'read' ? dateOf(b.date) : null;
    const days = start && (end || b.status === 'reading') ? Math.max(1, (end ? Math.round((end - start) / 864e5) : Math.floor((new Date() - start) / 864e5)) + 1) : null;
    return [
      ['Gênero', esc(b.genre || '')], ['Páginas', b.pages ? fmt(b.pages) : ''], ['Ano', esc(b.year1 || '')],
      ['ISBN', esc(b.isbn || '') || (!other && (b.mine || b.status || b.sagaOut) ? 'Não informado' : '')],
      ['Começou', start ? fmtDate(start) : ''],
      ['Terminou', end ? fmtDate(end) : (b.status === 'reading' ? `Lendo${b.pct != null ? ` • ${b.pct}%` : ''}` : '')],
      [end ? 'Levou' : 'Lendo há', days ? `${fmt(days)} ${days === 1 ? 'dia' : 'dias'}` : ''],
      ['Já leu', b.past?.length ? (n => `${n} ${n === 1 ? 'vez' : 'vezes'}`)(b.past.length + (b.status === 'read' ? 1 : 0)) : ''],
      ['Formato', !b.status ? '' : b.format === 'ebook' ? 'E-book' : 'Livro físico']
    ].filter(f => f[1]).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
  };
  function openBookInfo(b) {
    const facts = bookFacts(b);
    const stars = half(b.rating), inSaga = takeSagaHere();
    openDialog(b.title, `<div class="rbp-bk">
      <div class="rbp-bk-bar"><button type="button" class="rbp-x" data-edit aria-label="Editar livro" title="Editar livro">${PENCIL}</button>${X_BTN}</div>
      <div class="rbp-bk-hero">${cover(b)}
        <h3>${esc(b.title)}</h3>${b.author ? `<p>${esc(b.author)}</p>` : ''}
        ${amei(b) ? '<div class="rbp-bk-stars rb-amei" aria-label="AMEI">♥ AMEI</div>' : odiei(b) ? '<div class="rbp-bk-stars rb-odiei" aria-label="ODIEI">💔 ODIEI</div>' : stars ? `<div class="rbp-bk-stars" aria-label="Nota ${fmtRate(stars)} de 5">${window.rbStarText(stars)}</div>` : ''}</div>
      ${readingNow(b)}${facts ? `<dl class="rbp-bk-facts">${facts}</dl>` : ''}
      ${other ? '' : b.status === 'read' ? '<button type="button" class="gf-pill rbp-bk-want" data-reread>Ler de novo</button>'
        : b.status !== 'reading' ? '' : b.past?.length ? '<button type="button" class="gf-apk-pill rbp-bk-want" data-unreread>Parar releitura</button>'
        : '<button type="button" class="gf-apk-pill rbp-bk-want" data-abandon>Abandonar leitura</button>'}
      ${sagaOutBtn(inSaga)}
    </div>`, d => {
      d.addEventListener('click', async e => {
        if (e.target.closest('[data-edit]')) { d.close(); openBookEdit(b); }
        if (e.target.closest('[data-out]')) { d.close(); return sagaDrop(inSaga); }
        if (e.target.closest('[data-reread]')) { d.close(); return reread(b); }
        if (e.target.closest('[data-unreread]')) { d.close(); return stopReread(b); }
        if (e.target.closest('[data-abandon]')) {
          d.close();
          try { await window.rbShelvesCall({ action: 'add', abandoned: true, book: { title: b.title, author: b.author || '', cover: String(b.coverUrl || '').startsWith('https://') ? b.coverUrl : '' } }); window.rbKeepIsbn(b); window.rbToast?.(`“${b.title}” foi para Abandonados`); }
          catch (ex) { window.rbToast?.(ex.message); }
        }
      });
      window.rbSynMount?.(d.querySelector('.rbp-bk-hero'), b);
    });
  }
  // Livro de um post, da busca de estantes ou do perfil de outra pessoa: ver o resumo e escolher em qual estante sua guardar. As datas só vêm do servidor para quem segue a pessoa. Livro de estante não traz páginas nem gênero: busca na hora.
  function openOtherBook(b) {
    openDialog(b.title, `<div class="rbp-bk">
      <div class="rbp-bk-bar">${b.sagaOut ? `<button type="button" class="rbp-x" data-edit aria-label="Editar livro" title="Editar livro">${PENCIL}</button>` : ''}${X_BTN}</div>
      <div class="rbp-bk-hero">${cover(b)}<h3>${esc(b.title)}</h3>${b.author ? `<p>${esc(b.author)}</p>` : ''}</div>
      ${readingNow(b)}<dl class="rbp-bk-facts">${bookFacts(b)}</dl>
      <form class="rbp-bk-save"><label><span class="rbp-flabel">Salvar em qual estante?</span><span class="rbp-input"><select name="shelf"></select></span></label><p class="rbp-hint" data-state hidden></p><button class="gf-pill rbp-bk-want">Salvar</button></form>
      ${b.sagaOut ? '<button type="button" class="rbp-bk-out" data-out>Não é desta saga</button>' : ''}
    </div>`, d => {
      d.addEventListener('click', e => {
        if (e.target.closest('[data-out]')) { d.close(); return sagaOut(b); }
        if (e.target.closest('[data-edit]')) { d.close(); return openBookEdit({ ...b, listed: true }); } // volume bloqueado: a edição vale só no seu perfil
      });
      const form = d.querySelector('.rbp-bk-save'), sel = form.elements.shelf;
      const fill = () => { // Quero ler, Meus livros e Abandonados aparecem sempre; depois, as estantes que a pessoa criou
        const all = window.rbMyShelves?.() || [], st = window.rbBookState(b), k = bookKey(b), has = s => s?.books.some(x => bookKey(x) === k), was = sel.value;
        const rows = [['want', 'Quero ler', all.find(s => s.kind === 'want')], ['owned', 'Meus livros', all.find(s => s.owned)], ['abandoned', 'Abandonados', all.find(s => s.abandoned)], ...all.filter(s => s.kind !== 'want' && !s.owned && !s.abandoned).map(s => [String(s.id), s.name, s])];
        sel.innerHTML = rows.map(([v, name, s]) => `<option value="${v}"${(was ? was === v : v === 'want') ? ' selected' : ''}>${has(s) ? '✓ ' : ''}${esc(name)}${s?.private ? ' 🔒' : ''}</option>`).join('');
        const p = form.querySelector('[data-state]'); p.hidden = !st; if (st) p.textContent = BOOK_STATE[st];
      };
      fill(); if (me && !window.rbMyShelves?.()) window.rbShelvesCall?.().then(fill, () => {});
      form.addEventListener('submit', async e => {
        e.preventDefault(); const btn = form.querySelector('button'); btn.disabled = true;
        if (await window.rbSaveBook({ title: b.title, author: b.author || '', cover: b.cover0 || b.coverUrl || '', isbn: b.isbn || '' }, sel.value)) d.close(); else btn.disabled = false;
      });
      window.rbSynMount?.(d.querySelector('.rbp-bk-hero'), b);
      if ((b.pages && b.genre) || !window.rbSearchBooks) return;
      const plain = s => bookKey({ title: String(s || '').replace(/\s*[(:].*$/, '') });
      window.rbSearchBooks(`${b.title} ${b.author || ''}`.trim()).then(list => {
        const hit = list.filter(x => plain(x.title) === plain(b.title)), get = k => b[k] || hit.find(x => x[k])?.[k];
        d.querySelector('.rbp-bk-facts').innerHTML = bookFacts({ ...b, pages: get('pages'), genre: String(get('genre') || '').replace(/^general$/i, '') });
      }).catch(() => {});
    });
  }
  window.rbOpenOtherBook = b => openOtherBook(other?.books.find(x => bookKey(x) === bookKey(b)) || b);
  // Estantes suas (Quero ler e as que você criou) usam a mesma capa da estante de madeira.
  window.rbMyCover = b => window.rbBookEdits.get(bookKey(b))?.cover || b.cover || ''; // a capa que a pessoa trocou vale nas listas dela
  window.rbShelfCover = b => cover({ title: b.title, author: b.author || '', coverUrl: b.cover || '' });
  // Livro de uma lista sua: vai para Meus livros como não lido (e sai do Quero ler), muda de lista ou sai dela.
  window.rbOpenMyShelfBook = (sb, shelf) => {
    const b = { title: sb.title, author: sb.author || '', coverUrl: window.rbMyCover(sb), cover0: sb.cover || '', ...(({ pages = 0, isbn = '' } = {}) => ({ pages, isbn }))(window.rbBookEdits.get(bookKey(sb))) }, k = bookKey(b), want = shelf.kind === 'want';
    const mine = (window.rbMyShelves() || []).filter(s => !s.owned && !s.abandoned);
    const have = myBooks().some(x => bookKey(x) === k) || (shelvesNow()?.find(sh => sh.owned)?.books || []).some(x => bookKey(x) === k);
    openDialog(b.title, `<div class="rbp-bk">
      <div class="rbp-bk-bar"><button type="button" class="rbp-x" data-edit aria-label="Editar livro" title="Editar livro">${PENCIL}</button>${X_BTN}</div>
      <div class="rbp-bk-hero">${cover(b)}<h3>${esc(b.title)}</h3>${b.author ? `<p>${esc(b.author)}</p>` : ''}</div>
      <dl class="rbp-bk-facts">${bookFacts({ pages: b.pages, isbn: b.isbn, mine: true })}</dl>
      <p class="rbp-hint" style="text-align:center;margin-top:14px">${have ? 'Este livro já está em Meus livros.' : `Já tem este livro? Ele vai para Meus livros como não lido${want ? ' e sai do Quero ler' : ''}.`}</p>
      ${have ? '' : '<button type="button" class="gf-pill rbp-bk-want" data-own>Adicionar aos Meus livros</button>'}
      <div class="rbp-bk-acts"><button type="button" class="gf-apk-pill" data-move aria-expanded="false">Mover para outra lista</button><button type="button" class="gf-apk-pill is-danger" data-drop>Excluir da lista</button></div>
      <div class="rbp-bk-lists" hidden><p class="rbp-flabel">Mover para</p>${[...(want || mine.some(s => s.kind === 'want') ? [] : [{ id: '', name: 'Quero ler', books: [] }]), ...mine.filter(s => s.id !== shelf.id)]
        .map(s => `<button type="button" class="rbf-btn" data-to="${s.id}"><span>${esc(s.name)}${s.private ? ' 🔒' : ''}</span><small>${fmt(s.books.length)}</small></button>`).join('')}<button type="button" class="rbf-btn" data-to="new">+ Nova lista</button></div>
    </div>`, d => {
      window.rbSynMount?.(d.querySelector('.rbp-bk-hero'), b);
      d.addEventListener('click', async e => {
        if (e.target.closest('[data-edit]')) { // se ele também está na estante, edita o de lá (progresso e datas)
          d.close();
          return openBookEdit([...abandonedList, ...myBooks(), ...ownedList].find(x => bookKey(x) === k) || { ...b, pages: window.rbBookEdits.get(k)?.pages || 0, listed: true });
        }
        const btn = e.target.closest('[data-own], [data-drop], [data-to], [data-move]');
        if (!btn) return;
        if (btn.matches('[data-move]')) {
          const box = d.querySelector('.rbp-bk-lists'); box.hidden = !box.hidden; btn.setAttribute('aria-expanded', String(!box.hidden));
          if (!box.hidden) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          return;
        }
        const call = window.rbShelvesCall, book = { title: b.title, author: b.author, cover: b.cover0 }, own = btn.matches('[data-own]');
        let to = btn.dataset.to, name = to === undefined ? '' : btn.querySelector('span')?.textContent;
        if (to === 'new') {
          name = await window.rbPopup({ title: 'Nova lista', text: 'Que nome ela vai ter?', ok: 'Criar e mover', cancel: 'Cancelar', value: '' });
          if (!name) return;
        }
        btn.disabled = true;
        try {
          if (to === 'new') { const old = new Set(window.rbMyShelves().map(s => s.id)); to = (await call({ action: 'create', name })).find(s => !old.has(s.id)).id; }
          // Primeiro entra na outra lista e só depois sai desta: se algo falhar no meio, o livro não se perde.
          if (own) await call({ action: 'add', owned: true, book });
          if (to !== undefined) await call({ action: 'add', shelfId: Number(to), book });
          if (!own || want) await call({ action: 'remove', shelfId: shelf.id, key: sb.key });
          d.close(); window.rbToast?.(own ? `“${b.title}” foi para Meus livros` : to !== undefined ? `“${b.title}” foi para a lista ${name}` : `“${b.title}” saiu da lista ${shelf.name}`);
        } catch (ex) { btn.disabled = false; window.rbToast?.(ex.message); }
      });
    });
  };
  // Grade com as capas de todas as fontes: primeiro as do ISBN do livro, depois as de outras edições.
  // O campo de cima busca por outro nome ou ISBN. Devolve a URL escolhida.
  function pickFoundCover(b) {
    return new Promise(resolve => {
      let chosen = null, run = 0;
      const dlg = openDialog('Buscar capa', `<div class="rbp-fc">
        <div class="rbp-dlg-head"><h3>Escolha a capa</h3>${X_BTN}</div>
        <form class="rbp-fc-q" data-q><span class="rbp-input"><input name="q" type="search" enterkeyhint="search" placeholder="Buscar por nome ou ISBN" value="${esc(b.isbn || b.title || '')}"></span><button type="submit" class="gf-pill">Buscar</button></form>
        <p class="rbp-hint" data-for></p>
        <div data-list></div></div>`, d => {
        d.addEventListener('click', e => { const u = e.target.closest('[data-url]')?.dataset.url; if (u) { chosen = u; d.close(); } });
        d.addEventListener('close', () => resolve(chosen));
        d.querySelector('[data-q]').addEventListener('submit', e => { e.preventDefault(); const q = e.target.elements.q.value.trim(); if (q) search(q, true); });
      });
      const grid = list => list.map(c => `<button type="button" class="rbp-fc-item" data-url="${esc(c.url)}" title="${esc(c.source || '')}"><img src="${esc(c.url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><span>${esc(c.source || '')}</span></button>`).join('');
      const search = (q, typed) => {
        const me = ++run, box = dlg.querySelector('[data-list]'), isbn = /^[\d\s-]{9,17}[\dXx]?$/.test(q) && q.replace(/[^\dXx]/g, '').length >= 10;
        dlg.querySelector('[data-for]').innerHTML = typed ? `Resultados para <b>${esc(q)}</b>` : `<b>${esc(b.title)}</b>${b.isbn ? ` • ISBN ${esc(b.isbn)}` : ''}`;
        const show = (list, done) => {
          if (me !== run || !box.isConnected) return;
          const ex = list.filter(c => c.exact), other = list.filter(c => !c.exact);
          box.innerHTML = !list.length ? `<p class="rbp-hint rbp-fc-wait">${done ? 'Não achamos capas. Tente outro nome ou ISBN, ou use "Enviar foto".' : 'Buscando capas em todas as fontes…'}</p>`
            : `${ex.length ? `<p class="rbp-flabel">${isbn ? 'Deste ISBN' : 'Desta edição (ISBN)'}</p><div class="rbp-fc-grid">${grid(ex)}</div>` : ''}
               ${other.length ? `<p class="rbp-flabel">${ex.length ? 'Outras edições' : 'Edições encontradas pelo nome'}</p><div class="rbp-fc-grid">${grid(other)}</div>` : ''}
               ${done ? (!typed && b.isbn && ex.length && !other.length ? '<p class="rbp-hint">Achamos pelo ISBN. Para outra edição, busque pelo nome acima.</p>' : '') : '<p class="rbp-hint rbp-fc-wait">Buscando em mais fontes…</p>'}`;
        };
        show([], false);
        const args = !typed ? [b.isbn, b.title, b.author] : isbn ? [q, '', ''] : ['', q, ''];
        (window.rbFindCovers ? window.rbFindCovers(...args, l => show(l, false), typed) : Promise.resolve([])).then(l => show(l, true));
      };
      search(b.isbn || b.title, false);
    });
  }
  // Para o Estúdio: foto enquadrada (grande, para as artes) ou capa achada na busca.
  window.rbPickCrop = pickAndCrop; window.rbBanners = BANNERS;
  window.rbPickCover = { find: pickFoundCover, photo: () => pickAndCrop({ aspect: 2 / 3, w: 800, h: 1200, title: 'Ajustar capa do livro' }) };
  // Título e autor da edição escolhida (sem autor no catálogo, fica o que o livro já tinha).
  const edInfo = (ed, b) => ({ title: String(ed.title || b.title).trim(), author: ed.author && ed.author !== 'Autor Desconhecido' ? String(ed.author).trim() : (b.author || '') });
  // Trocar edição: as do nosso catálogo, do mesmo autor, antes das de fora. Livro nosso de outro autor não passa na frente.
  const oursFirst = (list, author) => { const by = a => nk(String(a || '').split(/, | e /)[0]).trim().split(' ').pop(), mine = e => e.source === 'RetroBook' && !!by(e.author) && by(e.author) === by(author); return [...list.filter(mine), ...list.filter(e => !mine(e))]; };
  // Trocar edição: busca as edições pelo nome ou ISBN, cada uma com páginas, editora e ano. Devolve a edição escolhida.
  function pickEdition(b) {
    return new Promise(resolve => {
      let chosen = null, found = [];
      const dlg = openDialog('Trocar edição', `<form class="rbp-mine-form">
        <div class="rbp-dlg-head"><h3>Trocar edição</h3>${X_BTN}</div>
        <p class="rbp-hint" style="margin:2px 0 12px">Escolha a edição do seu livro${b.pages ? ` (hoje: ${fmt(b.pages)} páginas)` : ''}. Título, autor, capa, páginas e ISBN passam a ser os dela.</p>
        <div class="rbp-ask-in" style="margin:0"><div class="rbp-input"><input name="q" type="search" placeholder="Nome do livro ou ISBN" autocomplete="off" enterkeyhint="search" required value="${esc(b.title)}"></div>
          <button type="submit" class="gf-pill">Buscar</button></div>
        <div class="rbp-mine-results" data-results></div>
      </form>`, d => {
        const f = d.querySelector('form'), box = d.querySelector('[data-results]');
        const run = async () => {
          const q = f.q.value.trim(); if (!q) return;
          box.innerHTML = '<p class="rbp-hint rbp-mine-wait">Buscando edições…</p>';
          try { found = await window.rbSearchHardcover(q, true); if (!found.length && window.rbSearchBooks) found = await window.rbSearchBooks(q); } catch { found = []; }
          found = oursFirst(found, b.author).slice(0, 12);
          box.innerHTML = found.length ? found.map((e, i) => `<div class="rbp-mine-hit">${cover({ title: e.title, author: e.author, coverUrl: e.coverUrl })}
              <div><b>${esc(e.title)}</b><span>${esc(e.author || '')}</span>
                <span class="rbp-mine-ed">${e.pages ? `<strong>${fmt(e.pages)} páginas</strong>` : 'Páginas não informadas'}${e.publisher ? ` • ${esc(e.publisher)}` : ''}${e.year ? ` • ${esc(e.year)}` : ''}</span></div>
              <button type="button" class="rbp-chipbtn" data-pick="${i}">Escolher</button></div>`).join('')
            : '<p class="rbp-hint rbp-mine-wait">Nenhuma edição encontrada. Tente outro nome ou o ISBN.</p>';
        };
        f.addEventListener('submit', e => { e.preventDefault(); run(); });
        box.addEventListener('click', e => { const i = e.target.closest('[data-pick]')?.dataset.pick; if (i != null) { chosen = found[Number(i)]; d.close(); } });
        d.addEventListener('close', () => resolve(chosen));
        run();
      });
    });
  }
  const br = v => v ? v.split('-').reverse().join('/') : '';
  // Muda um livro da sua estante e salva na conta. `edited`: neste aparelho, vale mais que o CSV importado agora.
  async function changeBook(key, patch) {
    const books = myBooks().map(x => bookKey(x) === key ? { ...x, ...patch, edited: true } : x);
    const found = await api('/api/library', books);
    myLibrary = books; if (window.rbShelfFromCsv) mergeBase = books;
    applySagas(found);
  }
  // Livros excluídos ou com a edição trocada neste aparelho: {chave antiga: chave nova, ou '' se excluído}. Assim o CSV não traz o antigo de volta.
  const ALIAS_KEY = 'rb-book-alias-v1';
  const aliases = (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(ALIAS_KEY) || '{}'))); } catch { return new Map(); } })();
  function setAlias(from, to) {
    oldMap = null; aliases.delete(to); aliases.set(from, to);
    for (const [k, v] of aliases) if (v === from) aliases.set(k, to);
    try { localStorage.setItem(ALIAS_KEY, JSON.stringify(Object.fromEntries([...aliases].slice(-2000)))); } catch {}
  }
  // Leva (ou apaga, sem `to`) o que está guardado neste aparelho com a chave do livro.
  // covers: [código antigo, código novo] da capa enviada pela pessoa, que faz parte do endereço dela.
  function moveLocal(from, to, info, covers) {
    const e = window.rbBookEdits.get(from); window.rbBookEdits.delete(from);
    if (to && e) window.rbBookEdits.set(to, { ...e, bookKey: to, ...(e.cover && covers ? { cover: e.cover.replace(...covers) } : {}) });
    const run = focusRun(); if (run?.key === from) setFocusRun(to ? { ...run, key: to } : null);
    if (focusKey === from) focusKey = to || '';
    for (const m of [bookDays, focusData]) if (m && from in m) { if (to) m[to] = m[from]; delete m[from]; }
    const r = reviews?.get(from);
    if (r) { reviews.delete(from); if (to) reviews.set(to, { ...r, ...info, bookKey: to }); }
  }
  // A chave já é de outro livro seu (lidos, lendo, Meus livros ou Abandonados)?
  const haveKey = k => myBooks().some(x => bookKey(x) === k) || shelvesNow().some(sh => (sh.owned || sh.abandoned) && sh.books.some(x => bookKey(x) === k));
  // Excluir da estante: some com nota, resenha, progresso, Foco e capa trocada. Os dias de leitura e os posts ficam.
  async function deleteBook(b) {
    const ok = await window.rbPopup({ title: `Excluir “${b.title}”?`, text: 'Ele sai da sua estante junto com a nota, a resenha, o progresso e a capa trocada. Posts já publicados continuam. Não dá para desfazer.', ok: 'Excluir', cancel: 'Cancelar', danger: true });
    if (!ok) return;
    const key = bookKey(b);
    try {
      await api('/api/books', { action: 'delete', bookKey: key, title: b.title, author: b.author || '' }, 'POST');
      const all = myBooks();
      if (all.some(x => bookKey(x) === key)) { const books = all.filter(x => bookKey(x) !== key); await api('/api/library', books); myLibrary = books; if (window.rbShelfFromCsv) mergeBase = books; }
      setAlias(key, ''); moveLocal(key);
      await window.rbShelvesCall?.().catch(() => {});
      window.rbRefreshStats && window.rbRefreshStats(); renderProfile(); window.rbFeedRefreshRail && window.rbFeedRefreshRail();
      window.rbToast?.(`“${b.title}” foi excluído`);
    } catch (ex) { oops(ex.message); }
  }
  // Marcado como lido sem querer: volta para Lendo na página que a pessoa disser.
  async function unfinish(b) {
    const key = bookKey(b), today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
    // Terminou hoje: sugere a página de antes.
    const before = Math.max(0, b.pages - Math.max(0, bookDays[key]?.[today] || 0));
    const v = await window.rbPopup({ title: 'Em que página você está?', text: `“${b.title}” volta para Lendo. Digite a página atual${b.pages ? `, de 0 a ${fmt(b.pages - 1)}` : ''}.`, ok: 'Voltar para Lendo', value: before < b.pages ? String(before) : '' });
    if (v == null) return;
    const cur = Number(v);
    if (!v.trim() || !Number.isInteger(cur) || cur < 0 || cur >= b.pages) return oops(b.pages ? `A página precisa ser um número de 0 a ${fmt(b.pages - 1)}.` : 'Informe primeiro o total de páginas deste livro.');
    try {
      const { book, bookDays: bd, counted } = await api('/api/books', { bookKey: key, pages: b.pages, currentPage: cur });
      bookDays = bd || bookDays; markToday(counted);
      window.rbBookEdits.set(key, { ...(window.rbBookEdits.get(key) || {}), ...book });
      await changeBook(key, { status: 'reading', currentPage: cur, pct: Math.round(cur / b.pages * 100), date: '', year: null, month: null, top: 0 });
      window.rbRefreshStats && window.rbRefreshStats(); renderProfile(); window.rbFeedRefreshRail && window.rbFeedRefreshRail();
      window.rbToast?.(`“${b.title}” voltou para Lendo`);
    } catch (ex) { oops(ex.message); }
  }
  // Ler de novo: a leitura terminada vai para `past` e o livro volta para Lendo na página 0. Parar releitura faz o caminho de volta.
  async function setReread(b, page, patch, msg) {
    const key = bookKey(b);
    try {
      if (b.pages) { // baseline: mudar a página aqui não é leitura do dia
        const { book } = await api('/api/books', { bookKey: key, pages: b.pages, currentPage: page, baseline: true });
        window.rbBookEdits.set(key, { ...(window.rbBookEdits.get(key) || {}), ...book });
      }
      await changeBook(key, { ...patch, currentPage: page, pct: patch.status === 'reading' && b.pages ? 0 : null, csvProgress: false });
      landing.set(key, 0); window.rbRefreshStats && window.rbRefreshStats(); renderProfile(); window.rbFeedRefreshRail && window.rbFeedRefreshRail();
      window.rbToast?.(msg);
    } catch (ex) { oops(ex.message); }
  }
  const asReread = (b, start) => ({ status: 'reading', start, date: '', year: null, month: null, past: [...(b.past || []), { start: b.start || '', date: b.date || '', year: b.year || null }] });
  const reread = b => setReread(b, 0, asReread(b, br(new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }))), `“${b.title}” está em Lendo como releitura`);
  const stopReread = b => {
    const last = b.past[b.past.length - 1];
    return setReread(b, b.pages, { status: 'read', ...last, month: dateOf(last.date)?.getMonth() ?? null, past: b.past.slice(0, -1) }, `“${b.title}” voltou para os lidos`);
  };
  // Ao tocar em "Terminou em", o calendário abre no dia em que a leitura começou, e não hoje. auto: a data que já vem preenchida sozinha.
  // mousedown: vale só para o toque de verdade, não para quem rola a tela por cima do campo.
  function endFromStart(f, auto) {
    const { start, end } = f.elements;
    end?.closest('label').addEventListener('mousedown', () => {
      if (start.value && (!end.value || end.value < start.value || (end.value === auto && !end.dataset.mine))) end.value = start.value;
      end.dataset.mine = '1';
    });
  }
  function openBookEdit(b) {
    const key = bookKey(b), edit = window.rbBookEdits.get(key) || {}, reading = b.status === 'reading', read = b.status === 'read';
    const inLib = (reading || read) && myBooks().some(x => bookKey(x) === key); // o formato fica nos livros lidos e em leitura
    const iso = s => dateOf(s)?.toLocaleDateString('sv-SE') || '', todayIso = new Date().toLocaleDateString('sv-SE');
    let blob = null, reset = false, ed = null;
    const rate0 = amei(b) ? 'amei' : odiei(b) ? 'odiei' : String(half(b.rating)), rateOn = (read || b.past?.length) && myBooks().some(x => bookKey(x) === key); // livro já lido (ou relendo): estrelas e AMEI
    openDialog(`Editar ${b.title}`, `<form class="rbp-bked">
      <div class="rbp-dlg-head"><h3>Editar livro</h3>${X_BTN}</div>
      <div class="rbp-bked-book"><div data-prev>${cover(b)}</div>
        <div class="rbp-bked-side"><div class="rbp-bked-btns"><button type="button" class="rbp-bked-btn" data-find>Buscar capa</button><button type="button" class="rbp-bked-btn" data-pick>Enviar foto</button><button type="button" class="rbp-bked-btn" data-edition>Trocar edição</button></div>
          <p class="rbp-hint" data-ed-note hidden></p>
          ${edit.cover ? '<button type="button" class="rbp-bked-link" data-reset>Voltar à capa original</button>' : ''}</div></div>
      <p class="rbp-hint">A capa nova aparece no seu perfil e nos seus posts sobre este livro.</p>
      <div class="rbp-bked-fields">
        <label><span class="rbp-flabel">Nome do livro</span>
          <span class="rbp-input"><input name="title" type="text" maxlength="300" autocomplete="off" required value="${esc(b.title)}"></span></label>
        <label><span class="rbp-flabel">Autor</span>
          <span class="rbp-input"><input name="author" type="text" maxlength="200" autocomplete="off" placeholder="Nome do autor" value="${esc(b.author || '')}"></span></label>
        <label><span class="rbp-flabel">Páginas da sua edição</span>
          <span class="rbp-input"><input name="pages" type="number" inputmode="numeric" min="1" max="20000" step="1" value="${b.pages || ''}"></span></label>
        <label><span class="rbp-flabel">ISBN</span>
          <span class="rbp-input"><input name="isbn" type="text" maxlength="20" autocomplete="off" placeholder="10 ou 13 números" value="${esc(b.isbn || '')}"></span></label>
        ${reading ? `<label><span class="rbp-flabel">${isEbook(b) ? 'Quantos % você já leu' : 'Página em que você está'}</span>
          <span class="rbp-input"><input name="cur" type="number" inputmode="numeric" min="0"${isEbook(b) ? ' max="100"' : ''} step="1" value="${isEbook(b) ? pctOf(b.currentPage || 0, b.pages) : b.currentPage || 0}"></span></label>` : ''}
        ${rateOn ? `<fieldset class="rbp-pick" data-rate><legend>Sua nota <span data-rate-l></span></legend><input type="hidden" name="rate" value="${rate0}"><span class="rbp-pick-stars">${MOOD_BTN.odiei}${[1, 2, 3, 4, 5].map(n =>
          `<button type="button" data-n="${n}" aria-label="${n} ${n === 1 ? 'estrela' : 'estrelas'} (toque no meio para meia)">★</button>`).join('')}${MOOD_BTN.amei}</span></fieldset>` : ''}
        ${read ? [['start', 'Começou em', b.start], ['end', 'Terminou em', b.date]].map(([n, t, v]) => `<label><span class="rbp-flabel">${t}</span>
          <span class="rbp-input"><input name="${n}" type="date" max="${todayIso}" value="${iso(v)}"></span></label>`).join('') : ''}
      </div>
      ${inLib ? FMT_SEG(b.format === 'ebook', ' style="margin-top:12px"') : ''}
      ${read ? '<button type="button" class="rbp-bked-link" data-unfinish>Ainda não terminei este livro</button>' : ''}
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div>
      ${b.listed ? '' : '<button type="button" class="rbp-bked-link rbp-bked-del" data-delete>Excluir livro</button>'}
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err'), prev = d.querySelector('[data-prev]');
      d.addEventListener('click', async e => {
        if (e.target.closest('[data-pick]')) {
          const out = await pickAndCrop({ aspect: 2 / 3, w: 400, h: 600, title: 'Ajustar capa do livro' });
          if (out) { blob = out; reset = false; prev.innerHTML = cover({ ...b, coverUrl: URL.createObjectURL(out) }); }
        }
        if (e.target.closest('[data-find]')) {
          const url = await pickFoundCover(b);
          const out = url && await window.rbCoverBlob(url);
          if (url && !out) { err.textContent = 'Não foi possível usar essa capa. Tente outra.'; err.hidden = false; }
          if (out) { blob = out; reset = false; err.hidden = true; prev.innerHTML = cover({ ...b, coverUrl: URL.createObjectURL(out) }); }
        }
        if (e.target.closest('[data-edition]')) {
          const pick = await pickEdition({ ...b, pages: Number(f.elements.pages.value) || b.pages });
          if (pick) {
            ed = pick;
            if (ed.pages) f.elements.pages.value = ed.pages;
            if (anIsbn(ed)) f.elements.isbn.value = anIsbn(ed);
            if (f.elements.cur && ed.pages && Number(f.elements.cur.value) > ed.pages) f.elements.cur.value = ed.pages;
            const { title, author } = edInfo(ed, b);
            f.elements.title.value = title; f.elements.author.value = author;
            const note = d.querySelector('[data-ed-note]');
            note.textContent = `Nova edição: ${[ed.pages ? `${fmt(ed.pages)} páginas` : '', ed.publisher, ed.year].filter(Boolean).join(' • ') || 'escolhida'}. Toque em Salvar para trocar.`; note.hidden = false;
            const out = ed.coverUrl && await window.rbCoverBlob(ed.coverUrl);
            if (out) { blob = out; reset = false; err.hidden = true; prev.innerHTML = cover({ ...b, coverUrl: URL.createObjectURL(out) }); }
          }
        }
        if (e.target.closest('[data-reset]')) { reset = true; blob = null; prev.innerHTML = cover({ ...b, coverUrl: b.cover0 || '' }); e.target.closest('[data-reset]').hidden = true; }
      });
      const rateBox = d.querySelector('[data-rate]');
      if (rateBox) { // as mesmas estrelas da resenha: toque no meio vale meia; ♥ AMEI só aparece com 5
        const paintRate = () => { const v = f.elements.rate.value, n = v === 'amei' ? 5 : v === 'odiei' ? 0 : Number(v), heart = rateBox.querySelector('[data-amei]');
          paintStars(rateBox.querySelectorAll('[data-n]'), n); heart.setAttribute('aria-pressed', String(v === 'amei'));
          rateBox.querySelector('[data-odiei]').setAttribute('aria-pressed', String(v === 'odiei'));
          rateBox.querySelector('[data-rate-l]').textContent = v === 'amei' ? '• AMEI' : v === 'odiei' ? '• ODIEI' : n ? `• ${fmtRate(n)}` : ''; };
        rateBox.addEventListener('click', e => {
          const st = e.target.closest('[data-n]');
          if (st) f.elements.rate.value = String(tapRate(e, st));
          if (e.target.closest('[data-amei]')) f.elements.rate.value = f.elements.rate.value === 'amei' ? '5' : 'amei';
          if (e.target.closest('[data-odiei]')) f.elements.rate.value = f.elements.rate.value === 'odiei' ? rate0.replace('odiei', '0') : 'odiei'; // tocar de novo desfaz
          paintRate();
        });
        paintRate();
      }
      endFromStart(f);
      d.querySelector('[data-unfinish]')?.addEventListener('click', () => { d.close(); unfinish(b); });
      d.querySelector('[data-delete]')?.addEventListener('click', () => { d.close(); deleteBook(b); });
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const start = f.elements.start?.value, end = f.elements.end?.value;
        if (start && end && end < start) { err.textContent = 'A data de término é antes do início.'; err.hidden = false; return; }
        const isbnNow = f.elements.isbn.value.replace(/[\s-]/g, '').toUpperCase();
        if (isbnNow && isbnNow !== b.isbn && !anIsbn({ isbn: isbnNow })) { err.textContent = 'O ISBN tem 10 ou 13 números.'; err.hidden = false; return f.elements.isbn.focus(); }
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        try {
          // Nome, autor ou edição nova (que traz ISBN e capa): nota, resenha, progresso e estantes vão junto.
          let k = key, bk = b;
          const title = f.elements.title.value.trim(), author = f.elements.author.value.trim();
          if (!title) throw new Error('Informe o nome do livro.');
          const renamed = title !== b.title || author !== (b.author || '');
          if (ed || renamed) {
            const isbn = ed?.isbn13 || ed?.isbn10 || (ed?.isbns || [])[0] || '';
            const url = String(ed?.coverUrl || '').startsWith('https://') ? ed.coverUrl : '', to = bookKey({ title, author });
            if (to !== key && haveKey(to)) throw new Error(`“${title}” já está na sua estante. Exclua este livro em vez de mudar o nome dele.`);
            const { covers } = await api('/api/books', { action: 'rename', from: key, to, fromTitle: b.title, fromAuthor: b.author || '', title, author, cover: url }, 'POST');
            const info = { title, author, ...(url ? { coverUrl: url } : {}) };
            if (to !== key) { setAlias(key, to); moveLocal(key, to, info, covers); }
            else if (reviews?.get(key)) reviews.set(key, { ...reviews.get(key), ...info });
            const patch = { title, author, ...(isbn ? { isbn } : {}), ...(url ? { coverUrl: url, cover0: url } : {}), ...(isbn && isbn !== b.isbn ? { series: '', saga: null } : {}) };
            if (myBooks().some(x => bookKey(x) === key)) await changeBook(key, patch);
            await window.rbShelvesCall?.().catch(() => {}); // o mesmo livro pode estar também numa lista
            if (b.sagaOut) sagaEdits = (await api('/api/saga-vols', { action: 'add', saga: b.sagaOut.skey, pos: b.sagaOut.pos, title, author, cover: url || b.cover0 || '', pages: Number(f.elements.pages.value) || 0 }, 'POST')).vols || sagaEdits; // volume bloqueado: o nome novo fica na saga
            k = to; bk = { ...b, ...patch };
          }
          const next = { ...(window.rbBookEdits.get(k) || { bookKey: k }) };
          if (blob) {
            const r = await fetch(`/api/img?k=cover&book=${encodeURIComponent(k)}`, { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': blob.type }, body: blob });
            const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Não foi possível salvar a capa.');
            next.cover = j.cover;
          } else if (reset) {
            await fetch(`/api/img?k=cover&book=${encodeURIComponent(k)}`, { method: 'DELETE', credentials: 'same-origin' });
            next.cover = '';
          }
          const pages = Number(f.elements.pages.value), cur = !f.elements.cur ? null : isEbook(b) ? pageOf(Math.min(100, Number(f.elements.cur.value)), pages) : Number(f.elements.cur.value); let party;
          if (pages && (pages !== b.pages || (cur !== null && cur !== b.currentPage))) {
            const same = cur !== null && cur === (next.currentPage ?? b.currentPage); // só trocou as páginas (ex.: outra edição): não conta como leitura do dia
            const { book, bookDays: bd, counted } = await api('/api/books', { bookKey: k, pages, currentPage: cur, ...(same ? { baseline: true } : {}) }); bookDays = bd || bookDays;
            if (cur !== null && !same) party = celebrateProgress({ ...bk, coverUrl: next.cover || bk.coverUrl }, pages, cur, counted);
            Object.assign(next, book);
          }
          window.rbBookEdits.set(k, next);
          const inReads = myBooks().find(x => bookKey(x) === k);
          if (inReads && isbnNow !== (inReads.isbn || '')) await changeBook(k, { isbn: isbnNow });
          if (inReads ? next.isbn != null && next.isbn !== isbnNow : isbnNow !== (b.isbn || '')) await saveIsbns([{ bookKey: k, isbn: isbnNow }]);
          if (isbnNow && isbnNow !== b.isbn && !bk.coverUrl && !next.cover) await Promise.all([loadLibrary(), window.rbShelvesCall?.().catch(() => {})]); // livro sem capa: com o ISBN, o servidor já devolve a do nosso catálogo
          if (cur !== null && b.status === 'reading') await finishBook(bk, pages, cur);
          const ebook = f.elements.fmt?.value === 'ebook';
          if (inLib && ebook !== (b.format === 'ebook')) await changeBook(k, { format: ebook ? 'ebook' : '' });
          const rate = f.elements.rate?.value;
          if (rate && rate !== rate0) { // nota nova: vale na avaliação (Resenhas) e no livro; AMEI = 5 + loved
            const rv = { amei: 5, odiei: 0.5 }[rate] ?? Number(rate);
            if (rv && rv !== half(b.rating)) { // 0 = desfez o ODIEI sem nota antes: não apaga nada
              if (!reviews) await loadReviews();
              if (!reviews) throw new Error('Não foi possível abrir suas avaliações para trocar a nota. Tente de novo.');
              const old = reviews.get(k), payload = { bookKey: k, title: bk.title, author: bk.author || '', coverUrl: bk.coverUrl || '', rating: rv, body: old?.body || '' }; // a resenha escrita fica
              const r = await fetch('/api/reviews', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
              if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Não foi possível salvar a nota.');
              const { updatedAt } = await r.json(); reviews.set(k, { ...payload, createdAt: old?.createdAt || updatedAt, updatedAt });
            }
            if (rv && myBooks().some(x => bookKey(x) === k)) await changeBook(k, { rating: rv, loved: rate === 'amei' || undefined, hated: rate === 'odiei' || undefined });
          }
          if (read && (start !== iso(b.start) || end !== iso(b.date))) await changeBook(k, { start: br(start), date: br(end), year: end ? Number(end.slice(0, 4)) : null, month: end ? Number(end.slice(5, 7)) - 1 : null });
          window.rbRefreshStats && window.rbRefreshStats();
          d.close(); renderProfile(); window.rbSyncLibrary();
          if (ed || renamed || blob || reset) window.rbReloadFeed?.(); // os posts sobre o livro também mudaram
          if (ed && k !== key) window.rbToast?.(`Edição trocada: agora é “${bk.title}”`);
          else if (renamed) window.rbToast?.(`“${bk.title}” foi atualizado`);
          party && party();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
        finally { btn.disabled = false; }
      });
    });
  }

  // ---------- Depois de importar: em qual página você está? (ponto de partida, não conta como leitura do dia) ----------
  window.rbAskCurrentPages = () => {
    if (!me || !window.rbShelfFromCsv) return;
    const list = (window.rbGetShelf ? window.rbGetShelf() : []).filter(b => b.status === 'reading' && !b.csvProgress && !pageKnown.has(bookKey(b)));
    if (!list.length) return;
    openDialog('Em qual página você está?', `<form class="rbp-bked">
      <div class="rbp-dlg-head"><h3>Em qual página você está?</h3>${X_BTN}</div>
      ${list.map((b, i) => `<div class="rbp-bked-book">${cover(b)}<div class="rbp-bked-side"><strong>${esc(b.title)}</strong>${b.author ? `<span>${esc(b.author)}</span>` : ''}
        <div class="rbp-ask-in"><span class="rbp-input"><input name="cur${i}" type="number" inputmode="numeric" min="0" step="1" placeholder="Página" value="${b.currentPage || ''}" aria-label="Página atual de ${esc(b.title)}"></span>
        <span>de</span><span class="rbp-input"><input name="pages${i}" type="number" inputmode="numeric" min="1" max="20000" step="1" placeholder="Total" value="${b.pages || ''}" aria-label="Total de páginas de ${esc(b.title)}"></span></div></div></div>`).join('')}
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Agora não</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err');
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        try {
          for (const [i, b] of list.entries()) {
            const cur = f.elements[`cur${i}`].value, pages = Number(f.elements[`pages${i}`].value);
            if (cur === '') continue;
            if (!pages) throw new Error(`Informe o total de páginas de ${b.title}.`);
            if (Number(cur) > pages) throw new Error(`A página de ${b.title} passa do total.`);
            const { book } = await api('/api/books', { bookKey: bookKey(b), pages, currentPage: Number(cur), baseline: true });
            window.rbBookEdits.set(book.bookKey, { ...(window.rbBookEdits.get(book.bookKey) || {}), ...book });
          }
          window.rbRefreshStats && window.rbRefreshStats();
          d.close(); renderProfile(); window.rbSyncLibrary();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
      });
    });
  };

  // ---------- Registrar leitura à mão (para quem não vem do Maratona/Skoob) ----------
  // shortcut: só aparece com a estante vazia; com CSV importado, a estante do aparelho manda. Liberar depois junto com a edição da estante.
  // onMine: veio do + da estante. Só pergunta "Já li", "Tenho, não li" ou "Quero ler" (já marcado conforme a aba aberta), com datas opcionais, e avisa a busca quando salvar.
  function openRegisterReading(pre, onMine) {
    let picked = null;
    const todayIso = new Date().toLocaleDateString('sv-SE');
    const name = onMine ? 'Adicionar livro' : 'Registrar leitura', day = onMine ? '' : todayIso;
    return openDialog(name, `<form class="rbp-bked rbp-reg">
      <div class="rbp-dlg-head"><h3>${name}</h3>${X_BTN}</div>
      <div data-step="search">
        <label class="rbp-reg-l"><span class="rbp-flabel">Qual livro?</span><span class="rbp-input"><input name="q" type="search" placeholder="Título, autor ou ISBN" autocomplete="off"></span></label>
        <div class="rbp-reg-res" data-res></div>
      </div>
      <div data-step="form" hidden>
        <div class="rbp-bked-book" data-book></div>
        <fieldset class="rbp-seg rbp-reg-st"><legend style="position:absolute;left:-9999px">Situação</legend>
          ${[...(onMine ? [] : [['reading', 'Estou lendo']]), ['read', 'Já li'], ['owned', 'Tenho, não li'], ['want', 'Quero ler']].map(([v, l]) => `<label><input type="radio" name="st" value="${v}"${v === (!onMine ? 'reading' : (readView || (myBooks().length ? 'read' : 'mine')) === 'mine' ? 'owned' : 'read') ? ' checked' : ''}>${l}</label>`).join('')}</fieldset>
        <p class="rbp-hint" data-if="owned" style="margin:0" hidden>Fica em Meus livros como não lido e não conta nas suas leituras.</p>
        <p class="rbp-hint" data-if="want" style="margin:0" hidden>Vai para a sua lista Quero ler e não conta nas suas leituras.</p>
        ${FMT_SEG(false, ' data-if="reading read"')}
        <div class="rbp-bked-fields">
          <label data-if="reading read owned"><span class="rbp-flabel">Páginas da sua edição</span><span class="rbp-input"><input name="pages" type="number" inputmode="numeric" min="1" max="20000" required></span></label>
          <label data-if="reading read"><span class="rbp-flabel">Começou em</span><span class="rbp-input"><input name="start" type="date" max="${todayIso}" value="${day}"></span></label>
          <label data-if="reading"><span class="rbp-flabel" data-cur-l>Página em que você está</span><span class="rbp-input"><input name="cur" type="number" inputmode="numeric" min="0" value="0"></span></label>
          <label data-if="read" hidden><span class="rbp-flabel">Terminou em</span><span class="rbp-input"><input name="end" type="date" max="${todayIso}" value="${day}"></span></label>
          ${onMine ? '<p class="rbp-hint" data-if="read" style="margin:0" hidden>Não lembra as datas? Pode deixar em branco.</p>' : ''}
          <label data-if="read" hidden><span class="rbp-flabel">Sua nota</span><span class="rbp-input"><select name="rating">${RATE_OPTS('0')}</select></span></label>
        </div>
      </div>
      <p class="rbp-err" hidden></p>
      <div class="actions" data-step="form" hidden><button type="button" class="gf-apk-pill" data-back>Voltar</button><button type="submit" class="gf-pill">Salvar</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err'), res = d.querySelector('[data-res]');
      const step = n => d.querySelectorAll('[data-step]').forEach(el => { el.hidden = el.dataset.step !== n; });
      let found = [], timer;
      f.elements.q.addEventListener('input', () => {
        clearTimeout(timer); const q = f.elements.q.value.trim();
        if (q.length < 3) { res.innerHTML = ''; return; }
        timer = setTimeout(async () => {
          res.innerHTML = '<p class="rbp-hint">Buscando…</p>';
          found = window.rbSearchBooks ? await window.rbSearchBooks(q) : [];
          if (f.elements.q.value.trim() !== q) return;
          res.innerHTML = found.length ? found.map((b, i) => `<button type="button" class="rbp-reg-item" data-i="${i}">${cover(b)}<span><strong>${esc(b.title)}</strong><small>${esc(b.author || '')}${b.pages ? ` • ${fmt(b.pages)} págs` : ''}</small></span></button>`).join('')
            : '<p class="rbp-hint">Nenhum livro encontrado. Tente outro título.</p>';
        }, 450);
      });
      f.elements.q.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
      d.addEventListener('click', e => {
        const it = e.target.closest('[data-i]');
        if (it) {
          picked = found[+it.dataset.i];
          d.querySelector('[data-book]').innerHTML = `${cover(picked)}<div class="rbp-bked-side"><strong>${esc(picked.title)}</strong><span>${esc(picked.author || '')}</span></div>`;
          f.elements.pages.value = picked.pages || ''; step('form');
        }
        if (e.target.closest('[data-back]')) { if (onMine) d.close(); else step('search'); }
      });
      if (pre) { // veio da busca de Livros: o livro já está escolhido
        picked = pre;
        d.querySelector('[data-book]').innerHTML = `${cover(picked)}<div class="rbp-bked-side"><strong>${esc(picked.title)}</strong><span>${esc(picked.author || '')}</span></div>`;
        f.elements.pages.value = window.rbBookEdits.get(bookKey(picked))?.pages || picked.pages || ''; step('form'); // páginas que a pessoa já corrigiu valem mais
      }
      const showFor = st => {
        d.querySelectorAll('[data-if]').forEach(el => { el.hidden = !el.dataset.if.split(' ').includes(st); });
        f.elements.pages.required = st === 'reading' || st === 'read';
      };
      showFor(f.elements.st.value);
      endFromStart(f, day);
      f.addEventListener('change', e => { if (e.target.name === 'st') showFor(e.target.value); if (e.target.name === 'fmt') { const eb = e.target.value === 'ebook'; d.querySelector('[data-cur-l]').textContent = eb ? 'Quantos % você já leu' : 'Página em que você está'; f.elements.cur.max = eb ? 100 : ''; } });
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        if (!picked) return;
        const st = f.elements.st.value, pages = Number(f.elements.pages.value), typed = Number(f.elements.cur.value) || 0;
        const cur = f.elements.fmt.value === 'ebook' ? pageOf(Math.min(100, typed), pages) : typed; // e-book: % vira página
        const start = f.elements.start.value, end = f.elements.end.value;
        if (st === 'reading' && cur > pages) { err.textContent = 'A página atual passa do total.'; err.hidden = false; return; }
        if (st === 'read' && start && end && end < start) { err.textContent = 'A data de término é antes do início.'; err.hidden = false; return; }
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        if (st === 'want') {
          try {
            await window.rbShelvesCall({ action: 'add', want: true, book: { title: picked.title, author: picked.author || '', cover: picked.coverUrl || '' } }); window.rbKeepIsbn(picked);
            d.close(); onMine?.(); window.rbToast?.(`“${picked.title}” salvo em Quero ler`);
          } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
          return;
        }
        if (st === 'owned') { // tem o livro e ainda não leu: estante Meus livros, fora das leituras
          try {
            if ([...myBooks(), ...abandonedList].some(b => bookKey(b) === bookKey(picked))) throw new Error('Esse livro já está na sua biblioteca.');
            if (pages) await savePagesOnly(bookKey(picked), pages);
            await window.rbShelvesCall({ action: 'add', owned: true, book: { title: picked.title, author: picked.author || '', cover: picked.coverUrl || '' } }); await window.rbKeepIsbn(picked);
            landing.set(bookKey(picked), 0); readView = 'mine'; d.close(); renderProfile(); onMine?.(); window.rbToast?.(`“${picked.title}” está em Meus livros`);
          } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
          return;
        }
        const endD = st === 'read' && end ? new Date(end + 'T12:00') : null;
        const book = { title: picked.title, author: picked.author || '', coverUrl: picked.coverUrl || '', pages, isbn: picked.isbn13 || picked.isbn10 || '',
          genre: picked.genre || '', start: br(start), status: st, rating: st !== 'read' ? 0 : { amei: 5, odiei: 0.5 }[f.elements.rating.value] ?? Number(f.elements.rating.value), ...(st === 'read' && f.elements.rating.value === 'amei' ? { loved: true } : {}), ...(st === 'read' && f.elements.rating.value === 'odiei' ? { hated: true } : {}),
          date: endD ? br(end) : '', year: endD ? endD.getFullYear() : null, month: endD ? endD.getMonth() : null,
          currentPage: st === 'reading' ? cur : pages, pct: st === 'reading' ? Math.round(cur / pages * 100) : null,
          ...(f.elements.fmt.value === 'ebook' ? { format: 'ebook' } : {}) };
        try {
          let mine = myBooks();
          if (!mine.length) { // vazia aqui pode ser só falha ao carregar: confere na conta antes de salvar por cima
            const lib = await fetch('/api/library', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).catch(() => null);
            if (!lib) throw new Error('Não foi possível abrir a sua estante. Tente de novo.');
            mine = lib.books || [];
          }
          const old = mine.find(b => bookKey(b) === bookKey(book)), again = old?.status === 'read' && st === 'reading'; // já lido e "Estou lendo": é releitura
          if (old && !again) throw new Error('Esse livro já está na sua biblioteca.');
          const books = again ? mine.map(b => b === old ? { ...old, ...asReread(old, book.start), pages, currentPage: cur, pct: book.pct, format: book.format, csvProgress: false, edited: true } : b) : [...mine, book];
          const r = await putLibrary(books);
          if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Não foi possível salvar. Tente de novo.');
          myLibrary = books; if (window.rbShelfFromCsv) mergeBase = books;
          applySagas(await r.json().catch(() => null));
          if (st === 'reading') { // a página informada é o ponto de partida, não leitura de hoje
            const { book: ed } = await api('/api/books', { bookKey: bookKey(book), pages, currentPage: cur, baseline: true });
            window.rbBookEdits.set(ed.bookKey, { ...(window.rbBookEdits.get(ed.bookKey) || {}), ...ed });
          }
          landing.set(bookKey(book), 0); d.close(); renderProfile();
          if (onMine) { onMine(); window.rbToast?.(`“${book.title}” entrou nos seus lidos`); }
          if (st === 'read' && end === todayIso) window.rbCelebrate([['finish', { cover: cover(book), title: book.title, total: pages, post: readingPost(book, pages, pages) }]]); // leitura antiga entra sem festa
        } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
      });
      setTimeout(() => f.elements.q.focus(), 50);
    });
  }

  // ---------- Configurações: exportar leituras (CSV no formato do Goodreads) e limpar dados ----------
  const GR_COLS = ['Book Id', 'Title', 'Author', 'Author l-f', 'Additional Authors', 'ISBN', 'ISBN13', 'My Rating', 'Average Rating', 'Publisher', 'Binding', 'Number of Pages', 'Year Published', 'Original Publication Year', 'Date Read', 'Date Added', 'Bookshelves', 'Bookshelves with positions', 'Exclusive Shelf', 'My Review', 'Spoiler', 'Private Notes', 'Read Count', 'Owned Copies',
    'Autor RetroBook', 'Nota RetroBook']; // as duas últimas são só nossas: todos os autores e a meia estrela, que o formato do Goodreads perde
  const grDate = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const csvCell = v => /[",\n\r]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '');
  async function exportCsv() {
    const get = path => fetch(path, { credentials: 'same-origin' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    const [sh, rv] = await Promise.all([get('/api/shelves'), get('/api/reviews')]);
    const revBy = new Map((rv.reviews || []).map(r => [r.bookKey, r])), seen = new Set(), rows = [];
    const add = (b, x) => {
      const k = bookKey(b); if (seen.has(k)) return; seen.add(k);
      const isbn = String(b.isbn || '').replace(/[^0-9X]/gi, ''), r = revBy.get(k);
      const author = b.author || '', parts = author.split(',')[0].trim().split(/\s+/), lf = parts.length > 1 ? `${parts.pop()}, ${parts.join(' ')}` : author;
      rows.push({ 'Title': b.title, 'Author': author.split(',')[0].trim(), 'Author l-f': lf, 'Additional Authors': author.split(',').slice(1).join(',').trim(),
        'ISBN': isbn.length === 10 ? `="${isbn}"` : '=""', 'ISBN13': isbn13(isbn) ? `="${isbn13(isbn)}"` : '=""',
        'My Rating': Math.round(b.rating || r?.rating || 0), 'Average Rating': '', 'Number of Pages': b.pages || '', 'Date Read': x.read ? grDate(b.date) : '',
        'Date Added': grDate(b.start), 'Bookshelves': x.shelves || '', 'Exclusive Shelf': x.shelf, 'My Review': r?.body || '', 'Read Count': x.read ? 1 + (b.past?.length || 0) : 0, 'Owned Copies': 0,
        'Autor RetroBook': author, 'Nota RetroBook': b.rating || r?.rating || '' });
    };
    myBooks().forEach(b => add(b, { shelf: b.status === 'read' ? 'read' : 'currently-reading', read: b.status === 'read' }));
    (sh.shelves || []).forEach(s => s.books.forEach(b => add(shelfBook({ title: b.title, author: b.author }, s, 0), { shelf: 'to-read', shelves: s.kind === 'want' ? '' : s.name })));
    if (!rows.length) return oops('Você ainda não tem leituras para exportar.', 'Nada para exportar');
    const csv = '\ufeff' + [GR_COLS.join(','), ...rows.map(r => GR_COLS.map(c => c.startsWith('ISBN') ? r[c] : csvCell(r[c])).join(','))].join('\r\n');
    const name = `retrobook-leituras-${new Date().toLocaleDateString('sv-SE')}.csv`;
    const P = window.Capacitor?.Plugins;
    try {
      if (P?.Filesystem && P?.Share) { // no app: salva e abre o "Compartilhar" do Android
        const { uri } = await P.Filesystem.writeFile({ path: name, data: csv, directory: 'CACHE', encoding: 'utf8' });
        return await P.Share.share({ title: name, files: [uri] });
      }
    } catch (e) { if (/cancel/i.test(String(e?.message || e))) return; }
    window.rbDownloadFile(new Blob([csv], { type: 'text/csv;charset=utf-8' }), name);
  }
  // Importar substitui a estante salva na conta: se já houver uma, pergunta antes. Devolve true se pode seguir.
  window.rbConfirmImport = async () => {
    if (!me) return true;
    const lib = await fetch('/api/library', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).catch(() => null);
    const n = lib?.books.length;
    mergeBase = lib?.books?.length ? lib.books : (myLibrary || mergeBase); // a importação junta com isso
    if (n === 0) return true; // sem resposta da conta, avisa do mesmo jeito
    return new Promise(resolve => {
      let ok = false;
      openDialog('Atualizar leituras', `<form>
        <div class="rbp-dlg-head"><h3>Atualizar suas leituras?</h3>${X_BTN}</div>
        <p class="rbp-hint" style="font-size:14px">${n ? `Sua conta já tem <b>${fmt(n)} ${n === 1 ? 'livro' : 'livros'}</b>.` : 'Sua conta pode já ter leituras salvas.'} O CSV vai <b>se juntar</b> ao que já está na conta: livros novos entram e, em cada livro, fica a informação mais recente (a página mais adiantada; lido ganha de lendo).</p>
        <p class="rbp-hint">Nada se perde: sequência, páginas por dia, livros registrados à mão, resenhas, estantes, posts, capas trocadas e páginas corrigidas. Os não lidos vão para Meus livros, os “Quero ler” para a lista Quero ler e os abandonados para Abandonados.</p>
        <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Importar</button></div>
      </form>`, d => {
        d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); ok = true; d.close(); });
        d.addEventListener('close', () => resolve(ok));
      });
    });
  };
  async function importCsv() { if (await window.rbConfirmImport()) window.rbImportForProfile(); }
  function openClearData() {
    openDialog('Limpar dados de leitura', `<form>
      <div class="rbp-dlg-head"><h3>Limpar dados de leitura?</h3>${X_BTN}</div>
      <p class="rbp-hint" style="font-size:14px">Você vai perder <b>todos os seus dados de leitura</b>, e não dá para desfazer:</p>
      <ul class="rbp-clear-list"><li>livros lidos e lendo, e as estatísticas</li><li>páginas corrigidas e capas trocadas</li><li>resenhas</li><li>estantes, inclusive o Quero ler</li><li><b>os seus posts sobre livros</b> (resenhas, leituras, adesivos e retrospectivas)</li></ul>
      <p class="rbp-hint">Ficam: seu perfil, foto, capa, @, quem você segue e seus posts de texto. Se quiser guardar uma cópia, exporte suas leituras antes.</p>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill rbp-danger-pill">Sim, apagar tudo</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err');
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        try { await api('/api/clear', { confirm: 'LIMPAR' }, 'POST'); localStorage.removeItem('rb_opinioes'); sessionStorage.setItem('rb_after_login', '1'); setPend(allPend().filter(i => i.u !== me.email)); await dropCopy(); location.reload(); }
        catch (ex) { err.textContent = ex.message || 'Não foi possível limpar. Tente de novo.'; err.hidden = false; btn.disabled = false; }
      });
    });
  }

  function openDeleteAccount() {
    openDialog('Excluir minha conta', `<form>
      <div class="rbp-dlg-head"><h3>Excluir sua conta?</h3>${X_BTN}</div>
      <p class="rbp-hint" style="font-size:14px">Você sai da conta agora, seu perfil some para todo mundo, e tudo é apagado <b>para sempre em 30 dias</b>. Depois disso, não tem como desfazer nem recuperar:</p>
      <ul class="rbp-clear-list"><li>perfil, foto, capa e seu @ (que fica livre para outra pessoa)</li><li>livros, estatísticas, resenhas, estantes, sagas e Foco</li><li><b>todos os seus posts</b>, comentários e curtidas</li><li>quem você segue e quem segue você</li></ul>
      <p class="rbp-hint"><b>Mudou de ideia?</b> É só entrar de novo antes dos 30 dias: a exclusão é cancelada e tudo volta como estava.</p>
      <p class="rbp-hint">Sagas que você criou continuam para os outros leitores, sem o seu nome. Se quiser guardar uma cópia das suas leituras, exporte antes.</p>
      <p class="rbp-err" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill rbp-danger-pill">Sim, excluir minha conta</button></div>
    </form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err');
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true;
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
        try {
          await api('/api/account', { confirm: 'EXCLUIR' }, 'POST'); await dropCopy();
          lsSet('rb_guide', ''); lsSet('rb_tour', ''); lsSet('rb_awards', ''); if (themeSaved) THEME_KEYS.forEach(k => lsSet(k, '')); // igual a Sair: o resto fica, caso a pessoa volte nos 30 dias
          location.replace('/');
        } catch (ex) { err.textContent = ex.message || 'Não foi possível excluir. Tente de novo.'; err.hidden = false; btn.disabled = false; }
      });
    });
  }

  // Sequência de dias seguidos com leitura registrada, terminando hoje ou ontem (dias em AAAA-MM-DD).
  function streakOf(days, today = new Date()) {
    const set = new Set(days), key = d => d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
    const d = new Date(today);
    if (!set.has(key(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (set.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  // Maior número de dias seguidos da lista (AAAA-MM-DD).
  function bestRun(days) {
    let best = 0, run = 0, prev = null;
    for (const t of [...new Set(days)].map(d => Date.parse(d) / 864e5).sort((a, b) => a - b)) { run = t === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; }
    return best;
  }
  // "Harry Potter and the Goblet of Fire (Harry Potter, #4)" -> "Harry Potter"
  const seriesOf = t => (/\(([^()#]+?),?\s*#\s*[\d.]+\)\s*$/.exec(t || '') || [])[1]?.trim() || '';
  const dateOf = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ''); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };

  // País de cada autor: a nossa lista (api/catalogo) e, para quem não está nela, o Wikidata (cidadania, P27), guardado no aparelho para não perguntar de novo.
  const COUNTRY_KEY = 'rb_author_country';
  async function authorCountries(names, step) { // step(mapa) a cada lote; devolve false para parar (a pessoa saiu da tela)
    const ours = await fetch('/api/catalogo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ authors: names.slice(0, 2000) }) }).then(r => r.ok ? r.json() : null).then(d => d?.countries || {}, () => ({}));
    const cache = JSON.parse(localStorage.getItem(COUNTRY_KEY) || '{}');
    const left = names.filter(n => !(n in ours) && !(n in cache));
    while (left.length) {
      if (step({ ...cache, ...ours }) === false) break;
      const todo = left.splice(0, 25); // 25 por vez, dos mais lidos aos menos lidos, para não sobrecarregar o Wikidata
      const wd = q => fetch(`https://www.wikidata.org/w/api.php?format=json&origin=*&${q}`).then(r => r.json());
      const found = await Promise.all(todo.map(n => wd(`action=wbsearchentities&type=item&limit=5&language=pt&uselang=pt&search=${encodeURIComponent(n)}`)
        .then(d => { const r = d.search || []; return (r.find(x => /escrit|autor|romanc|poet|novel|writer|author|jornal|dramat|quadrinh/i.test(x.description || '')) || r[0])?.id || null; })
        .catch(() => undefined)));
      if (found.every(f => f === undefined)) break; // sem internet ou o Wikidata pediu para esperar: o resto fica para a próxima visita
      const ids = found.filter(Boolean);
      const claims = ids.length ? (await wd(`action=wbgetentities&props=claims&ids=${ids.slice(0, 50).join('|')}`).catch(() => ({}))).entities || {} : {};
      const countryOf = id => claims[id]?.claims?.P27?.[0]?.mainsnak?.datavalue?.value?.id || null;
      const cids = [...new Set(ids.map(countryOf).filter(Boolean))];
      const labels = cids.length ? (await wd(`action=wbgetentities&props=labels&languages=pt|en&ids=${cids.join('|')}`).catch(() => ({}))).entities || {} : {};
      todo.forEach((n, i) => {
        if (found[i] === undefined) return; // falha de rede: tenta de novo outra vez
        const c = found[i] && countryOf(found[i]);
        cache[n] = c ? (labels[c]?.labels?.pt?.value || labels[c]?.labels?.en?.value || '') : '';
      });
      try { localStorage.setItem(COUNTRY_KEY, JSON.stringify(cache)); } catch {}
    }
    return { ...cache, ...ours };
  }
  // Contornos dos países (Natural Earth, domínio público), pelo nome que o Wikidata usa em português; alias: países antigos -> atuais.
  let worldLoad;
  const loadWorld = () => worldLoad ||= fetch('/assets/world.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { worldLoad = null; return null; });
  // Cada país da lista pintado com a mesma cor da barra dele.
  function worldMap(world, rows) {
    if (!world) return '';
    const on = new Map();
    rows.forEach(([name], i) => { if (world.paths[name]) on.set(name, i); });
    if (!on.size) return '';
    const rest = Object.entries(world.paths).filter(([k]) => !on.has(k)).map(([, d]) => d).join('');
    return `<svg class="rbp-world" viewBox="${world.viewBox}" role="img" aria-label="Mapa-múndi com ${esc([...on.keys()].join(', '))} em destaque"><path d="${rest}"/>${[...on].map(([k, i]) =>
      `<path d="${world.paths[k]}" style="fill:${COLORS[i % COLORS.length]}"><title>${esc(rows[i][0])}</title></path>`).join('')}</svg>`;
  }
  // Estatísticas: quando o cartão aparece na tela, os números do título e dos gráficos sobem de 0 (os do subtítulo ficam parados), as barras enchem, os países ganham cor e os meses acendem.
  // statStart guarda quando cada cartão começou: se o perfil for redesenhado no meio, a animação continua de onde estava em vez de recomeçar.
  const STAT_MS = 1500, statStart = new Map();
  let statIO = null;
  function statDrawer(el) {
    const nums = [...el.querySelectorAll('[data-n]')].map(x => ({ x, n: Number(x.dataset.n), text: x.textContent }));
    const bars = [...el.querySelectorAll('.rbp-bar i, .rbp-cols i, .rbp-week i')].map(x => { const p = x.style.width ? 'width' : 'height'; return { x, p, to: parseFloat(x.style[p]) }; });
    const lands = [...el.querySelectorAll('.rbp-world path[style]')].map(x => ({ x, fill: x.style.fill })), months = [...el.querySelectorAll('.rbp-months .on')];
    if (!nums.length && !bars.length) return null;
    return k => {
      nums.forEach(({ x, n, text }) => { const v = n * k; x.textContent = k === 1 ? text : text.startsWith('R$') ? brl(v) : Number.isInteger(n) ? fmt(Math.round(v)) : v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); });
      bars.forEach(({ x, p, to }) => { x.style[p] = `${to * k}%`; });
      lands.forEach(({ x, fill }) => { x.style.fill = k === 1 ? fill : `color-mix(in srgb, ${fill} ${(k * 100).toFixed(1)}%, var(--border-strong))`; });
      months.forEach((x, i) => x.classList.toggle('on', k === 1 || k > (i + 1) / (months.length + 1)));
    };
  }
  function watchStats(root) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    statIO ||= new IntersectionObserver((es, io) => es.forEach(e => { if (e.intersectionRatio >= 0.3 || e.intersectionRect.height > 200) { io.unobserve(e.target); e.target.rbPlay(); } }), { threshold: [0, 0.05, 0.1, 0.2, 0.3] }); // cartão mais alto que a tela nunca mostra 30% de si
    root.querySelectorAll('.rbp-card').forEach(el => {
      const draw = statDrawer(el), key = el.querySelector('.rbp-label').textContent; if (!draw) return;
      const play = el.rbPlay = () => {
        if (!statStart.has(key)) statStart.set(key, performance.now());
        const t0 = statStart.get(key);
        const tick = () => { const k = Math.min(1, (performance.now() - t0) / STAT_MS); draw(1 - (1 - k) ** 3); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
        tick();
      };
      if (statStart.has(key)) play(); else { draw(0); statIO.observe(el); }
    });
  }
  // Nas suas Conquistas: acha os países que faltam para a Passaporte Literário mostrar o mesmo número do mapa. Uma vez por quantidade de autores.
  let landsFor = 0;
  async function seekCountries(read) {
    const names = countBy(read, window.rbAuthorOf).map(a => a[0]); if (names.length === landsFor) return; landsFor = names.length;
    const here = () => !other && activeTab === 'shelf' && shelfView === 'awards';
    await authorCountries(names, here).catch(() => {});
    if (here()) window.rbAwards?.check(); else landsFor = 0; // saiu no meio: continua na próxima vez
  }
  async function fillCountries(read) {
    const el = $('rbpCountries'); if (!el) return;
    const authors = countBy(read, window.rbAuthorOf);
    if (!authors.length) return;
    el.innerHTML = card('Mapa de leituras', T('De onde vêm seus autores', 'De onde vêm os autores'), '<p class="rbp-sub">Procurando o país de cada autor…</p>');
    const world = await loadWorld();
    const draw = (map, done) => { if (el.isConnected) drawCountries(el, authors, map, world, done); return el.isConnected; };
    draw(await authorCountries(authors.map(a => a[0]), draw).catch(() => ({})), true);
    if (!other) window.rbAwards?.check();
  }
  function drawCountries(el, authors, map, world, done) {
    const tally = new Map();
    // País antigo soma no atual (Império Russo -> Rússia). shortcut: nome fora do world.json fica só na lista, sem cor no mapa; incluir lá se aparecer.
    authors.forEach(([a, n]) => { const c = world?.alias[map[a]] || map[a]; if (c) tally.set(c, (tally.get(c) || 0) + n); });
    const rows = [...tally.entries()].sort((a, b) => b[1] - a[1]), total = rows.reduce((s, r) => s + r[1], 0);
    if (!rows.length && !done) return; // ainda procurando: fica o aviso
    el.innerHTML = rows.length
      ? card('Mapa de leituras', `País mais lido: <em>${esc(rows[0][0])}</em>`, worldMap(world, rows) + hbars(rows, total)
          + `<p class="rbp-sub" style="margin-top:10px">${done ? `${rows.length} ${rows.length === 1 ? 'país' : 'países'} • base: ${fmt(total)} livros com país do autor encontrado (Wikidata)` : 'Procurando o país de cada autor…'}</p>`)
      : '';
    watchStats(el);
  }

  // Páginas lidas em cada dia desta semana (seg a dom), somadas a cada "Atualizar progresso".
  function weekCard(dp = {}) {
    const key = d => d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), now = new Date(), mon = new Date(now);
    mon.setDate(now.getDate() - (now.getDay() + 6) % 7);
    const week = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((l, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return { l, n: dp[key(d)] || 0, today: key(d) === key(now) }; });
    const total = week.reduce((s, w) => s + w.n, 0), max = Math.max(1, ...week.map(w => w.n));
    return card('Esta semana', total ? `${T('Você', first())} leu <em>${num(total)} ${total === 1 ? 'página' : 'páginas'}</em> esta semana` : 'Nenhuma página registrada esta semana',
      `<div class="rbp-week">${week.map(w => `<div class="${w.today ? 'today' : ''}"><b>${w.n ? num(w.n) : ''}</b><span class="bar"><i style="height:${Math.max(4, Math.round(w.n / max * 100))}%"></i></span><span>${w.l}</span></div>`).join('')}</div>
       <p class="rbp-sub" style="margin-top:10px">${T('Conta as páginas que você avança ao atualizar o progresso da leitura atual.', 'Páginas avançadas na leitura atual em cada dia.')}</p>`);
  }
  // Calendário do mês atual (seg a dom) com os dias em que a pessoa leu acesos. Fica logo acima dos meses (Constância).
  function monthDaysCard(days = []) {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), [y, m, now] = today.split('-').map(Number);
    const set = new Set(days), on = d => set.has(`${today.slice(0, 8)}${String(d).padStart(2, '0')}`);
    const all = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => i + 1), read = all.filter(on);
    const name = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
    return card('Dias de leitura', read.length ? `${T('Você', first())} leu em <em>${num(read.length)} ${read.length === 1 ? 'dia' : 'dias'}</em> de ${name}` : `Nenhum dia de leitura em ${name} ainda`,
      `<div class="rbp-months rbp-days" role="img" aria-label="${read.length ? `Dias com leitura em ${name}: ${read.join(', ')}` : `Nenhum dia com leitura em ${name}`}">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(l => `<b>${l}</b>`).join('')}${
        all.map(d => `<span class="${on(d) ? 'on' : ''}${d === now ? ' today' : d > now ? ' next' : ''}"${d === 1 ? ` style="grid-column-start:${(new Date(y, m - 1, 1).getDay() + 6) % 7 + 1}"` : ''}>${d}</span>`).join('')}</div>`);
  }
  // Quanto vale a estante, em reais. shortcut: estimativa pelo número de páginas (preço médio de livro novo no Brasil, R$ 35 a R$ 150);
  // trocar por preço real quando houver uma fonte de preços do Brasil (ex.: API da Amazon com conta de associado ativa).
  const priceOf = b => b.pages > 0 ? Math.min(150, Math.max(35, Math.round(28 + 0.11 * b.pages))) : 55;
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  function shelfValueCard(list) {
    if (!list.length) return '';
    const total = list.reduce((s, b) => s + priceOf(b), 0), top = [...list].sort((a, b) => priceOf(b) - priceOf(a))[0];
    const low = [...list].sort((a, b) => priceOf(a) - priceOf(b))[0];
    return card('Valor da estante', `${T('Sua estante', 'A estante')} vale cerca de <em>${num(total, brl(total))}</em>`,
      `<p class="rbp-sub">${fmt(list.length)} ${list.length === 1 ? 'livro' : 'livros'} • média de ${brl(total / list.length)} por livro${list.length > 1 ? ` • o mais caro deve ser <b>${esc(cleanTitle(top.title))}</b> (${brl(priceOf(top))}) • o mais barato, <b>${esc(cleanTitle(low.title))}</b> (${brl(priceOf(low))})` : ''}</p>
       <p class="rbp-sub" style="margin-top:8px;font-size:12px">Estimativa pelo preço médio de livros novos no Brasil, conforme o número de páginas de cada um.</p>`);
  }
  function statsPanel(books, allRead) {
    if (!allRead.length) return other ? card('Estatísticas', 'Ainda sem estatísticas', `<p class="rbp-sub">${first()} ainda não tem livros lidos.</p>`) : guideCard() ? card('Estatísticas', 'Ainda sem estatísticas', '<p class="rbp-sub">Elas aparecem aqui quando você terminar o primeiro livro.</p>') : emptyShelf().replace('Sua estante ainda está vazia', 'Ainda sem estatísticas');
    const readings = readingsOf(books); // releitura: entra no ano em que foi terminada e soma as páginas, mas o livro conta uma vez
    const yearList = [...new Set(readings.map(b => b.year).filter(Boolean))].sort((a, b) => b - a);
    if (statsYear !== 'all' && !yearList.includes(Number(statsYear))) statsYear = 'all';
    const done = statsYear === 'all' ? readings : readings.filter(b => b.year === Number(statsYear)), read = booksOnce(done), again = done.filter(b => b.past?.length).length;
    const chips = `<div class="rbp-years" role="group" aria-label="Período">${[['all', 'Geral'], ...yearList.map(y => [String(y), String(y)])]
      .map(([v, l]) => `<button type="button" data-rbp-action="stats-year" data-year="${v}" aria-pressed="${statsYear === v}">${l}</button>`).join('')}</div>`;

    const streak = streakOf(other ? other.days : readingDays);
    const dates = done.map(b => dateOf(b.date)).filter(Boolean).sort((a, b) => a - b);
    let pace = '';
    if (dates.length >= 2 || statsYear !== 'all') {
      const now = new Date(), y = Number(statsYear);
      const start = statsYear === 'all' ? dates[0] : new Date(y, 0, 1);
      const end = statsYear === 'all' ? now : (y === now.getFullYear() ? now : new Date(y, 11, 31));
      const span = Math.max(1, Math.round((end - start) / 864e5) + 1), every = span / done.length, perDay = Math.round(done.reduce((s, b) => s + (b.pages || 0), 0) / span);
      const n1 = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      pace = card('Ritmo', `${T('Você', first())} lê um livro a cada <em>${num(every < 10 ? every : Math.round(every), n1(every < 10 ? every : Math.round(every)))} ${every === 1 ? 'dia' : 'dias'}</em>`,
        `<p class="rbp-sub">Isso dá cerca de <b>${n1(30.44 / every)}</b> por mês e <b>${n1(365 / every)}</b> por ano.${perDay ? `<br><b>${fmt(perDay)}</b> ${perDay === 1 ? 'página por dia' : 'páginas por dia'}` : ''}</p>`);
    }
    const record = bestRun((other ? other.days : readingDays).filter(d => statsYear === 'all' || d.startsWith(statsYear)));
    const streakCard = card('Sequência', streak ? `${T('Você', first())} está há <em>${num(streak)} ${streak === 1 ? 'dia' : 'dias'}</em> lendo sem parar` : T('Sua sequência começa hoje', 'Nenhuma sequência ativa agora'),
      `<p class="rbp-sub">${streak ? T('Conta cada dia em que você atualiza a página da sua leitura atual.', 'Conta cada dia em que a página da leitura atual foi atualizada.') : T('Atualize a página em que você está todo dia para manter a sequência.', 'A sequência conta os dias seguidos com a página da leitura atualizada.')}${record > Math.max(1, streak) ? `<br>Recorde: ${record} dias seguidos` : ''}</p>`);
    const pastStreak = record > 1 ? card('Sequência', `<em>${record} dias seguidos</em>`, `<p class="rbp-sub">A maior sequência de leitura de ${statsYear}.</p>`) : '';
    const isNow = statsYear === 'all' || Number(statsYear) === new Date().getFullYear(); // sequência, semana e dias do mês são de agora: não entram nos anos passados
    const group = { pace: isNow ? `<div class="rbp-grid2">${streakCard}${pace}</div>` + weekCard(other ? other.dayPages : dayPages) : pastStreak && pace ? `<div class="rbp-grid2">${pastStreak}${pace}</div>` : pastStreak + pace, taste: '', best: '', shelf: '' }; let dropped = '';

    const pages = done.reduce((s, b) => s + b.pages, 0), now = books.filter(b => b.status === 'reading').length;
    const withPages = done.filter(b => b.pages > 0);
    const totals = `<div class="rbp-grid2 rbp-totals">
      ${card('Livros lidos', `<span class="rbp-big">${num(read.length)}</span>`, `<p class="rbp-sub">${statsYear !== 'all' ? `em ${statsYear}` : now ? `+ ${now} em andamento` : 'Nenhuma leitura em andamento'}${again ? ` • ${again} ${again === 1 ? 'releitura' : 'releituras'}` : ''}</p>`)}
      ${card('Páginas lidas', `<span class="rbp-big">${num(pages)}</span>`, `<p class="rbp-sub">${withPages.length ? `média de ${fmt(Math.round(pages / withPages.length))} por livro` : 'sem número de páginas no CSV'}</p>`)}
    </div>`;
    if (statsYear === 'all') group.shelf += shelfProgressCard(allRead, books.filter(b => b.status === 'reading'));
    if (statsYear === 'all' && abandonedList.length) {
      const n = abandonedList.length, rate = Math.round(n / (n + allRead.length) * 100);
      dropped = card('Abandonados', `<span class="rbp-big">${num(n)}</span>`, `<p class="rbp-sub">${n === 1 ? 'livro abandonado' : 'livros abandonados'} • ${rate}% dos livros que ${T('você', first())} começou e não terminou</p>`);
    }
    // No Geral, o valor conta também o que está lendo, os não lidos de Meus livros e os abandonados.
    if (statsYear === 'all') {
      const reading = books.filter(b => b.status === 'reading'), seenK = new Set();
      group.shelf += shelfValueCard([...read, ...reading, ...ownedUnread(read, reading), ...(other ? [] : abandonedList)].filter(b => { const k = bookKey(b); return !seenK.has(k) && seenK.add(k); }));
    } else group.shelf += shelfValueCard(read);

    const sagas = countBy(read, sagaRaw);
    if (sagas.length && sagas[0][1] > 1) {
      const [name, n] = sagas[0];
      window.rbSagaPtFill?.([name], () => { if (activeTab === 'stats') renderProfile(); });
      group.best += card('Maior saga', `${T('Sua', 'A')} maior saga é <em>${esc(sagaPt(name))}</em>, com ${num(n)} livros lidos`,
        `<div class="rbp-authorrow">${read.filter(b => sagaRaw(b) === name).slice(0, 6).map(b => cover(b)).join('')}</div>`);
    }
    if (isNow) group.pace += monthDaysCard(other ? other.days : readingDays);
    const years = countBy(done, b => b.year);
    if (years.length) {
      const year = statsYear === 'all' ? Math.max(...years.map(([y]) => y)) : Number(statsYear);
      const inYear = done.filter(b => b.year === year);
      // Mês lido: tem livro terminado ou dia de leitura marcado no calendário. 0 = janeiro; pela data, porque a conta guarda janeiro sem o mês.
      const on = new Set(inYear.map(b => (dateOf(b.date) || dateOf(b.start))?.getMonth() ?? b.month).filter(m => m != null));
      (other ? other.days : readingDays).forEach(d => { if (Number(d.slice(0, 4)) === year) on.add(Number(d.slice(5, 7)) - 1); });
      let best = 0, run = 0;
      for (let m = 0; m < 12; m++) { run = on.has(m) ? run + 1 : 0; best = Math.max(best, run); }
      group.pace += card('Constância', `${T('Você', first())} leu em <em>${num(on.size)} de 12 meses</em> em ${year}`,
        `<div class="rbp-months">${MONTHS.map((n, i) => `<span class="${on.has(i) ? 'on' : ''}">${n}</span>`).join('')}</div>
         <p class="rbp-sub" style="margin-top:12px">Melhor sequência: ${best} ${best === 1 ? 'mês' : 'meses seguidos'}</p>`);
    }

    const authors = countBy(read, window.rbAuthorOf);
    if (authors.length && authors[0][1] > 1) {
      const [name, n] = authors[0];
      group.taste += card('Autor favorito', `${T('Seu', 'O')} autor favorito é <em>${esc(name)}</em>, com ${num(n)} livros lidos`,
        `<div class="rbp-authorrow">${read.filter(b => b.author === name).slice(0, 4).map(b => cover(b)).join('')}</div>`);
    }

    const genres = countBy(read, b => genrePt(b.genre));
    if (genres.length) {
      group.taste += card('Gêneros', `${T('Você', first())} lê principalmente <em>${esc(genres[0][0])}</em>`, hbars(genres, genres.reduce((s, g) => s + g[1], 0)));
    }

    const ebooks = read.filter(b => b.format === 'ebook').length;
    if (ebooks) { // só quando há algum e-book marcado; os outros contam como livro físico
      const paper = read.length - ebooks;
      group.taste += card('Formato', `${T('Você', first())} leu <em>${num(ebooks)} ${ebooks === 1 ? 'e-book' : 'e-books'}</em> e ${num(paper)} ${paper === 1 ? 'livro físico' : 'livros físicos'}`,
        hbars([['Livro físico', paper], ['E-book', ebooks]].filter(x => x[1]).sort((a, b) => b[1] - a[1]), read.length));
      // Médias de cada formato: nota, páginas por livro e dias para terminar (só livros com a informação). Sem dado: "—".
      const n1 = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      const avg = (list, f) => { const v = list.map(f).filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
      const daysTo = b => { const a = dateOf(b.start), z = dateOf(b.date); return a && z && z >= a ? Math.round((z - a) / 864e5) + 1 : 0; };
      const sides = [['Livro físico', read.filter(b => b.format !== 'ebook')], ['E-book', read.filter(b => b.format === 'ebook')]].filter(x => x[1].length);
      const rows = [['Nota média', l => { const v = avg(l, b => b.rating); return v ? `★ ${n1(v)}` : '—'; }],
        ['Páginas por livro', l => { const v = avg(l, b => b.pages); return v ? fmt(Math.round(v)) : '—'; }],
        ['Dias por livro', l => { const v = avg(l, daysTo); return v ? n1(v < 10 ? v : Math.round(v)) : '—'; }]];
      group.taste += card('Média por formato', 'Como cada formato se sai',
        `<div class="rbp-fmtavg" style="--cols:${sides.length}"><span></span>${sides.map(([n]) => `<b>${n}</b>`).join('')}
          ${rows.map(([t, f]) => `<span>${t}</span>${sides.map(([, l]) => `<strong>${f(l)}</strong>`).join('')}`).join('')}</div>`);
    }

    const rated = read.filter(b => b.rating > 0);
    if (rated.length) {
      const avg = rated.reduce((s, b) => s + b.rating, 0) / rated.length;
      const dist = [1, 2, 3, 4, 5].map(s => rated.filter(b => Math.round(b.rating) === s).length);
      const max = Math.max(...dist, 1);
      group.taste += card('Avaliações', `${T('Sua', 'A')} nota média é <em>★ ${num(avg, avg.toLocaleString('pt-BR', { maximumFractionDigits: 1 }))}</em>`,
        `<div class="rbp-cols">${dist.map((n, i) => `<div><span>${n ? num(n) : ''}</span><i style="height:${Math.max(3, n / max * 100)}%;background:${COLORS[i]}"></i>${i + 1}★</div>`).join('')}</div>`);
    }

    if (years.length > 1 && statsYear === 'all') {
      const ys = [...years].sort((a, b) => a[0] - b[0]).slice(-6), max = Math.max(...ys.map(y => y[1]));
      const topYear = [...years].sort((a, b) => b[1] - a[1])[0];
      group.pace += card('Por ano', `${T('Seu', 'O')} ano mais intenso foi <em>${topYear[0]}</em>, com ${num(topYear[1])} livros`,
        `<div class="rbp-cols">${ys.map(([y, n], i) => `<div><span>${num(n)}</span><i style="height:${n / max * 100}%;background:${COLORS[i % COLORS.length]}"></i>${y}</div>`).join('')}</div>`);
    }

    const bySize = [...withPages].sort((a, b) => b.pages - a.pages), longest = bySize[0], shortest = bySize.length > 1 && bySize[bySize.length - 1];
    const sizeCard = (label, title, b) => card(label, title,
      `<div class="rbp-long">${cover(b)}<div><h4>${esc(b.title)}</h4><p class="rbp-sub">${esc(b.author)}<br>${fmt(b.pages)} páginas</p></div></div>`);
    if (longest) group.best += sizeCard('Livro mais longo', `O maior livro que ${T('você', first())} encarou`, longest);
    if (shortest) group.best += sizeCard('Livro mais curto', `O menor livro que ${T('você', first())} leu`, shortest);
    const tabs = `<div class="rbp-seg rbp-stat-seg" role="tablist" aria-label="Grupo de estatísticas">${[['pace', 'Ritmo'], ['taste', 'Gostos'], ['best', 'Recordes']].map(([v, l]) =>
      `<button type="button" role="tab" data-rbp-action="stats-group" data-v="${v}" aria-selected="${statsGroup === v}">${l}</button>`).join('')}</div>`;
    if (!group.taste && !authors.length) group.taste = card('Gostos', 'Ainda sem dados', `<p class="rbp-sub">Gêneros, autores e notas aparecem aqui conforme os livros têm essas informações.</p>`);
    group.taste += '<div id="rbpCountries"></div>' + dropped; group.best += group.shelf;
    return chips + totals + tabs + group[statsGroup];
  }

  // Livros do seu perfil: os do CSV aberto neste aparelho ou, sem CSV, a cópia salva na conta (com as páginas corrigidas).
  // Importar um CSV junta com o que já está na conta, livro a livro, e fica a informação mais nova:
  // lido ganha de lendo, a página mais adiantada fica, e o que só está na conta (registrado à mão, terminado aqui) continua.
  // Sequência e páginas por dia ficam guardadas à parte na conta; só o arquivo do Skoob acrescenta dias (importDays).
  let mergeBase = null;
  function mergeShelf(csv, base) {
    const byKey = new Map(base.map(b => [bookKey(b), b])), seen = new Set();
    const out = csv.flatMap(c => {
      let k = bookKey(c);
      if (!byKey.has(k) && aliases.has(k)) { if (!aliases.get(k)) return []; k = aliases.get(k); } // excluído ou com a edição trocada aqui
      if (seen.has(k)) return [];
      const a = byKey.get(k); seen.add(k);
      if (!a) return c;
      const e = window.rbBookEdits.get(k) || {};
      if (a.edited || a.past?.length) { // mudado aqui ou com releitura (o CSV só conhece uma leitura): vale o da conta
        const m = { ...c, ...a };
        if (m.status === 'reading' && e.currentPage != null) { m.currentPage = Math.min(e.currentPage, m.pages || Infinity); m.pct = m.pages ? Math.round(m.currentPage / m.pages * 100) : m.pct; }
        return m;
      }
      if (a.status === 'read' && c.status === 'reading') return { ...c, ...a }; // terminou aqui depois do CSV
      const m = { ...c };
      for (const f of ['date', 'start', 'genre', 'isbn', 'series', 'coverUrl', 'cover0']) if (!m[f] && a[f]) m[f] = a[f];
      if (!m.rating && a.rating) m.rating = a.rating;
      if (!m.saga && a.saga) m.saga = a.saga;
      if (a.top) m.top = a.top; // lugar no Top 3 escolhido pela pessoa
      if (a.ownGenre && a.genre && !m.ownGenre) { m.genre = a.genre; m.ownGenre = true; } // gênero que a pessoa escreveu
      if (a.format) m.format = a.format; // e-book marcado aqui
      if (a.loved) m.loved = true; // AMEI marcado aqui
      if (a.hated) m.hated = true; // ODIEI marcado aqui
      if (a.pages && (!m.pages || !c.csvPages)) m.pages = a.pages; // páginas que já estavam na conta ficam; o CSV só troca se trouxer o número
      if (m.status === 'reading') {
        const page = Math.max(Number(c.currentPage) || 0, a.status === 'reading' ? Number(a.currentPage) || 0 : 0, Number(e.currentPage) || 0);
        m.currentPage = m.pages ? Math.min(page, m.pages) : page;
        m.pct = m.pages ? Math.round(m.currentPage / m.pages * 100) : m.pct;
      }
      return m;
    });
    return [...out, ...base.filter(b => !seen.has(bookKey(b)))];
  }
  // Nota dada com as estrelas (resenha) vale mais que a do CSV: é a mais nova.
  const withRates = (list, rv) => rv ? list.map(b => { const r = rv.get(bookKey(b))?.rating; return r && r !== b.rating ? { ...b, rating: r } : b; }) : list;
  function myBooks() { return withRates(myBooksBase(), reviews); }
  function myBooksBase() {
    let local = window.rbGetShelf ? window.rbGetShelf() : [];
    if (local.length && window.rbShelfFromCsv && mergeBase?.length) local = mergeShelf(local, mergeBase);
    if ((local.length && window.rbShelfFromCsv) || !myLibrary) return local; // o Estúdio pode ter só uma parte da estante: o perfil usa a da conta
    return myLibrary.map(b => {
      const e = window.rbBookEdits.get(bookKey(b)); if (!e) return b;
      const cover0 = b.cover0 || (String(b.coverUrl || '').startsWith('/api/img') ? '' : b.coverUrl || ''); // capa original, para poder voltar
      const pages = e.pages || b.pages, coverUrl = e.cover || (e.cover === '' ? cover0 : b.coverUrl);
      const cur = b.status === 'reading' && e.currentPage != null && !b.csvProgress ? Math.min(e.currentPage, pages) : Math.min(b.currentPage || 0, pages || Infinity);
      return { ...b, isbn: b.isbn || e.isbn || '', pages, coverUrl, cover0, currentPage: cur, pct: b.status === 'reading' && pages ? Math.round(cur / pages * 100) : b.pct };
    });
  }
  window.rbMyBooks = () => notAbandoned(myBooks());
  // Metas (app-12): as suas sagas com o quanto já foi lido, e o país de cada autor com o nome de hoje.
  window.rbMySagas = rerender => {
    const was = other; other = null; // com o perfil de outra pessoa aberto, as contas de saga seriam as dela
    try {
      const list = notAbandoned(myBooks()), groups = sagaGroups(booksOnce(readingsOf(list)), list.filter(b => b.status === 'reading'));
      loadSagaEdits(rerender); loadSagaVols([...new Set(groups.map(g => g.id).filter(Boolean))], groups);
      return groups.filter(g => g.total >= 2).map(g => ({ ref: g.skey, name: g.name, done: g.done, total: g.total }));
    } finally { other = was; }
  };
  window.rbAuthorLands = async (names, here) => { const [map, world] = [await authorCountries(names, here), await loadWorld()]; return Object.fromEntries(Object.entries(map).map(([a, c]) => [a, world?.alias[c] || c])); };
  // Envia sua estante para a conta: é o que os outros veem no seu perfil. Nunca envia o exemplo nem uma estante vazia.
  let syncTimer;
  // Sagas que o servidor achou ao salvar ({series, sagas}, por ISBN ou "título|autor") entram na estante deste aparelho. Devolve se entrou alguma.
  function applySagas(j) {
    const series = j?.series || {}, sagas = j?.sagas || {};
    if (!myLibrary || (!Object.keys(series).length && !Object.keys(sagas).length)) return false;
    const fill = list => list.map(b => { const k = b.isbn || `${b.title}|${b.author || ''}`; return { ...b, series: b.series || series[k] || '', saga: b.saga || sagas[k] || null }; });
    myLibrary = fill(myLibrary); if (mergeBase) mergeBase = fill(mergeBase);
    window.rbApplySeries?.(series, sagas);
    return true;
  }
  window.rbSyncLibrary = () => { clearTimeout(syncTimer); syncTimer = setTimeout(() => window.rbSyncNow(), 600); };
  // quiet: não avisa se falhar (o salvamento do começo da importação; o do fim avisa).
  window.rbSyncNow = async quiet => {
      clearTimeout(syncTimer);
      const local = window.rbGetShelf ? window.rbGetShelf() : [];
      if (stale || pending().length) return; // sem internet: o envio da fila acerta a estante
      if (!me || !((local.length && window.rbShelfFromCsv) || myLibrary)) return; // mesma regra do myBooks
      const books = myBooks(); if (!books.length) return;
      myLibrary = books;
      await putLibrary(books)
        .then(r => r.ok ? r.json() : Promise.reject(r)).then(j => {
          if (applySagas(j)) renderProfile();
        }).catch(r => {
          console.error('estante não salva', r); if (quiet) return;
          const out = r?.status === 401; // sem await: quem chamou não espera a resposta da pessoa
          window.rbPopup({ title: 'Seus livros não foram salvos', text: out ? 'Sua sessão terminou. Entre de novo com o Google e importe a lista outra vez.' : 'Eles aparecem só neste aparelho por enquanto. Confira a internet e tente de novo.', ok: out ? 'Entendi' : 'Tentar de novo', ...(out ? {} : { cancel: 'Agora não' }) })
            .then(yes => { if (yes && !out) window.rbSyncNow(); });
        });
  };

  // Abas do perfil: só ícone; a escolhida mostra também o nome.
  const PROFILE_TABS = [
    ['shelf', 'Estante', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5M9 19V5M14 19l-1.5-13.5 4-.5L18 19"/><path d="M3 19h18"/></svg>'],
    ['reviews', 'Resenhas', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z"/></svg>'],
    ['mine', 'Postagens', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="13" rx="3"/><path d="M8 21l4-4h0M8 9h8M8 12.5h5"/></svg>'],
    ['reposts', 'Republicados', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>'],
    ['stats', 'Estatísticas', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>']
  ];
  const LOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
  // Botão de seguir: perfil privado vira pedido.
  const followLabel = p => p.followed ? 'Seguindo' : p.requested ? 'Solicitado' : p.private ? 'Solicitar' : 'Seguir';
  const asked = p => p.followed || p.requested;
  const NO_PHOTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>';
  // As abas são redesenhadas a cada toque: guarda onde a marca estava e faz ela partir de lá. Se a tela for redesenhada no meio do caminho, continua de onde parou.
  const slid = {};
  const tabSpots = () => Object.fromEntries([...$('rbProfile').querySelectorAll('[role="tablist"]')].map(l => {
    const b = l.querySelector('[aria-selected="true"]'), r = b?.getBoundingClientRect();
    return [l.getAttribute('aria-label') || 'Perfil', r?.width ? { b, name: b.textContent, left: r.left - l.getBoundingClientRect().left + l.scrollLeft, w: r.width } : null];
  }));
  function slideTabs(before) {
    for (const [k, now] of Object.entries(tabSpots())) {
      const old = before[k]; if (!now || !old) continue;
      if (old.name !== now.name) slid[k] = { at: performance.now(), de: old.left - now.left, dd: now.left + now.w - old.left - old.w };
      const s = slid[k], t = s ? performance.now() - s.at : 999; if (t > 500) continue;
      now.b.style.cssText = `--de:${s.de}px;--dd:${s.dd}px;--dt:${-Math.round(t)}ms`; now.b.classList.add('desliza');
    }
  }
  function renderProfile() { const before = tabSpots(); drawProfile(); slideTabs(before); window.rbGoals?.paint(); window.rbTour?.books(); }
  function drawProfile() {
    if (!me && !other) return;
    const P = other || me;
    if (other?.loading) {
      $('rbProfile').classList.add('is-other');
      $('rbProfile').innerHTML = `<button type="button" class="rbp-back" data-rbp-action="back"><span aria-hidden="true">←</span> Voltar</button>
        <section class="rbp-head"><div class="rbp-banner"></div><div class="rbp-id"><div class="rbp-id-top"><div class="rb-profile-ring"><div class="rb-profile-avatar">${P.avatar ? `<img src="${esc(P.avatar)}" alt="" referrerpolicy="no-referrer">` : NO_PHOTO}</div></div></div>
          <div class="rbp-who"><div><h2>${esc(P.name)}</h2><p class="rbp-handle">@${esc(P.handle)}</p></div></div><div class="rbp-wait" role="status" aria-label="Carregando o perfil…"><i></i><i></i><i></i></div></div></section>
        <div class="rbp-wait is-tall" aria-hidden="true"><i></i></div>`;
      return;
    }
    abandonedOf();
    renderFocus();
    const guide = guideCard();
    if (!other) $('rbfGuide').innerHTML = guide;
    if (!other && !reviews && !reviewsLoading && !reviewsError) loadReviews();
    const books = notAbandoned(other ? withRates(other.books, other.reviews) : myBooks());
    shelfByKey = new Map([...(other ? [...other.reviews.values()].map(r => [bookKey(r), { title: r.title, author: r.author, coverUrl: r.coverUrl }]) : []), ...books.map(b => [bookKey(b), b])]);
    const revs = other ? other.reviews : reviews;
    const readings = readingsOf(books), read = booksOnce(readings);
    const reading = books.filter(b => b.status === 'reading');
    const now = reading[0];
    const rated = read.filter(b => b.rating > 0);
    const mean = other?.locked ? other.stats.avg : rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0;
    const avg = mean ? mean.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '–';
    const preset = (P.banner || '').startsWith('preset:') ? P.banner.slice(7) : '';
    const ownBanner = !preset && /^(https:\/\/|\/api\/img)/.test(P.banner || '');
    const bannerImg = preset ? '' : (ownBanner ? P.banner : (now || read[0] || {}).coverUrl);
    const followBtn = `<button type="button" class="rbp-chipbtn${other && asked(other) ? '' : ' on'}" data-rbp-action="follow"${other?.followed ? ' aria-haspopup="dialog"' : ''}>${other ? followLabel(other) : ''}</button>`;
    const hasStory = now || (other ? other.stories : window.rbMyStories?.())?.length;
    const streak = streakOf(other ? other.days : readingDays);
    const locked = other?.locked, st = locked ? other.stats : { read: read.length, pages: readings.reduce((s, b) => s + b.pages, 0) };
    const people = (list, n, label) => `<${locked ? 'span' : `button type="button" data-rbp-action="people" data-list="${list}"`}><b>${fmt(n)}</b> ${label}</${locked ? 'span' : 'button'}>`;

    $('rbProfile').classList.toggle('is-other', !!other);
    $('rbProfile').innerHTML = `
      ${other ? '<button type="button" class="rbp-back" data-rbp-action="back"><span aria-hidden="true">←</span> Voltar</button>' : guide}
      <section class="rbp-head">
        <div class="rbp-banner${preset ? ` preset-${esc(preset)}` : ''}">${bannerImg ? `<img src="${esc(bannerImg)}" alt=""${ownBanner ? ' class="own"' : ''} referrerpolicy="no-referrer">` : ''}${P.creator ? `<button type="button" class="rbp-maker" data-rbp-action="creator" aria-haspopup="dialog"><span><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg>Criador</span></button>` : ''}</div>
        <div class="rbp-id">
          <div class="rbp-id-top">
          <${hasStory ? `button type="button" data-rbp-action="story" aria-label="${other ? `Ver o story de ${esc(P.name || P.handle)}` : 'Ver o seu story'}"` : 'div'} class="rb-profile-ring"><div class="rb-profile-avatar">${P.avatar
            ? `<img src="${esc(P.avatar)}" alt="" referrerpolicy="no-referrer">`
            : NO_PHOTO}</div>${locked ? '' : window.rbAwards?.badge(other?.handle) || ''}</${hasStory ? 'button' : 'div'}>
            ${streak ? `<p class="rbp-fire">${window.rbFlame?.svg || ''}<span><b>${fmt(streak)} ${streak === 1 ? 'dia' : 'dias'}</b><small>lendo sem parar</small></span></p>` : ''}
          </div>
          <div class="rbp-who">
            <div>
              <h2>${esc(P.name || 'Minha conta')}</h2>
              ${P.handle ? `<p class="rbp-handle">@${esc(P.handle)}${P.private ? ` <span class="rbp-private-tag" role="img" aria-label="Perfil privado" title="Perfil privado">${LOCK}</span>` : ''}</p>` : ''}
              ${(() => { const c = other || myCounts; if (!c) return '';
                return `<p class="rbp-follows">${people('followers', c.followers, c.followers === 1 ? 'seguidor' : 'seguidores')} · ${people('following', c.following, 'seguindo')}</p>`; })()}
            </div>
          </div>
          ${P.bio ? `<p class="rbp-bio" data-no-i18n>${esc(P.bio)}</p>` : ''}
          <div class="rbp-stats">
            ${[['var(--sage)', '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19a1 1 0 0 1 1 1v12H6.5a1.5 1.5 0 0 0 0 3H20v2H6.5A2.5 2.5 0 0 1 4 18.5z"/>', fmt(st.read), 'lidos'],
              ['var(--accent)', '<path d="M6 2h8v6h6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M15.5 2 20 6.5h-4.5z"/>', fmt(st.pages), 'páginas'],
              ['var(--amber)', '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>', avg, 'nota média']].map(([color, icon, n, label]) =>
              `<div><svg viewBox="0 0 24 24" fill="currentColor" style="color:${color}" aria-hidden="true">${icon}</svg><p><b>${n}</b><span>${label}</span></p></div>`).join('')}${locked ? '' : window.rbGoals?.line(other, books) || ''}
          </div>
          <div class="rbp-actions">${other ? followBtn : me.handle ? '<button type="button" class="rbp-chipbtn on" data-rbp-action="share">Compartilhar perfil</button>'
            : '<button type="button" class="rbp-chipbtn on" data-rbp-action="pick-handle">Escolher meu @usuário</button>'}<button type="button" class="rbp-chipbtn rbp-dots" data-rbp-action="menu" aria-haspopup="menu" aria-label="Mais opções" title="Mais opções"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>
        </div>
      </section>
      ${locked ? '' : window.rbAwards?.highlights(other?.handle) || ''}
      ${locked ? `<div class="rbp-private">${LOCK}<h3>Este perfil é privado</h3><p>${other.requested ? `Seu pedido foi enviado. Quando @${esc(other.handle)} aceitar, as leituras aparecem aqui.` : `Peça para seguir @${esc(other.handle)} e ver a estante, as resenhas e as leituras.`}</p></div>` : `<div class="rbp-tabs" role="tablist">
        ${PROFILE_TABS.map(([k, label, icon]) => `<button type="button" role="tab" aria-selected="${activeTab === k}" aria-label="${label}" title="${label}" data-rbp-tab="${k}">${icon}<span>${label}</span></button>`).join('')}
      </div>
      <div class="rbp-panel" role="tabpanel">${activeTab === 'shelf' ? shelfPanel(books, read, reading) : activeTab === 'reviews' ? reviewsPanel(read) : activeTab === 'reposts' ? '<div class="rbf-list" id="rbpReposts"></div>' : activeTab === 'mine' ? '<div class="rbf-list" id="rbpMine"></div>' : statsPanel(books, read)}</div>`}`;
    if (locked) return;
    window.rbAwards?.mount($('rbProfile'), other?.handle, renderProfile);
    landBooks();
    if (activeTab === 'reposts' && window.rbMountReposts) window.rbMountReposts($('rbpReposts'), other?.handle);
    if (activeTab === 'mine' && window.rbMountMine) window.rbMountMine($('rbpMine'), other?.handle);
    if (activeTab === 'shelf' && $('rbpShelves') && other && window.rbShowShelvesOf) window.rbShowShelvesOf($('rbpShelves'), other.shelves, first());
    else if (activeTab === 'shelf' && $('rbpShelves') && !other && window.rbMountShelves) window.rbMountShelves($('rbpShelves'));
    statIO?.disconnect(); statIO = null;
    if (activeTab === 'stats') watchStats($('rbProfile').querySelector('.rbp-panel'));
    if (!other && activeTab === 'shelf' && shelfView === 'awards') seekCountries(read);
    if (activeTab === 'stats') fillCountries(statsYear === 'all' ? read : booksOnce(readings.filter(b => b.year === Number(statsYear))));
  }
  window.rbRenderProfile = () => { statStart.clear(); renderProfile(); }; // ao entrar no Perfil, as estatísticas animam de novo
  // Compartilhar perfil: a arte do story já vem pronta na janela, porque o celular só abre o Compartilhar logo depois do toque.
  function shareProfile() {
    const P = other || me, url = `${location.origin}/@${P.handle}`, name = P.name || `@${P.handle}`, hide = Boolean(P.private);
    const msg = other ? `Olha o perfil de ${name} no RetroBook:` : 'Esse é o meu perfil no RetroBook. Vem ver o que eu já li e o que estou lendo:';
    const books = other?.locked ? [] : notAbandoned(other ? withRates(other.books, other.reviews) : myBooks()), readings = readingsOf(books), read = booksOnce(readings), rated = read.filter(b => b.rating > 0);
    const st = other?.locked ? other.stats : { read: read.length, pages: readings.reduce((s, b) => s + b.pages, 0), avg: rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0 };
    const now = books.find(b => b.status === 'reading'), done = byRecent(read).filter(b => !now || bookKey(b) !== bookKey(now)), shelf = hide ? [] : [now && { ...now, now: true }, ...done].filter(Boolean).slice(0, 4); // perfil privado: os livros não vão na arte
    const file = `retrobook-perfil-${P.handle}.png`; let blob, src;
    const copy = () => navigator.clipboard?.writeText(url).then(() => true, () => false) ?? Promise.resolve(false);
    openDialog('Compartilhar perfil', `<div class="rbf-share">
      <div class="rbp-dlg-head"><h3>Compartilhar perfil</h3>${X_BTN}</div>
      <div class="rbf-share-pv" aria-live="polite"><p class="rbp-hint">Montando o story…</p></div>
      <p class="rbp-hint">No Stories, o link já vai copiado: toque em Figurinhas, escolha Link e cole.</p>
      <div class="rbf-share-to">
        <button type="button" class="gf-pill" data-ig disabled>Instagram Stories</button>
        <a class="gf-pill" href="https://wa.me/?text=${encodeURIComponent(`${msg}\n${url}`)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <button type="button" class="gf-apk-pill" data-copy>Copiar link</button>
        ${navigator.share ? '<button type="button" class="gf-apk-pill" data-more>Outros apps</button>' : ''}</div></div>`, async d => {
      d.addEventListener('close', () => src && URL.revokeObjectURL(src));
      d.addEventListener('click', async e => {
        if (e.target.closest('[data-copy]')) return await copy() ? window.rbToast?.('Link copiado') : window.rbPopup({ title: 'Copie o link do perfil', text: url, ok: 'Fechar' });
        try {
          if (e.target.closest('[data-more]')) return await navigator.share({ title: `${name} no RetroBook`, text: msg, url });
          if (!blob || !e.target.closest('[data-ig]')) return;
          const png = new File([blob], file, { type: 'image/png' }), copied = copy(); // sem esperar: a espera gastaria o toque
          if (navigator.canShare?.({ files: [png] })) await navigator.share({ files: [png] });
          else if (await window.rbDownloadFile(blob, file) === 'saved') window.rbToast?.(await copied ? 'Imagem salva e link copiado. Abra o Instagram e crie o Story.' : 'Imagem salva. Abra o Instagram e crie o Story.');
        } catch (ex) { if (ex.name !== 'AbortError') window.rbToast?.('Não foi possível compartilhar. Tente de novo.'); }
      });
      try {
        blob = await window.rbProfileStory({ name, handle: P.handle, avatar: P.avatar, mine: !other, ...st, books: shelf });
        src = URL.createObjectURL(blob);
        d.querySelector('.rbf-share-pv').innerHTML = `<img src="${src}" alt="Prévia do story do perfil de ${esc(name)}">`; d.querySelector('[data-ig]').disabled = false;
      } catch (ex) { console.error('Story do perfil:', ex); d.querySelector('.rbf-share-pv').innerHTML = '<p class="rbp-hint">Não foi possível montar o story. Você ainda pode mandar o link.</p>'; }
    });
  }
  // ---------- Perfil de outra pessoa: o mesmo perfil, só para ver (e seguir) ----------
  let opening = false, otherFrom = 'feed', ownState = null, openSeq = 0; // openSeq: só o último perfil pedido abre
  // seed {name, avatar}: o que a tela já sabe da pessoa. O perfil abre na hora com isso, e o resto entra quando chega.
  window.rbOpenProfileOf = async (handle, seed = {}) => {
    handle = String(handle).toLowerCase();
    if (me?.handle === handle) { openSeq++; routing = false; if (other) closeOther(false); return openProfile(); }
    const quick = !routing && other?.handle !== handle; // link direto: a abertura do app cobre a espera
    if (quick) showOther({ handle, name: seed.name || `@${handle}`, avatar: seed.avatar || '', loading: true, books: [], days: [], dayPages: {}, shelves: [], shelfOrder: [], reviews: new Map() });
    const q = encodeURIComponent(handle), get = path => fetch(path, { credentials: 'same-origin' }).then(r => r.ok ? r.json() : Promise.reject(r));
    let card, lib, sh, rv, aw; const seq = ++openSeq;
    preloadPeople(handle);
    try { [card, lib, sh, rv, aw] = await Promise.all([get(`/api/follows?handle=${q}`), ...['library', 'shelves', 'reviews'].map(p => get(`/api/${p}?handle=${q}`).catch(r => r.status === 403 ? {} : Promise.reject(r))), window.rbAwards?.load(handle)]); } // 403: perfil privado
    catch {
      const own = routing && await getMine('/api/me').then(r => r.json()).then(d => d.user?.handle === handle).catch(() => false); // abriu sem internet no link do próprio perfil
      if (seq !== openSeq) return; if (quick) closeOther(true);
      if (own) { routing = false; return openProfile(); }
      if (routing) { routing = false; stale ? openFocusView() : window.rbStartView(); }
      return oops('Não foi possível abrir este perfil. Tente de novo.');
    }
    if (seq !== openSeq) return;
    routing = false;
    if (card.user.me) { if (other) closeOther(false); return openProfile(); }
    aw?.();
    const full = { ...card.user, books: lib.books || [], days: lib.days || [], dayPages: lib.dayPages || {}, updatedAt: lib.updatedAt, goal: lib.goal, stories: lib.stories, shelves: sh.shelves || [], shelfOrder: sh.order || [], reviews: new Map((rv.reviews || []).map(r => [r.bookKey, r])) };
    if (quick) { other = full; renderProfile(); window.rbSyncTheme(); } else showOther(full);
    pollLive();
  };
  function showOther(person) {
    if (!other) { ownState = { activeTab, statsYear, statsGroup, showAllRead }; otherFrom = document.body.dataset.view || 'feed'; }
    if (other?.handle !== person.handle) liveOf = null;
    other = person;
    activeTab = 'shelf'; statsYear = 'all'; statsGroup = 'pace'; showAllRead = false;
    document.body.classList.add('rb-viewing-other');
    $('rbProfile').hidden = false;
    opening = true; openProfile(); opening = false;
    renderProfile(); window.rbSyncTheme(); scrollTo({ top: 0 });
  }
  function closeOther(goBack) {
    openSeq++; other = null; liveOf = null; clearTimeout(livePoll); window.rbSyncTheme();
    if (ownState) ({ activeTab, statsYear, statsGroup, showAllRead } = ownState);
    document.body.classList.remove('rb-viewing-other');
    $('rbProfile').classList.remove('is-other');
    if (!me) $('rbProfile').hidden = true;
    if (goBack) document.querySelector(`.app-nav-item[data-view="${otherFrom === 'about' ? 'feed' : otherFrom}"]`)?.click();
    else renderProfile();
  }
  // Link de perfil aberto direto (ou recarregado) e os botões voltar e avançar do navegador.
  window.rbOpenFromUrl = () => { const h = handleInUrl(); if (h) window.rbOpenProfileOf(h); else window.rbSyncUrl(); };
  addEventListener('popstate', () => {
    const h = handleInUrl(); openSeq++; routing = false;
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); // janelas abertas são da página que ficou para trás
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); // e as janelas do Estúdio (app-1)
    if (h && (other || me)?.handle === h && document.body.dataset.view === 'about') return;
    popping = true;
    try {
      if (!h) { if (other) closeOther(false); window.rbOpenPageInUrl(); window.rbSyncUrl(); }
      else if (h === me?.handle) { if (other) closeOther(false); openProfile(); }
      else window.rbOpenProfileOf(h);
    } finally { popping = false; }
  });
  // Tocar em qualquer item do menu sai do perfil da outra pessoa (o Perfil volta a ser o seu).
  document.addEventListener('click', e => {
    const to = !opening && e.target.closest('.app-nav-item[data-view], .mtb-btn[data-view]')?.dataset.view; if (!to) return;
    if (other) closeOther(false);
    else if (to === 'about' && document.body.dataset.view === 'about') refreshMine();
  }, true);
  // Tocar no Perfil já estando no seu: busca tudo de novo na conta, com a mesma bolinha do Feed.
  let refreshing = false;
  async function refreshMine() {
    if (!me || !booted || refreshing) return;
    if (stale || pending().length) return tryFlush(); // sem internet, ou com leitura por enviar: o envio já recarrega tudo no fim
    refreshing = true;
    const spin = $('viewAbout').querySelector('.rbp-spin') || document.createElement('div');
    if (!spin.isConnected) { spin.className = 'rbp-spin'; spin.append(document.querySelector('.rbf-spin').cloneNode(true)); $('rbProfile').before(spin); spin.offsetHeight; }
    spin.classList.add('is-busy'); window.rbPeopleStale(); preloadPeople(me.handle);
    const user = fetch('/api/me', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : {})).then(d => { if (d.user) me = window.rbMe = d.user; }).catch(() => {});
    await Promise.all([user, loadBookEdits(), loadLibrary(), loadReviews(), window.rbShelvesCall?.().catch(() => {}), new Promise(r => setTimeout(r, 700))]);
    spin.classList.remove('is-busy'); refreshing = false; if (!other) renderProfile();
  }
  const refreshMyCounts = window.rbRefreshCounts = () => me?.handle && fetch(`/api/follows?handle=${encodeURIComponent(me.handle)}`, { credentials: 'same-origin' })
    .then(r => r.ok ? r.json() : null).then(d => { if (d?.user) { myCounts = d.user; if (!other) renderProfile(); } }).catch(() => {});
  const PERSON_AV = p => p.avatar ? `<img class="rbf-av sm" src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">` : `<span class="rbf-av sm" style="background:var(--accent)" aria-hidden="true">${esc((p.name || '?')[0].toUpperCase())}</span>`;
  // Lista de seguidores / seguindo: seguir, deixar de seguir, bloquear.
  // Buscar pessoas pelo @ (lupa do topo): abre o perfil ou segue direto daqui.
  function openFindPeople() {
    if (!me) return;
    let people = [], timer, seq = 0, shown = '';
    const note = t => `<p class="rbp-hint" style="text-align:center;padding:22px 0">${t}</p>`, START = note('Digite o @ de quem você quer encontrar.');
    const LOADING = '<div class="rbp-ppl-row rbp-skel" role="status" aria-label="Buscando…"><i></i><span><i></i><i></i></span></div>';
    openDialog('Buscar pessoas', `<div class="rbp-ppl">
      <div class="rbp-dlg-head"><h3>Buscar pessoas</h3>${X_BTN}</div>
      <label class="rbp-input rbp-find"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input type="search" placeholder="@usuario ou nome" aria-label="Buscar pessoa pelo @ ou nome" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <div class="rbp-ppl-list" data-list aria-live="polite">${START}</div></div>`, d => {
      const box = d.querySelector('[data-list]'), input = d.querySelector('input');
      const show = html => { if (html !== shown) box.innerHTML = shown = html; }; // quem já está na tela não pisca
      const draw = (empty = note('Usuário não encontrado.')) => {
        show(people.length ? people.map((p, i) => `<div class="rbp-ppl-row" data-i="${i}">
            <button type="button" class="rbp-ppl-who" data-open>${PERSON_AV(p)}<span><b>${esc(p.name || '')}</b><small>@${esc(p.handle || '')}</small></span></button>
            ${p.me ? '' : `<button type="button" class="rbp-chipbtn${asked(p) ? '' : ' on'}" data-fol>${followLabel(p)}</button>`}</div>`).join('') : empty);
      };
      input.addEventListener('input', () => {
        clearTimeout(timer); const my = ++seq, q = input.value.trim().replace(/^@/, '').toLowerCase();
        if (q.length < 2) { people = []; return show(START); }
        // Quem já apareceu e ainda combina com o texto fica; se não sobrar ninguém, mostra o carregamento até a resposta.
        people = people.filter(p => p.handle.includes(q) || (p.name || '').toLowerCase().includes(q)); draw(LOADING);
        timer = setTimeout(async () => {
          const ctrl = new AbortController(), late = setTimeout(() => ctrl.abort(), 8000); // demorou demais: "não encontrado"
          let empty;
          try {
            const r = await fetch(`/api/social?list=search&q=${encodeURIComponent(q)}`, { credentials: 'same-origin', signal: ctrl.signal });
            if (!r.ok) throw new Error(r.status);
            const j = await r.json(); if (my === seq) people = j.people;
          } catch { if (!ctrl.signal.aborted) empty = note('Não foi possível buscar. Verifique a internet e tente de novo.'); }
          clearTimeout(late);
          if (my === seq) draw(empty);
        }, 300);
      });
      d.addEventListener('click', async e => {
        const row = e.target.closest('[data-i]'); if (!row) return;
        const p = people[+row.dataset.i];
        if (e.target.closest('[data-open]')) { d.close(); return window.rbOpenProfileOf(p.handle, p); }
        if (e.target.closest('[data-fol]')) {
          const u = window.rbFollow && await window.rbFollow(p.handle, !asked(p));
          if (u) { Object.assign(p, { followed: u.followed, requested: u.requested }); if (people.includes(p)) draw(); refreshMyCounts(); }
        }
      });
      setTimeout(() => input.focus(), 50);
    });
  }
  document.querySelectorAll('[data-find-people]').forEach(b => b.addEventListener('click', openFindPeople));

  // Seguidores e seguindo: as duas listas vêm junto com o perfil e ficam guardadas; tocar só mostra.
  const TABS = ['followers', 'following'], FRESH = 20000, pplBox = new Map(); // "lista @" -> {people, at, run}
  const pplOf = (handle, tab) => { const k = `${tab} ${handle}`; return pplBox.get(k) || pplBox.set(k, { people: null, at: 0, run: null }).get(k); };
  window.rbPeopleStale = () => pplBox.forEach(x => { x.at = 0; }); // seguiu, deixou de seguir ou bloqueou: atualiza na próxima vez que abrir
  function loadPeople(handle, tab) {
    const x = pplOf(handle, tab);
    if (x.run || Date.now() - x.at < FRESH) return x.run || Promise.resolve(false);
    const at = x.at = Date.now(), ctrl = new AbortController(), late = setTimeout(() => ctrl.abort(), 12000);
    return x.run = fetch(`/api/social?list=${tab}&handle=${encodeURIComponent(handle)}`, { credentials: 'same-origin', signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(r))).then(j => {
        const same = JSON.stringify(j.people) === JSON.stringify(x.people); x.people = j.people || [];
        x.people.slice(0, 12).forEach(p => { if (p.avatar) Object.assign(new Image(), { referrerPolicy: 'no-referrer', src: p.avatar }); }); // as fotos que aparecem primeiro
        return !same;
      }).catch(() => { if (x.at === at) x.at = 0; return !x.people; }).finally(() => { clearTimeout(late); x.run = null; });
  }
  const preloadPeople = handle => { if (me && handle) TABS.forEach(t => loadPeople(handle, t)); };
  function openPeople(handle, list) {
    const mine = handle === me?.handle, count = t => (mine ? myCounts : other)?.[t] ?? 3;
    openDialog('Seguidores e seguindo', `<div class="rbp-ppl">
      <div class="rbp-dlg-head"><h3>${mine ? 'Suas conexões' : `@${esc(handle)}`}</h3>${X_BTN}</div>
      <div class="rbp-seg rbp-ppl-tabs" role="tablist"><button type="button" role="tab" data-t="followers">Seguidores</button><button type="button" role="tab" data-t="following">Seguindo</button></div>
      <div class="rbp-ppl-win"><div class="rbp-ppl-track">${TABS.map(t => `<div class="rbp-ppl-list" role="tabpanel" data-list="${t}" aria-label="${t === 'followers' ? 'Seguidores' : 'Seguindo'}"></div>`).join('')}</div></div></div>`, d => {
      const wrap = d.querySelector('.rbp-ppl');
      const show = tab => {
        wrap.classList.toggle('is-2', tab === 'following');
        d.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
        d.querySelectorAll('[data-list]').forEach(b => { b.inert = b.dataset.list !== tab; });
      };
      const draw = tab => {
        const { people, run } = pplOf(handle, tab), box = d.querySelector(`[data-list="${tab}"]`);
        box.innerHTML = people?.length ? people.map((p, i) => `<div class="rbp-ppl-row" data-i="${i}">
            <button type="button" class="rbp-ppl-who" data-open>${PERSON_AV(p)}<span><b>${esc(p.name || '')}</b><small>@${esc(p.handle || '')}</small></span></button>
            ${p.me ? '' : `<button type="button" class="rbp-chipbtn${asked(p) ? '' : ' on'}" data-fol>${followLabel(p)}</button>
            <button type="button" class="rbp-ppl-more" data-blk aria-label="Bloquear @${esc(p.handle)}" title="Bloquear">Bloquear</button>`}</div>`).join('')
          : people ? `<p class="rbp-hint" style="text-align:center;padding:22px 0">${tab === 'followers' ? 'Ninguém segue ainda.' : 'Não segue ninguém ainda.'}</p>`
          : run ? '<div class="rbp-ppl-row rbp-skel" aria-hidden="true"><i></i><span><i></i><i></i></span></div>'.repeat(Math.min(6, Math.max(1, count(tab))))
          : '<div style="text-align:center;padding:22px 0"><p class="rbp-hint">Não foi possível carregar esta lista.</p><button type="button" class="rbp-chipbtn" data-again style="margin-top:12px">Tentar de novo</button></div>';
      };
      const load = tab => { const p = loadPeople(handle, tab); draw(tab); p.then(changed => { if (changed && d.isConnected) draw(tab); }); };
      show(list); TABS.forEach(load);
      const both = (p, change) => TABS.forEach(t => { const x = pplOf(handle, t); if (x.people?.some(q => q.handle === p.handle)) { change(x); draw(t); } }); // a mesma pessoa pode estar nas duas
      d.addEventListener('click', async e => {
        const t = e.target.closest('[data-t]'); if (t) return show(t.dataset.t);
        const box = e.target.closest('[data-list]'); if (!box) return;
        if (e.target.closest('[data-again]')) return load(box.dataset.list);
        const row = e.target.closest('[data-i]'); if (!row) return;
        const p = pplOf(handle, box.dataset.list).people[+row.dataset.i];
        if (e.target.closest('[data-open]')) { d.close(); return window.rbOpenProfileOf(p.handle, p); }
        if (e.target.closest('[data-fol]')) {
          const u = window.rbFollow && await window.rbFollow(p.handle, !asked(p));
          if (u) { both(p, x => x.people.forEach(q => { if (q.handle === p.handle) Object.assign(q, { followed: u.followed, requested: u.requested }); })); refreshMyCounts(); }
        }
        if (e.target.closest('[data-blk]') && await blockUser(p.handle, true)) both(p, x => { x.people = x.people.filter(q => q.handle !== p.handle); });
      });
    });
  }
  async function blockUser(handle, on) {
    if (on && !await window.rbPopup({ title: `Bloquear @${handle}?`, text: 'Vocês deixam de se seguir, e essa pessoa não vai mais ver seu perfil nem seus posts. Você pode desbloquear depois em Configurações.', ok: 'Bloquear', cancel: 'Cancelar' })) return false;
    try {
      await api('/api/social', { handle, block: on }); window.rbPeopleStale();
      if (on && other?.handle === handle) closeOther(true);
      refreshMyCounts(); window.rbReloadFeed && window.rbReloadFeed();
      return true;
    } catch (ex) { oops(ex.message); return false; }
  }
  function openBlocked() {
    let people = [];
    openDialog('Bloqueados', `<div class="rbp-ppl">
      <div class="rbp-dlg-head"><h3>Bloqueados</h3>${X_BTN}</div>
      <p class="rbp-hint">Quem está aqui não vê seu perfil nem seus posts, e você não vê os dessa pessoa.</p>
      <div class="rbp-ppl-list" data-list><p class="rbp-hint">Carregando…</p></div></div>`, d => {
      const box = d.querySelector('[data-list]');
      const draw = () => { box.innerHTML = people.length ? people.map((p, i) => `<div class="rbp-ppl-row" data-i="${i}">
          <span class="rbp-ppl-who">${PERSON_AV(p)}<span><b>${esc(p.name || '')}</b><small>@${esc(p.handle || '')}</small></span></span>
          <button type="button" class="rbp-chipbtn" data-unb>Desbloquear</button></div>`).join('')
        : '<p class="rbp-hint" style="text-align:center;padding:22px 0">Você não bloqueou ninguém.</p>'; };
      fetch('/api/social?list=blocked', { credentials: 'same-origin' }).then(r => r.json()).then(j => { people = j.people || []; draw(); });
      d.addEventListener('click', async e => {
        const row = e.target.closest('[data-i]'); if (!row || !e.target.closest('[data-unb]')) return;
        const p = people[+row.dataset.i];
        if (await blockUser(p.handle, false)) { people = people.filter(x => x !== p); draw(); }
      });
    });
  }
  // Três pontinhos do perfil: no seu, configurações e editar; no de outra pessoa, compartilhar e bloquear. Fechar ao tocar fora ou no Esc: mesma regra do .rbf-menu do feed.
  function toggleProfileMenu(btn) {
    const open = btn.parentElement.querySelector('.rbf-menu');
    if (open) return open.remove();
    const m = document.createElement('div'); m.className = 'rbf-menu'; m.setAttribute('role', 'menu');
    const item = (action, label) => `<button type="button" role="menuitem" data-rbp-action="${action}">${label}</button>`;
    m.innerHTML = other ? item('share', 'Compartilhar perfil') + (me ? item('block', 'Bloquear') : '') : item('edit-profile', 'Editar perfil') + item('settings', 'Configurações');
    m.addEventListener('click', () => m.remove());
    btn.parentElement.appendChild(m); m.querySelector('button').focus();
  }
  function askUnfollow() {
    openDialog('Deixar de seguir', `<div class="rbp-ask-un"><h3>Deixar de seguir @${esc(other.handle)}?</h3>
      <p class="rbp-hint">Os posts dessa pessoa saem da sua aba Seguindo.${other.private ? ' Como o perfil é privado, para voltar a seguir você vai precisar pedir de novo.' : ''}</p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="button" class="gf-pill" data-un>Deixar de seguir</button></div></div>`, d => {
      d.querySelector('[data-un]').addEventListener('click', () => { d.close(); toggleFollow(); });
    });
  }
  // Sem conta: o botão é o mesmo, e o toque abre o convite para entrar. Depois do login, volta a este perfil já seguindo (boot).
  function askLogin() {
    if (loginBtn.hidden) return window.rbPopup({ title: 'Atualize o aplicativo', text: 'Esta versão ainda não entra com o Google.' });
    openDialog('Entrar para seguir', `<div class="rbp-ask-un"><h3>Entre para seguir @${esc(other.handle)}</h3>
      <p class="rbp-hint">Você entra com a sua conta do Google e volta direto para este perfil.</p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Agora não</button><a class="gf-pill" href="/api/auth/login" data-login>Entrar com Google</a></div></div>`, d => {
      const h = other.handle; d.querySelector('[data-login]').addEventListener('click', () => sessionStorage.setItem('rb_after_follow', h));
    });
  }
  async function toggleFollow() {
    if (!me && !document.body.classList.contains('is-member')) return askLogin();
    const was = other.handle, u = window.rbFollow && await window.rbFollow(was, !asked(other));
    if (!u || other?.handle !== was) return;
    if (u.private && u.followed !== other.followed) return window.rbOpenProfileOf(was); // o que dá para ver mudou
    const changed = u.followed !== other.followed;
    Object.assign(other, { followed: u.followed, requested: u.requested, private: u.private, followers: u.followers }); renderProfile();
    if (!changed) return; // seguir abre as datas de leitura, deixar de seguir fecha
    const lib = await fetch(`/api/library?handle=${encodeURIComponent(was)}`, { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).catch(() => null);
    if (lib && other?.handle === was) { other.books = lib.books; renderProfile(); }
  }

  window.rbOpenDialog = openDialog;
  window.rbRegisterReading = b => openRegisterReading(b); // as duas devolvem a janela, para o Clube saber quando ela fechou
  window.rbOpenPages = b => openPagesDialog(b);
  window.rbReviewOf = b => { if (me && !reviews && !reviewsError) loadReviews(); return reviews?.get(bookKey(b))?.body || ''; };
  window.rbOpenReview = b => openReviewDialog(b, reviews?.get(bookKey(b)) || null);

  $('rbProfile').addEventListener('click', e => {
    const tab = e.target.closest('[data-rbp-tab]');
    if (tab) {
      statStart.clear(); activeTab = tab.dataset.rbpTab; return renderProfile();
    }
    const action = e.target.closest('[data-rbp-action]')?.dataset.rbpAction;
    sagaHere = sagaBookOut.get(e.target.closest('.rbp-saga [data-sout]')?.dataset.sout) || null;
    if (action === 'owned-book') { const b = ownedList[Number(e.target.closest('[data-i]').dataset.i)]; return b && openOwnedBook(b); }
    if (action === 'ab-book') { const b = abandonedList[Number(e.target.closest('[data-i]').dataset.i)]; return b && openAbandonedBook(b); }
    if (action === 'saga-share') return shareSaga(sagaShares.get(e.target.closest('[data-saga]').dataset.saga));
    if (action === 'saga-vol') { const v = lockedVols.get(e.target.closest('[data-vol]').dataset.vol); return v && openOtherBook(v); } // volume ainda não lido: detalhes e Quero ler
    if (action === 'saga-name') return openSagaName(sagaAdd.get(e.target.closest('[data-saga]').dataset.saga));
    if (action === 'saga-create') return openSagaCreate();
    if (action === 'saga-add') return openSagaAdd(sagaAdd.get(e.target.closest('[data-saga]').dataset.saga));
    if (action === 'creator') return openCreator(other || me);
    if (action === 'goal') return window.rbGoals.open(other, notAbandoned(other ? other.books : myBooks()));
    if (other) { // perfil de outra pessoa: só ver, seguir e guardar livros em Quero ler
      if (action === 'back') return history.state?.rbProfile ? history.back() : closeOther(true);
      if (action === 'follow') return other.followed ? askUnfollow() : toggleFollow();
      if (action === 'story') return window.rbOpenStoryOf(other, notAbandoned(other.books).filter(b => b.status === 'reading'), other.dayPages, other.stories);
      if (action === 'menu') return toggleProfileMenu(e.target.closest('[data-rbp-action]'));
      if (action === 'people') return me ? openPeople(other.handle, e.target.closest('[data-list]').dataset.list) : null;
      if (action === 'block') return blockUser(other.handle, true);
      if (action === 'share') return shareProfile();
      if (action === 'read-view') { readView = e.target.closest('[data-v]').dataset.v; showAllRead = false; return renderProfile(); }
      if (action === 'more') { showAllRead = !showAllRead; return renderProfile(); }
      if (action === 'stats-year') { statsYear = e.target.closest('[data-year]').dataset.year; statStart.clear(); return renderProfile(); }
      if (action === 'stats-group') { statsGroup = e.target.closest('[data-v]').dataset.v; return renderProfile(); }
      if (action === 'shelf-view') { shelfView = e.target.closest('[data-v]').dataset.v; return renderProfile(); }
      if (action === 'saga-more') return sagaMore(e);
    if (action === 'saga-filter') { sagaFilter = e.target.closest('[data-saga]').dataset.saga; return renderProfile(); }
      const b = shelfByKey.get(e.target.closest('[data-key]')?.dataset.key);
      if (b) openOtherBook(b);
      return;
    }
    if (action === 'mine-add') openAddOwned();
    if (action === 'story') window.rbOpenMyStory();
    if (action === 'logout') logout();
    if (action === 'read-view') { readView = e.target.closest('[data-v]').dataset.v; showAllRead = false; renderProfile(); }
    if (action === 'more') { showAllRead = !showAllRead; renderProfile(); }
    if (GUIDE_DO[action]) GUIDE_DO[action]();
    if (action === 'reload-reviews') { reviewsError = false; renderProfile(); }
    if (action === 'menu') toggleProfileMenu(e.target.closest('[data-rbp-action]'));
    if (action === 'settings') openSettings();
    if (action === 'people') openPeople(me.handle, e.target.closest('[data-list]').dataset.list);
    if (action === 'share') shareProfile();
    if (action === 'stats-year') { statsYear = e.target.closest('[data-year]').dataset.year; statStart.clear(); renderProfile(); }
    if (action === 'stats-group') { statsGroup = e.target.closest('[data-v]').dataset.v; renderProfile(); }
    if (action === 'shelf-view') { shelfView = e.target.closest('[data-v]').dataset.v; renderProfile(); }
    if (action === 'saga-more') return sagaMore(e);
    if (action === 'saga-filter') { sagaFilter = e.target.closest('[data-saga]').dataset.saga; renderProfile(); }
    if (action === 'edit-profile') openEditProfile();
    if (action === 'pick-handle') openPickHandle();
    const key = e.target.closest('[data-key]')?.dataset.key;
    if (action === 'review' && shelfByKey.has(key)) openReviewDialog(shelfByKey.get(key), null);
    if (action === 'quick-rate' && (shelfByKey.has(key) || reviews?.has(key))) quickRate(shelfByKey.get(key) || reviews.get(key), tapRate(e, e.target.closest('[data-n]')), e.target.closest('.rbp-qstars'));
    if (action === 'pages' && shelfByKey.has(key)) openPagesDialog(shelfByKey.get(key));
    if (action === 'focus' && shelfByKey.has(key)) openFocus(shelfByKey.get(key));
    if (action === 'book' && shelfByKey.has(key)) openBookInfo(shelfByKey.get(key));
    if (!action && e.target.closest('.rbp-reading, .rbp-top3 .rbp-shelf-btn') && shelfByKey.has(key)) openBookInfo(shelfByKey.get(key));
    if (action === 'edit' && reviews?.has(key)) {
      const r = reviews.get(key);
      openReviewDialog(shelfByKey.get(key) || { title: r.title, author: r.author, coverUrl: r.coverUrl }, r);
    }
    if (action === 'delete' && reviews?.has(key)) window.rbPopup({ title: 'Apagar esta resenha?', text: 'Não dá para desfazer.', ok: 'Apagar', cancel: 'Cancelar' }).then(yes => {
      if (yes) fetch(`/api/reviews?key=${encodeURIComponent(key)}`, { method: 'DELETE', credentials: 'same-origin' })
        .then(r => { if (!r.ok) throw new Error(r.status); reviews.delete(key); renderProfile(); })
        .catch(() => oops('Não foi possível apagar. Tente de novo.'));
    });
  });

  boot();
})();
