// Diagnóstico y verificación de cada artículo y cada posición (funciona sin internet).
// Revisa los datos tomados, explica cada hallazgo (qué pasa, por qué importa y cómo corregirlo)
// y guía la verificación en piso. No cambia los datos: solo los revisa.
import { estadoDe, cuenta, revisarDatos } from './datos/layout.js';

const sinTildes = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const vacio = (v) => String(v ?? '').trim() === '';
const si = (v) => /^(si|sí|s|x|1|true)$/i.test(String(v ?? '').trim());

export const GRAVEDAD = { alta: 3, media: 2, baja: 1 };
const NOMBRE_CAMPO = { ARTICULO: 'nombre del artículo', CODIGO_ARTICULO: 'código', LARGO_A_MM: 'largo A', ANCHO_B_MM: 'ancho B', ALTO_H_MM: 'alto H', PESO_KG: 'peso', EMPAQUE: 'empaque (CAJA o BULTO)', LIQUIDO: 'líquido (SÍ/NO)', DELICADO: 'delicado (SÍ/NO)' };

// Palabras que delatan un bulto, un líquido o algo delicado (sirven para avisar, no para cambiar datos).
const RE_BULTO = /\b(arroz|azucar|harina|sal\b|concentrado|bulto|saco|cemento|cal\b|abono|alimento para (perro|gato|animales)|purina|maiz|frijol|lenteja|avena en hojuelas x ?(25|50))/;
const RE_KG_GRANDE = /\b(x|por)?\s?(10|12|20|25|40|46|50)\s?kg\b/;
const RE_LIQUIDO = /\b(aceite|agua|gaseosa|jugo|leche|vinagre|cloro|limpiador|desinfectante|suavizante|jabon liquido|detergente liquido|bebida|refresco|cerveza|vino|licor|aguardiente|ron|yogur|kumis|salsa|shampoo|champu|enjuague|alcohol|\d+ ?(ml|cc|lt?s?|litros?)\b)/;
const RE_DELICADO = /\b(huevo|vidrio|frasco|galleta|papas?\b|chips|snack|pasabocas|ponque|tostada|cono|copa|bombillo|ceramica|porcelana|bizcocho|pan\b|tajado)/;

const CAMPOS_ART = ['ARTICULO', 'CODIGO_ARTICULO', 'LARGO_A_MM', 'ANCHO_B_MM', 'ALTO_H_MM', 'PESO_KG', 'EMPAQUE', 'LIQUIDO', 'DELICADO'];

function hallazgo(tipo, gravedad, texto, porque, corregir) { return { tipo, gravedad, texto, porque, corregir }; }

// ¿Cabe la caja en el hueco? (la caja puede girar en planta; el alto queda vertical)
function cabeEnHueco(f) {
  const L = num(f.LARGO_A_MM), A = num(f.ANCHO_B_MM), H = num(f.ALTO_H_MM);
  const hA = num(f.HUECO_ANCHO_MM), hF = num(f.HUECO_FONDO_MM), hH = num(f.HUECO_ALTO_MM);
  if (!(L > 0 && A > 0 && H > 0)) return null;
  const res = {};
  if (hA > 0 && hF > 0) res.planta = (L <= hA && A <= hF) || (A <= hA && L <= hF);
  if (hH > 0) res.alto = H <= hH;
  return Object.keys(res).length ? res : null;
}

