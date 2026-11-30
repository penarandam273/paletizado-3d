// Reproduce: pedido de prueba de N cajas, ambos motores, 1 y 2 estibas, ambos órdenes.
import { readFileSync } from 'node:fs';
import { pedidoDePrueba } from '../www/js/motor/recorrido.js';
import { cajasDePedido } from '../www/js/motor/armado.js';
import { calcularArmado } from '../www/js/motor/armado-comun.js';
import { calcularIndices } from '../www/js/motor/indice.js';
import { articuloDesdeFila } from '../www/js/motor/articulo.js';
import { generarLayout, mezclar } from '../www/js/datos/layout.js';
import { grupoDeZona } from '../www/js/motor/simulacion.js';
const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 25, cargaMax: 1000, alturaMaxTotal: 1800, voladizoMax: 0 };
const REGLAS = { soporteMinimo: 0.7, desviacionCGMax: 0.1 };
const [cab, ...filas] = readFileSync(new URL('../test/datos/ubicaciones-cedi.csv', import.meta.url), 'utf8').trim().split(/\r?\n/);
const col = cab.split(';');
const todas = mezclar(generarLayout(), filas.map((l) => Object.fromEntries(l.split(';').map((v, i) => [col[i], v]))));
const pos = todas.filter((f) => f.CODIGO_ARTICULO).map((fila) => { const { articulo, faltan } = articuloDesdeFila(fila); return { fila, art: articulo, faltan }; });
const unicos = new Map(); for (const p of pos) if (!p.faltan.length && !unicos.has(p.art.codigo)) unicos.set(p.art.codigo, p.art);
const ind = calcularIndices([...unicos.values()]);
const info = new Map();
for (const p of pos) { if (p.faltan.length || info.has(p.art.codigo)) continue; const ix = ind.get(p.art.codigo); info.set(p.art.codigo, { art: p.art, ia: ix?.ia, clase: ix?.clase, seccion: p.fila.SECCION, secuencia: Number(p.fila.SECUENCIA_RUTA) || 0, ubicacion: p.fila.CODIGO }); }
const N = Number(process.argv[2] || 100);
const resumen = { };
for (let semilla = 1; semilla <= 20; semilla++) {
  const ped = pedidoDePrueba(info, { cajas: N, semilla });
  for (const separar of [true, false]) for (const motor of ['actual', 'nuevo']) for (const est of [1, 2]) for (const orden of ['optimo', 'ruta']) {
    const { grupos } = cajasDePedido(ped.lineas, info, { separar, grupoDe: grupoDeZona });
    const k = `${separar ? 'sep' : 'jun'} ${motor} ${est}e ${orden}`;
    const s = resumen[k] ||= { faltan: 0, casos: 0, cg: 0, estibas: 0, extra: 0, noCaben: 0, noListo: 0, ms: 0, criticas: {} };
    s.casos++;
    for (const cajas of grupos.values()) {
      const t0 = performance.now(); const r = calcularArmado({ cajas, palet: PALET, reglas: REGLAS, motor, opciones: { estibas: est, orden } }); s.ms = Math.max(s.ms, performance.now() - t0);
      if (!r.validacion.listo) { s.noListo++; for (const x of r.validacion.revisiones) if (x.critico && !x.ok) s.criticas[x.id] = (s.criticas[x.id] || 0) + 1; }
      const puestas = r.estibas.reduce((a, e) => a + e.cajas.length, 0);
      s.faltan += cajas.length - puestas; s.cg += r.estibas.filter((e) => e.cgFuera).length; s.estibas += r.estibas.length; s.extra += r.estibasExtra || 0; s.noCaben += r.noCaben.length;
    }
  }
}
console.log(`Pedidos de ${N} cajas, 20 semillas (sumas):`);
for (const [k, s] of Object.entries(resumen)) console.log(k.padEnd(26), `faltan ${s.faltan} · noCaben ${s.noCaben} · CG corrido ${s.cg} de ${s.estibas} estibas · extra ${s.extra} · NO LISTO ${s.noListo} ${JSON.stringify(s.criticas)} · peor ${Math.round(s.ms)} ms`);
