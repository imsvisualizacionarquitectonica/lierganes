import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/libs/meshopt_decoder.module.js';
import { crearMaqueta } from './maqueta.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), lienzo = $('#c');
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer: coarse)').matches;
if (!document.createElement('canvas').getContext('webgl2')) { $('#estado').textContent = 'Este navegador no puede mostrar el modelo 3D. Prueba con Chrome, Edge, Safari o Firefox actualizados.'; throw new Error('Sin WebGL 2'); }
const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, tactil ? 1.5 : 1.75));
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
ren.toneMapping = THREE.LinearToneMapping; ren.toneMappingExposure = 1.02;
const escena = new THREE.Scene(), CIELO = '#c3d5e0'; escena.background = new THREE.Color(CIELO); escena.fog = new THREE.Fog(CIELO, 90, 1500);
const cam = new THREE.PerspectiveCamera(40, 1, 0.07, 4000);
const orbita = new OrbitControls(cam, lienzo); orbita.enableDamping = !calma; orbita.dampingFactor = 0.07; orbita.maxPolarAngle = 1.52; orbita.minDistance = 5; orbita.maxDistance = 110;

/* luz: cielo, sol del sudeste y reflejo ambiental calculado con un cielo sencillo */
const hemi = new THREE.HemisphereLight('#eaf1f7', '#8a7a5e', 0.8); escena.add(hemi);
const sol = new THREE.DirectionalLight('#fff0d8', 3.4); sol.position.set(-24, 27, 21); sol.castShadow = true; escena.add(sol, sol.target);
sol.shadow.mapSize.set(tactil ? 2048 : 4096, tactil ? 2048 : 4096); Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 110 }); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.035; sol.shadow.radius = 3;
const farol = new THREE.PointLight('#fff0dc', 0, 11, 1.3); escena.add(farol);
{
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y;vec3 c=h>0.?mix(vec3(.86,.90,.94),vec3(.36,.52,.78),pow(h,.55)):mix(vec3(.50,.50,.40),vec3(.24,.24,.18),min(1.,-h*2.));gl_FragColor=vec4(c,1.);}' });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m)); const p = new THREE.PMREMGenerator(ren); escena.environment = p.fromScene(s, 0.02).texture; escena.environmentIntensity = 0.42; p.dispose();
}

/* coordenadas de plano (x hacia el norte, y hacia el este, altura) -> escena */
const V = (x, y, h) => new THREE.Vector3(x - 4.625, h, y - 7.2), P1 = 2.54, BC = 5.05;
const VISTAS = {
  exterior: { ojo: V(-21, 30, 9.5), mira: V(4.2, 9.5, 2.2), oculta: [] },
  baja: { ojo: V(-6.5, 23.5, 20), mira: V(4.6, 9.0, 0), oculta: ['P1', 'CUB', 'BC'] },
  primera: { ojo: V(-6.5, 23.5, 22.5), mira: V(4.6, 9.0, P1), oculta: ['CUB', 'BC'] },
  desvan: { ojo: V(-7, 24, 21), mira: V(4.6, 8.0, BC), oculta: ['CUB'] } };
/* nombre, planta (0, 1; 2 = exterior), ojo, mira */
let ESTANCIAS = []; const COMUNES = [
  ['Patio', 2, [8.7, 17.2], [1.0, 15.4], -0.05],   ['Distribuidor', 1, [4.65, 5.2], [4.65, 13.0]], ['Escalera a la buhardilla', 1, [4.5, 9.95], [7.2, 9.8]], ['Dormitorio 1', 1, [4.0, 3.45], [1.6, 1.2]], ['Dormitorio 2', 1, [5.2, 3.4], [7.6, 1.0]], ['Dormitorio 3', 1, [2.9, 4.6], [1.2, 6.8]], ['Baño 1', 1, [5.95, 5.65], [7.6, 4.85], -0.32], ['Baño 2', 1, [6.3, 7.0], [8.3, 6.75], -0.25], ['Estudio', 1, [3.2, 8.3], [1.0, 8.9]], ['Sala de estar', 1, [4.5, 13.3], [1.4, 11.2]], ['Dormitorio 4', 1, [6.15, 11.7], [8.3, 12.7]], ['Balcón', 1, [7.3, 14.45], [.8, 15.6]]];