/** Revisa UNA posición. Devuelve la lista de hallazgos ordenada de más a menos grave. */
export function revisarPosicion(f) {
  const h = [];
  const est = f.ESTADO === 'DIVIDIDA' ? 'DIVIDIDA' : estadoDe(f);
  if (est === 'DIVIDIDA' || est === 'VACIA') return h;
  if (est === 'SIN REVISAR') {
    h.push(hallazgo('sin_revisar', 'media', 'La posición está sin revisar.', 'Sin sus datos no se sabe si el artículo va en BASE, MEDIO o TOPE, ni se puede armar un pedido que lo lleve.', 'Ve a la posición, mira la etiqueta y toma los datos en «Tomar datos». Si está vacía, márcala como vacía.'));
    return h;
  }
  const faltan = CAMPOS_ART.filter((k) => vacio(f[k]));
  if (faltan.length) h.push(hallazgo('faltan_datos', faltan.some((k) => ['PESO_KG', 'LARGO_A_MM', 'ANCHO_B_MM', 'ALTO_H_MM'].includes(k)) ? 'alta' : 'media',
    `Faltan datos: ${faltan.map((k) => NOMBRE_CAMPO[k]).join(', ')}.`,
    'El motor no usa un artículo con datos incompletos: queda por fuera de los cálculos de arrume y de la reubicación.',
    'Completa lo que falta en «Tomar datos» (mide 3 cajas y anota el mayor; pesa 3 y promedia).'));

  const L = num(f.LARGO_A_MM), A = num(f.ANCHO_B_MM), H = num(f.ALTO_H_MM), P = num(f.PESO_KG);
  if (!vacio(f.PESO_KG) && !(P > 0)) h.push(hallazgo('peso_cero', 'alta', `El peso es ${f.PESO_KG} kg.`, 'Con peso 0 el artículo parece una pluma: el motor lo pondría arriba y podría aplastar lo de abajo de verdad.', 'Pesa 3 cajas en la báscula y escribe el promedio en kg (con coma o punto).'));
  for (const aviso of revisarDatos(f)) {
    const alReves = /ancho B es mayor/.test(aviso);
    h.push(hallazgo(alReves ? 'medidas_al_reves' : 'medida_rara', alReves ? 'baja' : 'alta', aviso,
      alReves ? 'Por norma el largo A es el lado mayor de la base; la app lo corrige al guardar, pero conviene anotarlo bien.' : 'Una unidad equivocada (cm en vez de mm, o g en vez de kg) cambia todo el cálculo: la caja queda gigante o diminuta.',
      alReves ? 'Escribe el lado mayor en Largo A y el menor en Ancho B.' : 'Mide de nuevo con el metro en milímetros (10 cm = 100 mm) y pesa en kilos.'));
  }
  if (L > 0 && A > 0 && H > 0 && P > 0) {
    const dens = P / ((L * A * H) / 1e9); // kg/m³
    if (dens > 2200) h.push(hallazgo('densidad', 'alta', `Pesa demasiado para su tamaño (${Math.round(dens)} kg/m³).`, 'Ni el agua ni los granos pesan tanto: casi seguro una medida o el peso están en otra unidad.', 'Revisa que las medidas estén en mm y el peso en kg; vuelve a medir una caja.'));
    else if (dens < 12) h.push(hallazgo('densidad', 'media', `Pesa muy poco para su tamaño (${Math.round(dens)} kg/m³).`, 'Puede ser real (icopor, papel higiénico) o un peso mal escrito (gramos en vez de kilos).', 'Confirma el peso en la báscula. Si es real, márcalo como liviano: irá en TOPE.'));
  }
  const cabe = cabeEnHueco(f);
  if (cabe && (cabe.planta === false || cabe.alto === false)) h.push(hallazgo('no_cabe', 'alta', `La caja (${L}×${A}×${H} mm) es más grande que el hueco (${f.HUECO_ANCHO_MM || '?'}×${f.HUECO_FONDO_MM || '?'}×${f.HUECO_ALTO_MM || '?'} mm).`,
    'Si no cabe, o la medida de la caja o la del hueco está mal, o la caja no puede vivir en esa ubicación.', 'Mide de nuevo la caja y el hueco (ancho, fondo y alto libre). Si de verdad no cabe, anótalo en Observaciones para el supervisor.'));
  if (P > num(f.PESO_MAX_KG) && num(f.PESO_MAX_KG) > 0) h.push(hallazgo('peso_nivel', 'alta', `Una sola caja (${P} kg) pesa más de lo que aguanta el nivel (${f.PESO_MAX_KG} kg).`, 'Riesgo para el estante y para quien la baja.', 'Confirma el peso máximo del nivel con el supervisor; si es correcto, el artículo debe ir a un nivel más bajo o al piso.'));

  const nombre = sinTildes(f.ARTICULO);
  const esBulto = sinTildes(f.EMPAQUE).includes('bulto');
  if (!esBulto && nombre && (RE_BULTO.test(nombre) || (RE_KG_GRANDE.test(nombre) && P >= 10 && H > 0 && H <= 250)))
    h.push(hallazgo('bulto_sin_marcar', 'media', `«${f.ARTICULO}» parece un bulto o saco, pero está marcado como ${f.EMPAQUE || 'sin empaque'}.`,
      'Los bultos se apoyan planos y van hacia la base del palet; si se tratan como caja, el motor los puede poner de pie o arriba.', 'Si es saco, cambia Empaque a BULTO en «Tomar datos».'));
  if (!si(f.LIQUIDO) && nombre && RE_LIQUIDO.test(nombre))
    h.push(hallazgo('liquido_sin_marcar', 'media', `«${f.ARTICULO}» parece un líquido, pero no está marcado como líquido.`,
      'Los líquidos van siempre de pie, preferible abajo y nunca encima de un delicado; si no se marcan, el motor puede acostarlos.', 'Si es líquido, marca Líquido = SÍ.'));
  if (!si(f.DELICADO) && nombre && RE_DELICADO.test(nombre))
    h.push(hallazgo('delicado_sin_marcar', 'media', `«${f.ARTICULO}» parece delicado, pero no está marcado.`,
      'Lo delicado va arriba y sin peso encima; si no se marca, puede quedar en la base aplastado.', 'Si se daña con peso, marca Delicado = SÍ.'));
  if (si(f.LIQUIDO) && si(f.DELICADO)) h.push(hallazgo('liquido_y_delicado', 'baja', 'Está marcado como líquido y delicado a la vez.', 'Puede ser real (vino en botella de vidrio), pero cambia mucho dónde va.', 'Confírmalo: si es vidrio con líquido, déjalo así; si no, quita la marca que sobra.'));
  if (num(f.MAX_CAJAS_ENCIMA) === 0 && !vacio(f.MAX_CAJAS_ENCIMA) && !si(f.DELICADO)) h.push(hallazgo('nada_encima', 'baja', 'Dice que no soporta ninguna caja encima, pero no está marcado como delicado.', 'El motor solo lo pondrá en la capa de arriba.', 'Confirma cuántas cajas trae encima el palet del proveedor.'));
  return h.sort((a, b) => GRAVEDAD[b.gravedad] - GRAVEDAD[a.gravedad]);
}

