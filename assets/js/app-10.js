// Clube do Livro: os seus clubes, o Descobrir e a página de cada clube. As regras são do servidor (functions/api/clubs.js).
(() => {
  const root = document.getElementById('clubRoot');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const HOME = { t: 'home' };
  let at = HOME, seq = 0, data = null, open = null, tab = 'read'; // data: resposta da lista; open: clube aberto {club, people, asks, now, next, past, poll}; tab: aba do clube
  const TABS = [['read', 'Leitura'], ['chat', 'Chat'], ['people', 'Membros'], ['past', 'Histórico']];
  let chat = { id: 0, list: [], more: false }, draft = '', spoil = null, wide = false, board = 'now'; const shown = new Set(); // spoil: página marcada como spoiler (null = sem); shown: spoilers que a pessoa quis ver; wide: ranking aberto; board: ranking da leitura ou geral
  // conversa do clube aberto e o que a pessoa está escrevendo

  async function call(method, url = '', body, route = 'clubs') {
    const image = body instanceof Blob;
    const r = await fetch(`/api/${route}${url}`, { method, credentials: 'same-origin', ...(body && { headers: { 'Content-Type': image ? body.type : 'application/json' }, body: image ? body : JSON.stringify(body) }) }).catch(() => { throw new TypeError('Sem internet agora. Tente de novo quando a conexão voltar.'); });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Não foi possível abrir os clubes agora. Tente de novo.');
    return d;
  }

  const letter = c => esc([...c.name][0].toUpperCase());
  const people = n => `${Number(n).toLocaleString('pt-BR')} ${n === 1 ? 'membro' : 'membros'}`;
  // A tela inicial do Clube é uma aba da barra: sem seta de voltar.
  const top = (title, extra = '') => `<div class="cb-topo">${at.t === 'home' ? '' : `<button type="button" data-back aria-label="Voltar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>`}<h1 tabindex="-1">${esc(title)}</h1>${extra}</div>`;
  const preset = c => c?.banner?.startsWith('preset:') ? ` preset-${esc(c.banner.slice(7))}` : '';
  const card = (c, button, link) => `<article class="rbp-head cb-card${c.joined || !c.id ? ' is-meu' : ''}">${link ? `<button type="button" class="cb-abre" data-open="${c.id}" aria-label="Ver ${esc(c.name)}"></button>` : ''}
    <div class="rbp-banner${preset(c)}">${c.cover && !preset(c) ? `<img ${c.banner === 'img' ? 'class="own" ' : ''}src="${esc(c.cover)}" alt="" referrerpolicy="no-referrer">` : ''}</div>
    <div class="cb-id"><span class="cb-foto" aria-hidden="true">${c.photo ? `<img src="${esc(c.photo)}" alt="">` : letter(c)}</span><div><h2>${esc(c.name)}</h2><p>${c.text || [people(c.members), (link || at.t === 'club') && c.private && 'Privado', c.asks && `${c.asks} ${c.asks === 1 ? 'pedido' : 'pedidos'}`].filter(Boolean).join(' · ')}</p></div>${button}</div></article>`;
  const mini = c => `<span class="cb-mini"><i class="${preset(c)}"${c?.cover && !preset(c) ? ` style="background-image:url('${esc(c.cover)}')"` : ''}></i><b${c?.photo ? ` style="background-image:url('${esc(c.photo)}')"` : ''}>${c && !c.photo ? letter(c) : ''}</b></span>`;
  const join = c => `<button type="button" class="cb-bt${c.asked ? ' is-leve' : ''}" ${c.asked ? 'data-unask' : 'data-join'}="${c.id}">${c.asked ? 'Pedido enviado' : c.private ? 'Pedir para entrar' : 'Participar'}</button>`;
  const dots = (attr, label) => `<button type="button" class="cb-dots" data-dots ${attr} aria-haspopup="menu" aria-label="${esc(label)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>`;
  const person = (p, extra = '') => `<li><button type="button" class="cb-quem" ${p.handle ? `data-person="${esc(p.handle)}"` : 'disabled'}><i aria-hidden="true">${p.avatar ? `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">` : esc([...(p.name || '?')][0].toUpperCase())}</i><span><b>${esc(p.name)}</b><small>${[p.handle && `@${esc(p.handle)}`, p.owner ? 'criador' : p.admin && 'administrador'].filter(Boolean).join(' · ')}</small></span></button>${extra}</li>`;
  const canExpel = p => !p.owner && (open.club.owner || !p.admin); // mesma regra do servidor
  const create = '<button type="button" class="cb-bt" data-create>Criar clube</button>';
  const cover = b => `<span class="cb-capa">${b.cover ? `<img src="${esc(window.rbThumb(b.cover))}" alt="${esc(b.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="rbNoCover(this)">` : `<span class="ph"><b>${esc(b.title)}</b></span>`}</span>`;
  const dayBR = iso => new Date(`${iso}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(iso.slice(0, 4) !== todayIso().slice(0, 4) && { year: 'numeric' }) });
  const todayIso = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const nf = n => Number(n).toLocaleString('pt-BR'), plural = (n, a, b) => `${nf(n)} ${n === 1 ? a : b}`;
  const myCopy = b => (window.rbMyBooks?.() || []).find(x => window.rbBookKey(x) === window.rbBookKey(b)); // o livro na estante da pessoa
  // A sua parte na leitura atual: participar, progresso, ou o resultado. O XP fica só no ranking e na explicação do Perfil.
  const mine = r => {
    if (!r.you) return r.over || !open.club.joined || open.club.missing ? '' : `<div class="cb-parte"><p><b>Leia junto com o clube</b><br>Participe e termine o livro ${r.end ? `até ${dayBR(r.end)}` : 'durante a leitura do clube.'}</p><button type="button" class="cb-bt" data-do="joinReading">Participar da leitura</button></div>`;
    if (r.you.done) return `<div class="cb-parte"><p><b>Você concluiu esta leitura</b>${r.you.place ? `<br>E ficou em ${r.you.place}º lugar no ranking.` : ''}</p></div>`;
    if (r.over) return '<div class="cb-parte"><p><b>Esta leitura acabou</b><br>O que você leu continua no seu perfil.</p></div>';
    const b = myCopy(r.you), pages = b?.pages || 0;
    if (b?.status !== 'reading') return '<div class="cb-parte"><p><b>Você está participando</b><br>Este livro não está mais em Lendo no seu perfil. Volte com ele para Lendo para contar as páginas.</p></div>';
    const cur = Math.min(b.currentPage || 0, pages || Infinity), pct = pages ? Math.round(cur / pages * 100) : 0;
    return `<div class="cb-parte"><div class="cb-linha"><b>Você está participando</b><span>${pct}%</span></div><div class="rbp-bar" role="progressbar" aria-label="Seu progresso" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
      <p>${pages ? window.rbSpotTxt(b, cur, pages) : 'Informe as páginas da sua edição para acompanhar.'}</p><button type="button" class="cb-bt" data-do="progress">Atualizar progresso</button></div>`;
  };
  // Ranking: a leitura (com o progresso de cada um) ou o geral do clube. Fechado, mostra 5 e sempre inclui você.
  const PODIUM = [0, 25, 15, 10]; // % de XP a mais: os mesmos de functions/_conquistas.js
  const BOARDS = [['now', 'Esta leitura'], ['all', 'Geral']];
  const crowd = r => {
    const live = r.people?.length > 0, now = live && board === 'now', all = (now ? r.people : open.ranking) || []; if (!live && !all.length) return '';
    const me = all.findIndex(p => p.me), list = wide ? all : me > 4 ? [...all.slice(0, 4), all[me]] : all.slice(0, 5);
    const tip = !now ? 'Soma os pontos de todas as leituras do clube.' : r.over && !r.settled ? 'A leitura acabou. O pódio sai amanhã.' : r.short ? `O pódio vale XP a partir de 4 participantes. ${r.over ? '' : r.short === 1 ? 'Falta 1.' : `Faltam ${r.short}.`}` : r.over ? '' : 'No fim da leitura, os 3 primeiros que concluírem ganham XP a mais.';
    return `<div class="cb-parte cb-turma"><div class="cb-linha"><h3>${!live ? 'Ranking do clube' : r.over && now ? 'Resultado' : 'Ranking'}</h3><button type="button" class="cb-xp" data-regras>Como funciona?</button></div>
      ${live ? `<div class="cb-abas is-duas" role="group" aria-label="Ranking" style="--i:${now ? 0 : 1}">${BOARDS.map(([v, t]) => `<button type="button" data-board="${v}" aria-pressed="${board === v}">${t}</button>`).join('')}</div>` : ''}
      <ol>${list.map(p => `<li>${p.rank ? `<i class="cb-lugar${p.rank < 4 ? ` l${p.rank}` : ''}" aria-label="${p.rank}º lugar">${p.rank}</i>` : '<i class="cb-lugar" aria-hidden="true">–</i>'}<button type="button" class="cb-rosto" ${p.handle && !p.me ? `data-person="${esc(p.handle)}"` : 'disabled'} aria-label="Ver perfil de ${esc(p.name)}">${face(p)}</button>
      <span><b>${p.me ? 'Você' : esc(p.name)}</b>${p.hidden ? `<small>${p.me ? 'Escondido, fora do ranking' : 'Progresso escondido'}</small>` : !now ? '' : `<span class="cb-prog"><span class="rbp-bar" aria-hidden="true"><i style="width:${p.pct || 0}%"></i></span><small>${p.done ? 'Terminou' : `${p.pct || 0}%`}</small></span>`}</span>${p.points === null ? '' : `<em>${nf(p.points)}<small>${p.points === 1 ? 'ponto' : 'pontos'}</small></em>`}</li>`).join('') || '<li class="cb-vazio">Ninguém pontuou ainda.</li>'}</ol>
      ${tip ? `<p>${tip}</p>` : ''}${all.length > 5 ? `<button type="button" class="cb-xp" data-wide>${wide ? 'Mostrar menos' : `Ver todos (${all.length})`}</button>` : ''}</div>`;
  };
  const rules = () => window.rbOpenDialog('Como funciona o ranking', `<div class="rba-xp"><div class="rba-head"><h3>Como funciona o ranking?</h3>${X}</div>
    <p>Cada leitura do clube tem um ranking. Os pontos valem só aqui, separados do seu XP.</p><h4>O que dá pontos</h4>
    <dl>${[['Cada 1% do livro', 'Até 100 pontos. O número de páginas da sua edição não muda nada', 1], ['Cada dia em que você leu', 'Até 20 dias. Atualize o progresso no dia', 5], ['Concluir o livro', 'Antes de a leitura do clube acabar', 50], ['Votar na enquete', 'A que escolheu o livro da leitura', 10]].map(([a, b, v]) => `<div><dt>${a}<small>${b}</small></dt><dd>+${v}</dd></div>`).join('')}</dl>
    <h4>O pódio ganha XP a mais</h4><dl>${[1, 2, 3].map(n => `<div><dt>${n}º lugar<small>Num livro de 300 páginas: +${nf(700 * PODIUM[n] / 100)} XP</small></dt><dd>+${PODIUM[n]}%</dd></div>`).join('')}</dl>
    <p>A porcentagem é em cima do XP que você ganhou com o livro naquela leitura, já em dobro.</p>
    <h4>Bom saber</h4><ul><li>O pódio sai no dia seguinte ao fim da leitura, só para quem concluiu o livro.</li><li>Ele vale a partir de 4 participantes.</li><li>Quem empata fica no mesmo lugar e ganha o mesmo bônus.</li><li>Quem esconde o progresso fica fora do ranking.</li></ul>
    <button type="button" class="gf-pill" data-close>Entendi</button></div>`);
  const book = (r, label, info, button = '') => `<div class="cb-livro">${cover(r)}<div><small>${label}</small><h2>${esc(r.title)}</h2>${r.author ? `<p>${esc(r.author)}</p>` : ''}${info ? `<p>${info}</p>` : ''}</div>${button}</div>`;
  // Clube pequeno: leitura e enquete só começam com o mínimo de membros (o servidor confere). missing: quantos faltam.
  const waiting = c => `<article class="cb-leitura cb-espera"><h2 class="cb-sub">${c.missing === 1 ? 'Falta 1 pessoa' : `Faltam ${c.missing} pessoas`} para o clube começar</h2>
    <div class="cb-vagas" aria-hidden="true">${Array.from({ length: c.members + c.missing }, (_, i) => `<i${i < c.members ? ' class="is-on"' : ''}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${i < c.members ? '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>' : '<path d="M12 6v12M6 12h12"/>'}</svg></i>`).join('')}</div>
    <p>Com ${c.members + c.missing} membros, dá para ${open.now && !open.now.over ? 'entrar na leitura' : 'escolher um livro'} e abrir enquete.</p>${c.joined ? '<button type="button" class="cb-bt" data-do="share">Convidar pessoas</button>' : ''}</article>`;
  const reading = () => {
    const { club: c, now: r, next: n, poll } = open, total = poll?.books.reduce((n, b) => n + b.votes, 0), vote = c.joined && !poll?.over;
    const top = poll && Math.max(...poll.books.map(b => b.votes));
    return `${c.missing ? waiting(c) : ''}${r ? `<article class="cb-leitura">${book(r, r.over ? 'Última leitura' : 'Leitura atual', [r.over ? `Terminou em ${dayBR(r.end)}` : r.end ? `De ${dayBR(r.start)} a ${dayBR(r.end)}` : `Desde ${dayBR(r.start)}, sem prazo`, r.readers && plural(r.readers, 'participante', 'participantes')].filter(Boolean).join(' · '),
        !r.over && (c.admin || r.you) ? dots('data-now-menu', 'Opções da leitura atual') : '')}${mine(r)}${r.story ? `<div class="cb-parte"><p><b>Mostre a leitura do clube</b><br>${r.story.podium ? 'Você ficou no pódio e pode escolher entre 3 modelos de Story.' : 'Escolha entre 2 modelos de Story.'}</p><button type="button" class="cb-bt" data-do="story">Compartilhar no Story</button></div>` : ''}${crowd(r)}</article>` : open.ranking?.length ? `<article class="cb-leitura">${crowd({})}</article>` : ''}
      ${n ? `<article class="cb-leitura">${book(n, 'Próxima leitura', n.start ? `${n.end ? `De ${dayBR(n.start)} a ${dayBR(n.end)}` : `Começa em ${dayBR(n.start)}`}` : 'Ainda sem data', c.admin ? dots('data-next-menu', 'Opções da próxima leitura') : '')}
        ${c.admin && !n.start && !c.missing ? '<div class="cb-parte"><button type="button" class="cb-bt" data-do="planNext">Definir quando começa</button></div>' : ''}</article>` : ''}
      ${poll ? `<section class="cb-enquete"><div class="cb-linha"><h2 class="cb-sub">Qual vai ser a próxima leitura?</h2>${c.admin ? dots('data-poll-menu', 'Opções da enquete') : ''}</div>
        ${poll.books.map((b, i) => { const pct = total ? Math.round(b.votes / total * 100) : 0; return `<button type="button" class="cb-voto" data-vote="${i}" aria-pressed="${poll.voted === i}" ${vote ? '' : 'disabled'} style="--p:${pct}%">${cover(b)}<span><b>${esc(b.title)}</b><small>${esc(b.author)}${poll.over && total && b.votes === top ? `${b.author ? ' · ' : ''}mais votado` : ''}</small></span><em>${pct}%</em></button>`; }).join('')}
        <div class="cb-linha"><p>${[plural(total, 'voto', 'votos'), poll.over ? 'votação encerrada' : poll.end && `até ${dayBR(poll.end)}`, vote && poll.voted === null && 'toque no livro para votar'].filter(Boolean).join(' · ')}</p>${c.admin && !c.missing ? `<button type="button" class="cb-bt" data-do="closePoll">${poll.over ? 'Definir leitura' : 'Encerrar enquete'}</button>` : ''}</div></section>` : ''}
      ${!r && !n && !poll && !c.missing ? `<p class="cb-aviso">${c.admin ? 'Escolha a próxima leitura do clube ou deixe os membros votarem.' : 'A próxima leitura ainda não foi escolhida.'}</p>` : ''}
      ${c.admin && !n && !c.missing ? `<div class="cb-acoes"><button type="button" class="cb-bt" data-do="setReading">Adicionar leitura</button>${poll ? '' : '<button type="button" class="cb-bt is-leve" data-do="newPoll">Criar enquete</button>'}</div>` : ''}`;
  };
  // Conversa: as mensagens entram sozinhas na lista, sem redesenhar a página (o que a pessoa está escrevendo fica).
  const face = p => `<i aria-hidden="true">${p.avatar ? `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">` : esc([...(p.name || '?')][0].toUpperCase())}</i>`;
  // Spoiler: vale a posição no livro, não o número da página, porque cada edição tem um total. 10000 = o livro todo.
  const plain = t => window.rbBookKey({ title: String(t).replace(/(.)\s*[(:].*$/, '$1') }); // mesma regra do servidor: "Duna" e "Duna: edição especial"
  const copies = title => title ? (window.rbMyBooks?.() || []).filter(b => plain(b.title) === plain(title)) : [];
  const readAll = b => b.status === 'read' || b.past?.length > 0;
  const spot = (page, pages) => Math.min(10000, Math.max(1, Math.floor(page / pages * 10000)));
  const covered = m => m.upto && !m.mine && !shown.has(m.id) && !copies(m.bookTitle).some(b => readAll(b) || (b.pages && b.currentPage && spot(b.currentPage, b.pages) >= m.upto));
  const warn = m => {
    const pages = copies(m.bookTitle).find(b => b.pages)?.pages, of = m.bookTitle && m.bookTitle !== open.now?.title ? ` de ${esc(m.bookTitle)}` : '';
    return m.upto >= 10000 ? `Spoiler do livro todo${of && `, ${esc(m.bookTitle)}`}` : pages ? `Spoiler até a página ${nf(Math.ceil(m.upto * pages / 10000))}${of}` : `Spoiler até ${Math.max(1, Math.round(m.upto / 100))}% do livro${of && `, ${esc(m.bookTitle)}`}`;
  };
  const words = m => covered(m) ? `<button type="button" class="cb-spoiler" data-reveal="${m.id}" aria-label="${warn(m)}. Mostrar mensagem"><small>${warn(m)}</small><span aria-hidden="true">${esc(m.body)}</span><u>Tocar para ver</u></button>` : `${m.upto ? `<small class="cb-aviso-sp">${warn(m)}</small>` : ''}<p>${esc(m.body)}</p>`;
  // Marcar spoiler ao escrever: sugere a página em que a pessoa está. Sem o livro na estante, vale o livro todo.
  const spoilBook = () => copies(open.now?.title).find(b => b.pages);
  const spoilRow = () => { const b = spoilBook(); return spoil === null ? '' : `<label class="cb-ate">${b ? `Spoiler até a página <input name="page" type="number" inputmode="numeric" min="1" max="${b.pages}" required value="${spoil || ''}"> de ${nf(b.pages)}` : 'Spoiler do livro todo: só quem já terminou vê sem tocar.'}</label>`; };
  const messages = () => {
    let day = '', who = '';
    if (chat.id !== open.club.id) return '<p class="cb-aviso">Abrindo a conversa…</p>';
    if (!chat.list.length) return '<p class="cb-aviso">Ninguém escreveu ainda. Conte o que você está achando do livro.</p>';
    return (chat.more ? '<button type="button" class="cb-bt is-leve" data-older>Ver anteriores</button>' : '') + chat.list.map(m => {
      const when = new Date(m.at), d = when.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), sep = d !== day ? `<p class="cb-dia">${d === todayIso() ? 'Hoje' : dayBR(d)}</p>` : '', first = sep || who !== (m.handle || m.name); day = d; who = m.handle || m.name;
      return `${sep}<div class="cb-msg${m.mine ? ' is-minha' : ''}${first ? ' is-nova' : ''}">${m.mine ? '' : first ? `<button type="button" class="cb-rosto" ${m.handle ? `data-person="${esc(m.handle)}"` : 'disabled'} aria-label="Ver perfil de ${esc(m.name)}">${face(m)}</button>` : '<span></span>'}
        <div class="cb-balao">${first && !m.mine ? `<b>${esc(m.name)}</b>` : ''}${words(m)}<time>${when.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}</time></div>
        ${m.can ? `<button type="button" class="cb-apaga" data-erase="${m.id}" aria-label="Apagar mensagem"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>` : ''}</div>`;
    }).join('');
  };
  const talk = () => open.club.joined ? `<section class="cb-chat"><div class="cb-msgs" data-msgs role="log" aria-label="Conversa do clube" tabindex="0">${messages()}</div>
      <form data-say><div data-ate>${spoilRow()}</div>${open.now ? `<button type="button" class="cb-marca" data-spoil aria-pressed="${spoil !== null}" aria-label="Marcar como spoiler" title="Marcar como spoiler"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.7 3.6M6.3 6.4A16.600 16.600 0 0 0 2.500 12S6 19 12 19a9.700 9.700 0 0 0 5.300-1.600M9.900 9.900a3 3 0 0 0 4.200 4.200M3 3l18 18"/></svg></button>` : ''}<textarea name="body" rows="1" maxlength="1000" placeholder="Escreva uma mensagem" aria-label="Mensagem">${esc(draft)}</textarea><button type="submit" aria-label="Enviar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></form></section>`
    : '<p class="cb-aviso">A conversa é só para quem participa do clube.</p>';
  const box = () => root.querySelector('[data-msgs]');
  function drawChat(end) { // end: vai para a última mensagem; sem isso, só acompanha se a pessoa já estava no fim
    const m = box(); if (!m) return; const low = m.scrollHeight - m.scrollTop - m.clientHeight < 60;
    m.innerHTML = messages(); if (end || low) m.scrollTop = m.scrollHeight;
  }
  let asking = false;
  async function loadChat(end) {
    if (asking || !open?.club.joined) return; asking = true; const id = open.club.id, same = chat.id === id, last = same && chat.list.at(-1)?.id;
    try {
      const d = await call('GET', `?id=${id}${last ? `&after=${last}` : ''}`, undefined, 'club-chat');
      if (open?.club.id !== id) return;
      if (!last) { const fresh = !same || d.messages.length; chat = { id, list: d.messages, more: d.more }; if (fresh) drawChat(true); }
      else { const news = d.messages.filter(m => m.id > (chat.list.at(-1)?.id || 0)); if (news.length || end) { chat.list.push(...news); drawChat(end); } }
    } catch (e) { if (!same && box()) box().innerHTML = `<p class="cb-aviso">${esc(e.message)}</p>`; } finally { asking = false; }
  }
  // shortcut: pergunta por mensagens novas a cada 4 s com a conversa aberta; trocar por WebSocket (Durable Objects) se os clubes ficarem muito movimentados.
  setInterval(() => { if (!document.hidden && box()?.offsetParent) loadChat(); }, 4000);
  async function say(form) {
    const body = form.elements.body.value.trim(), b = form.querySelector('[type=submit]'), page = Number(form.elements.page?.value); if (!body || b.disabled) return; b.disabled = true;
    const mark = spoil === null ? {} : { reading: open.now.id, upto: page ? spot(page, spoilBook().pages) : 10000 };
    try {
      await call('POST', '', { id: open.club.id, body, ...mark }, 'club-chat'); draft = ''; if (spoil !== null) toggleSpoil(); form.elements.body.value = ''; form.elements.body.style.height = '';
      while (asking) await new Promise(r => setTimeout(r, 60)); // uma busca de antes do envio pode não trazer a mensagem
      await loadChat(true);
    } catch (x) { window.rbPopup({ title: 'Não deu certo', text: x.message }); }
    b.disabled = false; form.elements.body.focus();
  }
  function toggleSpoil() {
    const b = spoilBook(); spoil = spoil !== null ? null : b ? readAll(b) && b.status !== 'reading' ? b.pages : b.currentPage || 0 : 0;
    root.querySelector('[data-ate]').innerHTML = spoilRow(); root.querySelector('[data-spoil]').setAttribute('aria-pressed', spoil !== null);
  }
  async function erase(m) {
    if (!await window.rbPopup({ title: 'Apagar mensagem?', text: 'Ela some para todos os membros.', ok: 'Apagar', cancel: 'Cancelar', danger: true })) return;
    await call('DELETE', `?id=${open.club.id}&m=${m}`, undefined, 'club-chat'); chat.list = chat.list.filter(x => x.id !== m); drawChat();
  }
  async function older() {
    const id = chat.id, d = await call('GET', `?id=${id}&before=${chat.list[0].id}`, undefined, 'club-chat'), m = box(); if (chat.id !== id || !m) return;
    const from = m.scrollHeight - m.scrollTop; chat.list.unshift(...d.messages); chat.more = d.more; m.innerHTML = messages(); m.scrollTop = m.scrollHeight - from;
  }
  const members = () => {
    const { club: c, people: list, asks } = open;
    return `${asks.length ? `<h2 class="cb-sub">Pedidos para entrar</h2><ul class="cb-gente">${asks.map(p => person(p, `<span class="cb-sim"><button type="button" class="cb-bt is-leve" data-act="refuse" data-user="${p.id}" aria-label="Recusar ${esc(p.name)}">Recusar</button><button type="button" class="cb-bt" data-act="approve" data-user="${p.id}" aria-label="Aceitar ${esc(p.name)}">Aceitar</button></span>`)).join('')}</ul><h2 class="cb-sub">Membros</h2>` : ''}
      <ul class="cb-gente">${list.map(p => person(p, c.admin && canExpel(p) ? dots(`data-user="${p.id}"`, `Opções de ${p.name}`) : '')).join('')}</ul>`;
  };
  // Histórico: os livros que o clube já leu. Tocar abre o livro, com o Quero ler.
  const shelf = () => {
    const list = open.past;
    if (!list.length) return '<p class="cb-aviso">Quando uma leitura do clube terminar, o livro aparece aqui.</p>';
    return `<h2 class="cb-sub">${plural(list.length, 'leitura', 'leituras')} do clube</h2><ul class="cb-hist">${list.map((r, i) => `<li><button type="button" data-past="${i}">${cover(r)}<span><b>${esc(r.title)}</b>${r.author ? `<small>${esc(r.author)}</small>` : ''}
      <small>${r.start === r.end ? dayBR(r.end) : `${dayBR(r.start)} a ${dayBR(r.end)}`}</small>${r.readers ? `<small>${plural(r.readers, 'participante', 'participantes')}</small>` : ''}${r.joined ? `<em>${r.place ? `Você ficou em ${r.place}º lugar` : 'Você participou'}</em>` : ''}</span></button></li>`).join('')}</ul>`;
  };

  const SCREENS = {
    home() {
      const { mine, discover: d } = data;
      return `${top('Clube do Livro')}<div class="mn"><div class="mn-lado cb-meus">${mine.map(c => card(c, `<button type="button" class="cb-bt" data-open="${c.id}">Entrar</button>`)).join('')
        || card({ name: 'Seu clube', text: 'Dê um nome, uma foto e uma capa, e chame gente para ler junto' }, create)}</div>
        <button type="button" class="mn-estudio cb-cheio" data-discover><span class="cb-leque" aria-hidden="true">${mini(d[1])}${mini(d[2])}${mini(d[0])}</span>
          <strong>Descobrir</strong><span class="mn-est-txt">Clubes para você participar</span><span class="mn-est-bt">Ver clubes</span></button></div>`;
    },
    discover() {
      return `${top('Descobrir', create)}${data.discover.length ? `<div class="cb-lista">${data.discover.map(c => card(c, join(c), true)).join('')}</div>` : '<p class="cb-aviso">Ainda não há outros clubes por aqui. Que tal criar um?</p>'}`;
    },
    club() {
      const { club: c } = open;
      return `${top(c.name)}<div class="cb-dentro">${card(c, c.joined ? dots('data-club-menu', 'Opções do clube') : join(c))}<div>
        ${c.private && !c.joined ? '<p class="cb-aviso">Este clube é privado. Peça para entrar e espere a aprovação de quem administra.</p>'
          : `<div class="cb-abas cb-partes" role="group" aria-label="Partes do clube">${TABS.map(([v, t]) => `<button type="button" data-tab="${v}" aria-pressed="${tab === v}">${t}${v === 'people' && c.asks ? `<i aria-label="${plural(c.asks, 'pedido', 'pedidos')}">${c.asks}</i>` : ''}</button>`).join('')}</div><div class="cb-painel" data-panel>${panel()}</div>`}</div></div>`;
    },
  };
  const panel = () => ({ read: reading, chat: talk, people: members, past: shelf }[tab])();
  // Leva a barrinha até a aba escolhida; refaz a conta quando a largura das abas muda (tela virada, letra carregada, página que aparece).
  const slide = () => { const bar = root.querySelector('.cb-partes'), b = bar?.querySelector('[aria-pressed="true"]'); if (b) { bar.style.setProperty('--x', `${b.offsetLeft}px`); bar.style.setProperty('--w', `${b.offsetWidth}px`); } };
  const watch = new ResizeObserver(slide);
  const paint = () => {
    const typing = document.activeElement?.matches('#clubRoot [data-say] textarea'), pos = box()?.scrollTop;
    root.innerHTML = SCREENS[at.t]();
    watch.disconnect(); root.querySelectorAll('.cb-partes button').forEach(b => watch.observe(b));
    const m = box(); if (m) { m.scrollTop = pos ?? m.scrollHeight; if (typing) root.querySelector('[data-say] textarea').focus({ preventScroll: true }); }
  };
  // Trocar de aba mexe só na barrinha, que desliza, e no conteúdo de baixo.
  function setTab(v) {
    tab = v; const bar = root.querySelector('.cb-partes'); bar.classList.add('is-anda'); // só desliza no toque, não ao abrir a página
    bar.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === v)); slide();
    root.querySelector('[data-panel]').innerHTML = panel();
    if (v !== 'chat') return;
    box().scrollTop = box().scrollHeight; loadChat();
    if (innerWidth < 961) scrollBy({ top: bar.getBoundingClientRect().top - 66, behavior: 'smooth' }); // no celular a conversa ocupa a tela
  }

  async function show(screen, focus) {
    at = screen; const mine = ++seq, ready = at.t === 'club' ? open?.club.id === at.id : data;
    if (ready) paint(); else root.innerHTML = '<p class="cb-aviso">Abrindo os clubes…</p>';
    try {
      const d = await call('GET', at.t === 'club' ? `?id=${at.id}` : '');
      if (mine !== seq) return;
      if (at.t === 'club') open = d;
      else if (at.t === 'discover' && ready) return; // a ordem é sorteada: não troca a lista enquanto a pessoa olha
      else data = d;
      paint();
      if (focus) root.querySelector('h1').focus({ preventScroll: true });
    } catch (e) {
      if (mine === seq && !ready) root.innerHTML = `${top('Clube do Livro')}<p class="cb-aviso">${esc(e.message)}<br><button type="button" class="cb-bt" data-retry>Tentar de novo</button></p>`;
    }
  }
  // Cada tela é um passo no histórico, no mesmo endereço (/clube): o voltar do celular volta uma tela.
  function go(screen) { tab = 'read'; draft = ''; spoil = null; wide = false; board = 'now'; history.pushState({ rbClub: screen }, ''); window.scrollTo({ top: 0, behavior: 'instant' }); return show(screen, true); }
  const saved = () => history.state?.rbClub || HOME;
  window.rbShowClub = () => show(HOME);
  window.rbOpenClub = id => { document.querySelector('.app-nav-item[data-view="club"]').click(); return go({ t: 'club', id }); };
  window.rbClubShelf = () => { if (at.t === 'club' && open?.club.id === at.id) { if (tab === 'read') paint(); else drawChat(); } }; // a estante chegou depois do clube (app-2): mostra o progresso
  addEventListener('popstate', () => { if (document.body.dataset.view === 'club') show(saved()); });

  const update = club => { // o clube mudou: guarda e redesenha
    if (open?.club.id === club.id) open.club = club;
    if (data) for (const k of ['mine', 'discover']) data[k] = data[k].map(c => c.id === club.id ? club : c);
  };
  const X = '<button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const newClub = () => new Promise(done => window.rbOpenDialog('Criar clube', `<form class="cb-novo"><h3>Criar clube</h3>
      <div class="rbp-input"><input name="n" minlength="3" maxlength="40" required placeholder="Nome do clube" aria-label="Nome do clube" autocomplete="off"></div>
      <fieldset class="cb-tipos"><legend>Quem pode entrar?</legend>
        <label><input type="radio" name="p" value="0" checked><b>Público</b><small>Qualquer pessoa entra na hora</small></label>
        <label><input type="radio" name="p" value="1"><b>Privado</b><small>Você aprova quem entra</small></label></fieldset>
      <p class="cb-erro" role="alert" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Criar</button></div></form>`, d => {
    d.classList.add('is-pop', 'cb-dlg'); d.addEventListener('close', done);
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target.elements, b = d.querySelector('[type=submit]'), err = d.querySelector('.cb-erro'); b.disabled = true; err.hidden = true;
      try { const { club } = await call('POST', '', { name: f.n.value, private: f.p.value === '1' }); data = null; d.close(); go({ t: 'club', id: club.id }); }
      catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; }
    });
  }));
  // Janela com uma lista de escolhas: fecha e devolve a escolhida.
  const pick = (title, items) => new Promise(done => window.rbOpenDialog(title, `<div class="cb-escolha"><div class="rbp-dlg-head"><h3>${esc(title)}</h3>${X}</div>${items.map(([v, t]) => `<button type="button" data-v="${v}">${t}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`).join('')}</div>`, d => {
    let v = null; d.classList.add('is-pop', 'cb-dlg');
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { v = b.dataset.v; d.close(); } });
    d.addEventListener('close', () => done(v));
  }));
  // Editar clube: a mesma janela do Editar perfil. Foto e capa enviadas valem na hora; nome, capa escolhida e privacidade, ao salvar.
  function settings() {
    const c = open.club, id = c.id, shelf = [...new Set((window.rbMyBooks?.() || []).map(b => b.coverUrl).filter(u => u?.startsWith('https://')))].slice(0, 7);
    const face = x => x.photo ? `<img src="${esc(x.photo)}" alt="">` : '';
    const opt = (now, val, inner, attr, label) => `<label ${attr}><input type="radio" name="banner" value="${esc(val)}" ${now === val ? 'checked' : ''} aria-label="${esc(label)}">${inner}</label>`;
    const covers = x => `<legend style="position:absolute;left:-9999px">Capa do clube</legend>${opt(x.banner, '', '<span class="none">Automática</span>', '', 'Automática')}
      ${x.sent ? opt(x.banner, 'img', '', `style="background-image:url('${esc(x.sent)}')" title="Sua imagem"`, 'Sua imagem') : ''}
      ${window.rbBanners.map(([v, t]) => opt(x.banner, `preset:${v}`, '', `class="preset-${v}" title="${t}"`, t)).join('')}
      ${[...new Set([x.banner, ...shelf])].filter(u => u.startsWith('https://')).map(u => opt(x.banner, u, '', `style="background-image:url('${esc(u)}')" title="Capa de livro"`, 'Capa de livro')).join('')}`;
    window.rbOpenDialog('Editar clube', `<form><div class="rbp-dlg-head"><h3>Editar clube</h3>${X}</div>
      <div class="rbp-form-sec"><label class="rbp-flabel" for="cbName">Nome</label><div class="rbp-input"><input id="cbName" name="n" minlength="3" maxlength="40" required value="${esc(c.name)}" autocomplete="off"></div></div>
      <div class="rbp-form-sec"><span class="rbp-flabel">Foto do clube</span><div class="rbp-photo-row"><span class="rbp-photo" data-photo>${face(c)}</span><button type="button" class="rbp-chipbtn" data-up="photo">Trocar foto</button></div>
        <p class="rbp-hint">Formato quadrado, 400 × 400 px. Você ajusta o enquadramento depois de escolher.</p></div>
      <div class="rbp-form-sec"><span class="rbp-flabel">Capa do clube</span><button type="button" class="rbp-chipbtn" data-up="cover" style="justify-self:start">Enviar imagem da galeria</button>
        <p class="rbp-hint">Tamanho ideal: 1500 × 500 px (formato 3:1). Você arrasta e dá zoom para ajustar, e o que ficar no quadro é o que aparece no clube.</p>
        <fieldset class="rbp-banners">${covers(c)}</fieldset><p class="rbp-hint">Automática usa a capa do livro que o clube está lendo. Você também pode escolher uma capa da sua estante.</p></div>
      <div class="rbp-form-sec"><span class="rbp-flabel">Privacidade do clube</span><fieldset class="rbp-seg is-two"><legend style="position:absolute;left:-9999px">Privacidade do clube</legend>
        ${[['0', 'Público'], ['1', 'Privado']].map(([v, t]) => `<label><input type="radio" name="p" value="${v}" ${c.private === (v === '1') ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>
        <p class="rbp-hint" data-priv></p></div>
      <p class="rbp-err" role="alert" hidden></p><div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">Salvar</button></div></form>`, d => {
      const f = d.querySelector('form'), err = d.querySelector('.rbp-err'), fail = x => { err.textContent = x.message; err.hidden = false; };
      const saved = club => { update(club); if (at.t === 'club' && at.id === id) paint(); };
      const note = () => { d.querySelector('[data-priv]').textContent = f.elements.p.value === '1' ? 'No privado, você aprova quem entra, e só os membros veem a leitura e a lista de membros. Quem já participa continua no clube.' : `No público, qualquer pessoa entra na hora.${open.club.asks ? ' Quem está esperando aprovação entra quando você salvar.' : ''}`; };
      f.addEventListener('change', note); note();
      d.addEventListener('click', async e => {
        const b = e.target.closest('[data-up]'); if (!b) return; const k = b.dataset.up;
        const blob = await window.rbPickCrop(k === 'photo' ? { aspect: 1, w: 400, h: 400, round: true, title: 'Ajustar foto do clube' } : { aspect: 3, w: 1500, h: 500, title: 'Ajustar capa do clube', fx: true }); if (!blob) return;
        b.disabled = true; err.hidden = true;
        try { const { club } = await call('PUT', `?id=${id}&k=${k}`, blob); if (k === 'photo') d.querySelector('[data-photo]').innerHTML = face(club); else d.querySelector('.rbp-banners').innerHTML = covers(club); saved(club); } catch (x) { fail(x); }
        b.disabled = false;
      });
      f.addEventListener('submit', async e => {
        e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; err.hidden = true;
        try { saved((await call('PUT', '', { id, name: f.elements.n.value, private: f.elements.p.value === '1', banner: f.elements.banner.value })).club); d.close(); if (at.id === id) show(at); } catch (x) { fail(x); b.disabled = false; }
      });
    });
  }
  function share() {
    const { club: c } = open, url = `${location.origin}/clube?c=${c.id}`, msg = `Vem ler com a gente no ${c.name}, clube do livro no RetroBook:`;
    window.rbOpenDialog('Compartilhar clube', `<div class="rbf-share"><div class="rbp-dlg-head"><h3>Compartilhar clube</h3>${X}</div><div class="rbf-share-to">
      <a class="gf-pill" href="https://wa.me/?text=${encodeURIComponent(`${msg}\n${url}`)}" target="_blank" rel="noopener noreferrer">WhatsApp</a><button type="button" class="gf-apk-pill" data-copy>Copiar link</button>${navigator.share ? '<button type="button" class="gf-apk-pill" data-more>Outros apps</button>' : ''}</div></div>`, d => d.addEventListener('click', async e => {
      if (e.target.closest('[data-copy]')) return navigator.clipboard?.writeText(url).then(() => window.rbToast('Link copiado')).catch(() => window.rbPopup({ title: 'Copie o link do clube', text: url, ok: 'Fechar' })) ?? window.rbPopup({ title: 'Copie o link do clube', text: url, ok: 'Fechar' });
      if (e.target.closest('[data-more]')) navigator.share({ title: c.name, text: msg, url }).catch(() => {});
    }));
  }
  // Story da leitura que acabou. O modelo do pódio só aparece para quem ficou nele (o servidor só manda podium para essa pessoa).
  function story() {
    const { club: c, now: r } = open, kinds = [['junto', 'Juntos'], r.story.podium && ['podio', 'Pódio'], ['ficha', 'Ficha']].filter(Boolean), made = new Map(); // made: imagem já montada de cada modelo
    let kind = 'junto', blob = null;
    window.rbOpenDialog('Compartilhar a leitura', `<div class="rbf-share cb-story"><div class="rbp-dlg-head"><h3>Compartilhar a leitura</h3>${X}</div>
      <div class="cb-abas" role="group" aria-label="Modelo do Story" style="--i:0;--n:${kinds.length}">${kinds.map(([k, t], i) => `<button type="button" data-kind="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
      <div class="rbf-share-pv" aria-live="polite"></div><button type="button" class="gf-pill" data-go disabled>Compartilhar</button></div>`, d => {
      const pv = d.querySelector('.rbf-share-pv'), send = d.querySelector('[data-go]'), bar = d.querySelector('.cb-abas'), file = k => `retrobook-clube-${k}.png`;
      const draw = async () => {
        const k = kind; blob = null; send.disabled = true; if (!made.has(k)) pv.innerHTML = '<p class="rbp-hint">Montando o Story…</p>';
        try {
          if (!made.has(k)) { const png = await window.rbClubStory(k, { club: c.name, photo: c.photo, title: r.title, author: r.author, cover: r.cover, start: r.start, end: r.end, me: window.rbMe, ...r.story }); if (!made.has(k)) made.set(k, { png, url: URL.createObjectURL(png) }); }
          if (k !== kind) return; const m = made.get(k); blob = m.png; send.disabled = false; pv.innerHTML = `<img src="${m.url}" alt="Prévia do Story: ${kinds.find(x => x[0] === k)[1]}">`;
        } catch (ex) { console.error('Story do clube:', ex); if (k === kind) pv.innerHTML = '<p class="rbp-hint">Não foi possível montar o Story. Feche e tente de novo.</p>'; }
      };
      d.addEventListener('close', () => made.forEach(m => URL.revokeObjectURL(m.url)));
      d.addEventListener('click', async e => {
        const b = e.target.closest('[data-kind]');
        if (b && b.dataset.kind !== kind) { kind = b.dataset.kind; bar.style.setProperty('--i', kinds.findIndex(([k]) => k === kind)); bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); return draw(); }
        if (!blob || !e.target.closest('[data-go]')) return;
        try {
          const png = new File([blob], file(kind), { type: 'image/png' });
          if (navigator.canShare?.({ files: [png] })) await navigator.share({ files: [png] });
          else if (await window.rbDownloadFile(blob, file(kind)) === 'saved') window.rbToast('Imagem salva. Abra o Instagram e crie o Story.');
        } catch (ex) { if (ex.name !== 'AbortError') window.rbToast('Não foi possível compartilhar. Tente de novo.'); }
      });
      draw();
    });
  }
  async function act(user, what) {
    const p = open.people.find(x => x.id === user), club = open.club.id;
    if (what === 'expel' && !await window.rbPopup({ title: `Expulsar ${p.name}?`, text: 'Para voltar, a pessoa vai precisar pedir e ser aprovada.', ok: 'Expulsar', cancel: 'Cancelar', danger: true })) return;
    const d = await call('PUT', '', { id: club, user, act: what });
    apply(d);
  }
  // Resposta completa do clube depois de uma ação. seq++: uma busca mais antiga ainda em curso não desfaz o que acabou de mudar.
  function apply(d) { update(d.club); if (at.t !== 'club' || at.id !== d.club.id) return; seq++; open = d; paint(); }
  const change = async (body, id = open.club.id) => apply(await call('PUT', '', { id, ...body }));

  // Escolha de livros, na estante da pessoa ou por título. max 1: tocar já escolhe; mais de 1: monta a lista da enquete. Devolve os livros ou null.
  const pickBooks = (title, max) => new Promise(done => window.rbOpenDialog(title, `<form class="rbp-reg cb-livros"><div class="rbp-dlg-head"><h3>${esc(title)}</h3>${X}</div>
      ${max > 1 ? `<p class="rbp-hint">Escolha de 2 a ${max} livros para os membros votarem.</p><div class="cb-escolhidos" data-chosen></div>` : ''}
      <div class="rbp-input"><input name="q" type="search" placeholder="Buscar por título ou autor" aria-label="Buscar livro" autocomplete="off" enterkeyhint="search"></div>
      <div class="rbp-reg-res" data-res aria-live="polite"></div>${max > 1 ? '<div class="actions"><button type="submit" class="gf-pill" disabled>Continuar</button></div>' : ''}</form>`, d => {
    const flat = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), key = b => flat(`${b.title}|${b.author}`);
    const own = (window.rbMyBooks?.() || []).filter((b, i, a) => a.findIndex(x => key(x) === key(b)) === i).map(b => ({ title: b.title, author: b.author || '', cover: b.coverUrl || '' }));
    const f = d.querySelector('form'), q = f.elements.q, res = d.querySelector('[data-res]'), chosen = []; let list = [], result = null, timer;
    const has = b => chosen.some(x => key(x) === key(b));
    const draw = note => { list = list.filter(b => !has(b)); res.innerHTML = list.map((b, i) => `<button type="button" class="rbp-reg-item" data-i="${i}" ${chosen.length >= max ? 'disabled' : ''}>${cover(b)}<span><strong>${esc(b.title)}</strong><small>${esc(b.author)}</small></span></button>`).join('') + (note ? `<p class="rbp-hint">${note}</p>` : ''); };
    const drawChosen = () => { d.querySelector('[data-chosen]').innerHTML = chosen.map((b, i) => `<button type="button" data-off="${i}" aria-label="Tirar ${esc(b.title)}">${cover(b)}<i aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></i></button>`).join(''); f.querySelector('[type=submit]').disabled = chosen.length < 2; };
    const search = () => {
      clearTimeout(timer); const t = q.value.trim(); list = own.filter(b => flat(`${b.title} ${b.author}`).includes(flat(t))).slice(0, 40);
      draw(t.length > 2 ? 'Buscando outros livros…' : list.length ? '' : 'Digite o título do livro para buscar.');
      if (t.length > 2) timer = setTimeout(async () => {
        const found = await window.rbSearchBooks(t).catch(() => []); if (q.value.trim() !== t || !d.open) return;
        const seen = new Set(list.map(key)); list = [...list, ...found.map(b => ({ title: b.title, author: b.author || '', cover: b.coverUrl || '' })).filter(b => !seen.has(key(b)))];
        draw(list.length ? '' : 'Nenhum livro encontrado. Tente outro título.');
      }, 450);
    };
    d.classList.add('cb-dlg'); q.addEventListener('input', search); search();
    d.addEventListener('click', e => {
      const on = e.target.closest('[data-i]'), off = e.target.closest('[data-off]');
      if (on && max === 1) { result = [list[+on.dataset.i]]; return d.close(); }
      if (on) { chosen.push(list[+on.dataset.i]); drawChosen(); draw(''); }
      if (off) { chosen.splice(+off.dataset.off, 1); drawChosen(); search(); }
    });
    f.addEventListener('submit', e => { e.preventDefault(); if (max > 1 && chosen.length > 1) { result = chosen; d.close(); } });
    d.addEventListener('close', () => { clearTimeout(timer); done(result); });
  }));
  // Datas. kind start: quando a leitura começa e até quando vai; end: só o último dia (leitura atual); vote: o último dia para votar. Devolve {start, end} ou null.
  const askDates = (kind, now = {}) => new Promise(done => {
    const title = { start: 'Quando vai ser a leitura?', end: 'Prazo da leitura', vote: 'Prazo da votação' }[kind], day = todayIso(), running = kind === 'start' && open.now && !open.now.over;
    const radio = (n, v, t, on) => `<label><input type="radio" name="${n}" value="${v}" ${on ? 'checked' : ''}><b>${t}</b></label>`, date = (n, v, label) => `<div class="rbp-input" data-if="${n}"><input type="date" name="${n}" min="${day}" value="${v || ''}" aria-label="${label}"></div>`;
    window.rbOpenDialog(title, `<form class="cb-novo cb-datas"><h3>${title}</h3>
      ${kind === 'start' ? `<fieldset class="cb-tipos is-tres"><legend>Começo</legend>${radio('s', 'now', 'Agora', !now.start)}${radio('s', 'day', 'Outro dia', now.start)}${radio('s', '', 'Decidir depois', false)}</fieldset>${date('start', now.start, 'Dia em que começa')}` : ''}
      <fieldset class="cb-tipos" data-fim><legend>${kind === 'vote' ? 'Até quando dá para votar?' : 'Até quando?'}</legend>${radio('e', '', 'Sem prazo', !now.end)}${radio('e', 'day', 'Até um dia', now.end)}</fieldset>${date('end', now.end, 'Último dia')}
      ${running ? '<p class="rbp-hint" data-warn></p>' : ''}<p class="cb-erro" role="alert" hidden></p>
      <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">${kind === 'vote' ? 'Criar enquete' : 'Salvar'}</button></div></form>`, d => {
      let out = null; const f = d.querySelector('form'), el = f.elements, err = d.querySelector('.cb-erro'), S = () => kind === 'start' ? el.s.value : 'now';
      const sync = () => {
        const s = S(), hide = (n, h) => { d.querySelector(`[data-if="${n}"]`).hidden = h; el[n].required = !h; };
        if (kind === 'start') hide('start', s !== 'day');
        d.querySelector('[data-fim]').hidden = !s; hide('end', !s || el.e.value !== 'day'); el.end.min = s === 'day' && el.start.value || day;
        if (running) d.querySelector('[data-warn]').textContent = s === 'now' ? `A leitura atual, ${open.now.title}, será encerrada.` : s ? `A leitura atual, ${open.now.title}, vai no máximo até a véspera.` : '';
      };
      d.classList.add('is-pop', 'cb-dlg'); f.addEventListener('input', sync); sync();
      f.addEventListener('submit', e => {
        e.preventDefault(); const s = S(); out = { start: s === 'day' ? el.start.value : s || null, end: s && el.e.value === 'day' ? el.end.value : null };
        if (s === 'day' && out.end && out.end < out.start) { out = null; err.textContent = 'O último dia precisa vir depois do começo.'; err.hidden = false; return; }
        d.close();
      });
      d.addEventListener('close', () => done(out));
    });
  });
  const only = b => ({ title: b.title, author: b.author, cover: b.cover });
  async function setReading() { const id = open.club.id, b = await pickBooks('Adicionar leitura', 1), w = b && await askDates('start'); if (w) await change({ reading: { ...b[0], ...w } }, id); }
  async function planNext() { const id = open.club.id, n = open.next, w = await askDates('start', n); if (w) await change({ reading: { ...only(n), ...w } }, id); }
  async function swapNext() { const id = open.club.id, { start, end } = open.next, b = await pickBooks('Trocar livro', 1); if (b) await change({ reading: { ...b[0], start, end } }, id); }
  async function moveEnd() { const id = open.club.id, n = open.now, w = await askDates('end', n); if (w) await change({ of: n.id, end: w.end }, id); }
  async function stopReading() { const id = open.club.id, n = open.now; if (await window.rbPopup({ title: 'Encerrar a leitura?', text: `Quem concluir ${n.title} até o fim de hoje ainda entra no ranking.`, ok: 'Encerrar', cancel: 'Cancelar', danger: true })) await change({ stop: n.id }, id); }
  // Participar: o livro do clube precisa estar em Lendo. Se a pessoa já tem outra edição, vale a dela; se já leu, vira releitura; se não tem, entra na estante.
  async function joinReading() {
    const id = open.club.id, n = open.now;
    const find = s => (window.rbMyBooks?.() || []).find(b => b.status === s && plain(b.title) === plain(n.title));
    if (!find('reading')) {
      const old = find('read'), pages = old ? 0 : (await window.rbFindEdition?.(n.title, n.author).catch(() => null))?.pages || 0;
      await new Promise(done => window.rbRegisterReading(old || { title: n.title, author: n.author, coverUrl: n.cover, pages }).addEventListener('close', done));
    }
    const b = find('reading'); if (!b) return;
    await change({ join: n.id, title: b.title, author: b.author || '' }, id); window.rbToast('Você está participando da leitura');
  }
  async function unjoin() { const id = open.club.id, n = open.now; if (await window.rbPopup({ title: 'Deixar de participar?', text: 'O livro continua no seu perfil, mas você sai do ranking desta leitura.', ok: 'Deixar', cancel: 'Cancelar', danger: true })) await change({ unjoin: n.id }, id); }
  const mineHidden = () => open.now.people?.find(p => p.me)?.hidden;
  const hideMe = async () => { const id = open.club.id, n = open.now.id; if (await window.rbPopup({ title: 'Esconder seu progresso?', text: 'Você fica fora do ranking e do pódio desta leitura enquanto estiver escondido.', ok: 'Esconder', cancel: 'Cancelar' })) await change({ hide: n, yes: true }, id); }, showMe = () => change({ hide: open.now.id, yes: false });
  const progress = () => { const here = at; window.rbOpenPages(myCopy(open.now.you)).addEventListener('close', () => { if (at === here) show(at); }); };
  async function newPoll() { const id = open.club.id, b = await pickBooks('Criar enquete', 5), w = b && await askDates('vote'); if (w) await change({ poll: b, end: w.end }, id); }
  async function closePoll() {
    const { club: { id }, poll } = open, max = Math.max(...poll.books.map(b => b.votes)), tops = poll.books.map((b, i) => [i, b]).filter(([, b]) => b.votes === max); let win = tops[0][0];
    if (tops.length > 1) { win = await pick(max ? 'Deu empate. Qual vai ser?' : 'Ninguém votou. Qual vai ser?', tops.map(([i, b]) => [i, esc(b.title)])); if (win === null) return; }
    else if (!await window.rbPopup({ title: 'Encerrar enquete?', text: `${poll.books[win].title} vira a próxima leitura do clube. Depois você escolhe quando começa.`, ok: 'Encerrar', cancel: 'Cancelar' })) return;
    await change({ close: poll.at, pick: Number(win) }, id); if (at.id === id && open.next) await planNext();
  }
  async function dropPoll() { const { id } = open.club; if (await window.rbPopup({ title: 'Excluir enquete?', text: 'Os votos se perdem e nenhum livro é escolhido.', ok: 'Excluir', cancel: 'Cancelar', danger: true })) await change({ poll: null }, id); }
  const dropReading = () => change({ reading: null });
  async function removeClub() {
    const c = open.club;
    if (!await window.rbPopup({ title: `Excluir o ${c.name}?`, text: 'O clube acaba para todos os membros e não dá para recuperar.', ok: 'Excluir', cancel: 'Cancelar', danger: true })) return;
    await call('PUT', '', { id: c.id, remove: true }); data = open = null; back();
  }
  // Os três pontinhos usam o .rbf-menu do Feed: tocar fora ou Esc fecha (app-4).
  function menu(b) {
    const old = b.parentElement.querySelector('.rbf-menu'); document.querySelectorAll('.rbf-menu').forEach(m => m.remove()); if (old) return;
    const c = open.club, id = Number(b.dataset.user), p = id && open.people.find(x => x.id === id);
    const items = p ? [c.owner && [p.admin ? 'member' : 'admin', p.admin ? 'Remover de administrador' : 'Tornar administrador'], ['expel', 'Expulsar do clube']]
      : 'pollMenu' in b.dataset ? [['dropPoll', 'Excluir enquete']]
      : 'nowMenu' in b.dataset ? [c.admin && ['moveEnd', 'Mudar prazo'], c.admin && ['stopReading', 'Encerrar leitura'], open.now.you && (mineHidden() ? ['showMe', 'Mostrar meu progresso'] : ['hideMe', 'Esconder meu progresso']), open.now.you && !open.now.you.done && ['unjoin', 'Deixar de participar']]
      : 'nextMenu' in b.dataset ? [!c.missing && ['planNext', 'Mudar datas'], !c.missing && ['swapNext', 'Trocar livro'], ['dropReading', 'Tirar livro']]
      : [c.admin && ['settings', 'Configurações'], ['share', 'Compartilhar clube'], c.owner ? ['remove', 'Excluir clube'] : ['leave', 'Sair do clube']];
    b.insertAdjacentHTML('afterend', `<div class="rbf-menu" role="menu">${items.filter(Boolean).map(([v, t]) => `<button type="button" role="menuitem" ${p ? `data-act="${v}" data-user="${id}"` : `data-do="${v}"`}>${t}</button>`).join('')}</div>`);
    b.nextElementSibling.querySelector('button').focus();
  }
  async function leave() {
    const { club: c } = open;
    const text = c.private ? 'Para voltar, você vai precisar pedir de novo.' : 'Você pode voltar quando quiser.';
    if (!await window.rbPopup({ title: `Sair do ${c.name}?`, text, ok: 'Sair', cancel: 'Cancelar', danger: true })) return;
    await call('PUT', '', { id: c.id, on: false });
    data = open = null; back();
  }
  function back() {
    if (history.state?.rbClub) history.back();
    else if (at !== HOME) show(HOME);
    else document.querySelector('.app-nav-item[data-view="menu"]').click();
  }

  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, id = Number(d.open || d.join);
    if ('back' in d) return back();
    if ('retry' in d) return show(at);
    if ('discover' in d) return go({ t: 'discover' });
    if (d.open) return go({ t: 'club', id });
    if (d.person) return window.rbOpenProfileOf(d.person);
    if ('dots' in d) return menu(b);
    if (d.tab) return setTab(d.tab);
    if (d.past) { const r = open.past[d.past]; return window.rbOpenOtherBook({ title: r.title, author: r.author, coverUrl: r.cover }); }
    if ('wide' in d) { wide = !wide; return paint(); }
    if ('regras' in d) return rules();
    if (d.board) { // a barrinha desliza: troca só a lista de baixo
      board = d.board; wide = false; const old = b.closest('.cb-turma'), bar = old.querySelector('.cb-abas'), t = document.createElement('template'); t.innerHTML = crowd(open.now || {});
      const fresh = t.content.firstElementChild; bar.style.setProperty('--i', board === 'now' ? 0 : 1); bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.board === board));
      while (bar.nextSibling) bar.nextSibling.remove(); while (fresh.querySelector('.cb-abas').nextSibling) old.append(fresh.querySelector('.cb-abas').nextSibling); old.querySelector('h3').textContent = fresh.querySelector('h3').textContent; return;
    }
    if (d.reveal) { shown.add(Number(d.reveal)); return drawChat(); }
    if ('spoil' in d) { toggleSpoil(); return root.querySelector('[data-say] textarea').focus({ preventScroll: true }); }
    if (b.type === 'submit') return; // o envio da mensagem é no submit
    b.closest('.rbf-menu')?.remove();
    b.disabled = true;
    try {
      if ('create' in d) await newClub();
      else if (d.erase) await erase(Number(d.erase));
      else if ('older' in d) await older();
      else if (d.act) await act(Number(d.user), d.act);
      else if (d.do) await { settings, share, leave, remove: removeClub, setReading, planNext, swapNext, moveEnd, stopReading, joinReading, unjoin, hideMe, showMe, story, progress, dropReading, newPoll, closePoll, dropPoll }[d.do]();
      else if (d.vote) await change({ vote: Number(d.vote), at: open.poll.at });
      else if (d.join || d.unask) {
        const { club } = await call('PUT', '', { id: id || Number(d.unask), on: Boolean(d.join) });
        if (club.joined) { data = null; if (at.t === 'club') await show(at); else await go({ t: 'club', id }); }
        else { update(club); paint(); window.rbToast(club.asked ? 'Pedido enviado para quem administra o clube' : 'Pedido cancelado'); }
      }
    } catch (x) { window.rbPopup({ title: 'Não deu certo', text: x.message }); }
    b.disabled = false;
  });
  root.addEventListener('submit', e => { if (e.target.matches('[data-say]')) { e.preventDefault(); say(e.target); } });
  root.addEventListener('input', e => { if (e.target.name === 'page') spoil = Number(e.target.value) || 0; if (e.target.matches('[data-say] textarea')) { draft = e.target.value; e.target.style.height = ''; e.target.style.height = `${Math.min(e.target.scrollHeight, 130)}px`; } });
  root.addEventListener('keydown', e => { if (e.target.matches('[data-say] textarea') && e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } }); // no celular, Enter pula linha
  // Link compartilhado (/clube?c=<id>): sem conta, guarda o clube e abre depois do login.
  const u = new URL(location.href), member = document.body.classList.contains('is-member');
  if (/^\d+$/.test(u.searchParams.get('c') || '')) { sessionStorage.setItem('rb_club', u.searchParams.get('c')); u.searchParams.delete('c'); history.replaceState(history.state, '', u); if (!member) window.rbToast('Entre com o Google para ver o clube'); }
  const linked = member && Number(sessionStorage.getItem('rb_club'));
  if (linked) { sessionStorage.removeItem('rb_club'); window.rbOpenClub(linked); }
  else if (document.body.dataset.view === 'club') show(saved());
})();
