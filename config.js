/*
  ConfirMad: los valores que se cambian a mano.
  En GitHub: abre este archivo, pulsa el lápiz, cambia el valor y pulsa
  "Commit changes". La web se actualiza sola en uno o dos minutos.
*/
window.CONFIRMAD_CONFIG = {

  // ── SPRINT DE 30 DÍAS · EARLY BIRD ─────────────────────────────────────
  // Plazas a 99 € que QUEDAN. La web muestra "Quedan X de 10 plazas".
  // Cuando vendas una, baja el número. Al ponerlo en 0, toda la web pasa
  // sola a 149 € (precio normal) y el formulario cobra con el enlace de 149 €.
  sprintPlazasLibres: 4,
  // Total de plazas early bird (el "de 10" del texto). Normalmente no se toca.
  sprintPlazasTotales: 10,

  // ── ENLACES DE PAGO DE STRIPE ──────────────────────────────────────────
  // Pega cada enlace entre las comillas, por ejemplo:
  //   stripeSprintEarly: 'https://buy.stripe.com/xxxxxxxx',
  // Mientras un enlace esté vacío (''), el formulario de ese servicio se
  // envía igual y después abre WhatsApp con un mensaje ya escrito, en vez
  // de llevar a un pago roto.
  stripeSprintEarly: 'https://buy.stripe.com/fZufZbb04eZb5B7es2aZi0f',   // Sprint de 30 días · early bird · 99 €
  stripeSprint: 'https://buy.stripe.com/dRm9ANb04g3f4x35VwaZi0g',        // Sprint de 30 días · precio normal · 149 €
  stripeVisita: 'https://buy.stripe.com/6oU9AN6JO3gte7DgAaaZi01',        // Visita presencial · 59,99 € (con códigos promocionales activados)
  // Visita + nota simple en un solo pago (59,99 € + 14,99 € = 74,98 €).
  // Con el enlace puesto, al marcar la casilla de la nota simple el total
  // sube a 74,98 € y se cobra con este enlace. Vacío = la nota simple se
  // gestiona aparte, como hasta ahora, y solo se cobran 59,99 €.
  stripeVisitaNota: 'https://buy.stripe.com/3cI9AN0lq9ERd3zgAaaZi0h',

  // Visita + revisión del contrato con abogado (MEDLA) + nota simple, en un
  // solo pago (59,99 € + 109,01 € + 14,99 € = 183,99 €). Mientras esté vacío,
  // con las dos casillas marcadas se cobran 169 € (visita + revisión del
  // contrato, con el enlace de siempre) y la nota simple se cobra aparte.
  stripeVisitaMedlaNota: '',

  // Reseñas: pon true cuando haya al menos 3 reseñas cargadas en la web.
  showReviews: false
};

// No tocar: marca la página según queden o no plazas early bird, antes de
// pintarla, para que nunca se vea un precio y luego otro.
(function () {
  var c = window.CONFIRMAD_CONFIG;
  var n = parseInt(c.sprintPlazasLibres, 10);
  c.sprintEarlyBird = n > 0;
  // The page is built with the early-bird state of that moment (so it also
  // shows without JavaScript); this corrects it to the value above right away.
  try {
    var h = document.documentElement.classList;
    h.remove('sprint-eb'); h.remove('sprint-reg');
    h.add(c.sprintEarlyBird ? 'sprint-eb' : 'sprint-reg');
  } catch (e) {}
})();

// No tocar: escribe en la página el número de plazas que quedan.
document.addEventListener('DOMContentLoaded', function () {
  var c = window.CONFIRMAD_CONFIG;
  var left = Math.max(0, parseInt(c.sprintPlazasLibres, 10) || 0);
  var total = parseInt(c.sprintPlazasTotales, 10) || left;
  var i, els = document.querySelectorAll('[data-sprint-left]');
  for (i = 0; i < els.length; i++) els[i].textContent = left;
  els = document.querySelectorAll('[data-sprint-total]');
  for (i = 0; i < els.length; i++) els[i].textContent = total;
});
