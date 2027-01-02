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
    // phones: no Confi at all, so it never covers text, photos or buttons
    '@media (max-width:640px){confi-mascota{display:none !important}}';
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
    // phones: Confi is hidden, so don't download Three.js at all
    if (window.matchMedia && matchMedia('(max-width: 640px)').matches) return;
    hideOnPhoneFormPages();
    onPageChange();
    new MutationObserver(onPageChange).observe(document.body, { childList: true });
    window.addEventListener('resize', placeAboveBanner);
    var s = document.createElement('script');
    s.type = 'module';
    s.src = '/confi-mascota.js';
    document.head.appendChild(s);
    // the component may switch modo (companion -> corner on touch screens) when it starts
    if (window.customElements) customElements.whenDefined('confi-mascota').then(function () { setTimeout(placeAboveBanner, 0); setupHover(); });
  }

  // Hover lines: on a button or link, the companion Confi says what will happen.
  var HOVER = {
    search:  { es: '¡30 días buscando contigo!', en: '30 days searching with you!', it: '30 giorni a cercare con te!', fr: '30 jours à chercher avec toi !' },
    find:    { es: 'Cada día, anuncios nuevos para ti.', en: 'New listings for you, every day.', it: 'Ogni giorno, annunci nuovi per te.', fr: 'Chaque jour, de nouvelles annonces pour toi.' },
    visit:   { es: '¡Voy al piso por ti!', en: "I'll go and see the flat for you!", it: 'Vado io a vedere la casa!', fr: 'Je vais voir le logement pour toi !' },
    online:  { es: 'Reviso el anuncio a fondo.', en: "I'll check the listing inside out.", it: "Controllo l'annuncio a fondo.", fr: "J'examine l'annonce à fond." },
    pack:    { es: 'Visita con revisión del contrato.', en: 'A visit with a contract review.', it: 'Visita con revisione del contratto.', fr: 'Visite avec relecture du bail.' },
    checkflat: { es: 'Lo confirmamos antes de que pagues.', en: "We confirm it before you pay.", it: 'La confermiamo prima che paghi.', fr: 'On le confirme avant que tu paies.' },
    check:   { es: 'Busquemos señales de alarma.', en: "Let's look for red flags.", it: "Cerchiamo i campanelli d'allarme.", fr: "Cherchons les signaux d'alerte." },
    whatsapp:{ es: '¡Hablamos por WhatsApp!', en: "Let's chat on WhatsApp!", it: 'Parliamo su WhatsApp!', fr: 'On parle sur WhatsApp !' },
    email:   { es: 'Escríbenos un email.', en: 'Drop us an email.', it: "Scrivici un'email.", fr: 'Écris-nous un email.' },
    guide:   { es: 'Una guía para ir sobre seguro.', en: 'A guide to play it safe.', it: 'Una guida per andare sul sicuro.', fr: 'Un guide pour jouer la sécurité.' },
    pay:     { es: '¡Último paso: el pago seguro!', en: 'Last step: secure payment!', it: 'Ultimo passo: pagamento sicuro!', fr: 'Dernière étape : paiement sécurisé !' },
    contact: { es: '¡Te respondemos pronto!', en: "We'll get back to you soon!", it: 'Ti rispondiamo presto!', fr: 'On te répond vite !' }
  };
  function hoverKey(el) {
    if (el.matches('button[type=submit], input[type=submit]')) {
      var path = location.pathname;
      return /empresas/.test(path) ? 'contact' : /check/.test(path) ? 'check' : 'pay';
    }
    var h = el.getAttribute('href') || '';
    if (/wa\.me/.test(h)) return 'whatsapp';
    if (/^mailto:/.test(h)) return 'email';
    if (/plan=sprint\b/.test(h)) return 'search';
    if (/encuentra-piso\.html/.test(h)) return 'find';
    if (/comprobar-piso\.html/.test(h)) return 'checkflat';
    if (/plan=visit\b/.test(h)) return 'visit';
    if (/plan=online/.test(h)) return 'online';
    if (/plan=pack/.test(h)) return 'pack';
    if (/check\.html/.test(h)) return 'check';
    if (/\/(guias|guides|guide)\/./.test(h)) return 'guide';
    return null;
  }
  function setupHover() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var confi = document.querySelector('confi-mascota[modo="acompanante"]');
    if (!confi) return;
    var lang = (document.documentElement.lang || 'es').slice(0, 2), last = null, lastAt = 0;
    document.addEventListener('pointerover', function (e) {
      var el = e.target.closest && e.target.closest('a, button');
      if (!el || el === last || !confi.c) return;
      var key = hoverKey(el); if (!key) return;
      var now = Date.now(); if (now - lastAt < 900) return;
      last = el; lastAt = now;
      confi.decir(HOVER[key][lang] || HOVER[key].es, 2200);
    });
    document.addEventListener('pointerout', function (e) { if (last && !last.contains(e.relatedTarget)) last = null; });
  }

  function later() {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 1200);
  }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later);
})();
