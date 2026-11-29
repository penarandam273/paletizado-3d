// Pide el armado al Web Worker (fuera de la pantalla). Si el equipo no tiene Workers de módulo,
// calcula en la pantalla por partes, cediendo el turno para que no se congele.
// Uso: const r = await armarEnSegundoPlano(datos, { alProgreso, senal });  (senal = AbortController.signal)

import { calcularArmadoPorPartes } from './armado-comun.js';

let trabajador = null;
let siguienteId = 1;
const pendientes = new Map();

function crearTrabajador() {
  try {
    const w = new Worker(new URL('./trabajador.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => {
      const m = e.data || {};
      const p = pendientes.get(m.id);
      if (!p) return;
      if (m.tipo === 'progreso') p.alProgreso?.({ hechas: m.hechas, total: m.total });
      else if (m.tipo === 'listo') { pendientes.delete(m.id); p.ok(m.resultado); }
      else if (m.tipo === 'error') { pendientes.delete(m.id); p.mal(new Error(m.mensaje)); }
    };
    w.onerror = (e) => {
      // Si el Worker no arranca (equipo viejo), todo lo pendiente se calcula en la pantalla.
      e.preventDefault?.();
      const lista = [...pendientes.values()];
      pendientes.clear();
      try { w.terminate(); } catch { /* nada */ }
      trabajador = false;
      for (const p of lista) calcularArmadoPorPartes(p.datos, p.alProgreso, p.senal).then(p.ok, p.mal);
    };
    return w;
  } catch {
    return false;
  }
}

// Termina el Worker (para cancelar de verdad un cálculo largo) y lo vuelve a crear la próxima vez.
function reiniciar() {
  if (trabajador) { try { trabajador.terminate(); } catch { /* nada */ } }
  trabajador = null;
}

export function hayTrabajador() {
  if (trabajador === null) trabajador = typeof Worker !== 'undefined' ? crearTrabajador() : false;
  return !!trabajador;
}

export function armarEnSegundoPlano(datos, { alProgreso, senal } = {}) {
  if (!hayTrabajador()) return calcularArmadoPorPartes(datos, alProgreso, senal);
  return new Promise((ok, mal) => {
    const id = siguienteId++;
    pendientes.set(id, { ok, mal, alProgreso, datos, senal });
    senal?.addEventListener('abort', () => {
      if (!pendientes.has(id)) return;
      pendientes.delete(id);
      reiniciar();
      for (const [, p] of pendientes) p.mal(new DOMException('Cancelado', 'AbortError'));
      pendientes.clear();
      mal(new DOMException('Cancelado', 'AbortError'));
    }, { once: true });
    trabajador.postMessage({ id, ...datos });
  });
}
