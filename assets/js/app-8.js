// Leitor do código de barras (ISBN) com a câmera. Qualquer botão [data-scan] dentro de uma busca de livro abre a câmera;
// o número lido vai para o campo `q` desse formulário, que busca sozinho. A imagem é lida no aparelho: nada é gravado nem enviado.
(() => {
  const APK = 'https://github.com/emanuelcavalcant/retrobook-app/releases/latest/download/RetroBook.apk';
  // O app novo se apresenta como "RetroBookCamera" (capacitor.config.json) e pede a câmera; o antigo não tem essa permissão.
  const inApp = () => !!window.Capacitor?.isNativePlatform?.(), oldApp = () => inApp() && !/RetroBookCamera/.test(navigator.userAgent);
  const X = '<button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

  let zxing;
  const loadZxing = () => zxing ||= new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = '/assets/js/zxing-0.23.0.min.js';
    s.onload = () => ok(window.ZXing); s.onerror = () => { zxing = null; s.remove(); fail(new Error('zxing')); };
    document.head.append(s);
  });
  // Devolve uma função que lê um <canvas> e dá o número do código, ou ''. Usa o leitor do aparelho; sem ele (iPhone, computador), a biblioteca ZXing.
  async function makeReader() {
    try {
      if ((await window.BarcodeDetector?.getSupportedFormats())?.includes('ean_13')) {
        const det = new window.BarcodeDetector({ formats: ['ean_13'] });
        await det.detect(Object.assign(document.createElement('canvas'), { width: 32, height: 32 })); // há aparelho que anuncia o leitor e falha ao usar
        return async c => (await det.detect(c)).map(x => x.rawValue).sort((a, b) => /^97[89]/.test(b) - /^97[89]/.test(a))[0] || '';
      }
    } catch {}
    const Z = await loadZxing(), r = new Z.MultiFormatReader();
    r.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13]], [Z.DecodeHintType.TRY_HARDER, true]]));
    return async c => { try { return r.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText(); } catch { return ''; } };
  }

  const WHY = {
    NotAllowedError: () => ['A câmera está bloqueada', inApp() ? 'Abra as configurações do celular, toque em Apps, RetroBook, Permissões e permita a câmera. Depois tente de novo.' : 'Permita a câmera para o RetroBook nas configurações do navegador e tente de novo.'],
    NotFoundError: () => ['Nenhuma câmera encontrada', 'Este aparelho não tem uma câmera disponível.'],
    NotReadableError: () => ['A câmera está em uso', 'Feche os outros aplicativos que usam a câmera e tente de novo.'],
  };
  const other = () => ['Não foi possível abrir a câmera', 'Confira a sua conexão e tente de novo. Se continuar, abra o RetroBook em outro navegador.'];

  // Abre a câmera e devolve o ISBN lido, ou null se a pessoa fechar.
  const scanIsbn = () => new Promise(resolve => {
    let isbn = null, stream = null, open = true;
    window.rbOpenDialog('Ler código de barras', `<div class="rbp-scan">
      <div class="rbp-dlg-head"><h3>Ler código de barras</h3>${X}</div>
      <div class="rbp-scan-view"><video playsinline muted></video><i aria-hidden="true"></i></div>
      <p class="rbp-hint" data-msg aria-live="polite">Abrindo a câmera…</p>
      <button type="button" class="rbp-chipbtn" data-close>Digitar o ISBN</button></div>`, async d => {
      const video = d.querySelector('video'), msg = d.querySelector('[data-msg]');
      const stop = () => stream?.getTracks().forEach(t => t.stop());
      d.addEventListener('close', () => { open = false; stop(); resolve(isbn); });
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem câmera');
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, advanced: [{ focusMode: 'continuous' }] } });
        if (!open) return stop(); // fechou enquanto o celular perguntava da permissão
        video.srcObject = stream; await video.play();
        const read = await makeReader();
        msg.textContent = 'Aponte para o código de barras atrás do livro.';
        const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
        let last = '';
        while (open) {
          const k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
          if (video.videoWidth) {
            c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k);
            g.drawImage(video, 0, 0, c.width, c.height);
            const code = await read(c).catch(() => '');
            if (/^97[89]\d{10}$/.test(code)) {
              if (code === last) { isbn = code; navigator.vibrate?.(60); return d.close(); } // duas leituras iguais seguidas: evita ISBN errado
              last = code;
            } else if (code) msg.textContent = 'Esse não é o código do livro. Procure o que começa com 978 ou 979.';
          }
          await new Promise(r => setTimeout(r, 120));
        }
      } catch (e) {
        stop(); if (!open) return;
        const [t, p] = (WHY[e.name] || other)();
        d.querySelector('.rbp-scan-view').remove();
        d.querySelector('h3').textContent = t; msg.textContent = p;
      }
    });
  });

  const askUpdate = () => window.rbOpenDialog('Atualize o aplicativo', `<div class="rbp-scan">
    <div class="rbp-dlg-head"><h3>Atualize o aplicativo</h3>${X}</div>
    <p class="rbp-hint">Para buscar livros pela câmera, você precisa da versão nova do RetroBook. Toque em Baixar atualização, abra o arquivo e instale por cima. Seus livros continuam na sua conta.</p>
    <a class="gf-pill" href="${APK}">Baixar atualização</a>
    <button type="button" class="rbp-chipbtn" data-close>Agora não</button></div>`);

  document.addEventListener('click', async e => {
    const form = e.target.closest('[data-scan]')?.closest('form'); if (!form) return;
    if (oldApp()) return askUpdate();
    const isbn = await scanIsbn(); if (!isbn || !form.isConnected) return;
    form.elements.q.value = isbn; form.requestSubmit();
  });
})();
