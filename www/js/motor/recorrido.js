// Pedidos de prueba, recorrido de picking y reubicación para «Armar a pedido en 3D».
// Módulo NUEVO: no cambia el motor de siempre ni la pestaña Reubicación; solo los reutiliza.
// Funciones puras (sin pantalla): las usan la tarjeta del armado, las pruebas y el agente.
//
//  - pedidoDePrueba(info, opciones)        → arma un pedido realista con artículos ya medidos.
//  - recorridoDePedido(lineas, info)       → paradas en el orden en que el operador recorre el CEDI.
//  - reubicarParaPedido(lineas, posiciones)→ propuesta de reubicación de los pasillos que toca el pedido.
//  - compararArmados(antes, despues)       → cifras antes / después (inversiones, sobrepeso, rearmes…).
//
// info: Map codigo → { art, ia, clase, seccion, secuencia, ubicacion, pasillo?, modulo?, posicion? }
// posiciones: las de la app ({ fila, art, ia, clase, lineas, faltan }).

import { ZONAS } from '../datos/layout.js';
import { proponerReubicacion } from './reubicacion.js';

const ORDEN_ZONA = new Map(ZONAS.map((z, i) => [z.zona, i]));
const ORDEN_PASILLO = new Map(ZONAS.flatMap((z) => z.pasillos.map((p, i) => [p, i])));
const RANGO = { BASE: 0, MEDIO: 1, TOPE: 2 };
const RE_UBIC = /^(.+)-(\d{3})([xyz][1-3])([AB])?$/;

// Pasillo, módulo y posición a partir del código de ubicación (05-004x1, LA52-001x2A…).
export function partesUbicacion(codigo) {
  const m = RE_UBIC.exec(String(codigo || '').trim());
  return m ? { pasillo: m[1], modulo: m[2], posicion: m[3] + (m[4] || '') } : { pasillo: '', modulo: '', posicion: '' };
}

