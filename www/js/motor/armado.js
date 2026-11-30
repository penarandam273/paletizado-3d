// Armado de estibas en tiempo real (pedido con varios artículos, 1 o 2 estibas).
//
// Combina dos técnicas que salieron de la investigación (ver docs/INVESTIGACION-3D.md):
//  1. Construcción por capas: cuando un artículo tiene cajas para llenar capas completas, se usa el
//     mejor patrón de capa del motor monorreferencia (cortes de guillotina) y se apilan capas planas.
//  2. Puntos extremos (Crainic, Perboli y Tadei, 2008) con proyecciones: lo que sobra se coloca caja
//     por caja en el punto libre más bajo, con apoyo mínimo, sin pasar el peso que aguanta cada caja
//     y sin poner nada pesado encima de un delicado.
// Una rejilla espacial evita revisar todas las cajas en cada paso, así que 500 o más cajas se arman
// en menos de un segundo. El cálculo es un generador: se puede correr por lotes en un Web Worker,
// mostrar el avance, cancelarlo y cortarlo por tiempo sin congelar la pantalla.

import { paletMono } from './mono.js';
import { REGLAS_BASE } from './secuencia.js';

const RANGO_CLASE = { BASE: 0, MEDIO: 1, TOPE: 2 };
const CELDA = 100; // mm por celda de la rejilla espacial

// Orientaciones permitidas de una caja: [dx, dy, dz]. De pie si es líquido o tiene "este lado arriba".
function orientaciones(a) {
  const { largo: A, ancho: B, alto: H } = a;
  const lista = [[A, B, H]];
  if (B !== A) lista.push([B, A, H]);
  if (!a.esteLadoArriba && !a.liquido) {
    for (const o of [[A, H, B], [H, A, B], [B, H, A], [H, B, A]]) {
      if (!lista.some((x) => x[0] === o[0] && x[1] === o[1] && x[2] === o[2])) lista.push(o);
    }
  }
  return lista;
}

// Peso que aguanta encima una caja (kg). Infinity = sin dato.
function limiteCarga(art, reglas) {
  if (art.maxCajasEncima) return art.maxCajasEncima * art.peso;
  if (art.delicado) return (reglas.delicadoCajasEncima ?? 2) * art.peso;
  return Infinity;
}

// ---------------------------------------------------------------------------------------------
// Una estiba en construcción, con rejilla espacial para buscar choques y apoyos rápido.
class Estiba {
  constructor(numero, palet, reglas) {
    this.numero = numero;
    this.palet = palet;
    this.reglas = reglas;
    this.L = palet.largo + 2 * (palet.voladizoMax || 0);
    this.W = palet.ancho + 2 * (palet.voladizoMax || 0);
    this.H = palet.alturaMaxTotal - palet.altoBase;
    this.cajas = [];
    this.rejilla = new Map();
    this.puntos = [];          // [x, y, z] ordenados por z, luego y, luego x
    this.clavesPuntos = new Set();
    this.peso = 0;
    this.sx = 0; this.sy = 0;  // momentos del peso (para armar balanceado)
    this.altura = 0;
    this.pisoPlano = 0;        // altura hasta donde se armó por capas completas
    this.sello = 0;
    this.agregarPunto(0, 0, 0);
  }

