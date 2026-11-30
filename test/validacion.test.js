// Pruebas de la revisión previa del armado (antes de ejecutar en el CEDI): npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verificarArmado, centrarCarga, centroDeGravedad, ordenSinHuecos } from '../www/js/motor/validacion.js';
import { topePorGrupo } from '../www/js/motor/validacion.js';
import { calcularArmado } from '../www/js/motor/armado-comun.js';
import { pedidoDePrueba } from '../www/js/motor/recorrido.js';
import { cajasDePedido } from '../www/js/motor/armado.js';
import { calcularIndices } from '../www/js/motor/indice.js';
import { articuloDesdeFila } from '../www/js/motor/articulo.js';
import { generarLayout, mezclar } from '../www/js/datos/layout.js';
import { grupoDeZona } from '../www/js/motor/simulacion.js';

const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 25, cargaMax: 1000, alturaMaxTotal: 1800, voladizoMax: 0 };
const REGLAS = { soporteMinimo: 0.7, desviacionCGMax: 0.1, delicadoCajasEncima: 2 };

// ---------------- Armado de referencia, válido: 2 capas de 9 cajas de 400×300×250 (10 kg) ----------------
const art = (codigo, extra = {}) => ({ codigo, nombre: `Art ${codigo}`, largo: 400, ancho: 300, alto: 250, peso: 10, esteLadoArriba: false, liquido: false, delicado: false, empaque: 'CAJA', ...extra });
const ARTS = { A: art('A'), L: art('L', { liquido: true, alto: 300 }), D: art('D', { delicado: true }), S: art('S', { maxCajasEncima: 0.5 }), P: art('P', { peso: 40 }) };

function base() {
  const cajas = [];
  let k = 1;
  for (let z = 0; z < 500; z += 250) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    cajas.push({ codigo: 'A', nombre: 'Art A', x: i * 400, y: 50 + j * 300, z, dx: 400, dy: 300, dz: 250, peso: 10, delicado: false, liquido: false, clase: 'MEDIO', nivelAltura: z ? 'arriba' : 'abajo', orden: k, ordenGlobal: k++ });
  }
  return { estibas: [{ numero: 1, cajas }] };
}
const pedidasDe = (r) => r.estibas.flatMap((e) => e.cajas.map((c) => ({ art: ARTS[c.codigo] })));
const revisar = (r, { pedidas = pedidasDe(r), palet = PALET } = {}) => verificarArmado(r, { cajasPedidas: pedidas, palet, reglas: REGLAS, estibasPedidas: 1 });
const revision = (v, id) => v.revisiones.find((x) => x.id === id);
const cambiar = (c, codigo) => { c.codigo = codigo; c.peso = ARTS[codigo].peso; c.delicado = ARTS[codigo].delicado; c.liquido = ARTS[codigo].liquido; };

test('el armado de referencia pasa todas las revisiones', () => {
  const v = revisar(base());
  assert.equal(v.listo, true, JSON.stringify(v.revisiones.filter((x) => !x.ok)));
  assert.equal(v.criticas, 0);
});

const casos = [
  ['apoyo', 'una caja flotando', (r) => { r.estibas[0].cajas.push({ ...r.estibas[0].cajas[0], z: 700, ordenGlobal: 99 }); }],
  ['choques', 'dos cajas que se cruzan', (r) => { r.estibas[0].cajas[1].x = 100; }],
  ['dentro', 'una caja fuera del borde', (r) => { r.estibas[0].cajas[17].x = 1000; }],
  ['pie', 'un líquido acostado', (r) => { cambiar(r.estibas[0].cajas[13], 'L'); }],
  ['delicados', 'una caja pesada encima de un delicado', (r) => { cambiar(r.estibas[0].cajas[4], 'D'); }],
  ['aplastar', 'sobrecarga (aguanta 5 kg y lleva 10)', (r) => { cambiar(r.estibas[0].cajas[4], 'S'); }],
  ['cg', 'centro de gravedad corrido', (r) => { for (const c of r.estibas[0].cajas) if (c.x === 800) cambiar(c, 'P'); }],
];
for (const [id, nombre, dañar] of casos) {
  test(`detecta: ${nombre} → revisión «${id}» en rojo y NO listo`, () => {
    const r = base();
    dañar(r);
    const v = revisar(r);
    assert.equal(revision(v, id).ok, false, `${id} debe fallar`);
    assert.equal(v.listo, false);
  });
}

test('detecta una caja de menos y una de más (revisión «cajas»)', () => {
  const menos = base();
  const pedidas = pedidasDe(menos);
  menos.estibas[0].cajas.pop();
  let v = revisar(menos, { pedidas });
  assert.equal(revision(v, 'cajas').ok, false); assert.equal(v.listo, false);
  assert.match(revision(v, 'cajas').detalle.join(' '), /faltan 1/);
  const mas = base();
  const pedidas2 = pedidasDe(mas);
  mas.estibas[0].cajas.push({ ...mas.estibas[0].cajas[17], z: 500, ordenGlobal: 19 });
  v = revisar(mas, { pedidas: pedidas2 });
  assert.equal(revision(v, 'cajas').ok, false); assert.equal(v.listo, false);
  assert.match(revision(v, 'cajas').detalle.join(' '), /de más/);
});

