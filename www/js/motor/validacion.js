// Revisión previa del armado, ANTES de ejecutarlo en el CEDI.
// Es independiente del motor que armó (actual o nuevo): vuelve a medir todo desde cero sobre las
// cajas ya colocadas y no confía en lo que el motor dijo de sí mismo.
//
//  verificarArmado(r, contexto)  → lista de revisiones (✅ / ⚠️ / ⛔) y si está LISTO para ejecutar.
//  centrarCarga(estiba, palet, reglas) → corre la carga hacia el centro (y si hace falta refleja la
//                                       parte de arriba) sin romper apoyos, choques ni pesos.
//  revisarYCorregir(d, armarCon) → arma, revisa, corrige y, si algo crítico sigue mal, prueba otras
//                                  formas de armar; se queda con la que pasa todas las revisiones.
// Todo corre sin internet.

const REGLAS_POR_DEFECTO = { soporteMinimo: 0.7, desviacionCGMax: 0.1, delicadoCajasEncima: 2 };
const TOL = 1e-6;

function limiteCarga(art, reglas) {
  if (!art) return Infinity;
  if (art.maxCajasEncima) return art.maxCajasEncima * art.peso;
  if (art.delicado) return (reglas.delicadoCajasEncima ?? 2) * art.peso;
  return Infinity;
}

function solapa(a1, a2, b1, b2) { return a1 < b2 - TOL && b1 < a2 - TOL; }

// Apoyos y cargas de una estiba medidos de nuevo (formato de resultado: x, y, z, dx, dy, dz, peso).
export function analizarEstiba(e, reglas = REGLAS_POR_DEFECTO, arts = new Map()) {
  const cajas = e.cajas;
  const porTope = new Map();
  for (const c of cajas) { const t = c.z + c.dz; if (!porTope.has(t)) porTope.set(t, []); porTope.get(t).push(c); }
  const apoyo = new Map();
  for (const c of cajas) {
    if (c.z <= TOL) { apoyo.set(c, { area: c.dx * c.dy, soportes: [] }); continue; }
    let area = 0;
    const soportes = [];
    for (const s of porTope.get(c.z) || []) {
      if (s === c) continue;
      const ox = Math.min(c.x + c.dx, s.x + s.dx) - Math.max(c.x, s.x);
      const oy = Math.min(c.y + c.dy, s.y + s.dy) - Math.max(c.y, s.y);
      if (ox > TOL && oy > TOL) { area += ox * oy; soportes.push([s, ox * oy]); }
    }
    apoyo.set(c, { area, soportes });
  }
  // Carga encima de cada caja: de arriba hacia abajo, cada caja pasa su peso + lo que lleva encima
  // a las que la sostienen, en proporción al área apoyada.
  const carga = new Map(cajas.map((c) => [c, 0]));
  for (const c of [...cajas].sort((a, b) => b.z - a.z)) {
    const ap = apoyo.get(c);
    if (!ap.soportes.length || ap.area <= 0) continue;
    const total = (Number(c.peso) || 0) + carga.get(c);
    for (const [s, a] of ap.soportes) carga.set(s, carga.get(s) + total * (a / ap.area));
  }
  return { apoyo, carga, limite: (c) => limiteCarga(arts.get(c.codigo) || { peso: c.peso, delicado: c.delicado }, reglas) };
}

// Centro de gravedad (con la tara de la estiba) y desviación respecto al centro.
export function centroDeGravedad(e, palet) {
  const tara = palet.tara || 0;
  let sx = 0, sy = 0, sz = 0, m = 0;
  for (const c of e.cajas) {
    const p = Number(c.peso) || 0;
    sx += p * (c.x + c.dx / 2); sy += p * (c.y + c.dy / 2); sz += p * (palet.altoBase + c.z + c.dz / 2); m += p;
  }
  const M = m + tara;
  const cg = M > 0
    ? { x: (sx + tara * palet.largo / 2) / M, y: (sy + tara * palet.ancho / 2) / M, z: (sz + tara * palet.altoBase / 2) / M }
    : { x: palet.largo / 2, y: palet.ancho / 2, z: 0 };
  const desv = Math.max(Math.abs(cg.x - palet.largo / 2) / palet.largo, Math.abs(cg.y - palet.ancho / 2) / palet.ancho);
  return { cg, desv };
}

// Vuelve a escribir en la estiba lo que muestra el panel (CG, cargas, sobrecarga) con las cajas donde quedaron.
export function actualizarEstiba(e, palet, reglas, arts = new Map()) {
  const { cg, desv } = centroDeGravedad(e, palet);
  e.cg = cg;
  e.desviacionCG = Math.round(desv * 1000) / 1000;
  e.cgFuera = desv > (reglas.desviacionCGMax ?? 0.1) + TOL;
  const an = analizarEstiba(e, reglas, arts);
  for (const c of e.cajas) {
    c.carga = Math.round(an.carga.get(c) * 10) / 10;
    c.sobrecargada = an.carga.get(c) > an.limite(c) + TOL;
  }
  let alto = 0, peso = palet.tara || 0;
  for (const c of e.cajas) { alto = Math.max(alto, c.z + c.dz); peso += Number(c.peso) || 0; }
  e.alturaTotal = palet.altoBase + alto;
  e.pesoTotal = Math.round(peso * 10) / 10;
  e.totalCajas = e.cajas.length;
  return e;
}