  celdas(x, y, dx, dy, fn) {
    const i0 = Math.floor(x / CELDA), i1 = Math.floor((x + dx - 1) / CELDA);
    const j0 = Math.floor(y / CELDA), j1 = Math.floor((y + dy - 1) / CELDA);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) fn(i * 4096 + j);
  }

  // Cajas que tocan el rectángulo [x, x+dx) × [y, y+dy) en planta (sin repetir).
  vecinas(x, y, dx, dy) {
    const sello = ++this.sello;
    const salida = [];
    this.celdas(x, y, dx, dy, (k) => {
      const lista = this.rejilla.get(k);
      if (!lista) return;
      for (const c of lista) if (c._sello !== sello) { c._sello = sello; salida.push(c); }
    });
    return salida;
  }

  choca(x, y, z, dx, dy, dz) {
    for (const c of this.vecinas(x, y, dx, dy)) {
      if (x < c.x + c.dx && c.x < x + dx && y < c.y + c.dy && c.y < y + dy && z < c.z + c.dz && c.z < z + dz) return true;
    }
    return false;
  }

  // Apoyo de una base en z: área apoyada y cajas que la sostienen [[caja, área]].
  apoyo(x, y, z, dx, dy) {
    if (z === 0) return { area: dx * dy, soportes: [] };
    let area = 0;
    const soportes = [];
    for (const c of this.vecinas(x, y, dx, dy)) {
      if (c.z + c.dz !== z) continue;
      const ox = Math.min(x + dx, c.x + c.dx) - Math.max(x, c.x);
      const oy = Math.min(y + dy, c.y + c.dy) - Math.max(y, c.y);
      if (ox > 0 && oy > 0) { area += ox * oy; soportes.push([c, ox * oy]); }
    }
    return { area, soportes };
  }

  dentroDeCaja(x, y, z) {
    for (const c of this.vecinas(x, y, 1, 1)) {
      if (x >= c.x && x < c.x + c.dx && y >= c.y && y < c.y + c.dy && z >= c.z && z < c.z + c.dz) return true;
    }
    return false;
  }

  agregarPunto(x, y, z) {
    if (x >= this.L || y >= this.W || z >= this.H) return;
    const k = `${x},${y},${z}`;
    if (this.clavesPuntos.has(k)) return;
    this.clavesPuntos.add(k);
    // inserción ordenada (z, y, x)
    let lo = 0, hi = this.puntos.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      const p = this.puntos[m];
      if (p[2] < z || (p[2] === z && (p[1] < y || (p[1] === y && p[0] < x)))) lo = m + 1; else hi = m;
    }
    this.puntos.splice(lo, 0, [x, y, z]);
  }

  // Proyección de un punto hacia atrás (−y), hacia la izquierda (−x) o hacia abajo (−z),
  // hasta la primera cara de caja o el borde de la estiba.
  proyectar(x, y, z, eje) {
    let tope = 0;
    if (eje === 'z') {
      for (const c of this.vecinas(x, y, 1, 1)) if (c.z + c.dz <= z && x >= c.x && x < c.x + c.dx && y >= c.y && y < c.y + c.dy) tope = Math.max(tope, c.z + c.dz);
      return [x, y, tope];
    }
    if (eje === 'y') {
      for (const c of this.vecinas(x, 0, 1, Math.max(1, y))) if (c.y + c.dy <= y && x >= c.x && x < c.x + c.dx && z >= c.z && z < c.z + c.dz) tope = Math.max(tope, c.y + c.dy);
      return [x, tope, z];
    }
    for (const c of this.vecinas(0, y, Math.max(1, x), 1)) if (c.x + c.dx <= x && y >= c.y && y < c.y + c.dy && z >= c.z && z < c.z + c.dz) tope = Math.max(tope, c.x + c.dx);
    return [tope, y, z];
  }

  // Carga extra que recibe cada caja de abajo si se pone peso sobre estos soportes.
  cargaExtra(soportes, area, peso, mapa = new Map()) {
    for (const [c, a] of soportes) {
      const parte = peso * (a / area);
      mapa.set(c, (mapa.get(c) || 0) + parte);
      if (c.soportes.length) this.cargaExtra(c.soportes, c.area, parte, mapa);
    }
    return mapa;
  }

  // ¿Se puede poner esta caja aquí? Devuelve { area, soportes } o null.
  revisar(x, y, z, dx, dy, dz, art, estricto) {
    if (x < 0 || y < 0 || x + dx > this.L || y + dy > this.W || z + dz > this.H) return null;
    if (this.choca(x, y, z, dx, dy, dz)) return null;
    const ap = this.apoyo(x, y, z, dx, dy);
    if (ap.area / (dx * dy) < this.reglas.soporteMinimo - 1e-9) return null;
    if (estricto && ap.soportes.length) {
      if (!art.delicado && ap.soportes.some(([c]) => c.art.delicado)) return null;
      const extra = this.cargaExtra(ap.soportes, ap.area, art.peso);
      for (const [c, k] of extra) if (c.carga + k > limiteCarga(c.art, this.reglas) + 1e-9) return null;
    }
    return ap;
  }

  // Mejor punto extremo para la caja: el más bajo; luego al fondo y a la izquierda;
  // a igual punto, el giro que deja menos espacio perdido hasta los bordes.
  buscar(art, estricto) {
    if (this.palet.cargaMax && this.peso + art.peso > this.palet.cargaMax + 1e-9) return null;
    // Si este mismo artículo ya no cupo y la estiba no ha cambiado, no vuelve a buscar
    const clave = `${art.codigo}|${art.largo}x${art.ancho}x${art.alto}|${estricto ? 1 : 0}`;
    if (this.fallos?.get(clave) === this.cajas.length) return null;
    const r = this.buscarSinCache(art, estricto);
    if (!r) { if (!this.fallos) this.fallos = new Map(); this.fallos.set(clave, this.cajas.length); }
    return r;
  }

  buscarSinCache(art, estricto) {
    const ors = orientaciones(art);
    let mejor = null;
    for (const [px, py, pz] of this.puntos) {
      if (mejor && pz > mejor.z) break; // los puntos están ordenados por altura
      if (this.dentroDeCaja(px, py, pz)) continue;
      for (const [dx, dy, dz] of ors) {
        const ap = this.revisar(px, py, pz, dx, dy, dz, art, estricto);
        if (!ap) continue;
        const desperdicio = ((this.L - px) % dx) + ((this.W - py) % dy);
        let puntaje = pz * 1e10 + py * 1e5 + px + desperdicio / 1e5 - (ap.area / (dx * dy)) * 1e-6;
        if (this.reglas.balancear) {
          // Armado balanceado: a igual altura, prefiere la posición que deja el centro de gravedad más centrado
          const m = this.peso + art.peso;
          const cx = (this.sx + art.peso * (px + dx / 2)) / m, cy = (this.sy + art.peso * (py + dy / 2)) / m;
          const desv = Math.max(Math.abs(cx - this.L / 2) / this.L, Math.abs(cy - this.W / 2) / this.W);
          puntaje = pz * 1e10 + desv * 1e9 + (py * 1e3 + px) + desperdicio / 1e5;
        }
        if (!mejor || puntaje < mejor.puntaje) mejor = { x: px, y: py, z: pz, dx, dy, dz, ...ap, puntaje };
      }
    }
    return mejor;
  }

  poner(info, pos, contador) {
    const art = info.art;
    const caja = {
      art, codigo: art.codigo, x: pos.x, y: pos.y, z: pos.z, dx: pos.dx, dy: pos.dy, dz: pos.dz,
      carga: 0, soportes: pos.soportes || [], area: pos.area || pos.dx * pos.dy,
      orden: this.cajas.length + 1, ordenGlobal: contador.global++, ubicacion: info.ubicacion || '',
      secuencia: info.secuencia || 0, ia: info.ia ?? null, clase: info.clase || null, porCapas: !!pos.porCapas,
    };
    this.cajas.push(caja);
    this.celdas(caja.x, caja.y, caja.dx, caja.dy, (k) => { if (!this.rejilla.has(k)) this.rejilla.set(k, []); this.rejilla.get(k).push(caja); });
    this.peso += art.peso;
    this.sx += art.peso * (caja.x + caja.dx / 2); this.sy += art.peso * (caja.y + caja.dy / 2);
    this.altura = Math.max(this.altura, caja.z + caja.dz);
    // Peso hacia abajo
    if (caja.soportes.length) {
      for (const [c, k] of this.cargaExtra(caja.soportes, caja.area, art.peso)) {
        c.carga += k;
        if (c.carga > limiteCarga(c.art, this.reglas) + 1e-9 && !c.sobrecargada) {
          c.sobrecargada = true;
          contador.sobrecarga.push(`${c.art.nombre || c.codigo}${c.ubicacion ? ` (${c.ubicacion})` : ''}`);
        }
      }
      if (caja.soportes.some(([c]) => info.ia != null && c.ia != null && c.ia < info.ia - 0.1)) contador.inversiones++;
      if (!art.delicado && caja.soportes.some(([c]) => c.art.delicado)) contador.sobreDelicado++;
    }
    // Puntos extremos nuevos y sus proyecciones
    const { x, y, z, dx, dy, dz } = caja;
    const nuevos = [[x + dx, y, z], [x, y + dy, z], [x, y, z + dz]];
    for (const p of nuevos) this.agregarPunto(...p);
    this.agregarPunto(...this.proyectar(x + dx, y, z, 'y'));
    this.agregarPunto(...this.proyectar(x + dx, y, z, 'z'));
    this.agregarPunto(...this.proyectar(x, y + dy, z, 'x'));
    this.agregarPunto(...this.proyectar(x, y + dy, z, 'z'));
    this.agregarPunto(...this.proyectar(x, y, z + dz, 'x'));
    this.agregarPunto(...this.proyectar(x, y, z + dz, 'y'));
    // Quitar los puntos que quedaron dentro de la caja nueva (solo los de su altura)
    if (this.puntos.length > 64) {
      this.puntos = this.puntos.filter((p) => {
        const dentro = p[0] >= x && p[0] < x + dx && p[1] >= y && p[1] < y + dy && p[2] >= z && p[2] < z + dz;
        if (dentro) this.clavesPuntos.delete(`${p[0]},${p[1]},${p[2]}`);
        return !dentro;
      });
    }
    return caja;
  }
}