/** Hallazgos entre artículos y posiciones: códigos repetidos con datos distintos y riesgos en la ruta. */
export function revisarCruces(filas) {
  const res = [];
  const conArt = filas.filter((f) => cuenta(f) && !['SIN REVISAR', 'VACIA', 'DIVIDIDA'].includes(f.ESTADO === 'DIVIDIDA' ? 'DIVIDIDA' : estadoDe(f)));
  // 1) Mismo código con datos distintos (nombre, medidas o peso)
  const porCodigo = new Map();
  for (const f of conArt) { const c = String(f.CODIGO_ARTICULO ?? '').trim(); if (c) (porCodigo.get(c) || porCodigo.set(c, []).get(c)).push(f); }
  for (const [codigo, fs] of porCodigo) {
    if (fs.length < 2) continue;
    const firma = (f) => [sinTildes(f.ARTICULO).replace(/\s+/g, ' ').trim(), num(f.LARGO_A_MM), num(f.ANCHO_B_MM), num(f.ALTO_H_MM), num(f.PESO_KG)].join('|');
    const distintas = new Set(fs.map(firma));
    if (distintas.size > 1) res.push({ codigos: fs.map((f) => f.CODIGO), ...hallazgo('codigo_inconsistente', 'alta',
      `El código ${codigo} aparece en ${fs.length} posiciones (${fs.map((f) => f.CODIGO).join(', ')}) con datos distintos.`,
      'Un mismo artículo debe tener las mismas medidas y peso; si no, una de las tomas está mal o son artículos distintos con el código mal escrito.',
      'Verifica en piso las dos posiciones: confirma el código en la etiqueta y vuelve a medir y pesar.') });
    else res.push({ codigos: fs.map((f) => f.CODIGO), ...hallazgo('codigo_repetido', 'baja',
      `El código ${codigo} está en ${fs.length} posiciones (${fs.map((f) => f.CODIGO).join(', ')}).`,
      'Puede ser normal (un artículo de alta rotación en dos huecos), pero en la reubicación cuenta dos veces.', 'Confirma con el supervisor si debe seguir en las dos ubicaciones.') });
  }
  // 2) Mismo nombre con códigos distintos
  const porNombre = new Map();
  for (const f of conArt) { const n = sinTildes(f.ARTICULO).replace(/\s+/g, ' ').trim(); if (n.length > 3) (porNombre.get(n) || porNombre.set(n, []).get(n)).push(f); }
  for (const [, fs] of porNombre) {
    const cods = new Set(fs.map((f) => String(f.CODIGO_ARTICULO ?? '').trim()).filter(Boolean));
    if (cods.size > 1) res.push({ codigos: fs.map((f) => f.CODIGO), ...hallazgo('nombre_varios_codigos', 'media',
      `«${fs[0].ARTICULO}» tiene ${cods.size} códigos distintos (${[...cods].join(', ')}).`,
      'Si es el mismo artículo, un código está mal digitado y los pedidos no lo van a encontrar.', 'Compara el código de la etiqueta en cada posición y corrige el que esté mal.') });
  }
  // 3) Líquido que se recoge DESPUÉS de un delicado en el mismo pasillo (quedaría encima)
  const porPasillo = new Map();
  for (const f of conArt) (porPasillo.get(f.PASILLO) || porPasillo.set(f.PASILLO, []).get(f.PASILLO)).push(f);
  for (const [pas, fs] of porPasillo) {
    const orden = [...fs].sort((a, b) => num(a.SECUENCIA_RUTA) - num(b.SECUENCIA_RUTA));
    const primerDel = orden.find((f) => si(f.DELICADO));
    if (!primerDel) continue;
    const liquidosDespues = orden.filter((f) => si(f.LIQUIDO) && !si(f.DELICADO) && num(f.SECUENCIA_RUTA) > num(primerDel.SECUENCIA_RUTA));
    if (liquidosDespues.length) res.push({ codigos: [primerDel.CODIGO, ...liquidosDespues.map((f) => f.CODIGO)], ...hallazgo('liquido_sobre_delicado', 'alta',
      `Pasillo ${pas}: el delicado «${primerDel.ARTICULO}» (${primerDel.CODIGO}) se recoge antes que ${liquidosDespues.length} líquido(s) (${liquidosDespues.slice(0, 3).map((f) => f.CODIGO).join(', ')}${liquidosDespues.length > 3 ? '…' : ''}).`,
      'Lo que se recoge primero queda abajo: el líquido quedaría encima del delicado y lo puede aplastar o mojar.',
      'Propón la reubicación de este pasillo: los líquidos al inicio de la ruta y los delicados al final.') });
  }
  return res.sort((a, b) => GRAVEDAD[b.gravedad] - GRAVEDAD[a.gravedad]);
}

