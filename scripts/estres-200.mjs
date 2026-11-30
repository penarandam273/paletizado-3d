// Prueba de estrés de la revisión previa: 100 pedidos de prueba de 200 cajas en todas las combinaciones
// (separar sí/no · motor actual/nuevo · 1/2 estibas · orden ruta/óptimo).   node scripts/estres-200.mjs [cajas] [semillas]
import { readFileSync } from 'node:fs';
import { pedidoDePrueba } from '../www/js/motor/recorrido.js';
import { cajasDePedido } from '../www/js/motor/armado.js';
import { calcularArmado } from '../www/js/motor/armado-comun.js';
import { calcularIndices } from '../www/js/motor/indice.js';
import { articuloDesdeFila } from '../www/js/motor/articulo.js';
import { generarLayout, mezclar } from '../www/js/datos/layout.js';
import { grupoDeZona } from '../www/js/motor/simulacion.js';

const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 25, cargaMax: 1000, alturaMaxTotal: 1800, voladizoMax: 0 };
const REGLAS = { soporteMinimo: 0.7, desviacionCGMax: 0.1, delicadoCajasEncima: 2 };
const N = Number(process.argv[2] || 200), SEMILLAS = Number(process.argv[3] || 100);

const [cab, ...filas] = readFileSync(new URL('../test/datos/ubicaciones-cedi.csv', import.meta.url), 'utf8').trim().split(/\r?\n/);
const col = cab.split(';');
const todas = mezclar(generarLayout(), filas.map((l) => Object.fromEntries(l.split(';').map((v, i) => [col[i], v]))));
const pos = todas.filter((f) => f.CODIGO_ARTICULO).map((fila) => { const { articulo, faltan } = articuloDesdeFila(fila); return { fila, art: articulo, faltan }; });
const unicos = new Map(); for (const p of pos) if (!p.faltan.length && !unicos.has(p.art.codigo)) unicos.set(p.art.codigo, p.art);
const ind = calcularIndices([...unicos.values()]);
const info = new Map();
for (const p of pos) { if (p.faltan.length || info.has(p.art.codigo)) continue; const ix = ind.get(p.art.codigo); info.set(p.art.codigo, { art: p.art, ia: ix?.ia ?? null, clase: ix?.clase ?? null, seccion: p.fila.SECCION, secuencia: Number(p.fila.SECUENCIA_RUTA) || 0, ubicacion: p.fila.CODIGO }); }

const filasTabla = new Map();
const noListos = [];
const errores = [];
let peorTotal = 0;
for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
  const ped = pedidoDePrueba(info, { cajas: N, semilla });
  for (const separar of [true, false]) for (const motor of ['actual', 'nuevo']) for (const estibas of [1, 2]) for (const orden of ['ruta', 'optimo']) {
    const k = `${separar ? 'separado' : 'junto'} · ${motor} · ${estibas}e · ${orden}`;
    const t = filasTabla.get(k) || { armados: 0, listos: 0, estibas: 0, cg: 0, criticas: {}, peor: 0, faltan: 0 };
    filasTabla.set(k, t);
    const { grupos } = cajasDePedido(ped.lineas, info, { separar, grupoDe: grupoDeZona });
    for (const [zona, cajas] of grupos) {
      const t0 = performance.now();
      let r;
      try { r = calcularArmado({ cajas, palet: PALET, reglas: REGLAS, motor, opciones: { estibas, orden } }); } catch (e) { errores.push(`semilla ${semilla} · ${k} · ${zona}: ${e.message}`); continue; }
      const ms = performance.now() - t0;
      t.peor = Math.max(t.peor, ms); peorTotal = Math.max(peorTotal, ms);
      t.armados++; t.estibas += r.estibas.length;
      t.cg += r.estibas.filter((e) => e.cgFuera).length;
      t.faltan += cajas.length - r.estibas.reduce((s, e) => s + e.cajas.length, 0);
      if (r.validacion.listo) t.listos++;
      else {
        const crit = r.validacion.revisiones.filter((x) => x.critico && !x.ok);
        for (const x of crit) t.criticas[x.id] = (t.criticas[x.id] || 0) + 1;
        noListos.push(`semilla ${semilla} · ${k} · ${zona}: ${crit.map((x) => `${x.id} (${x.detalle.join('; ')})`).join(' | ')}`);
      }
    }
  }
}

console.log(`\nEstrés de la revisión previa: ${SEMILLAS} pedidos de ${N} cajas en cada combinación\n`);
console.log('| Combinación | Armados | Listos | CG corrido (estibas) | Críticas por tipo | Cajas faltantes | Peor tiempo |');
console.log('|---|---|---|---|---|---|---|');
let A = 0, L = 0, E = 0, C = 0;
for (const [k, t] of filasTabla) {
  A += t.armados; L += t.listos; E += t.estibas; C += t.cg;
  const crit = Object.entries(t.criticas).map(([id, n]) => `${id} ${n}`).join(', ') || '—';
  console.log(`| ${k} | ${t.armados} | ${((t.listos / Math.max(1, t.armados)) * 100).toFixed(1)} % | ${t.cg} de ${t.estibas} | ${crit} | ${t.faltan} | ${Math.round(t.peor)} ms |`);
}
console.log(`| **Total** | ${A} | ${((L / Math.max(1, A)) * 100).toFixed(2)} % | ${C} de ${E} | | | ${Math.round(peorTotal)} ms |`);
console.log(`\nNo listos: ${noListos.length}`);
for (const x of noListos) console.log(`  - ${x}`);
if (errores.length) { console.log(`\nErrores del cálculo: ${errores.length}`); for (const x of errores) console.log(`  - ${x}`); }
