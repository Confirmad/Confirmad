/*! Confi v5-B · mascota web de ConfirMad · <confi-mascota> · generado por confi5/tools/web-bundle.mjs (no editar a mano) */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.128.0/+esm';
import { BufferGeometryUtils } from 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/jsm/utils/BufferGeometryUtils.js/+esm';
// ---- confi/config.js ----
// Confi v5 · TODA la configuración en un objeto. Unidades: H = 1 (de la base al punto más alto de la cabeza, sin la gota).
// No importa three.js: se puede cargar en Node (QA, ΔE).
const MARCA = {
  verde:     { hex: '#2F5D45', fuente: 'verde comprobado · manual de marca v1.0 (Documents/manual de marca.pdf)' },
  menta:     { hex: '#3DBE9A', fuente: 'menta de Confi v3/v4 (ya no se usa)', provisional: true },
  terracota: { hex: '#D85F3A', fuente: 'C.terracota en plantilla.html (marca)' },
  navy:      { hex: '#16233B', fuente: 'navy tinta · manual de marca v1.0: textos, tinta de sello y almohadilla; hace de «negro»' },
  papel:     { hex: '#EEF1EF', fuente: 'papel · manual de marca v1.0, blanco roto' },
  tinta:     { hex: '#16233B', fuente: 'tinta de sello = navy tinta (el manual retira todo azul de marca)' },
  crema:     { hex: '#F6EEDF', fuente: 'C.crema en plantilla.html; solo cuello de la paleta B' },
  rosa:      { hex: '#F2A7A0', fuente: 'C.rosa en plantilla.html; solo coloretes (mezclado, baja opacidad; no cuenta)' }
};
const DUOLINGO = { hex: '#58CC02', nombre: 'Feather Green', fuente: 'guía de marca pública de Duolingo (design.duolingo.com)' };
const VEREDICTOS = {
  confirmado:   { es: 'CONFIRMADO',     en: 'CONFIRMED' },
  nocuadra:     { es: 'ALGO NO CUADRA', en: "SOMETHING'S OFF" },
  porconfirmar: { es: 'POR CONFIRMAR',  en: 'TO CONFIRM' }
};
const ORDEN_VEREDICTOS = ['confirmado', 'nocuadra', 'porconfirmar'];

const CONFIG = {
  nombre: 'v5B', lang: 'es', arms: true,   // v5-B (con brazos) es la elegida por el fundador (13-dic-2026)
  mouth: 'simple', palette: 'A', material: 'physical', verdict: 'porconfirmar',
  // El brief daba cabeza Ø .50 (×.88 = .44) + cuello .06 + cuerpo .20 + base .16 = .86 ≠ 1. Reparto lo que falta: cabeza Ø .56 (49 % de H), cuerpo .26, cuello .065, base .18.
  prop: {
    baseH: .18, cuerpoH: .26, cuelloH: .065, cabezaD: .56, cabezaEscY: .88,
    cuerpoD: .62,      // × Ø cabeza
    cuelloD: .72,      // × Ø cuerpo (más estrecho: separa cabeza y cuerpo en silueta)
    cuerpoBisel: .05,
    baseAncho: 1.08,   // × Ø cabeza
    baseFondo: .82,    // × ancho de base
    baseBisel: .03, almohadilla: .022
  },
  cara: {
    ojoAlto: .30, ojoAspecto: 1.35, ojoSep: .8, ojoBajoEcuador: .12, incrustado: .008,
    cejaLargo: .66, cejaGrosor: .021, cejaAire: .03,
    bocaBajoOjos: .38,   // × alto del ojo, desde el centro del ojo
    coloreteMin: .25, coloreteMax: .35
  },
  gota: { alto: .125, ancho: .044, inclinacion: 12, charco: .07, muelle: 140, amortiguacion: 9 },
  brazos: { largo: .18, grosor: .028 },
  materiales: { rough: .5, cc: .3, ccRough: .4, gotaRough: .15, gotaCC: 1 }
};
const VARIANTES = {
  v5B: {},
  v5A: { nombre: 'v5A', arms: false },
  'v5A-paletaB': { nombre: 'v5A-paletaB', arms: false, palette: 'B' },
  'v5A-toon': { nombre: 'v5A-toon', arms: false, material: 'toon' },
  'v5B-toon': { nombre: 'v5B-toon', arms: true, material: 'toon' }
};
const esObj = v => v && typeof v === 'object' && !Array.isArray(v);
function fundir(a, b) { const o = { ...a }; for (const k in b) o[k] = esObj(b[k]) && esObj(a[k]) ? fundir(a[k], b[k]) : b[k]; return o; }
function configDe(nombre = 'v5B', extra = {}) { return fundir(fundir(CONFIG, VARIANTES[nombre] || {}), extra); }
function paleta(cfg) {
  const p = { primario: MARCA.verde.hex, secundario: MARCA.terracota.hex, oscuro: MARCA.navy.hex, claro: MARCA.papel.hex, acento: MARCA.tinta.hex, rosa: MARCA.rosa.hex };
  p.cuello = cfg.palette === 'B' ? MARCA.crema.hex : p.primario; return p;
}
// ΔE2000 (Sharma et al. 2005), sRGB D65
function lab(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const X = (c[0] * .4124564 + c[1] * .3575761 + c[2] * .1804375) / .95047, Y = c[0] * .2126729 + c[1] * .7151522 + c[2] * .0721750, Z = (c[0] * .0193339 + c[1] * .1191920 + c[2] * .9503041) / 1.08883;
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function deltaE2000(h1, h2) {
  const [L1, a1, b1] = lab(h1), [L2, a2, b2] = lab(h2), rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, G = .5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b, a) => { const v = Math.atan2(b, a) / rad; return v < 0 ? v + 360 : v; }, h1p = h(b1, a1p), h2p = h(b2, a2p);
  const dL = L2 - L1, dC = C2p - C1p; let dh = h2p - h1p; if (C1p * C2p === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh / 2 * rad), Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p; if (C1p * C2p !== 0) hm = Math.abs(h1p - h2p) > 180 ? (h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2) : (h1p + h2p) / 2;
  const T = 1 - .17 * Math.cos((hm - 30) * rad) + .24 * Math.cos(2 * hm * rad) + .32 * Math.cos((3 * hm + 6) * rad) - .2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + .045 * Cmp, SH = 1 + .015 * Cmp * T;
  const RT = -2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

// ---- confi/verdictWheel.js ----
// Rueda de veredictos (tambor de eje X en el frente de la base, se ve UNA palabra) y huella del sello. Textos generados en código.
const FONT = '"Arial Black","Helvetica Neue",Arial,sans-serif', CONDENSA = .62;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texDe = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const texto = (v, lang) => VEREDICTOS[v][lang] || VEREDICTOS[v].es;
// ángulo de giro (rotation.x) que pone la palabra i de frente
const anguloDe = v => 2 * Math.PI * (ORDEN_VEREDICTOS.indexOf(v) + .5) / 3;

// Tambor: u = vuelta (W px), v = eje (H px; arriba del lienzo = izquierda del mundo). Se dibuja en mm de mundo.
function texturaRueda(cfg, dims, blur = false) {
  const P = paleta(cfg), W = 1536, H = 1024, c = lienzo(W, H), x = c.getContext('2d');
  const pxU = W / (2 * Math.PI * dims.r) / 1000, pxV = H / dims.largo / 1000;
  x.fillStyle = P.claro; x.fillRect(0, 0, W, H);
  ORDEN_VEREDICTOS.forEach((v, i) => {
    const t = texto(v, cfg.lang); x.save(); x.translate(W * (i + .5) / 3, H / 2); x.rotate(Math.PI / 2); x.scale(pxV, pxU);
    const maxW = dims.largo * 1000 * .9, cap = dims.cap * 1000; let fs = cap / .716; x.font = `900 ${fs}px ${FONT}`;
    const ancho = () => x.measureText(t).width * CONDENSA; while (ancho() > maxW) { fs -= 1; x.font = `900 ${fs}px ${FONT}`; }
    x.scale(CONDENSA, 1); x.fillStyle = P.oscuro; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, fs * .04); x.restore();
  });
  if (!blur) return texDe(c);
  const b = lienzo(W, H), y = b.getContext('2d'); y.fillStyle = P.claro; y.fillRect(0, 0, W, H);   // desenfoque de giro: estela a lo largo de u
  for (let k = -12; k <= 12; k++) { y.globalAlpha = .09; y.drawImage(c, k * 14, 0); y.drawImage(c, k * 14 + W, 0); y.drawImage(c, k * 14 - W, 0); }
  return texDe(b);
}
// mejor reparto en líneas (1 o 2) para la letra más alta posible dentro de la caja
function repartir(x, t, cajaW, cajaH) {
  const ops = [[t]], sp = [...t.matchAll(/ /g)].map(m => m.index);
  for (const i of sp) ops.push([t.slice(0, i), t.slice(i + 1)]);
  let mejor = null;
  for (const lin of ops) { x.font = `900 100px ${FONT}`; const anchoMax = Math.max(...lin.map(l => x.measureText(l).width * CONDENSA));
    const fs = Math.min(cajaW / anchoMax * 100, cajaH / (lin.length + (lin.length - 1) * .32) / .716);
    if (!mejor || fs > mejor.fs) mejor = { lin, fs }; }
  return mejor;
}
// Huella (y almohadilla, en espejo): borde doble + veredicto en azul tinta. Devuelve cajas de letra en uv para medir legibilidad.
function texturaHuella(cfg, v, dims, { espejo = false, almohadilla = false } = {}) {
  const P = paleta(cfg), W = 1024, H = Math.round(W * dims.fondo / dims.ancho), c = lienzo(W, H), x = c.getContext('2d');
  if (almohadilla) { x.fillStyle = P.oscuro; x.fillRect(0, 0, W, H); }
  if (espejo) { x.translate(W, 0); x.scale(-1, 1); }
  x.strokeStyle = x.fillStyle = P.acento; x.lineJoin = 'round';
  const m = 26; x.lineWidth = 20; rr(x, m, m, W - 2 * m, H - 2 * m, 44); x.stroke(); x.lineWidth = 7; rr(x, m + 26, m + 26, W - 2 * m - 52, H - 2 * m - 52, 26); x.stroke();
  const t = texto(v, cfg.lang), cw = W - 2 * m - 84, ch = H - 2 * m - 90, { lin, fs } = repartir(x, t, cw, ch);
  x.font = `900 ${fs}px ${FONT}`; const capPx = x.measureText('H').actualBoundingBoxAscent, gap = capPx * .32, total = lin.length * capPx + (lin.length - 1) * gap;
  const cajas = []; let y0 = (H - total) / 2;
  for (const l of lin) { const w = x.measureText(l).width * CONDENSA; x.save(); x.translate(W / 2, y0 + capPx); x.scale(CONDENSA, 1); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(l, 0, 0); x.restore();
    cajas.push({ texto: l, u0: (W - w) / 2 / W, u1: (W + w) / 2 / W, v0: y0 / H, v1: (y0 + capPx) / H }); y0 += capPx + gap; }
  const tex = texDe(c); tex.userData = { cajas }; return tex;
}
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
// Giro con inercia y frenado con rebote: 3 vueltas en ~0,9 s, se pasa un poco y vuelve amortiguado.
function anguloGiro(desde, hasta, u, dur = .9) {
  const sobre = .22, k = Math.min(u / dur, 1);
  if (u < dur) return desde + (hasta + sobre - desde) * (1 - (1 - k) ** 3);
  const w = u - dur; return hasta + sobre * Math.exp(-7 * w) * Math.cos(13 * w);
}
const giroTerminado = (u, dur = .9) => u > dur + .55;

