// Pruebas del agente conversacional (tareas grandes, preguntas cortas, memoria, biblioteca): npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { generarLayout, estadoDe } from '../www/js/datos/layout.js';
import { articuloDesdeFila } from '../www/js/motor/articulo.js';
import { calcularIndices } from '../www/js/motor/indice.js';
import { simularPedido } from '../www/js/motor/simulacion.js';
import { BIBLIOTECA, buscarEnBiblioteca } from '../www/js/biblioteca.js';
import { BIBLIOTECA_THEMENDO } from '../www/js/biblioteca-themendo.js';
import { entenderTarea, correrTarea, nuevaMemoria, hechosParaIA } from '../www/js/agente-tareas.js';
import { conversar, htmlMensaje } from '../www/js/agente-conversa.js';

const PALET = { largo: 1200, ancho: 1000, altoBase: 150, tara: 20, cargaMax: 1000, alturaMaxTotal: 1650, voladizoMax: 0 };

// CEDI de prueba: pasillo 07 con artículos en mal orden (livianos al inicio, pesados al final) y un pedido
function cedi() {
  const filas = generarLayout();
  const p07 = filas.filter((f) => f.PASILLO === '07').sort((a, b) => Number(a.SECUENCIA_RUTA) - Number(b.SECUENCIA_RUTA));
  const arts = [
    ['PAPEL HIGIENICO X12', '9001', 600, 400, 450, 3, 'NO', 'SI'],
    ['SERVILLETAS', '9002', 400, 300, 300, 2, 'NO', 'SI'],
    ['ESPONJAS', '9003', 300, 200, 200, 1.5, 'NO', 'NO'],
    ['JABON BARRA X24', '9004', 400, 300, 200, 9, 'NO', 'NO'],
    ['SUAVIZANTE 3L X4', '9005', 400, 300, 320, 13, 'SI', 'NO'],
    ['DETERGENTE 5KG X4', '9006', 450, 350, 300, 21, 'NO', 'NO'],
    ['CLORO 3.8L X4', '9007', 400, 300, 330, 16, 'SI', 'NO'],
  ];
  arts.forEach(([n, c, l, a, h, kg, liq, del], i) => Object.assign(p07[i], { ARTICULO: n, CODIGO_ARTICULO: c, LARGO_A_MM: l, ANCHO_B_MM: a, ALTO_H_MM: h, PESO_KG: kg, EMPAQUE: 'CAJA', LIQUIDO: liq, DELICADO: del }));
  Object.assign(p07[8], { ARTICULO: 'BOLSAS BASURA', CODIGO_ARTICULO: '9008', LARGO_A_MM: 300 }); // a medias
  const ocupadas = filas.filter((f) => ['COMPLETA', 'INCOMPLETA'].includes(estadoDe(f)));
  const posiciones = ocupadas.map((fila) => { const { articulo, faltan } = articuloDesdeFila(fila); return { fila, art: articulo, faltan }; });
  const ix = calcularIndices(posiciones.filter((p) => !p.faltan.length).map((p) => p.art));
  for (const p of posiciones) { const x = ix.get(p.art.codigo); p.ia = x ? x.ia : null; p.clase = x ? x.clase : null; }
  const pedidos = [['9001', 4], ['9006', 6], ['9007', 5], ['9003', 3]].map(([c, cajas]) => ({ PEDIDO: '123', TIENDA: 'Tienda 45', CODIGO_ARTICULO: c, CAJAS: cajas, ESTIBAS_TAREA: 1 }));
  const mapa = new Map(posiciones.filter((p) => !p.faltan.length).map((p) => [p.art.codigo, { fila: p.fila, art: p.art, ia: p.ia }]));
  const simular = (pedido, estibas) => {
    const lineas = pedidos.filter((l) => l.PEDIDO === pedido).map((l) => (estibas ? { ...l, ESTIBAS_TAREA: estibas } : l));
    return { actual: simularPedido(lineas, mapa, PALET, {}), propuesta: null };
  };
  return { filas, posiciones, propuesta: null, pedidos, palet: PALET, paletConfirmado: false, conocimiento: [], simularPedido: simular };
}

