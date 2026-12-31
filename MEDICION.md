# Medición (GA4) — qué se mide y cómo verificarlo

ConfirMad usa Google Analytics 4 (ID `G-0W7FXLY8XQ`, configurado en `consent.js`).
GA4 **solo se carga después de que alguien acepta las cookies** en el banner de
consentimiento — si rechaza o no decide, `window.gtag` nunca se define y no se
manda ningún evento (está probado: no hay errores en consola ni falsos
positivos). Todo lo de abajo asume que el visitante ha aceptado.

## Los eventos de conversión

| Evento | Cuándo se dispara | Dónde | Parámetros |
|---|---|---|---|
| `begin_checkout` | Al hacer **clic** en cualquier botón de reservar un plan (hero, tarjetas de precio, página del Sprint, cierre de página, página de ejemplo, botón del resultado del chequeo gratuito) — no al cargar la página de checkout | `index.html`, `check.html`, `sample-report.html` | `plan` (`online`/`visit`/`pack`/`sprint`), `value` (precio numérico, con IVA), `currency` (`EUR`), `items` |
| `purchase` | Al llegar a `gracias.html` después de pagar, con `?session_id=...` en la URL | `gracias.html` | `transaction_id` (el `session_id` de Stripe), `value` (con IVA), `currency` (`EUR`), `items` con el plan |
| `free_check` | Al lanzar la comprobación gratuita de un anuncio en `check.html` (al enviar el formulario, o al abrir un enlace compartido que la ejecuta automáticamente) | `check.html` | `risk_level` (`green`/`amber`/`red`), `score` (puntuación interna) |

## Eventos de los botones importantes (`/cm-events.js`)

Desde el 31 de diciembre de 2026 hay un archivo común, `/cm-events.js`, cargado
en todas las páginas. Registra estos eventos, **solo si la persona aceptó las
cookies** (si no, `window.gtag` no existe y no se manda nada). Todos llevan
`idioma` (`es`, `en`, `it` o `fr`) y `pagina` (por ejemplo `home`,
`comprobar-piso`, `encuentra-piso`, `solicitar`, `check`).

| Evento | Cuándo se dispara | Parámetros propios |
|---|---|---|
| `click_comprobar` | Botón «Comprobarlo» de la home (y el botón de la columna «Comprobar un piso») | — |
| `click_encontrar` | Botón «Encontrarlo» de la home | — |
| `click_detector` | Cualquier enlace al detector gratuito (`check.html`) | `origen` = página:bloque |
| `click_plan` | Cualquier botón que lleva a reservar un plan (tarjetas de precio, cierre, barra del móvil, guías…) | `plan` = `online`, `visit` o `sprint`; `origen` = página:bloque. Los enlaces antiguos `plan=pack` cuentan como `visit` |
| `click_whatsapp` | Cualquier enlace de WhatsApp | `origen` = página:bloque (por ejemplo `comprobar-piso:closing`, `home:float`). Los botones «Empezar por WhatsApp» del Sprint mandan siempre `origen` = `sprint` |
| `checkout_enviado` | Al enviar el formulario de `solicitar.html`, antes de ir a Stripe | `plan`; `extra_nota` y `extra_medla` (`si`/`no`) |

`click_whatsapp` sustituye al antiguo `whatsapp_click` (ya no se manda).
`begin_checkout`, `purchase`, `free_check` y `email_click` siguen igual.

**Dónde verlos en Google Analytics:** *Informes → Tiempo real* (aparecen en
segundos, en la tarjeta «Recuento de eventos por nombre del evento») y
*Administrar → DebugView* si navegas con la extensión Google Analytics Debugger.
En los informes normales (*Informes → Interacción → Eventos*) tardan entre 24
y 48 horas. Para poder desglosar por `idioma`, `plan`, `origen` o `pagina` en
los informes hay que darlos de alta una vez en *Administrar → Visualización de
datos → Definiciones personalizadas → Crear dimensión personalizada* (ámbito
«Evento», con el mismo nombre del parámetro); solo cuentan desde ese momento.

### Contacto desde el detector gratuito (`check.html`)