// ---- confi/rig.js ----
// Jerarquía: root > base (pivote en el suelo: aplastar/estirar) > [bloque, almohadilla, rueda] + cuerpo > cuello > cabeza > (ojos, cejas, boca, coloretes, gota)
const mergeBufferGeometries = g => BufferGeometryUtils.mergeBufferGeometries(g);

const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
const grp = nombre => { const g = new THREE.Group(); g.name = nombre; return g; };
const SPH = (r, a = 32, b = 24) => new THREE.SphereGeometry(r, a, b);
function suavizar(g) {   // normales suaves en geometrías no indexadas (extrusiones)
  const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  n.needsUpdate = true; return g;
}
function cajaRedondeada(w, h, d, r, rEsq = .05) {   // caja con todas las aristas redondeadas (radio r), base en y = 0
  const sw = w / 2 - r, sd = d / 2 - r, e = Math.min(rEsq, sw, sd), s = new THREE.Shape();
  s.moveTo(-sw + e, -sd); s.lineTo(sw - e, -sd); s.absarc(sw - e, -sd + e, e, -Math.PI / 2, 0); s.lineTo(sw, sd - e); s.absarc(sw - e, sd - e, e, 0, Math.PI / 2);
  s.lineTo(-sw + e, sd); s.absarc(-sw + e, sd - e, e, Math.PI / 2, Math.PI); s.lineTo(-sw, -sd + e); s.absarc(-sw + e, -sd + e, e, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 5, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, r, 0); return suavizar(g);
}
const estadio = (largo, grosor, prof, bisel) => { const r = grosor / 2, l = largo / 2 - r, s = new THREE.Shape();
  s.moveTo(-l, -r); s.lineTo(l, -r); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2); s.lineTo(-l, r); s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * .8, bevelSegments: 4, curveSegments: 16 }); g.translate(0, 0, -prof / 2); return suavizar(g); };
const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