test('la biblioteca de THEMENDO se suma a la local sin repetir títulos', () => {
  const titulos = BIBLIOTECA.map((f) => f.titulo);
  assert.equal(new Set(titulos).size, titulos.length);
  assert.ok(BIBLIOTECA_THEMENDO.every((f) => BIBLIOTECA.includes(f)));
  assert.equal(buscarEnBiblioteca('¿qué es el OTIF?')[0].ficha.titulo, 'OTIF, fill rate y exactitud de inventario');
  assert.equal(buscarEnBiblioteca('como calculo el punto de reorden')[0].ficha.titulo, 'Stock de seguridad y punto de reorden');
});

test('si falta el pasillo, pregunta con opciones; con la respuesta corre la reubicación paso a paso', async () => {
  const ctx = cedi(), mem = nuevaMemoria();
  const q = entenderTarea('propón la reubicación', ctx, mem);
  assert.ok(q.pregunta && q.pregunta.opciones.some((o) => /07/.test(o.texto)));
  const t = entenderTarea('pasillo 7', ctx, mem);
  assert.ok(t.tarea && /pasillo 07/.test(t.tarea.titulo));
  const avances = [];
  const fin = await correrTarea(t.tarea, (p) => avances.push(p.map((x) => x.estado).join(',')));
  assert.ok(avances.some((a) => a.includes('trabajando')), 'muestra el avance');
  assert.equal(fin.pasos.length, 5);
  assert.ok(fin.pasos.every((p) => p.estado === 'listo'), JSON.stringify(fin.pasos));
  assert.match(fin.pasos[0].lineas[0], /7 posiciones completas, 1 a medias/);
  assert.match(fin.pasos[2].lineas[0], /movimientos propuestos/);
  assert.ok(fin.leccion && /pasillo 07/.test(fin.leccion.titulo), 'deja una lección del proceso');
  // seguimiento corto con memoria
  const t2 = entenderTarea('y el 12?', ctx, mem);
  assert.ok(t2.tarea && /pasillo 12/.test(t2.tarea.titulo));
  const fin2 = await correrTarea(t2.tarea);
  assert.equal(fin2.pasos[0].estado, 'listo');
  assert.equal(fin2.pasos[1].estado, 'omitido', 'sin datos en el 12 se detiene y no inventa');
});

test('arma el pedido 123 en 2 estibas con datos reales y compara con 1 estiba', async () => {
  const ctx = cedi(), mem = nuevaMemoria();
  const t = entenderTarea('arma el pedido 123 en 2 estibas', ctx, mem);
  assert.ok(t.tarea);
  const fin = await correrTarea(t.tarea);
  assert.ok(fin.pasos.every((p) => p.estado === 'listo'), JSON.stringify(fin.pasos));
  assert.match(fin.pasos[0].lineas[0], /4 líneas, 18 cajas/);
  assert.match(fin.pasos[1].lineas[0], /2 estiba\(s\), 18 cajas/);
  assert.match(fin.pasos[3].lineas[0], /no tiene la revisión previa/, 'sin validarPedido lo dice sin romper');
  assert.match(fin.pasos[4].lineas[0], /En 1 estiba: 1 estiba\(s\)/);
  assert.ok(fin.acciones.some((a) => a.pedido === '123'));
});