const BAJA = {
  a: [['Entrada', 0, [3.0, 6.6], [1.3, 4.2]], ['Salón', 0, [5.0, 13.2], [1.6, 9.6]], ['Junto a la estufa', 0, [4.7, 9.3], [8.2, 12.4]], ['Cocina comedor', 0, [1.3, 2.25], [7.6, 2.2]], ['Despacho', 0, [6.6, 7.9], [8.1, 4.6]], ['Aseo', 0, [5.1, 4.25], [5.1, 6.9]]],
  b: [['Entrada', 0, [4.5, 4.6], [1.6, 7.9]], ['Salón', 0, [1.25, 5.9], [3.0, 1.4]], ['Segundo estar', 0, [4.9, 3.3], [8.3, 1.75]], ['Mesa redonda', 0, [4.6, 6.2], [7.7, 5.1]], ['Comedor', 0, [4.9, 8.3], [1.5, 11.3]], ['Cocina', 0, [6.4, 10.9], [8.5, 12.5]], ['Aseo', 0, [6.5, 7.5], [8.4, 7.7], -0.2]],
  c: [['Entrada', 0, [4.5, 5.5], [1.6, 7.3]], ['Cocina', 0, [5.35, 1.75], [8.3, 5.0]], ['Sala de estar pequeña', 0, [4.5, 2.95], [1.9, 1.3]], ['Baño', 0, [3.0, 4.35], [1.0, 3.6], -0.2], ['Almacén y lavandería', 0, [6.2, 7.1], [8.4, 6.6]], ['Comedor', 0, [4.6, 8.1], [1.6, 10.7]], ['Salón', 0, [3.7, 11.0], [7.6, 12.7]]] };
const ARRIBA = ['Distribuidor', 'Escalera a la buhardilla', 'Dormitorio 1', 'Baño 1', 'Estudio', 'Sala de estar', 'Balcón', 'Patio'];
const RUTAS = { a: ['Entrada', 'Salón', 'Junto a la estufa', 'Cocina comedor', 'Despacho', ...ARRIBA], b: ['Entrada', 'Salón', 'Comedor', 'Cocina', ...ARRIBA], c: ['Entrada', 'Cocina', 'Sala de estar pequeña', 'Comedor', 'Salón', ...ARRIBA] };
let GUIA = [], opcion = 'b';

const grupos = {}, mallas = []; let paseo = null, gris = true, modo = 'orbita', planta = 0, giro = 0, alza = 0, pinta = 3, pos = { x: 4, y: 12 }, vuelo = null, maqueta = null, actual = null;
const pide = (n = 2) => { pinta = Math.max(pinta, n); };
const sombras = () => { ren.shadowMap.needsUpdate = true; pide(3); };
const dice = t => { $('#donde').textContent = t; $('#donde').hidden = !t; };

