// Tareas grandes del agente: entiende el pedido, pregunta lo que falta y lo resuelve paso a paso
// con las funciones reales de la app (no inventa resultados). Funciona sin internet.
import { ZONAS, estadoDe, cuenta } from './datos/layout.js';
import { proponerReubicacion } from './motor/reubicacion.js';
import { analizarPasillo, diagnostico } from './agente.js';
import { diagnosticar, revisarPosicion, guiaVerificacion } from './agente-diagnostico.js';

const sinTildes = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const RE_ZONA_FRIA = /\b(la5[2-4]|te6[23]|fv42|co3[12])\b/;

export function nuevaMemoria() {
  return { pendiente: null, ultimo: null, pasillo: null, zona: null, pedido: null, estibas: null };
}

function pasillosConDatos(ctx) {
  return [...new Set(ctx.filas.filter((f) => f.ESTADO !== 'DIVIDIDA').map((f) => f.PASILLO))];
}

export function detectarPasillo(texto, ctx) {
  const t = sinTildes(texto);
  const fria = t.match(RE_ZONA_FRIA);
  if (fria) return fria[1].toUpperCase();
  const lista = pasillosConDatos(ctx);
  const m = t.match(/(?:pasillo|pas\.?|p)\s*0?(\d{1,2})\b/) || t.match(/^\s*(?:el\s+|y\s+(?:el\s+)?)?0?(\d{1,2})\s*\??\s*$/);
  if (m) { const p = m[1].padStart(2, '0'); if (lista.includes(p)) return p; }
  return null;
}

export function detectarZona(texto) {
  const t = sinTildes(texto);
  if (/no alimento/.test(t)) return 'Seco no alimentos';
  if (/alimento/.test(t)) return 'Seco alimentos';
  for (const { zona } of ZONAS) if (t.includes(sinTildes(zona))) return zona;
  if (/lacteo/.test(t)) return 'Lácteos';
  if (/congelad/.test(t)) return 'Congelado';
  if (/todo el cedi|todos los pasillos|todo$/.test(t)) return 'TODO';
  return null;
}

function detectarEstibas(texto) {
  const t = sinTildes(texto);
  const m = t.match(/\b(1|una|2|dos)\s+estibas?\b/) || t.match(/\bestibas?\s*[:=]?\s*(1|2)\b/);
  if (!m) return null;
  return /2|dos/.test(m[1]) ? 2 : 1;
}

function idsPedidos(ctx) {
  return [...new Set((ctx.pedidos || []).map((p) => String(p.PEDIDO).trim()).filter(Boolean))];
}