test('revisión antes de ejecutar en el CEDI: LISTO o NO EJECUTAR con problemas y correcciones', async () => {
  const listo = { listo: true, correctas: 13, revisiones: 13, armadas: 18, totalCajas: 18, estibas: 2, correcciones: ['Estiba 1: centro de gravedad corregido de 14 % a 3 %'], problemas: [], avisos: [] };
  const malo = { listo: false, correctas: 11, revisiones: 13, armadas: 18, totalCajas: 18, estibas: 2, correcciones: [], problemas: ['1 caja(s) con más peso encima del que aguantan (Estiba 1: Galletas lleva 30 kg y aguanta 6 kg)', '1 estiba(s) con el centro de gravedad corrido'], avisos: [] };
  for (const [v, re] of [[listo, /✅ LISTO PARA EJECUTAR: 13 de 13 revisiones correctas \(18 de 18 cajas en 2 estibas\)/], [malo, /⛔ NO EJECUTAR TODAVÍA: 11 de 13/]]) {
    const ctx = { ...cedi(), validarPedido: (id, est) => (id === '123' && est === 2 ? v : null) };
    const fin = await correrTarea(entenderTarea('arma el pedido 123 en 2 estibas', ctx, nuevaMemoria()).tarea);
    const paso = fin.pasos[3];
    assert.equal(paso.titulo, 'Revisión antes de ejecutar en el CEDI');
    assert.match(paso.lineas[0], re);
    if (v.listo) assert.ok(paso.lineas.some((l) => /Se corrigió antes: Estiba 1/.test(l)));
    else assert.ok(paso.lineas.some((l) => /aguanta 6 kg/.test(l)));
    if (fin.leccion) assert.match(fin.leccion.contenido, /Revisión previa: (✅|⛔)/);
  }
});

test('arma un pedido sin decir cuál: pregunta el pedido y luego las estibas', () => {
  const ctx = cedi(), mem = nuevaMemoria();
  const q1 = entenderTarea('arma un pedido', ctx, mem);
  assert.match(q1.pregunta.texto, /Cuál pedido/);
  const q2 = entenderTarea('Pedido 123', ctx, mem);
  assert.match(q2.pregunta.texto, /1 o en 2 estibas/);
  const t = entenderTarea('2 estibas', ctx, mem);
  assert.ok(t.tarea && /2 estibas/.test(t.tarea.titulo));
});

test('qué falta por medir: lista lo que le falta a cada posición', async () => {
  const ctx = cedi(), mem = nuevaMemoria();
  const fin = await correrTarea(entenderTarea('¿qué posiciones faltan por medir en el pasillo 07?', ctx, mem).tarea);
  assert.match(fin.pasos[1].lineas[0], /BOLSAS BASURA.*falta.*ancho.*alto.*peso/);
  assert.match(fin.pasos[2].lineas[0], /En orden de ruta: 07-/);
});

test('conversar: sin internet responde con la biblioteca local y no llama a la nube', async () => {
  const ctx = cedi(), mem = nuevaMemoria();
  let llamadas = 0;
  const r = await conversar('¿qué es el lote económico?', ctx, mem, { enLinea: () => false, llamar: async () => { llamadas++; return {}; } });
  assert.match(r[0].texto[0], /Lote económico/);
  assert.equal(llamadas, 0);
  const r2 = await conversar('¿cuál es la capital de Mongolia?', ctx, mem, { enLinea: () => false, llamar: async () => { llamadas++; return {}; } });
  assert.ok(r2[0].noSupo);
  assert.equal(llamadas, 0);
});

test('conversar: con señal usa la IA de la nube con los hechos reales; si falla, la biblioteca de Drive', async () => {
  const ctx = cedi(), mem = nuevaMemoria();
  const vistos = [];
  const llamar = async (accion, datos) => { vistos.push([accion, datos]); if (accion === 'agente_ia') return { texto: 'Respuesta IA\nSegunda línea', modelo: 'gemini', fuentes: ['Motor › Paso A'] }; return {}; };
  const r = await conversar('explícame por qué el pasillo 07 está mal ordenado', ctx, mem, { enLinea: () => true, llamar, historial: [{ de: 'yo', texto: ['hola'] }] });
  assert.deepEqual(r[0].texto, ['Respuesta IA', 'Segunda línea']);
  assert.match(vistos[0][1].hechos, /Avance total/);
  const sinIA = async (accion) => { if (accion === 'agente_ia') { const e = new Error('sin IA'); e.codigo = 503; throw e; } return { trozos: [{ titulo: 'Motor de arrume', seccion: 'Reglas de oro', texto: '1. Pesado abajo.\n2. Delicado arriba.' }] }; };
  const r2 = await conversar('¿cuál es la capital de Mongolia?', ctx, mem, { enLinea: () => true, llamar: sinIA });
  assert.match(r2[0].texto[0], /Motor de arrume › Reglas de oro/);
  assert.match(r2[0].fuente, /Google Drive/);
});

