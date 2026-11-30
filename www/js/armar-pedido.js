// «Armar a pedido en 3D»: elige un pedido, 1 o 2 estibas, y mira cómo se arma caja por caja.
// Módulo NUEVO y aparte: no cambia «Armar palets» ni el visor de siempre. El cálculo corre en un
// Web Worker (motor/trabajador.js) y la vista usa armado3d.js. Todo funciona sin internet.

import { leerListaPedido } from './motor/pedido.js';
import { grupoDeZona } from './motor/simulacion.js';
import { cajasDePedido } from './motor/armado.js';
import { armarEnSegundoPlano } from './motor/cliente.js';
import { topePorGrupo } from './motor/validacion.js';
import { crearVisorArmado, COLOR_CLASE } from './armado3d.js';
import { pedidoDePrueba, seccionesConArticulos, recorridoDePedido, reubicarParaPedido, compararArmados, filasPedido, lineasDeFilas, idPedidoPrueba, esPedidoPrueba } from './motor/recorrido.js';

const $ = (s, r = document) => r.querySelector(s);
const VEL = [1, 2, 5, 10, 25, 60];
const preferencias = () => { try { return JSON.parse(localStorage.getItem('paletizado:armadoTR') || '{}'); } catch { return {}; } };
const guardarPref = (p) => { try { localStorage.setItem('paletizado:armadoTR', JSON.stringify(p)); } catch { /* sin acceso */ } };

let sesion = null; // { visor, temporizador, controlador, observador }

// Los pedidos de prueba se guardan en «Pedidos» con número PRUEBA-… (igual que los que crea el agente).
let borrador = null; // pedido de prueba que se está armando en el formulario: { lineas, seccion, nombre }

function cerrar() {
  if (!sesion) return;
  clearTimeout(sesion.temporizador);
  sesion.controlador?.abort();
  sesion.observador?.disconnect();
  sesion.visor?.destruir();
  sesion = null;
}
export const cerrarArmadoTiempoReal = cerrar;

// ---------------- Tarjeta (HTML) ----------------
export function tarjetaArmarPedido(ctx) {
  const { estado, esc } = ctx;
  const p = preferencias();
  const arts = ctx.articulosMedidos();
  const cajasCalc = estado.pedidoCalc.filter((l) => arts.has(l.codigo)).reduce((s, l) => s + l.cajas, 0);
  const reales = new Map();
  for (const l of estado.pedidos || []) {
    const k = String(l.PEDIDO ?? '').trim();
    if (!k) continue;
    if (!reales.has(k)) reales.set(k, { tienda: l.TIENDA, cajas: 0, estibas: 1 });
    const g = reales.get(k); g.cajas += Number(l.CAJAS) || 0; if (Number(l.ESTIBAS_TAREA) === 2) g.estibas = 2;
  }
  const sel = (v, x) => (String(v) === String(x) ? 'selected' : '');
  return `<section class="tarjeta" id="armadoTR">
    <h2>Armar a pedido en 3D (tiempo real)</h2>
    <p class="nota">Elige un pedido y si la tarea lleva 1 o 2 estibas. La app calcula aparte (sin congelar la pantalla) y te muestra cómo se arma <b>caja por caja</b>: puedes pausar, avanzar, retroceder y tocar una caja para ver sus datos. Funciona sin internet.</p>
    <div class="fila">
      <label>Pedido<select id="apFuente">
        <option value="calc" ${sel(p.fuente, 'calc')}>El pedido de esta pantalla · ${cajasCalc} cajas</option>
        ${[...reales].map(([k, g]) => `<option value="real:${esc(k)}" ${sel(p.fuente, `real:${k}`)}>${esPedidoPrueba(k) ? '🧪 ' : 'Pedido '}${esc(k)} · ${esc(g.tienda || '')} · ${g.cajas} cajas${g.estibas === 2 ? ' · 2 estibas' : ''}</option>`).join('')}
        <option value="crear" ${sel(p.fuente, 'crear')}>➕ Crear pedido de prueba</option>
        <option value="escribir" ${sel(p.fuente, 'escribir')}>Escribir artículos y cajas</option>
      </select></label>
      <label>Estibas del pedido (máximo 2)<select id="apEstibas"><option value="2" ${sel(p.estibas, 2)}>2 estibas (máximo)</option><option value="1" ${sel(p.estibas, 1)}>1 estiba</option></select></label>
      <label>Orden<select id="apOrden"><option value="ruta" ${sel(p.orden, 'ruta')}>Ruta de picking (como recoge el operador)</option><option value="optimo" ${p.orden === 'ruta' ? '' : 'selected'}>Pesado primero (óptimo)</option></select></label>
      <label>Cálculo<select id="apMotor"><option value="actual" ${p.motor === 'nuevo' ? '' : 'selected'}>Motor actual (predeterminado)</option><option value="nuevo" ${sel(p.motor, 'nuevo')}>Nuevo: capas + puntos extremos (no aplasta)</option></select></label>
      <label class="check"><input type="checkbox" id="apSeparar" ${p.separar === false ? '' : 'checked'}> Alimentos y no alimentos aparte</label>
    </div>
    <div id="apPruebaCaja" ${p.fuente === 'crear' ? '' : 'hidden'}>${htmlCrearPrueba(ctx)}</div>
    <div id="apQuitarCaja" ${esPedidoPrueba(String(p.fuente || '').slice(5)) ? '' : 'hidden'}><button class="boton sec mini" type="button" id="apQuitarPrueba">Quitar este pedido de prueba</button></div>
    <div id="apEscribirCaja" ${p.fuente === 'escribir' ? '' : 'hidden'}>
      <p class="nota">Una línea por artículo medido: código y cajas. Ej: <code>7701234;10</code></p>
      <textarea id="apLista" rows="4" spellcheck="false" placeholder="CODIGO;CAJAS">${esc(p.lista || '')}</textarea>
    </div>
    <button class="boton" id="apArmar">▶ Armar en 3D</button>
    <div id="apProgreso" aria-live="polite"></div>
    <div id="apResultado"></div>
    <div id="apRuta"></div>
  </section>`;
}

