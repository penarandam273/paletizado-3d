// Vista 3D liviana para «Armar a pedido»: muestra 1 o 2 estibas (o más) armándose caja por caja.
// Es un módulo NUEVO y aparte: el visor de siempre (visor.js) no se toca.
// Pensado para celulares de gama media:
//  - Todas las cajas de una estiba son UNA sola malla instanciada (InstancedMesh): 1 llamada de dibujo.
//  - Bordes oscuros con una segunda malla instanciada por dentro (sin cientos de líneas).
//  - Material Lambert, sin sombras, resolución limitada y sin antialias en el celular.
//  - Dibuja solo cuando algo cambia (al girar, al avanzar o mientras cae una caja); quieto no gasta batería.
//  - destruir() libera la memoria de la tarjeta gráfica al salir.
// Usa el Three.js local de la app (www/vendor/three), así que funciona sin internet.
// 26 dic 2026 (en la copia dentro de Gemelo CEDI): aspecto real con realismo3d.js — cajas de cartón con cinta y franja
// impresa del color del artículo, sacos redondeados, estiba de madera de verdad, emplayado al terminar, piso y sombras.
import { crearRealismo } from './realismo3d.js';

const S = 0.001;           // milímetros → metros
const SEPARACION = 450;    // mm entre estibas
const CAIDA_MS = 320;      // lo que tarda una caja en caer y asentarse
const COLOR_BASE = '#b98a55';
export const COLOR_CLASE = { BASE: '#2f6fdd', MEDIO: '#2a9d5c', TOPE: '#e0a72a', SIN: '#7b8794' };

let THREE = null;
let Orbit = null;
async function cargarThree() {
  if (THREE) return true;
  try {
    THREE = await import('three');
    ({ OrbitControls: Orbit } = await import('three/addons/controls/OrbitControls.js'));
    return true;
  } catch { THREE = null; return false; }
}

const esMovil = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad/i.test(navigator.userAgent || '');

