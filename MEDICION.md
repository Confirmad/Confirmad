# Medición (GA4) — qué se mide y cómo verificarlo

ConfirMad usa Google Analytics 4 (ID `G-0W7FXLY8XQ`, configurado en `consent.js`).
GA4 **solo se carga después de que alguien acepta las cookies** en el banner de
consentimiento — si rechaza o no decide, `window.gtag` nunca se define y no se
manda ningún evento (está probado: no hay errores en consola ni falsos
positivos). Todo lo de abajo asume que el visitante ha aceptado.

## Los 4 eventos de conversión

| Evento | Cuándo se dispara | Dónde | Parámetros |
|---|---|---|---|
| `begin_checkout` | Al hacer **clic** en cualquier botón de reservar un plan (hero, tarjetas de precio, banner del pilot, cierre de página, página de ejemplo, botón del resultado del chequeo gratuito) — no al cargar la página de checkout | `index.html`, `check.html`, `sample-report.html` | `plan` (`online`/`visit`/`pack`/`pilot15`/`pilot30`), `value` (precio numérico, con IVA), `currency` (`EUR`), `items` |
| `purchase` | Al llegar a `gracias.html` después de pagar, con `?session_id=...` en la URL | `gracias.html` | `transaction_id` (el `session_id` de Stripe), `value` (con IVA), `currency` (`EUR`), `items` con el plan |
| `free_check` | Al lanzar la comprobación gratuita de un anuncio en `check.html` (al enviar el formulario, o al abrir un enlace compartido que la ejecuta automáticamente) | `check.html` | `risk_level` (`green`/`amber`/`red`), `score` (puntuación interna) |
| `whatsapp_click` | Al hacer clic en **cualquier** enlace de WhatsApp del sitio (botón flotante, pie de página, cierre de página, compartir, fotos del pedido, contacto en el aviso legal) | todas las páginas | `position` (`float`, `footer`, `closing`, `pricing_share`, `gracias_photos`, `gracias_share`, `contact_body`) |

Todo funciona igual en los 4 idiomas (EN, ES, IT, FR): cada versión del sitio
dispara los mismos eventos, con el plan y el precio ya traducidos/convertidos
a número desde el mismo origen de datos que usan los precios visibles.

*(Nota: el sitio también manda `view_sample_report` al cargar la página del
informe de ejemplo — es un extra que ya estaba, no uno de los 4 pedidos, pero
no está de más saber que existe si lo ves en DebugView.)*

## El evento `purchase`, en detalle

Antes, `purchase` dependía de que el navegador aún tuviera guardado en
`sessionStorage` el pedido que se creó justo antes de enviar al cliente a
Stripe — lo cual se rompía si pagaba desde otro dispositivo o con el enlace
reenviado. Ahora usa el **`session_id` real que Stripe añade a la URL de
vuelta**, que funciona siempre, venga de donde venga el clic final de pago:

- Si `gracias.html` recibe `?session_id=...` en la URL (ver sección
  siguiente), usa ese valor como `transaction_id` — así nunca se cuenta dos
  veces el mismo pago, ni siquiera si el cliente recarga la página o vuelve
  a abrir el enlace más tarde (la comprobación de "ya se ha mandado este
  evento" se guarda en `localStorage`, no en `sessionStorage`, así que
  sobrevive a recargas y a cerrar/abrir la pestaña).
- El precio y el nombre del plan los saca de la misma tabla de precios
  canónica que usa el resto del sitio (no un valor escrito a mano), así que
  si cambias un precio en el futuro, `purchase` lo recoge automáticamente
  en el siguiente despliegue.
- Si además el pedido viene de la misma pestaña/dispositivo que hizo el
  checkout (el caso normal), también se le enseña al cliente su propia
  referencia `CM-YYYYMMDDhhmm-XXXX` en la página — pero esa referencia ya
  **no** es lo que se manda a GA4 como `transaction_id`; es solo para que el
  cliente tenga algo legible que anotar o enseñarte si te escribe.