// ¿La estiba sigue bien armada? (dentro del palet, sin choques, con apoyo, sin aplastar y nada pesado sobre delicado)
function estibaValida(e, palet, reglas, arts) {
  const vol = palet.voladizoMax || 0;
  const H = palet.alturaMaxTotal - palet.altoBase;
  for (const c of e.cajas) {
    if (c.x < -vol - TOL || c.y < -vol - TOL || c.x + c.dx > palet.largo + vol + TOL || c.y + c.dy > palet.ancho + vol + TOL || c.z + c.dz > H + TOL) return false;
  }
  if (choques(e).length) return false;
  const an = analizarEstiba(e, reglas, arts);
  for (const c of e.cajas) {
    const ap = an.apoyo.get(c);
    if (c.z > TOL && ap.area / (c.dx * c.dy) < reglas.soporteMinimo - TOL) return false;
    if (!c.delicado && ap.soportes.some(([s]) => s.delicado)) return false;
  }
  return true;
}

function sobrecargas(e, reglas, arts) {
  const an = analizarEstiba(e, reglas, arts);
  return e.cajas.filter((c) => an.carga.get(c) > an.limite(c) + TOL).length;
}

function choques(e) {
  const lista = [...e.cajas].sort((a, b) => a.x - b.x);
  const pares = [];
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    for (let j = i + 1; j < lista.length; j++) {
      const b = lista[j];
      if (b.x >= a.x + a.dx - TOL) break;
      if (solapa(a.y, a.y + a.dy, b.y, b.y + b.dy) && solapa(a.z, a.z + a.dz, b.z, b.z + b.dz) && solapa(a.x, a.x + a.dx, b.x, b.x + b.dx)) pares.push([a, b]);
    }
  }
  return pares;
}

// Corre toda la carga (sin girarla) para que su centro quede lo más cerca posible del centro del palet.
// Mover todo junto no cambia ningún apoyo ni ninguna carga, así que siempre es seguro.
function correrTodo(e, palet) {
  if (!e.cajas.length) return;
  const vol = palet.voladizoMax || 0;
  let m = 0, sx = 0, sy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of e.cajas) {
    const p = Number(c.peso) || 0;
    m += p; sx += p * (c.x + c.dx / 2); sy += p * (c.y + c.dy / 2);
    x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x + c.dx); y1 = Math.max(y1, c.y + c.dy);
  }
  if (m <= 0) return;
  const ox = Math.round(Math.max(-vol - x0, Math.min(palet.largo + vol - x1, palet.largo / 2 - sx / m)));
  const oy = Math.round(Math.max(-vol - y0, Math.min(palet.ancho + vol - y1, palet.ancho / 2 - sy / m)));
  if (!ox && !oy) return;
  for (const c of e.cajas) { c.x += ox; c.y += oy; }
}

// Centra la carga de una estiba. Primero la corre entera; si sigue corrida, prueba reflejar la parte
// de arriba (desde cada altura) en largo, en ancho o en ambos y la vuelve a correr. Solo se acepta un
// cambio si todo sigue apoyado, sin choques, sin aplastar y nada pesado sobre un delicado.
export function centrarCarga(e, palet, reglas = REGLAS_POR_DEFECTO, arts = new Map()) {
  const r = { ...REGLAS_POR_DEFECTO, ...reglas };
  const antes = centroDeGravedad(e, palet).desv;
  if (e.cajas.length < 1) return { antes, despues: antes, cambio: false };
  const guardar = () => e.cajas.map((c) => [c.x, c.y]);
  const volver = (g) => e.cajas.forEach((c, i) => { [c.x, c.y] = g[i]; });
  const sobre0 = sobrecargas(e, r, arts);
  const original = guardar();
  correrTodo(e, palet);
  let mejor = { desv: centroDeGravedad(e, palet).desv, pos: guardar() };
  if (mejor.desv > r.desviacionCGMax + TOL && e.cajas.length > 1) {
    const cortes = [...new Set(e.cajas.map((c) => c.z).filter((z) => z > TOL))].sort((a, b) => b - a).slice(0, 24);
    const base = mejor.pos;
    const L = palet.largo, W = palet.ancho;
    for (const corte of cortes) {
      for (const modo of ['x', 'y', 'xy']) {
        volver(base);
        for (const c of e.cajas) {
          if (c.z < corte - TOL) continue;
          if (modo.includes('x')) c.x = L - c.x - c.dx;
          if (modo.includes('y')) c.y = W - c.y - c.dy;
        }
        correrTodo(e, palet);
        const d = centroDeGravedad(e, palet).desv;
        if (d >= mejor.desv - 1e-4) continue;
        if (!estibaValida(e, palet, r, arts) || sobrecargas(e, r, arts) > sobre0) continue;
        mejor = { desv: d, pos: guardar() };
        if (d <= r.desviacionCGMax * 0.5) break;
      }
      if (mejor.desv <= r.desviacionCGMax * 0.5) break;
    }
  }
  volver(mejor.pos);
  if (!estibaValida(e, palet, r, arts) && estibaValidaCon(e, original, palet, r, arts)) volver(original);
  const despues = centroDeGravedad(e, palet).desv;
  return { antes, despues, cambio: Math.abs(despues - antes) > 1e-4 };
}
function estibaValidaCon(e, pos, palet, reglas, arts) {
  const g = e.cajas.map((c) => [c.x, c.y]);
  e.cajas.forEach((c, i) => { [c.x, c.y] = pos[i]; });
  const ok = estibaValida(e, palet, reglas, arts);
  e.cajas.forEach((c, i) => { [c.x, c.y] = g[i]; });
  return ok;
}

