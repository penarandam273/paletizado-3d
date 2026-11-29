// Pruebas del armado en tiempo real (capas + puntos extremos): correr con  npm test
// Casos 1 a 11 de la skill paletizado-datos-y-pruebas, más reparto en 2 estibas, ruta y velocidad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { armar, armarPasos, cajasDePedido } from '../www/js/motor/armado.js';
import { armarEnSecuencia } from '../www/js/motor/secuencia.js';
import { calcularIndices } from '../www/js/motor/indice.js';
import { grupoDeZona } from '../www/js/motor/simulacion.js';

const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 20, cargaMax: 1000, alturaMaxTotal: 1650, voladizoMax: 0 };
const caja = (o) => ({ codigo: 'X', nombre: 'Caja', largo: 400, ancho: 300, alto: 250, peso: 8, empaque: 'CAJA', liquido: false, delicado: false, fragil: false, esteLadoArriba: true, maxCajasEncima: null, ...o });
const muchas = (art, n, extra = {}) => Array.from({ length: n }, () => ({ art, ia: 0.5, clase: 'MEDIO', ...extra }));
const enZ0 = (e) => e.cajas.filter((c) => c.z === 0).length;

// Revisión física de una estiba: dentro del palet, sin choques, con apoyo mínimo.
function revisarFisica(e, palet, reglas = { soporteMinimo: 0.7 }) {
  const H = palet.alturaMaxTotal - palet.altoBase;
  for (const c of e.cajas) {
    assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.dx <= palet.largo && c.y + c.dy <= palet.ancho && c.z + c.dz <= H, `caja fuera del palet ${JSON.stringify(c)}`);
  }
  for (let i = 0; i < e.cajas.length; i++) for (let j = i + 1; j < e.cajas.length; j++) {
    const a = e.cajas[i], b = e.cajas[j];
    const cruza = a.x < b.x + b.dx && b.x < a.x + a.dx && a.y < b.y + b.dy && b.y < a.y + a.dy && a.z < b.z + b.dz && b.z < a.z + a.dz;
    assert.ok(!cruza, `cajas cruzadas ${i} y ${j}`);
  }
  for (const c of e.cajas) {
    if (c.z === 0) continue;
    let area = 0;
    for (const s of e.cajas) {
      if (s.z + s.dz !== c.z) continue;
      const ox = Math.min(c.x + c.dx, s.x + s.dx) - Math.max(c.x, s.x);
      const oy = Math.min(c.y + c.dy, s.y + s.dy) - Math.max(c.y, s.y);
      if (ox > 0 && oy > 0) area += ox * oy;
    }
    assert.ok(area / (c.dx * c.dy) >= reglas.soporteMinimo - 1e-9, `caja flotando (apoyo ${(area / (c.dx * c.dy)).toFixed(2)})`);
  }
}

test('caso 1: 1200x800 con 600x400 → 4 cajas por capa', () => {
  const p = { ...PALET, largo: 1200, ancho: 800 };
  const r = armar({ cajas: muchas(caja({ largo: 600, ancho: 400, alto: 300, peso: 10 }), 8), palet: p });
  assert.equal(r.estibas.length, 1);
  assert.equal(enZ0(r.estibas[0]), 4);
  revisarFisica(r.estibas[0], p);
});

test('caso 2: 1200x1000 con 400x300 → 10 por capa (dos bloques, 100 % del área)', () => {
  const r = armar({ cajas: muchas(caja(), 20), palet: PALET });
  assert.equal(enZ0(r.estibas[0]), 10);
  revisarFisica(r.estibas[0], PALET);
});

test('caso 3: altura máx. 1650, base 150 → 6 capas, 60 cajas por estiba', () => {
  const r60 = armar({ cajas: muchas(caja(), 60), palet: PALET });
  assert.equal(r60.estibas.length, 1);
  assert.equal(r60.estibas[0].totalCajas, 60);
  assert.equal(r60.estibas[0].alturaTotal, 1650);
  const r61 = armar({ cajas: muchas(caja(), 61), palet: PALET });
  assert.equal(r61.estibas.length, 2, 'la caja 61 va a otra estiba');
});

test('caso 4: 30 kg con carga máx. 1000 → 33 cajas por estiba (limita el peso)', () => {
  const r = armar({ cajas: muchas(caja({ peso: 30 }), 66), palet: PALET });
  assert.equal(r.estibas.length, 2);
  for (const e of r.estibas) { assert.equal(e.totalCajas, 33); assert.ok(e.pesoTotal - PALET.tara <= 1000); }
});

