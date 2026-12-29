// Contato: a janela para avisar de um erro ou mandar uma ideia, com até 3 imagens. Abre no Menu e em Configurações > Conta. A mensagem vai para o painel do dono (functions/api/contact.js).
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', MAX = 3;
  const vazio = () => ({ kind: 'erro', email: null, body: '', fotos: [] });
  let r = vazio(); // o que já foi escrito continua aqui se a janela fechar sem querer
  // Print de celular é grande: 1600 px no lado maior bastam para ler
  const menor = async file => {
    const img = new Image(), url = URL.createObjectURL(file);
    try {
      img.src = url; await img.decode(); const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const blob = await window.rbWebp(c); if (!blob) throw 0; return blob;
    } finally { URL.revokeObjectURL(url); }
  };
  const topo = t => `<div class="mt-folha-topo"><h3>${t}</h3><button type="button" class="mt-x" data-close aria-label="Fechar">${X}</button></div>`;
  function abre() {
    const me = window.rbMe; if (!me) return; r.email ??= me.email || '';
    window.rbOpenDialog('Contato', `<form class="mt-folha ct" novalidate>${topo('Contato')}
      <fieldset class="rbp-seg ct-tipo"><legend style="position:absolute;left:-9999px">Assunto</legend>${[['erro', 'Um erro'], ['ideia', 'Uma ideia'], ['outro', 'Outro']].map(([v, t]) => `<label><input type="radio" name="kind" value="${v}" ${r.kind === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>
      <textarea name="body" maxlength="3000" rows="4" aria-label="Sua mensagem"></textarea>
      <div class="ct-fotos"></div>
      <label class="ct-mail"><span>Seu e-mail, para a resposta</span><input type="email" name="email" maxlength="200" autocomplete="email"></label>
      <p class="ct-nota">Seu nome, seu @ e o modelo do aparelho vão junto.</p>
      <p class="rbp-err" role="alert" hidden></p><button type="submit" class="mt-bt">Enviar</button></form>`, d => {
      const form = d.querySelector('form'), txt = form.elements.body, mail = form.elements.email, fotos = d.querySelector('.ct-fotos'), err = d.querySelector('.rbp-err'), bt = d.querySelector('[type="submit"]'), urls = [];
      const erro = t => { err.textContent = t; err.hidden = !t; };
      const dica = () => { txt.placeholder = { erro: 'O que aconteceu e em que tela?', ideia: 'O que você gostaria de ver no RetroBook?', outro: 'Escreva a sua mensagem' }[r.kind]; };
      const pinta = () => {
        urls.splice(0).forEach(u => URL.revokeObjectURL(u));
        fotos.innerHTML = r.fotos.map((b, i) => { const u = URL.createObjectURL(b); urls.push(u); return `<span><img src="${u}" alt="Imagem anexada"><button type="button" data-i="${i}" aria-label="Tirar imagem">${X}</button></span>`; }).join('')
          + (r.fotos.length < MAX ? '<label class="ct-mais"><input type="file" accept="image/*" multiple><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-4 3 2 4-4 4 4"/></svg><b>Anexar imagem</b></label>' : '');
      };
      txt.value = r.body; mail.value = r.email; dica(); pinta();
      txt.addEventListener('input', () => { r.body = txt.value; }); mail.addEventListener('input', () => { r.email = mail.value; });
      fotos.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { r.fotos.splice(Number(b.dataset.i), 1); pinta(); fotos.querySelector('input, button').focus(); } });
      form.addEventListener('change', async e => {
        if (e.target.name === 'kind') { r.kind = e.target.value; return dica(); }
        if (e.target.type !== 'file') return;
        const l = [...e.target.files], cabe = MAX - r.fotos.length; erro(l.length > cabe ? 'Dá para mandar até 3 imagens.' : ''); bt.disabled = true;
        for (const f of l.slice(0, cabe)) await menor(f).then(b => r.fotos.push(b), () => erro('Não foi possível abrir essa imagem.'));
        bt.disabled = false; pinta();
      });
      form.addEventListener('submit', async e => {
        e.preventDefault(); if (bt.disabled) return; erro('');
        if (!r.body.trim()) { erro('Escreva a sua mensagem.'); return txt.focus(); }
        if (!mail.value.trim() || !mail.checkValidity()) { erro('Confira o seu e-mail.'); return mail.focus(); }
        const f = new FormData(); f.set('kind', r.kind); f.set('email', r.email.trim()); f.set('body', r.body); r.fotos.forEach(b => f.append('image', b));
        bt.disabled = true; bt.textContent = 'Enviando…';
        try {
          const a = await fetch('/api/contact', { method: 'POST', credentials: 'same-origin', body: f }).catch(() => { throw new Error('Sem internet agora. Tente de novo quando a conexão voltar.'); }), j = await a.json().catch(() => ({}));
          if (!a.ok) throw new Error(j.error || 'Não foi possível enviar agora. Tente de novo mais tarde.');
          const para = r.email.trim(); r = vazio(); d.innerHTML = `<div class="mt-folha">${topo('Mensagem enviada')}<p class="ct-nota">Obrigado por escrever. Se precisar de resposta, ela chega em <b data-no-i18n>${esc(para)}</b>.</p><button type="button" class="mt-bt" data-close>Entendi</button></div>`; d.querySelector('.mt-bt').focus();
        } catch (x) { erro(x.message); bt.disabled = false; bt.textContent = 'Enviar'; }
      });
      d.addEventListener('close', () => urls.forEach(u => URL.revokeObjectURL(u)));
    });
  }
  window.rbContact = abre;
  document.addEventListener('click', e => { if (e.target.closest('[data-contato]')) abre(); });
})();