// ---------------- Crear pedidos de prueba ----------------
function htmlCrearPrueba(ctx) {
  const { esc } = ctx;
  const info = ctx.infoArticulos();
  const secs = seccionesConArticulos(info);
  if (!info.size) return '<div class="aviso">Todavía no hay artículos medidos. Toma los datos de algunas posiciones (pestaña Tomar datos) y vuelve aquí.</div>';
  const arts = [...info.entries()].sort((a, b) => String(a[1].art.nombre).localeCompare(String(b[1].art.nombre)));
  const marcas = (d) => [d.art.empaque === 'BULTO' ? 'saco' : '', d.art.liquido ? 'líquido' : '', d.art.delicado ? 'delicado' : ''].filter(Boolean).join(' · ');
  return `<div class="ap-prueba">
    <h3>Pedido de prueba</h3>
    <p class="nota">Cualquier persona puede crear un pedido para practicar. Solo se usan artículos que ya tienen medidas y peso; el armado respeta peso, sacos (planos y abajo), líquidos (de pie y abajo) y delicados (arriba). Queda guardado en «Pedidos» como PRUEBA-…</p>
    <div class="fila">
      <label>Cajas<input type="number" id="apPrCajas" min="5" max="200" value="40" inputmode="numeric"></label>
      <label>Sección<select id="apPrSeccion"><option value="">Todas (${info.size} artículos)</option>${secs.map((x) => `<option value="${esc(x.seccion)}">${esc(x.seccion)} (${x.articulos})</option>`).join('')}</select></label>
      <button class="boton sec" type="button" id="apPrAzar">🎲 Generar pedido al azar</button>
    </div>
    <details class="mas" id="apPrElegir"><summary>Elegir los artículos yo mismo</summary>
      <label>Buscar<input type="search" id="apPrBuscar" placeholder="Nombre o código" autocomplete="off"></label>
      <div class="ap-lista-arts" id="apPrArts">${arts.map(([cod, d]) => `<label class="ap-art" data-buscar="${esc((d.art.nombre + ' ' + cod).toLowerCase())}">
        <span><b>${esc(d.art.nombre)}</b> <small>Cód. ${esc(cod)} · ${esc(String(d.art.peso))} kg · ${esc(d.clase || '')}${marcas(d) ? ' · ' + esc(marcas(d)) : ''}</small></span>
        <input type="number" min="0" max="200" value="0" inputmode="numeric" data-prcod="${esc(cod)}" aria-label="Cajas de ${esc(d.art.nombre)}"></label>`).join('')}</div>
      <button class="boton sec" type="button" id="apPrUsarElegidos">Usar los que elegí</button>
    </details>
    <div id="apPrVista"></div>
  </div>`;
}

function pintarBorrador(ctx, raiz) {
  const { esc } = ctx;
  const vista = $('#apPrVista', raiz);
  if (!vista) return;
  if (!borrador || !borrador.lineas.length) { vista.innerHTML = borrador?.aviso ? `<div class="aviso">${esc(borrador.aviso)}</div>` : ''; return; }
  const info = ctx.infoArticulos();
  const total = borrador.lineas.reduce((s, l) => s + l.cajas, 0);
  vista.innerHTML = `${borrador.aviso ? `<p class="nota">${esc(borrador.aviso)}</p>` : ''}
    <table class="tabla ap-borrador"><thead><tr><th>Artículo</th><th>Cajas</th></tr></thead><tbody>
    ${borrador.lineas.map((l, i) => `<tr><td>${esc(info.get(l.codigo)?.art.nombre || l.codigo)} <small>${esc(l.codigo)}</small></td><td><input type="number" min="0" max="200" value="${l.cajas}" data-bi="${i}" inputmode="numeric"></td></tr>`).join('')}
    </tbody><tfoot><tr><td><b>Total</b></td><td><b id="apPrTotal">${total}</b></td></tr></tfoot></table>
    <div class="fila"><label>Nombre<input id="apPrNombre" maxlength="40" value="${esc(borrador.nombre)}"></label>
    <button class="boton" type="button" id="apPrGuardar">Guardar y elegir este pedido</button></div>`;
  vista.querySelectorAll('[data-bi]').forEach((inp) => inp.addEventListener('change', () => {
    borrador.lineas[Number(inp.dataset.bi)].cajas = Math.max(0, Math.min(200, Math.round(Number(inp.value) || 0)));
    $('#apPrTotal', vista).textContent = borrador.lineas.reduce((s, l) => s + l.cajas, 0);
  }));
  $('#apPrGuardar', vista).addEventListener('click', () => {
    const lineas = borrador.lineas.filter((l) => l.cajas > 0);
    if (!lineas.length) { ctx.notificar?.('El pedido no tiene cajas.', 'error'); return; }
    const id = idPedidoPrueba();
    const nombre = ($('#apPrNombre', vista).value || '').trim() || 'Tienda de prueba';
    ctx.agregarPedido?.(filasPedido(lineas, ctx.infoArticulos(), { id, tienda: nombre, estibas: Number($('#apEstibas', raiz)?.value) === 2 ? 2 : 1 }));
    guardarPref({ ...preferencias(), fuente: `real:${id}` });
    borrador = null;
    ctx.notificar?.('Pedido de prueba guardado. Elige 1 o 2 estibas y toca «Armar en 3D».', 'ok');
    recargarTarjeta(ctx, raiz);
  });
}

// Vuelve a pintar la tarjeta (después de guardar o quitar un pedido de prueba) sin salir de la pestaña.
function recargarTarjeta(ctx, raiz) {
  const tmp = document.createElement('div');
  tmp.innerHTML = tarjetaArmarPedido(ctx);
  raiz.replaceWith(tmp.firstElementChild);
  conectarArmarPedido(ctx);
}

function conectarCrearPrueba(ctx, raiz) {
  const caja = $('#apPruebaCaja', raiz);
  if (!caja || !$('#apPrAzar', caja)) return;
  const info = ctx.infoArticulos();
  $('#apPrAzar', caja).addEventListener('click', () => {
    const seccion = $('#apPrSeccion', caja).value;
    const r = pedidoDePrueba(info, { cajas: Number($('#apPrCajas', caja).value) || 40, seccion, semilla: Date.now() });
    borrador = { lineas: r.lineas.map(({ codigo, cajas }) => ({ codigo, cajas })), seccion, aviso: r.aviso, nombre: `Prueba ${r.total} cajas${seccion ? ' · ' + seccion : ''}` };
    pintarBorrador(ctx, raiz);
  });
  $('#apPrBuscar', caja).addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    caja.querySelectorAll('.ap-art').forEach((l) => { l.hidden = !!q && !l.dataset.buscar.includes(q); });
  });
  $('#apPrUsarElegidos', caja).addEventListener('click', () => {
    const lineas = [...caja.querySelectorAll('[data-prcod]')].map((i) => ({ codigo: i.dataset.prcod, cajas: Math.max(0, Math.min(200, Math.round(Number(i.value) || 0))) })).filter((l) => l.cajas > 0);
    borrador = { lineas, seccion: '', aviso: lineas.length ? '' : 'Escribe cuántas cajas quieres de al menos un artículo.', nombre: `Prueba ${lineas.reduce((s, l) => s + l.cajas, 0)} cajas` };
    pintarBorrador(ctx, raiz);
  });
  pintarBorrador(ctx, raiz);
}