// Numera el orden de armado sin huecos (1, 2, 3…), para que la vista muestre todas las cajas.
export function ordenSinHuecos(r) {
  const todas = r.estibas.flatMap((e) => e.cajas);
  todas.sort((a, b) => (a.ordenGlobal ?? a.orden ?? 0) - (b.ordenGlobal ?? b.orden ?? 0));
  todas.forEach((c, i) => { c.ordenGlobal = i + 1; });
  for (const e of r.estibas) e.cajas.sort((a, b) => a.ordenGlobal - b.ordenGlobal);
  return r;
}

// ---------------------------------------------------------------------------------------------
// Revisión completa. contexto: { cajasPedidas: [{ art }], palet, reglas, estibasPedidas }
export function verificarArmado(r, { cajasPedidas = [], palet, reglas = {}, estibasPedidas = 1, tope = null, pendientes = [] }) {
  const rg = { ...REGLAS_POR_DEFECTO, ...reglas };
  const arts = new Map(cajasPedidas.map((c) => [c.art.codigo, c.art]));
  const nombre = (cod) => arts.get(cod)?.nombre || cod;
  const rev = [];
  const agregar = (id, ok, texto, { critico = true, detalle = [] } = {}) => rev.push({ id, ok, critico, texto, detalle: detalle.slice(0, 8) });
  const todas = r.estibas.flatMap((e, i) => e.cajas.map((c) => ({ c, i })));

  // 1. Todas las cajas pedidas quedan armadas, una sola vez
  const pedidas = new Map(), puestas = new Map();
  for (const x of cajasPedidas) pedidas.set(x.art.codigo, (pedidas.get(x.art.codigo) || 0) + 1);
  for (const { c } of todas) puestas.set(c.codigo, (puestas.get(c.codigo) || 0) + 1);
  const faltan = [], sobran = [];
  for (const [cod, n] of pedidas) { const p = puestas.get(cod) || 0; if (p < n) faltan.push(`${nombre(cod)}: faltan ${n - p}`); }
  for (const [cod, p] of puestas) { const n = pedidas.get(cod) || 0; if (p > n) sobran.push(`${nombre(cod)}: ${p - n} de más`); }
  const nPed = cajasPedidas.length, nPue = todas.length;
  agregar('cajas', !faltan.length && !sobran.length, faltan.length || sobran.length ? `Cajas: ${nPue} armadas de ${nPed} pedidas` : `Las ${nPed} cajas del pedido quedan armadas, cada una una sola vez`, { detalle: [...faltan, ...sobran] });

  // 2. Medidas y peso de cada artículo (sin datos raros)
  const raros = [];
  for (const a of arts.values()) {
    const vol = (a.largo * a.ancho * a.alto) / 1e9;
    const dens = vol > 0 ? a.peso / vol : 0;
    if (!(a.peso > 0) || a.peso > 80 || dens > 1600 || dens < 5) raros.push(`${a.nombre || a.codigo}: ${a.peso} kg en ${a.largo}×${a.ancho}×${a.alto} mm`);
  }
  agregar('datos', !raros.length, raros.length ? `${raros.length} artículo(s) con peso o medidas que no cuadran (revisar antes de armar)` : 'Pesos y medidas de los artículos con valores normales', { critico: false, detalle: raros });

  const vol = palet.voladizoMax || 0;
  const H = palet.alturaMaxTotal - palet.altoBase;
  const fuera = [], choc = [], flotan = [], aplast = [], sobreDel = [], costado = [], altas = [], pesadas = [], cgMal = [], cgLiviana = [], baseArriba = [];
  const pesoLiviana = (palet.cargaMax || 1000) * (rg.cgLivianaPct ?? 0.3);
  r.estibas.forEach((e, i) => {
    const n = `Estiba ${i + 1}`;
    for (const c of e.cajas) {
      if (c.x < -vol - TOL || c.y < -vol - TOL || c.x + c.dx > palet.largo + vol + TOL || c.y + c.dy > palet.ancho + vol + TOL) fuera.push(`${n}: ${nombre(c.codigo)}`);
      const a = arts.get(c.codigo);
      if (a && (a.liquido || a.esteLadoArriba) && Math.abs(c.dz - a.alto) > 1) costado.push(`${n}: ${nombre(c.codigo)} (${a.liquido ? 'líquido' : 'este lado arriba'})`);
      if (c.clase === 'BASE' && c.nivelAltura === 'arriba') baseArriba.push(`${n}: ${nombre(c.codigo)}`);
    }
    for (const [a, b] of choques(e)) choc.push(`${n}: ${nombre(a.codigo)} con ${nombre(b.codigo)}`);
    const an = analizarEstiba(e, rg, arts);
    for (const c of e.cajas) {
      const ap = an.apoyo.get(c);
      if (c.z > TOL && ap.area / (c.dx * c.dy) < rg.soporteMinimo - TOL) flotan.push(`${n}: ${nombre(c.codigo)} apoyada ${Math.round((ap.area / (c.dx * c.dy)) * 100)} %`);
      if (an.carga.get(c) > an.limite(c) + TOL) aplast.push(`${n}: ${nombre(c.codigo)} lleva ${Math.round(an.carga.get(c))} kg y aguanta ${Math.round(an.limite(c))} kg`);
      if (!c.delicado && ap.soportes.some(([s]) => s.delicado)) sobreDel.push(`${n}: ${nombre(c.codigo)} encima de un delicado`);
    }
    const alto = e.cajas.reduce((m, c) => Math.max(m, c.z + c.dz), 0);
    if (alto > H + TOL) altas.push(`${n}: ${Math.round(palet.altoBase + alto)} mm de ${palet.alturaMaxTotal} mm`);
    const peso = e.cajas.reduce((s, c) => s + (Number(c.peso) || 0), 0);
    if (palet.cargaMax && peso > palet.cargaMax + TOL) pesadas.push(`${n}: ${Math.round(peso)} kg de ${palet.cargaMax} kg`);
    const { cg, desv } = centroDeGravedad(e, palet);
    if (desv > rg.desviacionCGMax + TOL) {
      const dx = (cg.x - palet.largo / 2) / palet.largo, dy = (cg.y - palet.ancho / 2) / palet.ancho;
      const lado = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'hacia la derecha (largo)' : 'hacia la izquierda (largo)') : (dy > 0 ? 'hacia el frente (ancho)' : 'hacia el fondo (ancho)');
      const pesoE = e.cajas.reduce((t, c) => t + (Number(c.peso) || 0), 0);
      (pesoE >= pesoLiviana ? cgMal : cgLiviana).push(`${n}: corrido ${Math.round(desv * 100)} % ${lado} (máx. ${Math.round(rg.desviacionCGMax * 100)} %), ${Math.round(pesoE)} kg: pasa cajas pesadas al lado contrario`);
    }
  });
  agregar('dentro', !fuera.length, fuera.length ? `${fuera.length} caja(s) salen del borde del palet` : 'Ninguna caja sale del borde del palet', { detalle: fuera });
  agregar('choques', !choc.length, choc.length ? `${choc.length} choque(s) entre cajas` : 'Ninguna caja se cruza con otra', { detalle: choc });
  agregar('apoyo', !flotan.length, flotan.length ? `${flotan.length} caja(s) sin apoyo suficiente` : `Todas las cajas apoyadas al menos ${Math.round(rg.soporteMinimo * 100)} %`, { detalle: flotan });
  agregar('aplastar', !aplast.length, aplast.length ? `${aplast.length} caja(s) con más peso encima del que aguantan` : 'Ninguna caja queda aplastada', { detalle: aplast });
  agregar('delicados', !sobreDel.length, sobreDel.length ? `${sobreDel.length} caja(s) encima de un delicado` : 'Nada pesado encima de los delicados', { detalle: sobreDel });
  agregar('pie', !costado.length, costado.length ? `${costado.length} líquido(s) o «este lado arriba» acostados` : 'Líquidos y cajas «este lado arriba» de pie', { detalle: costado });
  agregar('altura', !altas.length, altas.length ? 'Pasa la altura máxima' : `Altura dentro del máximo (${palet.alturaMaxTotal} mm)`, { detalle: altas });
  agregar('peso', !pesadas.length, pesadas.length ? 'Pasa el peso máximo de la estiba' : `Peso dentro del máximo${palet.cargaMax ? ` (${palet.cargaMax} kg)` : ''}`, { detalle: pesadas });
  if (cgLiviana.length) agregar('cgLiviana', false, `${cgLiviana.length} estiba(s) liviana(s) (menos de ${Math.round(pesoLiviana)} kg) con el centro algo corrido: no hay riesgo de volcar, pero conviene acomodar`, { critico: false, detalle: cgLiviana });
  agregar('cg', !cgMal.length, cgMal.length ? `${cgMal.length} estiba(s) con el centro de gravedad corrido` : `Centro de gravedad centrado en todas las estibas (máx. ${Math.round(rg.desviacionCGMax * 100)} %)`, { detalle: cgMal });
  agregar('base', !baseArriba.length, baseArriba.length ? `${baseArriba.length} caja(s) BASE quedan arriba (en la ruta se recogen tarde)` : 'Lo pesado (BASE) queda abajo', { critico: false, detalle: baseArriba });
  if (tope) {
    const sobran = pendientes.reduce((t, p) => t + p.cajas, 0);
    agregar('tope', !sobran && r.estibas.length <= tope, sobran ? `No cabe en ${tope} estiba(s): quedan armadas ${nPue} cajas y sobran ${sobran} para otra tarea` : `Todo cabe en máximo ${tope} estiba(s)`, { detalle: pendientes.map((p) => `${p.nombre || p.codigo}: ${p.cajas} caja(s) para otra tarea`) });
  }
  const n = r.estibas.length;
  agregar('estibas', n <= estibasPedidas, n <= estibasPedidas ? `Cabe en ${n} estiba(s), como se pidió` : `Necesita ${n} estibas (se pidieron ${estibasPedidas}): no cabe por altura o peso`, { critico: false });

  const criticas = rev.filter((x) => x.critico && !x.ok);
  return { revisiones: rev, criticas: criticas.length, listo: !criticas.length, correctas: rev.filter((x) => x.ok).length, total: rev.length };
}

