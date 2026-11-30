// Pruebas de pedidos de prueba, recorrido de picking y reubicación para «Armar a pedido».  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pedidoDePrueba, recorridoDePedido, reubicarParaPedido, compararArmados, seccionesConArticulos, partesUbicacion, filasPedido, lineasDeFilas, paradasParaAgente, idPedidoPrueba, esPedidoPrueba } from '../www/js/motor/recorrido.js';
import { cajasDePedido } from '../www/js/motor/armado.js';
import { calcularArmado } from '../www/js/motor/armado-comun.js';
import { calcularIndices } from '../www/js/motor/indice.js';
import { articuloDesdeFila } from '../www/js/motor/articulo.js';
import { generarLayout, mezclar } from '../www/js/datos/layout.js';
import { grupoDeZona } from '../www/js/motor/simulacion.js';

const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 25, cargaMax: 1000, alturaMaxTotal: 1800, voladizoMax: 0 };
const REGLAS = { soporteMinimo: 0.7, desviacionCGMax: 0.1, holgura: 0, delicadoCajasEncima: 2 };

// Mismo cálculo de posiciones e «info» que hace la app (app.js: recalcular e infoArticulos).
function cargar() {
  const [cab, ...filas] = readFileSync(new URL('./datos/ubicaciones-cedi.csv', import.meta.url), 'utf8').trim().split(/\r?\n/);
  const col = cab.split(';');
  const importadas = filas.map((l) => Object.fromEntries(l.split(';').map((v, i) => [col[i], v])));
  const todas = mezclar(generarLayout(), importadas);
  const ocupadas = todas.filter((f) => f.CODIGO_ARTICULO);
  const posiciones = ocupadas.map((fila) => { const { articulo, faltan } = articuloDesdeFila(fila); return { fila, art: articulo, faltan, lineas: 0 }; });
  const unicos = new Map();
  for (const p of posiciones) if (!p.faltan.length && !unicos.has(p.art.codigo)) unicos.set(p.art.codigo, p.art);
  const ind = calcularIndices([...unicos.values()]);
  for (const p of posiciones) { const ix = ind.get(p.art.codigo); p.ia = ix ? ix.ia : null; p.clase = ix ? ix.clase : null; }
  const info = new Map();
  for (const p of posiciones) {
    if (p.faltan.length || info.has(p.art.codigo)) continue;
    info.set(p.art.codigo, { art: p.art, ia: p.ia, clase: p.clase, seccion: p.fila.SECCION, secuencia: Number(p.fila.SECUENCIA_RUTA) || 0, ubicacion: p.fila.CODIGO, lineas: p.lineas });
  }
  return { posiciones, info };
}
const { posiciones, info } = cargar();

test('pedido de prueba: total exacto, solo artículos medidos, mismo pedido con la misma semilla', () => {
  for (const cajas of [5, 37, 80, 200]) {
    const p = pedidoDePrueba(info, { cajas, semilla: 7 });
    assert.equal(p.lineas.reduce((s, l) => s + l.cajas, 0), cajas, `total ${cajas}`);
    assert.ok(p.lineas.every((l) => info.has(l.codigo) && l.cajas >= 1));
    assert.equal(new Set(p.lineas.map((l) => l.codigo)).size, p.lineas.length, 'sin artículos repetidos');
  }
  assert.deepEqual(pedidoDePrueba(info, { cajas: 60, semilla: 42 }), pedidoDePrueba(info, { cajas: 60, semilla: 42 }));
  assert.equal(pedidoDePrueba(info, { cajas: 3 }).total, 5, 'mínimo 5 cajas');
  assert.equal(pedidoDePrueba(info, { cajas: 900 }).total, 200, 'máximo 200 cajas');
});

test('pedido de prueba por sección: solo artículos de esa sección; sección vacía avisa', () => {
  const secs = seccionesConArticulos(info).map((s) => s.seccion);
  assert.ok(secs.includes('Seco alimentos') && secs.includes('Seco no alimentos'));
  const p = pedidoDePrueba(info, { cajas: 50, seccion: 'Seco no alimentos', semilla: 3 });
  assert.ok(p.lineas.length && p.lineas.every((l) => info.get(l.codigo).seccion === 'Seco no alimentos'));
  const v = pedidoDePrueba(info, { cajas: 50, seccion: 'Congelado' });
  assert.equal(v.lineas.length, 0); assert.match(v.aviso, /No hay artículos medidos en Congelado/);
});