// Generador de números al azar con semilla (el mismo pedido sale igual con la misma semilla).
function azarCon(semilla) {
  let s = (Math.abs(Math.floor(semilla)) % 2147483646) + 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// Secciones que tienen artículos medidos, con cuántos.
export function seccionesConArticulos(info) {
  const m = new Map();
  for (const d of info.values()) m.set(d.seccion || 'Sin sección', (m.get(d.seccion || 'Sin sección') || 0) + 1);
  return [...m].sort((a, b) => (ORDEN_ZONA.get(a[0]) ?? 99) - (ORDEN_ZONA.get(b[0]) ?? 99)).map(([seccion, articulos]) => ({ seccion, articulos }));
}

// Pedido de prueba realista con artículos ya medidos.
// opciones: { cajas (5-200), seccion ('' = todas), semilla, lineas (opcional) }
// Como en las tiendas: pocas líneas en pedidos chicos, más líneas en pedidos grandes; los artículos
// que más rotan (más líneas en los pedidos reales) salen más seguido; cada línea lleva 1 o más cajas.
export function pedidoDePrueba(info, { cajas = 40, seccion = '', pasillo = '', semilla = Date.now(), lineas = null } = {}) {
  const total = Math.max(5, Math.min(200, Math.round(Number(cajas) || 40)));
  const azar = azarCon(semilla);
  const candidatos = [...info.entries()]
    .filter(([, d]) => d.art && d.art.largo && d.art.ancho && d.art.alto && d.art.peso && (!seccion || d.seccion === seccion) && (!pasillo || datosUbicacion(d).pasillo === pasillo))
    .map(([codigo, d]) => ({ codigo, d, peso: 1 + Math.min(5, d.lineas || 0) }));
  if (!candidatos.length) return { lineas: [], total: 0, aviso: pasillo ? `No hay artículos medidos en el pasillo ${pasillo}.` : seccion ? `No hay artículos medidos en ${seccion}.` : 'Todavía no hay artículos medidos.' };
  const nLineas = Math.max(1, Math.min(candidatos.length, total, lineas || Math.round(2 + Math.sqrt(total) * 1.4)));
  // Elegir artículos sin repetir, con más probabilidad para los que más rotan
  const elegidos = [];
  const bolsa = [...candidatos];
  while (elegidos.length < nLineas && bolsa.length) {
    const suma = bolsa.reduce((s, c) => s + c.peso, 0);
    let r = azar() * suma, i = 0;
    while (i < bolsa.length - 1 && r > bolsa[i].peso) { r -= bolsa[i].peso; i++; }
    elegidos.push(bolsa.splice(i, 1)[0]);
  }
  // Repartir las cajas: cada línea al menos 1; el resto en proporción a un peso al azar
  const pesos = elegidos.map(() => 0.3 + azar() ** 1.6 * 3);
  const sumaP = pesos.reduce((s, p) => s + p, 0);
  const cant = elegidos.map((_, i) => 1 + Math.floor(((total - elegidos.length) * pesos[i]) / sumaP));
  let falta = total - cant.reduce((s, c) => s + c, 0);
  for (let i = 0; falta > 0; i = (i + 1) % cant.length, falta--) cant[i]++;
  return {
    lineas: elegidos.map((c, i) => ({ codigo: c.codigo, cajas: cant[i], nombre: c.d.art.nombre })),
    total,
    aviso: elegidos.length < nLineas ? 'Hay pocos artículos medidos: el pedido tiene menos líneas de lo normal.' : '',
  };
}

function datosUbicacion(d) {
  const p = partesUbicacion(d.ubicacion);
  return { pasillo: d.pasillo || p.pasillo, modulo: d.modulo || p.modulo, posicion: d.posicion || p.posicion };
}

// Recorrido de picking: una parada por artículo, en el orden de la ruta del CEDI ATS R10
// (zona → pasillo en orden → secuencia de la ruta: 001x1, 001x2, 002x1…).
export function recorridoDePedido(lineas, info) {
  const paradas = [];
  const sinUbicacion = [];
  for (const l of lineas) {
    const d = info.get(l.codigo);
    if (!d) { sinUbicacion.push(l.codigo); continue; }
    const u = datosUbicacion(d);
    paradas.push({
      codigo: l.codigo, articulo: d.art?.nombre || l.codigo, cajas: Math.round(l.cajas) || 0, clase: d.clase || null,
      seccion: d.seccion || '', ubicacion: d.ubicacion || '', pasillo: u.pasillo, modulo: u.modulo, posicion: u.posicion,
      secuencia: Number(d.secuencia) || 0, peso: d.art?.peso || 0, bulto: d.art?.empaque === 'BULTO', liquido: !!d.art?.liquido, delicado: !!d.art?.delicado,
    });
  }
  paradas.sort((a, b) => (ORDEN_ZONA.get(a.seccion) ?? 99) - (ORDEN_ZONA.get(b.seccion) ?? 99)
    || (ORDEN_PASILLO.get(a.pasillo) ?? 99) - (ORDEN_PASILLO.get(b.pasillo) ?? 99)
    || a.secuencia - b.secuencia || a.ubicacion.localeCompare(b.ubicacion));
  paradas.forEach((p, i) => { p.orden = i + 1; });
  // Pasillos en el orden en que se visitan, con sus paradas
  const pasillos = [];
  for (const p of paradas) {
    let g = pasillos[pasillos.length - 1];
    if (!g || g.pasillo !== p.pasillo || g.seccion !== p.seccion) { g = { seccion: p.seccion, pasillo: p.pasillo, paradas: [] }; pasillos.push(g); }
    g.paradas.push(p);
  }
  // Inversiones de la ruta: una caja de una clase más liviana se recoge antes que una más pesada
  // (en pick-to-pallet lo primero queda abajo, así que eso obliga a rearmar).
  let inversiones = 0;
  let peorAntes = -1;
  for (const p of paradas) {
    const r = RANGO[p.clase];
    if (r === undefined) continue;
    if (peorAntes > r) inversiones++;
    peorAntes = Math.max(peorAntes, r);
  }
  const avisos = [];
  const primeraFragil = paradas.findIndex((p) => p.delicado);
  const ultimaPesada = paradas.reduce((k, p, i) => (p.clase === 'BASE' || p.bulto ? i : k), -1);
  if (primeraFragil >= 0 && ultimaPesada > primeraFragil) avisos.push(`Se recoge un delicado (${paradas[primeraFragil].articulo}) antes que artículos de BASE: habrá que rearmar.`);
  return { paradas, pasillos, inversiones, sinUbicacion, avisos, cajas: paradas.reduce((s, p) => s + p.cajas, 0) };
}

// Propuesta de reubicación SOLO de los pasillos que toca el pedido (BASE al inicio del pasillo, TOPE al final),
// usando el motor de reubicación de siempre. Devuelve la propuesta y un «info» nuevo con la ruta propuesta.
export function reubicarParaPedido(lineas, info, posiciones) {
  const codigos = new Set(lineas.map((l) => l.codigo));
  const pasillos = new Set();
  for (const c of codigos) { const d = info.get(c); if (d) pasillos.add(datosUbicacion(d).pasillo); }
  const usables = posiciones.filter((p) => !(p.faltan && p.faltan.length) && p.clase && pasillos.has(p.fila.PASILLO));
  if (!usables.length) return { propuesta: null, info, pasillos: [...pasillos], movimientos: [] };
  const propuesta = proponerReubicacion(usables);
  const nuevo = new Map(info);
  for (const [codUbic, p] of propuesta.nuevoMapa) {
    const d = nuevo.get(p.art.codigo);
    if (!d) continue;
    const destino = usables.find((x) => x.fila.CODIGO === codUbic)?.fila;
    const u = partesUbicacion(codUbic);
    nuevo.set(p.art.codigo, { ...d, ubicacion: codUbic, pasillo: u.pasillo, modulo: u.modulo, posicion: u.posicion,
      secuencia: Number(destino?.SECUENCIA_RUTA) || d.secuencia });
  }
  // Solo interesan los movimientos de los artículos del pedido (y los que les hacen campo)
  const movimientos = propuesta.movimientos.filter((m) => codigos.has(m.codigoArticulo) || pasillos.has(m.pasillo));
  return { propuesta, info: nuevo, pasillos: [...pasillos], movimientos };
}

// Cifras de un armado (resultado de calcularArmado) para comparar antes / después.
export function cifrasArmado(r) {
  const estibas = r?.estibas || [];
  const baseArriba = estibas.reduce((s, e) => s + e.cajas.filter((c) => c.clase === 'BASE' && c.nivelAltura === 'arriba').length, 0);
  const sinRearme = estibas.filter((e) => !e.cajas.some((c) => c.sobrecargada) && !e.cajas.some((c) => c.clase === 'BASE' && c.nivelAltura === 'arriba')).length;
  return {
    estibas: estibas.length,
    inversiones: r?.inversiones || 0,
    sobrecarga: (r?.sobrecarga || []).length,
    sobreDelicado: r?.sobreDelicado || 0,
    baseArriba,
    sinRearme,
    pctSinRearme: estibas.length ? Math.round((sinRearme / estibas.length) * 100) : 0,
  };
}

export function compararArmados(antes, despues) {
  const a = cifrasArmado(antes), d = cifrasArmado(despues);
  const filas = [
    ['Estibas', 'estibas', 'menos'],
    ['Inversiones (algo liviano recogido antes que algo pesado)', 'inversiones', 'menos'],
    ['Cajas con más peso encima del que aguantan', 'sobrecarga', 'menos'],
    ['Cajas encima de un delicado', 'sobreDelicado', 'menos'],
    ['Cajas de BASE que quedan arriba', 'baseArriba', 'menos'],
    ['Estibas que se arman sin rearmar (%)', 'pctSinRearme', 'mas'],
  ].map(([texto, k, meta]) => ({ texto, clave: k, antes: a[k], despues: d[k], mejora: meta === 'menos' ? d[k] < a[k] : d[k] > a[k], igual: d[k] === a[k] }));
  // Una estiba más puede ser el precio de no aplastar: antes se apilaba lo pesado sobre delicados o cajas
  // que no aguantaban. Eso no es «peor»: se marca como compensado y se explica.
  const est = filas.find((f) => f.clave === 'estibas');
  const danoAntes = a.sobrecarga + a.sobreDelicado, danoDespues = d.sobrecarga + d.sobreDelicado;
  let nota = '';
  if (est.despues > est.antes && danoDespues < danoAntes) {
    est.compensa = true;
    nota = `Sale ${est.despues - est.antes === 1 ? 'una estiba más' : `${est.despues - est.antes} estibas más`} porque ya no se pone peso encima de cajas delicadas o que no lo aguantan (antes ${danoAntes} cajas quedaban aplastadas; ahora ${danoDespues}).`;
  }
  return { antes: a, despues: d, filas, nota };
}

// ---------------- Formato de «Pedidos» (el mismo que usa el agente) ----------------
// Los pedidos de prueba se guardan en «Pedidos» con número PRUEBA-MMDDHHMM, como los que crea el agente.
export const PREFIJO_PRUEBA = 'PRUEBA-';
export const esPedidoPrueba = (id) => String(id || '').startsWith(PREFIJO_PRUEBA);
export function idPedidoPrueba(fecha = new Date()) {
  return `${PREFIJO_PRUEBA}${fecha.toISOString().slice(5, 16).replace(/[-T:]/g, '')}${String(fecha.getSeconds()).padStart(2, '0')}`;
}
// lineas [{ codigo, cajas }] → filas de «Pedidos» (PEDIDO, TIENDA, FECHA, CODIGO_ARTICULO, ARTICULO, CAJAS, ESTIBAS_TAREA)
export function filasPedido(lineas, info, { id = idPedidoPrueba(), estibas = 1, tienda = 'Tienda de prueba', fecha = new Date().toISOString().slice(0, 10) } = {}) {
  return lineas.filter((l) => l.cajas > 0).map((l) => ({ PEDIDO: id, TIENDA: tienda, FECHA: fecha, CODIGO_ARTICULO: l.codigo,
    ARTICULO: info.get(l.codigo)?.art?.nombre || l.nombre || l.codigo, CAJAS: Math.round(l.cajas), ESTIBAS_TAREA: estibas === 2 ? 2 : 1 }));
}
// filas de «Pedidos» de un pedido → lineas [{ codigo, cajas }] con los artículos medidos (ignora ceros a la izquierda)
export function lineasDeFilas(filas, info) {
  const limpio = (c) => String(c ?? '').trim().replace(/^0+/, '');
  const porLimpio = new Map([...info.keys()].map((k) => [limpio(k), k]));
  const suma = new Map(); const sin = [];
  for (const f of filas) {
    const cod = porLimpio.get(limpio(f.CODIGO_ARTICULO));
    if (!cod) { sin.push(String(f.CODIGO_ARTICULO ?? '')); continue; }
    suma.set(cod, (suma.get(cod) || 0) + (Math.round(Number(f.CAJAS)) || 0));
  }
  return { lineas: [...suma].map(([codigo, cajas]) => ({ codigo, cajas })), sinArticulo: sin };
}
// Paradas en la forma que usa el agente (agente-tareas.js: codigo = ubicación, ruta = secuencia).
export function paradasParaAgente(rec) {
  return rec.paradas.map((p) => ({ codigo: p.ubicacion, seccion: p.seccion, pasillo: p.pasillo, ruta: p.secuencia, articulo: p.articulo, cajas: p.cajas, clase: p.clase || '',
    orden: p.orden, modulo: p.modulo, posicion: p.posicion, codigoArticulo: p.codigo }));
}
