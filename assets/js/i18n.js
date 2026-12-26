// Idioma do site. O texto do código é o português do Brasil; nos outros idiomas o dicionário (assets/i18n/<idioma>.js)
// troca o texto na tela, nos atributos (placeholder, title, aria-label, alt), nos avisos e nas artes do Estúdio (canvas).
// Escolha: a salva em Configurações (rb_lang neste aparelho) > idioma do celular/navegador > pt-BR. O nome RetroBook nunca muda.
(function () {
  var LANGS = ['pt-BR', 'pt-PT', 'en', 'es', 'it', 'fr', 'ru'];
  function pick(list) {
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i] || '').toLowerCase(), b = l.split('-')[0];
      if (b === 'pt') return /^pt-(br)?$/.test(l) || l === 'pt' ? 'pt-BR' : 'pt-PT';
      if (LANGS.indexOf(b) > 0) return b;
    }
    return 'pt-BR';
  }
  var saved = null; try { saved = localStorage.getItem('rb_lang'); } catch (e) {}
  var lang = LANGS.indexOf(saved) >= 0 ? saved : pick(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);
  window.rbLangs = LANGS;
  window.rbLangSaved = LANGS.indexOf(saved) >= 0 ? saved : '';
  window.rbLang = lang;
  window.rbT = function (s) { return s; };
  window.rbSetLang = function (v) { try { if (v) localStorage.setItem('rb_lang', v); else localStorage.removeItem('rb_lang'); } catch (e) {} location.reload(); };
  document.documentElement.lang = lang;
  document.addEventListener('change', function (e) { if (e.target.name === 'rb-lang') window.rbSetLang(e.target.value); });
  if (lang === 'pt-BR') return;

  // Datas e números que o código formata em pt-BR saem no idioma escolhido.
  var fix = function (l) { return l === 'pt-BR' || l === 'pt' ? lang : l; };
  [[Date.prototype, ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString']], [Number.prototype, ['toLocaleString']]].forEach(function (p) {
    p[1].forEach(function (m) { var o = p[0][m]; p[0][m] = function (l, opt) { return o.call(this, fix(l), opt); }; });
  });
  ['DateTimeFormat', 'NumberFormat', 'RelativeTimeFormat', 'PluralRules', 'ListFormat'].forEach(function (k) {
    var O = Intl[k]; if (!O) return;
    var W = function (l, opt) { return new O(fix(l), opt); };
    W.prototype = O.prototype; W.supportedLocalesOf = O.supportedLocalesOf; Intl[k] = W;
  });

  window.rbI18nLoad = function (D) {
    var cap = D['@cap'] || {}, exact = new Map(), lower = new Map(), pats = [], cache = new Map();
    delete D['@cap'];
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    Object.keys(D).forEach(function (k) {
      var v = D[k];
      if (!/\{\d+\}/.test(k)) { exact.set(k, v); if (!lower.has(k.toLowerCase())) lower.set(k.toLowerCase(), v); return; }
      var lit = k.replace(/\{\d+\}/g, '');
      if (lit.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 5) return; // "{0} de {1}" pegaria qualquer frase
      var idx = [], re = '^' + k.split(/(\{\d+\})/).map(function (p) { var m = /^\{(\d+)\}$/.exec(p); if (m) { idx.push(+m[1]); return '(.+?)'; } return esc(p); }).join('') + '$';
      var chunk = lit.split(/\s{2,}|\{|\}/).sort(function (a, b) { return b.length - a.length; })[0].trim().toLowerCase();
      pats.push({ re: new RegExp(re, 'i'), idx: idx, v: v, chunk: chunk, n: lit.length });
    });
    pats.sort(function (a, b) { return b.n - a.n; });

    var MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    var DATE = /^(?:(\d{1,2}) de )?([a-zç]+)\.?(?:(?: de |\/| )(\d{4}))?$/i;
    function date(s) { // "Junho de 2026", "3 de jun", "Dezembro" etc. montados à mão no código
      var m = DATE.exec(s); if (!m || (!m[1] && !m[3])) return null;
      var w = m[2].toLowerCase(), mi = MONTHS.indexOf(w), short = mi < 0; if (short) mi = SHORT.indexOf(w); if (mi < 0) return null;
      var o = { month: short ? 'short' : 'long' }; if (m[1]) o.day = 'numeric'; if (m[3]) o.year = 'numeric';
      var r = new Intl.DateTimeFormat(lang, o).format(new Date(+(m[3] || 2000), mi, +(m[1] || 1)));
      return s[0] === s[0].toUpperCase() && !m[1] ? r.charAt(0).toUpperCase() + r.slice(1) : r;
    }
    function shape(src, v) { // MAIÚSCULAS e Inicial maiúscula como no original
      if (src === src.toUpperCase() && src !== src.toLowerCase()) return v.toUpperCase();
      return v;
    }
    function word(core, deep) {
      var v = exact.get(core); if (v != null) return v;
      v = lower.get(core.toLowerCase());
      if (v != null) { if (core === core.toUpperCase() || core[0] !== core[0].toUpperCase()) return shape(core, v); return v.charAt(0).toUpperCase() + v.slice(1); }
      if (deep > 2 || core.length > 300) return null;
      var d = date(core); if (d) return d;
      var lc = core.toLowerCase();
      for (var i = 0; i < pats.length; i++) {
        var p = pats[i]; if (p.chunk && lc.indexOf(p.chunk) < 0) continue;
        var m = p.re.exec(core); if (!m) continue;
        return shape(core, p.v.replace(/\{(\d+)\}/g, function (_, n) {
          var g = m[p.idx.indexOf(+n) + 1]; if (g == null) return '';
          return g in cap ? cap[g] : (word(g.trim(), deep + 1) || g);
        }).replace(/^\s+/, ''));
      }
      var n = /^([\d.,%+×]+\s+)(.+)$/.exec(core) || /^(.+?)(\s+[\d.,%]+)$/.exec(core);
      if (n) { var a = /\d/.test(n[1]) ? n[2] : n[1], r = word(a, deep + 1); if (r != null) return /\d/.test(n[1]) ? n[1] + r : r + n[2]; }
      return null;
    }
    var EDGE = /^([\s·•|–—:,.\-]*)([\s\S]*?)([\s·•|–—:]*)$/;
    function tr(s) {
      if (typeof s !== 'string' || s.length < 2) return s;
      var c = cache.get(s); if (c != null) return c;
      var m = EDGE.exec(s), core = m[2].replace(/\s+/g, ' '), out = s;
      if (core && /[A-Za-zÀ-ÿ]/.test(core)) { var r = word(core, 0); if (r != null) out = m[1] + r + m[3]; }
      if (cache.size > 20000) cache.clear();
      cache.set(s, out); return out;
    }
    window.rbT = tr;

    // Tela: textos e atributos, também os que aparecem depois.
    var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, NOSCRIPT: 1 }, ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
    var off = function (el) { return el.closest && el.closest('[data-no-i18n],[contenteditable="true"]'); };
    function text(n) {
      var p = n.parentNode; if (!p || SKIP[p.nodeName] || off(p)) return;
      var o = tr(n.data); if (o !== n.data) n.data = o;
    }
    function attrs(e) {
      for (var i = 0; i < ATTRS.length; i++) { var v = e.getAttribute(ATTRS[i]); if (v) { var o = tr(v); if (o !== v) e.setAttribute(ATTRS[i], o); } }
      if (e.nodeName === 'INPUT' && /^(button|submit)$/i.test(e.type) && e.value) { var t = tr(e.value); if (t !== e.value) e.value = t; }
    }
    function walk(root) {
      if (root.nodeType === 3) return text(root);
      if (root.nodeType !== 1 || SKIP[root.nodeName] || off(root)) return;
      attrs(root);
      var w = document.createTreeWalker(root, 5, { acceptNode: function (n) { return n.nodeType === 1 && (SKIP[n.nodeName] || n.hasAttribute('data-no-i18n')) ? 2 : 1; } }), n;
      while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n);
    }
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === 'childList') for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
        else if (r.type === 'characterData') text(r.target);
        else if (r.target.nodeType === 1 && !off(r.target)) attrs(r.target);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat('value') });
    walk(document.documentElement);
    document.addEventListener('DOMContentLoaded', function () { walk(document.documentElement); });

    // Avisos do navegador e artes desenhadas no canvas.
    ['alert', 'confirm', 'prompt'].forEach(function (k) { var o = window[k]; window[k] = function (m, d) { return o.call(window, tr(m), d); }; });
    [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (C) {
      if (!C) return;
      ['fillText', 'strokeText', 'measureText'].forEach(function (k) {
        var o = C.prototype[k]; C.prototype[k] = function (t) { var a = Array.prototype.slice.call(arguments); a[0] = tr(String(t)); return o.apply(this, a); };
      });
    });
  };
  document.write('<script src="/assets/i18n/' + lang + '.js"><\/script>');
})();