test('recorrido: orden de la ruta del CEDI (zona, pasillo, 001x1, 001x2, 002x1…)', () => {
  assert.deepEqual(partesUbicacion('LA52-004x2A'), { pasillo: 'LA52', modulo: '004', posicion: 'x2A' });
  const lineas = [...info.keys()].map((codigo) => ({ codigo, cajas: 2 }));
  const r = recorridoDePedido(lineas, info);
  assert.equal(r.paradas.length, lineas.length);
  // Seco no alimentos (pasillo 05) va antes que Seco alimentos (12), como en ZONAS
  const iNoAl = r.paradas.findIndex((p) => p.seccion === 'Seco no alimentos');
  const iAl = r.paradas.findIndex((p) => p.seccion === 'Seco alimentos');
  assert.ok(iNoAl < iAl);
  for (let i = 1; i < r.paradas.length; i++) {
    const a = r.paradas[i - 1], b = r.paradas[i];
    if (a.pasillo === b.pasillo) assert.ok(a.secuencia <= b.secuencia, `${a.ubicacion} antes que ${b.ubicacion}`);
  }
  // dentro del módulo: x1 antes que x2
  const mod = r.paradas.filter((p) => p.pasillo === '12' && p.modulo === '001');
  if (mod.length === 2) assert.deepEqual(mod.map((p) => p.posicion), ['x1', 'x2']);
  assert.equal(r.pasillos.map((g) => g.pasillo).join(','), '05,12');
});

test('reubicación del pedido: BASE al inicio del pasillo y menos inversiones en la ruta', () => {
  const lineas = [...info.keys()].map((codigo) => ({ codigo, cajas: 3 }));
  const antes = recorridoDePedido(lineas, info);
  const re = reubicarParaPedido(lineas, info, posiciones);
  assert.ok(re.propuesta, 'hay propuesta');
  assert.deepEqual(re.pasillos.sort(), ['05', '12']);
  const despues = recorridoDePedido(lineas, re.info);
  assert.ok(despues.inversiones <= antes.inversiones, `inversiones ${antes.inversiones} → ${despues.inversiones}`);
  // En cada pasillo, después de reubicar: ninguna parada de BASE va después de una de TOPE
  for (const g of despues.pasillos) {
    const clases = g.paradas.map((p) => p.clase);
    const ultBase = clases.lastIndexOf('BASE'), primTope = clases.indexOf('TOPE');
    if (ultBase >= 0 && primTope >= 0) assert.ok(ultBase < primTope, `pasillo ${g.pasillo}: ${clases.join(',')}`);
  }
  // No se inventan artículos ni se pierden: los mismos códigos, todos con ubicación del mismo pasillo
  for (const [c, d] of re.info) assert.equal(partesUbicacion(d.ubicacion).pasillo, partesUbicacion(info.get(c).ubicacion).pasillo);
});

test('antes / después en 3D: armando en orden de la ruta, la reubicación no empeora y reduce rearmes', () => {
  const lineas = [...info.keys()].map((codigo, i) => ({ codigo, cajas: 4 + (i % 3) }));
  const armarCon = (inf) => {
    const { grupos } = cajasDePedido(lineas, inf, { separar: true, grupoDe: grupoDeZona });
    return [...grupos.values()].map((cajas) => calcularArmado({ cajas, palet: PALET, reglas: REGLAS, motor: 'actual', validar: 'centrar', opciones: { estibas: 2, orden: 'ruta' } }));
  };
  const re = reubicarParaPedido(lineas, info, posiciones);
  const a = armarCon(info), d = armarCon(re.info);
  let mejor = 0, peor = 0;
  for (let i = 0; i < a.length; i++) {
    const c = compararArmados(a[i], d[i]);
    const inv = c.filas.find((f) => f.clave === 'inversiones');
    if (inv.despues < inv.antes) mejor++;
    if (inv.despues > inv.antes) peor++;
    assert.equal(c.filas.length, 6);
  }
  assert.equal(peor, 0, 'la reubicación no debe aumentar las inversiones');
  assert.ok(mejor >= 1, 'al menos un grupo mejora');
});

