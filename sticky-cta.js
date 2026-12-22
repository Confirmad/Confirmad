/* Mobile booking bar, fixed at the bottom of the screen: "Book a visit · €59.99",
   or "Start the Sprint · €99/€149" on the 30-day Sprint page (price follows
   /config.js). Shows on phones once the visitor has scrolled past the hero.
   Not loaded on the booking form or the thank-you page. Sits above the cookie
   banner while that is open and lifts the WhatsApp button above it. */
(function () {
  var MQ = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
  if (!MQ) return;
  if (/\/(solicitar|busqueda|gracias)\.html$/.test(location.pathname)) return;

  var T = {
    en: { text: 'Book a visit · €59.99', sprint: 'Start the Sprint · ', prefix: '' },
    es: { text: 'Reservar visita · 59,99 €', sprint: 'Empezar el Sprint · ', prefix: '/es' },
    it: { text: 'Prenota la visita · 59,99 €', sprint: 'Inizia lo Sprint · ', prefix: '/it' },
    fr: { text: 'Réserver une visite · 59,99 €', sprint: 'Commencer le Sprint · ', prefix: '/fr' }
  };
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var t = T[lang] || T.en;
  var isSprint = /\/encuentra-piso\.html$/.test(location.pathname);
  var cfg = window.CONFIRMAD_CONFIG || {};
  var sprintValue = cfg.sprintEarlyBird ? 99 : 149;
  var sprintPrice = lang === 'en' ? '€' + sprintValue : sprintValue + ' €';
  var plan = isSprint ? 'sprint' : 'visit';
  var label = isSprint ? t.sprint + sprintPrice : t.text;
  var value = isSprint ? sprintValue : 59.99;

  var css = document.createElement('style');
  css.textContent =
    '.cm-sticky{position:fixed;left:0;right:0;bottom:0;z-index:900;padding:10px 12px calc(10px + env(safe-area-inset-bottom));' +
    'background:var(--card,#fff);border-top:1px solid var(--line,#D7DCD8);box-shadow:0 -10px 24px -16px rgba(22,35,59,.35);' +
    'transform:translateY(110%);transition:transform .25s ease;}' +
    '.cm-sticky.on{transform:none;}' +
    '.cm-sticky a{display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:999px;' +
    'background:#F2C14E;color:#16233B;box-shadow:0 8px 20px -10px rgba(229,174,42,.9);font-family:var(--font,system-ui,sans-serif);font-weight:800;font-size:1rem;text-decoration:none;}' +
    '@media (prefers-reduced-motion: reduce){.cm-sticky{transition:none;}}' +
    '@media (min-width:641px){.cm-sticky,.cm-sticky-spacer{display:none !important;}}';
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.className = 'cm-sticky';
  bar.setAttribute('aria-hidden', 'true');
  var a = document.createElement('a');
  a.href = t.prefix + '/solicitar.html?plan=' + plan;
  a.textContent = label;
  a.setAttribute('data-position', 'sticky_bar');
  a.tabIndex = -1;
  a.addEventListener('click', function () {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'begin_checkout', { plan: plan, position: 'sticky_bar', currency: 'EUR', value: value });
    }
  });
  bar.appendChild(a);
  var spacer = document.createElement('div');
  spacer.className = 'cm-sticky-spacer';

  function heroBottom() {
    var h = document.querySelector('.hero, .find-hero, main section, section');
    if (!h) return 400;
    var r = h.getBoundingClientRect();
    return r.bottom + window.scrollY - 60;
  }

  var visible = false;
  function update() {
    if (!MQ.matches) { if (visible) hide(); return; }
    if (window.scrollY > heroBottom()) show(); else hide();
    place();
  }
  function show() {
    if (visible) return; visible = true;
    bar.classList.add('on'); bar.removeAttribute('aria-hidden'); a.tabIndex = 0;
    place();
  }
  function hide() {
    if (!visible) return; visible = false;
    bar.classList.remove('on'); bar.setAttribute('aria-hidden', 'true'); a.tabIndex = -1;
    place();
  }
  // Keep clear of the cookie banner and lift the WhatsApp button above the bar.
  function place() {
    var banner = document.getElementById('cm-consent-banner');
    var bh = banner ? Math.round(banner.getBoundingClientRect().height) : 0;
    bar.style.bottom = bh + 'px';
    var barH = visible ? bar.getBoundingClientRect().height : 0;
    spacer.style.height = visible ? Math.round(barH) + 'px' : '0px';
    var wa = document.querySelectorAll('.whatsapp-float');
    for (var i = 0; i < wa.length; i++) wa[i].style.bottom = visible && MQ.matches ? Math.round(bh + barH + 12) + 'px' : '';
  }

  function init() {
    document.body.appendChild(spacer);
    document.body.appendChild(bar);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if (MQ.addEventListener) MQ.addEventListener('change', update);
    new MutationObserver(place).observe(document.body, { childList: true });
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