// ---------------------------------------------------------------------------------------------
// Arma, revisa y corrige. armarCon(d) es el cálculo de siempre (calcularArmado sin revisión).
// Devuelve el resultado elegido con r.validacion = { revisiones, listo, correcciones, … }.
export function revisarYCorregir(d, armarCon) {
  const palet = d.palet;
  const reglas = { ...REGLAS_POR_DEFECTO, ...(d.reglas || {}) };
  const arts = new Map(d.cajas.map((c) => [c.art.codigo, c.art]));
  const contexto = { cajasPedidas: d.cajas, palet, reglas, estibasPedidas: d.opciones?.estibas === 2 ? 2 : 1 };
  // Tope duro de estibas (el pedido se arma en máximo N estibas; lo que no quepa va en otra tarea)
  const tope = Number(d.opciones?.maxEstibas) > 0 ? Number(d.opciones.maxEstibas) : null;
  const motor = d.motor === 'nuevo' ? 'nuevo' : 'actual';
  const orden = d.opciones?.orden === 'ruta' ? 'ruta' : 'optimo';
  const variante = (m, o, texto) => ({ texto, d: { ...d, motor: m, opciones: { ...(d.opciones || {}), orden: o, evitarSobrecarga: true } } });
  // validar: 'centrar' = mismo motor y mismo orden (para comparar antes / después de reubicar):
  // solo se centra la carga y se revisa, sin cambiar la forma de armar.
  const soloCentrar = d.validar === 'centrar';
  const intentos = [{ texto: null, d }];
  if (soloCentrar) { /* un solo intento */ } else if (motor === 'actual') intentos.push(variante('nuevo', orden, 'Se volvió a armar con el motor que no aplasta (capas + puntos extremos)'));
  else intentos.push(variante('actual', orden, 'Se volvió a armar con el motor actual'));
  if (soloCentrar) { /* nada más */ } else if (orden === 'ruta') {
    intentos.push(variante('nuevo', 'optimo', 'Se armó «pesado primero» porque en el orden de la ruta no quedaba bien (conviene reubicar)'));
    intentos.push(variante('actual', 'optimo', 'Se armó «pesado primero» con el motor actual porque en el orden de la ruta no quedaba bien'));
  } else if (motor === 'actual') intentos.push(variante('actual', 'optimo', 'Se volvió a armar evitando sobrecargas'));

  const preparar = (r, correcciones) => {
    ordenSinHuecos(r);
    if (!soloCentrar && r.estibas.length > contexto.estibasPedidas) {
      const antes = r.estibas.length;
      consolidar(r, d, armarCon, palet, reglas, arts, contexto.estibasPedidas);
      if (r.estibas.length < antes) correcciones.push(`Se juntaron estibas poco llenas: ${antes} → ${r.estibas.length} estibas`);
    }
    for (const [k, e] of r.estibas.entries()) {
      const c = centrarCarga(e, palet, reglas, arts);
      actualizarEstiba(e, palet, reglas, arts);
      if (c.cambio && c.antes > reglas.desviacionCGMax) correcciones.push(`Estiba ${k + 1}: centro de gravedad corregido de ${Math.round(c.antes * 100)} % a ${Math.round(c.despues * 100)} %`);
    }
    // Estibas que siguen corridas: se vuelven a armar solas, con otra forma, y se cambian si quedan bien
    for (const [k, e] of r.estibas.entries()) {
      if (!e.cgFuera || soloCentrar) continue;
      const nueva = rearmarEstiba(e, d, armarCon, palet, reglas, arts);
      if (nueva) { correcciones.push(`Estiba ${k + 1}: se volvió a acomodar para centrar la carga (${Math.round(nueva.antes * 100)} % → ${Math.round(nueva.despues * 100)} %)`); }
    }
    const invalida = () => r.estibas.some((e) => !estibaValida(e, palet, reglas, arts) || sobrecargas(e, reglas, arts));
    if (tope && (r.estibas.length > tope || invalida())) {
      const antes = r.estibas.length;
      ajustarATope(r, d, armarCon, palet, reglas, arts, tope);
      correcciones.push(r.cajasPendientes ? `Máximo ${tope} estiba(s): quedan ${r.estibas.reduce((t, e) => t + e.cajas.length, 0)} cajas armadas y ${r.cajasPendientes} para otra tarea` : `Se reacomodó para que todo quepa en ${r.estibas.length} estiba(s) (antes ${antes})`);
    }
    r.cgFuera = r.estibas.filter((e) => e.cgFuera).length;
    return r;
  };

  let mejor = null;
  let n = 0;
  for (const it of intentos) {
    const correcciones = it.texto ? [it.texto] : [];
    const r = preparar(armarCon(it.d), correcciones);
    n++;
    const v = verificarArmado(r, { ...contexto, cajasPedidas: r.listaColocadas || d.cajas, tope, pendientes: r.pendientes || [] });
    // Cambiar el orden pedido (ruta → pesado primero) solo vale si arregla algo crítico, no por ahorrar estibas.
    const cambiaOrden = (it.d.opciones?.orden === 'ruta' ? 'ruta' : 'optimo') !== orden;
    const extra = Math.max(0, r.estibas.length - contexto.estibasPedidas);
    const puntaje = v.criticas * 1000 + (r.cajasPendientes || 0) * 200 + (cambiaOrden ? 500 : 0) + extra * 10 + r.estibas.reduce((s, e) => s + e.desviacionCG, 0);
    const actual = { r, v, correcciones, puntaje };
    if (!mejor || puntaje < mejor.puntaje - 1e-9) mejor = actual;
    // Se para cuando lo elegido pasa todo y ya usa las estibas pedidas
    if (mejor.v.listo && mejor.r.estibas.length <= contexto.estibasPedidas && !mejor.r.cajasPendientes) break;
  }
  if (mejor.correcciones[0] && intentos.some((it) => it.texto === mejor.correcciones[0]) && mejor.v.listo) {
    const primero = intentos[0];
    if (primero) mejor.correcciones[0] = mejor.correcciones[0].replace(/^Se volvió a armar/, `Se volvió a armar (salían menos estibas o quedaba mejor)`);
  }
  const { r, v, correcciones } = mejor;
  r.validacion = { ...v, correcciones, intentos: n, motorPedido: motor };
  return r;
}

