// Abre o site sem internet: guarda só a página e os scripts, nunca /api (os dados da conta ficam com o app-2.js).
// Com internet vale sempre a versão do servidor; a guardada só entra se a rede falhar ou demorar demais.
const CASCA = 'rb-casca', FONTES = 'rb-fontes', ESPERA = 4000;
const ARQUIVOS = ['/', '/assets/js/i18n.js', ...[7, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15].map(n => `/assets/js/app-${n}.js`)]; // os mesmos <script> do index.html (tests/sem-internet.test.js confere)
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

// Notificação no celular. O aviso chega vazio (functions/_push.js): aqui busca a notificação mais nova e mostra.
// Texto: o nome de quem fez no título e o que fez embaixo, no idioma que a página guardou em rb-pref (/lang).
const NOTA = {
  follow_request: 'pediu para seguir você', follow: 'começou a seguir você', like: 'curtiu seu post', repost: 'repostou seu post',
  quote: 'repostou seu post com comentário', comment: 'comentou no seu post', mention: 'mencionou você em um comentário',
  reply: 'respondeu seu comentário', comment_quote: 'repostou seu comentário', comment_like: 'curtiu seu comentário',
  contact: 'mandou uma mensagem pelo Contato', // só para quem criou o site
};
async function dicionario() {
  const lang = await (await (await caches.open('rb-pref')).match('/lang'))?.text().catch(() => '') || 'pt-BR';
  if (lang === 'pt-BR' || !/^[a-zA-Z-]{2,5}$/.test(lang)) return {};
  try { return JSON.parse((await (await fetch(`/assets/i18n/${lang}.js`)).text()).match(/rbI18nLoad\((\{[\s\S]*\})\);/)[1]); } catch { return {}; }
}
const curto = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
async function avisar() {
  const [D, r] = await Promise.all([dicionario(), fetch('/api/notifications').then(x => x.ok ? x.json() : null).catch(() => null)]);
  const t = s => D[s] || s, n = (r?.items || []).filter(x => x.unread && NOTA[x.type]).sort((a, b) => b.at - a.at)[0];
  const extra = n && curto(n.text || n.title || n.postBody, 80);
  // Sem nada novo para mostrar (saiu da conta, ou já viu no site): o iPhone exige uma notificação para cada aviso, então vai a genérica.
  return self.registration.showNotification(n ? n.name : 'RetroBook', {
    body: n ? `${t(NOTA[n.type])}${extra ? `: “${extra}”` : ''}` : t('Você tem notificações novas.'),
    icon: n?.avatar || '/assets/icon-only.png', badge: '/assets/icon-only.png', tag: 'rb-nota', renotify: true, data: { url: '/feed#notificacoes' },
  });
}
self.addEventListener('push', e => e.waitUntil(avisar()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = e.notification.data?.url || '/', abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aba = abertas.find(c => new URL(c.url).origin === location.origin);
    if (aba) { await aba.focus(); return aba.postMessage({ rb: 'notificacoes' }); }
    return self.clients.openWindow(url);
  })());
});
