// Conversación del agente: memoria, preguntas cortas, tareas grandes paso a paso y, cuando hay señal,
// la biblioteca en Google Drive y la IA de la nube. Sin internet funciona igual con las reglas y la biblioteca local.
import { responder, noSupo } from './agente.js';
import { entenderTarea, correrTarea, hechosParaIA } from './agente-tareas.js';
import { especialista, responderEspecialista, rolParaIA, fichaDirecta } from './agente-especialistas.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Respuestas que vale la pena mejorar con la biblioteca de Drive o la IA (si hay señal).
const ABIERTA = /^(por que|porque|explica|explicame|compara|que opinas|que me recomiendas|ayudame|dame ideas|como mejoro|resume|redacta|escribe)/;

/**
 * Atiende un mensaje y devuelve los mensajes del agente para el chat.
 * opciones: { enLinea(): bool, llamar(accion, datos): Promise, alAvanzar(mensajeParcial), historial: [{de, texto}] }
 */
export async function conversar(texto, ctx, mem, opciones = {}) {
  const { enLinea = () => false, llamar = null, alAvanzar = () => {}, historial = [] } = opciones;
  const esp = especialista(opciones.especialista);
  const firma = esp.id !== 'general' ? `${esp.icono} ${esp.corto}` : '';
  const limpio = String(texto || '').trim();
  if (!limpio) return [];

  // 0) Con un especialista: si la pregunta es claramente una de sus fichas (y no una orden), la responde directo
  const directa = fichaDirecta(limpio, esp);
  if (directa) return [{ de: 'agente', texto: directa, fuente: `Especialista: ${esp.nombre}` }];

  // 1) Tareas grandes (o la respuesta a una pregunta que hizo el agente)
  const t = entenderTarea(limpio, ctx, mem);
  if (t?.pregunta) return [{ de: 'agente', texto: [t.pregunta.texto], opciones: t.pregunta.opciones }];
  if (t?.tarea) {
    const parcial = { de: 'agente', texto: [`${t.tarea.titulo}:`], pasos: [] };
    const fin = await correrTarea(t.tarea, (pasos) => { parcial.pasos = pasos.map((p) => ({ ...p })); alAvanzar(parcial); });
    const msg = { ...parcial, pasos: fin.pasos, acciones: fin.acciones, tarea: t.tarea.tipo };
    const ok = fin.pasos.filter((p) => p.estado === 'listo').length;
    msg.texto = [`${t.tarea.titulo}: ${ok === fin.pasos.length ? 'listo' : `${ok} de ${fin.pasos.length} pasos`}.`];
    // Aprende del proceso: guarda la lección en la nube (todos los celulares la reciben). Sin señal no pasa nada.
    if (fin.leccion && llamar && enLinea()) llamar('leccion', fin.leccion).catch(() => {});
    return [msg];
  }

  // 2) Reglas y biblioteca local (siempre, sin internet). Con un especialista elegido, primero sus fichas
  //    (salvo preguntas sobre los datos de la app: pasillos, pedidos, avance…).
  const local = responder(limpio, ctx);
  const sinRespuesta = noSupo(local);
  const normal = limpio.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^[¿?¡!\s]+/, '');
  const tAbierta = ABIERTA.test(normal);
  const deDatos = /pasillo|pedido|posicion|cuanto falta|como voy|avance|que sigue|donde va|ubicacion \d|\d{2}-\d{3}/.test(normal);
  const delEspecialista = !deDatos ? responderEspecialista(limpio, esp) : null;
  if (delEspecialista && !tAbierta) return [{ de: 'agente', texto: delEspecialista, fuente: `Especialista: ${esp.nombre} (sin internet)` }];
  if (!sinRespuesta && !tAbierta) return [{ de: 'agente', texto: local, ...(firma ? { fuente: `Respondió el agente general (${firma} no tenía una ficha para esto)` } : {}) }];

  // 3) Con señal: IA de la nube (con los datos reales de la app y la biblioteca de Drive), o la biblioteca de Drive sola
  if (llamar && enLinea()) {
    try {
      const r = await llamar('agente_ia', { mensaje: limpio, hechos: rolParaIA(esp) + hechosParaIA(ctx, mem), historial: historial.slice(-8).map((m) => ({ de: m.de, texto: (m.texto || []).join(' ').slice(0, 600) })) });
      if (r?.texto) return [{ de: 'agente', texto: String(r.texto).split(/\n+/).map((x) => x.trim()).filter(Boolean), fuente: `${firma ? firma + ' · ' : ''}Respuesta con IA (${r.modelo})${r.fuentes?.length ? ' · biblioteca: ' + r.fuentes.slice(0, 2).join('; ') : ''}`, ia: true }];
    } catch (e) { /* sin IA configurada, sin cupo o sin señal: sigue con la biblioteca */ }
    try {
      const b = await llamar('biblioteca_buscar', { consulta: limpio, max: 2 });
      if (b?.trozos?.length) {
        const [x] = b.trozos;
        return [{ de: 'agente', texto: [`${x.titulo} › ${x.seccion}:`, ...String(x.texto).split(/\n+/).map((l) => l.replace(/^[#>*\s-]+/, '').trim()).filter(Boolean).slice(0, 10)], fuente: 'De la biblioteca en Google Drive' }];
      }
    } catch { /* sin señal */ }
  }
  if (delEspecialista) return [{ de: 'agente', texto: delEspecialista, fuente: `Especialista: ${esp.nombre}` }];
  return [{ de: 'agente', texto: local, noSupo: sinRespuesta }];
}

// Botón de una acción propuesta por el agente (ver pedido, ir a una pestaña, otra pregunta, marcar, exportar)
function botonAccion(a) {
  if (a.pedido) return `<button class="boton" data-ver-pedido="${esc(a.pedido)}">${esc(a.texto)}</button>`;
  if (a.marcar) return `<button class="boton${a.estado === 'VERIFICADA' ? '' : ' sec'}" data-marcar="${esc(a.marcar)}" data-estado="${esc(a.estado)}">${esc(a.texto)}</button>`;
  if (a.exportar) return `<button class="boton sec" data-exportar="${esc(a.exportar)}">${esc(a.texto)}</button>`;
  if (a.opc) return `<button class="boton sec" data-opc="${esc(a.opc)}">${esc(a.texto)}</button>`;
  return `<button class="boton sec" data-ir-tab="${esc(a.ir)}">${esc(a.texto)}</button>`;
}

const ICONO = { pendiente: '○', trabajando: '⏳', listo: '✓', error: '✗', omitido: '–' };

// HTML de un mensaje del chat (el texto siempre escapado).
export function htmlMensaje(m, i) {
  const partes = [`<div class="msg ${m.de}" data-i="${i}">`];
  for (const l of m.texto || []) partes.push(`<p>${esc(l)}</p>`);
  if (m.pasos?.length) {
    partes.push('<ol class="pasos-agente">');
    for (const p of m.pasos) {
      partes.push(`<li class="paso ${p.estado}"><b>${ICONO[p.estado] || ''} ${esc(p.titulo)}</b>${(p.lineas || []).map((l) => `<span>${esc(l)}</span>`).join('')}</li>`);
    }
    partes.push('</ol>');
  }
  if (m.opciones?.length) partes.push(`<div class="rapidas">${m.opciones.map((o) => `<button class="boton sec" data-opc="${esc(o.valor)}">${esc(o.texto)}</button>`).join('')}</div>`);
  if (m.acciones?.length) partes.push(`<div class="rapidas">${m.acciones.map(botonAccion).join('')}</div>`);
  if (m.fuente) partes.push(`<p class="nota">${esc(m.fuente)}</p>`);
  if (m.de === 'agente' && !m.pensando && i > 0) partes.push(`<div class="calificar"><button class="mini" data-calif="si" data-i="${i}" title="Me sirvió">👍</button><button class="mini" data-calif="no" data-i="${i}" title="No me sirvió: que la administración me enseñe">👎</button>${m.calificado ? `<span class="nota">${m.calificado === 'si' ? 'Gracias' : 'Anotado para aprender'}</span>` : ''}</div>`);
  partes.push('</div>');
  return partes.join('');
}