// Vuelve a armar solo las cajas de una estiba (con el otro motor y en «pesado primero») y la cambia
// si queda en UNA estiba, válida y con el centro de gravedad dentro del límite.
function rearmarEstiba(e, d, armarCon, palet, reglas, arts) {
  const antes = centroDeGravedad(e, palet).desv;
  const bolsa = new Map();
  for (const c of d.cajas) { if (!bolsa.has(c.art.codigo)) bolsa.set(c.art.codigo, c); }
  const sub = e.cajas.map((c) => bolsa.get(c.codigo)).filter(Boolean);
  if (sub.length !== e.cajas.length) return null;
  const ordenes = [...e.cajas.map((c) => c.ordenGlobal)].sort((a, b) => a - b);
  let mejor = null;
  for (const [motor, orden, bal] of [['nuevo', 'optimo'], ['actual', 'optimo'], ['nuevo', 'ruta'], ['actual', 'ruta'], ['nuevo', 'optimo', true], ['nuevo', 'ruta', true]]) {
    let r;
    try { r = armarCon({ ...d, cajas: sub, motor, reglas: { ...(d.reglas || {}), balancear: !!bal }, opciones: { ...(d.opciones || {}), estibas: 1, orden, evitarSobrecarga: true } }); } catch { continue; }
    if (r.estibas.length !== 1) continue;
    ordenSinHuecos(r);
    const est = r.estibas[0];
    centrarCarga(est, palet, reglas, arts);
    const { desv } = centroDeGravedad(est, palet);
    if (desv > reglas.desviacionCGMax + TOL || !estibaValida(est, palet, reglas, arts) || sobrecargas(est, reglas, arts)) continue;
    if (!mejor || desv < mejor.desv) mejor = { desv, est };
  }
  if (!mejor) return null;
  const nuevas = mejor.est.cajas.sort((a, b) => a.ordenGlobal - b.ordenGlobal);
  nuevas.forEach((c, i) => { c.ordenGlobal = ordenes[i]; });
  e.cajas = nuevas;
  actualizarEstiba(e, palet, reglas, arts);
  return { antes, despues: e.desviacionCG };
}