/* ---------- paseo por la rejilla transitable ---------- */
function abreMapa(j) { const s = {}; for (const k in j) { const b = Uint8Array.from(atob(j[k].b), c => c.charCodeAt(0)); s[k] = { ...j[k], libre: (i, f) => i >= 0 && f >= 0 && i < j[k].w && f < j[k].h && (b[(f * j[k].w + i) >> 3] >> (7 - ((f * j[k].w + i) & 7))) & 1 }; } return s; }
const mapa = () => paseo[planta === 1 ? 'P1' : 'PB'];
const celda = p => { const m = mapa(); return [Math.round((p.x - m.o[0]) / m.p), Math.round((p.y - m.o[1]) / m.p)]; };
const punto = (i, f) => { const m = mapa(); return { x: i * m.p + m.o[0], y: f * m.p + m.o[1] }; };
function cerca(p) { const m = mapa(), [a, b] = celda(p); for (let r = 0; r < 24; r++) for (let i = -r; i <= r; i++) for (let f = -r; f <= r; f++) if (Math.max(Math.abs(i), Math.abs(f)) === r && m.libre(a + i, b + f)) return [a + i, b + f]; return [a, b]; }
function ruta(p, q) {   // anchura primero y después se estira la cuerda
  const m = mapa(), A = cerca(p), B = cerca(q), W = m.w, de = new Int32Array(W * m.h).fill(-1), n0 = A[1] * W + A[0], n1 = B[1] * W + B[0]; let cola = [n0]; de[n0] = n0;
  while (cola.length && de[n1] < 0) { const s = []; for (const n of cola) { const i = n % W, f = (n - i) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (f + b) * W + i + a; if (m.libre(i + a, f + b) && de[k] < 0) { de[k] = n; s.push(k); } } } cola = s; }
  if (de[n1] < 0) return null;
  const c = []; for (let n = n1; ; n = de[n]) { c.push([n % W, (n - n % W) / W]); if (n === n0) break; } c.reverse();
  const ve = (a, b) => { const l = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) || 1; for (let i = 0; i <= l; i++) if (!m.libre(Math.round(a[0] + (b[0] - a[0]) * i / l), Math.round(a[1] + (b[1] - a[1]) * i / l))) return false; return true; };
  const s = [c[0]]; let i = 0; while (i < c.length - 1) { let k = c.length - 1; while (k > i + 1 && !ve(c[i], c[k])) k -= Math.max(1, (k - i) >> 3); i = k; s.push(c[i]); } return s.map(q_ => punto(...q_));
}
function andar(ad, la, l = 0.075) {
  if (modo !== 'dentro' || planta === 2) return;
  const dx = (-Math.sin(giro) * ad + Math.cos(giro) * la) * l, dy = (-Math.cos(giro) * ad - Math.sin(giro) * la) * l, m = mapa();
  for (const [a, b] of [[dx, dy], [dx, 0], [0, dy]]) if ((a || b) && m.libre(...celda({ x: pos.x + a, y: pos.y + b }))) { pos.x += a; pos.y += b; break; }
  pide();
}
const alto = () => planta === 1 ? P1 : planta === 2 ? -0.05 : 0;