test('detecta altura y peso sobre el máximo', () => {
  let v = revisar(base(), { palet: { ...PALET, alturaMaxTotal: 500 } });
  assert.equal(revision(v, 'altura').ok, false); assert.equal(v.listo, false);
  v = revisar(base(), { palet: { ...PALET, cargaMax: 100 } });
  assert.equal(revision(v, 'peso').ok, false); assert.equal(v.listo, false);
});

// ---------------- centrarCarga ----------------
test('centrarCarga: una carga pequeña arrinconada queda centrada y sigue bien apoyada', () => {
  const cajas = [];
  let k = 1;
  for (const [x, y, z] of [[0, 0, 0], [400, 0, 0], [0, 300, 0], [0, 0, 250]]) cajas.push({ codigo: 'A', x, y, z, dx: 400, dy: 300, dz: 250, peso: 10, delicado: false, orden: k, ordenGlobal: k++ });
  const r = { estibas: [{ numero: 1, cajas }] };
  const antes = centroDeGravedad(r.estibas[0], PALET).desv;
  assert.ok(antes > 0.1, `de verdad arrinconada (${antes})`);
  const res = centrarCarga(r.estibas[0], PALET, REGLAS, new Map([['A', ARTS.A]]));
  assert.ok(res.despues <= 0.1, `queda ≤ 10 % (${res.despues})`);
  const v = revisar(r);
  for (const id of ['choques', 'apoyo', 'dentro', 'cg', 'cajas']) assert.equal(revision(v, id).ok, true, id);
  assert.equal(v.listo, true);
});

// ---------------- ordenSinHuecos ----------------
test('ordenSinHuecos: el orden de armado queda 1..n sin huecos aunque el motor salte números', () => {
  const caja = (o) => ({ codigo: 'A', x: 0, y: 0, z: 0, dx: 1, dy: 1, dz: 1, peso: 1, ordenGlobal: o });
  const r = { estibas: [{ cajas: [caja(9), caja(5), caja(2)] }, { cajas: [caja(20), caja(7)] }] };
  ordenSinHuecos(r);
  const todos = r.estibas.flatMap((e) => e.cajas.map((c) => c.ordenGlobal)).sort((a, b) => a - b);
  assert.deepEqual(todos, [1, 2, 3, 4, 5]);
  for (const e of r.estibas) assert.deepEqual(e.cajas.map((c) => c.ordenGlobal), [...e.cajas.map((c) => c.ordenGlobal)].sort((a, b) => a - b));
  // 2, 5, 7, 9, 20 → 1, 2, 3, 4, 5 (se respeta el orden relativo entre estibas)
  assert.deepEqual(r.estibas[0].cajas.map((c) => c.ordenGlobal), [1, 2, 4]);
  assert.deepEqual(r.estibas[1].cajas.map((c) => c.ordenGlobal), [3, 5]);
});

// ---------------- Pedidos de prueba de hasta 200 cajas (datos del CEDI) ----------------
function cargar() {
  const [cab, ...filas] = readFileSync(new URL('./datos/ubicaciones-cedi.csv', import.meta.url), 'utf8').trim().split(/\r?\n/);
  const col = cab.split(';');
  const todas = mezclar(generarLayout(), filas.map((l) => Object.fromEntries(l.split(';').map((v, i) => [col[i], v]))));
  const pos = todas.filter((f) => f.CODIGO_ARTICULO).map((fila) => { const { articulo, faltan } = articuloDesdeFila(fila); return { fila, art: articulo, faltan }; });
  const unicos = new Map();
  for (const p of pos) if (!p.faltan.length && !unicos.has(p.art.codigo)) unicos.set(p.art.codigo, p.art);
  const ind = calcularIndices([...unicos.values()]);
  const info = new Map();
  for (const p of pos) {
    if (p.faltan.length || info.has(p.art.codigo)) continue;
    const ix = ind.get(p.art.codigo);
    info.set(p.art.codigo, { art: p.art, ia: ix?.ia ?? null, clase: ix?.clase ?? null, seccion: p.fila.SECCION, secuencia: Number(p.fila.SECUENCIA_RUTA) || 0, ubicacion: p.fila.CODIGO });
  }
  return info;
}