## Lo que tienes que configurar en Stripe (fuera de este repositorio)

La oferta ahora es online (21 €) / visita (59,99 €) / pack visita + asesoría
legal (159 €) / búsqueda guiada o "pilot", que a su vez tiene dos duraciones
a elegir: 15 días (19,99 €) o 1 mes (24,99 €) — igual que hace Rentbird. Los
enlaces de pago de Stripe son de precio fijo, así que un cambio de precio o
un plan nuevo siempre necesita un enlace nuevo — no se puede reutilizar uno
ya creado:

| Plan | Enlace de pago | URL de redirección a configurar |
|---|---|---|
| Online (21 €) | **Pendiente** — el enlace anterior era de 29,85 €, hay que crear uno nuevo a 21 € | `https://confirmad.es/gracias.html?plan=online&session_id={CHECKOUT_SESSION_ID}` |
| Visita presencial (59,99 €, sin cambios) | `.../6oU9AN6JO3gte7DgAaaZi01` | `https://confirmad.es/gracias.html?plan=visit&session_id={CHECKOUT_SESSION_ID}` |
| Pack visita + asesoría legal (159 €, nuevo) | **Pendiente** — hay que crear el enlace | `https://confirmad.es/gracias.html?plan=pack&session_id={CHECKOUT_SESSION_ID}` |
| Búsqueda guiada · cada 15 días (19,99 €, suscripción) | **Pendiente** — precio recurrente: cada 15 días | `https://confirmad.es/gracias.html?plan=pilot15&session_id={CHECKOUT_SESSION_ID}` |
| Búsqueda guiada · mensual (24,99 €, suscripción) | **Pendiente** — precio recurrente: cada mes | `https://confirmad.es/gracias.html?plan=pilot30&session_id={CHECKOUT_SESSION_ID}` |

**La búsqueda guiada es una suscripción que se renueva sola.** Al crear sus
dos enlaces en Stripe, el precio tiene que ser **recurrente**, no de pago
único: para el de 19,99 € elige facturación cada 15 días (intervalo "día",
cada 15), y para el de 24,99 €, mensual. La web ya avisa en el banner, en el
checkout, en las preguntas frecuentes y en los términos de que se renueva
sola, del precio de cada periodo y de cómo cancelar (por email o WhatsApp).
Cuando alguien te pida cancelar, cancélale la suscripción en Stripe para que
no vuelva a cobrarse. Recomendado: activar en Stripe los correos automáticos
a clientes (recibos y avisos de pago) y, si quieres que cada cliente pueda
cancelar solo, el portal de cliente de Stripe; pásame su enlace y lo pongo
en la web.

El plan "Visita en directo" (99 €) se ha eliminado de la web — no hace falta
mantener ni redirigir su enlace de pago antiguo.

Hasta que crees los 4 enlaces pendientes, el código en `solicitar.html` y
`busqueda.html` detecta que no hay un enlace de Stripe real para ese plan y,
en vez de intentar redirigir a una URL rota, lleva al cliente a WhatsApp con
un mensaje ya listo pidiéndole el enlace de pago — así el checkout no se
rompe en pruebas, pero tampoco cobra automáticamente mientras falten esos 4
enlaces. En `busqueda.html`, el visitante elige la duración (15 días o 1
mes) con un selector antes de pagar; cada duración es un plan independiente
con su propio enlace de Stripe.

Pasos en el panel de Stripe, para cada uno de los 4 enlaces:

1. Entra en **Payment Links** → abre el enlace → **Edit**.
2. Baja hasta **After payment**.
3. Elige **Don't show confirmation page** → **Redirect customers to your
   website**.
4. Pega la URL de la tabla de arriba (la que corresponde a ese plan
   concreto — no uses la misma URL en los 4).
5. Guarda.