/* ---------- vistas ---------- */
function capas(oculta) { for (const [g, l] of Object.entries(grupos)) l.forEach(m => { m.visible = !oculta.includes(g) && (!m.userData.op || m.userData.op === opcion); }); ocultas = oculta; }
let ocultas = []; const pisos = {};
function marca(v) { $$('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === v))); }
const suave = t => t * t * (3 - 2 * t);
function vista(v, ya) {
  paraGuia(); vuelo = null; actual = null; const q = VISTAS[v], era = modo; modo = 'orbita'; orbita.enabled = true; farol.intensity = 0; $('#andar').hidden = true; dice('');
  cam.fov = 40; cam.updateProjectionMatrix(); capas(q.oculta); marca(v); sombras();
  const ojo = q.ojo.clone(); if (innerWidth < innerHeight) ojo.sub(q.mira).multiplyScalar(1.6).add(q.mira);
  $('#ayuda').textContent = tactil ? 'Un dedo para girar, dos para acercar' : 'Arrastra para girar · rueda para acercar';
  if (ya || calma || era !== 'orbita') { cam.position.copy(ojo); orbita.target.copy(q.mira); orbita.update(); return; }
  const p0 = cam.position.clone(), t0 = orbita.target.clone(); vuelo = { t: 0, d: 1.1, f: k => { cam.position.lerpVectors(p0, ojo, k); orbita.target.lerpVectors(t0, q.mira, k); orbita.update(); } };
}
const rumbo = (p, q) => Math.atan2(-(q[0] - p.x), -(q[1] - p.y));
const corto = a => Math.atan2(Math.sin(a), Math.cos(a));
function funde(f) { const v = $('#velo'); if (calma) return f(); v.classList.add('on'); setTimeout(() => { f(); pide(4); setTimeout(() => v.classList.remove('on'), 90); }, 260); }
function entra(e, alLlegar) {
  const [nom, p, o, m] = e; actual = nom; $('#estancias').hidden = true; $('#bEstancias').setAttribute('aria-expanded', 'false'); marca('');
  const lleg = () => { dice(nom); alLlegar?.(); };
  const salta = () => { const era = modo; modo = 'dentro'; planta = p; orbita.enabled = false; capas([]); if (era === 'orbita') sombras(); $('#andar').hidden = p === 2; pos = p === 2 ? { x: o[0], y: o[1] } : punto(...cerca({ x: o[0], y: o[1] })); giro = rumbo(pos, m); alza = -0.10; cam.fov = cam.aspect < 1 ? 60 : 50; cam.updateProjectionMatrix(); farol.intensity = p === 2 ? 0 : 4; $('#ayuda').textContent = tactil ? 'Arrastra para mirar · botones para andar' : 'Arrastra para mirar · flechas o W A S D para andar'; lienzo.focus({ preventScroll: true }); lleg(); };
  if (modo !== 'dentro' || planta !== p || p === 2 || calma) { vuelo = null; return funde(salta); }
  const R = ruta(pos, { x: o[0], y: o[1] }); if (!R) return funde(salta);
  const L = [0]; for (let i = 1; i < R.length; i++) L.push(L[i - 1] + Math.hypot(R[i].x - R[i - 1].x, R[i].y - R[i - 1].y)); const T = L.at(-1), g0 = giro, a0 = alza; dice('');
  const en = s => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const k = Math.min(1, Math.max(0, (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1))); return { x: R[i - 1].x + (R[i].x - R[i - 1].x) * k, y: R[i - 1].y + (R[i].y - R[i - 1].y) * k }; };
  const fin = rumbo(R.at(-1), m); let g = g0;
  vuelo = { t: 0, d: Math.max(1.2, T / 1.25), f: (k, dt) => { const s = k * T; pos = en(s); const d = en(Math.min(T, s + 0.9)); let quiere = T - s < 0.9 || T < 0.4 ? fin : Math.atan2(-(d.x - pos.x), -(d.y - pos.y)); g += corto(quiere - g) * Math.min(1, dt * 2.6); giro = g; alza = a0 + (-0.10 - a0) * k; }, fin: () => { const g1 = giro, dd = corto(fin - g1); vuelo = { t: 0, d: Math.max(0.3, Math.abs(dd) * 0.8), f: k => { giro = g1 + dd * k; }, fin: lleg }; } };
}

/* ---------- recorrido guiado ---------- */
let guia = -1, espera = 0, pausa = false;
function paraGuia() { guia = -1; clearTimeout(espera); $('#guia').hidden = true; $('#bRecorrido').setAttribute('aria-pressed', 'false'); }
function paso(i) { clearTimeout(espera); guia = (i + GUIA.length) % GUIA.length; $('#guia').hidden = false; $('#bRecorrido').setAttribute('aria-pressed', 'true'); $('#paso').textContent = `${guia + 1} de ${GUIA.length} · ${GUIA[guia]}`; const n = guia; entra(ESTANCIAS.find(e => e[0] === GUIA[n]), () => { if (guia === n && !pausa && n < GUIA.length - 1) espera = setTimeout(() => guia === n && paso(n + 1), 4200); }); }
$('#bRecorrido').addEventListener('click', () => { if (guia >= 0) return vista('exterior'); pausa = calma; textoPausa(); paso(0); });
const textoPausa = () => { $('#gPausa').textContent = pausa ? 'Seguir' : 'Pausa'; };
$('#gAnt').addEventListener('click', () => paso(guia - 1)); $('#gSig').addEventListener('click', () => paso(guia + 1));
$('#gPausa').addEventListener('click', () => { pausa = !pausa; textoPausa(); clearTimeout(espera); if (!pausa) paso(guia + 1); });

/* ---------- entrada ---------- */
let ult = null; const teclas = new Set();
lienzo.addEventListener('pointerdown', e => { if (modo === 'dentro') { ult = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId); if (guia >= 0 && !pausa) { pausa = true; textoPausa(); clearTimeout(espera); } } });
lienzo.addEventListener('pointermove', e => { if (modo !== 'dentro' || !ult) return; const k = cam.fov / innerHeight * 0.0175 * 1.15; giro += (e.clientX - ult[0]) * k; alza = Math.max(-0.75, Math.min(0.6, alza + (e.clientY - ult[1]) * k)); ult = [e.clientX, e.clientY]; pide(); });
addEventListener('pointerup', () => { ult = null; }); addEventListener('pointercancel', () => { ult = null; });
const TEC = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, w: 1, a: 1, s: 1, d: 1 };
addEventListener('keydown', e => { if (e.key === 'Escape') { $('#estancias').hidden = true; $('#bEstancias').setAttribute('aria-expanded', 'false'); return; } const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (modo === 'dentro' && TEC[k] && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (vuelo) { vuelo = null; clearTimeout(espera); } teclas.add(k); dice(''); pide(); } });
addEventListener('keyup', e => teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => teclas.clear());
$$('[data-andar]').forEach(b => { const k = { adelante: 'w', atras: 's', izq: 'ArrowLeft', der: 'ArrowRight' }[b.dataset.andar], fuera = () => teclas.delete(k); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); vuelo = null; clearTimeout(espera); teclas.add(k); pide(); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, fuera)); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); teclas.add(k); pide(); } }); b.addEventListener('keyup', fuera); });
$$('[data-vista]').forEach(b => b.addEventListener('click', () => vista(b.dataset.vista)));
$('#bEstancias').addEventListener('click', e => { const l = $('#estancias'); l.hidden = !l.hidden; e.currentTarget.setAttribute('aria-expanded', String(!l.hidden)); if (!l.hidden) l.querySelector('button').focus(); });
const lista = () => { $('#estancias').textContent = ''; for (const [t, p] of [['Planta baja', 0], ['Planta primera', 1], ['Exterior', 2]]) { const h = document.createElement('p'); h.textContent = t; $('#estancias').append(h); ESTANCIAS.filter(e => e[1] === p).forEach(e => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e[0]; b.addEventListener('click', () => { paraGuia(); entra(e); }); $('#estancias').append(b); }); } };
function acabado(g) { gris = g; $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.modo === 'gris') === g))); pide(); try { localStorage.setItem('lierganes-modo', g ? 'gris' : 'color'); } catch { /* sin memoria */ } }
$$('[data-modo]').forEach(b => b.addEventListener('click', () => acabado(b.dataset.modo === 'gris')));