test('caso 5: aguanta 3 cajas encima → 4 capas, 40 cajas, sin aplastar', () => {
  const r = armar({ cajas: muchas(caja({ maxCajasEncima: 3 }), 41), palet: PALET });
  assert.equal(r.estibas[0].totalCajas, 40);
  assert.equal(r.estibas[0].alturaTotal, 150 + 4 * 250);
  assert.equal(r.sobrecarga.length, 0);
  assert.equal(r.estibas.length, 2);
});

test('caso 6: caja más grande que el palet → no cabe y avisa', () => {
  const r = armar({ cajas: muchas(caja({ largo: 1300, ancho: 500, alto: 200 }), 3), palet: PALET });
  assert.equal(r.colocadas, 0);
  assert.equal(r.noCaben.length, 3);
});

test('caso 7: caja sin peso → no se calcula y queda como faltante', () => {
  const r = armar({ cajas: muchas(caja({ peso: 0 }), 2), palet: PALET });
  assert.equal(r.colocadas, 0);
  assert.equal(r.noCaben.length, 2);
});

test('caso 8: artículos incompatibles (alimentos / no alimentos) → estibas separadas', () => {
  const info = new Map([
    ['A', { art: caja({ codigo: 'A', peso: 10 }), ia: 0.7, clase: 'BASE', seccion: 'Seco alimentos' }],
    ['B', { art: caja({ codigo: 'B', peso: 12 }), ia: 0.8, clase: 'BASE', seccion: 'Seco no alimentos' }],
  ]);
  const { grupos } = cajasDePedido([{ codigo: 'A', cajas: 10 }, { codigo: 'B', cajas: 10 }], info, { grupoDe: grupoDeZona });
  assert.equal(grupos.size, 2);
  for (const cajas of grupos.values()) {
    const r = armar({ cajas, palet: PALET });
    assert.equal(new Set(r.estibas[0].cajas.map((c) => c.codigo)).size, 1);
  }
});

test('caso 9: pesado + frágil → el frágil queda arriba y nada pesado sobre él', () => {
  const pesada = caja({ codigo: 'P', peso: 20 });
  const fragil = caja({ codigo: 'F', peso: 3, delicado: true, fragil: true });
  // Llegan mezclados: primero los frágiles
  const cajas = [...muchas(fragil, 10, { ia: 0.1, clase: 'TOPE' }), ...muchas(pesada, 20, { ia: 0.9, clase: 'BASE' })];
  const r = armar({ cajas, palet: PALET });
  const e = r.estibas[0];
  const zFragilMin = Math.min(...e.cajas.filter((c) => c.codigo === 'F').map((c) => c.z));
  const zPesadaMax = Math.max(...e.cajas.filter((c) => c.codigo === 'P').map((c) => c.z));
  assert.ok(zFragilMin > zPesadaMax, 'los frágiles están en las capas de arriba');
  assert.equal(r.sobreDelicado, 0);
  assert.equal(r.sobrecarga.length, 0);
});

// Catálogo de prueba parecido al CEDI (artículos de ejemplo)
function catalogo(semilla = 7) {
  let s = semilla;
  const azar = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const arts = [];
  for (let i = 0; i < 200; i++) {
    const delicado = azar() < 0.15;
    const liquido = !delicado && azar() < 0.2;
    const bulto = !delicado && !liquido && azar() < 0.1;
    arts.push(caja({
      codigo: `A${i}`, nombre: `Artículo ${i}`,
      largo: 200 + Math.round(azar() * 40) * 10, ancho: 150 + Math.round(azar() * 30) * 10, alto: 120 + Math.round(azar() * 25) * 10,
      peso: delicado ? 1 + Math.round(azar() * 40) / 10 : 3 + Math.round(azar() * 220) / 10,
      delicado, fragil: delicado, liquido, empaque: bulto ? 'BULTO' : 'CAJA', esteLadoArriba: !bulto,
    }));
  }
  const ind = calcularIndices(arts);
  return { arts, ind, azar };
}

function pedidoAzar(cat, cajasTotal) {
  const cajas = [];
  while (cajas.length < cajasTotal) {
    const a = cat.arts[Math.floor(cat.azar() * cat.arts.length)];
    const n = 1 + Math.floor(cat.azar() * 12);
    const { ia, clase } = cat.ind.get(a.codigo);
    for (let k = 0; k < n && cajas.length < cajasTotal; k++) cajas.push({ art: a, ia, clase, secuencia: cajas.length + 1, ubicacion: `05-${String(cajas.length).padStart(3, '0')}x1` });
  }
  return cajas;
}

