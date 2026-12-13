/* Loads Confi (confi-mascota.js) after the page has painted, and keeps the
   floating Confi clear of the cookie banner. confi-mascota.js is not modified. */
(function () {
  // Smaller floating Confi on phones (default would be 118px).
  var css = document.createElement('style');
  css.textContent = 'confi-mascota:not([modo="inline"]){--confi-w-movil:96px;z-index:55}confi-mascota[modo="inline"]{z-index:1}@media (max-width:640px){confi-mascota[data-sin-movil]{display:none}}';
  document.head.appendChild(css);

  // On phones, pages with a form (checkout, guided search, contact) don't get
  // the floating Confi, so it never sits on top of a field or a button.
  function hideOnPhoneFormPages() {
    if (document.querySelector('form')) {
      var els = document.querySelectorAll('confi-mascota:not([modo="inline"])');
      for (var i = 0; i < els.length; i++) els[i].setAttribute('data-sin-movil', '');
    }
  }

  // While the cookie banner is on screen, lift the floating Confi above it.
  function placeAboveBanner() {
    var banner = document.getElementById('cm-consent-banner');
    var h = banner ? banner.getBoundingClientRect().height : 0;
    var els = document.querySelectorAll('confi-mascota:not([modo="inline"])');
    for (var i = 0; i < els.length; i++) {
      els[i].style.bottom = h ? (Math.round(h) + 10) + 'px' : '';
    }
  }

  // Run fn(confi) once the given Confi has started (it only starts when on screen).
  window.confiCuando = function (fn, el) {
    el = el || document.querySelector('confi-mascota');
    if (!el) return;
    var tries = 0;
    (function wait() {
      if (el.c && el.bo) { fn(el); return; }
      if (++tries < 60) setTimeout(wait, 250);
    })();
  };

  function load() {
    if (!document.querySelector('confi-mascota')) return;
    hideOnPhoneFormPages();
    placeAboveBanner();
    new MutationObserver(placeAboveBanner).observe(document.body, { childList: true });
    window.addEventListener('resize', placeAboveBanner);
    var s = document.createElement('script');
    s.type = 'module';
    s.src = '/confi-mascota.js';
    document.head.appendChild(s);
  }

  function later() {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 1200);
  }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later);
})();