// ---------------- Lógica ----------------
export function conectarArmarPedido(ctx) {
  const raiz = $('#armadoTR');
  if (!raiz) return;
  cerrar();
  const guardarElecciones = () => guardarPref({
    fuente: $('#apFuente', raiz).value, estibas: Number($('#apEstibas', raiz).value), orden: $('#apOrden', raiz).value,
    motor: $('#apMotor', raiz).value, separar: $('#apSeparar', raiz).checked, lista: $('#apLista', raiz).value,
  });
  $('#apFuente', raiz).addEventListener('change', (e) => {
    $('#apEscribirCaja', raiz).hidden = e.target.value !== 'escribir';
    $('#apPruebaCaja', raiz).hidden = e.target.value !== 'crear';
    $('#apQuitarCaja', raiz).hidden = !(e.target.value.startsWith('real:') && esPedidoPrueba(e.target.value.slice(5)));
    guardarElecciones();
  });
  conectarCrearPrueba(ctx, raiz);
  $('#apQuitarPrueba', raiz)?.addEventListener('click', async () => {
    const id = $('#apFuente', raiz).value.slice(5);
    if (!esPedidoPrueba(id)) return;
    const ok = ctx.confirmar ? await ctx.confirmar(`¿Quitar el pedido de prueba ${id} de «Pedidos»? Solo se quitan los pedidos de prueba.`) : true;
    if (!ok) return;
    ctx.quitarPedido?.(id);
    guardarPref({ ...preferencias(), fuente: 'calc' });
    recargarTarjeta(ctx, raiz);
  });
  for (const id of ['#apEstibas', '#apOrden', '#apMotor', '#apSeparar', '#apLista']) $(id, raiz).addEventListener('change', guardarElecciones);
  $('#apArmar', raiz).addEventListener('click', () => {
    if ($('#apFuente', raiz).value === 'crear') { ctx.notificar?.('Primero guarda el pedido de prueba (botón «Guardar y elegir este pedido»).', 'error'); return; }
    guardarElecciones(); armar(ctx, raiz);
  });
  // Si la tarjeta desaparece (cambio de pestaña), se libera la vista 3D y se cancela el cálculo.
  const contenido = raiz.parentElement;
  if (contenido && typeof MutationObserver !== 'undefined') {
    const obs = new MutationObserver(() => { if (!document.body.contains(raiz)) { cerrar(); obs.disconnect(); } });
    obs.observe(document.body, { childList: true, subtree: true });
    sesion = { observador: obs };
  }
}

function lineasElegidas(ctx, raiz) {
  const { estado } = ctx;
  const arts = ctx.articulosMedidos();
  const fuente = $('#apFuente', raiz).value;
  if (fuente === 'calc') return { lineas: estado.pedidoCalc.filter((l) => arts.has(l.codigo)), avisos: [] };
  if (fuente === 'escribir') {
    const r = leerListaPedido($('#apLista', raiz).value, arts);
    const avisos = [];
    if (r.sinArticulo.length) avisos.push(`No encontré entre los medidos: ${r.sinArticulo.slice(0, 10).join(', ')}`);
    if (r.sinCantidad.length) avisos.push(`Sin cantidad: ${r.sinCantidad.slice(0, 10).join(', ')}`);
    return { lineas: r.lineas, avisos };
  }
  if (fuente === 'crear') return { lineas: [], avisos: ['Guarda primero el pedido de prueba.'] };
  const id = fuente.slice(5);
  const r = lineasDeFilas((estado.pedidos || []).filter((l) => String(l.PEDIDO ?? '').trim() === id), arts);
  return { lineas: r.lineas, avisos: r.sinArticulo.length ? [`Sin medidas (no se arman): ${r.sinArticulo.slice(0, 10).join(', ')}`] : [] };
}

async function armar(ctx, raiz) {
  const { estado, esc, fmt } = ctx;
  const prog = $('#apProgreso', raiz);
  const salida = $('#apResultado', raiz);
  cerrar();
  const obs = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => { if (!document.body.contains(raiz)) cerrar(); }) : null;
  obs?.observe(document.body, { childList: true, subtree: true });
  sesion = { observador: obs, controlador: new AbortController() };
  const { lineas, avisos } = lineasElegidas(ctx, raiz);
  if (!lineas.length) {
    salida.innerHTML = `<div class="aviso">El pedido no tiene artículos medidos. ${avisos.map(esc).join(' ')}</div>`;
    return;
  }
  const { grupos, faltantes, recortado } = cajasDePedido(lineas, ctx.infoArticulos(), { separar: $('#apSeparar', raiz).checked, grupoDe: grupoDeZona });
  // Regla del CEDI: un pedido se arma en MÁXIMO 2 estibas. Con alimentos y no alimentos aparte, 1 estiba cada uno.
  const estibasPedido = Number($('#apEstibas', raiz).value) === 2 ? 2 : 1;
  const tope = topePorGrupo(grupos.size, Math.max(estibasPedido, Math.min(2, grupos.size)));
  const opciones = { estibas: tope.porGrupo, maxEstibas: tope.porGrupo, orden: $('#apOrden', raiz).value === 'ruta' ? 'ruta' : 'optimo', topeMs: 20000 };
  const motor = $('#apMotor', raiz).value === 'nuevo' ? 'nuevo' : 'actual';
  const totalCajas = [...grupos.values()].reduce((s, g) => s + g.length, 0);
  const boton = $('#apArmar', raiz);
  boton.disabled = true;
  salida.innerHTML = '';
  const ruta = $('#apRuta', raiz); if (ruta) ruta.innerHTML = '';
  prog.innerHTML = `<div class="ap-progreso"><div class="ap-barra"><i style="width:0%"></i></div>
    <span id="apPct">Calculando… 0 de ${totalCajas} cajas</span>
    <button class="boton sec mini" id="apCancelar">Cancelar</button></div>`;
  $('#apCancelar', prog).addEventListener('click', () => sesion?.controlador?.abort());
  const t0 = performance.now();
  const resultados = [];
  let hechasAntes = 0;
  try {
    for (const [zona, cajas] of grupos) {
      const r = await armarEnSegundoPlano({ cajas, palet: estado.palet, reglas: estado.reglas, motor, opciones }, {
        senal: sesion.controlador.signal,
        alProgreso: ({ hechas }) => {
          const h = hechasAntes + (hechas || 0);
          const pct = Math.round((h / Math.max(1, totalCajas)) * 100);
          const barra = $('.ap-barra i', prog); if (barra) barra.style.width = `${pct}%`;
          const t = $('#apPct', prog); if (t) t.textContent = `Calculando… ${h} de ${totalCajas} cajas`;
        },
      });
      hechasAntes += cajas.length;
      resultados.push({ zona, ...r });
    }
  } catch (err) {
    boton.disabled = false;
    prog.innerHTML = err?.name === 'AbortError' ? '<p class="nota">Cálculo cancelado.</p>' : `<div class="aviso error">${esc(err?.message || String(err))}</div>`;
    return;
  }
  boton.disabled = false;
  const ms = Math.round(performance.now() - t0);
  prog.innerHTML = `<p class="nota">Listo en ${fmt(ms / 1000, 1)} s · ${resultados.reduce((s, r) => s + r.estibas.length, 0)} estibas · ${resultados[0]?.metodo || ''}</p>`;
  const extra = [...avisos];
  if (faltantes.length) extra.push(`Sin medidas o peso, no se armaron: ${faltantes.join(', ')}.`);
  if (recortado) extra.push('El pedido es muy grande: se armaron las primeras 3.000 cajas.');
  if (!tope.alcanza) extra.unshift(`El pedido mezcla ${grupos.size} zonas que no pueden ir juntas: necesita al menos ${grupos.size} estibas (el máximo es 2).`);
  mostrarResultados(ctx, raiz, resultados, extra, { pedidas: totalCajas, estibasPedidas: opciones.estibas, faltantes, maxPedido: 2 });
  mostrarRuta(ctx, raiz, lineas, { estibas: opciones.estibas, motor, separar: $('#apSeparar', raiz).checked });
}