/** Diagnóstico completo de un alcance (todas las filas que pasen el filtro). */
export function diagnosticar(filas, filtro = () => true, verificaciones = {}) {
  const alcance = filas.filter(cuenta).filter(filtro);
  const porPosicion = [];
  const conteo = { posiciones: alcance.length, revisadas: 0, conHallazgos: 0, sinHallazgos: 0, verificadas: 0, alta: 0, media: 0, baja: 0 };
  for (const f of alcance) {
    const h = revisarPosicion(f);
    const est = estadoDe(f);
    if (est !== 'SIN REVISAR') conteo.revisadas++;
    if (verificaciones[f.CODIGO]?.estado === 'VERIFICADA') conteo.verificadas++;
    if (h.length) { conteo.conHallazgos++; porPosicion.push({ codigo: f.CODIGO, articulo: f.ARTICULO || '', pasillo: f.PASILLO, seccion: f.SECCION, ruta: num(f.SECUENCIA_RUTA), hallazgos: h }); }
    else if (est !== 'SIN REVISAR' && est !== 'VACIA') conteo.sinHallazgos++;
    for (const x of h) conteo[x.gravedad]++;
  }
  const cruces = revisarCruces(alcance);
  for (const x of cruces) conteo[x.gravedad]++;
  const puntaje = (p) => p.hallazgos.reduce((s, x) => s + GRAVEDAD[x.gravedad] * 10, 0) - p.ruta / 1000;
  porPosicion.sort((a, b) => puntaje(b) - puntaje(a) || a.ruta - b.ruta);
  return { conteo, porPosicion, cruces };
}

