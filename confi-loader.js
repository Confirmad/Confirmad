/* Loads Confi (confi-mascota.js) after the page has painted and keeps it out of
   the way of the WhatsApp button and the cookie banner. confi-mascota.js is not
   modified. On desktop the page uses modo="acompanante" (follows the mouse); on
   touch screens the component itself switches to the corner mode, and lado="izquierda"
   keeps that corner on the left, away from WhatsApp. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    // corner Confi: smaller on phones, under WhatsApp (z 60) and the cookie banner (z 999)
    'confi-mascota:not([modo="inline"]){--confi-w-movil:96px;z-index:55}' +
    // companion: the component positions it from the top-left corner, so undo lado's left offset
    'confi-mascota[modo="acompanante"]{left:0;z-index:58}' +
    'confi-mascota[modo="inline"]{z-index:1}' +
    // phones: no corner Confi on pages with a form, so it never sits on a field or button
    '@media (max-width:640px){confi-mascota[data-sin-movil]{display:none}}';
  document.head.appendChild(css);

  function hideOnPhoneFormPages() {
    if (!document.querySelector('form')) return;
    var els = document.querySelectorAll('confi-mascota:not([modo="inline"])');
    for (var i = 0; i < els.length; i++) els[i].setAttribute('data-sin-movil', '');
  }

  // Elements the companion Confi steps away from.
  function markAvoid() {
    var els = document.querySelectorAll('.whatsapp-float, #cm-consent-banner');
    for (var i = 0; i < els.length; i++) els[i].setAttribute('data-confi-evita', '');
  }

  // While the cookie banner is on screen, lift the corner Confi above it.
  function placeAboveBanner() {
    var banner = document.getElementById('cm-consent-banner');
    var h = banner ? banner.getBoundingClientRect().height : 0;
    var els = document.querySelectorAll('confi-mascota[modo="flotante"], confi-mascota:not([modo])');
    for (var i = 0; i < els.length; i++) els[i].style.bottom = h ? (Math.round(h) + 10) + 'px' : '';
  }

  function onPageChange() { markAvoid(); placeAboveBanner(); }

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
    onPageChange();
    new MutationObserver(onPageChange).observe(document.body, { childList: true });
    window.addEventListener('resize', placeAboveBanner);
    var s = document.createElement('script');
    s.type = 'module';
    s.src = '/confi-mascota.js';
    document.head.appendChild(s);
    // the component may switch modo (companion -> corner on touch screens) when it starts
    if (window.customElements) customElements.whenDefined('confi-mascota').then(function () { setTimeout(placeAboveBanner, 0); });
  }

  function later() {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 1200);
  }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later);
})();
