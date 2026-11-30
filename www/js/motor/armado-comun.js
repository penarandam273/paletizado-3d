// Cálculo de un armado con el motor elegido, en el formato que usa la vista 3D «Armar a pedido».
//  - 'actual' (predeterminado): el motor de siempre (armarEnSecuencia), sin ningún cambio.
//  - 'nuevo': capas + puntos extremos (armado.js), opción adicional que evita aplastar cajas.
// Se usa dentro del Web Worker y, si el equipo no tiene Workers, en la pantalla por partes.

import { armarEnSecuencia } from './secuencia.js';
import { armarPasos } from './armado.js';
import { revisarYCorregir } from './validacion.js';

const RANGO_CLASE = { BASE: 0, MEDIO: 1, TOPE: 2 };
const SEP = '␟';

// Mismo orden que usa «Armar palets» con «Pesado primero».
export function ordenPesoPrimero(cajas) {
  return [...cajas].sort((a, b) => (Number(a.art.delicado) - Number(b.art.delicado))
    || ((RANGO_CLASE[a.clase] ?? 1) - (RANGO_CLASE[b.clase] ?? 1))
    || ((b.ia ?? 0) - (a.ia ?? 0))
    || (b.art.peso - a.art.peso)
    || ((b.art.largo * b.art.ancho) - (a.art.largo * a.art.ancho))
    || String(a.art.codigo).localeCompare(String(b.art.codigo)));
}

// Completa cada estiba con lo que muestra el panel: clase y nivel de cada caja, conteo por clase.
function completar(estibas) {
  for (const e of estibas) {
    const alto = e.cajas.reduce((m, c) => Math.max(m, c.z + c.dz), 0);
    const clases = { BASE: 0, MEDIO: 0, TOPE: 0, SIN: 0 };
    for (const c of e.cajas) {
      const centro = c.z + c.dz / 2;
      c.nivelAltura = c.nivelAltura || (alto > 0 ? (centro < alto / 3 ? 'abajo' : centro < (2 * alto) / 3 ? 'medio' : 'arriba') : 'abajo');
      clases[c.clase || 'SIN'] = (clases[c.clase || 'SIN'] || 0) + 1;
    }
    e.clases = clases;
  }
  return estibas;
}

// Advertencias legibles para el panel.
export function advertencias(r) {
  const a = [];
  if (r.noCaben?.length) a.push(`${r.noCaben.length} cajas no caben en la estiba (revisa sus medidas o su peso).`);
  if (r.sobrecarga?.length) a.push(`${r.sobrecarga.length} cajas quedan con más peso encima del que aguantan.`);
  if (r.sobreDelicado) a.push(`${r.sobreDelicado} cajas quedan encima de un delicado.`);
  if (r.estibasExtra) a.push(`Hicieron falta ${r.estibasExtra} estibas más de las pedidas.`);
  const cg = r.estibas.filter((e) => e.cgFuera).length;
  if (cg) a.push(`${cg} estibas con el centro de gravedad corrido: muévelas con cuidado.`);
  const baseArriba = r.estibas.reduce((s, e) => s + e.cajas.filter((c) => c.clase === 'BASE' && c.nivelAltura === 'arriba').length, 0);
  if (baseArriba) a.push(`${baseArriba} cajas de BASE quedan arriba (en la ruta las recogen tarde).`);
  if (r.recortado) a.push('El cálculo tardó demasiado y se cortó: se muestran las cajas que alcanzó a armar.');
  return a;
}