// Junta dos estibas poco llenas en una sola, si al volver a armar sus cajas caben en UNA estiba válida
// (con apoyo, sin choques, sin aplastar, nada sobre delicados y centro de gravedad dentro del límite).
function consolidar(r, d, armarCon, palet, reglas, arts, minimo) {
  const bolsa = new Map();
  for (const c of d.cajas) if (!bolsa.has(c.art.codigo)) bolsa.set(c.art.codigo, c);
  const volumen = (e) => e.cajas.reduce((s, c) => s + c.dx * c.dy * c.dz, 0);
  let guarda = 0;
  while (r.estibas.length > minimo && guarda++ < 8) {
    const orden = [...r.estibas.keys()].sort((a, b) => volumen(r.estibas[a]) - volumen(r.estibas[b]));
    let hecho = false;
    for (let a = 0; a < orden.length && !hecho; a++) {
      for (let b = a + 1; b < orden.length && !hecho; b++) {
        const ea = r.estibas[orden[a]], eb = r.estibas[orden[b]];
        const util = palet.largo * palet.ancho * (palet.alturaMaxTotal - palet.altoBase);
        if ((volumen(ea) + volumen(eb)) / util > 0.85) continue;
        const pesoJ = [...ea.cajas, ...eb.cajas].reduce((s, c) => s + (Number(c.peso) || 0), 0);
        if (palet.cargaMax && pesoJ > palet.cargaMax) continue;
        const juntas = [...ea.cajas, ...eb.cajas];
        const sub = juntas.map((c) => bolsa.get(c.codigo)).filter(Boolean);
        if (sub.length !== juntas.length) continue;
        const ordenes = juntas.map((c) => c.ordenGlobal).sort((x, y) => x - y);
        for (const motor of ['nuevo', 'actual']) {
          if (hecho) break;
          for (const ord of ['optimo', 'ruta']) {
            let x;
            try { x = armarCon({ ...d, cajas: sub, motor, opciones: { ...(d.opciones || {}), estibas: 1, orden: ord, evitarSobrecarga: true } }); } catch { continue; }
            if (x.estibas.length !== 1 || x.estibas[0].cajas.length !== sub.length) continue;
            ordenSinHuecos(x);
            const est = x.estibas[0];
            centrarCarga(est, palet, reglas, arts);
            if (centroDeGravedad(est, palet).desv > reglas.desviacionCGMax + TOL || !estibaValida(est, palet, reglas, arts) || sobrecargas(est, reglas, arts)) continue;
            est.cajas.sort((p, q) => p.ordenGlobal - q.ordenGlobal).forEach((c, i) => { c.ordenGlobal = ordenes[i]; });
            actualizarEstiba(est, palet, reglas, arts);
            const nueva = { ...ea, cajas: est.cajas };
            actualizarEstiba(nueva, palet, reglas, arts);
            const quitar = new Set([ea, eb]);
            const pos = Math.min(orden[a], orden[b]);
            const resto = r.estibas.filter((e) => !quitar.has(e));
            resto.splice(Math.min(pos, resto.length), 0, nueva);
            r.estibas = resto;
            r.estibas.forEach((e, i) => { e.numero = i + 1; });
            hecho = true;
            break;
          }
        }
      }
    }
    if (!hecho) break;
  }
  r.estibasExtra = Math.max(0, r.estibas.length - minimo);
  return r;
}