test('hechos para la IA: resumen corto y real', () => {
  const h = hechosParaIA(cedi(), { pasillo: '07' });
  assert.ok(h.length < 5000);
  assert.match(h, /Pasillo 07: 7 posiciones completas/);
  assert.match(h, /Pedidos cargados: 1 \(123\)/);
});

test('el chat escapa el texto (no deja meter HTML)', () => {
  const html = htmlMensaje({ de: 'agente', texto: ['<img src=x onerror=alert(1)>'], opciones: [{ texto: '<b>x</b>', valor: '"y"' }] }, 1);
  assert.ok(!html.includes('<img') && !html.includes('<b>x'));
});

// ───────── Diagnóstico y verificación de cada artículo y posición ─────────
import { revisarPosicion, revisarCruces, diagnosticar, guiaVerificacion, filasVerificacion } from '../www/js/agente-diagnostico.js';
import { pedidoDePruebaLocal } from '../www/js/agente-tareas.js';

function cediConErrores() {
  const ctx = cedi();
  const p07 = ctx.filas.filter((f) => f.PASILLO === '07').sort((a, b) => Number(a.SECUENCIA_RUTA) - Number(b.SECUENCIA_RUTA));
  Object.assign(p07[10], { ARTICULO: 'ARROZ X 25 KG', CODIGO_ARTICULO: '9010', LARGO_A_MM: 700, ANCHO_B_MM: 450, ALTO_H_MM: 150, PESO_KG: 25, EMPAQUE: 'CAJA', LIQUIDO: 'NO', DELICADO: 'NO' }); // bulto sin marcar
  Object.assign(p07[11], { ARTICULO: 'ACEITE GIRASOL 1L X12', CODIGO_ARTICULO: '9011', LARGO_A_MM: 320, ANCHO_B_MM: 240, ALTO_H_MM: 280, PESO_KG: 0, EMPAQUE: 'CAJA', LIQUIDO: 'NO', DELICADO: 'NO' }); // peso 0 y líquido sin marcar
  Object.assign(p07[12], { ARTICULO: 'GALLETAS SURTIDAS', CODIGO_ARTICULO: '9012', LARGO_A_MM: 200, ANCHO_B_MM: 380, ALTO_H_MM: 250, PESO_KG: 3, EMPAQUE: 'CAJA', LIQUIDO: 'NO', DELICADO: 'NO' }); // medidas al revés, delicado sin marcar
  Object.assign(p07[13], { ARTICULO: 'JABON BARRA X24', CODIGO_ARTICULO: '9004', LARGO_A_MM: 450, ANCHO_B_MM: 300, ALTO_H_MM: 200, PESO_KG: 11, EMPAQUE: 'CAJA', LIQUIDO: 'NO', DELICADO: 'NO' }); // mismo código, otros datos
  Object.assign(p07[14], { ARTICULO: 'CAJA GRANDE', CODIGO_ARTICULO: '9014', LARGO_A_MM: 900, ANCHO_B_MM: 800, ALTO_H_MM: 600, PESO_KG: 20, EMPAQUE: 'CAJA', LIQUIDO: 'NO', DELICADO: 'NO', HUECO_ANCHO_MM: 600, HUECO_FONDO_MM: 500, HUECO_ALTO_MM: 400 }); // no cabe
  return ctx;
}
const tipos = (h) => h.map((x) => x.tipo);