// ¿Cada caja de las capas de arriba queda apoyada sobre la capa de abajo?
function capasApoyadas(col, minimo) {
  for (const c of col) {
    if (c.z === 0) continue;
    let area = 0;
    for (const s of col) {
      if (s.z + s.dz !== c.z) continue;
      const ox = Math.min(c.x + c.dx, s.x + s.dx) - Math.max(c.x, s.x);
      const oy = Math.min(c.y + c.dy, s.y + s.dy) - Math.max(c.y, s.y);
      if (ox > 0 && oy > 0) area += ox * oy;
    }
    if (area / (c.dx * c.dy) < minimo - 1e-9) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------------------------
// Construcción por capas: apila capas completas de un artículo sobre un piso plano.
function intentarCapas(est, grupo, contador) {
  const art = grupo.info.art;
  if (art.delicado) return 0; // lo delicado no se arma por capas (va arriba, caja por caja)
  const palet = est.palet;
  const restoAltura = est.H - est.pisoPlano;
  const restoPeso = palet.cargaMax ? palet.cargaMax - est.peso : Infinity;
  if (restoAltura <= 0 || restoPeso <= art.peso) return 0;
  const sub = { ...palet, alturaMaxTotal: palet.altoBase + restoAltura, cargaMax: Number.isFinite(restoPeso) ? restoPeso : 0, tara: 0 };
  // Primero entrelazado (más estable); si alguna capa queda con poco apoyo, columnas rectas.
  let r = paletMono(art, sub, { cantidad: grupo.cantidad, limiteMs: 250 });
  if (r.colocaciones?.length && !capasApoyadas(r.colocaciones, est.reglas.soporteMinimo)) r = paletMono(art, sub, { cantidad: grupo.cantidad, limiteMs: 250, patron: 'columna' });
  if (!r.colocaciones?.length || !r.cajasPorCapa || !capasApoyadas(r.colocaciones, est.reglas.soporteMinimo)) return 0;
  // Si encima del piso ya hay cajas, la capa nueva tiene que apoyarse bien y no aplastar a nadie.
  let capas = Math.floor(r.colocaciones.length / r.cajasPorCapa);
  if (art.maxCajasEncima) capas = Math.min(capas, art.maxCajasEncima + 1);
  if (capas < 1) return 0;
  const lista = r.colocaciones.slice(0, capas * r.cajasPorCapa).sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  const off = palet.voladizoMax || 0;
  const pos = lista.map((c) => ({ x: c.x + off, y: c.y + off, z: c.z + est.pisoPlano, dx: c.dx, dy: c.dy, dz: c.dz }));
  // Revisión: la primera capa sobre lo que ya hay
  const extraTotal = new Map();
  for (const p of pos) {
    if (p.z !== est.pisoPlano) continue;
    if (est.choca(p.x, p.y, p.z, p.dx, p.dy, p.dz)) return 0;
    const ap = est.apoyo(p.x, p.y, p.z, p.dx, p.dy);
    if (ap.area / (p.dx * p.dy) < est.reglas.soporteMinimo - 1e-9) return 0;
    if (ap.soportes.some(([c]) => c.art.delicado)) return 0;
    p.area = ap.area; p.soportes = ap.soportes;
    // Peso de toda la columna de capas que queda encima de esta caja de la primera capa
    const pesoColumna = art.peso * capas;
    if (ap.soportes.length) for (const [c, k] of est.cargaExtra(ap.soportes, ap.area, pesoColumna)) extraTotal.set(c, (extraTotal.get(c) || 0) + k);
  }
  for (const [c, k] of extraTotal) if (c.carga + k > limiteCarga(c.art, est.reglas) + 1e-9) return 0;
  // Colocar capa por capa (las de arriba se apoyan en las de abajo)
  for (const p of pos) {
    const ap = p.soportes ? { area: p.area, soportes: p.soportes } : est.apoyo(p.x, p.y, p.z, p.dx, p.dy);
    est.poner(grupo.info, { ...p, ...ap, porCapas: true }, contador);
  }
  // El piso sigue plano solo si la capa cubre casi toda la estiba
  const huella = pos.filter((p) => p.z === pos[0].z).reduce((s, p) => s + p.dx * p.dy, 0);
  const altoCapas = capas * r.colocaciones[0].dz;
  est.pisoPlano += altoCapas;
  est.cubrePiso = huella / (est.L * est.W) >= 0.9;
  return lista.length;
}

// ---------------------------------------------------------------------------------------------
// Resumen de una estiba: peso, altura, ocupación, centro de gravedad y clases.
function resumen(est, palet, reglas) {
  const tara = palet.tara || 0;
  let sx = 0, sy = 0, sz = 0, m = 0, vol = 0;
  const clases = { BASE: 0, MEDIO: 0, TOPE: 0, SIN: 0 };
  for (const c of est.cajas) {
    const p = c.art.peso;
    sx += p * (c.x + c.dx / 2); sy += p * (c.y + c.dy / 2); sz += p * (palet.altoBase + c.z + c.dz / 2);
    m += p; vol += c.dx * c.dy * c.dz;
    clases[c.clase || 'SIN'] = (clases[c.clase || 'SIN'] || 0) + 1;
  }
  const M = m + tara;
  const cg = M > 0
    ? { x: (sx + tara * palet.largo / 2) / M, y: (sy + tara * palet.ancho / 2) / M, z: (sz + tara * palet.altoBase / 2) / M }
    : { x: palet.largo / 2, y: palet.ancho / 2, z: 0 };
  const desv = Math.max(Math.abs(cg.x - palet.largo / 2) / palet.largo, Math.abs(cg.y - palet.ancho / 2) / palet.ancho);
  const util = palet.largo * palet.ancho * (palet.alturaMaxTotal - palet.altoBase);
  const altura = est.altura;
  const cajas = est.cajas.map((c) => {
    const centro = c.z + c.dz / 2;
    const nivelAltura = altura > 0 ? (centro < altura / 3 ? 'abajo' : centro < (2 * altura) / 3 ? 'medio' : 'arriba') : 'abajo';
    return {
      codigo: c.codigo, nombre: c.art.nombre, x: c.x - (palet.voladizoMax || 0), y: c.y - (palet.voladizoMax || 0), z: c.z,
      dx: c.dx, dy: c.dy, dz: c.dz, orden: c.orden, ordenGlobal: c.ordenGlobal, ubicacion: c.ubicacion,
      secuencia: c.secuencia, peso: c.art.peso, clase: c.clase, ia: c.ia, nivelAltura, porCapas: c.porCapas,
      delicado: !!c.art.delicado, liquido: !!c.art.liquido, bulto: c.art.empaque === 'BULTO',
      sobrecargada: !!c.sobrecargada, carga: Math.round(c.carga * 10) / 10,
    };
  });
  return {
    numero: est.numero,
    cajas,
    totalCajas: cajas.length,
    pesoTotal: Math.round(M * 10) / 10,
    alturaTotal: palet.altoBase + altura,
    usoVolumen: util > 0 ? vol / util : 0,
    cg,
    desviacionCG: Math.round(desv * 1000) / 1000,
    cgFuera: desv > reglas.desviacionCGMax,
    clases,
  };
}

// Si el centro de gravedad queda corrido, prueba reflejar (en largo, en ancho o en ambos) la parte
// de la estiba que va de cierta altura hacia arriba. Solo se acepta si todo sigue apoyado y sin choques.
function corregirCG(est, palet, reglas) {
  if (est.cajas.length < 2) return;
  let actual = resumen(est, palet, reglas);
  if (!actual.cgFuera) return;
  const cortes = [...new Set(est.cajas.map((c) => c.z))].sort((a, b) => b - a).slice(0, 16);
  const original = new Map(est.cajas.map((c) => [c, [c.x, c.y]]));
  let mejor = { desv: actual.desviacionCG, corte: null, modo: null };
  // modo: 'x', 'y', 'xy' (reflejar) o 'c1' / 'c05' (correr hacia el centro todo o la mitad)
  const aplicar = (corte, modo) => {
    let ox = 0, oy = 0;
    if (corte !== null && modo && modo[0] === 'c') {
      const parte = est.cajas.filter((c) => c.z >= corte);
      let m = 0, sx = 0, sy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const c of parte) {
        const [x, y] = original.get(c);
        m += c.art.peso; sx += c.art.peso * (x + c.dx / 2); sy += c.art.peso * (y + c.dy / 2);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + c.dx); y1 = Math.max(y1, y + c.dy);
      }
      const f = modo === 'c1' ? 1 : 0.5;
      ox = Math.round(Math.max(-x0, Math.min(est.L - x1, (est.L / 2 - sx / m) * f)));
      oy = Math.round(Math.max(-y0, Math.min(est.W - y1, (est.W / 2 - sy / m) * f)));
    }
    for (const c of est.cajas) {
      const [x, y] = original.get(c);
      const mueve = corte !== null && c.z >= corte;
      if (mueve && modo && modo[0] === 'c') { c.x = x + ox; c.y = y + oy; continue; }
      c.x = mueve && modo.includes('x') ? est.L - x - c.dx : x;
      c.y = mueve && modo.includes('y') ? est.W - y - c.dy : y;
    }
  };
  const valido = (corte) => {
    const arriba = est.cajas.filter((c) => c.z >= corte);
    const abajo = est.cajas.filter((c) => c.z < corte);
    for (const c of arriba) {
      if (c.x < 0 || c.y < 0 || c.x + c.dx > est.L || c.y + c.dy > est.W) return false;
      if (abajo.some((s) => c.x < s.x + s.dx && s.x < c.x + c.dx && c.y < s.y + s.dy && s.y < c.y + c.dy && c.z < s.z + s.dz && s.z < c.z + c.dz)) return false;
      if (c.z === 0) continue;
      let area = 0; let sobreDelicado = false;
      for (const s of est.cajas) {
        if (s === c || s.z + s.dz !== c.z) continue;
        const ox = Math.min(c.x + c.dx, s.x + s.dx) - Math.max(c.x, s.x);
        const oy = Math.min(c.y + c.dy, s.y + s.dy) - Math.max(c.y, s.y);
        if (ox > 0 && oy > 0) { area += ox * oy; if (s.art.delicado && !c.art.delicado) sobreDelicado = true; }
      }
      if (area / (c.dx * c.dy) < reglas.soporteMinimo - 1e-9 || sobreDelicado) return false;
    }
    return true;
  };
  for (const corte of cortes) {
    for (const modo of ['x', 'y', 'xy', 'c1', 'c05']) {
      aplicar(corte, modo);
      if (!valido(corte)) continue;
      const r = resumen(est, palet, reglas);
      if (r.desviacionCG < mejor.desv - 1e-6) mejor = { desv: r.desviacionCG, corte, modo };
    }
  }
  aplicar(mejor.corte, mejor.modo || '');
  if (mejor.corte !== null) recalcularApoyos(est);
}