/** Pasos para verificar una posición en piso (según lo que tenga mal). */
export function guiaVerificacion(f, hallazgos = revisarPosicion(f)) {
  const tipos = new Set(hallazgos.map((x) => x.tipo));
  const pasos = [`Ve a ${f.CODIGO} (pasillo ${f.PASILLO}) y confirma que la etiqueta de la ubicación coincide.`,
    `Mira el código del artículo en la caja${f.CODIGO_ARTICULO ? ` (debe ser ${f.CODIGO_ARTICULO})` : ''} y su nombre.`];
  if (tipos.has('sin_revisar')) pasos.push('Si la posición está vacía, márcala como VACÍA; si tiene artículo, toma todos sus datos.');
  pasos.push('Mide 3 cajas con el metro en milímetros: largo A (lado mayor de la base), ancho B y alto H. Anota el valor MAYOR (las cajas se abomban).');
  pasos.push('Pesa 3 cajas en la báscula y anota el promedio en kg.');
  if (tipos.has('bulto_sin_marcar')) pasos.push('¿Es saco? Si sí, Empaque = BULTO.');
  pasos.push('Revisa las flechas «este lado arriba» y si es líquido (LÍQUIDO = SÍ) o se daña con peso (DELICADO = SÍ).');
  if (tipos.has('no_cabe') || tipos.has('peso_nivel')) pasos.push('Mide el hueco: ancho, fondo y alto libre; pregunta al supervisor el peso máximo del nivel.');
  pasos.push('Corrige en «Tomar datos» y vuelve a pedirme la verificación de esta posición; si todo está bien, márcala como verificada.');
  return pasos;
}

/** Filas para la hoja VERIFICACION del Excel. */
export function filasVerificacion(diag, verificaciones = {}) {
  const filas = [];
  for (const p of diag.porPosicion) for (const h of p.hallazgos) filas.push({
    UBICACION: p.codigo, PASILLO: p.pasillo, ZONA: p.seccion, ARTICULO: p.articulo, GRAVEDAD: h.gravedad.toUpperCase(),
    HALLAZGO: h.texto, POR_QUE: h.porque, COMO_CORREGIR: h.corregir,
    VERIFICADA: verificaciones[p.codigo]?.estado || '', VERIFICADA_POR: verificaciones[p.codigo]?.por || '', FECHA: verificaciones[p.codigo]?.fecha || '' });
  for (const c of diag.cruces) filas.push({ UBICACION: c.codigos.join(' · '), PASILLO: '', ZONA: '', ARTICULO: '', GRAVEDAD: c.gravedad.toUpperCase(),
    HALLAZGO: c.texto, POR_QUE: c.porque, COMO_CORREGIR: c.corregir, VERIFICADA: '', VERIFICADA_POR: '', FECHA: '' });
  for (const [codigo, v] of Object.entries(verificaciones)) if (!filas.some((x) => x.UBICACION === codigo)) filas.push({
    UBICACION: codigo, PASILLO: '', ZONA: '', ARTICULO: '', GRAVEDAD: '', HALLAZGO: v.estado === 'VERIFICADA' ? 'Sin hallazgos' : (v.nota || ''), POR_QUE: '', COMO_CORREGIR: '',
    VERIFICADA: v.estado, VERIFICADA_POR: v.por || '', FECHA: v.fecha || '' });
  return filas;
}
