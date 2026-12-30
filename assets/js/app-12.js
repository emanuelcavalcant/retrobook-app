// Metas de leitura: o cartão no Menu, a página Metas e a linha no perfil. O servidor guarda as metas (functions/api/goals.js); o quanto já foi feito sai dos livros e dos dias já registrados.
(() => {
  const root = document.getElementById('goalsRoot'), card = document.getElementById('menuGoals');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])), nf = n => Number(n).toLocaleString('pt-BR');
  const dia = d => d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), hoje = () => dia(new Date()), anoReal = () => Number(hoje().slice(0, 4)), anoAtual = () => Math.max(2027, anoReal()); // as metas começam em 2027 (goalYear, em functions/api/goals.js)
  let metas = null, ano = 0, terras = null, terrasDe = ''; // metas: null até a conta responder. terras: {autor: país}
  const icone = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const X = icone('M6 6l12 12M18 6L6 18'), LIXO = icone('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5'), MANDA = icone('M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6');

  // Livros diferentes terminados no ano, do primeiro ao último. A mesma conta de readIn, em functions/api/goals.js.
  const lidosEm = (books, y) => { const de = new Map(window.rbReadings(books).filter(r => r.year === y).map(r => [r.of || r, r])); return window.rbByRecent([...de.values()]).reverse(); };
  const meus = () => window.rbMyBooks?.() || [];
  const doAno = y => (metas || []).filter(g => g.kind === 'ano' && g.year === y).sort((a, b) => b.n - a.n);
  const anel = (p, t, g, txt) => { const r = (t - g) / 2, c = 2 * Math.PI * r, k = Math.min(1, p || 0); return `<span class="mt-roda" aria-hidden="true"><svg class="mt-anel" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}"><circle cx="${t / 2}" cy="${t / 2}" r="${r}" stroke-width="${g}"/>${k ? `<circle class="v" cx="${t / 2}" cy="${t / 2}" r="${r}" stroke-width="${g}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - k)}"/>` : ''}</svg><b>${txt}</b></span>`; };
  const letra = b => esc([...String(b.title || '?')][0].toUpperCase()); // livro sem capa: a primeira letra no lugar
  const capa = b => b.coverUrl ? `<img src="${esc(window.rbThumb(b.coverUrl))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(this.dataset.l)" data-l="${letra(b)}">` : letra(b);
  // Um lugar por livro da meta: os lidos com a capa, o resto vazio. Meta grande demais fica só com o número.
  const vagas = (lidos, n) => n > 60 ? '' : `<div class="mt-vagas" style="--n:${n > 24 ? 10 : 8}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${lidos[i] ? ' class="on"' : ''}>${lidos[i] ? capa(lidos[i]) : ''}</i>`).join('')}</div>`;
  const falta = (tem, n) => tem >= n ? 'Meta batida!' : n - tem === 1 ? 'Falta 1 livro' : `Faltam ${nf(n - tem)} livros`;
  const deLivros = n => n === 1 ? 'de 1 livro' : `de ${nf(n)} livros`;
  const leu = y => { const n = lidosEm(meus(), y).length; return n ? `Em ${y} você leu ${n === 1 ? '1 livro' : `${nf(n)} livros`}.` : ''; };

  // ---------- As menores ----------
  const novosEm = (y, de) => { const v = new Set(), n = new Set(); window.rbReadings(meus()).forEach(r => { const k = de(r); if (k) (r.year === y ? n : v).add(k); }); return [...n].filter(k => !v.has(k)).length; };
  const semana = () => { const s = new Set(window.rbReadingLog().days), seg = new Date(`${hoje()}T12:00`); seg.setDate(seg.getDate() - (seg.getDay() + 6) % 7); return Array.from({ length: 7 }, (_, i) => { const d = new Date(seg); d.setDate(seg.getDate() + i); return s.has(d.toLocaleDateString('sv-SE')); }).filter(Boolean).length; };
  const TIPOS = {
    paginas: { nome: 'Páginas por dia', dica: 'Zera à meia-noite', q: () => 'Quantas páginas por dia?', n: 20, passo: 5, max: 2000, t: g => g.n === 1 ? 'Ler 1 página por dia' : `Ler ${nf(g.n)} páginas por dia`, feito: () => window.rbReadingLog().dayPages[hoje()] || 0, f: x => !x ? 'Feita hoje' : x === 1 ? 'Falta 1 página hoje' : `Faltam ${nf(x)} páginas hoje` },
    dias: { nome: 'Dias de leitura na semana', dica: 'De segunda a domingo', q: () => 'Quantos dias na semana?', n: 5, passo: 1, max: 7, t: g => g.n === 1 ? 'Ler 1 dia na semana' : `Ler ${g.n} dias na semana`, feito: semana, f: (x, g) => !x ? 'Feita nesta semana' : `${g.n - x} de ${g.n} dias nesta semana` },
    saga: { nome: 'Terminar uma saga', dica: 'Você escolhe entre as suas', t: g => `Terminar ${g.title}`, feito: g => { const s = sagas().find(s => s.ref === g.ref || s.name === g.title); if (s) g.n = s.total; return s ? s.done : 0; }, f: (x, g) => !x ? 'Saga completa' : `${g.n - x} de ${g.n} livros lidos` },
    paises: { nome: 'Conhecer países novos', dica: 'Conta pelo país do autor', q: () => `Quantos países novos em ${anoAtual()}?`, n: 5, passo: 1, max: 193, t: g => g.n === 1 ? `Conhecer 1 país novo em ${g.year}` : `Conhecer ${g.n} países novos em ${g.year}`, feito: g => { buscaTerras(); return terras ? novosEm(g.year, r => terras[window.rbAuthorOf(r)]) : 0; }, f: (x, g) => !x ? 'Meta batida!' : g.n === 1 ? 'Falta 1 país' : `${g.n - x} de ${g.n} países` },
    generos: { nome: 'Ler gêneros novos', dica: 'Os que você ainda não leu', q: () => `Quantos gêneros novos em ${anoAtual()}?`, n: 3, passo: 1, max: 100, t: g => g.n === 1 ? `Ler 1 gênero novo em ${g.year}` : `Ler ${g.n} gêneros novos em ${g.year}`, feito: g => novosEm(g.year, r => String(r.genre || '').trim().toLowerCase()), f: (x, g) => !x ? 'Meta batida!' : g.n === 1 ? 'Falta 1 gênero' : `${g.n - x} de ${g.n} gêneros` },
  };
  const sagas = () => window.rbMySagas?.(paint) || [];
  function buscaTerras() {
    const nomes = [...new Set(meus().map(b => window.rbAuthorOf(b)).filter(Boolean))], k = nomes.join('|'); if (!nomes.length || k === terrasDe) return; terrasDe = k;
    window.rbAuthorLands(nomes, () => document.body.dataset.view === 'goals').then(m => { terras = m; paint(); }).catch(() => { terrasDe = ''; });
  }
  const diaADia = () => (metas || []).filter(g => g.kind !== 'ano' && (!g.year || g.year === anoAtual()));

  // ---------- Página ----------
  const topo = `<div class="cb-topo"><button type="button" data-back aria-label="Voltar para o Menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h1 tabindex="-1">Metas</h1></div>`;
  function anos() { const a = anoAtual(), l = new Set([a, ...(metas || []).filter(g => g.kind === 'ano' && g.year >= 2027).map(g => g.year)]); if (hoje().slice(5, 7) === '12') l.add(anoReal() + 1); return [...l].sort().slice(-3); }
  function html() {
    const l = anos(), a = anoAtual(); if (!l.includes(ano)) ano = a;
    const g = doAno(ano), lidos = lidosEm(meus(), ano), tem = lidos.length, m = g[0], pequenas = ano === a ? diaADia() : [];
    return `${topo}${l.length > 1 ? `<div class="mt-anos" style="--q:${l.length};--i:${l.indexOf(ano)}">${l.map(y => `<button type="button" data-ano="${y}" aria-pressed="${y === ano}">${y}</button>`).join('')}</div>` : ''}
      ${m ? `<div class="mt-ano"><h2>${META} ${ano}</h2><button type="button" class="mt-tira" data-tira="${m.id}" aria-label="Excluir a meta de ${m.n} livros">${LIXO}</button><button type="button" class="mt-tira is-manda" data-manda aria-label="Compartilhar">${MANDA}</button><p class="mt-num"><b>${nf(tem)}</b> <span>${deLivros(m.n)}</span></p>${vagas(lidos, m.n)}<p>${ano > anoReal() ? 'Começa em 1º de janeiro' : falta(tem, m.n)}</p></div>
        ${g.length > 1 ? `<div class="mt-lista">${g.slice(1).map(x => `<div class="mt-item">${anel(tem / x.n, 48, 5, nf(tem))}<span><b>${x.n === 1 ? `Ler 1 livro em ${ano}` : `Ler ${nf(x.n)} livros em ${ano}`}</b><small>${ano > anoReal() ? 'Começa em 1º de janeiro' : falta(tem, x.n)}</small></span><button type="button" class="mt-lixo" data-tira="${x.id}" aria-label="Excluir a meta de ${x.n} livros">${LIXO}</button></div>`).join('')}</div>` : ''}
        ${ano >= a ? `<button type="button" class="mt-mais" data-ano-novo>Criar uma meta maior</button><label class="mt-chave"><span><b>Mostrar no meu perfil</b><small>Desligada, só você vê a meta</small></span><input type="checkbox" data-mostra ${m.hidden ? '' : 'checked'}></label>` : ''}`
        : `<div class="mt-ano"><h2>${META} ${ano}</h2><p class="mt-pergunta">Quantos livros você quer ler em ${ano}?</p><p>${ano > anoReal() ? 'Começa em 1º de janeiro' : leu(ano)}</p><button type="button" class="mt-bt" data-ano-novo>Escolher minha meta</button></div>`}
      ${ano === a ? `<h2 class="mt-sub">No dia a dia</h2>${pequenas.length ? `<div class="mt-lista">${pequenas.map(x => { const t = TIPOS[x.kind], f = t.feito(x); return `<button type="button" class="mt-item" data-meta="${x.id}">${anel(f / x.n, 48, 5, nf(f))}<span><b>${esc(t.t(x))}</b><small>${t.f(Math.max(0, x.n - f), x)}</small></span></button>`; }).join('')}</div>` : ''}
        <button type="button" class="mt-mais" data-outra>Criar outra meta</button><p class="mt-dica">Estas só você vê. No perfil aparece apenas a meta do ano.</p>` : ''}`;
  }
  let feito = '', feitoCartao = '';
  function paint() {
    if (!metas || !window.rbMe) return;
    const a = anoAtual(), m = doAno(a)[0], tem = m ? lidosEm(meus(), a).length : 0;
    const c = `<span><strong>Metas</strong><small>${m ? `${nf(tem)} ${deLivros(m.n)} em ${a}` : `Quantos livros você quer ler em ${a}?`}</small></span>${anel(m ? tem / m.n : 0, 72, 8, m ? nf(tem) : icone('M12 5v14M5 12h14'))}`;
    if (c !== feitoCartao) card.innerHTML = feitoCartao = c;
    if (document.body.dataset.view !== 'goals') return;
    const h = html(); if (h === feito) return;
    const antes = root.querySelector('.mt-anos')?.style.getPropertyValue('--i'), foco = root.contains(document.activeElement) && document.activeElement.dataset.ano;
    root.innerHTML = feito = h;
    const s = root.querySelector('.mt-anos'); if (s && antes !== undefined && antes !== '') { const i = s.style.getPropertyValue('--i'); s.style.setProperty('--i', antes); s.offsetWidth; s.style.setProperty('--i', i); } // a pílula desliza do ano anterior
    if (foco) root.querySelector(`[data-ano="${ano}"]`)?.focus({ preventScroll: true });
  }

  // ---------- Story da meta do ano: junta os dados uma vez e o app-15.js desenha os 4 designs ----------
  async function mandar(y) {
    const n = doAno(y)[0].n, lidos = lidosEm(meus(), y), tem = lidos.length, vazia = y > anoReal() && !tem, t = s => window.rbT ? window.rbT(s) : s, meta = `Minha meta de ${y}`;
    const i = document.createElement('i'); i.style.cssText = 'display:none;color:var(--t);background:var(--c)'; root.append(i); const { backgroundColor: C, color: T } = getComputedStyle(i); i.remove();
    let dados; const junta = async () => { const url = b => b.coverUrl && (n > 12 ? window.rbThumb(b.coverUrl) : b.coverUrl);
      const [eu, ...capas] = await Promise.all([window.rbStoryKit.eu(), ...(n > 120 ? [] : lidos.slice(0, n)).map(b => Promise.resolve(window.rbLoadImage(url(b))).catch(() => null))]);
      return { ...eu, nome: `${eu.nome}\u200b`, n, feitos: tem, ano: y, meta: t(meta), num: nf(vazia ? n : tem), txt: t(vazia ? n === 1 ? 'livro' : 'livros' : deLivros(n)), fim: t(y > anoReal() ? 'Começa em 1º de janeiro' : falta(tem, n)), C, T, lidos: lidos.slice(0, n).map((b, k) => ({ im: capas[k], titulo: `${b.title || '?'}\u200b` })) }; }; // \u200b: o tradutor não mexe no título
    window.rbStoryKit.compartilhar(async k => window.rbMetaStory.desenhar(k, await (dados ||= junta())), `meta-${y}`, meta, n > 120 ? null : window.rbMetaStory.modelos);
  }

  // ---------- Janelas ----------
  const janela = (nome, corpo, arma) => window.rbOpenDialog(nome, `<div class="mt-folha"><div class="mt-folha-topo"><h3>${esc(nome)}</h3><button type="button" class="mt-x" data-close aria-label="Fechar">${X}</button></div>${corpo}<p class="rbp-err" hidden></p></div>`, arma);
  async function envia(d, body, bt) {
    const err = d.querySelector('.rbp-err'); err.hidden = true; if (bt) bt.disabled = true;
    try {
      const r = await fetch('/api/goals', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => { throw new Error('Sem internet agora. Tente de novo quando a conexão voltar.'); }), j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Não foi possível salvar. Tente de novo.');
      metas = j.goals; d.close?.(); paint(); if (body.kind === 'ano') window.rbAwards?.check(); return true;
    } catch (e) { err.textContent = e.message; err.hidden = false; if (bt) bt.disabled = false; return false; }
  }
  const passos = '<div class="mt-passo"><button type="button" data-menos aria-label="Diminuir">−</button><input type="text" inputmode="numeric" maxlength="4" aria-label="Número da meta"><button type="button" data-mais aria-label="Aumentar">+</button></div>';
  function contador(d, n, min, max, passo, ao = () => {}) {
    const i = d.querySelector('.mt-passo input'), menos = d.querySelector('[data-menos]'), mais = d.querySelector('[data-mais]');
    const vai = v => { n = Math.min(max, Math.max(min, v)); i.value = n; menos.disabled = n <= min; mais.disabled = n >= max; ao(n); };
    menos.onclick = () => vai(n % passo ? n - n % passo : n - passo); mais.onclick = () => vai(n - n % passo + passo); i.onchange = () => vai(parseInt(i.value, 10) || min); i.onfocus = () => i.select();
    vai(n); return () => { vai(parseInt(i.value, 10) || min); return n; };
  }
  function criarAno() {
    const a = anoReal(), y = ano, maior = doAno(y)[0]?.n || 0, min = Math.max(maior, lidosEm(meus(), y).length) + 1;
    janela(maior ? `Uma meta maior para ${y}` : `Quantos livros em ${y}?`, `${passos}<p class="mt-dica"><span data-ritmo></span> <span>${y > a ? leu(a) : ''}</span></p><p class="mt-aviso"><b>Depois de criada, a meta do ano não pode ser editada, só excluída.</b> <span>Se quiser ler mais, crie outra meta maior.</span></p><button type="button" class="mt-bt" data-ok>Criar meta</button>`, d => {
      const n = contador(d, maior ? min : Math.max(min, 12), min, 1000, 1, v => { const mes = v / 12; d.querySelector('[data-ritmo]').textContent = y > a ? mes >= 1.95 || mes === 1 ? mes === 1 ? 'Dá 1 livro por mês.' : `Dá uns ${mes.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} livros por mês.` : `Dá um livro a cada ${Math.round(365 / v)} dias.` : ''; });
      d.querySelector('[data-ok]').onclick = e => envia(d, { action: 'add', kind: 'ano', year: y, n: n() }, e.currentTarget);
    });
  }
  const tirar = id => { const g = metas.find(x => x.id === id); if (!g) return;
    janela(g.kind === 'ano' ? g.n === 1 ? 'Excluir a meta de 1 livro?' : `Excluir a meta de ${nf(g.n)} livros?` : 'Excluir esta meta?', '<p class="mt-dica is-esq">Seus livros lidos continuam na estante. Só a meta some.</p><button type="button" class="mt-bt is-perigo" data-ok>Excluir meta</button><button type="button" class="mt-fora" data-close>Cancelar</button>', d => { d.querySelector('[data-ok]').onclick = e => envia(d, { action: 'delete', id }, e.currentTarget); }); };
  function numero(kind, g) { // criar ou mudar uma das menores
    const t = TIPOS[kind];
    janela(t.q(), `${passos}<button type="button" class="mt-bt" data-ok>${g ? 'Salvar meta' : 'Criar meta'}</button>${g ? '<button type="button" class="mt-fora is-perigo" data-del>Excluir meta</button>' : ''}`, d => {
      const n = contador(d, g?.n || t.n, 1, t.max, t.passo);
      d.querySelector('[data-ok]').onclick = e => envia(d, g ? { action: 'edit', id: g.id, n: n() } : { action: 'add', kind, year: anoAtual(), n: n() }, e.currentTarget);
      if (g) d.querySelector('[data-del]').onclick = e => envia(d, { action: 'delete', id: g.id }, e.currentTarget);
    });
  }
  function escolherSaga() {
    const ja = new Set(metas.filter(g => g.kind === 'saga').map(g => g.ref)), l = sagas().filter(s => s.done < s.total && !ja.has(s.ref));
    janela('Qual saga você quer terminar?', l.length ? `<div class="mt-lista is-janela">${l.map((s, i) => `<button type="button" class="mt-item" data-i="${i}"><span><b data-no-i18n>${esc(s.name)}</b><small>${s.done} de ${s.total} livros lidos</small></span></button>`).join('')}</div>` : '<p class="mt-dica is-esq">Nenhuma saga em andamento na sua estante.</p>', d => {
      d.addEventListener('click', e => { const b = e.target.closest('[data-i]'), s = b && l[b.dataset.i]; if (s) envia(d, { action: 'add', kind: 'saga', n: s.total, ref: s.ref, title: s.name }, b); });
    });
  }
  function outra() {
    const ja = new Set(diaADia().map(g => g.kind));
    janela('Que meta você quer?', `<div class="mt-lista is-janela">${Object.entries(TIPOS).filter(([k]) => k === 'saga' || !ja.has(k)).map(([k, t]) => `<button type="button" class="mt-item" data-k="${k}"><span><b>${t.nome}</b><small>${t.dica}</small></span></button>`).join('')}</div>`, d => {
      d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); k === 'saga' ? escolherSaga() : numero(k); });
    });
  }

  card.addEventListener('click', () => { document.querySelector('.app-nav-item[data-view="goals"]').click(); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if ('back' in x) document.querySelector('.app-nav-item[data-view="menu"]').click();
    else if (x.ano) { ano = Number(x.ano); paint(); }
    else if (x.tira) tirar(Number(x.tira));
    else if ('manda' in x) mandar(ano);
    else if ('anoNovo' in x) criarAno();
    else if ('outra' in x) outra();
    else if (x.meta) { const g = metas.find(m => m.id === Number(x.meta)); g.kind === 'saga' ? tirar(g.id) : numero(g.kind, g); }
  });
  root.addEventListener('change', async e => {
    if (!('mostra' in e.target.dataset)) return; const i = e.target, on = i.checked;
    i.disabled = true; const r = await fetch('/api/goals', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'show', year: ano, on }) }).then(r => r.ok ? r.json() : null).catch(() => null);
    i.disabled = false; if (r) { metas = r.goals; feito = ''; paint(); } else { i.checked = !on; window.rbToast?.('Não foi possível salvar. Tente de novo.'); }
  });

  // ---------- Perfil: a linha no quadro dos números e a janela com as capas ----------
  const doPerfil = (other, books) => { const a = anoAtual(), g = other ? other.goal : doAno(a).find(m => !m.hidden); return g && { y: a, n: g.n, lidos: lidosEm(books, g.year) }; };
  const [META, DE] = { en: ['Goal', 'of'], fr: ['Objectif', 'sur'], it: ['Obiettivo', 'su'], ru: ['Цель', 'из'] }[window.rbLang] || ['Meta', 'de']; // curtos demais para o tradutor (i18n.js)
  window.rbGoals = {
    set: l => { if (Array.isArray(l)) { metas = l; paint(); } },
    show: () => { feito = ''; ano = 0; if (metas) paint(); else root.innerHTML = `${topo}<p class="mt-dica">Não foi possível abrir as metas agora. Tente de novo.</p>`; },
    paint,
    line: (other, books) => { const g = doPerfil(other, books); return g ? `<button type="button" class="rbp-goal" data-rbp-action="goal" aria-haspopup="dialog" style="--p:${Math.min(100, g.lidos.length / g.n * 100)}%"><span>${META} ${g.y}</span><i aria-hidden="true"></i><b>${nf(g.lidos.length)} ${DE} ${nf(g.n)}</b></button>` : ''; },
    open: (other, books) => { const g = doPerfil(other, books); if (!g) return;
      janela(other ? `Meta de ${other.name || `@${other.handle}`} em ${g.y}` : `Minha meta de ${g.y}`, `<p class="mt-num"><b>${nf(g.lidos.length)}</b> <span>${deLivros(g.n)}</span></p>${vagas(g.lidos, g.n)}<p class="mt-dica is-esq">${g.y > anoReal() ? 'Começa em 1º de janeiro' : falta(g.lidos.length, g.n)}</p>${window.rbMe && metas ? `<button type="button" class="mt-bt" data-ir>${other ? 'Ver minhas metas' : 'Abrir Metas'}</button>` : ''}`, d => { const b = d.querySelector('[data-ir]'); if (b) b.onclick = () => { d.close(); document.querySelector('.app-nav-item[data-view="goals"]').click(); }; }); },
  };
})();