// Después de mover cajas: rehacer la rejilla, los apoyos y las cargas.
function recalcularApoyos(est) {
  est.rejilla = new Map();
  for (const c of est.cajas) est.celdas(c.x, c.y, c.dx, c.dy, (k) => { if (!est.rejilla.has(k)) est.rejilla.set(k, []); est.rejilla.get(k).push(c); });
  for (const c of est.cajas) { c.carga = 0; const ap = est.apoyo(c.x, c.y, c.z, c.dx, c.dy); c.soportes = ap.soportes; c.area = ap.area || c.dx * c.dy; }
  for (const c of [...est.cajas].sort((a, b) => a.z - b.z)) {
    if (c.soportes.length) for (const [s, k] of est.cargaExtra(c.soportes, c.area, c.art.peso)) s.carga += k;
  }
}

// Orden de armado "óptimo": pesado y resistente abajo, delicado al final, cajas iguales juntas.
export function ordenOptimo(cajas) {
  return [...cajas].sort((a, b) => (Number(a.art.delicado) - Number(b.art.delicado))
    || ((RANGO_CLASE[a.clase] ?? 1) - (RANGO_CLASE[b.clase] ?? 1))
    || ((b.ia ?? 0) - (a.ia ?? 0))
    || (b.art.peso - a.art.peso)
    || ((b.art.largo * b.art.ancho) - (a.art.largo * a.art.ancho))
    || String(a.art.codigo).localeCompare(String(b.art.codigo)));
}