test('caso 10: 200 artículos al azar → sin choques, con apoyo, sin pasar peso ni altura', () => {
  const cat = catalogo();
  for (const n of [40, 120, 300]) {
    const r = armar({ cajas: pedidoAzar(cat, n), palet: PALET });
    assert.equal(r.colocadas + r.noCaben.length, n);
    for (const e of r.estibas) {
      revisarFisica(e, PALET);
      assert.ok(e.pesoTotal - PALET.tara <= PALET.cargaMax + 1e-6);
      assert.ok(e.alturaTotal <= PALET.alturaMaxTotal);
    }
    assert.equal(r.sobreDelicado, 0, 'nada encima de un delicado');
    assert.equal(r.sobrecarga.length, 0, 'nadie aplastado');
    const llenas = r.estibas.filter((e) => e.usoVolumen > 0.5);
    assert.ok(llenas.every((e) => !e.cgFuera), 'centro de gravedad dentro del límite en las estibas llenas');
  }
});

test('caso 11: bulto que se puede acostar, 1200 mm útiles → 48 cajas', () => {
  const p = { ...PALET, alturaMaxTotal: 1350 };
  const r = armar({ cajas: muchas(caja({ esteLadoArriba: false, empaque: 'BULTO' }), 48), palet: p });
  assert.equal(r.estibas.length, 1);
  assert.equal(r.estibas[0].totalCajas, 48);
});

test('2 estibas a pedido: ambas con base pesada y alturas parecidas', () => {
  const P = caja({ codigo: 'P', peso: 20 });
  const M = caja({ codigo: 'M', peso: 6 });
  const r = armar({ cajas: [...muchas(P, 40, { ia: 0.9, clase: 'BASE' }), ...muchas(M, 40, { ia: 0.4, clase: 'MEDIO' })], palet: PALET, opciones: { estibas: 2 } });
  assert.equal(r.estibas.length, 2);
  for (const e of r.estibas) assert.ok(e.cajas.filter((c) => c.z === 0).every((c) => c.codigo === 'P'), 'base pesada');
  assert.ok(Math.abs(r.estibas[0].alturaTotal - r.estibas[1].alturaTotal) <= 250);
  assert.ok(Math.abs(r.estibas[0].pesoTotal - r.estibas[1].pesoTotal) <= 30);
});

test('orden de la ruta: se respeta el orden de picking (lo primero queda abajo)', () => {
  const cat = catalogo(11);
  const cajas = pedidoAzar(cat, 80);
  const r = armar({ cajas, palet: PALET, opciones: { orden: 'ruta', estibas: 2 } });
  const todas = r.estibas.flatMap((e) => e.cajas).sort((a, b) => a.ordenGlobal - b.ordenGlobal);
  for (let i = 1; i < todas.length; i++) assert.ok(todas[i].secuencia >= todas[i - 1].secuencia);
  for (const e of r.estibas) revisarFisica(e, PALET);
});

test('el cálculo avanza por lotes, informa el progreso y se corta por tiempo', () => {
  const cat = catalogo(3);
  const g = armarPasos({ cajas: pedidoAzar(cat, 400), palet: PALET, opciones: { lote: 25 } });
  let pasos = 0, r = g.next();
  while (!r.done) { pasos++; assert.ok(r.value.hechas <= r.value.total); r = g.next(); }
  assert.ok(pasos >= 5, `avisó ${pasos} veces`);
  const corto = armar({ cajas: pedidoAzar(cat, 2000), palet: PALET, opciones: { topeMs: 1 } });
  assert.ok(corto.recortado);
});

test('velocidad: 600 cajas mezcladas en menos de 2 s (y comparación con el motor anterior)', () => {
  const cat = catalogo(5);
  const cajas = pedidoAzar(cat, 600);
  const t0 = Date.now();
  const nuevo = armar({ cajas, palet: PALET });
  const msNuevo = Date.now() - t0;
  assert.ok(msNuevo < 2000, `tardó ${msNuevo} ms`);
  for (const e of nuevo.estibas) revisarFisica(e, PALET);
  // El motor anterior con el mismo orden (pesado primero)
  const t1 = Date.now();
  const viejo = armarEnSecuencia([...cajas].sort((a, b) => (Number(a.art.delicado) - Number(b.art.delicado)) || (b.ia - a.ia)), PALET, {}, 1);
  const msViejo = Date.now() - t1;
  console.log(`  600 cajas → nuevo: ${nuevo.estibas.length} estibas en ${msNuevo} ms · anterior: ${viejo.estibas.length} estibas en ${msViejo} ms`);
});