/* ---------- ciclo ---------- */
const medir = () => { ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; if (modo === 'dentro') cam.fov = cam.aspect < 1 ? 60 : 50; cam.updateProjectionMatrix(); pide(3); };
addEventListener('resize', medir); orbita.addEventListener('change', () => pide()); let antes = 0;
ren.setAnimationLoop(t => {
  const dt = Math.min(0.05, (t - antes) / 1000); antes = t;
  if (vuelo) { const q = vuelo; q.t += dt; const k = Math.min(1, q.t / q.d); q.f(suave(k), dt); if (k >= 1 && vuelo === q) { vuelo = null; q.fin?.(); } pide(); }
  if (modo === 'dentro') {
    if (teclas.size) { const l = 1.7 * dt, h = k => teclas.has(k); if (h('w') || h('ArrowUp')) andar(1, 0, l); if (h('s') || h('ArrowDown')) andar(-1, 0, l); if (h('a')) andar(0, -1, l); if (h('d')) andar(0, 1, l); if (h('ArrowLeft')) giro += 1.5 * dt; if (h('ArrowRight')) giro -= 1.5 * dt; pide(); }
    cam.position.copy(V(pos.x, pos.y, alto() + 1.62)); cam.rotation.set(alza, giro, 0, 'YXZ'); farol.position.copy(cam.position); farol.position.y = alto() + 1.95;
  } else orbita.update();
  if (pinta > 0 && maqueta) { pinta--; maqueta(cam, () => ren.render(escena, cam), escena, !gris); }
});