// Cuántas estibas puede usar cada grupo para que el pedido quede en máximo «total» estibas.
// Con alimentos y no alimentos aparte (2 grupos) cada uno va en 1 estiba.
export function topePorGrupo(nGrupos, total = 2) {
  const t = Math.min(2, Math.max(1, Number(total) || 2));
  if (nGrupos <= 1) return { porGrupo: t, alcanza: true };
  return { porGrupo: 1, alcanza: nGrupos <= 2, minimo: nGrupos };
}

// Deja el armado en máximo «tope» estibas: busca el mayor número de cajas (en el orden de recogida)
// que cabe en esas estibas pasando la revisión; lo demás queda como pendiente para otra tarea.
function ajustarATope(r, d, armarCon, palet, reglas, arts, tope) {
  const bolsa = new Map();
  for (const c of d.cajas) { if (!bolsa.has(c.art.codigo)) bolsa.set(c.art.codigo, []); bolsa.get(c.art.codigo).push(c); }
  // Orden de recogida: el del armado completo (orden global de cada caja)
  const usados = new Map();
  const enOrden = r.estibas.flatMap((e) => e.cajas).sort((a, b) => a.ordenGlobal - b.ordenGlobal).map((c) => {
    const k = usados.get(c.codigo) || 0; usados.set(c.codigo, k + 1);
    return bolsa.get(c.codigo)?.[k];
  }).filter(Boolean);
  const ordenPedido = d.opciones?.orden === 'ruta' ? 'ruta' : 'optimo';
  const motorPedido = d.motor === 'nuevo' ? 'nuevo' : 'actual';
  const otro = motorPedido === 'nuevo' ? 'actual' : 'nuevo';
  const variantes = [[motorPedido, ordenPedido], [otro, ordenPedido], ['nuevo', 'optimo'], ['actual', 'optimo'], ['nuevo', ordenPedido, true], ['nuevo', 'optimo', true]]
    .filter((v, i, l) => l.findIndex((w) => w[0] === v[0] && w[1] === v[1] && !!w[2] === !!v[2]) === i);
  const probar = (k) => {
    if (k <= 0) return null;
    let reserva = null; // cabe y está bien armada, pero con el centro de gravedad corrido
    const sub = enOrden.slice(0, k);
    for (const [motor, ord, bal] of variantes) {
      let x;
      try { x = armarCon({ ...d, cajas: sub, motor, reglas: { ...(d.reglas || {}), balancear: !!bal }, opciones: { ...(d.opciones || {}), estibas: Math.min(2, tope), orden: ord, evitarSobrecarga: true } }); } catch { continue; }
      if (x.estibas.length > tope || x.estibas.reduce((t, e) => t + e.cajas.length, 0) !== sub.length) continue;
      ordenSinHuecos(x);
      let ok = true, cgOk = true;
      for (const e of x.estibas) {
        centrarCarga(e, palet, reglas, arts);
        actualizarEstiba(e, palet, reglas, arts);
        if (!estibaValida(e, palet, reglas, arts) || sobrecargas(e, reglas, arts)) { ok = false; break; }
        if (e.cgFuera) cgOk = false;
      }
      if (!ok) continue;
      if (cgOk) return { x, motor, ord };
      if (!reserva) reserva = { x, motor, ord };
    }
    return reserva;
  };
  // Búsqueda binaria del mayor número de cajas (en orden de recogida) que cabe en «tope» estibas
  const base = r.estibas.slice().sort((a, b) => Math.min(...a.cajas.map((c) => c.ordenGlobal)) - Math.min(...b.cajas.map((c) => c.ordenGlobal))).slice(0, tope);
  let lo = 0, hi = enOrden.length - 1, mejor = null;
  const primeroK = Math.min(hi, base.reduce((t, e) => t + e.cajas.length, 0));
  const pk = probar(primeroK);
  if (pk) { mejor = { k: primeroK, ...pk }; lo = primeroK; } else hi = primeroK - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    const pm = probar(mid);
    if (pm) { mejor = { k: mid, ...pm }; lo = mid; } else hi = mid - 1;
  }
  let colocadas, pend;
  if (mejor) {
    r.estibas = mejor.x.estibas;
    colocadas = enOrden.slice(0, mejor.k);
    pend = enOrden.slice(mejor.k);
  } else {
    // Si ninguna prueba pasa, se dejan las primeras «tope» estibas tal como venían
    r.estibas = base;
    const n = base.reduce((t, e) => t + e.cajas.length, 0);
    colocadas = enOrden.slice(0, n);
    pend = enOrden.slice(n);
  }
  r.estibas.forEach((e, i) => { e.numero = i + 1; });
  ordenSinHuecos(r);
  // Relleno: cada caja que sobra se intenta poner en un hueco válido de las estibas que ya están
  if (pend.length) {
    const quedan = [];
    let orden = r.estibas.reduce((m, e) => e.cajas.reduce((mm, c) => Math.max(mm, c.ordenGlobal), m), 0);
    const fallo = new Set(); // artículos que no cupieron (se vuelven a probar solo si se puso algo)
    const t0 = Date.now();
    for (const c of pend) {
      if (fallo.has(c.art.codigo) || Date.now() - t0 > 1500) { quedan.push(c); continue; }
      const puesta = rellenarUna(r, c, palet, reglas, arts);
      if (puesta) { puesta.ordenGlobal = ++orden; colocadas.push(c); fallo.clear(); } else { quedan.push(c); fallo.add(c.art.codigo); }
    }
    pend = quedan;
    for (const e of r.estibas) actualizarEstiba(e, palet, reglas, arts);
  }
  const porCod = new Map();
  for (const c of pend) { const x = porCod.get(c.art.codigo) || { codigo: c.art.codigo, nombre: c.art.nombre, ubicacion: c.ubicacion, cajas: 0 }; x.cajas++; porCod.set(c.art.codigo, x); }
  r.listaColocadas = colocadas;
  r.pendientes = [...porCod.values()];
  r.cajasPendientes = pend.length;
  r.estibasExtra = 0;
  return r;
}