test('pedidos de 20 a 200 cajas: todas armadas una sola vez, orden sin huecos, ≥ 98 % listos y en tiempo', () => {
  const info = cargar();
  let total = 0, listos = 0, peor200 = 0;
  const noListos = [];
  for (const n of [20, 60, 100, 150, 200]) for (const semilla of [1, 2, 3]) {
    const ped = pedidoDePrueba(info, { cajas: n, semilla });
    for (const separar of [true, false]) for (const motor of ['actual', 'nuevo']) for (const estibas of [1, 2]) for (const orden of ['ruta', 'optimo']) {
      const { grupos } = cajasDePedido(ped.lineas, info, { separar, grupoDe: grupoDeZona });
      for (const [zona, cajas] of grupos) {
        const caso = `${n} cajas · semilla ${semilla} · ${separar ? 'separado' : 'junto'} · ${zona} · ${motor} · ${estibas} estiba(s) · ${orden}`;
        const t0 = performance.now();
        const r = calcularArmado({ cajas, palet: PALET, reglas: REGLAS, motor, opciones: { estibas, orden } });
        const ms = performance.now() - t0;
        if (n === 200) peor200 = Math.max(peor200, ms);
        assert.ok(r.validacion, `${caso}: trae la revisión`);
        // Cada caja pedida, armada exactamente una vez (por código)
        const pedidas = new Map(), puestas = new Map();
        for (const c of cajas) pedidas.set(c.art.codigo, (pedidas.get(c.art.codigo) || 0) + 1);
        for (const e of r.estibas) for (const c of e.cajas) puestas.set(c.codigo, (puestas.get(c.codigo) || 0) + 1);
        assert.deepEqual([...puestas].sort(), [...pedidas].sort(), `${caso}: mismas cajas por código`);
        // Orden de armado 1..n sin huecos
        const ordenes = r.estibas.flatMap((e) => e.cajas.map((c) => c.ordenGlobal)).sort((a, b) => a - b);
        assert.deepEqual(ordenes, Array.from({ length: cajas.length }, (_, i) => i + 1), `${caso}: orden sin huecos`);
        total++;
        if (r.validacion.listo) {
          listos++;
          // Listo ⇒ ninguna estiba pesada con el centro corrido (las livianas, < 30 % de la carga máx., solo avisan)
          const pesadasCorridas = r.estibas.filter((e) => e.cgFuera && e.cajas.reduce((t, c) => t + c.peso, 0) >= PALET.cargaMax * 0.3);
          assert.equal(pesadasCorridas.length, 0, `${caso}: listo sin CG corrido en estibas pesadas`);
          assert.equal(r.estibas.flatMap((e) => e.cajas).filter((c) => c.sobrecargada).length, 0, `${caso}: listo sin cajas aplastadas`);
        } else noListos.push(`${caso}: ${r.validacion.revisiones.filter((x) => x.critico && !x.ok).map((x) => x.id).join(', ')}`);
      }
    }
  }
  const pct = (listos / total) * 100;
  assert.ok(pct >= 98, `listos ${pct.toFixed(1)} % (${listos} de ${total}). No listos:\n${noListos.join('\n')}`);
  assert.ok(peor200 < 1500, `el peor pedido de 200 cajas tardó ${Math.round(peor200)} ms`);
});

test('máximo 2 estibas por pedido: nunca pasa el tope, las cuentas cuadran y lo que sobra queda como pendiente', () => {
  const info = cargar();
  for (const n of [30, 100, 200]) for (const semilla of [1, 2]) {
    const ped = pedidoDePrueba(info, { cajas: n, semilla });
    for (const separar of [true, false]) {
      const { grupos } = cajasDePedido(ped.lineas, info, { separar, grupoDe: grupoDeZona });
      const tope = topePorGrupo(grupos.size, 2);
      let estibas = 0;
      for (const cajas of grupos.values()) {
        const r = calcularArmado({ cajas, palet: PALET, reglas: REGLAS, motor: 'actual', opciones: { estibas: tope.porGrupo, maxEstibas: tope.porGrupo, orden: 'ruta' } });
        estibas += r.estibas.length;
        assert.ok(r.estibas.length <= tope.porGrupo, `${n} cajas: ${r.estibas.length} estibas con tope ${tope.porGrupo}`);
        const armadas = r.estibas.reduce((t, e) => t + e.cajas.length, 0);
        const pend = (r.pendientes || []).reduce((t, p) => t + p.cajas, 0);
        assert.equal(armadas + pend, cajas.length, `${n} cajas: armadas + pendientes = pedidas`);
        assert.equal(pend, r.cajasPendientes || 0);
        // Las armadas no se aplastan ni van sobre delicados
        const v = r.validacion.revisiones;
        for (const id of ['choques', 'apoyo', 'aplastar', 'delicados', 'dentro', 'altura', 'peso']) assert.ok(v.find((x) => x.id === id).ok, `${n} cajas: revisión ${id}`);
        if (pend) assert.equal(v.find((x) => x.id === 'tope').ok, false, 'si sobra algo, la revisión del tope lo marca');
      }
      assert.ok(estibas <= 2, `${n} cajas (${separar ? 'separado' : 'junto'}): ${estibas} estibas en total`);
    }
  }
});
