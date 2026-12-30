/* Ad measurement (the Meta pixel) runs only with the visitor's say. Shared by every page.

   - Europe, the UK and Switzerland: nothing from Meta loads until the visitor accepts.
   - Elsewhere: it loads, the visitor is told once (the notice leaves by itself) and can turn it off,
     there or on /privacy/.
   - A browser that sends Global Privacy Control counts as "off" until the visitor accepts here.

   The choice is kept in this browser (localStorage "consent_ads": "yes" or "no").
   Pages call px(event, params, options, done) instead of fbq(); /privacy/ uses Consent. */
(function (w, d) {
  'use strict';
  var PIXEL = '2394517108026020', KEY = 'consent_ads', SEEN = 'consent_seen';
  var me = d.currentScript;

  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  // The browser's time zone says where the visitor is. Unknown counts as "ask".
  var ASK = !tz || /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)$|Africa\/Ceuta$|Arctic\/Longyearbyen$|Asia\/(Nicosia|Famagusta)$|America\/(Cayenne|Guadeloupe|Marigot|Martinique)$|Indian\/(Mayotte|Reunion)$)/.test(tz);
  var GPC = false;
  try { GPC = navigator.globalPrivacyControl === true; } catch (e) {}

  var choice = '';
  try { var v = localStorage.getItem(KEY); if (v === 'yes' || v === 'no') choice = v; } catch (e) {}

  // "on": the pixel runs. "off": it doesn't. "pending": waiting for the visitor's answer.
  var state = function () { return choice === 'yes' ? 'on' : choice === 'no' ? 'off' : ASK ? 'pending' : GPC ? 'off' : 'on'; };

  var loaded = false, queue = [];
  var fire = function (e) { try { w.fbq.apply(w, e.a); if (e.done) e.done(); } catch (x) {} };
  function load() {
    if (loaded) { try { w.fbq('consent', 'grant'); } catch (x) {} return; }
    loaded = true;
    /* Meta's own loader */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(w, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    w.fbq('init', PIXEL);
    w.fbq('track', 'PageView');
    var q = queue; queue = [];
    for (var i = 0; i < q.length; i++) fire(q[i]);
  }
  // forget cookies and stored values, on this host and on the domain above it
  function forget(cookies, stored) {
    var parts = location.hostname.split('.');
    for (var n = 0; n < cookies.length; n++) {
      d.cookie = cookies[n] + '=; Max-Age=0; path=/';
      for (var i = 0; i < parts.length - 1; i++) d.cookie = cookies[n] + '=; Max-Age=0; path=/; domain=.' + parts.slice(i).join('.');
    }
    try { for (var k = 0; k < stored.length; k++) localStorage.removeItem(stored[k]); } catch (e) {}
  }
  function stop() {
    queue = [];
    if (loaded) { try { w.fbq('consent', 'revoke'); } catch (x) {} }
    forget(['_fbp', '_fbc'], ['lastExternalReferrer', 'lastExternalReferrerTime']);
  }
  // The site used a Whop tracker until December 2026. What it left in returning browsers goes.
  forget(['_wuid', '_wuid_link'], ['_wuid', '_wuid_link_domain', '_wsc', '_wsc_probed_at', '_wfp']);

  // An event for Meta. Sent now, kept until the visitor answers, or dropped. done() runs once it is sent.
  w.px = function (name, params, opts, done) {
    var e = { a: ['track', name, params || {}].concat(opts ? [opts] : []), done: done }, s = state();
    if (s === 'on') { load(); fire(e); } else if (s === 'pending') queue.push(e);
  };

  var bar = null;
  function hide() { if (bar) { var b = bar; bar = null; b.classList.remove('on'); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 400); } }
  function set(yes) {
    choice = yes ? 'yes' : 'no';
    try { localStorage.setItem(KEY, choice); } catch (e) {}
    if (yes) load(); else stop();
    hide();
    try { d.dispatchEvent(new Event('consentchange')); } catch (e) {}
  }
  w.Consent = { state: state, asks: ASK, set: set };

  if (state() === 'on') load();

  /* The notice: a small card, bottom left on wide screens and under the top bar on phones.
     It leaves the buy buttons and the reseller's badge (bottom right) in view. */
  var TEXT = {
    en: { ask: 'We use a Meta cookie to measure our ads, only if you accept.', tell: 'This site uses a Meta cookie to measure its ads.', yes: 'Accept', no: 'Decline', ok: 'OK', off: 'Turn off', more: 'Privacy', name: 'Cookies' },
    es: { ask: 'Usamos una cookie de Meta para medir nuestros anuncios, solo si aceptas.', tell: 'Este sitio usa una cookie de Meta para medir sus anuncios.', yes: 'Aceptar', no: 'Rechazar', ok: 'Entendido', off: 'Desactivar', more: 'Privacidad', name: 'Cookies' },
    zh: { ask: '我们使用 Meta 的 Cookie 衡量广告效果，仅在你同意后启用。', tell: '本网站使用 Meta 的 Cookie 衡量广告效果。', yes: '接受', no: '拒绝', ok: '知道了', off: '关闭', more: '隐私', name: 'Cookie' }
  };
  var CSS = '.ck{--ckm:clamp(12px,calc(20 * var(--u,1px)),28px);position:fixed;z-index:90;left:var(--ckm);bottom:calc(var(--ckm) + env(safe-area-inset-bottom,0px));'
    + 'width:min(calc(100vw - var(--ckm) - 92px),clamp(280px,calc(440 * var(--u,1px)),560px));padding:clamp(14px,calc(18 * var(--u,1px)),24px);'
    + 'border-radius:clamp(12px,calc(16 * var(--u,1px)),20px);background:#0F1110;color:#F7F4EC;border:1px solid rgba(247,244,236,.2);box-shadow:0 14px 44px rgba(0,0,0,.38);'
    + 'font:500 clamp(14px,calc(15 * var(--u,1px)),18px)/1.4 "Helvetica Neue",Helvetica,"Inter Tight",Arial,sans-serif;letter-spacing:0;text-transform:none;text-align:left;'
    + 'opacity:0;transform:translateY(10px);transition:opacity .35s,transform .35s cubic-bezier(.2,.8,.2,1)}'
    + '.ck.on{opacity:1;transform:none}'
    + '.ck p{margin:0;text-wrap:pretty}'
    + '.ck div{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:clamp(10px,calc(14 * var(--u,1px)),18px)}'
    + '.ck button{font:inherit;font-weight:800;min-height:42px;padding:0 1.1em;border-radius:8px;border:1.5px solid #F7F4EC;background:#F7F4EC;color:#0F1110;cursor:pointer}'
    + '.ck button + button{background:transparent;color:#F7F4EC}'
    + '.ck button:focus-visible,.ck a:focus-visible{outline:2px solid #5BE3A4;outline-offset:3px}'
    + '.ck a{color:inherit;font-weight:700;text-underline-offset:3px;white-space:nowrap}'
    // phones: under the top bar, so the buy button at the bottom of the first screen stays free
    + '@media (max-width:899px){.ck{top:calc(max(56px,calc(72 * var(--u,1px))) + env(safe-area-inset-top,0px) + var(--ckm));bottom:auto;right:var(--ckm);width:auto;transform:translateY(-10px)}}'
    // wide screens: one low row, so it sits over the bottom edge and not over the page's text
    + '@media (min-width:900px){.ck{display:flex;align-items:center;gap:clamp(14px,calc(22 * var(--u,1px)),30px);width:auto;max-width:calc(100vw - var(--ckm) - 110px);padding-top:clamp(10px,calc(12 * var(--u,1px)),16px);padding-bottom:clamp(10px,calc(12 * var(--u,1px)),16px)}'
    + '.ck p{max-width:31em}.ck div{flex:none;flex-wrap:nowrap;margin-top:0}}'
    + '@media (prefers-reduced-motion:reduce){.ck{transition:none}}';

  function lang() { var l = (d.documentElement.lang || 'en').slice(0, 2); return TEXT[l] ? l : 'en'; }
  function fill() {
    if (!bar) return;
    var l = lang(), t = TEXT[l], ask = state() === 'pending', p = bar.firstChild, k = bar.children[1].children;
    bar.setAttribute('aria-label', t.name);
    p.firstChild.textContent = (ask ? t.ask : t.tell) + ' ';
    p.lastChild.textContent = t.more;
    p.lastChild.href = '/privacy/?lang=' + l;
    k[0].textContent = ask ? t.yes : t.ok;
    k[1].textContent = ask ? t.no : t.off;
  }
  function show() {
    if (bar || choice || state() === 'off' || !d.body) return;
    var ask = state() === 'pending';
    try { if (!ask && localStorage.getItem(SEEN)) return; } catch (e) {}
    var st = d.createElement('style'); st.textContent = CSS; d.head.appendChild(st);
    bar = d.createElement('aside'); bar.className = 'ck'; bar.setAttribute('data-dyn', '');
    var p = d.createElement('p'), row = d.createElement('div'), y = d.createElement('button'), n = d.createElement('button'), a = d.createElement('a');
    y.type = n.type = 'button';
    y.addEventListener('click', function () { set(true); });
    n.addEventListener('click', function () { set(false); });
    p.appendChild(d.createElement('span')); p.appendChild(a);
    row.appendChild(y); row.appendChild(n);
    bar.appendChild(p); bar.appendChild(row);
    fill();
    d.body.appendChild(bar);
    var b = bar; setTimeout(function () { b.classList.add('on'); }, 60);
    // A question waits for its answer. A notice has been read after a while: it leaves and doesn't come back.
    if (!ask) setTimeout(function () { if (bar === b) { try { localStorage.setItem(SEEN, '1'); } catch (e) {} hide(); } }, 12000);
  }
  if (!me || me.getAttribute('data-notice') !== 'off') {
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', show); else show();
    d.addEventListener('langchange', fill);
  }
})(window, document);
