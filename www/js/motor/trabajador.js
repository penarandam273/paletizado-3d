// Web Worker del armado: calcula fuera de la pantalla para que la app nunca se congele.
// Recibe { id, cajas, palet, reglas, motor: 'actual'|'nuevo', opciones: { estibas, orden, lote, topeMs } }
// y responde { id, tipo: 'progreso', hechas, total } … { id, tipo: 'listo', resultado } o { id, tipo: 'error', mensaje }.
// Funciona sin internet: solo usa los módulos del motor que vienen dentro de la app.

import { calcularArmado } from './armado-comun.js';

self.onmessage = (e) => {
  const d = e.data || {};
  try {
    const resultado = calcularArmado(d, (avance) => self.postMessage({ id: d.id, tipo: 'progreso', ...avance }));
    self.postMessage({ id: d.id, tipo: 'listo', resultado });
  } catch (err) {
    self.postMessage({ id: d.id, tipo: 'error', mensaje: err?.message || String(err) });
  }
};