Debajo del resultado hay un bloque «¿Quieres que le eche un vistazo una
persona?» con dos enlaces. El mensaje se escribe en el navegador con lo que la
persona ha rellenado y solo sale de él si pulsa uno de los dos:

| Evento | Cuándo se dispara | Parámetros |
|---|---|---|
| `click_whatsapp` | Clic en «Enviar por WhatsApp» | `origen: 'check:check_result'` |
| `email_click` | Clic en «Prefiero por email» | `position: 'check_result'` |

A GA4 **no** se manda ningún dato del anuncio (ni alquiler, ni metros, ni
distrito, ni señales): solo que se pulsó el botón y dónde. En la página de
gracias del Sprint, el botón «Completar mi perfil por WhatsApp» manda
`click_whatsapp` con `origen: 'gracias:pedido'`.

Todo funciona igual en los 4 idiomas (EN, ES, IT, FR): cada versión del sitio
dispara los mismos eventos, con el plan y el precio ya traducidos/convertidos
a número desde el mismo origen de datos que usan los precios visibles.

*(Nota: el sitio también manda `view_sample_report` al cargar la página del
informe de ejemplo — es un extra que ya estaba, no uno de los 4 pedidos, pero
no está de más saber que existe si lo ves en DebugView.)*

*(Guías: los botones de pago dentro de las guías (`/es/guias/…`, `/guides/…`,
etc.) disparan el mismo `begin_checkout` con `position=guide` o
`guide_closing`. Los recuadros que llevan al detector gratuito o al Sprint de
30 días disparan `guide_cta_click` con `target` (`check`/`pilot`) y `page` (la
ruta de la guía). Así puedes ver en GA4 qué guía trae reservas.)*

*(Ayuda legal: la pregunta frecuente "¿Me podéis ayudar con extranjería, impuestos o temas legales?" de `comprobar-piso.html` tiene un enlace de WhatsApp (`click_whatsapp`, `origen=comprobar-piso:legal_banner`) y uno de email (`email_click`, `position=legal_banner`).)*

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

Oferta desde el 31 de diciembre de 2026: online (21 €) / visita presencial
(59,99 €; 49,99 € para clientes del Sprint con código promocional), con dos
extras opcionales: nota simple (+14,99 €) y revisión del contrato con abogado
de MEDLA (+109,01 €, 169 € en total) / Sprint de 30 días (149 €; early bird
99 € para los 10 primeros). El pack de 169 € ya no es un plan aparte: es la
visita con la casilla de revisión del contrato marcada (los enlaces antiguos
`solicitar.html?plan=pack` abren eso mismo). La búsqueda guiada, la Búsqueda
premium, la visita de lanzamiento de 39 € y la visita de suscriptor de 30 € ya
no existen.
Los enlaces de pago de Stripe son de precio fijo, así que un cambio de precio
o un plan nuevo siempre necesita un enlace nuevo:

| Plan | Dónde va el enlace | URL de redirección a configurar |
|---|---|---|
| Online (21 €) | `i18n/content/*.json` → `plans.online.stripe` (`.../aFa3cp3xCbMZ3sZ1FgaZi09`) | `https://confirmad.es/gracias.html?plan=online&session_id={CHECKOUT_SESSION_ID}` |
| Visita presencial (59,99 €) | `/config.js` → `stripeVisita` (`.../6oU9AN6JO3gte7DgAaaZi01`) | `https://confirmad.es/gracias.html?plan=visit&session_id={CHECKOUT_SESSION_ID}` |
| Visita presencial + nota simple (74,98 €) | `/config.js` → `stripeVisitaNota` (`.../3cI9AN0lq9ERd3zgAaaZi0h`) | `https://confirmad.es/gracias.html?plan=visit&session_id={CHECKOUT_SESSION_ID}` |
| Visita + revisión del contrato MEDLA (169 €) | `i18n/content/*.json` → `plans.pack.stripe` (`.../8x24gtecgaIVaVr83EaZi08`) | `https://confirmad.es/gracias.html?plan=pack&session_id={CHECKOUT_SESSION_ID}` |
| Visita + revisión del contrato + nota simple (183,99 €) | `/config.js` → `stripeVisitaMedlaNota` (vacío: mientras lo esté se cobran 169 € y la nota simple va aparte) | `https://confirmad.es/gracias.html?plan=pack&session_id={CHECKOUT_SESSION_ID}` |
| Sprint de 30 días · early bird (99 €) | `/config.js` → `stripeSprintEarly` (`.../fZufZbb04eZb5B7es2aZi0f`) | `https://confirmad.es/gracias.html?plan=sprint&session_id={CHECKOUT_SESSION_ID}` |
| Sprint de 30 días (149 €) | `/config.js` → `stripeSprint` (`.../dRm9ANb04g3f4x35VwaZi0g`) | `https://confirmad.es/gracias.html?plan=sprint&session_id={CHECKOUT_SESSION_ID}` |

