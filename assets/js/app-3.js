// Estúdio: cartões de fonte e "Publicar no feed".
(() => {
  document.querySelectorAll('.rbs-src[data-src]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.src === 'maratona') document.getElementById('launchMaratonaBtn')?.click();
    else if (b.dataset.src === 'generic') document.getElementById('launchGenericBtn')?.click();
    else document.getElementById('launchSingleBtn')?.click();
  }));
  document.getElementById('studioPublishBtn').addEventListener('click', () => {
    if (!window.rbMe) { window.rbPost && window.rbPost({}); return; } // rbPost pede o login
    const btn = document.getElementById('studioPublishBtn');
    if (btn.textContent.includes('adesivo')) {
      btn.disabled = true;
      window.rbStudioSticker().then(s => s ? window.rbPost({ sticker: s }) : window.rbPopup({ title: 'Não foi possível gerar o adesivo', text: 'A capa pode estar bloqueada pelo site de origem. Troque a capa ou envie uma foto dela.' })).finally(() => { btn.disabled = false; });
      return;
    }
    const d = window.rbStudioPost && window.rbStudioPost();
    if (d) window.rbPost(d);
  });
})();