/* ---------- carga ---------- */
const lee = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const tl = new THREE.TextureLoader(), an = Math.min(8, ren.capabilities.getMaxAnisotropy());
function textura(u, color = true, rep = true) { const t = tl.load(u, () => pide(2)); if (color) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; t.flipY = false; return t; }
const HOJA = { roble: '#a5b973', castano: '#b8c67c', manzano: '#a3b878', hort: '#86a262', boj: '#6f8a55' }, PLANTA = { FLflor: '#a9b6d3', FLgram: '#b3a971', FLhele: '#7e9b4c', FLlav: '#8b987a', FLlavf: '#8573b3' };
async function empieza() {
  const [A, F] = await Promise.all([lee('js/acabados.json'), lee('js/plantas.json')]), h = new URLSearchParams(location.hash.slice(1));
  const MA = {}, NO = {}; let hoja = null;
  const material = k => {
    if (MA[k]) return MA[k]; let m;
    if (k.startsWith('orto_')) { const n = k.slice(5); const mp = textura(`tex/orto-${n}.webp`, true, false); m = n === 'lejos' ? new THREE.MeshBasicMaterial({ map: mp }) : new THREE.MeshStandardMaterial({ map: mp, roughness: 1, color: '#c9c9c2', envMapIntensity: 0.35 }); m.map.flipY = false; }
    else if (k.startsWith('FLhoja')) { hoja ??= textura('tex/hoja.webp'); m = new THREE.MeshStandardMaterial({ map: hoja, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, color: HOJA[k.slice(7)], envMapIntensity: 0.5 }); }
    else if (PLANTA[k]) m = new THREE.MeshStandardMaterial({ color: PLANTA[k], roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    else if (k === 'vidrio') m = new THREE.MeshPhysicalMaterial({ color: '#dfe9e8', roughness: 0.03, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide });
    else {
      const a = A[k] || { c: '#cccccc', r: 0.9, m: 0 }; m = new THREE.MeshStandardMaterial({ roughness: a.r, metalness: a.m ? 0.85 : 0, side: THREE.DoubleSide }); if (a.t) m.map = textura(`tex/${k}.webp`); else m.color.set(a.c); if (k.startsWith('teja')) m.color.set('#b3a59c');
      if (a.n) { NO[a.n] ??= textura(`tex/${a.n}-n.webp`, false); m.normalMap = NO[a.n]; m.normalScale.set(a.ns, a.ns); }
      if (k === 'pantalla') { m.emissive.set('#ffdba6'); m.emissiveIntensity = 0.45; }
    }
    m.name = k; return MA[k] = m;
  };
  const barra = $('#estado');
  const carga = (u, avisa) => new Promise((ok, mal) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(u, ok, e => { if (avisa && e.total) barra.textContent = `Cargando el modelo… ${Math.min(99, Math.round(e.loaded / e.total * 100))} %`; }, mal));
  const [g, g2] = await Promise.all([carga('modelo/casa.glb', true), carga('modelo/terreno.glb')]); g.scene.add(...[...g2.scene.children]);
  const limpio = n => n.replace(/\.\d+$/, ''), proto = {}; g.scene.updateMatrixWorld(true);
  const reparte = (raiz, op) => raiz.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !/__/.test(n.name)) n = n.parent; if (!n) return; const k = n.name.split('__'); if (k[0] === 'FL') { (proto[k[1]] ??= []).push([o, limpio(o.material.name)]); return; } o.material = material(limpio(o.material.name || k[1])); const t = k[1]; o.castShadow = !/orto|vidrio/.test(t); o.receiveShadow = true; (grupos[k[0]] ??= []).push(o); mallas.push(o); if (op) o.userData.op = op; }); reparte(g.scene);
  const abreOpcion = async op => {   // cada planta baja se descarga la primera vez que se elige
    pisos[op] ??= Promise.all([carga(`modelo/pb-${op}.glb`), lee(`js/paseo-${op}.json`)]).then(([x, m]) => { x.scene.updateMatrixWorld(true); reparte(x.scene, op); escena.add(x.scene); return abreMapa(m); });
    const m = await pisos[op]; opcion = op; paseo = m; ESTANCIAS = [...BAJA[op], ...COMUNES]; GUIA = RUTAS[op]; lista(); $$('[data-op]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.op === op))); capas(ocultas); sombras();
  };
  $$('[data-op]').forEach(b => b.addEventListener('click', async () => { if (b.dataset.op === opcion) return; paraGuia(); const dentro = modo === 'dentro' && planta === 0; try { await abreOpcion(b.dataset.op); if (dentro) { planta = -1; entra(ESTANCIAS.find(e => e[0] === 'Salón')); } else if (modo === 'orbita') vista('baja'); } catch (e) { console.error(e); delete pisos[b.dataset.op]; dice('No se ha podido cargar esa opción'); } }));
  await abreOpcion(['a', 'c'].includes(h.get('planta')) ? h.get('planta') : 'b');
  Object.values(proto).flat().forEach(([o]) => o.removeFromParent());
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), pv = new THREE.Vector3(), es = new THREE.Vector3(), tono = new THREE.Color();
  for (const [k, l] of Object.entries(F)) for (const [o, mn] of proto[k] || []) {
    const n = l.length / 5, m = material(mn), im = new THREE.InstancedMesh(o.geometry, m, n);
    for (let i = 0; i < n; i++) { const [x, y, z, a, s] = l.slice(i * 5, i * 5 + 5); mt.compose(pv.set(x, y, z), q.setFromAxisAngle(eje, a), es.set(s, s, s)).multiply(o.matrixWorld); im.setMatrixAt(i, mt); if (/hoja/.test(mn)) im.setColorAt(i, tono.setHSL(0.24 + ((i * 7) % 11 - 5) * 0.006, 0.25, 0.80 + ((i * 5) % 9 - 4) * 0.03)); }
    im.castShadow = !k.endsWith('l'); im.receiveShadow = true; im.frustumCulled = false; escena.add(im); (grupos.FL ??= []).push(im);
  }
  escena.add(g.scene); maqueta = crearMaqueta(THREE, ren); let m0 = 'gris'; try { m0 = localStorage.getItem('lierganes-modo') || 'gris'; } catch { /* sin memoria */ }
  acabado(m0 !== 'color'); barra.hidden = true; document.body.dataset.listo = '1'; medir();
  if (h.get('modo')) acabado(h.get('modo') === 'gris'); const e = ESTANCIAS.find(x => x[0] === h.get('estancia'));
  vista(VISTAS[h.get('vista')] ? h.get('vista') : 'exterior', true); if (e) entra(e); else if (h.has('recorrido')) $('#bRecorrido').click();
}
medir();
empieza().catch(e => { console.error(e); $('#estado').textContent = 'No se ha podido cargar el modelo. Recarga la página para intentarlo de nuevo.'; });