**El Sprint es un pago único, no una suscripción**: al crear sus precios en
Stripe elige "One-off" (pago único), nunca recurrente.

**Visita a 49,99 € para clientes del Sprint:** se hace con un código promocional
de Stripe, no en la web. En el enlace de pago de la visita de 59,99 € activa
"Allow promotion codes", y en Stripe crea un cupón de 10 € de descuento con
su código promocional. La web no publica el código. En el formulario de la visita hay un campo
«¿Tienes un código de descuento?»: lo que la persona escribe se pasa a Stripe
(`prefilled_promo_code`) y es Stripe quien lo valida y descuenta. Para que
funcione, el enlace debe tener «Allow promotion codes» y el cupón debe valer
para el producto de ese enlace.

Mientras un enlace de `/config.js` esté vacío, `solicitar.html` envía el
formulario y lleva al cliente a WhatsApp con un mensaje ya escrito, en vez de
a un pago roto. Los enlaces antiguos de la búsqueda guiada y de la visita de
39 € / 30 € ya no se usan: desactívalos en Stripe cuando quieras.

Pasos en el panel de Stripe, para cada uno de los enlaces (comprueba que todos tienen la redirección):

1. Entra en **Payment Links** → abre el enlace → **Edit**.
2. Baja hasta **After payment**.
3. Elige **Don't show confirmation page** → **Redirect customers to your
   website**.
4. Pega la URL de la tabla de arriba (la que corresponde a ese plan
   concreto — no uses la misma URL en dos enlaces).
5. Guarda.

No tengo acceso a tu cuenta de Stripe para hacerlo yo; esto es lo único que
queda pendiente de tu lado para que `purchase` funcione en producción con
todos los datos correctos. Hasta que lo configures, `gracias.html` sigue
funcionando (usa como alternativa la referencia que guarda el propio
navegador si el cliente llega desde la misma pestaña), pero sin el
`session_id` real de Stripe.

Si cambias un precio o creas un enlace nuevo, pégalo en el campo `"stripe"`
del plan correspondiente en los 4 archivos `i18n/content/{en,es,it,fr}.json`
y vuelve a ejecutar `python3 i18n/build.py`.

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
   quien vaya a pagar", etc.) → debe verse `click_whatsapp`.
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


## Sprint de 30 días: plazas early bird y enlaces (`/config.js`)

- `sprintPlazasLibres`: plazas a 99 € que quedan. La web muestra «Quedan X de
  10 plazas». Al ponerlo en 0, toda la web pasa a 149 € y el formulario usa
  `stripeSprint` en vez de `stripeSprintEarly`.
- `sprintPlazasTotales`: el «de 10».
- El HTML se genera con el número de plazas del momento (para que se vea
  también sin JavaScript). Si cambias `config.js` a mano en GitHub, la web lo
  corrige al cargar; ejecuta `python3 i18n/build.py` cuando puedas para que el
  HTML sin JavaScript también quede al día.
- `stripeSprintEarly`, `stripeSprint`, `stripeVisita`: pega el enlace entre
  las comillas. Vacío = el formulario lleva a WhatsApp.
- Los datos estructurados (schema.org) solo anuncian el precio normal de 149 €,
  para que no queden desactualizados cuando acabe el early bird.

## Barra fija de reserva en móvil

`/sticky-cta.js` muestra en móvil la barra «Reservar visita · 59,99 €» al pasar
el hero (en la página del Sprint, «Empezar el Sprint · 99 €/149 €», según
`/config.js`). El clic envía `begin_checkout` con `position: sticky_bar`.