test('revisa cada posición: peso 0, bulto, líquido y delicado sin marcar, medidas al revés, no cabe', () => {
  const ctx = cediConErrores();
  const p = (c) => ctx.filas.find((f) => f.CODIGO_ARTICULO === c && f.PASILLO === '07' && f.ARTICULO !== 'JABON BARRA X24' || (c === '9004' && f.CODIGO_ARTICULO === c && f.PESO_KG === 11));
  assert.ok(tipos(revisarPosicion(p('9010'))).includes('bulto_sin_marcar'));
  const aceite = tipos(revisarPosicion(p('9011')));
  assert.ok(aceite.includes('peso_cero') && aceite.includes('liquido_sin_marcar'));
  const gall = tipos(revisarPosicion(p('9012')));
  assert.ok(gall.includes('medidas_al_reves') && gall.includes('delicado_sin_marcar'));
  assert.ok(tipos(revisarPosicion(p('9014'))).includes('no_cabe'));
  const h = revisarPosicion(p('9011'));
  assert.ok(h.every((x) => x.texto && x.porque && x.corregir), 'cada hallazgo explica qué pasa, por qué y cómo corregir');
  assert.equal(h[0].gravedad, 'alta', 'lo más grave primero');
  const sinRevisar = ctx.filas.find((f) => f.PASILLO === '08');
  assert.deepEqual(tipos(revisarPosicion(sinRevisar)), ['sin_revisar']);
});

test('revisa cada artículo: mismo código con datos distintos y líquido que queda sobre delicado en la ruta', () => {
  const ctx = cediConErrores();
  const c = revisarCruces(ctx.filas.filter((f) => f.PASILLO === '07'));
  const inc = c.find((x) => x.tipo === 'codigo_inconsistente');
  assert.ok(inc && /9004/.test(inc.texto) && inc.codigos.length === 2);
  // En el pasillo 07 el PAPEL (delicado) se recoge primero y el SUAVIZANTE y el CLORO (líquidos) después
  const lsd = c.find((x) => x.tipo === 'liquido_sobre_delicado');
  assert.ok(lsd && /Pasillo 07/.test(lsd.texto));
});

test('diagnóstico completo por pasillo, guía de piso y hoja VERIFICACION del Excel', () => {
  const ctx = cediConErrores();
  const ver = { [ctx.filas.find((f) => f.CODIGO_ARTICULO === '9001').CODIGO]: { estado: 'VERIFICADA', por: 'Arregoces', fecha: '2026-11-29' } };
  const d = diagnosticar(ctx.filas, (f) => f.PASILLO === '07', ver);
  assert.equal(d.conteo.verificadas, 1);
  assert.ok(d.conteo.alta >= 3 && d.porPosicion.length >= 5);
  const f = ctx.filas.find((x) => x.CODIGO_ARTICULO === '9011');
  const g = guiaVerificacion(f);
  assert.ok(g.some((t) => /3 cajas/.test(t)) && g.some((t) => /Pesa 3 cajas/.test(t)));
  const filas = filasVerificacion(d, ver);
  assert.ok(filas.some((x) => x.GRAVEDAD === 'ALTA' && x.POR_QUE && x.COMO_CORREGIR));
  assert.ok(filas.some((x) => x.VERIFICADA === 'VERIFICADA' && x.VERIFICADA_POR === 'Arregoces'));
});

