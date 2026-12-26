// Abre o site sem internet: guarda só a página e os scripts, nunca /api (os dados da conta ficam com o app-2.js).
// Com internet vale sempre a versão do servidor; a guardada só entra se a rede falhar ou demorar demais.
const CASCA = 'rb-casca', FONTES = 'rb-fontes', ESPERA = 4000;
const ARQUIVOS = ['/', '/assets/js/i18n.js', ...[7, 1, 2, 3, 4, 5, 6, 8, 9, 10].map(n => `/assets/js/app-${n}.js`)]; // os mesmos <script> do index.html (tests/sem-internet.test.js confere)
let lento = 0; // rede ruim: até esta hora usa direto o que está guardado, para a página e os scripts serem da mesma versão

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil((async () => {
  const c = await caches.open(CASCA); await c.addAll(ARQUIVOS.map(f => new Request(f, { cache: 'reload' })));
  const css = (await (await c.match('/')).text()).match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)?.[0].replaceAll('&amp;', '&');
  if (css) await fetch(css, { signal: AbortSignal.timeout?.(ESPERA) }).then(async r => r.ok && (await caches.open(FONTES)).put(css, r)).catch(() => {}); // sem as fontes o site abre igual, com as do aparelho
})()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function buscar(e, chave) {
  const caixa = await caches.open(CASCA), velho = await caixa.match(chave);
  if (velho && Date.now() < lento) return velho;
  const rede = fetch(e.request).then(r => {
    if (r.ok && !r.redirected && r.type === 'basic') e.waitUntil(caixa.put(chave, r.clone()).catch(() => {}));
    return r;
  });
  if (!velho) return rede;
  const guardado = () => { lento = Date.now() + 30e3; return velho; };
  return Promise.race([rede.catch(guardado), new Promise(ok => setTimeout(ok, ESPERA)).then(() => null)]).then(r => { if (r) return r; rede.catch(() => {}); return guardado(); });
}

// Fontes do Google: a lista delas segura o desenho da página inteira, então vale a guardada na hora; sem ela, espera só um pouco.
async function fonte(e, lista) {
  const caixa = await caches.open(FONTES), velho = await caixa.match(e.request.url);
  if (velho && !lista) return velho;
  const rede = fetch(e.request.url).then(r => { if (r.ok) e.waitUntil(caixa.put(e.request.url, r.clone()).catch(() => {})); return r; });
  if (velho) { e.waitUntil(rede.catch(() => {})); return velho; }
  return lista ? Promise.race([rede, new Promise(ok => setTimeout(ok, ESPERA)).then(() => new Response('', { headers: { 'Content-Type': 'text/css' } }))]) : rede;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(fonte(e, u.hostname === 'fonts.googleapis.com'));
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') { if (!/^\/(privacidade|docs|assets\/|sw\.js)/.test(u.pathname)) e.respondWith(buscar(e, '/')); } // todas as páginas são o mesmo index.html
  else if (u.pathname.startsWith('/assets/')) e.respondWith(buscar(e, u.pathname));
});
