/* Google Analytics 4 events for the buttons that matter. Loaded on every page.
   Nothing is sent unless the visitor accepted cookies: consent.js only loads
   Analytics (and defines window.gtag) after that.

   Events (every one carries idioma = es | en | it | fr, and pagina):
     click_comprobar   home button "Check it"            (data-ev on the link)
     click_encontrar   home button "Find one"            (data-ev on the link)
     click_detector    any link to the free detector (check.html)
     click_plan        any button that books a plan; plan = online | visit | sprint
     click_whatsapp    any WhatsApp link; origen = page:block, or the link's data-origen
     checkout_enviado  booking form sent, before Stripe; fired from solicitar.html
   Old links to the 169 EUR pack count as plan = visit (it is now a visit extra). */
(function () {
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var page = location.pathname
    .replace(/^\/(es|it|fr)(\/|$)/, '/')
    .replace(/index\.html$/, '')
    .replace(/\.html$/, '')
    .replace(/^\/|\/$/g, '') || 'home';

  function send(name, params) {
    if (typeof window.gtag !== 'function') return;
    var p = { idioma: lang, pagina: page };
    for (var k in (params || {})) p[k] = params[k];
    window.gtag('event', name, p);
  }
  window.cmEvent = send;

  // The block a link sits in: its own label if it has one, else the section id.
  function block(el) {
    var named = el.getAttribute('data-wa-position') || el.getAttribute('data-position');
    if (named) return named;
    var sec = el.closest('section[id], footer, header');
    if (!sec) return 'other';
    return sec.id || sec.tagName.toLowerCase();
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a, button') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';

    var ev = a.getAttribute('data-ev');
    if (ev) send(ev);

    if (/wa\.me\//.test(href)) {
      send('click_whatsapp', { origen: a.getAttribute('data-origen') || (page + ':' + block(a)) });
    } else if (/(^|\/)check\.html(\?|#|$)/.test(href)) {
      send('click_detector', { origen: page + ':' + block(a) });
    }

    var plan = a.getAttribute('data-plan');
    if (plan) {
      send('click_plan', { plan: plan === 'pack' ? 'visit' : plan, origen: page + ':' + block(a) });
    }
  }, true);
})();
