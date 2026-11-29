// Compara el motor actual (armarEnSecuencia, el predeterminado) con el nuevo (capas + puntos extremos)
// en pedidos al azar parecidos a los del CEDI.   node scripts/comparar-armado.mjs
import { armar } from '../www/js/motor/armado.js';
import { armarEnSecuencia } from '../www/js/motor/secuencia.js';
import { calcularIndices } from '../www/js/motor/indice.js';

const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 25, cargaMax: 1000, alturaMaxTotal: 1800, voladizoMax: 0 };
const RANGO = { BASE: 0, MEDIO: 1, TOPE: 2 };
let s = 12345; const azar = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const arts = [];
for (let i = 0; i < 200; i++) {
  const delicado = azar() < 0.15, liquido = !delicado && azar() < 0.2, bulto = !delicado && !liquido && azar() < 0.1;
  arts.push({ codigo: `A${i}`, nombre: `Art ${i}`, largo: 200 + Math.round(azar() * 40) * 10, ancho: 150 + Math.round(azar() * 30) * 10, alto: 120 + Math.round(azar() * 25) * 10,
    peso: delicado ? 1 + Math.round(azar() * 40) / 10 : 3 + Math.round(azar() * 220) / 10, delicado, fragil: delicado, liquido, empaque: bulto ? 'BULTO' : 'CAJA', esteLadoArriba: !bulto, maxCajasEncima: null });
}
const ind = calcularIndices(arts);
function pedido(n, lineasMax = 12) {
  const cajas = [];
  while (cajas.length < n) {
    const a = arts[Math.floor(azar() * arts.length)];
    const k = 1 + Math.floor(azar() * lineasMax);
    const { ia, clase } = ind.get(a.codigo);
    for (let j = 0; j < k && cajas.length < n; j++) cajas.push({ art: a, ia, clase, secuencia: cajas.length + 1, ubicacion: '' });
  }
  return cajas;
}
const ordenPeso = (c) => [...c].sort((a, b) => (Number(a.art.delicado) - Number(b.art.delicado)) || ((RANGO[a.clase] ?? 1) - (RANGO[b.clase] ?? 1)) || (b.ia - a.ia) || (b.art.peso - a.art.peso) || String(a.art.codigo).localeCompare(String(b.art.codigo)));
const filas = [];
for (const [n, repet] of [[60, 15], [150, 15], [400, 10], [800, 5], [2000, 2]]) {
  const t = { n, pedidos: repet, viejo: { est: 0, uso: 0, sob: 0, del: 0, cg: 0, ms: 0 }, nuevo: { est: 0, uso: 0, sob: 0, del: 0, cg: 0, ms: 0 } };
  for (let r = 0; r < repet; r++) {
    const cajas = pedido(n);
    let t0 = performance.now();
    const v = armarEnSecuencia(ordenPeso(cajas), PALET, {}, 1);
    t.viejo.ms += performance.now() - t0;
    t0 = performance.now();
    const w = armar({ cajas, palet: PALET });
    t.nuevo.ms += performance.now() - t0;
    for (const [d, x] of [[t.viejo, v], [t.nuevo, w]]) {
      d.est += x.estibas.length; d.uso += x.estibas.reduce((a, e) => a + e.usoVolumen, 0) / x.estibas.length;
      d.sob += x.sobrecarga.length; d.del += x.sobreDelicado; d.cg += x.estibas.filter((e) => e.cgFuera).length;
    }
  }
  filas.push(t);
}
const f = (d, rep) => `${(d.est / rep).toFixed(1)} est · ${Math.round((d.uso / rep) * 100)} % · aplastadas ${(d.sob / rep).toFixed(1)} · sobre delicado ${(d.del / rep).toFixed(1)} · CG corrido ${(d.cg / rep).toFixed(1)} · ${Math.round(d.ms / rep)} ms`;
console.log('| Cajas | Motor actual (promedio por pedido) | Nuevo: capas + puntos extremos |');
console.log('|---|---|---|');
for (const t of filas) console.log(`| ${t.n} (${t.pedidos} pedidos) | ${f(t.viejo, t.pedidos)} | ${f(t.nuevo, t.pedidos)} |`);