// ---------------- Todo el pedido junto ----------------
// Une los grupos (alimentos, no alimentos…) en una sola vista: estibas numeradas E1, E2… y el orden de
// armado seguido (primero un grupo, luego el otro), para que se vean TODAS las cajas del pedido.
export function unirGrupos(resultados) {
  let off = 0, nEst = 0;
  const estibas = [];
  for (const r of resultados) {
    const max = r.estibas.reduce((m, e) => e.cajas.reduce((mm, c) => Math.max(mm, c.ordenGlobal ?? c.orden ?? 0), m), 0);
    for (const e of r.estibas) estibas.push({ ...e, zona: r.zona, numeroGrupo: e.numero, cajas: e.cajas.map((c) => ({ ...c, ordenGlobal: (c.ordenGlobal ?? c.orden ?? 0) + off })) });
    off += max;
    r.desde = nEst; nEst += r.estibas.length;
  }
  const pendientes = resultados.flatMap((r) => (r.pendientes || []).map((p) => ({ ...p, zona: r.zona })));
  return { zona: 'Todo el pedido', estibas, pendientes, metodo: resultados[0]?.metodo || '' };
}

// Une las revisiones de cada grupo en una sola lista (una revisión está bien si está bien en todos).
export function unirRevision(resultados, { pedidas, estibasPedidas, faltantes = [] }) {
  const orden = [];
  const porId = new Map();
  let armadas = 0, pendientes = 0;
  const listaPend = [];
  for (const r of resultados) {
    armadas += r.estibas.reduce((s, e) => s + e.cajas.length, 0);
    pendientes += r.cajasPendientes || 0;
    for (const p of r.pendientes || []) listaPend.push({ ...p, zona: r.zona });
    for (const x of r.validacion?.revisiones || []) {
      if (!porId.has(x.id)) { porId.set(x.id, { id: x.id, ok: true, critico: x.critico, texto: x.texto, malos: [], detalle: [] }); orden.push(x.id); }
      const v = porId.get(x.id);
      if (x.ok) continue;
      v.ok = false;
      v.malos.push(`${r.zona}: ${x.texto}`);
      const glob = (t) => String(t).replace(/^Estiba (\d+)/, (_, n) => `E${(r.desde || 0) + Number(n)}`);
      v.detalle.push(...x.detalle.map((d) => `${glob(d)} (${r.zona})`));
    }
  }
  const revisiones = orden.map((id) => porId.get(id)).map((v) => ({ ...v, texto: v.ok ? v.texto : v.malos.join(' · ') }));
  const cajas = revisiones.find((v) => v.id === 'cajas');
  if (cajas) {
    const ok = cajas.ok && !faltantes.length && armadas + pendientes === pedidas;
    cajas.ok = ok;
    cajas.texto = ok
      ? (pendientes ? `Cuentas cuadran: ${armadas} cajas armadas + ${pendientes} para otra tarea = ${pedidas}, ninguna repetida` : `Las ${pedidas} cajas del pedido quedan armadas, cada una una sola vez`)
      : `Cajas: ${armadas} armadas${pendientes ? ` + ${pendientes} para otra tarea` : ''} de ${pedidas} pedidas${faltantes.length ? ` (sin medidas: ${faltantes.slice(0, 5).join(', ')})` : ''}`;
  }
  const est = revisiones.find((v) => v.id === 'estibas');
  const nEst = resultados.reduce((s, r) => s + r.estibas.length, 0);
  if (est) {
    const porGrupo = estibasPedidas * resultados.length;
    est.ok = nEst <= porGrupo;
    est.texto = est.ok ? `${nEst} estiba(s), como se pidió${resultados.length > 1 ? ` (${estibasPedidas} por grupo)` : ''}` : `Necesita ${nEst} estibas (se pidieron ${porGrupo}${resultados.length > 1 ? `: ${estibasPedidas} por grupo` : ''}): no cabe por altura o peso`;
  }
  const criticas = revisiones.filter((v) => v.critico && !v.ok).length;
  const correcciones = resultados.flatMap((r) => (r.validacion?.correcciones || []).map((c) => `${r.zona}: ${String(c).replace(/^Estiba (\d+)/, (_, n) => `E${(r.desde || 0) + Number(n)}`)}`));
  const soloTope = criticas > 0 && revisiones.every((v) => v.ok || !v.critico || v.id === 'tope');
  return { revisiones, criticas, listo: criticas === 0, soloTope, correctas: revisiones.filter((v) => v.ok).length, total: revisiones.length, correcciones, armadas, pedidas, estibas: nEst, pendientes, listaPend };
}

// Por qué hacen falta más estibas: cuántas «llenan» las cajas por volumen y por peso.
function porQueEstibas(resultados, palet) {
  let vol = 0, peso = 0;
  for (const r of resultados) for (const e of r.estibas) for (const c of e.cajas) { vol += c.dx * c.dy * c.dz; peso += c.peso; }
  const util = palet.largo * palet.ancho * (palet.alturaMaxTotal - palet.altoBase);
  return { porVolumen: util ? vol / util : 0, porPeso: palet.cargaMax ? peso / palet.cargaMax : 0 };
}

