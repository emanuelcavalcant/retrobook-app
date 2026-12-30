// Estúdio: "Publicar no feed".
(() => {
  document.getElementById('studioPublishBtn').addEventListener('click', () => {
    if (!window.rbMe) { window.rbPost && window.rbPost({}); return; } // rbPost pede o login
    const btn = document.getElementById('studioPublishBtn');
    if (btn.dataset.sticker) {
      btn.disabled = true;
      window.rbStudioSticker().then(s => s ? window.rbPost({ sticker: s }) : window.rbPopup({ title: 'Não foi possível gerar o adesivo', text: 'A capa pode estar bloqueada pelo site de origem. Troque a capa ou envie uma foto dela.' })).finally(() => { btn.disabled = false; });
      return;
    }
    const d = window.rbStudioPost && window.rbStudioPost();
    if (d) window.rbPost(d);
  });
})();