// Reparte las cajas en n estibas para que todas queden con base pesada y alturas parecidas:
// cada artículo se divide entre las estibas (la caja que sobra va a la que lleva menos peso).
function repartir(cajas, n) {
  const partes = Array.from({ length: n }, () => ({ cajas: [], peso: 0, volumen: 0 }));
  const grupos = new Map();
  for (const c of cajas) { if (!grupos.has(c.art.codigo)) grupos.set(c.art.codigo, []); grupos.get(c.art.codigo).push(c); }
  for (const lista of grupos.values()) {
    const base = Math.floor(lista.length / n);
    let resto = lista.length - base * n;
    let i = 0;
    const orden = [...partes].sort((a, b) => a.peso - b.peso || a.volumen - b.volumen);
    for (const p of orden) {
      const k = base + (resto > 0 ? 1 : 0);
      if (resto > 0) resto--;
      for (let j = 0; j < k; j++) {
        const c = lista[i++];
        p.cajas.push(c); p.peso += c.art.peso; p.volumen += c.art.largo * c.art.ancho * c.art.alto;
      }
    }
  }
  return partes.map((p) => ordenOptimo(p.cajas));
}

// ---------------------------------------------------------------------------------------------
// Generador principal. entrada: { cajas:[{ art, ia, clase, secuencia, ubicacion }], palet, reglas, opciones }
// opciones: { estibas: 1|2, orden: 'ruta'|'optimo', lote: 40, topeMs: 15000, evitarSobrecarga }
// Produce { hechas, total } cada lote y devuelve el resultado completo.
export function* armarPasos(entrada) {
  const inicio = Date.now();
  const palet = entrada.palet;
  const reglas = { ...REGLAS_BASE, ...(entrada.reglas || {}) };
  const op = { estibas: 1, orden: 'optimo', lote: 40, topeMs: 15000, ...(entrada.opciones || {}) };
  const nEst = op.estibas === 2 ? 2 : 1;
  const estricto = op.evitarSobrecarga ?? op.orden !== 'ruta';
  const contador = { global: 1, sobrecarga: [], inversiones: 0, sobreDelicado: 0 };
  const noCaben = [];
  const pendientes = [];
  const total = entrada.cajas.length;
  let hechas = 0;
  let recortado = false;
  const estibas = [];
  const nueva = () => { const e = new Estiba(estibas.length + 1, palet, reglas); estibas.push(e); return e; };

  const valida = (info) => {
    const a = info.art;
    if (!a || !a.largo || !a.ancho || !a.alto || !a.peso) { noCaben.push(info.ubicacion || a?.codigo || '?'); return false; }
    const L = palet.largo + 2 * (palet.voladizoMax || 0), W = palet.ancho + 2 * (palet.voladizoMax || 0), H = palet.alturaMaxTotal - palet.altoBase;
    if (!orientaciones(a).some(([dx, dy, dz]) => dx <= L && dy <= W && dz <= H) || (palet.cargaMax && a.peso > palet.cargaMax)) {
      noCaben.push(`${a.nombre || a.codigo}${info.ubicacion ? ` (${info.ubicacion})` : ''}`); return false;
    }
    return true;
  };

  if (op.orden === 'ruta') {
    // Caja por caja en el orden de la ruta (lo primero recogido queda abajo); con 2 estibas a la vez.
    const cajas = [...entrada.cajas].sort((a, b) => (a.secuencia || 0) - (b.secuencia || 0));
    for (let i = 0; i < nEst; i++) nueva();
    for (const info of cajas) {
      if (Date.now() - inicio > op.topeMs) { recortado = true; pendientes.push(info); continue; }
      hechas++;
      if (!valida(info)) continue;
      let elegido = null;
      for (const est of estibas) {
        const pos = est.buscar(info.art, estricto);
        if (!pos) continue;
        const alturaFinal = Math.max(est.altura, pos.z + pos.dz);
        const clave = pos.z * 1e6 + alturaFinal * 10 + est.peso / 1000;
        if (!elegido || clave < elegido.clave) elegido = { est, pos, clave };
      }
      if (!elegido) {
        const est = nueva();
        const pos = est.buscar(info.art, false);
        if (!pos) { noCaben.push(info.ubicacion || info.art.codigo); continue; }
        elegido = { est, pos };
      }
      elegido.est.poner(info, elegido.pos, contador);
      if (hechas % op.lote === 0) yield { hechas, total };
    }
  } else {
    // Óptimo: se reparte entre las estibas pedidas y cada una se arma por capas + puntos extremos.
    const validas = entrada.cajas.filter(valida);
    const partes = repartir(validas, nEst);
    let colaSobrantes = [];
    const armarUna = function* (est, lista) {
      const sobran = [];
      // 1) Capas completas mientras el piso siga plano
      const grupos = [];
      for (const info of lista) {
        const g = grupos[grupos.length - 1];
        if (g && g.info.art.codigo === info.art.codigo) g.cajas.push(info); else grupos.push({ info, cajas: [info] });
      }
      let i = 0;
      const resto = [];
      for (; i < grupos.length; i++) {
        const g = grupos[i];
        if (est.pisoPlano > 0 && !est.cubrePiso) break;
        if (est.cajas.length && est.altura > est.pisoPlano) break;
        const puestas = intentarCapas(est, { info: g.info, cantidad: g.cajas.length }, contador);
        if (!puestas) break;
        // Las cajas puestas por capas toman los datos de su información original
        for (let k = 0; k < puestas; k++) {
          const c = est.cajas[est.cajas.length - puestas + k];
          const inf = g.cajas[k];
          c.ubicacion = inf.ubicacion || ''; c.secuencia = inf.secuencia || 0; c.ia = inf.ia ?? null; c.clase = inf.clase || null;
        }
        hechas += puestas;
        if (puestas < g.cajas.length) { resto.push(...g.cajas.slice(puestas)); i++; break; }
        yield { hechas, total };
      }
      for (; i < grupos.length; i++) resto.push(...grupos[i].cajas);
      // 2) El resto caja por caja con puntos extremos (sigue el orden óptimo)
      for (const info of ordenOptimo(resto)) {
        if (Date.now() - inicio > op.topeMs) { recortado = true; pendientes.push(info); continue; }
        hechas++;
        const pos = est.buscar(info.art, estricto) || (estricto ? null : est.buscar(info.art, false));
        if (pos) est.poner(info, pos, contador); else { hechas--; sobran.push(info); }
        if (hechas % op.lote === 0) yield { hechas, total };
      }
      return sobran;
    };
    for (const lista of partes) {
      const est = nueva();
      colaSobrantes.push(...(yield* armarUna(est, lista)));
    }
    // 3) Lo que no cupo: primero en las estibas que ya existen, luego en estibas nuevas.
    let guard = 0;
    while (colaSobrantes.length && guard++ < 200) {
      const otra = [];
      for (const info of ordenOptimo(colaSobrantes)) {
        let puesto = false;
        for (const est of estibas) {
          const pos = est.buscar(info.art, estricto);
          if (pos) { est.poner(info, pos, contador); hechas++; puesto = true; break; }
        }
        if (!puesto) otra.push(info);
      }
      if (!otra.length) break;
      const est = nueva();
      colaSobrantes = yield* armarUna(est, ordenOptimo(otra));
      if (colaSobrantes.length === otra.length) { // ni en una estiba vacía cabe: no insistir
        for (const info of colaSobrantes) noCaben.push(info.ubicacion || info.art.codigo);
        break;
      }
    }
    for (const est of estibas) corregirCG(est, palet, reglas);
    // Orden de armado conjunto: las estibas crecen a la vez (por altura)
    const todas = estibas.flatMap((e) => e.cajas.map((c) => ({ c, e })));
    todas.sort((a, b) => a.c.z - b.c.z || a.c.orden - b.c.orden || a.e.numero - b.e.numero);
    todas.forEach((x, i) => { x.c.ordenGlobal = i + 1; });
    for (const est of estibas) {
      est.cajas.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
      est.cajas.forEach((c, i) => { c.orden = i + 1; });
    }
  }

  const res = estibas.filter((e) => e.cajas.length || estibas.length <= nEst).map((e) => resumen(e, palet, reglas));
  return {
    metodo: op.orden === 'ruta' ? 'ruta (puntos extremos)' : 'capas + puntos extremos',
    estibas: res,
    totalCajas: total,
    colocadas: res.reduce((s, e) => s + e.totalCajas, 0),
    estibasExtra: Math.max(0, res.length - nEst),
    inversiones: contador.inversiones,
    sobrecarga: contador.sobrecarga,
    sobreDelicado: contador.sobreDelicado,
    noCaben,
    pendientes: pendientes.length,
    recortado,
    ms: Date.now() - inicio,
  };
}

// Versión sin pausas (para pruebas y cálculos pequeños).
export function armar(entrada) {
  const g = armarPasos(entrada);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

// Arma las cajas de un pedido con varias zonas (alimentos, no alimentos, frío…) en grupos aparte.
export function cajasDePedido(lineas, info, { separar = true, grupoDe = (s) => s || 'Pedido', maxCajas = 3000 } = {}) {
  const grupos = new Map();
  const faltantes = [];
  let total = 0;
  for (const l of lineas) {
    const d = info.get(l.codigo);
    if (!d || !d.art.largo || !d.art.ancho || !d.art.alto || !d.art.peso) { faltantes.push(l.codigo); continue; }
    const g = separar ? grupoDe(d.seccion) : 'Pedido';
    if (!grupos.has(g)) grupos.set(g, []);
    const n = Math.min(Math.round(l.cajas) || 0, maxCajas - total);
    total += n;
    for (let i = 0; i < n; i++) grupos.get(g).push({ art: d.art, ia: d.ia, clase: d.clase, secuencia: d.secuencia || 0, ubicacion: d.ubicacion || '' });
  }
  return { grupos, faltantes, recortado: total >= maxCajas };
}