// Motor actual sin tocarlo: se marca cada caja con su número de llegada para saber el orden real.
function conMotorActual(d) {
  const { palet, reglas = {}, opciones = {} } = d;
  const ordenadas = opciones.orden === 'ruta'
    ? [...d.cajas].sort((a, b) => (a.secuencia || 0) - (b.secuencia || 0))
    : ordenPesoPrimero(d.cajas);
  const marcadas = ordenadas.map((c, i) => ({ ...c, ubicacion: `${i}${SEP}${c.ubicacion || ''}` }));
  const t0 = Date.now();
  const r = armarEnSecuencia(marcadas, palet, reglas, opciones.estibas === 2 ? 2 : 1);
  const limpiar = (txt) => String(txt).replace(new RegExp(`\\d+${SEP}`, 'g'), '');
  for (const e of r.estibas) {
    for (const c of e.cajas) {
      const [i, ubic] = String(c.ubicacion).split(SEP);
      const info = ordenadas[Number(i)];
      c.ordenGlobal = Number(i) + 1;
      c.ubicacion = ubic || '';
      c.clase = info?.clase || null; c.ia = info?.ia ?? null; c.secuencia = info?.secuencia || 0;
    }
  }
  return {
    metodo: opciones.orden === 'ruta' ? 'motor actual · orden de la ruta' : 'motor actual · pesado primero',
    estibas: completar(r.estibas),
    totalCajas: d.cajas.length,
    colocadas: r.estibas.reduce((s, e) => s + e.totalCajas, 0),
    estibasExtra: r.estibasExtra,
    inversiones: r.inversiones,
    sobrecarga: r.sobrecarga.map(limpiar),
    sobreDelicado: r.sobreDelicado,
    noCaben: r.noCaben.map(limpiar),
    recortado: false,
    ms: Date.now() - t0,
  };
}

// Cálculo crudo con el motor elegido (sin revisión previa).
function calcularCrudo(d, alAvance = () => {}) {
  if (d.motor !== 'nuevo') {
    alAvance({ hechas: 0, total: d.cajas.length });
    const r = conMotorActual(d);
    r.advertencias = advertencias(r);
    return r;
  }
  const g = armarPasos(d);
  let paso = g.next();
  while (!paso.done) { alAvance(paso.value); paso = g.next(); }
  const r = paso.value;
  r.estibas = completar(r.estibas);
  r.advertencias = advertencias(r);
  return r;
}

// Revisión previa: el resultado se revisa de nuevo desde cero, se corrige (centro de gravedad,
// sobrecarga…) y si algo crítico sigue mal se prueba otra forma de armar. d.validar === false la apaga.
function conRevision(d, primero) {
  if (d.validar === false) return primero;
  const r = revisarYCorregir(d, (dd) => (dd === d ? primero : calcularCrudo(dd)));
  r.estibas = completar(r.estibas);
  r.advertencias = r.validacion.revisiones.filter((x) => !x.ok).map((x) => x.texto);
  if (r.recortado) r.advertencias.push('El cálculo tardó demasiado y se cortó: se muestran las cajas que alcanzó a armar.');
  return r;
}

// Cálculo de una vez (dentro del Worker). alAvance({ hechas, total }) se llama cada lote.
export function calcularArmado(d, alAvance = () => {}) {
  if (!d?.cajas?.length) throw new Error('No hay cajas para armar.');
  return conRevision(d, calcularCrudo(d, alAvance));
}

// Mismo cálculo en la pantalla, cediendo el turno entre lotes (equipos sin Web Worker).
export async function calcularArmadoPorPartes(d, alAvance = () => {}, senal = null) {
  if (!d?.cajas?.length) throw new Error('No hay cajas para armar.');
  const ceder = () => new Promise((ok) => setTimeout(ok, 0));
  let primero;
  if (d.motor !== 'nuevo') {
    alAvance({ hechas: 0, total: d.cajas.length });
    await ceder();
    primero = calcularCrudo(d);
  } else {
    const g = armarPasos({ ...d, opciones: { ...(d.opciones || {}), lote: Math.min(20, d.opciones?.lote || 20) } });
    let paso = g.next();
    while (!paso.done) {
      if (senal?.aborted) throw new DOMException('Cancelado', 'AbortError');
      alAvance(paso.value);
      await ceder();
      paso = g.next();
    }
    primero = paso.value;
    primero.estibas = completar(primero.estibas);
    primero.advertencias = advertencias(primero);
  }
  await ceder();
  if (senal?.aborted) throw new DOMException('Cancelado', 'AbortError');
  return conRevision(d, primero);
}