// Busca un hueco para UNA caja en las estibas ya armadas (encima de otras o en el piso libre):
// dentro del palet, sin choques, apoyada, sin aplastar a nadie, nada pesado sobre delicados,
// líquidos y «este lado arriba» de pie, dentro de altura y peso, y el centro de gravedad sin empeorar fuera del límite.
function rellenarUna(r, info, palet, reglas, arts) {
  const art = info.art;
  const H = palet.alturaMaxTotal - palet.altoBase;
  const ors = (art.liquido || art.esteLadoArriba) ? [[art.largo, art.ancho, art.alto], [art.ancho, art.largo, art.alto]]
    : [[art.largo, art.ancho, art.alto], [art.ancho, art.largo, art.alto], [art.largo, art.alto, art.ancho], [art.alto, art.largo, art.ancho], [art.ancho, art.alto, art.largo], [art.alto, art.ancho, art.largo]];
  let mejor = null;
  for (const e of r.estibas) {
    const peso = e.cajas.reduce((t, c) => t + (Number(c.peso) || 0), 0);
    if (palet.cargaMax && peso + art.peso > palet.cargaMax) continue;
    const zs = [...new Set([0, ...e.cajas.map((c) => c.z + c.dz)])].sort((a, b) => a - b);
    for (const z of zs) {
      if (mejor && z > mejor.z) break;
      // Posiciones candidatas: bordes de las cajas sobre las que se apoyaría (o de todas, en el piso)
      const base = z === 0 ? e.cajas.filter((c) => c.z === 0) : e.cajas.filter((c) => Math.abs(c.z + c.dz - z) <= TOL);
      if (z > 0 && !base.length) continue;
      const xs = [...new Set([0, palet.largo, ...base.flatMap((c) => [c.x, c.x + c.dx])])];
      const ys = [...new Set([0, palet.ancho, ...base.flatMap((c) => [c.y, c.y + c.dy])])];
      const cercanas = e.cajas.filter((c) => c.z + c.dz > z + TOL && c.z < z + 2000);
      for (const [dx, dy, dz] of ors) {
        if (z + dz > H) continue;
        const xsC = [...new Set(xs.flatMap((x) => [x, x - dx]))].filter((x) => x >= 0 && x + dx <= palet.largo);
        const ysC = [...new Set(ys.flatMap((y) => [y, y - dy]))].filter((y) => y >= 0 && y + dy <= palet.ancho);
        for (const x of xsC) for (const y of ysC) {
          // choques
          let choca = false;
          for (const c of cercanas) {
            if (x < c.x + c.dx - TOL && c.x < x + dx - TOL && y < c.y + c.dy - TOL && c.y < y + dy - TOL && z < c.z + c.dz - TOL && c.z < z + dz - TOL) { choca = true; break; }
          }
          if (choca) continue;
          // apoyo
          let area = 0, sobreDelicado = false;
          if (z > 0) {
            for (const c of e.cajas) {
              if (Math.abs(c.z + c.dz - z) > TOL) continue;
              const ox = Math.min(x + dx, c.x + c.dx) - Math.max(x, c.x), oy = Math.min(y + dy, c.y + c.dy) - Math.max(y, c.y);
              if (ox > TOL && oy > TOL) { area += ox * oy; if (c.delicado) sobreDelicado = true; }
            }
            if (area / (dx * dy) < reglas.soporteMinimo - TOL) continue;
            if (sobreDelicado && !art.delicado) continue;
          }
          const nueva = { codigo: art.codigo, nombre: art.nombre, x, y, z, dx, dy, dz, peso: art.peso, delicado: !!art.delicado, liquido: !!art.liquido, bulto: art.empaque === 'BULTO', clase: info.clase || null, ubicacion: info.ubicacion || '', secuencia: info.secuencia || 0, ordenGlobal: 0 };
          e.cajas.push(nueva);
          const okCarga = !sobrecargas(e, reglas, arts);
          const { desv } = centroDeGravedad(e, palet);
          e.cajas.pop();
          if (!okCarga) continue;
          const antes = centroDeGravedad(e, palet).desv;
          if (desv > reglas.desviacionCGMax + TOL && desv > antes + TOL) continue;
          const puntaje = z * 1e6 + desv * 1e5 + y + x / 1e3;
          if (!mejor || puntaje < mejor.puntaje) mejor = { e, caja: nueva, z, puntaje };
        }
      }
    }
  }
  if (!mejor) return null;
  mejor.e.cajas.push(mejor.caja);
  return mejor.caja;
}