function detectarPedido(texto, ctx) {
  const ids = idsPedidos(ctx);
  const t = String(texto);
  const m = t.match(/pedido\s*(?:n[o°º.]*\s*|#\s*|numero\s*|número\s*)?([A-Za-z0-9][A-Za-z0-9-]*)/i);
  const cand = m ? m[1] : (t.trim().match(/^#?\s*([A-Za-z0-9-]{2,})\s*\??$/) || [])[1];
  if (!cand) return null;
  const exacto = ids.find((id) => sinTildes(id) === sinTildes(cand));
  return exacto || (ids.length ? null : cand);
}

const RE_POSICION = /\b((?:[a-z]{2})?\d{2}-\d{3}x[12][ab]?)\b/i;
export function detectarPosicion(texto, ctx) {
  const m = String(texto).match(RE_POSICION);
  if (!m) return null;
  const c = m[1].toUpperCase().replace(/X/, 'x');
  return ctx.filas.find((f) => String(f.CODIGO).toUpperCase() === c.toUpperCase()) ? ctx.filas.find((f) => String(f.CODIGO).toUpperCase() === c.toUpperCase()).CODIGO : null;
}
function detectarCajas(texto) {
  const m = sinTildes(texto).match(/(\d{1,4})\s*(cajas?|bultos?|unidades)/);
  return m ? Math.max(1, Math.min(3000, Number(m[1]))) : null;
}

const INTENCIONES = [
  { tipo: 'verificar_posicion', re: /(verific|revis|diagnost|chequ|audit)\w*.*\b(?:[a-z]{2})?\d{2}-\d{3}x[12][ab]?\b/ },
  { tipo: 'recorrido', re: /(recorrido|ruta de picking|orden de picking|por donde (paso|recojo|voy)|muestra\w*\s+la ruta)/ },
  { tipo: 'pedido_prueba', re: /(pedido\s+(de\s+)?prueba(?!-)|pedido\s+aleatorio|pedido\s+de\s+ejemplo|inventa\w*\s+(un\s+)?pedido|crea\w*\s+(un\s+)?pedido|genera\w*\s+(un\s+)?pedido)/ },
  { tipo: 'diagnostico', re: /(diagnost\w*\s+(de\s+)?(cada|los|las|todos|todas|articul|posicion|datos|el pasillo|la zona|pasillo)|verific\w*\s+(cada|los|las|todos|todas|articul|posicion|datos|el pasillo|pasillo)|revis\w*\s+(cada|todos?|todas?)\s+(los\s+|las\s+)?(articul|posicion)|datos\s+(malos|raros|mal tomados|equivocados)|errores?\s+en\s+(los\s+)?datos|que\s+(datos\s+)?esta\w*\s+mal|audit\w*)/ },
  { tipo: 'reubicacion', re: /(reubic|reorganiz|reacomod|propon\w*\s+(la\s+|una\s+)?(reubic|movim|ubicac)|plan de movimientos|movimientos (del|en el|de|para el) pasillo|ordena\w*\s+el\s+pasillo)/ },
  { tipo: 'pedido', re: /(arm\w*\s+(el\s+|un\s+|este\s+)?pedido|simul\w*\s+(el\s+)?pedido|pedido\s*#?\s*[a-z0-9-]+.*\b(estiba|arma|armar))/ },
  { tipo: 'faltantes', re: /(falta\w*\s+(por\s+)?(medir|tomar|revisar|completar|llenar)|que posiciones faltan|pendientes?\s+(por|de)\s+(medir|tomar)|posiciones incompletas|sin medir|que me falta medir)/ },
  { tipo: 'plan', re: /(que hago hoy|plan (de trabajo|del dia|de hoy|para hoy)|organiza\w*\s+(el\s+)?(dia|trabajo)|por donde empiezo|que sigue\b)/ },
];

// Devuelve null (no es una tarea grande), { pregunta } (falta un dato) o { tarea } (lista para correr).
export function entenderTarea(texto, ctx, mem) {
  const t = sinTildes(texto).trim();
  let tipo = null, datos = {};

  if (mem.pendiente) {
    // ¿Responde a la pregunta que hizo el agente?
    const p = mem.pendiente;
    const resp = intentarCompletar(p, texto, ctx);
    if (resp) { tipo = p.tipo; datos = { ...p.datos, ...resp }; mem.pendiente = null; }
    else if (!INTENCIONES.some((i) => i.re.test(t))) mem.pendiente = null; // cambió de tema
  }
  if (!tipo) {
    const i = INTENCIONES.find((x) => x.re.test(t));
    if (i) tipo = i.tipo;
    // Seguimiento corto: «y el 12?», «y en lácteos?» repite la última tarea con otro pasillo o zona
    else if (mem.ultimo && t.length <= 30 && /^(y\s|ahora\s|tambien\s|el\s|en\s|pasillo|\d)/.test(t) && (detectarPasillo(texto, ctx) || detectarZona(texto) || detectarPedido(texto, ctx))) tipo = mem.ultimo;
    if (!tipo) return null;
    datos = { pasillo: detectarPasillo(texto, ctx), zona: detectarZona(texto), pedido: detectarPedido(texto, ctx), estibas: detectarEstibas(texto), posicion: detectarPosicion(texto, ctx), cajas: detectarCajas(texto) };
  }

  if (tipo === 'verificar_posicion') {
    if (!datos.posicion) return preguntar(mem, tipo, datos, '¿Qué posición verifico? Escríbela así: 05-004x1.', []);
    return { tarea: tareaVerificarPosicion(ctx, datos, mem) };
  }
  if (tipo === 'diagnostico') return { tarea: tareaDiagnostico(ctx, datos, mem) };
  if (tipo === 'pedido_prueba') {
    if (!datos.estibas) return preguntar(mem, tipo, datos, `¿Armo el pedido de prueba${datos.cajas ? ` de ${datos.cajas} cajas` : ''} en 1 o en 2 estibas?`, [{ texto: '1 estiba', valor: '1 estiba' }, { texto: '2 estibas', valor: '2 estibas' }]);
    return { tarea: tareaPedidoPrueba(ctx, datos, mem) };
  }
  if (tipo === 'recorrido') {
    const ped = datos.pedido || mem.pedido;
    if (!ped) {
      const ids = idsPedidos(ctx);
      if (!ids.length) return { tarea: tareaSinPedidos() };
      return preguntar(mem, tipo, datos, '¿De cuál pedido te muestro el recorrido?', ids.slice(-6).reverse().map((id) => ({ texto: `Pedido ${id}`, valor: id })));
    }
    return { tarea: tareaRecorrido(ctx, { ...datos, pedido: ped }, mem) };
  }

  if (tipo === 'reubicacion') {
    if (!datos.pasillo && !datos.zona) return preguntar(mem, tipo, datos, '¿De qué pasillo o zona hago la reubicación?', opcionesPasillo(ctx));
    return { tarea: tareaReubicacion(ctx, datos, mem) };
  }
  if (tipo === 'pedido') {
    const ids = idsPedidos(ctx);
    if (!ids.length) return { tarea: tareaSinPedidos() };
    if (!datos.pedido) return preguntar(mem, tipo, datos, '¿Cuál pedido armo?', ids.slice(0, 6).map((id) => ({ texto: `Pedido ${id}`, valor: id })));
    if (!datos.estibas) return preguntar(mem, tipo, datos, `¿El pedido ${datos.pedido} en 1 o en 2 estibas a la vez?`, [{ texto: '1 estiba', valor: '1 estiba' }, { texto: '2 estibas', valor: '2 estibas' }]);
    return { tarea: tareaPedido(ctx, datos, mem) };
  }
  if (tipo === 'faltantes') return { tarea: tareaFaltantes(ctx, datos, mem) };
  if (tipo === 'plan') return { tarea: tareaPlan(ctx, mem) };
  return null;
}

function preguntar(mem, tipo, datos, texto, opciones) {
  mem.pendiente = { tipo, datos, texto };
  return { pregunta: { texto, opciones } };
}

function intentarCompletar(p, texto, ctx) {
  if (p.tipo === 'reubicacion') {
    const pasillo = detectarPasillo(texto, ctx), zona = detectarZona(texto);
    return pasillo || zona ? { pasillo, zona } : null;
  }
  if (p.tipo === 'verificar_posicion') { const pos = detectarPosicion(texto, ctx); return pos ? { posicion: pos } : null; }
  if (p.tipo === 'recorrido') { const ped = detectarPedido(texto, ctx) || idsPedidos(ctx).find((id) => sinTildes(texto).includes(sinTildes(id))); return ped ? { pedido: ped } : null; }
  if (p.tipo === 'pedido_prueba') {
    const e = detectarEstibas(texto) || (/^\s*(1|una)\s*$/.test(sinTildes(texto)) ? 1 : /^\s*(2|dos)\s*$/.test(sinTildes(texto)) ? 2 : null);
    return e ? { estibas: e } : null;
  }
  if (p.tipo === 'pedido') {
    const r = {};
    if (!p.datos.pedido) { const ped = detectarPedido(texto, ctx) || idsPedidos(ctx).find((id) => sinTildes(texto).includes(sinTildes(id))); if (ped) r.pedido = ped; }
    const e = detectarEstibas(texto) || (/^\s*(1|una)\s*$/.test(sinTildes(texto)) ? 1 : /^\s*(2|dos)\s*$/.test(sinTildes(texto)) ? 2 : null);
    if (e) r.estibas = e;
    return Object.keys(r).length ? r : null;
  }
  return null;
}

function opcionesPasillo(ctx) {
  const porPasillo = new Map();
  for (const p of ctx.posiciones) if (!p.faltan.length && p.clase) porPasillo.set(p.fila.PASILLO, (porPasillo.get(p.fila.PASILLO) || 0) + 1);
  const mejores = [...porPasillo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([pas, n]) => ({ texto: `Pasillo ${pas} (${n} completas)`, valor: `pasillo ${pas}` }));
  return [...mejores, { texto: 'Todo el CEDI', valor: 'todo el CEDI' }];
}

function contar(filas) {
  const c = { total: 0, 'SIN REVISAR': 0, VACIA: 0, INCOMPLETA: 0, COMPLETA: 0 };
  for (const f of filas.filter(cuenta)) { c.total++; c[estadoDe(f)]++; }
  c.revisadas = c.total - c['SIN REVISAR'];
  return c;
}

function donde(datos) {
  if (datos.pasillo) return `el pasillo ${datos.pasillo}`;
  if (datos.zona && datos.zona !== 'TODO') return datos.zona;
  return 'todo el CEDI';
}
const enAlcance = (datos) => (f) => (!datos.pasillo || f.PASILLO === datos.pasillo) && (!datos.zona || datos.zona === 'TODO' || datos.pasillo || f.SECCION === datos.zona);

// ───────── Reubicación de un pasillo o zona ─────────
function tareaReubicacion(ctx, datos, mem) {
  mem.ultimo = 'reubicacion'; mem.pasillo = datos.pasillo || null; mem.zona = datos.pasillo ? null : datos.zona;
  const alc = enAlcance(datos);
  const usables = () => ctx.posiciones.filter((p) => !p.faltan.length && p.clase && alc(p.fila));
  let pr = null, top = [];
  return {
    tipo: 'reubicacion', titulo: `Reubicación de ${donde(datos)}`,
    pasos: [
      { titulo: 'Revisar los datos tomados', correr: () => {
        const c = contar(ctx.filas.filter(alc));
        const lineas = [`${c.COMPLETA} posiciones completas, ${c.INCOMPLETA} a medias, ${c.VACIA} vacías y ${c['SIN REVISAR']} sin revisar (de ${c.total}).`];
        if (c.COMPLETA < 2) return { lineas: [...lineas, 'No hay suficientes posiciones completas para proponer movimientos. Primero toma los datos de este pasillo en «Tomar datos».'], parar: true };
        if (pct(c.COMPLETA, c.total - c.VACIA) < 60) lineas.push(`Ojo: solo el ${pct(c.COMPLETA, c.total - c.VACIA)} % tiene datos completos; la propuesta puede cambiar cuando se complete el resto.`);
        return { lineas };
      } },
      { titulo: 'Analizar el orden de la ruta', correr: () => {
        const pas = datos.pasillo ? [datos.pasillo] : [...new Set(usables().map((p) => p.fila.PASILLO))];
        const an = pas.map((x) => analizarPasillo(ctx.posiciones, x)).filter((a) => a.n >= 2);
        if (!an.length) return { lineas: ['Hay muy pocas posiciones por pasillo para medir el orden.'] };
        if (datos.pasillo) {
          const a = an[0];
          return { lineas: [`Orden BASE → MEDIO → TOPE al ${a.orden} % de lo ideal (${a.n} posiciones).`,
            a.delicadosAlInicio.length ? `Delicados al inicio (quedarían abajo): ${a.delicadosAlInicio.slice(0, 4).map((p) => `${p.art.nombre} en ${p.fila.CODIGO}`).join(', ')}.` : 'No hay delicados al inicio de la ruta.',
            a.pesadosAlFinal.length ? `Pesados al final (quedarían encima): ${a.pesadosAlFinal.slice(0, 4).map((p) => `${p.art.nombre} en ${p.fila.CODIGO}`).join(', ')}.` : 'No hay pesados al final.'] };
        }
        const peores = [...an].sort((x, y) => x.orden - y.orden).slice(0, 4);
        return { lineas: ['Pasillos con el orden más bajo:', ...peores.map((a) => `• ${a.pasillo}: ${a.orden} % (${a.n} posiciones)`)] };
      } },
      { titulo: 'Calcular los movimientos', correr: () => {
        pr = proponerReubicacion(usables());
        if (!pr.movimientos.length) return { lineas: ['Con los datos que hay, el orden ya está bien: no hace falta mover nada.'], parar: true };
        return { lineas: [`${pr.movimientos.length} movimientos propuestos${pr.ciclos ? `, con ${pr.ciclos} cadenas cerradas (hace falta una ubicación temporal libre)` : ''}.`] };
      } },
      { titulo: 'Priorizar los que más mejoran el palet', correr: () => {
        const sec = new Map(ctx.filas.map((f) => [f.CODIGO, Number(f.SECUENCIA_RUTA)]));
        const ganancia = (m) => Math.abs((sec.get(m.desde) || 0) - (sec.get(m.hacia) || 0)) * (m.clase === 'MEDIO' ? 0.5 : 1);
        top = [...pr.movimientos].sort((a, b) => ganancia(b) - ganancia(a)).slice(0, 8);
        return { lineas: top.map((m, i) => `${i + 1}. ${m.articulo} (${m.clase}): ${m.desde} → ${m.hacia}`) };
      } },
      { titulo: 'Siguiente paso', correr: () => ({
        lineas: ['El plan completo queda en la pestaña «Reubicar» (con Excel para el supervisor). Antes de mover, pruébalo con pedidos reales en «Pedidos».',
          'La aprobación es del supervisor y el cambio en el WPMS lo hace el CEDI.'],
        acciones: [{ texto: 'Abrir Reubicar', ir: 'reubicar' }, { texto: 'Probar con pedidos', ir: 'pedidos' }],
      }) },
    ],
    leccion: (res) => ({ tema: 'Reubicación', titulo: `Reubicación de ${donde(datos)}`,
      contenido: `Pedido: proponer la reubicación de ${donde(datos)}. Resultado: ${res.map((r) => r.lineas[0]).join(' · ').slice(0, 600)}. Para la próxima: ${res[0]?.lineas?.[1]?.startsWith('Ojo') ? 'completar primero las posiciones a medias' : 'probar la propuesta con pedidos reales antes de llevarla al supervisor'}.` }),
  };
}

// ───────── Armar un pedido en 1 o 2 estibas ─────────
function tareaSinPedidos() {
  return { tipo: 'pedido', titulo: 'Armar un pedido', pasos: [{ titulo: 'Buscar pedidos cargados', correr: () => ({
    lineas: ['No hay pedidos cargados en este celular. Carga la hoja PEDIDOS (pedido, tienda, código, artículo, cajas, estibas) en Inicio, o arma uno en «Calcular» con la lista del pedido.'],
    acciones: [{ texto: 'Ir a Inicio', ir: 'inicio' }], parar: true }) }] };
}

function tareaPedido(ctx, datos, mem) {
  mem.ultimo = 'pedido'; mem.pedido = datos.pedido; mem.estibas = datos.estibas;
  const lineasPedido = () => ctx.pedidos.filter((l) => String(l.PEDIDO).trim() === datos.pedido);
  let r = null;
  const otra = datos.estibas === 2 ? 1 : 2;
  const resumenTxt = (x) => `${x.estibas} estiba(s), ${x.cajas} cajas, altura máx. ${Math.round(x.alturaMax)} mm`;
  return {
    tipo: 'pedido', titulo: `Pedido ${datos.pedido} en ${datos.estibas} estiba${datos.estibas === 2 ? 's' : ''}`,
    pasos: [
      { titulo: 'Buscar el pedido', correr: () => {
        const l = lineasPedido();
        if (!l.length) return { lineas: [`No encontré el pedido ${datos.pedido} entre los pedidos cargados.`], parar: true };
        const cajas = l.reduce((s, x) => s + (Number(x.CAJAS) || 0), 0);
        return { lineas: [`${l.length} líneas, ${cajas} cajas de ${new Set(l.map((x) => x.CODIGO_ARTICULO)).size} artículos${l[0].TIENDA ? ` para ${l[0].TIENDA}` : ''}.`] };
      } },
      { titulo: 'Ordenar por la ruta y armar', correr: () => {
        if (typeof ctx.simularPedido !== 'function') return { lineas: ['Esta versión de la app no permite armar desde el agente: usa la pestaña «Pedidos».'], parar: true };
        r = ctx.simularPedido(datos.pedido, datos.estibas);
        const x = (r.propuesta || r.actual).resumen;
        const lineas = [`Con la ${r.propuesta ? 'propuesta' : 'ubicación actual'}: ${resumenTxt(x)}.`];
        if (r.actual.faltantes.length) lineas.push(`Sin datos completos (no se armaron): ${r.actual.faltantes.slice(0, 5).join(', ')}${r.actual.faltantes.length > 5 ? '…' : ''}.`);
        return { lineas };
      } },
      { titulo: 'Revisar la calidad del armado', correr: () => {
        const x = (r.propuesta || r.actual).resumen, alerta = [];
        if (x.sobreDelicado) alerta.push(`${x.sobreDelicado} cajas pesadas sobre delicados`);
        if (x.inversiones) alerta.push(`${x.inversiones} inversiones (liviano debajo de pesado)`);
        if (x.sobrecarga) alerta.push(`${x.sobrecarga} cajas con sobrecarga`);
        if (x.cgFuera) alerta.push(`${x.cgFuera} estiba(s) con el centro de gravedad fuera`);
        if (x.estibasExtra) alerta.push(`${x.estibasExtra} estiba(s) extra por altura o peso`);
        const maxAlt = ctx.palet?.alturaMaxTotal;
        if (maxAlt && x.alturaMax > maxAlt) alerta.push(`pasa la altura máxima (${Math.round(x.alturaMax)} de ${maxAlt} mm)`);
        return { lineas: [alerta.length ? `Revisar: ${alerta.join('; ')}.` : 'Armado limpio: sin delicados aplastados, sin inversiones ni sobrecarga.'] };
      } },
      { titulo: 'Revisión antes de ejecutar en el CEDI', correr: () => {
        if (typeof ctx.validarPedido !== 'function') return { lineas: ['Esta versión de la app no tiene la revisión previa: revisa el armado en «Armar a pedido en 3D».'] };
        const v = ctx.validarPedido(datos.pedido, datos.estibas);
        if (!v) return { lineas: [`No encontré el pedido ${datos.pedido} para revisarlo.`] };
        const lineas = [];
        const cifras = `${v.correctas} de ${v.revisiones} revisiones correctas (${v.armadas} de ${v.totalCajas} cajas en ${v.estibas} estiba${v.estibas === 1 ? '' : 's'})`;
        if (v.listo) lineas.push(`✅ LISTO PARA EJECUTAR: ${cifras}.`);
        else {
          lineas.push(`⛔ NO EJECUTAR TODAVÍA: ${cifras}.`);
          for (const p of v.problemas.slice(0, 5)) lineas.push(`• ${p}`);
          if (v.problemas.length > 5) lineas.push(`… y ${v.problemas.length - 5} más.`);
        }
        if (v.correcciones.length) lineas.push(`Se corrigió antes: ${v.correcciones.slice(0, 3).join('; ')}${v.correcciones.length > 3 ? '…' : ''}.`);
        if (v.avisos.length) lineas.push(`Para revisar: ${v.avisos.slice(0, 2).join('; ')}${v.avisos.length > 2 ? '…' : ''}.`);
        return { lineas };
      } },
      { titulo: `Comparar con ${otra} estiba${otra === 2 ? 's' : ''}${ctx.propuesta ? ' y con la ubicación actual' : ''}`, correr: () => {
        const lineas = [];
        const o = ctx.simularPedido(datos.pedido, otra);
        const a = (r.propuesta || r.actual).resumen, b = (o.propuesta || o.actual).resumen;
        lineas.push(`En ${otra} estiba${otra === 2 ? 's' : ''}: ${resumenTxt(b)}, ${b.inversiones} inversiones y ${b.sobreDelicado} sobre delicados (vs ${a.inversiones} y ${a.sobreDelicado}).`);
        if (r.propuesta) lineas.push(`Con la ubicación actual: ${r.actual.resumen.inversiones} inversiones y ${r.actual.resumen.sobreDelicado} sobre delicados → la propuesta ${r.propuesta.resumen.inversiones + r.propuesta.resumen.sobreDelicado <= r.actual.resumen.inversiones + r.actual.resumen.sobreDelicado ? 'mejora o iguala' : 'empeora'} este pedido.`);
        return { lineas };
      } },
      { titulo: 'Ver en 3D', correr: () => ({ lineas: ['Ábrelo en «Pedidos» para verlo en 3D capa por capa o en video.'], acciones: [{ texto: `Ver el pedido ${datos.pedido} en 3D`, pedido: datos.pedido }] }) },
    ],
    leccion: (res) => ({ tema: 'Pedidos', titulo: `Pedido ${datos.pedido} en ${datos.estibas} estiba(s)`,
      contenido: `Pedido: armar el pedido ${datos.pedido} en ${datos.estibas} estiba(s). Resultado: ${(res[1]?.lineas?.[0] || '')} ${(res[2]?.lineas?.[0] || '')} Revisión previa: ${(res[3]?.lineas?.[0] || '')} Comparación: ${(res[4]?.lineas?.[0] || '')}`.slice(0, 900) }),
  };
}

// ───────── Qué falta por medir ─────────
const NOMBRES_CAMPO = { ARTICULO: 'artículo', CODIGO_ARTICULO: 'código', LARGO_A_MM: 'largo', ANCHO_B_MM: 'ancho', ALTO_H_MM: 'alto', PESO_KG: 'peso', EMPAQUE: 'empaque', LIQUIDO: 'líquido', DELICADO: 'delicado' };
function tareaFaltantes(ctx, datos, mem) {
  mem.ultimo = 'faltantes'; mem.pasillo = datos.pasillo || null; mem.zona = datos.pasillo ? null : datos.zona;
  const alc = enAlcance(datos);
  const filas = () => ctx.filas.filter(alc).filter(cuenta);
  return {
    tipo: 'faltantes', titulo: `Qué falta por medir en ${donde(datos)}`,
    pasos: [
      { titulo: 'Contar por estado', correr: () => {
        const c = contar(ctx.filas.filter(alc));
        return { lineas: [`${c.revisadas} de ${c.total} revisadas (${pct(c.revisadas, c.total)} %). Completas ${c.COMPLETA} · a medias ${c.INCOMPLETA} · vacías ${c.VACIA} · sin revisar ${c['SIN REVISAR']}.`] };
      } },
      { titulo: 'Posiciones a medias y qué les falta', correr: () => {
        const inc = filas().filter((f) => estadoDe(f) === 'INCOMPLETA');
        if (!inc.length) return { lineas: ['No hay posiciones a medias.'] };
        const lineas = inc.slice(0, 8).map((f) => `• ${f.CODIGO}${f.ARTICULO ? ` (${f.ARTICULO})` : ''}: falta ${Object.keys(NOMBRES_CAMPO).filter((k) => String(f[k] ?? '').trim() === '').map((k) => NOMBRES_CAMPO[k]).join(', ')}`);
        if (inc.length > 8) lineas.push(`…y ${inc.length - 8} más.`);
        return { lineas };
      } },
      { titulo: 'Siguientes sin revisar en la ruta', correr: () => {
        const sr = filas().filter((f) => estadoDe(f) === 'SIN REVISAR').sort((a, b) => String(a.PASILLO).localeCompare(String(b.PASILLO)) || Number(a.SECUENCIA_RUTA) - Number(b.SECUENCIA_RUTA));
        return { lineas: [sr.length ? `En orden de ruta: ${sr.slice(0, 10).map((f) => f.CODIGO).join(', ')}${sr.length > 10 ? '…' : ''}.` : 'No quedan posiciones sin revisar aquí.'] };
      } },
      { titulo: 'Plan sugerido', correr: () => {
        const porPas = new Map();
        for (const f of filas()) { const e = estadoDe(f); if (e === 'SIN REVISAR' || e === 'INCOMPLETA') porPas.set(f.PASILLO, (porPas.get(f.PASILLO) || 0) + (e === 'INCOMPLETA' ? 2 : 1)); }
        const orden = [...porPas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p]) => p);
        return { lineas: [orden.length ? `Empieza por completar las posiciones a medias y luego el pasillo ${orden.join(', luego el ')}.` : 'Todo está tomado aquí. Sigue con la reubicación.'],
          acciones: [{ texto: 'Ir a Tomar datos', ir: 'tomar' }] };
      } },
    ],
    leccion: null,
  };
}

// ───────── Diagnóstico y verificación de cada artículo y cada posición ─────────
const ICONO_G = { alta: '🔴', media: '🟠', baja: '🟡' };
function tareaDiagnostico(ctx, datos, mem) {
  mem.ultimo = 'diagnostico'; mem.pasillo = datos.pasillo || null; mem.zona = datos.pasillo ? null : datos.zona;
  const alc = enAlcance(datos);
  let d = null;
  return {
    tipo: 'diagnostico', titulo: `Diagnóstico de ${donde(datos)}`,
    pasos: [
      { titulo: 'Revisar cada posición', correr: () => {
        d = diagnosticar(ctx.filas, alc, ctx.verificaciones || {});
        const c = d.conteo;
        if (!c.posiciones) return { lineas: ['No hay posiciones en ese alcance.'], parar: true };
        return { lineas: [`${c.posiciones} posiciones: ${c.revisadas} revisadas, ${c.sinHallazgos} sin hallazgos, ${c.conHallazgos} con hallazgos, ${c.verificadas} verificadas en piso.`,
          `Hallazgos: ${c.alta} graves 🔴, ${c.media} a revisar 🟠, ${c.baja} leves 🟡.`] };
      } },
      { titulo: 'Revisar cada artículo (códigos y nombres)', correr: () => {
        const art = d.cruces.filter((x) => x.tipo !== 'liquido_sobre_delicado');
        return { lineas: art.length ? art.slice(0, 6).map((x) => `${ICONO_G[x.gravedad]} ${x.texto}`).concat(art.length > 6 ? [`…y ${art.length - 6} más (en el Excel).`] : []) : ['Sin códigos repetidos con datos distintos ni nombres con varios códigos.'] };
      } },
      { titulo: 'Riesgos al armar el palet en la ruta', correr: () => {
        const r = d.cruces.filter((x) => x.tipo === 'liquido_sobre_delicado');
        const lineas = r.map((x) => `${ICONO_G[x.gravedad]} ${x.texto} ${x.corregir}`);
        if (datos.pasillo) {
          const a = analizarPasillo(ctx.posiciones, datos.pasillo);
          if (a.n >= 2) lineas.push(`Orden BASE → MEDIO → TOPE del pasillo ${datos.pasillo}: ${a.orden} % de lo ideal.`);
        }
        return { lineas: lineas.length ? lineas : ['Sin líquidos que queden encima de delicados en la ruta.'] };
      } },
      { titulo: 'Lo primero que hay que corregir', correr: () => {
        const top = d.porPosicion.filter((p) => p.hallazgos.some((h) => h.tipo !== 'sin_revisar')).slice(0, 8);
        if (!top.length) return { lineas: [d.conteo.conHallazgos ? 'Solo quedan posiciones sin revisar: tómalas en «Tomar datos».' : 'No hay nada que corregir. ¡Buen trabajo!'] };
        return { lineas: top.map((p) => `${ICONO_G[p.hallazgos[0].gravedad]} ${p.codigo}${p.articulo ? ` (${p.articulo})` : ''}: ${p.hallazgos[0].texto} → ${p.hallazgos[0].corregir}`) };
      } },
      { titulo: 'Cómo verificar en piso', correr: () => {
        const primera = d.porPosicion.find((p) => p.hallazgos.some((h) => h.tipo !== 'sin_revisar'));
        const acciones = [{ texto: 'Exportar informe (Excel)', exportar: 'verificacion' }, { texto: 'Ir a Tomar datos', ir: 'tomar' }];
        if (primera) acciones.unshift({ texto: `Verificar ${primera.codigo}`, opc: `verifica la posición ${primera.codigo}` });
        return { lineas: ['Por cada posición con hallazgos: confirma la etiqueta y el código, mide 3 cajas en mm (anota el mayor), pesa 3 y promedia, y revisa líquido, delicado y bulto.',
          'Corrige en «Tomar datos» y pídeme «verifica la posición …» para marcarla como verificada.'], acciones };
      } },
    ],
    leccion: (res) => ({ tema: 'Diagnóstico', titulo: `Diagnóstico de ${donde(datos)}`,
      contenido: `Pedido: diagnosticar artículos y posiciones de ${donde(datos)}. Resultado: ${res[0]?.lineas?.join(' ') || ''} ${res[3]?.lineas?.[0] || ''}`.slice(0, 900) }),
  };
}

function tareaVerificarPosicion(ctx, datos, mem) {
  mem.ultimo = 'verificar_posicion';
  const f = ctx.filas.find((x) => x.CODIGO === datos.posicion);
  mem.pasillo = f?.PASILLO || mem.pasillo;
  let h = [];
  return {
    tipo: 'verificar_posicion', titulo: `Verificación de ${datos.posicion}`,
    pasos: [
      { titulo: 'Datos tomados', correr: () => {
        if (!f) return { lineas: ['No encontré esa posición.'], parar: true };
        const v = (ctx.verificaciones || {})[f.CODIGO];
        return { lineas: [f.ARTICULO ? `${f.ARTICULO} (código ${f.CODIGO_ARTICULO || '?'}): ${f.LARGO_A_MM || '?'}×${f.ANCHO_B_MM || '?'}×${f.ALTO_H_MM || '?'} mm, ${f.PESO_KG || '?'} kg, ${f.EMPAQUE || 'empaque ?'}${String(f.LIQUIDO).toUpperCase().startsWith('S') ? ', líquido' : ''}${String(f.DELICADO).toUpperCase().startsWith('S') ? ', delicado' : ''}.` : 'Sin artículo registrado todavía.',
          v ? `Verificación anterior: ${v.estado === 'VERIFICADA' ? 'verificada' : 'con hallazgos'}${v.por ? ` por ${v.por}` : ''} el ${String(v.fecha || '').slice(0, 10)}.` : 'Todavía no se ha verificado en piso.'] };
      } },
      { titulo: 'Hallazgos', correr: () => {
        h = revisarPosicion(f);
        const cruces = diagnosticar(ctx.filas, () => true).cruces.filter((c) => c.codigos.includes(f.CODIGO));
        const todas = [...h, ...cruces];
        if (!todas.length) return { lineas: ['Sin hallazgos: los datos son coherentes.'] };
        return { lineas: todas.flatMap((x) => [`${ICONO_G[x.gravedad]} ${x.texto}`, `   Por qué: ${x.porque}`, `   Cómo corregir: ${x.corregir}`]) };
      } },
      { titulo: 'Verificación en piso', correr: () => ({ lineas: guiaVerificacion(f, h).map((t, i) => `${i + 1}. ${t}`) }) },
      { titulo: 'Marcar el resultado', correr: () => ({
        lineas: ['Cuando termines de revisar en piso, márcala. Queda en este celular y, con señal, lo ven todos.'],
        acciones: [{ texto: '✓ Marcar verificada', marcar: f.CODIGO, estado: 'VERIFICADA' }, { texto: '⚠ Quedó con hallazgos', marcar: f.CODIGO, estado: 'CON_HALLAZGOS' }, { texto: 'Ir a Tomar datos', ir: 'tomar' }],
      }) },
    ],
    leccion: null,
  };
}

// ───────── Pedido de prueba (artículos ya medidos) en 1 o 2 estibas ─────────
function azar(semilla) { let x = semilla >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
// Genera un pedido realista con artículos COMPLETOS del alcance: mezcla de BASE, MEDIO y TOPE.
export function pedidoDePruebaLocal(ctx, { cajas = 60, zona = null, pasillo = null, estibas = 1, id = null, semilla = Date.now() } = {}) {
  const r = azar(semilla);
  const usables = (ctx.posiciones || []).filter((p) => !p.faltan.length && p.clase && (!pasillo || p.fila.PASILLO === pasillo) && (!zona || zona === 'TODO' || pasillo || p.fila.SECCION === zona));
  const porCodigo = new Map();
  for (const p of usables) if (p.art.codigo && !porCodigo.has(p.art.codigo)) porCodigo.set(p.art.codigo, p);
  const arts = [...porCodigo.values()];
  if (!arts.length) return { lineas: [], motivo: 'No hay artículos con datos completos en ese alcance.' };
  const n = Math.max(1, Math.min(arts.length, Math.round(Math.min(25, Math.max(3, cajas / 6)))));
  const elegidos = [...arts].sort(() => r() - 0.5).slice(0, n);
  const pesos = elegidos.map(() => 0.3 + r());
  const suma = pesos.reduce((a, b) => a + b, 0);
  const cant = pesos.map((w) => Math.max(1, Math.floor((w / suma) * cajas)));
  let resto = cajas - cant.reduce((a, b) => a + b, 0);
  for (let i = 0; resto > 0; i = (i + 1) % cant.length, resto--) cant[i]++;
  for (let i = 0; resto < 0 && i < cant.length; i++) while (resto < 0 && cant[i] > 1) { cant[i]--; resto++; }
  const pid = id || `PRUEBA-${new Date().toISOString().slice(5, 16).replace(/[-T:]/g, '')}`;
  const fecha = new Date().toISOString().slice(0, 10);
  return { lineas: elegidos.map((p, i) => ({ PEDIDO: pid, TIENDA: 'Tienda de prueba', FECHA: fecha, CODIGO_ARTICULO: p.art.codigo, ARTICULO: p.art.nombre, CAJAS: cant[i], ESTIBAS_TAREA: estibas })) };
}

function tareaPedidoPrueba(ctx, datos, mem) {
  const cajas = datos.cajas || 60;
  const id = `PRUEBA-${new Date().toISOString().slice(5, 16).replace(/[-T:]/g, '')}`;
  const armado = tareaPedido(ctx, { pedido: id, estibas: datos.estibas }, mem);
  return {
    tipo: 'pedido_prueba', titulo: `Pedido de prueba de ${cajas} cajas${datos.zona && datos.zona !== 'TODO' ? ` de ${datos.zona}` : ''} en ${datos.estibas} estiba${datos.estibas === 2 ? 's' : ''}`,
    pasos: [
      { titulo: 'Crear el pedido con artículos ya medidos', correr: () => {
        const op = { cajas, zona: datos.zona, pasillo: datos.pasillo, estibas: datos.estibas, id };
        // Si la app trae su propio generador (armado a pedido), se usa ese; si no, el del agente.
        const g = typeof ctx.crearPedidoPrueba === 'function' ? ctx.crearPedidoPrueba(op) : pedidoDePruebaLocal(ctx, op);
        const lineas = Array.isArray(g) ? g : g?.lineas || [];
        if (!lineas.length) return { lineas: [g?.motivo || 'No hay artículos medidos para armar un pedido. Toma primero los datos en «Tomar datos».'], parar: true };
        if (typeof ctx.agregarPedido !== 'function') return { lineas: ['Esta versión de la app no deja guardar pedidos desde el agente.'], parar: true };
        ctx.agregarPedido(lineas);
        return { lineas: [`Pedido ${id}: ${lineas.length} artículos, ${lineas.reduce((s, l) => s + (Number(l.CAJAS) || 0), 0)} cajas (queda guardado en «Pedidos» como prueba).`,
          `Artículos: ${lineas.slice(0, 6).map((l) => `${l.ARTICULO} ×${l.CAJAS}`).join(', ')}${lineas.length > 6 ? '…' : ''}.`] };
      } },
      ...armado.pasos.slice(1),
      { titulo: 'Recorrido y reubicación', correr: () => ({ lineas: ['Puedes pedirme el recorrido de picking de este pedido o la reubicación del pasillo que más inversiones tenga.'],
        acciones: [{ texto: 'Ver el recorrido', opc: `muéstrame el recorrido del pedido ${id}` }, { texto: 'Proponer reubicación', opc: 'propón la reubicación' }] }) },
    ],
    leccion: armado.leccion,
  };
}

// ───────── Recorrido de picking de un pedido ─────────
function tareaRecorrido(ctx, datos, mem) {
  mem.ultimo = 'recorrido'; mem.pedido = datos.pedido;
  const clase = new Map((ctx.posiciones || []).map((p) => [p.fila.CODIGO, p.clase]));
  let paradas = [], yaOrdenadas = false;
  return {
    tipo: 'recorrido', titulo: `Recorrido del pedido ${datos.pedido}`,
    pasos: [
      { titulo: 'Ubicar cada artículo', correr: () => {
        if (typeof ctx.recorridoPedido === 'function') { const r = ctx.recorridoPedido(datos.pedido); if (r?.paradas) { paradas = r.paradas; yaOrdenadas = true; return { lineas: [`${paradas.length} paradas.`] }; } }
        const lineas = (ctx.pedidos || []).filter((l) => String(l.PEDIDO).trim() === datos.pedido);
        if (!lineas.length) return { lineas: [`No encontré el pedido ${datos.pedido}.`], parar: true };
        const sin = [];
        for (const l of lineas) {
          const f = ctx.filas.find((x) => String(x.CODIGO_ARTICULO).trim() === String(l.CODIGO_ARTICULO).trim() && x.ESTADO !== 'DIVIDIDA');
          if (!f) { sin.push(l.ARTICULO || l.CODIGO_ARTICULO); continue; }
          paradas.push({ codigo: f.CODIGO, seccion: f.SECCION, pasillo: f.PASILLO, ruta: Number(f.SECUENCIA_RUTA) || 0, articulo: l.ARTICULO || f.ARTICULO, cajas: Number(l.CAJAS) || 0, clase: clase.get(f.CODIGO) || '' });
        }
        return { lineas: [`${paradas.length} de ${lineas.length} artículos ubicados.${sin.length ? ` Sin ubicación: ${sin.slice(0, 4).join(', ')}${sin.length > 4 ? '…' : ''}.` : ''}`] };
      } },
      { titulo: 'Ordenar por la ruta del CEDI', correr: () => {
        // Si el recorrido viene del motor (recorrido.js) ya está en el orden real de las zonas del CEDI;
        // solo se ordena aquí cuando el agente lo armó por su cuenta (por la secuencia de la ruta)
        if (!yaOrdenadas) paradas.sort((a, b) => a.ruta - b.ruta);
        const lineas = [];
        let pas = null;
        paradas.forEach((p, i) => {
          if (p.pasillo !== pas) { pas = p.pasillo; lineas.push(`Pasillo ${pas}${p.seccion ? ` (${p.seccion})` : ''}:`); }
          lineas.push(`   ${i + 1}. ${p.codigo} · ${p.articulo} ×${p.cajas}${p.clase ? ` · ${p.clase}` : ''}`);
        });
        return { lineas: lineas.slice(0, 40).concat(lineas.length > 40 ? ['…'] : []) };
      } },
      { titulo: 'Revisar el orden para el palet', correr: () => {
        const peso = { BASE: 3, MEDIO: 2, TOPE: 1 };
        let inv = 0; const porPas = new Map();
        for (let i = 1; i < paradas.length; i++) {
          const a = peso[paradas[i - 1].clase] || 0, b = peso[paradas[i].clase] || 0;
          if (a && b && b > a) { inv++; porPas.set(paradas[i].pasillo, (porPas.get(paradas[i].pasillo) || 0) + 1); }
        }
        const peor = [...porPas.entries()].sort((x, y) => y[1] - x[1])[0];
        return { lineas: [inv ? `${inv} veces se recoge algo más pesado después de algo más liviano (inversiones): ese palet se arma mal sin reacomodar.` : 'El orden de la ruta arma bien el palet: lo pesado sale primero.'],
          acciones: [...(peor ? [{ texto: `Reubicar el pasillo ${peor[0]}`, opc: `propón la reubicación del pasillo ${peor[0]}` }] : []), { texto: `Ver el pedido ${datos.pedido} en 3D`, pedido: datos.pedido }] };
      } },
    ],
    leccion: null,
  };
}

// ───────── Plan del día ─────────
function tareaPlan(ctx, mem) {
  mem.ultimo = 'plan';
  let d = null;
  return {
    tipo: 'plan', titulo: 'Plan de trabajo de hoy',
    pasos: [
      { titulo: 'Ver el avance', correr: () => { d = diagnostico(ctx); return { lineas: [`${d.av.revisadas} de ${d.av.total} posiciones revisadas; ${d.av.COMPLETA} completas y ${d.av.INCOMPLETA} a medias.`] }; } },
      { titulo: 'Lo más urgente', correr: () => ({ lineas: d.mejoras.length ? d.mejoras.slice(0, 3).map((m, i) => `${i + 1}. ${m.texto}`) : ['No hay mejoras urgentes con los datos actuales.'] }) },
      { titulo: 'Siguiente paso', correr: () => ({ lineas: [d.siguiente] }) },
    ],
    leccion: null,
  };
}

// Corre los pasos uno por uno, avisando el avance (para que la pantalla lo muestre).
export async function correrTarea(tarea, alAvanzar = () => {}) {
  const pasos = tarea.pasos.map((p) => ({ titulo: p.titulo, estado: 'pendiente', lineas: [] }));
  const resultados = [];
  const acciones = [];
  for (let i = 0; i < tarea.pasos.length; i++) {
    pasos[i].estado = 'trabajando';
    alAvanzar(pasos);
    await new Promise((r) => setTimeout(r, 60)); // deja pintar la pantalla entre pasos (no se cuelga)
    let r;
    try { r = tarea.pasos[i].correr() || { lineas: [] }; }
    catch (e) { r = { lineas: [`No pude completar este paso: ${e.message || e}`], parar: true, error: true }; }
    pasos[i].estado = r.error ? 'error' : 'listo';
    pasos[i].lineas = r.lineas || [];
    resultados.push(r);
    if (r.acciones) acciones.push(...r.acciones);
    if (r.parar) { for (let j = i + 1; j < pasos.length; j++) pasos[j].estado = 'omitido'; break; }
  }
  alAvanzar(pasos);
  return { pasos, resultados, acciones, leccion: tarea.leccion && resultados.length >= 3 ? tarea.leccion(resultados) : null };
}

// Resumen corto de los datos REALES de la app para que la IA de la nube no invente.
export function hechosParaIA(ctx, mem) {
  const d = diagnostico(ctx);
  const h = [`Avance total: ${d.av.revisadas} de ${d.av.total} posiciones revisadas; completas ${d.av.COMPLETA}, a medias ${d.av.INCOMPLETA}, vacías ${d.av.VACIA}, sin revisar ${d.av['SIN REVISAR']}.`];
  for (const z of d.zonas) if (z.total) h.push(`${z.zona}: ${z.revisadas}/${z.total} revisadas, ${z.COMPLETA} completas.`);
  if (d.mejoras.length) h.push('Mejoras sugeridas: ' + d.mejoras.slice(0, 5).map((m) => m.texto).join(' | '));
  h.push(`Siguiente paso sugerido: ${d.siguiente}`);
  const ids = idsPedidos(ctx);
  h.push(ids.length ? `Pedidos cargados: ${ids.length} (${ids.slice(0, 8).join(', ')}).` : 'No hay pedidos cargados.');
  if (ctx.propuesta) h.push(`Hay una propuesta de reubicación con ${ctx.propuesta.movimientos?.length || 0} movimientos.`);
  const p = ctx.palet || {};
  h.push(`Estiba: ${p.largo}×${p.ancho} mm, altura máxima total ${p.alturaMaxTotal} mm, carga máxima ${p.cargaMax} kg${ctx.paletConfirmado ? ' (confirmado)' : ' (valores de ejemplo, sin confirmar con el CEDI)'}.`);
  if (mem?.pasillo) {
    const a = analizarPasillo(ctx.posiciones, mem.pasillo);
    h.push(`Pasillo ${mem.pasillo}: ${a.n} posiciones completas; orden de la ruta al ${a.orden} %; delicados al inicio ${a.delicadosAlInicio.length}; pesados al final ${a.pesadosAlFinal.length}.`);
  }
  return h.join('\n').slice(0, 5000);
}