test('el agente hace el diagnóstico paso a paso y ofrece verificar la peor posición', async () => {
  const ctx = cediConErrores(), mem = nuevaMemoria();
  const t = entenderTarea('diagnostica cada artículo y posición del pasillo 07', ctx, mem);
  assert.ok(t.tarea && t.tarea.tipo === 'diagnostico' && /pasillo 07/.test(t.tarea.titulo));
  const fin = await correrTarea(t.tarea);
  assert.equal(fin.pasos.filter((p) => p.estado === 'listo').length, 5);
  assert.ok(fin.acciones.some((a) => a.exportar === 'verificacion'));
  const ver = fin.acciones.find((a) => a.opc && /verifica la posición/.test(a.opc));
  assert.ok(ver);
  // «verifica la posición X» → hallazgos con su porqué, guía de piso y botones para marcar
  const t2 = entenderTarea(ver.opc, ctx, mem);
  assert.equal(t2.tarea.tipo, 'verificar_posicion');
  const fin2 = await correrTarea(t2.tarea);
  assert.ok(fin2.pasos[1].lineas.some((l) => /Por qué:/.test(l)) && fin2.pasos[1].lineas.some((l) => /Cómo corregir:/.test(l)));
  assert.ok(fin2.acciones.some((a) => a.marcar && a.estado === 'VERIFICADA'));
  const html = htmlMensaje({ de: 'agente', texto: ['x'], acciones: fin2.acciones }, 3);
  assert.ok(html.includes('data-marcar=') && html.includes('data-estado="VERIFICADA"'));
});

test('pedido de prueba con artículos medidos en 2 estibas, recorrido por la ruta', async () => {
  const ctx = cedi(), mem = nuevaMemoria();
  ctx.agregarPedido = (lineas) => { const id = lineas[0].PEDIDO; ctx.pedidos = [...ctx.pedidos.filter((l) => l.PEDIDO !== id), ...lineas]; };
  // el simulador de la prueba usa la lista viva de pedidos
  const mapa = new Map(ctx.posiciones.filter((p) => !p.faltan.length).map((p) => [p.art.codigo, { fila: p.fila, art: p.art, ia: p.ia }]));
  ctx.simularPedido = (pedido, estibas) => ({ actual: simularPedido(ctx.pedidos.filter((l) => l.PEDIDO === pedido).map((l) => ({ ...l, ESTIBAS_TAREA: estibas || l.ESTIBAS_TAREA })), mapa, PALET, {}), propuesta: null });
  const g = pedidoDePruebaLocal(ctx, { cajas: 40, estibas: 2, id: 'PRUEBA-X', semilla: 7 });
  assert.equal(g.lineas.reduce((s, l) => s + l.CAJAS, 0), 40, 'suma exacta de cajas');
  assert.ok(g.lineas.every((l) => l.ESTIBAS_TAREA === 2 && ctx.posiciones.some((p) => p.art.codigo === l.CODIGO_ARTICULO && !p.faltan.length)), 'solo artículos medidos');
  const q = entenderTarea('crea un pedido de prueba de 30 cajas', ctx, mem);
  assert.ok(q.pregunta && /1 o en 2 estibas/.test(q.pregunta.texto));
  const t = entenderTarea('2 estibas', ctx, mem);
  assert.equal(t.tarea.tipo, 'pedido_prueba');
  const fin = await correrTarea(t.tarea);
  assert.ok(fin.pasos.every((p) => p.estado === 'listo'), fin.pasos.map((p) => p.titulo + ':' + p.estado + ':' + p.lineas.join('|')).join('\n'));
  const id = mem.pedido;
  assert.ok(/^PRUEBA-/.test(id) && ctx.pedidos.some((l) => l.PEDIDO === id));
  // «muéstrame el recorrido» usa el último pedido de la conversación
  const r = entenderTarea('muéstrame el recorrido', ctx, mem);
  assert.equal(r.tarea.tipo, 'recorrido');
  const fr = await correrTarea(r.tarea);
  assert.ok(fr.pasos[1].lineas.some((l) => /^Pasillo 07/.test(l)));
  const rutas = fr.pasos[1].lineas.filter((l) => /^\s+\d+\./.test(l)).map((l) => l.match(/07-(\d{3})x(\d)/)).filter(Boolean).map((m) => Number(m[1]) * 10 + Number(m[2]));
  assert.deepEqual(rutas, [...rutas].sort((a, b) => a - b), 'las paradas van en el orden de la ruta');
});