No tengo acceso a tu cuenta de Stripe para hacerlo yo; esto es lo único que
queda pendiente de tu lado para que `purchase` funcione en producción con
todos los datos correctos. Hasta que lo configures, `gracias.html` sigue
funcionando (usa como alternativa la referencia que guarda el propio
navegador si el cliente llega desde la misma pestaña), pero sin el
`session_id` real de Stripe.

Cuando tengas los 4 enlaces nuevos (online, pack, pilot15, pilot30), pégalos
en el campo `"stripe"` de `plans.online`, `plans.pack`, `plans.pilot15` y
`plans.pilot30` dentro de cada uno de los 4 archivos
`i18n/content/{en,es,it,fr}.json` (ahora mismo dice `"PENDING"` en los
cuatro), y vuelve a ejecutar `python3 i18n/build.py` para que se reflejen en
las páginas publicadas.

## Cómo comprobar que cada evento llega a GA4

### Opción A — DebugView (recomendada, la más detallada)

1. Instala la extensión de Chrome "Google Analytics Debugger" y actívala (o
   usa el modo debug de cualquier otra forma que ya tengas configurada).
2. En GA4: **Admin** → **DebugView**.
3. Abre confirmad.es en esa pestaña y **acepta las cookies** en el banner —
   sin esto no se manda nada, es el comportamiento correcto.
4. Haz el recorrido de abajo; cada paso debe aparecer en DebugView en tiempo
   real, con los parámetros indicados.

### Opción B — Informes en tiempo real

**Informes** → **Tiempo real**, sin instalar nada. Es menos detallado que
DebugView (no siempre ves cada parámetro al instante), pero confirma que el
evento llega y con qué nombre.

### Recorrido de prueba completo

1. Entra en `/` (home) y haz clic en "Book a visit" del hero → debe verse
   `begin_checkout` con `plan=visit`, `value=59.99`, `currency=EUR`.
2. Eso te lleva a `/solicitar.html?plan=visit` — comprueba que **no** se
   repite `begin_checkout` al cargar esta página (ya se disparó en el paso
   anterior, al hacer clic).
3. Vuelve a `/check.html`, rellena el formulario con datos que den un
   resultado rojo (por ejemplo: marca "piden pago por transferencia" y
   "piden Western Union") y pulsa el botón de comprobar → debe verse
   `free_check` con `risk_level=red`. Haz clic en el botón principal del
   resultado → debe verse `begin_checkout` con el plan al que te lleva ese
   botón.
4. En cualquier página, haz clic en el icono flotante de WhatsApp (o en
   cualquier otro enlace de WhatsApp que veas: pie de página, "Enviar a
   quien vaya a pagar", etc.) → debe verse `whatsapp_click`.
5. Completa un pago de prueba (en modo test de Stripe) desde `solicitar.html`
   hasta el final. Si ya configuraste la redirección de la tabla de arriba,
   Stripe te devuelve a `gracias.html?plan=...&session_id=cs_test_...` →
   debe verse `purchase` con `transaction_id` igual a ese `session_id`,
   `value` igual al precio del plan, y `currency=EUR`.
6. Recarga `gracias.html` con la misma URL → `purchase` **no** debe volver a
   aparecer (es la protección contra contar el mismo pago dos veces).

Si ves los 4 eventos con los parámetros correctos en ese recorrido, la
medición está funcionando de punta a punta, en los 4 idiomas.

### Por qué puede faltar un evento en pruebas

- **No se ve nada:** revisa que aceptaste las cookies en el banner — sin
  consentimiento, `window.gtag` nunca se define y ningún evento se manda
  (comportamiento correcto, no un fallo).
- **Falta `purchase` o llega sin `session_id` real:** probablemente aún no
  has configurado la redirección de Stripe de la tabla de arriba — mientras
  tanto, `gracias.html` sigue mostrando la página de agradecimiento
  correctamente, pero sin ese dato.
- **`purchase` no se repite al recargar:** es intencional.