// colorDe(codigo) → color por artículo; modo 'articulo' o 'clase'
export async function crearVisorArmado(contenedor, { palet, resultado, colorDe, modoColor = 'articulo', alSeleccionar = () => {}, cgMax = 0.1 }) {
  if (!(await cargarThree())) {
    contenedor.innerHTML = '<p class="nota">La vista 3D no está disponible en este equipo.</p>';
    return null;
  }
  contenedor.innerHTML = '';
  const movil = esMovil();
  const ancho = contenedor.clientWidth || 340;
  const alto = Math.max(280, Math.min(520, Math.round(ancho * 0.95)));
  const renderer = new THREE.WebGLRenderer({ antialias: !movil, powerPreference: 'low-power', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2));
  renderer.setSize(ancho, alto);
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.setAttribute('aria-label', 'Vista 3D del armado. Arrastra para girar, pellizca para acercar, toca una caja para ver sus datos.');
  contenedor.appendChild(renderer.domElement);

  const escena = new THREE.Scene();
  escena.background = new THREE.Color('#d9dee4');
  const R = crearRealismo(THREE, { movil });

  const recursos = [];           // geometrías y materiales para liberar
  const usar = (x) => { recursos.push(x); return x; };
  const geoCaja = usar(new THREE.BoxGeometry(1, 1, 1));
  const matCaja = R.mat.carton;          // cartón kraft con cinta (el tinte cambia un poco por artículo)
  const matBorde = R.mat.franja;         // «borde» ahora es la franja impresa con el color del artículo
  const geoSaco = R.geometriaSaco();     // bultos: saco redondeado
  const hb = palet.altoBase * S;

  // Estibas en cuadrícula (2 por fila cuando son más de 2) para que todas quepan en la pantalla
  const nEst = resultado.estibas.length;
  const columnas = nEst <= 2 ? Math.max(1, nEst) : nEst <= 4 ? 2 : 3;
  const filas = Math.ceil(nEst / columnas);
  const estibas = resultado.estibas.map((e, i) => {
    const ox = (i % columnas) * (palet.largo + SEPARACION) * S;
    const oz = Math.floor(i / columnas) * (palet.ancho + SEPARACION * 2.4) * S;
    const grupo = new THREE.Group();
    grupo.position.set(ox, 0, oz);
    escena.add(grupo);
    grupo.add(R.paletMadera(palet, S));   // tablas, tacos y tablas de abajo con veta

    const cajas = [...e.cajas].sort((a, b) => (a.ordenGlobal ?? a.orden) - (b.ordenGlobal ?? b.orden));
    const n = Math.max(1, cajas.length);
    const malla = new THREE.InstancedMesh(geoCaja, matCaja, n);
    const borde = new THREE.InstancedMesh(geoCaja, matBorde, n);
    const saco = new THREE.InstancedMesh(geoSaco, R.mat.saco, n);
    for (const x of [malla, borde, saco]) { x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; x.castShadow = !movil; x.receiveShadow = !movil; }
    const color = new THREE.Color();
    cajas.forEach((c, k) => {
      color.setRGB(...R.tinteCarton(c.codigo)); malla.setColorAt(k, color);
      color.set(colorCaja(c, modoColor, colorDe)); borde.setColorAt(k, color);
      color.set('#ffffff'); saco.setColorAt(k, color);
    });
    malla.count = 0; borde.count = 0; saco.count = 0;
    malla.userData.estiba = i; borde.userData.estiba = i; saco.userData.estiba = i;
    grupo.add(borde); grupo.add(malla); grupo.add(saco);
    // Emplayado: película plástica que aparece cuando la estiba queda completa
    const alturaCarga = Math.max(0.05, ((e.alturaTotal || palet.altoBase + 500) - palet.altoBase) * S);
    const film = new THREE.Mesh(usar(new THREE.BoxGeometry(palet.largo * S + 0.012, alturaCarga + 0.01, palet.ancho * S + 0.012)), R.mat.film);
    film.position.set((palet.largo / 2) * S, hb + alturaCarga / 2, (palet.ancho / 2) * S); film.visible = false; grupo.add(film);
    // Centro de gravedad: bola y línea que se ven a través de las cajas (verde = bien, rojo = corrido)
    let marcaCG = null;
    if (e.cg) {
      const bien = !(e.desviacionCG > cgMax + 1e-9);
      const matCG = usar(new THREE.MeshBasicMaterial({ color: bien ? '#1f9d55' : '#d62828', depthTest: false, transparent: true, opacity: 0.95 }));
      marcaCG = new THREE.Group();
      const bola = new THREE.Mesh(usar(new THREE.SphereGeometry(0.035, 16, 12)), matCG);
      bola.position.set(e.cg.x * S, e.cg.z * S, e.cg.y * S);
      const alturaCG = Math.max(0.01, e.cg.z * S);
      const linea = new THREE.Mesh(usar(new THREE.CylinderGeometry(0.006, 0.006, alturaCG, 6)), matCG);
      linea.position.set(e.cg.x * S, alturaCG / 2, e.cg.y * S);
      bola.renderOrder = 10; linea.renderOrder = 10;
      marcaCG.add(bola); marcaCG.add(linea);
      marcaCG.visible = false;
      grupo.add(marcaCG);
    }
    // Número de la estiba (y su zona) encima
    const etiqueta = crearEtiqueta(`E${i + 1}${e.zona ? ' · ' + e.zona : ''}`, usar);
    if (etiqueta) { etiqueta.position.set((palet.largo / 2) * S, (palet.alturaMaxTotal || 1800) * S + 0.12, (palet.ancho / 2) * S); grupo.add(etiqueta); }
    return { indice: i, datos: e, cajas, malla, borde, saco, film, grupo, visibles: 0, marcaCG };
  });

  // Matriz de una caja (escala = medidas, posición = centro). caida en metros por encima de su sitio.
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3(), esc = new THREE.Vector3(), rot = new THREE.Quaternion();
  const eje = new THREE.Vector3(0, 1, 0), nada = new THREE.Vector3(1e-5, 1e-5, 1e-5);
  function ponerMatriz(est, k, caida = 0) {
    const c = est.cajas[k];
    const t = R.torcer((c.ubicacion || '') + ':' + k + ':' + c.codigo, c.dx * S, c.dy * S);   // cada caja un poquito torcida
    rot.setFromAxisAngle(eje, t.giro);
    pos.set((c.x + c.dx / 2) * S + t.x, hb + (c.z + c.dz / 2) * S + caida, (c.y + c.dy / 2) * S + t.z);
    if (c.bulto) {
      const o = R.orientarSaco(c.dx * S * 0.99, c.dz * S * 1.04, c.dy * S * 0.99, t.giro);   // aplanado en su lado más corto
      esc.set(o.sx, o.sy, o.sz);
      est.saco.setMatrixAt(k, mat.compose(pos, o.q || rot, esc));
      est.malla.setMatrixAt(k, mat.compose(pos, rot, nada)); est.borde.setMatrixAt(k, mat.compose(pos, rot, nada));
    } else {
      esc.set(c.dx * S * 0.988, c.dz * S * 0.988, c.dy * S * 0.988);
      est.malla.setMatrixAt(k, mat.compose(pos, rot, esc));
      pos.y -= c.dz * S * 0.12;
      esc.set(c.dx * S * 0.992, c.dz * S * 0.26, c.dy * S * 0.992);
      est.borde.setMatrixAt(k, mat.compose(pos, rot, esc));
      est.saco.setMatrixAt(k, mat.compose(pos, rot, nada));
    }
    rot.identity();
  }
  const marcarCambio = (est) => { est.malla.instanceMatrix.needsUpdate = true; est.borde.instanceMatrix.needsUpdate = true; est.saco.instanceMatrix.needsUpdate = true; };
  for (const est of estibas) {
    for (let k = 0; k < est.cajas.length; k++) ponerMatriz(est, k);
    marcarCambio(est);
    for (const x of [est.malla, est.borde, est.saco]) if (x.instanceColor) x.instanceColor.needsUpdate = true;
  }

  // Cámara que encuadra todas las estibas a su altura máxima
  const largoTotal = (columnas * palet.largo + (columnas - 1) * SEPARACION) * S;
  const fondoTotal = (filas * palet.ancho + (filas - 1) * SEPARACION * 2.4) * S;
  const altoMax = Math.max(0.6, (palet.alturaMaxTotal || 1800) * S);
  const centro = new THREE.Vector3(largoTotal / 2, altoMax * 0.42, fondoTotal / 2);
  const camara = new THREE.PerspectiveCamera(40, ancho / alto, 0.05, 120);
  const radio = Math.max(2.2, Math.hypot(largoTotal, altoMax, fondoTotal) * 1.2);
  R.luces(escena, renderer, centro, radio);
  { const p = R.piso(Math.max(8, largoTotal + 6, fondoTotal + 6)); p.position.x = centro.x; p.position.z = centro.z; escena.add(p); }
  let emplayar = true;
  camara.position.set(centro.x + radio * 0.55, centro.y + radio * 0.45, centro.z + radio * 0.85);
  const controles = Orbit ? new Orbit(camara, renderer.domElement) : null;
  if (controles) {
    controles.target.copy(centro);
    controles.enableDamping = false;
    controles.maxPolarAngle = Math.PI * 0.49;
    controles.minDistance = 0.8; controles.maxDistance = radio * 3;
    controles.update();
  } else camara.lookAt(centro);

  // ---- Dibujo a pedido ----
  let pedido = 0;
  let cayendo = null; // { est, k, inicio }
  let seleccion = null; // { est, k, color }
  const medidor = { cuadros: 0 };
  const dibujar = () => {
    pedido = 0;
    if (cayendo) {
      const t = Math.min(1, (performance.now() - cayendo.inicio) / CAIDA_MS);
      const caida = (1 - t * (2 - t)) * 0.45;
      ponerMatriz(cayendo.est, cayendo.k, caida);
      marcarCambio(cayendo.est);
      if (t >= 1) cayendo = null;
    }
    renderer.render(escena, camara);
    medidor.cuadros++;
    if (cayendo) pedirDibujo();
  };
  function pedirDibujo() { if (!pedido) pedido = requestAnimationFrame(dibujar); }
  controles?.addEventListener('change', pedirDibujo);

  // Muestra las cajas con orden global ≤ k. animar: la última que aparece cae desde arriba.
  function hasta(k, animar = false) {
    let ultima = null;
    for (const est of estibas) {
      let v = 0;
      while (v < est.cajas.length && (est.cajas[v].ordenGlobal ?? est.cajas[v].orden) <= k) v++;
      if (v > est.visibles && animar) ultima = { est, k: v - 1 };
      if (v !== est.visibles) {
        // las que reaparecen al retroceder o adelantar de golpe van en su sitio
        for (let j = Math.min(v, est.visibles); j < Math.max(v, est.visibles); j++) if (j < est.cajas.length) ponerMatriz(est, j);
        marcarCambio(est);
      }
      est.visibles = v;
      est.malla.count = v; est.borde.count = v; est.saco.count = v;
      est.film.visible = emplayar && v > 0 && v >= est.cajas.length;
      if (est.marcaCG) est.marcaCG.visible = v > 0 && v >= est.cajas.length;
    }
    if (cayendo && (!ultima || cayendo.est !== ultima.est || cayendo.k !== ultima.k)) { ponerMatriz(cayendo.est, cayendo.k); marcarCambio(cayendo.est); cayendo = null; }
    if (ultima) cayendo = { ...ultima, inicio: performance.now() };
    pedirDibujo();
  }

  // ---- Tocar una caja ----
  const rayo = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  let toque = null;
  const alBajar = (e) => { toque = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const alSubir = (e) => {
    if (!toque) return;
    const mov = Math.hypot(e.clientX - toque.x, e.clientY - toque.y);
    const dur = performance.now() - toque.t;
    toque = null;
    if (mov > 8 || dur > 450) return; // fue un giro o un zoom, no un toque
    const r = renderer.domElement.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(puntero, camara);
    // La esfera de límites de una malla instanciada se calcula una sola vez: como el número de cajas
    // visibles cambia al armar, se vuelve a calcular en cada toque para no perder las cajas nuevas.
    for (const x of estibas) { x.malla.boundingSphere = null; x.saco.boundingSphere = null; }
    const golpes = rayo.intersectObjects(estibas.flatMap((x) => [x.malla, x.saco]), false);
    const g = golpes.find((h) => h.instanceId !== undefined && h.instanceId < h.object.count);
    marcar(g ? { est: estibas[g.object.userData.estiba], k: g.instanceId } : null);
  };
  renderer.domElement.addEventListener('pointerdown', alBajar);
  renderer.domElement.addEventListener('pointerup', alSubir);

  const resaltado = new THREE.Color('#ff3b30');
  const mallaDe = (sel) => (sel.est.cajas[sel.k] && sel.est.cajas[sel.k].bulto ? sel.est.saco : sel.est.malla);
  function marcar(sel) {
    if (seleccion) { const m = mallaDe(seleccion); m.setColorAt(seleccion.k, seleccion.color); m.instanceColor.needsUpdate = true; }
    seleccion = null;
    if (sel) {
      const c = new THREE.Color(), m = mallaDe(sel);
      m.getColorAt(sel.k, c);
      seleccion = { ...sel, color: c };
      m.setColorAt(sel.k, resaltado);
      m.instanceColor.needsUpdate = true;
      alSeleccionar(sel.est.cajas[sel.k], sel.est.datos, sel.est.indice);
    } else alSeleccionar(null);
    pedirDibujo();
  }

  // Cambiar colores: por artículo o por clase (BASE / MEDIO / TOPE)
  function colorear(modo) {
    const color = new THREE.Color();
    for (const est of estibas) {
      est.cajas.forEach((c, k) => { color.set(colorCaja(c, modo, colorDe)); est.borde.setColorAt(k, color); });
      if (est.borde.instanceColor) est.borde.instanceColor.needsUpdate = true;
    }
    pedirDibujo();
  }

  // Ajuste de tamaño
  const ajustar = () => {
    const w = contenedor.clientWidth || ancho;
    const h = Math.max(280, Math.min(520, Math.round(w * 0.95)));
    renderer.setSize(w, h);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    pedirDibujo();
  };
  const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ajustar) : null;
  observador?.observe(contenedor);

  function destruir() {
    if (pedido) cancelAnimationFrame(pedido);
    observador?.disconnect();
    controles?.removeEventListener('change', pedirDibujo);
    controles?.dispose();
    renderer.domElement.removeEventListener('pointerdown', alBajar);
    renderer.domElement.removeEventListener('pointerup', alSubir);
    for (const est of estibas) { est.malla.dispose(); est.borde.dispose(); est.saco.dispose(); est.grupo.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    for (const r of recursos) r.dispose();
    R.destruir();
    renderer.dispose();
    renderer.forceContextLoss?.();
    renderer.domElement.remove();
  }

  hasta(0);
  return {
    hasta, marcar: (est, k) => marcar(est === null ? null : { est: estibas[est], k }), colorear, destruir,
    emplayado(si) { emplayar = !!si; for (const est of estibas) est.film.visible = emplayar && est.visibles > 0 && est.visibles >= est.cajas.length; pedirDibujo(); },
    total: resultado.estibas.reduce((s, e) => s + e.cajas.length, 0),
    medidor, renderer,
  };
}

// Letrero con texto (sprite) que siempre mira a la cámara.
function crearEtiqueta(texto, usar) {
  if (typeof document === 'undefined') return null;
  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d');
  if (!ctx) return null;
  const fuente = 'bold 44px system-ui, sans-serif';
  ctx.font = fuente;
  const w = Math.min(1024, Math.ceil(ctx.measureText(texto).width) + 40);
  lienzo.width = w; lienzo.height = 72;
  ctx.font = fuente;
  ctx.fillStyle = 'rgba(27,36,48,0.85)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, w, 72, 18) : ctx.rect(0, 0, w, 72); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.fillText(texto, 20, 38);
  const tex = usar(new THREE.CanvasTexture(lienzo));
  const mat = usar(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  const sprite = new THREE.Sprite(mat);
  const alto = 0.13;
  sprite.scale.set(alto * (w / 72), alto, 1);
  sprite.renderOrder = 11;
  return sprite;
}

function colorCaja(c, modo, colorDe) {
  if (c.sobrecargada) return '#d62828';
  if (modo === 'clase') return COLOR_CLASE[c.clase || 'SIN'] || COLOR_CLASE.SIN;
  return colorDe ? colorDe(c.codigo) : '#2f6fdd';
}