function mostrarResultados(ctx, raiz, resultados, avisosExtra, info = {}) {
  const { esc, fmt, estado } = ctx;
  const salida = $('#apResultado', raiz);
  const todo = unirGrupos(resultados);
  const pedidas = info.pedidas ?? todo.estibas.reduce((s, e) => s + e.cajas.length, 0);
  const rev = unirRevision(resultados, { pedidas, estibasPedidas: info.estibasPedidas || 1, faltantes: info.faltantes || [] });
  const pq = porQueEstibas(resultados, estado.palet);
  const icono = (v) => (v.ok ? '✅' : v.critico ? '⛔' : '⚠️');
  const vistas = [{ titulo: `Todo el pedido · ${rev.armadas} cajas · ${todo.estibas.length} estibas`, r: todo }, ...(resultados.length > 1 ? resultados.map((r) => ({ titulo: `${r.zona} · ${r.estibas.reduce((s, e) => s + e.cajas.length, 0)} cajas · ${r.estibas.length} est.`, r })) : [])];
  salida.innerHTML = `
    <div class="ap-veredicto ${rev.listo ? 'listo' : rev.soloTope ? 'parcial' : 'no-listo'}" role="status">
      <b>${rev.listo ? '✅ LISTO PARA EJECUTAR EN EL CEDI' : rev.soloTope ? `⚠️ ${todo.estibas.length} ESTIBA${todo.estibas.length === 1 ? '' : 'S'} LISTA${todo.estibas.length === 1 ? '' : 'S'} · SOBRAN ${rev.pendientes} CAJAS PARA OTRA TAREA` : '⛔ NO EJECUTAR TODAVÍA'}</b>
      <span>${rev.correctas} de ${rev.total} revisiones correctas · ${rev.armadas} de ${rev.pedidas} cajas en ${todo.estibas.length} estiba${todo.estibas.length === 1 ? '' : 's'} (máximo ${info.maxPedido || 2} por pedido)</span>
    </div>
    ${rev.pendientes ? `<div class="aviso"><b>No caben en ${info.maxPedido || 2} estibas: ${rev.pendientes} cajas van en otra tarea</b> (en el CEDI la tarea se corta aquí y la siguiente sigue desde este punto de la ruta).
      <div class="tabla-scroll"><table class="tabla ap-diag"><thead><tr><th>Artículo</th><th>Código</th><th>Ubicación</th><th>Zona</th><th>Cajas</th></tr></thead><tbody>${rev.listaPend.map((p) => `<tr><td>${esc(p.nombre || '')}</td><td>${esc(p.codigo)}</td><td>${esc(p.ubicacion || '')}</td><td>${esc(p.zona)}</td><td>${p.cajas}</td></tr>`).join('')}</tbody></table></div>
      <p class="nota">Para que quepa más en 2 estibas: revisa la altura máxima en Ajustes (hoy ${fmt(estado.palet.alturaMaxTotal)} mm) si el CEDI permite más, o divide el pedido.</p></div>` : ''}
    ${!rev.pendientes && rev.estibas > (info.estibasPedidas || 1) * resultados.length ? `<p class="nota">Por volumen las cajas llenan ${fmt(pq.porVolumen, 1)} estibas y por peso ${fmt(pq.porPeso, 1)} (altura máx. ${fmt(estado.palet.alturaMaxTotal)} mm, ${fmt(estado.palet.cargaMax || 0)} kg)${resultados.length > 1 ? ', y alimentos y no alimentos van aparte' : ''}. Una estiba mixta se llena entre 60 y 75 % porque quedan huecos, los delicados solo van arriba y los líquidos van de pie: por eso salen ${rev.estibas} estibas.</p>` : ''}
    <details class="mas ap-revision" ${rev.listo ? '' : 'open'}><summary>Revisión antes de ejecutar (${rev.correctas}/${rev.total})</summary>
      <ul class="ap-checks">${rev.revisiones.map((v) => `<li class="${v.ok ? 'ok' : v.critico ? 'mal' : 'aviso'}"><span>${icono(v)}</span><div>${esc(v.texto)}${v.detalle.length ? `<ul>${v.detalle.slice(0, 6).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ul>
      ${rev.correcciones.length ? `<p class="nota"><b>Corregido antes de mostrarlo:</b></p><ul class="ap-correcciones">${rev.correcciones.slice(0, 12).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    </details>
    ${tablaDiagnostico(ctx, todo)}
    <div class="rapidas"><button class="boton sec mini" type="button" id="apInstructivo">Descargar instructivo de armado (CSV)</button></div>
    ${vistas.length > 1 ? `<div class="ap-grupos">${vistas.map((v, i) => `<button class="boton sec mini" data-apgrupo="${i}">${esc(v.titulo)}</button>`).join('')}</div>` : ''}
    <div id="apGrupo"></div>`;
  const abrir = (i) => {
    salida.querySelectorAll('[data-apgrupo]').forEach((b) => b.classList.toggle('activa', Number(b.dataset.apgrupo) === i));
    const avisos = i === 0 ? avisosExtra : [...avisosExtra, ...(vistas[i].r.advertencias || [])];
    mostrarGrupo(ctx, raiz, vistas[i].r, avisos);
  };
  salida.querySelectorAll('[data-apgrupo]').forEach((b) => b.addEventListener('click', () => abrir(Number(b.dataset.apgrupo))));
  $('#apInstructivo', salida)?.addEventListener('click', () => descargarInstructivo(ctx, todo));
  abrir(0);
}

// Tabla para diagnosticar cada estiba: peso, altura, volumen, centro de gravedad y estado.
function tablaDiagnostico(ctx, todo) {
  const { esc, fmt, estado } = ctx;
  const p = estado.palet;
  const lim = estado.reglas?.desviacionCGMax ?? 0.1;
  const filas = todo.estibas.map((e, i) => {
    const peso = e.cajas.reduce((s, c) => s + c.peso, 0) + (p.tara || 0);
    const alto = p.altoBase + e.cajas.reduce((m, c) => Math.max(m, c.z + c.dz), 0);
    const vol = e.cajas.reduce((s, c) => s + c.dx * c.dy * c.dz, 0) / (p.largo * p.ancho * (p.alturaMaxTotal - p.altoBase));
    const aplast = e.cajas.filter((c) => c.sobrecargada).length;
    const cgMal = (e.desviacionCG ?? 0) > lim + 1e-9;
    const malPeso = p.cargaMax && peso - (p.tara || 0) > p.cargaMax + 1e-6, malAlto = alto > p.alturaMaxTotal + 1e-6;
    const ok = !cgMal && !aplast && !malPeso && !malAlto;
    return `<tr><td><b>E${i + 1}</b></td><td>${esc(e.zona || '')}</td><td>${e.cajas.length}</td>
      <td class="${malPeso ? 'peor' : ''}">${fmt(peso, 0)} kg${p.cargaMax ? `<small> ${fmt(((peso - (p.tara || 0)) / p.cargaMax) * 100)} %</small>` : ''}</td>
      <td class="${malAlto ? 'peor' : ''}">${fmt(alto)} mm</td><td>${fmt(vol * 100)} %</td>
      <td class="${cgMal ? 'peor' : 'mejor'}">${fmt((e.desviacionCG ?? 0) * 100, 1)} %</td><td>${ok ? '✅' : '⛔'}${aplast ? ` <small>${aplast} aplastada(s)</small>` : ''}</td></tr>`;
  }).join('');
  return `<div class="tabla-scroll"><table class="tabla ap-diag"><caption>Diagnóstico de estibas (peso, altura, volumen y centro de gravedad; máx. ${fmt(lim * 100)} %)</caption>
    <thead><tr><th>Estiba</th><th>Zona</th><th>Cajas</th><th>Peso</th><th>Altura</th><th>Vol.</th><th>CG</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table></div>`;
}

// Instructivo para el piso: caja por caja, en orden, con estiba, posición y orientación.
function descargarInstructivo(ctx, todo) {
  const filas = [['ORDEN', 'ESTIBA', 'ZONA', 'CODIGO', 'ARTICULO', 'UBICACION', 'PESO_KG', 'CLASE', 'X_MM', 'Y_MM', 'Z_MM', 'LARGO_MM', 'ANCHO_MM', 'ALTO_MM', 'NIVEL', 'DELICADO', 'LIQUIDO', 'CARGA_ENCIMA_KG']];
  const todas = todo.estibas.flatMap((e, i) => e.cajas.map((c) => ({ c, i, e }))).sort((a, b) => a.c.ordenGlobal - b.c.ordenGlobal);
  for (const p of todo.pendientes || []) filas.push(['PENDIENTE', 'OTRA TAREA', p.zona || '', p.codigo, p.nombre || '', p.ubicacion || '', '', '', '', '', '', '', '', '', '', '', '', `${p.cajas} caja(s)`]);
  for (const { c, i, e } of todas) filas.push([c.ordenGlobal, `E${i + 1}`, e.zona || '', c.codigo, c.nombre || '', c.ubicacion || '', c.peso, c.clase || '', Math.round(c.x), Math.round(c.y), Math.round(c.z), c.dx, c.dy, c.dz, c.nivelAltura || '', c.delicado ? 'SI' : 'NO', c.liquido ? 'SI' : 'NO', c.carga ?? '']);
  const csv = filas.map((f) => f.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  if (ctx.descargar) ctx.descargar(`instructivo-armado-${new Date().toISOString().slice(0, 10)}.csv`, '\ufeff' + csv);
}

// Métricas de una estiba contando solo las cajas ya puestas (orden ≤ k).
function metricas(e, k, palet) {
  let peso = 0, vol = 0, alto = 0, sx = 0, sy = 0;
  const clases = { BASE: 0, MEDIO: 0, TOPE: 0, SIN: 0 };
  let n = 0;
  for (const c of e.cajas) {
    if ((c.ordenGlobal ?? c.orden) > k) continue;
    n++; peso += c.peso; vol += c.dx * c.dy * c.dz; alto = Math.max(alto, c.z + c.dz);
    sx += c.peso * (c.x + c.dx / 2); sy += c.peso * (c.y + c.dy / 2);
    clases[c.clase || 'SIN']++;
  }
  const tara = palet.tara || 0;
  const M = peso + tara;
  const cgx = M ? (sx + tara * palet.largo / 2) / M : palet.largo / 2;
  const cgy = M ? (sy + tara * palet.ancho / 2) / M : palet.ancho / 2;
  const desv = Math.max(Math.abs(cgx - palet.largo / 2) / palet.largo, Math.abs(cgy - palet.ancho / 2) / palet.ancho);
  const util = palet.largo * palet.ancho * (palet.alturaMaxTotal - palet.altoBase);
  return { n, peso: M, alto: palet.altoBase + alto, uso: util ? vol / util : 0, desv, clases };
}

async function mostrarGrupo(ctx, raiz, r, avisos) {
  const { estado, esc, fmt } = ctx;
  if (sesion?.visor) { sesion.visor.destruir(); sesion.visor = null; }
  clearTimeout(sesion?.temporizador);
  const cont = $('#apGrupo', raiz);
  const total = r.estibas.reduce((s, e) => s + e.cajas.length, 0);
  const p = preferencias();
  const vel = VEL.includes(p.vel) ? p.vel : 5;
  cont.innerHTML = `
    ${avisos.length ? `<div class="aviso">${avisos.map(esc).join('<br>')}</div>` : ''}
    <div class="visor ap-visor" id="apVisor"></div>
    <div class="ap-controles" role="group" aria-label="Controles del armado">
      <button class="boton sec mini" id="apAtras" aria-label="Quitar la última caja">⏮</button>
      <button class="boton mini" id="apPlay" aria-label="Armar o pausar">▶</button>
      <button class="boton sec mini" id="apPaso" aria-label="Poner la siguiente caja">⏭</button>
      <button class="boton sec mini" id="apFin" aria-label="Mostrar todo">Todo</button>
      <label class="ap-vel">Velocidad<select id="apVel">${VEL.map((v) => `<option value="${v}" ${v === vel ? 'selected' : ''}>${v} caja${v > 1 ? 's' : ''}/s</option>`).join('')}</select></label>
      <label class="ap-vel">Colores<select id="apColor"><option value="articulo" ${p.color === 'clase' ? '' : 'selected'}>Por artículo</option><option value="clase" ${p.color === 'clase' ? 'selected' : ''}>BASE / MEDIO / TOPE</option></select></label>
    </div>
    <label class="ap-rango">Caja <b id="apK">0</b> de ${total}<input type="range" id="apRango" min="0" max="${total}" value="0"></label>
    <div id="apCaja" class="ap-caja"><p class="nota">Toca ▶ para armar, o toca una caja en 3D para ver sus datos.</p></div>
    <div class="cifras" id="apMetricas"></div>
    <div class="leyenda" id="apLeyenda"></div>`;
  const colorDe = ctx.colorDe;
  const visor = await crearVisorArmado($('#apVisor', cont), {
    palet: estado.palet, resultado: r, colorDe, modoColor: p.color === 'clase' ? 'clase' : 'articulo', cgMax: estado.reglas?.desviacionCGMax ?? 0.1,
    alSeleccionar: (c, e, i) => mostrarCaja(c, i, 'Tocaste'),
  });
  if (!sesion) sesion = {};
  sesion.visor = visor;
  // Lista de cajas en orden global, para saber cuál es la caja k
  const porOrden = r.estibas.flatMap((e, i) => e.cajas.map((c) => ({ c, i }))).sort((a, b) => (a.c.ordenGlobal ?? a.c.orden) - (b.c.ordenGlobal ?? b.c.orden));
  let k = 0;
  let tocando = false;
  const pintarMetricas = () => {
    $('#apMetricas', cont).innerHTML = r.estibas.map((e, i) => {
      const m = metricas(e, k, estado.palet);
      return `<div class="cifra"><span>E${i + 1}${e.zona ? ` · ${esc(e.zona)}` : ''} · ${m.n} de ${e.cajas.length} cajas</span>
        <b>${fmt(m.alto)} mm</b><span>${fmt(m.peso, 1)} kg · ${fmt(m.uso * 100)} % del volumen</span>
        <span>Centro de gravedad: ${m.n < e.cajas.length ? `en armado (se revisa al completar · final ${fmt((e.desviacionCG ?? 0) * 100, 1)} %)` : m.desv > estado.reglas.desviacionCGMax ? `<b class="peor">corrido ${fmt(m.desv * 100, 1)} %</b>` : `<b class="mejor">bien (${fmt(m.desv * 100, 1)} %)</b>`}</span>
        <span>BASE ${m.clases.BASE} · MEDIO ${m.clases.MEDIO} · TOPE ${m.clases.TOPE}${m.clases.SIN ? ` · sin clase ${m.clases.SIN}` : ''}</span></div>`;
    }).join('');
  };
  const mostrarCaja = (c, i, titulo = 'Última caja') => {
    const caja = $('#apCaja', cont);
    if (!caja) return;
    if (!c) { caja.innerHTML = '<p class="nota">Toca una caja en 3D para ver sus datos.</p>'; return; }
    const alerta = c.sobrecargada ? '<b class="peor">Tiene encima más peso del que aguanta.</b>' : '';
    caja.innerHTML = `<p><b>${esc(titulo)}:</b> ${esc(c.nombre || c.codigo)} <small>Cód. ${esc(c.codigo)}</small></p>
      <p class="nota">E${i + 1} · ${fmt(c.peso, 1)} kg · ${fmt(c.dx)}×${fmt(c.dy)}×${fmt(c.dz)} mm · posición x ${fmt(c.x)}, y ${fmt(c.y)}, z ${fmt(c.z)} mm${c.carga != null ? ` · lleva encima ${fmt(c.carga, 1)} kg` : ''} · nivel <b style="color:${COLOR_CLASE[c.clase || 'SIN']}">${esc(c.clase || 'sin clase')}</b> (queda ${esc(c.nivelAltura || '')})${c.ubicacion ? ` · ubicación ${esc(c.ubicacion)}` : ''}${c.delicado ? ' · delicado' : ''}${c.liquido ? ' · líquido' : ''} ${alerta}</p>`;
  };
  const leyenda = () => {
    const modo = $('#apColor', cont).value;
    if (modo === 'clase') { $('#apLeyenda', cont).innerHTML = Object.entries({ BASE: 'BASE', MEDIO: 'MEDIO', TOPE: 'TOPE' }).map(([k2, t]) => `<span><i style="background:${COLOR_CLASE[k2]}"></i>${t}</span>`).join('') + '<span><i style="background:#d62828"></i>Con sobrepeso</span>'; return; }
    const vistos = new Map();
    r.estibas.forEach((e) => e.cajas.forEach((c) => { if (!vistos.has(c.codigo)) vistos.set(c.codigo, c.nombre); }));
    $('#apLeyenda', cont).innerHTML = [...vistos].slice(0, 40).map(([cod, nom]) => `<span><i style="background:${colorDe(cod)}"></i>${esc(nom || cod)}</span>`).join('') + '<span><i style="background:#d62828"></i>Con sobrepeso</span>';
  };
  // Mientras arma rápido, el panel de cifras se repinta como mucho 4 veces por segundo (la vista 3D sí va caja por caja).
  let ultimoPanel = 0, panelPendiente = null;
  const pintarPanel = () => {
    ultimoPanel = performance.now(); panelPendiente = null;
    $('#apK', cont).textContent = k;
    $('#apRango', cont).value = k;
    pintarMetricas();
    if (k > 0) { const x = porOrden[k - 1]; mostrarCaja(x.c, x.i); } else mostrarCaja(null);
  };
  const ir = (nuevo, animar, rapido = false) => {
    k = Math.max(0, Math.min(total, nuevo));
    visor?.hasta(k, animar);
    if (rapido && k < total && performance.now() - ultimoPanel < 250) {
      if (!panelPendiente) panelPendiente = setTimeout(pintarPanel, 260);
      return;
    }
    clearTimeout(panelPendiente);
    pintarPanel();
  };
  const parar = () => { tocando = false; clearTimeout(sesion?.temporizador); $('#apPlay', cont).textContent = '▶'; };
  const paso = () => {
    if (!tocando || !sesion) return;
    if (k >= total) { parar(); return; }
    ir(k + 1, true, true);
    const v = Number($('#apVel', cont).value) || 5;
    sesion.temporizador = setTimeout(paso, 1000 / v);
  };
  $('#apPlay', cont).addEventListener('click', () => {
    if (tocando) { parar(); return; }
    if (k >= total) ir(0, false);
    tocando = true; $('#apPlay', cont).textContent = '⏸'; paso();
  });
  $('#apPaso', cont).addEventListener('click', () => { parar(); ir(k + 1, true); });
  $('#apAtras', cont).addEventListener('click', () => { parar(); ir(k - 1, false); });
  $('#apFin', cont).addEventListener('click', () => { parar(); ir(total, false); });
  $('#apRango', cont).addEventListener('input', (e) => { parar(); ir(Number(e.target.value), false); });
  $('#apVel', cont).addEventListener('change', (e) => guardarPref({ ...preferencias(), vel: Number(e.target.value) }));
  $('#apColor', cont).addEventListener('change', (e) => { visor?.colorear(e.target.value); leyenda(); guardarPref({ ...preferencias(), color: e.target.value }); });
  leyenda();
  ir(0, false);
}

// ---------------- Recorrido de picking y reubicación ----------------
const NOMBRE_CLASE = { BASE: 'BASE', MEDIO: 'MEDIO', TOPE: 'TOPE' };

// Mapa simple de pasillos: una columna por pasillo visitado (módulo 001 arriba → 056 abajo),
// x1 a la izquierda y x2 a la derecha; los puntos van numerados en el orden del recorrido.
function svgRecorrido(rec, esc) {
  const cols = rec.pasillos;
  if (!cols.length) return '';
  const W = Math.max(300, 64 * cols.length + 90), H = 300, top = 26, alto = H - top - 14;
  // 001-056 sin múltiplos de 3 → puesto 0..37; el mapa usa solo el tramo de módulos que se visita
  const puesto = (m) => { const n = Number(m) || 1; return n - 1 - Math.floor((n - 1) / 3); };
  const todos = rec.paradas.map((p) => puesto(p.modulo));
  const pMin = Math.min(...todos), pMax = Math.max(...todos);
  const modIdx = (m) => (pMax === pMin ? 0.5 : (puesto(m) - pMin) / (pMax - pMin));
  const modDe = (k) => String(k + 1 + Math.floor(k / 2)).padStart(3, '0');
  const xCol = (i) => 20 + i * 64;
  const pts = [];
  rec.pasillos.forEach((g, i) => g.paradas.forEach((p) => {
    const lado = /^x2|^y2|^z2/.test(p.posicion) ? 1 : 0;
    pts.push({ x: xCol(i) + 12 + lado * 22, y: top + modIdx(p.modulo) * alto, p });
  }));
  const color = (c) => COLOR_CLASE[c] || COLOR_CLASE.SIN;
  return `<svg class="ap-mapa" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa del recorrido por los pasillos">
    ${cols.map((g, i) => `<g><rect x="${xCol(i)}" y="${top - 4}" width="46" height="${alto + 8}" rx="6" fill="#eef2f6" stroke="#c9d2dc"/>
      <text x="${xCol(i) + 23}" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#1b2430">${esc(g.pasillo)}</text></g>`).join('')}
    <text x="${W - 4}" y="${top + 4}" text-anchor="end" font-size="10" fill="#5b6773">módulo ${modDe(pMin)}</text>
    <text x="${W - 4}" y="${top + alto + 4}" text-anchor="end" font-size="10" fill="#5b6773">módulo ${modDe(pMax)}</text>
    <polyline points="${pts.map((q) => `${q.x},${q.y}`).join(' ')}" fill="none" stroke="#1b2430" stroke-width="1.5" stroke-dasharray="4 3"/>
    ${pts.map((q) => `<g><circle cx="${q.x}" cy="${q.y}" r="8" fill="${color(q.p.clase)}" stroke="#fff" stroke-width="1.5"><title>${esc(`${q.p.orden}. ${q.p.ubicacion} · ${q.p.articulo} · ${q.p.cajas} cajas · ${q.p.clase || ''}`)}</title></circle>
      <text x="${q.x}" y="${q.y + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${q.p.orden}</text></g>`).join('')}
  </svg>`;
}

function htmlParadas(rec, esc) {
  return `<ol class="ap-paradas">${rec.pasillos.map((g) => `<li class="ap-pasillo"><b>Pasillo ${esc(g.pasillo)}</b> <small>${esc(g.seccion)}</small><ol>
    ${g.paradas.map((p) => `<li value="${p.orden}"><b>${esc(p.ubicacion)}</b> · ${esc(p.articulo)} · ${p.cajas} caja${p.cajas === 1 ? '' : 's'}
      <span class="ap-clase" style="background:${COLOR_CLASE[p.clase] || COLOR_CLASE.SIN}">${esc(NOMBRE_CLASE[p.clase] || 'sin clase')}</span>${p.bulto ? ' <small>saco</small>' : ''}${p.liquido ? ' <small>líquido</small>' : ''}${p.delicado ? ' <small>delicado</small>' : ''}</li>`).join('')}
  </ol></li>`).join('')}</ol>`;
}

function mostrarRuta(ctx, raiz, lineas, { estibas, motor, separar }) {
  const { estado, esc } = ctx;
  const caja = $('#apRuta', raiz);
  if (!caja) return;
  const info = ctx.infoArticulos();
  const rec = recorridoDePedido(lineas, info);
  if (!rec.paradas.length) { caja.innerHTML = ''; return; }
  caja.innerHTML = `<section class="ap-ruta">
    <h3>Recorrido de picking</h3>
    <p class="nota">Así recorre el operador el CEDI para este pedido: ${rec.paradas.length} paradas en ${rec.pasillos.length} pasillo${rec.pasillos.length === 1 ? '' : 's'}, de lado a lado (x1, x2) y del módulo 001 al 056. Lo primero que se recoge queda abajo en la estiba.</p>
    ${rec.inversiones ? `<p class="nota"><b class="peor">${rec.inversiones} veces</b> se recoge algo más liviano antes que algo más pesado (obliga a rearmar).</p>` : '<p class="nota bien">El orden de la ruta ya va de lo pesado a lo liviano.</p>'}
    ${rec.avisos.map((a) => `<div class="aviso">${esc(a)}</div>`).join('')}
    <div class="ap-mapa-caja">${svgRecorrido(rec, esc)}</div>
    <div class="leyenda">${Object.entries(NOMBRE_CLASE).map(([k, t]) => `<span><i style="background:${COLOR_CLASE[k]}"></i>${t}</span>`).join('')}</div>
    <details class="mas"><summary>Ver las ${rec.paradas.length} paradas en orden</summary>${htmlParadas(rec, esc)}</details>
    <h3>Reubicación para que la ruta arme bien</h3>
    <p class="nota">Propone mover los artículos de ${rec.pasillos.map((g) => esc(g.pasillo)).join(', ')} para que lo pesado (BASE) quede al inicio del pasillo y lo liviano o delicado (TOPE) al final, y compara el armado en orden de la ruta antes y después. No cambia nada hasta que el CEDI lo apruebe.</p>
    <button class="boton" type="button" id="apReubicar">Proponer reubicación y comparar</button>
    <div id="apReubResultado" aria-live="polite"></div>
  </section>`;
  $('#apReubicar', caja).addEventListener('click', async (e) => {
    const boton = e.target; boton.disabled = true;
    const out = $('#apReubResultado', caja);
    out.innerHTML = '<p class="nota">Calculando la propuesta y los dos armados…</p>';
    try {
      const re = reubicarParaPedido(lineas, info, estado.posiciones || []);
      if (!re.propuesta) { out.innerHTML = '<div class="aviso">No hay posiciones completas en esos pasillos para proponer una reubicación.</div>'; boton.disabled = false; return; }
      const armarTodo = async (inf) => {
        const { grupos } = cajasDePedido(lineas, inf, { separar, grupoDe: grupoDeZona });
        const lista = [];
        for (const [zona, cajas] of grupos) {
          lista.push({ zona, r: await armarEnSegundoPlano({ cajas, palet: estado.palet, reglas: estado.reglas, motor, validar: 'centrar', opciones: { estibas, orden: 'ruta', topeMs: 20000 } }) });
        }
        return lista;
      };
      const antes = await armarTodo(info);
      const despues = await armarTodo(re.info);
      const recDespues = recorridoDePedido(lineas, re.info);
      const tablas = antes.map((a, i) => {
        const c = compararArmados(a.r, despues[i].r);
        return `<table class="tabla ap-comparar"><caption>${esc(a.zona)}</caption><thead><tr><th></th><th>Antes</th><th>Después</th></tr></thead><tbody>
          ${c.filas.map((f) => `<tr><td>${esc(f.texto)}</td><td>${f.antes}</td><td class="${f.igual ? '' : f.mejora ? 'mejor' : f.compensa ? 'compensa' : 'peor'}">${f.despues}${f.compensa ? ' *' : ''}</td></tr>`).join('')}
        </tbody></table>${c.nota ? `<p class="nota">* ${esc(c.nota)}</p>` : ''}`;
      }).join('');
      const movs = re.movimientos;
      out.innerHTML = `<p class="nota">Ruta: inversiones ${rec.inversiones} → <b>${recDespues.inversiones}</b> · ${movs.length} movimiento${movs.length === 1 ? '' : 's'}${re.propuesta.ciclos ? ` · ${re.propuesta.ciclos} cadena(s) cerrada(s): usar una ubicación temporal` : ''}.</p>
        ${tablas}
        ${movs.length ? `<details class="mas" open><summary>Movimientos propuestos (${movs.length})</summary><table class="tabla"><thead><tr><th>#</th><th>Artículo</th><th>Clase</th><th>De</th><th>A</th></tr></thead><tbody>
          ${movs.slice(0, 60).map((m, i) => `<tr><td>${i + 1}</td><td>${esc(m.articulo)}</td><td>${esc(m.clase || '')}</td><td>${esc(m.desde)}</td><td>${esc(m.hacia)}</td></tr>`).join('')}
        </tbody></table>${movs.length > 60 ? `<p class="nota">… y ${movs.length - 60} más en el archivo.</p>` : ''}</details>
        <div class="rapidas"><button class="boton sec" type="button" id="apPlanCSV">Descargar plan de movimientos (CSV)</button><button class="boton sec" type="button" id="apVerDespues">Ver en 3D cómo queda después</button></div>` : '<p class="nota bien">Los artículos ya están en el orden correcto: no hay que mover nada.</p>'}
        ${re.propuesta.excepciones.length ? `<details class="mas"><summary>Para revisar a mano (${re.propuesta.excepciones.length})</summary><ul>${re.propuesta.excepciones.slice(0, 30).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`;
      $('#apPlanCSV', out)?.addEventListener('click', () => {
        const filas = [['ORDEN', 'CODIGO_ARTICULO', 'ARTICULO', 'CLASE', 'UBICACION_ACTUAL', 'UBICACION_NUEVA', 'PASILLO'],
          ...movs.map((m, i) => [i + 1, m.codigoArticulo, m.articulo, m.clase || '', m.desde, m.hacia, m.pasillo])];
        const csv = filas.map((f) => f.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
        if (ctx.descargar) ctx.descargar(`reubicacion-pedido-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + csv);
      });
      $('#apVerDespues', out)?.addEventListener('click', () => {
        mostrarResultados(ctx, raiz, despues.map((d) => ({ zona: `${d.zona} · después de reubicar`, ...d.r })), ['Así queda después de reubicar: armado en orden de la ruta con la reubicación propuesta.'], { estibasPedidas: estibas });
        $('#apResultado', raiz)?.scrollIntoView({ block: 'start' });
      });
    } catch (err) {
      out.innerHTML = `<div class="aviso error">${esc(err?.message || String(err))}</div>`;
    }
    boton.disabled = false;
  });
}
