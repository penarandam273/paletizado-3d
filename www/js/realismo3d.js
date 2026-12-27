// Aspecto REAL de las estibas armadas (26 dic 2026, Luis: «quiero que los armados en las estibas se vean más reales»).
// Funciona sin internet (las texturas se dibujan en un lienzo) y sirve igual para Paletizado 3D y para Gemelo CEDI:
// recibe el Three.js que tenga cada app (THREE en Paletizado, T3 en Gemelo).
//  - Cajas de cartón kraft con su cinta, bordes gastados y una franja impresa con el color del artículo.
//  - Bultos (sacos) redondeados y con tejido.
//  - Estiba de madera de verdad: tablas de arriba, tacos y tablas de abajo, con veta.
//  - Emplayado (película plástica) al terminar la estiba, piso de concreto y sombras en el PC.
//  - Cada caja queda un poquito torcida, como en el piso.

const hash = (t) => { let h = 2166136261; for (const c of String(t)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const azar = (semilla) => { let s = semilla >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; }; };

function lienzo(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return c;
}

export function crearRealismo(T, opciones = {}) {
  const movil = !!opciones.movil;
  const recursos = [];
  const usar = (x) => { recursos.push(x); return x; };
  const tex = (c, rep) => {
    const t = usar(new T.CanvasTexture(c));
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    if (rep && T.RepeatWrapping) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    t.anisotropy = 4;
    return t;
  };
  const Std = T.MeshStandardMaterial || T.MeshLambertMaterial;

  // ---------- Cartón kraft con cinta ----------
  function texturaCarton() {
    const c = lienzo(256, 256); if (!c) return null;
    const g = c.getContext('2d'), r = azar(7);
    g.fillStyle = '#c8a070'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 150 + r() * 70; g.fillStyle = `rgba(${v + 30},${v},${v - 50},${0.10 + r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
    for (let y = 0; y < 256; y += 6) { g.fillStyle = 'rgba(90,60,30,0.05)'; g.fillRect(0, y, 256, 2); }        // corrugado
    const borde = g.createRadialGradient(128, 128, 70, 128, 128, 190);                                         // bordes gastados
    borde.addColorStop(0, 'rgba(0,0,0,0)'); borde.addColorStop(1, 'rgba(70,40,15,0.35)');
    g.fillStyle = borde; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(60,35,12,0.55)'; g.lineWidth = 5; g.strokeRect(2, 2, 252, 252);
    g.fillStyle = 'rgba(214,186,140,0.92)'; g.fillRect(112, 0, 32, 256);                                        // cinta
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(116, 0, 6, 256);
    g.fillStyle = 'rgba(80,55,25,0.25)'; g.fillRect(112, 0, 2, 256); g.fillRect(142, 0, 2, 256);
    return tex(c);
  }
  // Franja impresa: blanco con letras; el color del artículo la tiñe (instanceColor)
  function texturaFranja() {
    const c = lienzo(256, 64); if (!c) return null;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.font = 'bold 30px sans-serif'; g.fillText('▮▮▯▮▯▮▮', 10, 42);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(150, 14, 90, 8); g.fillRect(150, 30, 70, 6); g.fillRect(150, 42, 80, 6);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, 256, 4); g.fillRect(0, 60, 256, 4);
    return tex(c);
  }
  // Saco tejido (bulto)
  function texturaSaco() {
    const c = lienzo(128, 128); if (!c) return null;
    const g = c.getContext('2d');
    g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 4) { g.fillStyle = 'rgba(120,100,70,0.16)'; g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); }
    g.fillStyle = 'rgba(40,90,160,0.55)'; g.fillRect(30, 46, 68, 30); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(40, 56, 48, 8);
    return tex(c, true);
  }
  // Madera con veta
  function texturaMadera() {
    const c = lienzo(256, 64); if (!c) return null;
    const g = c.getContext('2d'), r = azar(11);
    g.fillStyle = '#c59a62'; g.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 40; i++) { const y = r() * 64; g.strokeStyle = `rgba(110,70,30,${0.12 + r() * 0.2})`; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x / 30 + i) * 2.5); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = r() * 256, y = r() * 64; g.fillStyle = 'rgba(90,55,20,0.35)'; g.beginPath(); g.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(40,40,40,0.5)'; for (const x of [10, 246]) for (const y of [16, 48]) g.fillRect(x, y, 3, 3);   // clavos
    return tex(c, true);
  }
  function texturaPiso() {
    const c = lienzo(256, 256); if (!c) return null;
    const g = c.getContext('2d'), r = azar(5);
    g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) { const v = 120 + r() * 80; g.fillStyle = `rgba(${v},${v},${v + 4},0.18)`; g.fillRect(r() * 256, r() * 256, 2, 2); }
    g.strokeStyle = 'rgba(60,60,60,0.25)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
    return tex(c, true);
  }

  const mapas = { carton: texturaCarton(), franja: texturaFranja(), saco: texturaSaco(), madera: texturaMadera(), piso: texturaPiso() };
  const mat = {
    carton: usar(new Std({ color: '#ffffff', map: mapas.carton, roughness: 0.92, metalness: 0 })),
    franja: usar(new Std({ color: '#ffffff', map: mapas.franja, roughness: 0.65, metalness: 0 })),
    saco: usar(new Std({ color: '#ffffff', map: mapas.saco, roughness: 1, metalness: 0 })),
    madera: usar(new Std({ color: '#ffffff', map: mapas.madera, roughness: 0.95, metalness: 0 })),
    film: usar(new Std({ color: '#e8f2ff', transparent: true, opacity: 0.2, roughness: 0.15, metalness: 0.05, depthWrite: false })),
    piso: usar(new Std({ color: '#ffffff', map: mapas.piso, roughness: 1, metalness: 0 })),
  };
  if (mat.film.side !== undefined && T.DoubleSide) mat.film.side = T.DoubleSide;

  // Saco: caja redondeada como almohada
  function geometriaSaco() {
    const g = usar(new T.BoxGeometry(1, 1, 1, 8, 4, 8));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const bx = Math.abs(x) * 2, bz = Math.abs(z) * 2;
      y *= 1 - 0.35 * Math.max(bx * bx, bz * bz);            // más delgado en los bordes
      x *= 1 - 0.06 * Math.abs(y * 2); z *= 1 - 0.06 * Math.abs(y * 2);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }

  /** Estiba de madera (grupo) del tamaño del palet, en metros. Tablas arriba a lo largo, tacos y tablas abajo. */
  function paletMadera(palet, S = 0.001) {
    const grupo = new T.Group();
    const L = palet.largo * S, W = palet.ancho * S, H = Math.max(0.08, (palet.altoBase || 150) * S);
    const e = 0.022, alto = Math.max(0.03, H - 3 * e);
    const tabla = (lx, ly, lz, x, y, z) => {
      const m = new T.Mesh(usar(new T.BoxGeometry(lx, ly, lz)), mat.madera);
      m.position.set(x, y, z); m.castShadow = !movil; m.receiveShadow = !movil; grupo.add(m); return m;
    };
    const n = 7, ancho = Math.min(0.145, W / (n + 1.5));
    for (let i = 0; i < n; i++) tabla(L, e, ancho, L / 2, H - e / 2, ancho / 2 + i * (W - ancho) / (n - 1));                  // tablas de arriba
    for (const fz of [0, 0.5, 1]) tabla(L, e, 0.145, L / 2, H - e * 1.5, 0.0725 + fz * (W - 0.145));                          // largueros
    for (const fx of [0, 0.5, 1]) for (const fz of [0, 0.5, 1]) tabla(0.145, alto, 0.145, 0.0725 + fx * (L - 0.145), e + alto / 2, 0.0725 + fz * (W - 0.145)); // tacos
    for (const fz of [0, 0.5, 1]) tabla(L, e, 0.1, L / 2, e / 2, 0.05 + fz * (W - 0.1));                                       // tablas de abajo
    return grupo;
  }

  /** Piso de concreto con sombras. */
  function piso(tamano = 12) {
    const m = new T.Mesh(usar(new T.PlaneGeometry(tamano, tamano)), mat.piso);
    m.rotation.x = -Math.PI / 2; m.position.y = -0.001; m.receiveShadow = !movil;
    if (mapas.piso && mapas.piso.repeat) mapas.piso.repeat.set(tamano / 1.5, tamano / 1.5);
    return m;
  }

  /** Luces y sombras para que el cartón y la madera se vean de verdad. */
  function luces(escena, renderer, centro, radio) {
    escena.add(new T.HemisphereLight('#ffffff', '#6b6256', movil ? 1.5 : 1.1));
    const sol = new T.DirectionalLight('#fff4e5', movil ? 1.6 : 2.4);
    sol.position.set(centro.x + radio * 0.6, radio * 1.4, centro.z + radio * 0.5);
    if (sol.target) { sol.target.position.copy(centro); escena.add(sol.target); }
    if (!movil && renderer && renderer.shadowMap) {
      renderer.shadowMap.enabled = true;
      if (T.PCFSoftShadowMap !== undefined) renderer.shadowMap.type = T.PCFSoftShadowMap;
      sol.castShadow = true;
      sol.shadow.mapSize.set(2048, 2048);
      const c = sol.shadow.camera; const d = radio * 1.2;
      c.left = -d; c.right = d; c.top = d; c.bottom = -d; c.near = 0.1; c.far = radio * 5;
      sol.shadow.bias = -0.0004;
    }
    escena.add(sol);
    if (T.AmbientLight) escena.add(new T.AmbientLight('#ffffff', 0.25));
    return sol;
  }

  /** Giro y corrimiento pequeños (radianes, metros) de una caja, siempre iguales para la misma caja. */
  function torcer(clave, dx, dz) {
    const r = azar(hash(clave));
    return { giro: (r() - 0.5) * 0.028, x: (r() - 0.5) * Math.min(0.006, dx * 0.02), z: (r() - 0.5) * Math.min(0.006, dz * 0.02) };
  }
  /** El saco se aplana en su lado más corto: si el motor lo dejó de pie o de lado, se gira la forma para que quede bien.
      wx, wy, wz = medidas en el mundo (largo, alto, fondo). Devuelve el giro (cuaternión) y la escala local. */
  const qA = T.Quaternion ? new T.Quaternion() : null, qB = T.Quaternion ? new T.Quaternion() : null;
  const ejeX = new T.Vector3(1, 0, 0), ejeY = new T.Vector3(0, 1, 0), ejeZ = new T.Vector3(0, 0, 1);
  function orientarSaco(wx, wy, wz, giro) {
    if (!qA) return { q: null, sx: wx, sy: wy, sz: wz };
    qA.setFromAxisAngle(ejeY, giro || 0);
    let sx = wx, sy = wy, sz = wz;
    if (wx < wy && wx <= wz) { qB.setFromAxisAngle(ejeZ, Math.PI / 2); sx = wy; sy = wx; sz = wz; }          // más delgado a lo largo: acostado de lado
    else if (wz < wy && wz < wx) { qB.setFromAxisAngle(ejeX, Math.PI / 2); sx = wx; sy = wz; sz = wy; }     // más delgado de fondo
    else qB.identity();
    return { q: qA.clone().multiply(qB), sx, sy, sz };
  }
  /** Tinte del cartón (cada proveedor usa un kraft un poco distinto). */
  function tinteCarton(codigo) {
    const r = azar(hash(codigo)), v = 0.86 + r() * 0.14, a = 0.95 + r() * 0.05;
    return [v, v * a, v * (0.9 + r() * 0.1)];
  }

  return {
    mat, mapas, usar, geometriaSaco, orientarSaco, paletMadera, piso, luces, torcer, tinteCarton,
    destruir() { for (const r of recursos) try { r.dispose(); } catch (e) { /* ya liberado */ } },
  };
}

/** Escena completa de una o varias estibas armadas (la usa Gemelo CEDI). estibas: [{ cajas: [{x,y,z,dx,dy,dz,orden,codigo,nombre,delicado,liquido,bulto}], alturaTotal, pesoTotal }] */
export function crearEscenaEstibas(T, contenedor, { palet, estibas, colorDe = () => '#2f6fdd', alSeleccionar = () => {}, movil = false }) {
  const S = 0.001, SEP = 0.5;
  const R = crearRealismo(T, { movil });
  contenedor.innerHTML = '';
  const ancho = contenedor.clientWidth || 600, alto = Math.max(320, Math.min(620, Math.round(ancho * 0.7)));
  const renderer = new T.WebGLRenderer({ antialias: !movil, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2));
  renderer.setSize(ancho, alto);
  contenedor.appendChild(renderer.domElement);
  const escena = new T.Scene();
  escena.background = new T.Color('#d9dee4');
  const L = palet.largo * S, W = palet.ancho * S, hb = (palet.altoBase || 150) * S, Hmax = (palet.alturaMaxTotal || 1800) * S;
  const totalL = estibas.length * L + (estibas.length - 1) * SEP;
  const centro = new T.Vector3(totalL / 2, Hmax * 0.42, W / 2);
  const radio = Math.max(2.4, Math.hypot(totalL, Hmax, W) * 1.15);
  R.luces(escena, renderer, centro, radio);
  const p = R.piso(Math.max(8, totalL + 6)); p.position.x = centro.x; p.position.z = centro.z; escena.add(p);

  const geoCaja = R.usar(new T.BoxGeometry(1, 1, 1)), geoSaco = R.geometriaSaco();
  const m4 = new T.Matrix4(), obj = new T.Object3D(), color = new T.Color();
  const grupos = estibas.map((e, i) => {
    const g = new T.Group(); g.position.x = i * (L + SEP); escena.add(g);
    g.add(R.paletMadera(palet, S));
    const cajas = [...e.cajas].sort((a, b) => a.orden - b.orden), n = Math.max(1, cajas.length);
    const carton = new T.InstancedMesh(geoCaja, R.mat.carton, n), franja = new T.InstancedMesh(geoCaja, R.mat.franja, n), saco = new T.InstancedMesh(geoSaco, R.mat.saco, n);
    for (const x of [carton, franja, saco]) { x.castShadow = !movil; x.receiveShadow = !movil; x.frustumCulled = false; g.add(x); }
    cajas.forEach((c, k) => {
      const t = R.torcer((c.ubicacion || '') + ':' + k + ':' + c.codigo, c.dx * S, c.dy * S);
      const cx = (c.x + c.dx / 2) * S + t.x, cy = hb + (c.z + c.dz / 2) * S, cz = (c.y + c.dy / 2) * S + t.z;
      const ocultar = (malla) => { obj.position.set(cx, cy, cz); obj.rotation.set(0, 0, 0); obj.scale.set(1e-5, 1e-5, 1e-5); obj.updateMatrix(); malla.setMatrixAt(k, obj.matrix); };
      obj.position.set(cx, cy, cz); obj.rotation.set(0, t.giro, 0);
      if (c.bulto) {
        const o = R.orientarSaco(c.dx * S * 0.99, c.dz * S * 1.04, c.dy * S * 0.99, t.giro);
        if (o.q) obj.quaternion.copy(o.q); obj.scale.set(o.sx, o.sy, o.sz); obj.updateMatrix(); saco.setMatrixAt(k, obj.matrix);
        ocultar(carton); ocultar(franja);
      } else {
        obj.scale.set(c.dx * S * 0.988, c.dz * S * 0.988, c.dy * S * 0.988); obj.updateMatrix(); carton.setMatrixAt(k, obj.matrix);
        obj.position.set(cx, cy - c.dz * S * 0.12, cz); obj.scale.set(c.dx * S * 0.992, c.dz * S * 0.26, c.dy * S * 0.992); obj.updateMatrix(); franja.setMatrixAt(k, obj.matrix);
        ocultar(saco);
      }
      const [r, gg, b] = R.tinteCarton(c.codigo); color.setRGB(r, gg, b); carton.setColorAt(k, color);
      color.set(c.delicado ? '#d62828' : c.liquido ? '#1e6fd9' : colorDe(c.codigo)); franja.setColorAt(k, color);
      color.setRGB(1, 1, 1); saco.setColorAt(k, color);
    });
    for (const x of [carton, franja, saco]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; x.count = cajas.length; }
    const altura = Math.max(0.05, (e.alturaTotal ? e.alturaTotal * S : hb + 0.5) - hb);
    const film = new T.Mesh(R.usar(new T.BoxGeometry(L + 0.012, altura + 0.01, W + 0.012)), R.mat.film);
    film.position.set(L / 2, hb + altura / 2, W / 2); film.visible = false; g.add(film);
    return { g, cajas, carton, franja, saco, film, datos: e };
  });

  const camara = new T.PerspectiveCamera(38, ancho / alto, 0.05, 200);
  camara.position.set(centro.x + radio * 0.6, centro.y + radio * 0.5, centro.z + radio * 0.9);
  const ctl = T.OrbitControls ? new T.OrbitControls(camara, renderer.domElement) : null;
  if (ctl) { ctl.target.copy(centro); ctl.maxPolarAngle = Math.PI * 0.49; ctl.minDistance = 0.6; ctl.maxDistance = radio * 3; ctl.update(); } else camara.lookAt(centro);
  let pedido = 0, emplayar = true, visibles = Infinity;
  const dibujar = () => { pedido = 0; renderer.render(escena, camara); };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(dibujar); };
  if (ctl) ctl.addEventListener('change', pedir);
  /** Muestra las primeras k cajas de cada estiba en el orden de armado (lo primero que se recoge queda abajo). */
  function hasta(k) {
    visibles = k;
    for (const x of grupos) {
      const v = Math.min(x.cajas.length, k);
      x.carton.count = v; x.franja.count = v; x.saco.count = v;
      x.film.visible = emplayar && v >= x.cajas.length && x.cajas.length > 0;
    }
    pedir();
  }
  function conEmplayado(si) { emplayar = !!si; hasta(visibles); }
  const total = Math.max(0, ...grupos.map((x) => x.cajas.length));
  const ajustar = () => { const w = contenedor.clientWidth || ancho, h = Math.max(320, Math.min(620, Math.round(w * 0.7))); renderer.setSize(w, h); camara.aspect = w / h; camara.updateProjectionMatrix(); pedir(); };
  const obs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ajustar) : null; if (obs) obs.observe(contenedor);
  hasta(total);
  return {
    hasta, conEmplayado, total, renderer,
    foto() { renderer.render(escena, camara); return renderer.domElement.toDataURL('image/png'); },
    destruir() { if (pedido) cancelAnimationFrame(pedido); if (obs) obs.disconnect(); if (ctl) ctl.dispose(); for (const x of grupos) { x.carton.dispose(); x.franja.dispose(); x.saco.dispose(); } R.destruir(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