function gradienteToon() { const t = new THREE.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, THREE.LuminanceFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
function hacerMateriales(cfg) {
  const P = paleta(cfg), M = cfg.materiales, toon = cfg.material === 'toon', grad = toon ? gradienteToon() : null;
  const mk = (hex, papel, o = {}) => { const m = toon ? new THREE.MeshToonMaterial({ color: lin(hex), gradientMap: grad, map: o.map || null })
      : new THREE.MeshPhysicalMaterial({ color: lin(hex), roughness: o.rough ?? M.rough, metalness: 0, clearcoat: o.cc ?? M.cc, clearcoatRoughness: M.ccRough, map: o.map || null });
    m.userData = { hex: hex.toUpperCase(), papel, colores: o.colores || [hex.toUpperCase()] }; return m; };
  const basic = (hex, papel, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: lin(hex), toneMapped: false, ...o }); m.userData = { hex: hex.toUpperCase(), papel, colores: [hex.toUpperCase()] }; return m; };
  return { mk, basic, P, toon,
    primario: mk(P.primario, 'primario'), cuello: mk(P.cuello, P.cuello === P.primario ? 'primario' : 'cuello'), secundario: mk(P.secundario, 'secundario'),
    oscuro: mk(P.oscuro, 'negro', { rough: .65, cc: 0 }), acento: mk(P.acento, 'acento', { rough: M.gotaRough, cc: M.gotaCC }),
    ojo: basic(P.oscuro, 'negro'), brillo: basic('#FFFFFF', 'brillo') };
}
function contorno(mesh, grosor = .007) {   // variante toon: casco invertido
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(CONFIG && '#16233B'), side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${grosor.toFixed(4)};`); };
  m.userData = { papel: 'contorno', hex: '#16233B', colores: ['#16233B'] };
  const o = new THREE.Mesh(mesh.geometry, m); o.name = mesh.name + '-contorno'; o.userData.contorno = true; mesh.add(o); return o;
}

function construir(cfg) {
  const P = cfg.prop, F = cfg.cara, D = P.cabezaD, rx = D / 2, ry = D * P.cabezaEscY / 2, mats = hacerMateriales(cfg);
  const malla = (geo, mat, nombre) => { const m = new THREE.Mesh(geo, mat); m.name = nombre; return m; };
  const yBaseTop = P.baseH, yCuerpoTop = yBaseTop + P.cuerpoH, yCuelloTop = yCuerpoTop + P.cuelloH, yCab = yCuelloTop + ry;
  const root = grp('confi'), base = grp('base'); root.add(base);
  const parts = { root, base, mats, contornos: [], dims: { rx, ry, yCab, H: yCab + ry, yBaseTop, yCuerpoTop, yCuelloTop } };
  // ---- base terracota + almohadilla + rueda ----
  const W = D * P.baseAncho, Fd = W * P.baseFondo; Object.assign(parts.dims, { baseW: W, baseF: Fd });
  parts.bloque = malla(cajaRedondeada(W, P.baseH - P.almohadilla + .004, Fd, P.baseBisel, .06), mats.secundario, 'base-bloque'); parts.bloque.position.y = P.almohadilla - .004; base.add(parts.bloque);
  parts.almohadilla = malla(cajaRedondeada(W - .03, P.almohadilla + .006, Fd - .03, .008, .045), mats.oscuro, 'almohadilla'); base.add(parts.almohadilla);
  const dimsH = { ancho: W - .03, fondo: Fd - .03 };
  parts.texAlm = texturaHuella(cfg, cfg.verdict, dimsH, { espejo: true, almohadilla: true });
  const matAlm = mats.mk(mats.P.oscuro, 'negro', { map: parts.texAlm, rough: .8, cc: 0, colores: [mats.P.oscuro.toUpperCase(), mats.P.acento.toUpperCase()] }); matAlm.color.set(0xffffff);
  parts.almTexto = malla(new THREE.PlaneGeometry(dimsH.ancho - .01, dimsH.fondo - .01), matAlm, 'almohadilla-texto'); parts.almTexto.rotation.x = Math.PI / 2; parts.almTexto.position.y = -.0005; base.add(parts.almTexto);
  const rT = .055, lT = W - .16, yT = P.almohadilla + (P.baseH - P.almohadilla) / 2, zT = Fd / 2 - rT + .018, dimsR = { r: rT, largo: lT, cap: .043 };
  parts.dimsRueda = dimsR; parts.texRueda = texturaRueda(cfg, dimsR); parts.texRuedaBlur = texturaRueda(cfg, dimsR, true);
  const matR = mats.mk('#FFFFFF', 'rueda', { map: parts.texRueda, rough: .45, cc: .25, colores: [mats.P.claro.toUpperCase(), mats.P.oscuro.toUpperCase()] });
  parts.rueda = malla(new THREE.CylinderGeometry(rT, rT, lT, 96, 1, false).rotateZ(Math.PI / 2), matR, 'rueda'); parts.rueda.position.set(0, yT, zT); base.add(parts.rueda);
  const matBlur = new THREE.MeshBasicMaterial({ map: parts.texRuedaBlur, transparent: true, opacity: 0, depthWrite: false }); matBlur.userData = { papel: 'rueda', colores: [] };
  parts.ruedaBlur = malla(new THREE.CylinderGeometry(rT + .0008, rT + .0008, lT, 96, 1, true).rotateZ(Math.PI / 2), matBlur, 'rueda-desenfoque'); parts.ruedaBlur.visible = false; parts.rueda.add(parts.ruedaBlur);
  const riel = y => new THREE.CylinderGeometry(.008, .008, lT + .03, 16).rotateZ(Math.PI / 2).translate(0, y, Fd / 2 + .002);
  parts.rieles = malla(mergeBufferGeometries([riel(yT + .047), riel(yT - .047)]), mats.oscuro, 'rieles'); base.add(parts.rieles);
  parts.rueda.rotation.x = anguloDe(cfg.verdict);
  // ---- cuerpo (cápsula corta), cuello, cabeza ----
  const rc = D * P.cuerpoD / 2, b = P.cuerpoBisel, h = P.cuerpoH, prof = [[0, 0]];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; prof.push([rc - b + b * Math.cos(a), b + b * Math.sin(a)]); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push([rc - b + b * Math.cos(a), h - b + b * Math.sin(a)]); } prof.push([0, h]);
  const cuerpo = grp('cuerpo'); cuerpo.position.y = yBaseTop - .002; base.add(cuerpo);
  parts.cuerpo = malla(lathe(prof), mats.primario, 'cuerpo-malla'); cuerpo.add(parts.cuerpo); parts.cuerpoG = cuerpo;
  const rn = rc * P.cuelloD, cuello = grp('cuello'); cuello.position.y = h; cuerpo.add(cuello);
  parts.cuello = malla(new THREE.CylinderGeometry(rn, rn, P.cuelloH + .07, 48).translate(0, (P.cuelloH + .07) / 2 - .02, 0), mats.cuello, 'cuello-malla'); cuello.add(parts.cuello);
  const cabeza = grp('cabeza'); cabeza.position.y = P.cuelloH + ry; cuello.add(cabeza); parts.cabeza = cabeza;
  parts.cabezaMalla = malla(SPH(rx, 64, 40), mats.primario, 'cabeza-malla'); parts.cabezaMalla.scale.y = P.cabezaEscY; cabeza.add(parts.cabezaMalla);
  // superficie analítica del pomo (elipsoide rx, ry, rx)
  const sup = (x, y, salir = 0) => { const z = rx * Math.sqrt(Math.max(1 - (x / rx) ** 2 - (y / ry) ** 2, 0)); const n = new THREE.Vector3(x / rx ** 2, y / ry ** 2, z / rx ** 2).normalize(); return { p: new THREE.Vector3(x, y, z).addScaledVector(n, salir), n }; };
  const pega = (o, s) => { o.position.copy(s.p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), s.n); cabeza.add(o); return o; };
  parts.sup = sup;
  // ---- ojos ----
  const oh = F.ojoAlto * D, ow = oh / F.ojoAspecto, ex = F.ojoSep * ow / 2 + ow / 2, ey = -F.ojoBajoEcuador * D;
  Object.assign(parts.dims, { ojoW: ow, ojoH: oh, ojoX: ex, ojoY: ey });
  parts.ojos = [-1, 1].map(s => {
    const lado = s < 0 ? 'L' : 'R', grupo = pega(grp('ojo' + lado), sup(s * ex, ey, -F.incrustado)), forma = grp('ojo-forma' + lado); grupo.add(forma);
    const oval = malla(SPH(1, 32, 20), mats.ojo, 'ojo-oval' + lado); oval.scale.set(ow / 2, oh / 2, .022); forma.add(oval);
    const gB = SPH(ow * .19, 20, 14).scale(1, 1.08, .35).translate(-ow * .2, oh * .22, .02), gS = SPH(ow * .075, 14, 10).scale(1, 1, .35).translate(ow * .18, -oh * .25, .018);
    const brillo = malla(mergeBufferGeometries([gB, gS]), mats.brillo, 'ojo-brillos' + lado); brillo.userData.centros = [new THREE.Vector3(-ow * .2, oh * .22, .02), new THREE.Vector3(ow * .18, -oh * .25, .018)]; forma.add(brillo);
    const arcoG = mergeBufferGeometries([new THREE.TorusGeometry(ow * .36, .02, 12, 36, Math.PI), SPH(.02, 12, 8).translate(ow * .36, 0, 0), SPH(.02, 12, 8).translate(-ow * .36, 0, 0)]);
    const arco = malla(arcoG.scale(1, 1, .55), mats.ojo, 'ojo-arco' + lado); arco.position.set(0, -oh * .12, .012); arco.visible = false; grupo.add(arco);
    return { grupo, forma, oval, brillo, arco, s };
  });
  // ---- cejas: barritas planas que flotan ----
  const lb = F.cejaLargo * ow;
  parts.cejas = [-1, 1].map(s => { const lado = s < 0 ? 'L' : 'R', g = pega(grp('ceja' + lado), sup(s * ex, ey + oh / 2 + F.cejaAire, .012)), piv = grp('ceja-piv' + lado); g.add(piv);
    piv.add(malla(estadio(lb, F.cejaGrosor, .004, .004), mats.ojo, 'ceja-malla' + lado)); return { grupo: g, piv, s }; });
  // ---- boca: 4 estados planos oscuros ----
  const by = ey - F.bocaBajoOjos * oh, boca = pega(grp('boca'), sup(0, by, .001)); parts.boca = { grupo: boca, estados: {} };
  const tor = (R, t, arc) => mergeBufferGeometries([new THREE.TorusGeometry(R, t, 10, 28, arc), SPH(t, 10, 8).translate(R, 0, 0), SPH(t, 10, 8).translate(R * Math.cos(arc), R * Math.sin(arc), 0)]);
  const sonr = tor(.027, .0068, 1.9).rotateZ(-Math.PI / 2 - .95).translate(0, .016, 0).scale(1, 1, .5);
  const oG = SPH(1, 24, 16).scale(.016, .021, .005);
  const lnG = mergeBufferGeometries([new THREE.CylinderGeometry(.0062, .0062, .03, 12).rotateZ(Math.PI / 2), SPH(.0062, 10, 8).translate(.015, 0, 0), SPH(.0062, 10, 8).translate(-.015, 0, 0)]).scale(1, 1, .5);
  const dS = new THREE.Shape(); dS.moveTo(-.026, 0); dS.lineTo(.026, 0); dS.absarc(0, 0, .026, 0, Math.PI, true);
  const dG = new THREE.ExtrudeGeometry(dS, { depth: .002, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 2, curveSegments: 20 }).translate(0, .009, -.001);
  for (const [k, g] of Object.entries({ sonrisa: sonr, o: oG, linea: lnG, D: dG })) { const m = malla(g, mats.ojo, 'boca-' + k); m.visible = k === 'sonrisa' && cfg.mouth !== 'none'; boca.add(m); parts.boca.estados[k] = m; }
  // ---- coloretes: discos de borde suave que siguen la curvatura ----
  const ct = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const colCol = new THREE.Color(mats.P.rosa).lerp(new THREE.Color(mats.P.primario), .05);
  parts.coloretes = [-1, 1].map(s => { const pg = new THREE.PlaneGeometry(.09, .058, 8, 6), p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getX(i) ** 2 + p.getY(i) ** 2) / (2 * .2));
    const m = new THREE.MeshBasicMaterial({ color: colCol, alphaMap: ct, transparent: true, opacity: F.coloreteMin, depthWrite: false, toneMapped: false }); m.userData = { papel: 'colorete', colores: [] };
    const o = malla(pg, m, 'colorete' + (s < 0 ? 'L' : 'R')); o.renderOrder = 2; pega(o, sup(s * (ex + ow * .44), ey - oh * .34, .004)); return o; });
  // ---- gota de tinta con charquito (rasgo de firma) ----
  const G = cfg.gota, Rc = rx * rx / ry, charco = (() => { const s = new THREE.Shape(), N = 90;
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = G.charco * (1 + .13 * Math.sin(5 * a + .6) + .05 * Math.sin(3 * a)); i ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r, 0); }
      const g = new THREE.ExtrudeGeometry(s, { depth: .002, bevelEnabled: true, bevelThickness: .007, bevelSize: .006, bevelSegments: 3, curveSegments: 4 }); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - (p.getX(i) ** 2 + p.getZ(i) ** 2) / (2 * Rc)); g.computeVertexNormals(); return suavizar(g); })();
  parts.charco = malla(charco, mats.acento, 'gota-charco'); parts.charco.position.y = ry - .002; cabeza.add(parts.charco);
  const gotaPiv = grp('gota'); gotaPiv.position.set(0, ry + .001, 0); cabeza.add(gotaPiv);
  const gotaIncl = grp('gota-incl'); gotaIncl.rotation.z = -G.inclinacion * Math.PI / 180; gotaPiv.add(gotaIncl);
  const perfil = [[0, 0], [.9, 0], [1, .08], [1, .22], [.92, .37], [.74, .53], [.52, .69], [.3, .84], [.12, .95], [0, 1]].map(([r, y]) => [r * G.ancho, y * G.alto]);
  parts.gota = { piv: gotaPiv, incl: gotaIncl, malla: malla(lathe(perfil, 48), mats.acento, 'gota-malla') }; gotaIncl.add(parts.gota.malla);
  // ---- brazos (solo variante B): manoplas del color del cuerpo ----
  parts.brazos = [];
  if (cfg.arms) for (const s of [-1, 1]) {
    const lado = s < 0 ? 'L' : 'R', g = grp('brazo' + lado), r = cfg.brazos.grosor, la = cfg.brazos.largo - .07;
    const geo = mergeBufferGeometries([new THREE.CylinderGeometry(r, r * .95, la, 16, 1, true).translate(0, -la / 2, 0), SPH(r, 16, 10), SPH(.046, 20, 14).scale(1, 1.1, .82).translate(0, -la - .03, 0), SPH(.019, 14, 10).translate(-s * .036, -la - .012, .018)]);
    const m = malla(geo, mats.primario, 'brazo-malla' + lado); g.add(m); g.position.set(s * rc * .93, h * .8, 0); g.rotation.z = s * .35; cuerpo.add(g); parts.brazos.push({ grupo: g, malla: m, s });
  }
  // ---- huella en el suelo (hija de root, no se mueve con el sello) ----
  parts.texHuella = texturaHuella(cfg, cfg.verdict, dimsH);
  const mh = new THREE.MeshBasicMaterial({ map: parts.texHuella, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); mh.userData = { papel: 'huella', colores: [mats.P.acento.toUpperCase()] };
  parts.huella = malla(new THREE.PlaneGeometry(dimsH.ancho, dimsH.fondo), mh, 'huella'); parts.huella.rotation.x = -Math.PI / 2; parts.huella.position.y = .0015; parts.huella.visible = false; root.add(parts.huella);
  parts.dimsHuella = dimsH;
  if (mats.toon) for (const m of [parts.bloque, parts.almohadilla, parts.cuerpo, parts.cuello, parts.cabezaMalla, parts.gota.malla, parts.charco, ...parts.brazos.map(b => b.malla)]) parts.contornos.push(contorno(m));
  root.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent && !o.userData.contorno; });
  return parts;
}

// ---- confi/expressions.js ----
// Expresiones como DATOS. Cejas: y (m, + arriba), r (rad, + = extremo interior arriba), s (escala). Ojos: sy (alto 0–1, párpado = forma del óvalo),
// esc (tamaño), arco (^ ^). mir = mirada [x, y] en −1…1 (0,0 = a cámara). boca: sonrisa | o | linea | D. colorete 0–1. gota: neutra | estirada | rebote | aplastada.
const EXPRESIONES = {
  neutral:       { nombre: 'neutral-amable',           cLy: 0,     cLr: .08,  cRy: 0,     cRr: .08,  sL: 1,   sR: 1,   esc: 1,    arco: 0, mir: [.35, -.3],  boca: 'sonrisa', bEsc: 1,   bGiro: 0,    bInv: 0, bX: 0,     colorete: .6, gota: 'neutra',    estiron: 1 },
  sospecha:      { nombre: 'sospecha · algo no cuadra', cLy: -.013, cLr: -.34, cRy: .024,  cRr: .1,   sL: .48, sR: .62, esc: 1,    arco: 0, mir: [.85, .02],  boca: 'linea',   bEsc: .8,  bGiro: -.14, bInv: 0, bX: .008,  colorete: 0,  gota: 'neutra',    estiron: 1 },
  concentracion: { nombre: 'concentración · escaneo',  cLy: -.016, cLr: 0,    cRy: -.016, cRr: 0,    sL: .66, sR: .66, esc: 1,    arco: 0, mir: [-.15, -.85], boca: 'linea',  bEsc: .7,  bGiro: 0,    bInv: 0, bX: 0,     colorete: .3, gota: 'neutra',    estiron: 1 },
  alarma:        { nombre: 'alarma',                   cLy: .034,  cLr: .28,  cRy: .034,  cRr: .28,  sL: 1,   sR: 1,   esc: 1.15, arco: 0, mir: [.7, .12],   boca: 'o',       bEsc: 1.1, bGiro: 0,    bInv: 0, bX: 0,     colorete: 0,  gota: 'estirada',  estiron: 1.04 },
  alegria:       { nombre: 'alegría · confirmado',     cLy: .02,   cLr: .05,  cRy: .02,   cRr: .05,  sL: 1,   sR: 1,   esc: 1,    arco: 1, mir: [0, 0],      boca: 'D',       bEsc: 1,   bGiro: 0,    bInv: 0, bX: 0,     colorete: 1,  gota: 'rebote',    estiron: 1 },
  tristeza:      { nombre: 'empatía · tristeza',       cLy: .01,   cLr: .4,   cRy: .01,   cRr: .4,   sL: .84, sR: .84, esc: 1,    arco: 0, mir: [-.2, -.85], boca: 'sonrisa', bEsc: .8,  bGiro: 0,    bInv: 1, bX: 0,     colorete: .4, gota: 'aplastada', estiron: .97 },
  orgullo:       { nombre: 'orgullo seguro',           cLy: 0,     cLr: -.04, cRy: .028,  cRr: -.16, sL: .82, sR: 1,   esc: 1,    arco: 0, mir: [0, 0],      boca: 'sonrisa', bEsc: .85, bGiro: .2,   bInv: 0, bX: .009,  colorete: .5, gota: 'neutra',    estiron: 1 },
  sorpresa:      { nombre: 'sorpresa cómica',          cLy: .04,   cLr: .1,   cRy: .04,   cRr: .1,   sL: 1.04, sR: 1.04, esc: 1.12, arco: 0, mir: [-.38, .16], boca: 'o',      bEsc: .75, bGiro: 0,    bInv: 0, bX: 0,     colorete: .3, gota: 'estirada',  estiron: 1.07 },
  // internas (poses y animaciones)
  aprieta:       { nombre: 'ojos apretados',           cLy: -.012, cLr: -.28, cRy: -.012, cRr: -.28, sL: .1,  sR: .1,  esc: 1,    arco: 0, mir: [0, 0],      boca: 'linea',   bEsc: .8,  bGiro: 0,    bInv: 0, bX: 0,     colorete: .2, gota: 'neutra',    estiron: 1 },
  alto:          { nombre: 'advertencia',              cLy: -.006, cLr: -.24, cRy: -.006, cRr: -.24, sL: .9,  sR: .9,  esc: 1,    arco: 0, mir: [.6, -.05],  boca: 'linea',   bEsc: .9,  bGiro: 0,    bInv: 0, bX: 0,     colorete: 0,  gota: 'estirada',  estiron: 1.03 }
};
const ORDEN_EXPR = ['neutral', 'sospecha', 'concentracion', 'alarma', 'alegria', 'tristeza', 'orgullo', 'sorpresa'];
const NUM = ['cLy', 'cLr', 'cRy', 'cRr', 'sL', 'sR', 'esc', 'bEsc', 'bGiro', 'bX', 'colorete', 'estiron'];
function mezclar(a, b, k) {   // interpolación suave; lo discreto cambia a mitad
  const o = { ...(k < .5 ? a : b) }; for (const n of NUM) o[n] = a[n] + (b[n] - a[n]) * k;
  o.mir = [a.mir[0] + (b.mir[0] - a.mir[0]) * k, a.mir[1] + (b.mir[1] - a.mir[1]) * k];
  if (a.arco !== b.arco) { const c = Math.abs(k - .5) * 2; o.sL *= c; o.sR *= c; }   // cierra y abre al cambiar de óvalo a arco
  return o;
}
// aplica a las piezas. parpado: 1 abierto → 0 cerrado (lo pone el animador)
function aplicarExpresion(parts, e, cfg, parpado = 1) {
  const { ojoW: w, ojoH: h } = parts.dims;
  parts.ojos.forEach(o => { const sy = Math.max((o.s < 0 ? e.sL : e.sR) * parpado, .06), arco = e.arco && parpado > .5;
    o.forma.visible = !arco; o.arco.visible = !!arco;
    o.forma.scale.set(e.esc * (1 + (1 - Math.min(sy, 1)) * .12), e.esc * sy, e.esc);
    o.forma.position.set(e.mir[0] * .2 * w, e.mir[1] * .16 * h - (1 - Math.min(sy, 1)) * h * .12, 0);
    o.brillo.visible = sy > .35; o.arco.scale.setScalar(e.esc); });
  parts.cejas.forEach(c => { const L = c.s < 0; c.piv.position.y = L ? e.cLy : e.cRy; c.piv.rotation.z = -c.s * (L ? e.cLr : e.cRr); });
  const B = parts.boca; for (const k in B.estados) B.estados[k].visible = cfg.mouth !== 'none' && k === e.boca;
  B.grupo.children.forEach(m => { m.scale.set(e.bEsc, e.bEsc * (e.bInv ? -1 : 1), 1); m.rotation.z = e.bGiro; m.position.x = e.bX; });
  const C = cfg.cara; parts.coloretes.forEach(m => { m.material.opacity = e.colorete > 0 ? C.coloreteMin + (C.coloreteMax - C.coloreteMin) * e.colorete : 0; m.visible = e.colorete > 0; });
}

// ---- confi/poses.js ----
// Poses como datos: transformaciones del pivote (base), cabeza, brazos (variante B), expresión, veredicto y huella.
const POSES = {
  reposo:       { nombre: 'reposo de cara',          expr: 'neutral',       y: 0,   z: 0, inclX: 0,    inclZ: 0,   s: 1,    yaw: 0,   pitch: 0,   gotaX: 0,   brazos: { L: 'reposo', R: 'reposo' } },
  anticipacion: { nombre: 'sellazo · anticipación',  expr: 'aprieta',       y: 0,   z: 0, inclX: -.2,  inclZ: 0,   s: .8,   yaw: 0,   pitch: -.05, gotaX: .25, brazos: { L: 'atras', R: 'atras' } },
  impacto:      { nombre: 'sellazo · impacto',       expr: 'aprieta',       y: 0,   z: 0, inclX: 0,    inclZ: 0,   s: .72,  yaw: 0,   pitch: .04, gotaX: -.35, brazos: { L: 'abajo', R: 'abajo' }, huella: 1, huellaEsc: 1.07 },
  escaneo:      { nombre: 'escaneo',                 expr: 'concentracion', y: 0,   z: 0, inclX: .04,  inclZ: -.12, s: 1,   yaw: .52, pitch: .1,  gotaX: 0,   mir: [.75, -.4], brazos: { L: 'reposo', R: 'senala' } },
  alto:         { nombre: 'alto · advertencia',      expr: 'alto',          y: 0,   z: 0, inclX: 0,    inclZ: 0,   s: 1,    yaw: 0,   pitch: 0,   gotaX: 0,   veredicto: 'nocuadra', brazos: { L: 'reposo', R: 'alto' } },
  celebracion:  { nombre: 'celebración',             expr: 'alegria',       y: .26, z: 0, inclX: 0,    inclZ: 0,   s: 1.15, yaw: 0,   pitch: -.06, gotaX: -.5, veredicto: 'confirmado', brazos: { L: 'arriba', R: 'arriba' } }
};
const ORDEN_POSES = ['reposo', 'anticipacion', 'impacto', 'escaneo', 'alto', 'celebracion'];
// gestos de brazo: rotación (x, z·lado) del hombro
const GESTOS = { reposo: [0, .35], abajo: [0, .75], atras: [.5, .55], arriba: [0, 2.55], alto: [-.25, 2.75], senala: [-.25, 1.45], pulgar: [-1.25, .3] };

// ---- confi/animations.js ----
// Animaciones de firma como funciones de muestreo: sample(u, o, ctl) escribe en o (y, z, inclX, inclZ, s, yaw, pitch, gotaX, mir, brazos, huella).
// Curvas con anticipación y asentamiento; nada a tirones. s = aplastar/estirar (createConfi conserva el volumen: X·Z = 1/√s).
const E = {
  out: k => 1 - (1 - k) ** 3, in: k => k ** 3, inOut: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2,
  back: k => { const c = 1.6; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }
};
const cl = (k) => Math.max(0, Math.min(1, k)), seg = (u, a, b) => cl((u - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const ANIMS = {
  // SELLAZO, 30 fps: anticipación 0–8 · salto 9–14 · impacto 15 · rebote 16–22 · asentamiento 23–30 · se aparta y enseña la huella 30–42
  stamp: { dur: 46 / 30, eventos: [{ t: 15 / 30, type: 'stamp:impact' }], sample(u, o, c) {
    const f = u * 30;
    if (f < 9) { const k = E.out(seg(f, 0, 8)); o.s = lerp(1, .8, k); o.inclX = lerp(0, -.2, k); o.gotaX = .3 * k; o.brazos = { L: 'atras', R: 'atras' }; c.expr('aprieta'); }
    else if (f < 12) { const k = E.out(seg(f, 9, 12)); o.y = .24 * k; o.s = lerp(.8, 1.12, k); o.inclX = lerp(-.2, .05, k); o.brazos = { L: 'arriba', R: 'arriba' }; c.expr('alto'); }
    else if (f < 15) { const k = E.in(seg(f, 12, 15)); o.y = .24 * (1 - k); o.s = 1.12 - .05 * k; o.inclX = .05 * (1 - k); o.brazos = { L: 'arriba', R: 'arriba' }; }
    else { const w = (f - 15) / 30; o.s = 1 - .28 * Math.exp(-w * 9) * Math.cos(w * 22); o.huella = 1; o.brazos = { L: 'abajo', R: 'abajo' }; c.expr(f < 30 ? 'aprieta' : 'orgullo', f < 30 ? .05 : .12);
      if (f >= 30) { const k = E.inOut(seg(f, 30, 42)); o.z = -.42 * k; o.y = .12 * Math.sin(Math.PI * k); o.s *= 1 + .06 * Math.sin(Math.PI * k); o.brazos = { L: 'reposo', R: f > 38 ? 'pulgar' : 'reposo' }; } } } },
  idle: { dur: 6, loop: true, sample(u, o, c) { c.expr('neutral'); } },   // respiración, parpadeo y vaivén de la gota los pone createConfi (st.idle)
  // ESCANEO: barrido lento de izquierda a derecha sobre un documento; mira abajo, nunca a cámara
  scan: { dur: 4.8, loop: true, sample(u, o, c) { const k = u < 2.4 ? E.inOut(u / 2.4) : 1 - E.inOut((u - 2.4) / 2.4), gx = lerp(-.8, .8, k);
    o.mir = [gx, -.55]; o.yaw = gx * .28; o.pitch = .12; o.inclZ = -gx * .03; c.expr('concentracion'); } },
  alarm: { dur: 1.2, sample(u, o, c) { c.expr('alarma', .06); const k = seg(u, 0, .15); o.s = lerp(1, 1.12, E.out(k)) - .12 * E.inOut(seg(u, .15, .6)) + .03 * Math.exp(-4 * u) * Math.sin(u * 30);
    o.inclZ = .035 * Math.exp(-3 * u) * Math.sin(u * 42); o.brazos = { L: 'alto', R: 'alto' }; } },
  celebrate: { dur: 1.2, sample(u, o, c) { c.expr('alegria', .08); const k = seg(u, .1, .7);
    if (u < .1) o.s = lerp(1, .86, E.out(u / .1)); else if (u < .7) { o.y = .3 * Math.sin(Math.PI * k); o.s = 1.15 - .1 * k; o.gotaX = -.5 * Math.sin(Math.PI * k); }
    else { const w = u - .7; o.s = 1 - .14 * Math.exp(-w * 8) * Math.cos(w * 20); }
    o.brazos = { L: 'arriba', R: 'arriba' }; } },
  sad: { dur: 2, sample(u, o, c) { c.expr('tristeza', .3); const k = E.inOut(seg(u, 0, 1.2)); o.s = lerp(1, .95, k); o.pitch = .14 * k; o.brazos = { L: 'abajo', R: 'abajo' }; } }
};

// ---- confi/audioCues.js ----
// Solo emite eventos con su instante, para poner el sonido en edición: 'stamp:impact', 'wheel:spin', 'wheel:stop'.
function crearCues() {
  const lista = [], subs = new Set();
  return { lista, emit(type, t, data = {}) { const e = { type, t: +t.toFixed(4), ...data }; lista.push(e); subs.forEach(f => f(e)); return e; },
    on(f) { subs.add(f); return () => subs.delete(f); }, clear() { lista.length = 0; } };
}

// ---- confi/createConfi.js ----
// createConfi(config) → { root, parts, setExpression, setPose, setVerdict, play, update(dt), events, sampleClip, dispose }

const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const poseBase = n => { const p = POSES[n]; return { y: p.y, z: p.z, inclX: p.inclX, inclZ: p.inclZ, s: p.s, yaw: p.yaw, pitch: p.pitch, gotaX: p.gotaX, mir: p.mir || null, brazos: { ...p.brazos }, huella: p.huella || 0, huellaEsc: p.huellaEsc || 1 }; };

function createConfi(config = 'v5B', { idle = true, seed = 7 } = {}) {
  const cfg = typeof config === 'string' ? configDe(config) : config, parts = construir(cfg), cues = crearCues(), rnd = azar(seed);
  const st = { t: 0, idle, expr: { ...EXPRESIONES.neutral }, de: null, a: null, k: 1, dur: .15, nombre: 'neutral', pose: 'reposo', base: poseBase('reposo'),
    anim: null, parpado: 1, blinkAt: 3 + rnd() * 3, blinkT: -9, veredicto: cfg.verdict, rueda: null, gota: { ax: 0, az: 0, vx: 0, vz: 0, s: 1, vs: 0 }, prev: null, vel: null, ultimo: null };
  function setExpression(nombre, { dur = .15 } = {}) {
    if (!EXPRESIONES[nombre]) throw new Error('expresión desconocida: ' + nombre); st.nombre = nombre;
    if (dur <= 0) { st.expr = { ...EXPRESIONES[nombre] }; st.a = null; } else { st.de = { ...st.expr }; st.a = EXPRESIONES[nombre]; st.k = 0; st.dur = dur; }
    return api; }
  const ctl = { expr: (n, dur = .1) => { if (st.nombre !== n) setExpression(n, { dur }); } };
  function setVerdict(v, { spin = false } = {}) {
    const vieja = st.veredicto; st.veredicto = v;
    if (vieja !== v || !parts.huella.material.map.userData.v) { for (const [mesh, op] of [[parts.huella, {}], [parts.almTexto, { espejo: true, almohadilla: true }]]) {
      const t = texturaHuella(cfg, v, parts.dimsHuella, op); t.userData.v = v; mesh.material.map.dispose(); mesh.material.map = t; mesh.material.needsUpdate = true; } parts.texHuella = parts.huella.material.map; }
    if (spin) { const a0 = parts.rueda.rotation.x, base = anguloDe(v), vueltas = Math.ceil((a0 - base) / (2 * Math.PI)) + 3;
      st.rueda = { desde: a0, hasta: base + vueltas * 2 * Math.PI, u: 0, v, parado: false, prev: a0 }; cues.emit('wheel:spin', st.t, { verdict: v }); }
    else { st.rueda = null; parts.rueda.rotation.x = anguloDe(v); parts.ruedaBlur.visible = false; }
    return api; }
  function setPose(nombre) { const p = POSES[nombre]; if (!p) throw new Error('pose desconocida: ' + nombre);
    st.pose = nombre; st.base = poseBase(nombre); st.anim = null; setExpression(p.expr, { dur: 0 }); if (p.veredicto) setVerdict(p.veredicto);
    st.gota = { ax: 0, az: 0, vx: 0, vz: 0, s: 1, vs: 0 }; st.prev = st.vel = null; return api; }
  function play(nombre) { if (!ANIMS[nombre]) throw new Error('animación desconocida: ' + nombre); st.anim = { nombre, t0: st.t, prevU: -1 }; return api; }
  const V = new THREE.Vector3();
  function update(dt = 0) {
    st.t += dt;
    if (st.a) { st.k = Math.min(1, st.k + (dt > 0 ? dt / st.dur : 0)); st.expr = mezclar(st.de, st.a, E.inOut(st.k)); if (st.k >= 1) { st.expr = { ...st.a }; st.a = null; } }
    const o = { ...st.base, brazos: { ...st.base.brazos } };
    if (st.anim) { const A = ANIMS[st.anim.nombre], u0 = st.t - st.anim.t0, u = A.loop ? u0 % A.dur : Math.min(u0, A.dur); A.sample(u, o, ctl);
      for (const ev of A.eventos || []) if (st.anim.prevU < ev.t && u >= ev.t) cues.emit(ev.type, st.anim.t0 + ev.t, { anim: st.anim.nombre });
      st.anim.prevU = u; if (!A.loop && u0 >= A.dur) { st.anim = null; } }
    let parpado = 1;
    if (st.idle) { o.s *= 1 + .015 * Math.sin(2 * Math.PI * st.t / 3);
      if (st.t >= st.blinkAt) { st.blinkT = st.t; st.blinkAt = st.t + 3 + rnd() * 3; }
      const b = st.t - st.blinkT; if (b < .16) parpado = b < .06 ? 1 - E.out(b / .06) : E.inOut((b - .06) / .1); }
    st.parpado = parpado;
    const s = o.s * st.expr.estiron, k = 1 / Math.sqrt(s);
    parts.base.position.set(0, o.y, o.z); parts.base.rotation.set(o.inclX, 0, o.inclZ); parts.base.scale.set(k, s, k);
    parts.cabeza.rotation.set(o.pitch, o.yaw, 0);
    const e = o.mir ? { ...st.expr, mir: o.mir } : st.expr; st.ultimo = { ...o, expr: e, parpado, s };
    aplicarExpresion(parts, e, cfg, parpado);
    for (const b of parts.brazos) { const g = GESTOS[o.brazos[b.s < 0 ? 'L' : 'R']] || GESTOS.reposo; b.grupo.rotation.set(g[0], 0, b.s * g[1]); }
    parts.huella.visible = o.huella > 0; parts.huella.material.opacity = o.huella; parts.huella.scale.setScalar(o.huellaEsc || 1);
    // rueda
    if (st.rueda) { const R = st.rueda; R.u += dt; const a = anguloGiro(R.desde, R.hasta, R.u), vel = dt > 0 ? Math.abs(a - R.prev) / dt : 0; R.prev = a;
      parts.rueda.rotation.x = a; parts.ruedaBlur.material.opacity = Math.min(1, vel / 22) * .95; parts.ruedaBlur.visible = parts.ruedaBlur.material.opacity > .02;
      if (!R.parado && R.u >= .9) { R.parado = true; cues.emit('wheel:stop', st.t - (R.u - .9), { verdict: R.v }); }
      if (giroTerminado(R.u)) { parts.rueda.rotation.x = anguloDe(R.v); parts.ruedaBlur.visible = false; st.rueda = null; } }
    // gota: muelle secundario que sigue a la cabeza con retardo + estado emocional
    parts.root.updateMatrixWorld(true); V.setFromMatrixPosition(parts.cabeza.matrixWorld); const g = st.gota, G = cfg.gota;
    if (dt > 0 && st.prev) { const v = V.clone().sub(st.prev).divideScalar(dt), acc = st.vel ? v.clone().sub(st.vel).divideScalar(dt) : new THREE.Vector3(); st.vel = v;
      acc.clampScalar(-60, 60); const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
      for (let i = 0; i < n; i++) { g.vz += (-G.muelle * g.az - G.amortiguacion * g.vz + acc.x * .05) * h; g.vx += (-G.muelle * g.ax - G.amortiguacion * g.vx - acc.z * .05) * h;
        g.vs += (-G.muelle * (g.s - 1) - G.amortiguacion * g.vs - acc.y * .012) * h; g.az += g.vz * h; g.ax += g.vx * h; g.s = Math.max(.6, Math.min(1.5, g.s + g.vs * h)); } }
    st.prev = V.clone();
    const modo = e.gota, sway = st.idle ? .05 * Math.sin(st.t * 1.7 + .5) + .02 * Math.sin(st.t * 3.1) : 0;
    let sy = 1, sxz = 1; if (modo === 'estirada') { sy = 1.3; sxz = .88; } else if (modo === 'aplastada') { sy = .72; sxz = 1.18; } else if (modo === 'rebote') { sy = 1.08 + .1 * Math.sin(st.t * 15); sxz = 1 / Math.sqrt(sy); }
    parts.gota.piv.rotation.set(g.ax + (o.gotaX || 0), 0, g.az + sway); const incl = Math.hypot(g.ax + (o.gotaX || 0), g.az + sway + G.inclinacion * Math.PI / 180);
    parts.gota.piv.position.y = parts.dims.ry + .001 + G.ancho * sxz * Math.sin(Math.min(incl, 1.2)) * .9;   // al inclinarse, sube para no hundir el borde
    parts.gota.piv.scale.set(sxz / Math.sqrt(g.s), sy * g.s, sxz / Math.sqrt(g.s));
    return api; }
  // clip de animación (transformaciones de los nodos con nombre) para exportar a glTF
  function sampleClip(nombre, dur, fps = 30) {
    const nodos = []; parts.root.traverse(o => { if (o.name && o !== parts.root) nodos.push(o); });
    const idle0 = st.idle; setPose('reposo'); st.t = 0; st.blinkAt = 1.2; st.idle = nombre === 'idle'; if (nombre !== 'idle') play(nombre);
    const N = Math.round(dur * fps), times = [], reg = nodos.map(() => ({ p: [], q: [], s: [] }));
    for (let f = 0; f <= N; f++) { update(f ? 1 / fps : 0); times.push(f / fps); nodos.forEach((o, i) => { reg[i].p.push(...o.position.toArray()); reg[i].q.push(...o.quaternion.toArray()); reg[i].s.push(...o.scale.toArray()); }); }
    const cambia = a => a.some((v, i) => Math.abs(v - a[i % (a.length / times.length)]) > 1e-5), tracks = [];
    nodos.forEach((o, i) => { const r = reg[i];
      if (cambia(r.p)) tracks.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, times, r.p));
      if (cambia(r.q)) tracks.push(new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, times, r.q));
      if (cambia(r.s)) tracks.push(new THREE.VectorKeyframeTrack(`${o.name}.scale`, times, r.s)); });
    st.idle = idle0; setPose('reposo'); update(0); return new THREE.AnimationClip(nombre, dur, tracks); }
  function dispose() { parts.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const k of ['map', 'alphaMap']) o.material[k]?.dispose?.(); o.material.dispose(); } }); }
  const api = { root: parts.root, parts, config: cfg, events: cues, setExpression, setPose, setVerdict, play, update, sampleClip, dispose,
    get estado() { return { t: st.t, expresion: st.nombre, pose: st.pose, veredicto: st.veredicto, anim: st.anim?.nombre || null, ultimo: st.ultimo }; } };
  setPose('reposo'); setVerdict(cfg.verdict); update(0); return api;
}

// ---- web/mascota.js ----
// <confi-mascota>: Confi v5-B vivo en cualquier web. Depende de createConfi, VEREDICTOS y aplicarExpresion (mismo bundle).
// Atributos: modo="flotante" (esquina, por defecto) | "acompanante" (sigue al ratón sin estorbar) | "inline" (llena su contenedor) · lang="es"|"en" · lado="derecha"|"izquierda"
//            tamano="170" (px de ancho en modo flotante) · scroll="si"|"no" (la rueda sigue el progreso de la página) · saludo="texto"
// Secciones de la página: data-confi="confirmado|nocuadra|porconfirmar|scan|celebrate|alarm|sad" · data-confi-dice="texto del bocadillo"
// API JS: el.sellar('confirmado') · el.decir('texto', ms) · el.expresion('alegria') · el.animar('celebrate')
const GRITO = { confirmado: { es: '¡Confirmado!', en: 'Confirmed!' }, nocuadra: { es: '¡Algo no cuadra!', en: "Something's off!" }, porconfirmar: { es: '¡Por confirmar!', en: 'To confirm!' } };
const ORDEN_SCROLL = ['porconfirmar', 'nocuadra', 'confirmado'];
const CSS = `:host{display:block;position:relative;pointer-events:none;z-index:2147483000}
:host([modo="flotante"]),:host(:not([modo])){position:fixed;bottom:12px;right:12px;width:var(--confi-w,170px);height:calc(var(--confi-w,170px)*1.25)}
:host([lado="izquierda"]){right:auto;left:12px}
:host([modo="inline"]){width:100%;height:100%;min-height:260px}
canvas{width:100%;height:100%;display:block;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}
.bocadillo{position:absolute;left:50%;bottom:86%;transform:translate(-50%,8px) scale(.85);opacity:0;transition:opacity .18s,transform .25s cubic-bezier(.3,1.6,.5,1);
 background:#fff;color:#16233B;font:900 14px/1.2 "Arial Black",Arial,sans-serif;padding:9px 13px;border-radius:14px;white-space:nowrap;max-width:240px;
 box-shadow:0 6px 18px rgba(22,35,59,.22);pointer-events:none;text-align:center}
.bocadillo.largo{white-space:normal;width:max-content;font:800 13px/1.25 Arial,sans-serif}
.bocadillo::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}
.bocadillo.ver{opacity:1;transform:translate(-50%,0) scale(1)}
.bocadillo.confirmado{background:#2F5D45;color:#fff}.bocadillo.confirmado::after{border-top-color:#2F5D45}
.bocadillo.nocuadra{background:#D85F3A;color:#fff}.bocadillo.nocuadra::after{border-top-color:#D85F3A}
.bocadillo.porconfirmar{background:#F2B544;color:#16233B}.bocadillo.porconfirmar::after{border-top-color:#F2B544}
:host(:not([modo="inline"])) .bocadillo{left:auto;right:6px;transform:translateY(8px) scale(.85);transform-origin:85% 100%;white-space:normal;width:max-content;max-width:min(240px,70vw)}
:host(:not([modo="inline"])) .bocadillo.ver{transform:none}
:host(:not([modo="inline"])) .bocadillo::after{left:auto;right:calc(var(--confi-w,170px) / 2 - 13px)}
:host([lado="izquierda"]:not([modo="inline"])) .bocadillo{right:auto;left:6px;transform-origin:15% 100%}
:host([lado="izquierda"]:not([modo="inline"])) .bocadillo::after{right:auto;left:calc(var(--confi-w,170px) / 2 - 13px)}
:host([modo="acompanante"]){position:fixed;left:0;top:0;width:var(--confi-w,112px);height:calc(var(--confi-w,112px)*1.25);will-change:transform,opacity;transition:opacity .3s}
:host([modo="acompanante"]) canvas{pointer-events:none;cursor:default}
@media (max-width:640px){:host([modo="flotante"]),:host(:not([modo])){--confi-w:var(--confi-w-movil,118px);bottom:8px;right:8px}}`;

class ConfiMascota extends HTMLElement {
  connectedCallback() {
    if (this._listo) return; this._listo = true;
    const sh = this.attachShadow({ mode: 'open' }); sh.innerHTML = `<style>${CSS}</style><canvas tabindex="0" role="img"></canvas><div class="bocadillo" aria-live="polite"></div>`;
    this.lang = this.getAttribute('lang') || document.documentElement.lang?.slice(0, 2) || 'es'; if (!['es', 'en'].includes(this.lang)) this.lang = 'es';
    if (this.hasAttribute('tamano')) this.style.setProperty('--confi-w', parseInt(this.getAttribute('tamano')) + 'px');
    this.cv = sh.querySelector('canvas'); this.bo = sh.querySelector('.bocadillo');
    this.cv.setAttribute('aria-label', this.lang === 'en' ? 'Confi, the ConfirMad stamp. Click to stamp.' : 'Confi, el sello de ConfirMad. Pulsa para sellar.');
    this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // acompañante: solo con ratón real y sin «reducir movimiento»; en táctil vuelve a la esquina
    if (this.getAttribute('modo') === 'acompanante' && (this.quieto || !matchMedia('(hover: hover) and (pointer: fine)').matches)) this.setAttribute('modo', 'flotante');
    this.acompa = this.getAttribute('modo') === 'acompanante';
    // arranque perezoso: solo cuando el componente entra en pantalla
    this._io = new IntersectionObserver(es => { this.visible = es[0].isIntersecting; if (this.visible && !this.c) this._iniciar(); }, { rootMargin: '200px' }); this._io.observe(this);
  }
  disconnectedCallback() { this._io?.disconnect(); this._ioSec?.disconnect(); cancelAnimationFrame(this._raf); removeEventListener('scroll', this._onScroll); removeEventListener('pointermove', this._onMove); this.R?.dispose(); this.c?.dispose(); this._listo = false; }

  _iniciar() {
    const R = this.R = new THREE.WebGLRenderer({ canvas: this.cv, alpha: true, antialias: true, powerPreference: 'low-power' });
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.setClearColor(0, 0);
    const E3 = this.escena = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xFFE7CF, 1.6); key.position.set(1.7, 3.6, 1.7); E3.add(key);
    const rim = new THREE.DirectionalLight(0xCFE0FF, 1.5); rim.position.set(-2.2, 2.0, -2.6); E3.add(rim);
    E3.add(new THREE.HemisphereLight(0xFFFFFF, 0xE6ECE8, .8));
    const rel = new THREE.DirectionalLight(0xFFF6EC, .7); rel.position.set(-.4, .9, 3); E3.add(rel);
    this.c = createConfi(configDe('v5B', { lang: this.lang }), { idle: true, seed: 11 });
    this.pivote = new THREE.Group(); this.pivote.add(this.c.root); E3.add(this.pivote);
    // sombra de contacto suave (sin mapas de sombras: barato)
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g = sc.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(22,35,59,.35)'); gr.addColorStop(1, 'rgba(22,35,59,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(.95, .6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    this.sombra.rotation.x = -Math.PI / 2; this.sombra.position.y = .001; E3.add(this.sombra);
    this.cam = new THREE.PerspectiveCamera(24, 1, .05, 30); this.cam.position.set(0, 1.05, 3.9); this.cam.lookAt(0, .6, 0);
    // estado de interacción
    this.mira = [0, 0]; this.miraObj = [0, 0]; this.vel = 0; this.inclina = 0; this.entrada = 0; this.tUlt = performance.now(); this.tQuieto = 0;
    this.veredicto = 'porconfirmar'; this.c.setVerdict('porconfirmar'); this.bloqueo = 0; this.finalHecho = false; this.yPrev = scrollY;
    // ratón / dedo: los ojos y la cabeza siguen al puntero
    this._onMove = e => { const r = this.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .35;
      this.miraObj = [Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth * .45))), Math.max(-1, Math.min(1, -(e.clientY - cy) / (innerHeight * .45)))]; this.tQuieto = 0;
      this.ptr = [e.clientX, e.clientY]; this.bajo = e.target; this.tMueve = performance.now(); };
    if (this.acompa) { const w = this.clientWidth || 112, h = this.clientHeight || 140; this.pos = [innerWidth - w - 16, innerHeight - h - 16]; this.velX = 0; this.tMueve = -1e9; this.ptr = null; this.ladoX = 1; this.ladoY = 1; this.opa = 1;
      document.addEventListener('pointerleave', () => { this.tMueve = -1e9; }); }
    addEventListener('pointermove', this._onMove, { passive: true });
    // scroll: velocidad → se inclina y la gota se bambolea; progreso → gira la rueda de veredictos
    this._onScroll = () => { this.vel += (scrollY - this.yPrev); this.yPrev = scrollY; this.tQuieto = 0;
      if (this.getAttribute('scroll') !== 'no' && performance.now() > this.bloqueo) { const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? scrollY / max : 0;
        const v = ORDEN_SCROLL[Math.min(2, Math.floor(p * 3))]; if (v !== this.veredicto) { this.veredicto = v; this.c.setVerdict(v, { spin: !this.quieto }); }
        if (p > .985 && !this.finalHecho) { this.finalHecho = true; this.sellar('confirmado'); } if (p < .9) this.finalHecho = false; } };
    addEventListener('scroll', this._onScroll, { passive: true });
    // clic / tecla: sella con el veredicto actual (y lo grita)
    const sellarYa = () => this.sellar(this.veredicto); this.cv.addEventListener('click', sellarYa); this.cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sellarYa(); } });
    this.cv.addEventListener('pointerenter', () => { if (performance.now() > this.bloqueo) { this.c.setExpression('sorpresa', { dur: .08 }); clearTimeout(this._tH); this._tH = setTimeout(() => this.c.setExpression('alegria'), 350); } });
    this.cv.addEventListener('pointerleave', () => { clearTimeout(this._tH); if (performance.now() > this.bloqueo) this.c.setExpression('neutral', { dur: .3 }); });
    // secciones con data-confi: al entrar en pantalla, Confi reacciona
    this._ioSec = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const v = e.target.dataset.confi, d = e.target.dataset.confiDice;
      if (GRITO[v]) this.sellar(v, d); else if (v) { this.animar(v); if (d) this.decir(d); } else if (d) this.decir(d); }), { threshold: .55 });
    document.querySelectorAll('[data-confi],[data-confi-dice]').forEach(s => this._ioSec.observe(s));
    const saludo = this.getAttribute('saludo'); if (saludo) setTimeout(() => this.decir(saludo, 3200), 900);
    new ResizeObserver(() => this._tam()).observe(this); this._tam();
    document.addEventListener('visibilitychange', () => { this.tUlt = performance.now(); });
    const bucle = now => { this._raf = requestAnimationFrame(bucle); if (!this.visible || document.hidden) { this.tUlt = now; return; } this._frame(now); };
    this._raf = requestAnimationFrame(bucle);
  }
  _tam() { const w = this.clientWidth || 170, h = this.clientHeight || 212; this.R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.R.setSize(w, h, false);
    this.cam.aspect = w / h; const enc = Math.max(1, .8 / this.cam.aspect); this.cam.fov = 24 * Math.min(enc, 1.8); this.cam.updateProjectionMatrix(); }
  _frame(now) {
    const dt = Math.min(.05, (now - this.tUlt) / 1000); this.tUlt = now; const q = this.quieto ? .25 : 1;
    this.tQuieto += dt; this.entrada = Math.min(1, this.entrada + dt / .6);
    // sin interacción un rato: escanea la página; luego vuelve a mirar al frente
    if (this.tQuieto > 7 && !this.c.estado.anim && performance.now() > this.bloqueo) { this.c.play('scan'); this.tQuieto = -5; }
    if (this.tQuieto > -.1 && this.tQuieto < 0 && this.c.estado.anim === 'scan') { this.c.setPose('reposo'); this.c.setVerdict(this.veredicto); }
    if (this.acompa) this._seguir(dt, now);
    this.vel *= Math.pow(.02, dt); const objInc = Math.max(-.22, Math.min(.22, this.vel * .004)) * q; this.inclina += (objInc - this.inclina) * Math.min(1, dt * 10);
    for (let i = 0; i < 2; i++) this.mira[i] += (this.miraObj[i] - this.mira[i]) * Math.min(1, dt * 8);
    this.c.update(dt);
    const u = this.c.estado.ultimo, parts = this.c.parts;
    if (!this.c.estado.anim || this.c.estado.anim === 'idle') {   // ojos + cabeza siguen al puntero (sin pisar las animaciones de firma)
      aplicarExpresion(parts, { ...u.expr, mir: [this.mira[0] * .9, this.mira[1] * .7] }, this.c.config, u.parpado);
      parts.cabeza.rotation.y += this.mira[0] * .35 * q; parts.cabeza.rotation.x += -this.mira[1] * .12 * q; }
    // entrada con rebote + inclinación por scroll (la gota reacciona sola por su muelle)
    const k = this.entrada, eb = k >= 1 ? 1 : 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2;
    this.pivote.scale.setScalar(Math.max(.001, eb)); this.pivote.rotation.x = this.inclina; this.pivote.rotation.y = this.mira[0] * .25 * q;
    this.sombra.scale.setScalar(Math.max(.001, eb) * (1 - Math.min(.4, Math.max(0, (parts.base.position.y || 0)) * 1.4)));
    this.R.render(this.escena, this.cam);
  }
  // Acompañante: va detrás del cursor con un muelle suave, siempre desplazado para no tapar lo que señalas;
  // se aparta y se vuelve translúcido sobre enlaces, botones y campos; si lees (ratón quieto) se retira a la esquina.
  _seguir(dt, now) {
    const w = this.clientWidth, h = this.clientHeight, M = 14, quieto = now - this.tMueve > 2200, sel = String(getSelection?.() || '').length > 0;
    const act = document.activeElement, escribiendo = act && (act.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName));
    const inter = this.bajo?.closest?.('a,button,input,textarea,select,label,summary,[role="button"],[role="link"],[contenteditable="true"],[data-confi-evita]');
    let tx, ty;
    if (!this.ptr || quieto || escribiendo) { tx = innerWidth - w - M; ty = innerHeight - h - M; }   // a su rincón, sin molestar
    else if (inter) {   // sobre un botón, enlace o campo: se coloca FUERA de su caja, al lado con más sitio
      const r = inter.getBoundingClientRect(), dcha = innerWidth - r.right, izda = r.left;
      tx = dcha >= w + 30 || dcha >= izda ? r.right + 22 : r.left - w - 22; ty = Math.min(r.top, this.ptr[1] - h * .5);
      if (tx < M || tx + w > innerWidth - M) { tx = this.ptr[0] - w / 2; ty = r.top - h - 18 < M ? r.bottom + 18 : r.top - h - 18; } }
    else { const [px, py] = this.ptr, sep = 22;   // abajo a la derecha del cursor, sin tapar la línea que señalas
      if (px + sep + w > innerWidth - M) this.ladoX = -1; else if (px - sep - w < M) this.ladoX = 1;      // cambia de lado cerca de los bordes (con histéresis)
      if (py + 26 + h > innerHeight - M) this.ladoY = -1; else if (py - h - 26 < M) this.ladoY = 1;
      tx = this.ladoX > 0 ? px + sep : px - sep - w; ty = this.ladoY > 0 ? py + 26 : py - h - 26; }
    tx = Math.max(M, Math.min(innerWidth - w - M, tx)); ty = Math.max(M, Math.min(innerHeight - h - M, ty));
    const k = 1 - Math.exp(-dt * (quieto ? 2.2 : 4.5)), nx = this.pos[0] + (tx - this.pos[0]) * k, ny = this.pos[1] + (ty - this.pos[1]) * k;
    const vx = dt > 0 ? (nx - this.pos[0]) / dt : 0, vy = dt > 0 ? (ny - this.pos[1]) / dt : 0; this.pos = [nx, ny];
    this.velX += (vx - this.velX) * Math.min(1, dt * 8);
    this.vel += vy * dt * .6;                                                                                       // el vaivén vertical alimenta la inclinación
    if (this.pivote) { this.pivote.rotation.z = Math.max(-.16, Math.min(.16, -this.velX * .0005)); this.pivote.position.y = Math.abs(Math.sin(now / 90)) * Math.min(.05, Math.hypot(vx, vy) * .00006); }
    const texto = !quieto && this.bajo?.closest?.('p,h1,h2,h3,h4,h5,h6,li,td,blockquote,figcaption');
    const objO = sel ? .15 : escribiendo ? .35 : inter ? .55 : texto ? .8 : 1; this.opa += (objO - this.opa) * Math.min(1, dt * 8);
    this.style.transform = `translate3d(${nx.toFixed(1)}px,${ny.toFixed(1)}px,0)`; this.style.opacity = this.opa.toFixed(2);
    if (quieto || escribiendo) this.miraObj = [0, 0];
  }
  // ---- API pública ----
  sellar(v = 'confirmado', texto) { if (!this.c) return; if (!GRITO[v]) v = 'confirmado'; this.bloqueo = performance.now() + 1700; this.veredicto = v;
    this.c.setPose('reposo'); this.c.setVerdict(v); this.c.play('stamp'); this.decir(GRITO[v][this.lang], 1500, v);   // cada sello va con su grito
    if (texto) setTimeout(() => this.decir(texto, 3200), 1550);
    setTimeout(() => { if (performance.now() >= this.bloqueo - 20) this.c.setExpression(v === 'confirmado' ? 'alegria' : v === 'nocuadra' ? 'sospecha' : 'neutral', { dur: .25 }); }, 1600); }
  decir(texto, ms = 2600, tono = '') { if (!this.bo) return; clearTimeout(this._tB); this.bo.textContent = texto; this.bo.className = 'bocadillo ver ' + (tono || '') + (texto.length > 26 ? ' largo' : '');
    this._tB = setTimeout(() => this.bo.classList.remove('ver'), ms); }
  expresion(n) { this.c?.setExpression(n, { dur: .2 }); }
  animar(n) { if (!this.c || !['celebrate', 'alarm', 'sad', 'scan'].includes(n)) return; this.bloqueo = performance.now() + 1300; this.c.setPose('reposo'); this.c.setVerdict(this.veredicto); this.c.play(n);
    if (n === 'celebrate') this.c.setVerdict('confirmado', { spin: true }); }
}
if (!customElements.get('confi-mascota')) customElements.define('confi-mascota', ConfiMascota);
export { ConfiMascota };