test('60 pedidos de prueba al azar: la reubicación nunca empeora; si sale una estiba más es por no aplastar', () => {
  const R = { soporteMinimo: 0.7, desviacionCGMax: 0.1, delicadoCajasEncima: 2 };
  let compensadas = 0;
  for (let sem = 1; sem <= 60; sem++) {
    const pd = pedidoDePrueba(info, { cajas: 80, seccion: 'Seco alimentos', semilla: sem });
    const re = reubicarParaPedido(pd.lineas, info, posiciones);
    const ar = (inf) => [...cajasDePedido(pd.lineas, inf, { grupoDe: grupoDeZona }).grupos.values()]
      .map((cajas) => calcularArmado({ cajas, palet: PALET, reglas: R, motor: 'actual', validar: 'centrar', opciones: { estibas: 2, orden: 'ruta' } }));
    const A = ar(info), D = ar(re.info);
    A.forEach((x, i) => {
      const c = compararArmados(x, D[i]);
      for (const f of c.filas) {
        if (f.igual || f.mejora) continue;
        assert.ok(f.compensa, `semilla ${sem}: empeora ${f.clave} ${f.antes} → ${f.despues}`);
        compensadas++;
      }
    });
  }
  assert.ok(compensadas < 60);
});

test('armado a pedido de un pedido de prueba en 1 y en 2 estibas (bultos y líquidos abajo, delicados arriba)', () => {
  const p = pedidoDePrueba(info, { cajas: 120, semilla: 11 });
  const { grupos, faltantes } = cajasDePedido(p.lineas, info, { separar: false });
  assert.equal(faltantes.length, 0);
  const cajas = grupos.get('Pedido');
  for (const est of [1, 2]) {
    const r = calcularArmado({ cajas, palet: PALET, reglas: REGLAS, motor: 'nuevo', opciones: { estibas: est, orden: 'optimo' } });
    const todas = r.estibas.flatMap((e) => e.cajas);
    assert.equal(todas.length, cajas.length, `todas las cajas puestas con ${est} estiba(s)`);
    assert.equal(r.sobreDelicado, 0, 'nada pesado encima de un delicado');
    for (const e of r.estibas) {
      const alto = Math.max(...e.cajas.map((c) => c.z + c.dz));
      const medio = (k) => { const l = e.cajas.filter(k); return l.length ? l.reduce((s, c) => s + c.z + c.dz / 2, 0) / l.length : null; };
      const zBulto = medio((c) => c.bulto), zDel = medio((c) => c.delicado);
      if (zBulto !== null && zDel !== null) assert.ok(zBulto < zDel, 'los bultos van más abajo que los delicados');
      assert.ok(alto <= PALET.alturaMaxTotal - PALET.altoBase);
    }
  }
});

test('formato de «Pedidos» (el del agente): PRUEBA-…, ida y vuelta sin perder cajas, paradas para el agente', () => {
  const p = pedidoDePrueba(info, { cajas: 50, semilla: 5 });
  const id = idPedidoPrueba(new Date('2026-11-29T10:05:09Z'));
  assert.equal(id, 'PRUEBA-1129100509'); assert.ok(esPedidoPrueba(id)); assert.ok(!esPedidoPrueba('PD-50214'));
  const filas = filasPedido(p.lineas, info, { id, estibas: 2 });
  assert.ok(filas.every((f) => f.PEDIDO === id && f.ESTIBAS_TAREA === 2 && f.TIENDA && f.FECHA && f.ARTICULO));
  assert.equal(filas.reduce((s, f) => s + f.CAJAS, 0), 50);
  const vuelta = lineasDeFilas([...filas, { CODIGO_ARTICULO: '0' + filas[0].CODIGO_ARTICULO, CAJAS: 1 }, { CODIGO_ARTICULO: 'NO-EXISTE', CAJAS: 3 }], info);
  assert.equal(vuelta.lineas.reduce((s, l) => s + l.cajas, 0), 51, 'suma y acepta ceros a la izquierda');
  assert.deepEqual(vuelta.sinArticulo, ['NO-EXISTE']);
  const par = paradasParaAgente(recorridoDePedido(vuelta.lineas, info));
  assert.ok(par.length && par.every((x) => x.codigo && x.pasillo && Number.isFinite(x.ruta) && x.articulo && x.cajas > 0));
  // por pasillo
  const pa = pedidoDePrueba(info, { cajas: 20, pasillo: '05', semilla: 2 });
  assert.ok(pa.lineas.every((l) => info.get(l.codigo).ubicacion.startsWith('05-')));
  assert.match(pedidoDePrueba(info, { cajas: 20, pasillo: '99' }).aviso, /pasillo 99/);
});
