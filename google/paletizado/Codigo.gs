// =====================================================================
//  Nube de Paletizado 3D en Google (Apps Script + hoja de calculo + Drive)
//
//  Reemplaza la funcion "paletizado" de Supabase con las mismas acciones:
//  posiciones compartidas, historial, ajustes, tareas por enlace, codigos
//  de administrador, celulares, sugerencias, preguntas y aprendizaje.
//
//  Como se publica (una sola vez, en la cuenta de Google de Luis):
//    1. Nuevo proyecto en script.google.com, pega este archivo y guarda.
//    2. Ejecuta inicializar(): crea la hoja "Paletizado 3D - nube".
//    3. Configuracion del proyecto > Propiedades del script: agrega
//         DUENO_CORREO = tu correo   y   DUENO_CLAVE = tu clave
//       La primera vez que entres desde la app, la clave se convierte en
//       hash + sal y DUENO_CLAVE se quita sola (no queda escrita en ningun lado).
//    4. Implementar > Nueva implementacion > Aplicacion web
//         Ejecutar como: Yo  ·  Quien tiene acceso: Cualquier persona
//    5. La URL /exec va en www/js/datos/nube.js (NUBE.url).
//
//  Biblioteca en Drive y cerebro con IA (desde la versión con agente conversacional):
//    - Al pegar esta versión, ejecuta inicializar() una vez y acepta los permisos nuevos
//      (Drive para la carpeta «Paletizado 3D - biblioteca (no borrar)» y conexión externa para la IA).
//      Después: Implementar > Gestionar implementaciones > editar > Versión nueva (la URL no cambia).
//    - Propiedades del script (opcionales): GEMINI_KEY (clave de Google AI Studio; sirve la de formato
//      «AQ.…»), NUBE_KEY (Groq, de respaldo), GEMINI_MODELO / NUBE_MODELO para fijar un modelo.
//      Sin claves, el agente sigue funcionando con sus reglas y la biblioteca, sin IA.
//    - Cada celular tiene límites (6 preguntas a la IA por minuto y 120 al día; 30 búsquedas por minuto)
//      para no pasarse de la cuota gratis de Google ni de la IA.
//
//  Niveles de acceso (igual que antes):
//  - Publico: registrar el celular, leer aprendizaje y ajustes, sugerir,
//    avisar preguntas sin respuesta, abrir/enviar una tarea con su enlace.
//  - Administrador (codigo personal): todo lo de la app menos administradores.
//  - Propietario (correo y clave de Luis): todo + invitar y quitar administradores.
//  Nunca borra filas: lo quitado queda marcado (quitado, ANULADA, IGNORADA, activo=false).
// =====================================================================

var PASILLOS = ['05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', 'LA52', 'LA53', 'LA54', 'TE62', 'TE63', 'FV42', 'CO31', 'CO32'];
var RE_CODIGO = /^([A-Z0-9]{2,4})-\d{3}[xyz][1-3]$/;
var CAMPOS = ['CODIGO', 'SECCION', 'PASILLO', 'MODULO', 'POSICION', 'SUBPOSICION', 'SECUENCIA_RUTA', 'ARTICULO', 'CODIGO_ARTICULO',
  'LARGO_A_MM', 'ANCHO_B_MM', 'ALTO_H_MM', 'PESO_KG', 'EMPAQUE', 'LIQUIDO', 'DELICADO', 'MAX_CAJAS_ENCIMA', 'NIVEL', 'HUECO_ANCHO_MM',
  'HUECO_FONDO_MM', 'HUECO_ALTO_MM', 'PESO_MAX_KG', 'TIPO', 'BLOQUEADA', 'ESTADO', 'OBSERVACIONES', 'ACTUALIZADO'];
var ESTADOS_SUG = ['NUEVA', 'EN REVISION', 'APROBADA', 'HECHA', 'DESCARTADA'];
var CATEGORIAS = ['Mejora de la app', 'Ubicación o reubicación', 'Dato equivocado', 'Agente', 'Otro'];

// Tablas (una pestana por tabla). Las columnas marcadas con * se guardan como JSON.
var TABLAS = {
  posiciones: ['codigo', 'version', 'actualizado_por', 'dispositivo', 'actualizado_en', '*datos'].concat(CAMPOS.map(function (c) { return '~' + c; })),
  historial: ['fecha', 'codigo', 'version', 'actualizado_por', 'dispositivo', 'tarea', '*datos'],
  config: ['id', 'version', 'actualizado_por', 'actualizado_en', '*datos'],
  tareas: ['id', 'token', 'titulo', 'asignado_a', '*pasillos', 'estado', 'creado_en', 'expira_en', 'abierta_en', 'cerrada_en', 'dispositivo', '*resumen'],
  admins: ['id', 'nombre', 'hash', 'creado_en', 'ultimo_uso', 'dispositivo', 'vence_en', 'quitado', 'quitado_en'],
  dispositivos: ['id', 'nombre', 'plataforma', 'version_app', 'primera_vez', 'ultima_vez', 'veces'],
  sugerencias: ['id', 'texto', 'categoria', 'nombre', 'dispositivo', 'estado', 'respuesta', 'respondido_por', 'creado_en', 'actualizado_en'],
  preguntas: ['id', 'texto', 'clave', 'dispositivo', 'veces', 'estado', 'creado_en', 'actualizado_en'],
  conocimiento: ['id', 'fecha', 'tema', 'titulo', 'contenido', '*fuentes', 'origen', 'fuente_id', 'activo'],
  verificaciones: ['codigo', 'estado', 'por', 'dispositivo', 'fecha', 'nota'],
};
// Pestañas que se crean solas la primera vez que se usan (no hace falta volver a correr inicializar)
var TABLAS_AUTO = ['verificaciones'];

// ---------------------------------------------------------------------
//  Puesta en marcha (las ejecuta Luis desde el editor)
// ---------------------------------------------------------------------
function inicializar() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('ID_HOJA');
  var hoja = null;
  if (id) { try { hoja = SpreadsheetApp.openById(id); } catch (x) { hoja = null; } }
  if (!hoja) {
    hoja = SpreadsheetApp.create('Paletizado 3D - nube');
    p.setProperty('ID_HOJA', hoja.getId());
  }
  Object.keys(TABLAS).forEach(function (n) {
    var h = hoja.getSheetByName(n) || hoja.insertSheet(n);
    var cab = TABLAS[n].map(function (c) { return c.replace(/^[*~]/, ''); });
    h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
    h.setFrozenRows(1);
  });
  var sobra = hoja.getSheetByName('Hoja 1') || hoja.getSheetByName('Sheet1');
  if (sobra && hoja.getSheets().length > 1) hoja.deleteSheet(sobra); // la pestana vacia que trae toda hoja nueva
  Logger.log('Hoja lista: ' + hoja.getUrl());
  Logger.log('Carpeta de la biblioteca del agente: ' + carpetaBiblioteca(true).getUrl());
}

// Guarda el correo y la clave de Luis como hash + sal. Ejecutar una vez y borrar la clave de la linea.
function configurar(correo, clave) {
  if (!correo || !clave || String(clave).length < 6) throw new Error('Escribe tu correo y una clave de al menos 6 letras');
  var sal = Utilities.getUuid();
  var p = PropertiesService.getScriptProperties();
  p.setProperty('DUENO_CORREO', String(correo).trim().toLowerCase());
  p.setProperty('DUENO_SAL', sal);
  p.setProperty('DUENO_HASH', sha256(sal + '|' + clave));
  p.deleteProperty('SESIONES'); // se cierran las sesiones viejas
  Logger.log('Listo: ya puedes entrar con ' + correo);
}

// ---------------------------------------------------------------------
//  Entrada
// ---------------------------------------------------------------------
function doGet() {
  return salida({ ok: true, servicio: 'Nube de Paletizado 3D' });
}

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return falla('Cuerpo inválido', 400); }
  try {
    return salida(atender(b));
  } catch (x) {
    if (x && x.estado) return falla(x.message, x.estado);
    return falla(String((x && x.message) || x).slice(0, 300), 500);
  }
}

function atender(b) {
  var accion = String(b.accion || '');
  var dispositivo = texto(b.dispositivo, 64);
  var ahora = new Date().toISOString();

  // ---------- Publico ----------
  if (accion === 'entrar') return entrar(b);

  if (accion === 'registrar') {
    var id = texto(b.id, 64);
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) throw err('id inválido', 400);
    return conCandado(function () {
      var t = tabla('dispositivos'), d = t.buscar(function (x) { return x.id === id; });
      var fila = { id: id, nombre: texto(b.nombre, 60), plataforma: texto(b.plataforma, 20), version_app: texto(b.version, 20), ultima_vez: ahora };
      if (d) { fila.veces = (Number(d.veces) || 0) + 1; t.actualizar(d, fila); }
      else { fila.primera_vez = ahora; fila.veces = 1; t.agregar(fila); }
      return { ok: true };
    });
  }

  if (accion === 'conocimiento') {
    var lim = Math.min(Number(b.limite) || 30, 200);
    var k = tabla('conocimiento').filas().filter(function (x) { return x.activo !== false && String(x.activo) !== 'false'; });
    k.sort(function (a, c) { return String(c.fecha).localeCompare(String(a.fecha)) || (Number(c.id) - Number(a.id)); });
    return { conocimiento: k.slice(0, lim).map(function (x) { return { id: Number(x.id), fecha: x.fecha, tema: x.tema, titulo: x.titulo, contenido: x.contenido, fuentes: x.fuentes || [], origen: x.origen }; }) };
  }

  if (accion === 'config') {
    var c = tabla('config').buscar(function (x) { return x.id === 'principal'; });
    return { config: c ? { datos: c.datos, version: Number(c.version), actualizado_en: c.actualizado_en } : null };
  }

  if (accion === 'quien') {
    var q = quienEs(b, dispositivo);
    return { rol: q.rol || 'ninguno', nombre: q.rol === 'admin' ? q.nombre : '', motivo: q.motivo || '' };
  }

  if (accion === 'sugerir') {
    var txt = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 1000);
    if (txt.length < 5) throw err('Escribe la sugerencia (mínimo 5 letras)', 400);
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(dispositivo)) throw err('Celular no identificado', 400);
    return conCandado(function () {
      var t = tabla('sugerencias'), desde = hace24h();
      var hoy = t.filas().filter(function (x) { return x.dispositivo === dispositivo && String(x.creado_en) >= desde; }).length;
      if (hoy >= 20) throw err('Ya enviaste muchas sugerencias hoy. Intenta mañana.', 429);
      var fila = { id: Utilities.getUuid(), texto: txt, categoria: CATEGORIAS.indexOf(String(b.categoria)) >= 0 ? String(b.categoria) : 'Otro',
        nombre: texto(b.nombre, 60), dispositivo: dispositivo, estado: 'NUEVA', creado_en: ahora, actualizado_en: ahora };
      t.agregar(fila);
      return { ok: true, id: fila.id, creado_en: fila.creado_en };
    });
  }
  if (accion === 'mis_sugerencias') {
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(dispositivo)) return { sugerencias: [] };
    var mias = tabla('sugerencias').filas().filter(function (x) { return x.dispositivo === dispositivo; });
    mias.sort(function (a, c) { return String(c.creado_en).localeCompare(String(a.creado_en)); });
    return { sugerencias: mias.slice(0, 50).map(function (x) { return { id: x.id, texto: x.texto, categoria: x.categoria, estado: x.estado, respuesta: x.respuesta || null, creado_en: x.creado_en, actualizado_en: x.actualizado_en }; }) };
  }

  if (accion === 'pregunta') {
    var pt = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    var clave = claveDe(pt);
    if (clave.length < 4) return { ok: true };
    return conCandado(function () {
      var t = tabla('preguntas'), previa = t.buscar(function (x) { return x.clave === clave; });
      if (previa) { t.actualizar(previa, { veces: (Number(previa.veces) || 0) + 1, actualizado_en: ahora }); return { ok: true }; }
      var desde = hace24h();
      var hoy = t.filas().filter(function (x) { return x.dispositivo === dispositivo && String(x.creado_en) >= desde; }).length;
      if (hoy < 30) t.agregar({ id: t.siguienteId(), texto: pt, clave: clave, dispositivo: dispositivo, veces: 1, estado: 'PENDIENTE', creado_en: ahora, actualizado_en: ahora });
      return { ok: true };
    });
  }

  if (accion === 'tarea_abrir' || accion === 'tarea_enviar') {
    return conCandado(function () {
      var tt = tabla('tareas'), tk = texto(b.token, 64);
      var t = tt.buscar(function (x) { return x.token === tk; });
      if (!t) throw err('Enlace no válido', 404);
      if (t.estado === 'CERRADA') throw err('Este enlace ya se usó: la tarea fue enviada y quedó cerrada.', 410);
      if (t.estado === 'ANULADA') throw err('Esta tarea fue anulada por la administración.', 410);
      if (Date.parse(t.expira_en) < Date.now()) throw err('Este enlace venció. Pide uno nuevo.', 410);
      if (t.dispositivo && t.dispositivo !== dispositivo) throw err('Este enlace ya se abrió en otro celular.', 409);
      if (accion === 'tarea_abrir') {
        if (!t.dispositivo) tt.actualizar(t, { dispositivo: dispositivo, estado: 'EN CURSO', abierta_en: ahora });
        return { tarea: { id: t.id, titulo: t.titulo, asignado_a: t.asignado_a, pasillos: t.pasillos, expira_en: t.expira_en }, posiciones: posicionesDe(t.pasillos) };
      }
      var r = guardarCambios(b.cambios, t.asignado_a, dispositivo, t.id, t.pasillos);
      var previo = (t.resumen && Number(t.resumen.guardadas)) || 0, cerrada = false;
      if (b.cerrar && r.conflictos.length === 0) {
        tt.actualizar(t, { estado: 'CERRADA', cerrada_en: ahora, resumen: { guardadas: previo + r.guardadas.length } });
        cerrada = true;
      } else if (r.guardadas.length) {
        tt.actualizar(t, { resumen: { guardadas: previo + r.guardadas.length } });
      }
      r.cerrada = cerrada;
      r.posiciones = posicionesDe(t.pasillos);
      return r;
    });
  }

  // ---------- Biblioteca en Google Drive y cerebro con IA (públicos, con límites por celular) ----------
  if (accion === 'biblioteca_estado') return bibliotecaEstado();
  if (accion === 'biblioteca_listar') return { documentos: indiceBiblioteca().documentos.map(function (d) { return { nombre: d.nombre, titulo: d.titulo, bytes: d.bytes, actualizado: d.actualizado }; }) };
  if (accion === 'biblioteca_leer') {
    var dl = leerDocumento(String(b.nombre || ''));
    return { nombre: dl.nombre, contenido: dl.contenido.slice(0, 30000), recortado: dl.contenido.length > 30000 };
  }
  if (accion === 'biblioteca_buscar') {
    limitar('buscar', dispositivo, 30, 600);
    return { trozos: buscarBiblioteca(String(b.consulta || ''), Math.min(Number(b.max) || 3, 5)) };
  }
  if (accion === 'agente_ia') {
    limitar('ia', dispositivo, 6, 120);
    return agenteIA(b);
  }
  // Verificación en piso de una posición (cualquier celular de la app; una fila por posición, gana la más reciente)
  if (accion === 'verificar') {
    limitar('verificar', dispositivo, 60, 2000);
    var vc = texto(b.codigo, 20), ve = texto(b.estado, 20);
    if (!/^[A-Z]{0,2}\d{2}-\d{3}x[12][AB]?$/i.test(vc)) throw err('Código de posición inválido', 400);
    if (['VERIFICADA', 'CON_HALLAZGOS'].indexOf(ve) < 0) throw err('Estado inválido', 400);
    return conCandado(function () {
      var t = tabla('verificaciones'), f = t.buscar(function (x) { return x.codigo === vc; });
      var fila = { codigo: vc, estado: ve, por: texto(b.por, 60), dispositivo: dispositivo, fecha: texto(b.fecha, 30) || ahora, nota: texto(b.nota, 300) };
      if (f) { if (String(f.fecha) > fila.fecha) return { ok: true, vieja: true }; t.actualizar(f, fila); } else t.agregar(fila);
      return { ok: true };
    });
  }
  if (accion === 'verificaciones') {
    limitar('verificaciones', dispositivo, 20, 500);
    return { verificaciones: tabla('verificaciones').filas().map(function (x) { return { codigo: x.codigo, estado: x.estado, por: x.por, fecha: x.fecha }; }) };
  }

  if (accion === 'leccion') {
    limitar('leccion', dispositivo, 3, 20);
    var lt = texto(b.titulo, 120), lc = String(b.contenido || '').trim().slice(0, 1500);
    if (lt.length < 4 || lc.length < 10) throw err('Lección vacía', 400);
    return conCandado(function () {
      var t = tabla('conocimiento'), nid = t.siguienteId();
      t.agregar({ id: nid, fecha: ahora.slice(0, 10), tema: texto(b.tema, 60) || 'Lección de un proceso', titulo: lt, contenido: lc, fuentes: [], origen: 'proceso', fuente_id: dispositivo, activo: true });
      return { ok: true, id: nid };
    });
  }

  // ---------- Administracion ----------
  var yo = quienEs(b, dispositivo);
  if (!yo.rol) throw err(yo.motivo || 'Solo un administrador puede hacer esto. Entra como administrador en la pestaña Tareas.', 401);

  if (accion === 'invitar_admin' || accion === 'admins' || accion === 'quitar_admin') {
    if (yo.rol !== 'propietario') throw err('acción desconocida', 400); // no revela que existe
    if (accion === 'admins') {
      var lista = tabla('admins').filas().filter(function (a) { return !esVerdad(a.quitado); });
      lista.sort(function (a, c) { return String(a.creado_en).localeCompare(String(c.creado_en)); });
      return { admins: lista.map(function (a) { return { id: a.id, nombre: a.nombre, creado_en: a.creado_en, ultimo_uso: a.ultimo_uso || null, vence_en: a.vence_en || null, celular: !!a.dispositivo }; }) };
    }
    return conCandado(function () {
      var ta = tabla('admins');
      if (accion === 'quitar_admin') {
        var a = ta.buscar(function (x) { return x.id === texto(b.id, 40); });
        if (!a) throw err('Administrador inválido', 400);
        ta.actualizar(a, { quitado: true, quitado_en: ahora });
        return { ok: true };
      }
      var nombre = String(b.nombre || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (nombre.length < 2) throw err('Escribe el nombre del administrador', 400);
      var dias = Math.min(Math.max(Math.round(Number(b.dias) || 30), 1), 365);
      var codigo = codigoAdmin();
      var fila = { id: Utilities.getUuid(), nombre: nombre, hash: sha256('admin:' + limpiarCodigo(codigo)), creado_en: ahora, vence_en: new Date(Date.now() + dias * 864e5).toISOString(), quitado: false };
      ta.agregar(fila);
      return { codigo: codigo, id: fila.id, nombre: nombre, vence_en: fila.vence_en };
    });
  }

  if (accion === 'puente') {
    var pu = tabla('config').buscar(function (x) { return x.id === 'puente'; });
    var d = (pu && pu.datos) || {};
    return { puente: { url: d.url || '', carpetas: Array.isArray(d.carpetas) ? d.carpetas : [], por: (pu && pu.actualizado_por) || '', actualizado: (pu && pu.actualizado_en) || null } };
  }
  if (accion === 'guardar_puente') {
    var url = String(b.url || '').trim();
    if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) throw err('La dirección del puente debe empezar por https://script.google.com/macros/s/ y terminar en /exec', 400);
    var carpetas = [];
    (Array.isArray(b.carpetas) ? b.carpetas.slice(0, 10) : []).forEach(function (c) {
      var cid = String((c && c.id) || '');
      if (!/^[A-Za-z0-9_-]{10,80}$/.test(cid)) throw err('Carpeta de Drive no válida', 400);
      carpetas.push({ id: cid, nombre: texto(c.nombre, 120) });
    });
    return conCandado(function () {
      guardarConfig('puente', { url: url, carpetas: carpetas }, yo.nombre, false);
      return { ok: true, puente: { url: url, carpetas: carpetas, por: yo.nombre, actualizado: ahora } };
    });
  }

  if (accion === 'sugerencias') {
    var s = tabla('sugerencias').filas();
    if (ESTADOS_SUG.indexOf(String(b.estado)) >= 0) s = s.filter(function (x) { return x.estado === String(b.estado); });
    s.sort(function (a, c) { return String(c.creado_en).localeCompare(String(a.creado_en)); });
    return { sugerencias: s.slice(0, 200).map(function (x) { return { id: x.id, texto: x.texto, categoria: x.categoria, nombre: x.nombre || null, estado: x.estado, respuesta: x.respuesta || null, respondido_por: x.respondido_por || null, creado_en: x.creado_en, actualizado_en: x.actualizado_en }; }) };
  }
  if (accion === 'responder_sugerencia') {
    return conCandado(function () {
      var t = tabla('sugerencias'), x = t.buscar(function (y) { return y.id === texto(b.id, 40); });
      if (!x) throw err('Sugerencia inválida', 400);
      t.actualizar(x, { estado: ESTADOS_SUG.indexOf(String(b.estado)) >= 0 ? String(b.estado) : 'EN REVISION', respuesta: String(b.respuesta || '').trim().slice(0, 1000), respondido_por: yo.nombre, actualizado_en: ahora });
      return { ok: true };
    });
  }

  if (accion === 'preguntas') {
    var pq = tabla('preguntas').filas().filter(function (x) { return x.estado === 'PENDIENTE'; });
    pq.sort(function (a, c) { return (Number(c.veces) - Number(a.veces)) || String(c.actualizado_en).localeCompare(String(a.actualizado_en)); });
    return { preguntas: pq.slice(0, 100).map(function (x) { return { id: Number(x.id), texto: x.texto, veces: Number(x.veces), estado: x.estado, creado_en: x.creado_en, actualizado_en: x.actualizado_en }; }) };
  }
  if (accion === 'ignorar_pregunta') {
    return conCandado(function () {
      var t = tabla('preguntas'), x = t.buscar(function (y) { return Number(y.id) === Number(b.id); });
      if (x) t.actualizar(x, { estado: 'IGNORADA', actualizado_en: ahora });
      return { ok: true };
    });
  }
  if (accion === 'ensenar') {
    var titulo = String(b.titulo || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    var contenido = String(b.contenido || '').trim().slice(0, 2000);
    if (titulo.length < 4 || contenido.length < 10) throw err('Escribe la pregunta o tema y la respuesta', 400);
    return conCandado(function () {
      var t = tabla('conocimiento'), nid = t.siguienteId();
      t.agregar({ id: nid, fecha: ahora.slice(0, 10), tema: texto(b.tema, 60) || 'Enseñado por administración', titulo: titulo, contenido: contenido, fuentes: [], origen: 'ensenado', activo: true });
      if (b.pregunta_id) {
        var tp = tabla('preguntas'), pr = tp.buscar(function (y) { return Number(y.id) === Number(b.pregunta_id); });
        if (pr) tp.actualizar(pr, { estado: 'ENSENADA', actualizado_en: ahora });
      }
      return { ok: true, id: nid };
    });
  }
  if (accion === 'olvidar') {
    return conCandado(function () {
      var t = tabla('conocimiento'), x = t.buscar(function (y) { return Number(y.id) === Number(b.id); });
      if (x) t.actualizar(x, { activo: false });
      return { ok: true };
    });
  }

  // Biblioteca en Drive: la administración la sube desde la app (la primera vez) y agrega documentos.
  if (accion === 'biblioteca_importar') {
    var docs = Array.isArray(b.documentos) ? b.documentos.slice(0, 60) : [];
    if (!docs.length) throw err('No llegó ningún documento', 400);
    return conCandado(function () { return importarBiblioteca(docs, !!b.reemplazar, yo.nombre); });
  }
  if (accion === 'biblioteca_guardar') {
    return conCandado(function () { return importarBiblioteca([{ nombre: b.nombre, contenido: b.contenido }], true, yo.nombre); });
  }

  if (accion === 'guardar_config') {
    var dd = b.datos || {}, p = dd.palet || {};
    var palet = { largo: num(p.largo, 400, 2500), ancho: num(p.ancho, 400, 2500), altoBase: num(p.altoBase, 50, 300), tara: num(p.tara, 0, 100),
      cargaMax: num(p.cargaMax, 50, 3000), alturaMaxTotal: num(p.alturaMaxTotal, 500, 3000), voladizoMax: num(p.voladizoMax, 0, 100) };
    for (var kk in palet) if (palet[kk] === undefined) throw err('Ajustes del palet incompletos', 400);
    var sop = num(dd.reglas && dd.reglas.soporteMinimo, 0.3, 1);
    return conCandado(function () {
      var v = guardarConfig('principal', { palet: palet, reglas: { soporteMinimo: sop === undefined ? 0.7 : sop } }, yo.nombre, true);
      return { ok: true, version: v };
    });
  }

  if (accion === 'crear_tarea') {
    var pas = (Array.isArray(b.pasillos) ? b.pasillos : []).map(function (x) { return texto(x, 6); }).filter(function (x) { return PASILLOS.indexOf(x) >= 0; });
    if (!pas.length) throw err('Elige al menos un pasillo', 400);
    var dt = Math.min(Math.max(Number(b.dias) || 3, 1), 30);
    return conCandado(function () {
      var fila = { id: Utilities.getUuid(), token: tokenNuevo(), titulo: texto(b.titulo, 80) || ('Pasillos ' + pas.join(', ')), asignado_a: texto(b.asignado_a, 60) || 'Operador',
        pasillos: pas, estado: 'PENDIENTE', creado_en: ahora, expira_en: new Date(Date.now() + dt * 864e5).toISOString(), resumen: {} };
      tabla('tareas').agregar(fila);
      return { tarea: fila };
    });
  }
  if (accion === 'tareas') {
    var ts = tabla('tareas').filas();
    ts.sort(function (a, c) { return String(c.creado_en).localeCompare(String(a.creado_en)); });
    return { tareas: ts.slice(0, 60).map(function (x) { return { id: x.id, token: x.token, titulo: x.titulo, asignado_a: x.asignado_a, pasillos: x.pasillos, estado: x.estado, creado_en: x.creado_en, expira_en: x.expira_en, abierta_en: x.abierta_en || null, cerrada_en: x.cerrada_en || null, resumen: x.resumen || {} }; }) };
  }
  if (accion === 'anular_tarea') {
    return conCandado(function () {
      var t = tabla('tareas'), x = t.buscar(function (y) { return y.id === texto(b.id, 40); });
      if (x && x.estado !== 'CERRADA') t.actualizar(x, { estado: 'ANULADA' });
      return { ok: true };
    });
  }
  if (accion === 'usuarios') {
    var us = tabla('dispositivos').filas();
    us.sort(function (a, c) { return String(c.ultima_vez).localeCompare(String(a.ultima_vez)); });
    var hace7 = Date.now() - 7 * 864e5;
    return {
      total: us.length,
      apk: us.filter(function (x) { return x.plataforma === 'android'; }).length,
      web: us.filter(function (x) { return x.plataforma !== 'android'; }).length,
      activos7: us.filter(function (x) { return Date.parse(x.ultima_vez) > hace7; }).length,
      lista: us.slice(0, 50).map(function (x) { return { id: x.id, nombre: x.nombre || null, plataforma: x.plataforma, version_app: x.version_app, primera_vez: x.primera_vez, ultima_vez: x.ultima_vez, veces: Number(x.veces) || 0 }; }),
    };
  }
  if (accion === 'posiciones') return { posiciones: posicionesDe(null) };
  if (accion === 'guardar') {
    return conCandado(function () {
      return guardarCambios(b.cambios, yo.rol === 'admin' ? yo.nombre : (texto(b.por, 40) || 'Administración'), dispositivo, null, null);
    });
  }

  // Solo el propietario: pasar datos viejos (por ejemplo desde el respaldo de Supabase). Agrega, no borra.
  if (accion === 'importar') {
    if (yo.rol !== 'propietario') throw err('acción desconocida', 400);
    var nombreT = String(b.tabla || '');
    if (!TABLAS[nombreT]) throw err('Tabla desconocida', 400);
    return conCandado(function () {
      var t = tabla(nombreT), n = 0;
      (Array.isArray(b.filas) ? b.filas.slice(0, 2000) : []).forEach(function (f) { t.agregar(f); n++; });
      return { ok: true, agregadas: n };
    });
  }

  throw err('acción desconocida', 400);
}

// ---------------------------------------------------------------------
//  Biblioteca del agente en Google Drive
//  Carpeta «Paletizado 3D - biblioteca (no borrar)»: un .md por tema + indice.json.
//  La búsqueda usa trozos cortos (una sección por trozo) para no gastar.
// ---------------------------------------------------------------------
var CARPETA_BIB = 'Paletizado 3D - biblioteca (no borrar)';
var TROZO_MAX = 900;

function carpetaBiblioteca(crear) {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('BIB_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* la movieron o la borraron: se busca o se crea */ } }
  var it = DriveApp.getFoldersByName(CARPETA_BIB);
  var c = it.hasNext() ? it.next() : (crear ? DriveApp.createFolder(CARPETA_BIB) : null);
  if (c) pr.setProperty('BIB_CARPETA_ID', c.getId());
  return c;
}

function nombreDoc(n) {
  var x = String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.md$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  if (x.length < 3) throw err('Nombre de documento inválido', 400);
  return x + '.md';
}

// Trozos: cada sección ## (o ###) es un trozo; los largos se parten por párrafos.
function trozosDe(nombre, contenido) {
  var titulo = (String(contenido).match(/^# (.+)$/m) || [null, nombre])[1].replace(/^Biblioteca:\s*/, '').trim();
  var partes = String(contenido).split(/\n(?=#{2,3} )/), out = [];
  partes.forEach(function (p) {
    var cab = (p.match(/^#{1,3} (.+)$/m) || [null, titulo])[1].trim();
    var cuerpo = p.replace(/^#{1,3} .+$/m, '').trim();
    if (cuerpo.length < 20) return;
    var acum = '';
    cuerpo.split(/\n\s*\n/).forEach(function (par) {
      if ((acum + '\n\n' + par).length > TROZO_MAX && acum) { out.push({ doc: nombre, titulo: titulo, seccion: cab, texto: acum.trim() }); acum = ''; }
      acum += (acum ? '\n\n' : '') + par.slice(0, TROZO_MAX);
    });
    if (acum.trim()) out.push({ doc: nombre, titulo: titulo, seccion: cab, texto: acum.trim() });
  });
  return { titulo: titulo, trozos: out };
}

function importarBiblioteca(docs, reemplazar, por) {
  var c = carpetaBiblioteca(true), ind = indiceBiblioteca(), porNombre = {}, n = 0, saltados = 0;
  ind.documentos.forEach(function (d) { porNombre[d.nombre] = d; });
  docs.forEach(function (d) {
    var nombre = nombreDoc(d && d.nombre), contenido = String((d && d.contenido) || '');
    if (contenido.length < 20) throw err('El documento ' + nombre + ' está vacío', 400);
    if (contenido.length > 200000) throw err('El documento ' + nombre + ' pasa de 200 KB: pártelo', 400);
    if (/AKfycb|AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}|sb_secret_/.test(contenido)) throw err('El documento ' + nombre + ' parece traer una clave: no se guarda', 400);
    var previo = porNombre[nombre];
    if (previo && !reemplazar) { saltados++; return; }
    var archivo = null;
    var it = c.getFilesByName(nombre);
    if (it.hasNext()) { archivo = it.next(); archivo.setContent(contenido); }
    else archivo = c.createFile(nombre, contenido, 'text/markdown');
    var t = trozosDe(nombre, contenido);
    porNombre[nombre] = { nombre: nombre, id: archivo.getId(), titulo: t.titulo, bytes: contenido.length, actualizado: new Date().toISOString(), por: por || '', trozos: t.trozos };
    n++;
  });
  var nuevo = { version: 1, actualizado: new Date().toISOString(), documentos: Object.keys(porNombre).sort().map(function (k) { return porNombre[k]; }) };
  guardarIndice(nuevo);
  return { ok: true, guardados: n, saltados: saltados, documentos: nuevo.documentos.length, carpeta: c.getUrl() };
}

function guardarIndice(ind) {
  var c = carpetaBiblioteca(true), json = JSON.stringify(ind);
  var it = c.getFilesByName('indice.json');
  if (it.hasNext()) it.next().setContent(json); else c.createFile('indice.json', json, 'application/json');
  ponerEnCache('bib_indice', json);
}

function indiceBiblioteca() {
  var j = sacarDeCache('bib_indice');
  if (!j) {
    var c = carpetaBiblioteca(false);
    if (!c) return { version: 1, documentos: [] };
    var it = c.getFilesByName('indice.json');
    if (!it.hasNext()) return { version: 1, documentos: [] };
    j = it.next().getBlob().getDataAsString();
    ponerEnCache('bib_indice', j);
  }
  try { return JSON.parse(j); } catch (x) { return { version: 1, documentos: [] }; }
}

function leerDocumento(nombre) {
  var n = nombreDoc(nombre), d = indiceBiblioteca().documentos.filter(function (x) { return x.nombre === n; })[0];
  if (!d) throw err('No encontré ese documento en la biblioteca', 404);
  return { nombre: n, contenido: DriveApp.getFileById(d.id).getBlob().getDataAsString() };
}

function bibliotecaEstado() {
  var ind = indiceBiblioteca(), c = carpetaBiblioteca(false);
  var ia = PropertiesService.getScriptProperties();
  return { documentos: ind.documentos.length, trozos: ind.documentos.reduce(function (s, d) { return s + (d.trozos || []).length; }, 0), actualizado: ind.actualizado || null,
    carpeta: c ? c.getUrl() : null, ia: { gemini: !!ia.getProperty('GEMINI_KEY'), groq: !!ia.getProperty('NUBE_KEY') } };
}

var VACIAS_BIB = { como: 1, para: 1, que: 1, cual: 1, cuales: 1, donde: 1, cuando: 1, porque: 1, por: 1, una: 1, uno: 1, las: 1, los: 1, del: 1, con: 1, sin: 1, este: 1, esta: 1, esto: 1, hay: 1, hago: 1, puedo: 1, debo: 1, tiene: 1, tengo: 1, quiero: 1, sobre: 1, mas: 1, muy: 1, el: 1, la: 1, de: 1, en: 1, se: 1, me: 1, es: 1, un: 1, al: 1, lo: 1, le: 1, su: 1 };
function palabrasBib(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/)
    .filter(function (w) { return w.length >= 3 && !VACIAS_BIB[w]; })
    .map(function (w) { return w.length > 4 ? w.replace(/(ando|iendo|aron|ar|er|ir|as|es|os|a|o|e|s)$/, '').slice(0, 6) : w; });
}

function buscarBiblioteca(consulta, max) {
  var q = palabrasBib(consulta);
  if (!q.length) return [];
  var res = [];
  indiceBiblioteca().documentos.forEach(function (d) {
    (d.trozos || []).forEach(function (t) {
      var cab = palabrasBib(t.titulo + ' ' + t.seccion), cuerpo = {}, p = 0;
      palabrasBib(t.texto).forEach(function (w) { cuerpo[w] = (cuerpo[w] || 0) + 1; });
      q.forEach(function (w) { if (cab.indexOf(w) >= 0) p += 3; if (cuerpo[w]) p += 1 + Math.min(2, cuerpo[w] - 1) * 0.25; });
      if (p >= 2) res.push({ p: p, doc: t.doc, titulo: t.titulo, seccion: t.seccion, texto: t.texto });
    });
  });
  res.sort(function (a, c) { return c.p - a.p; });
  return res.slice(0, max || 3).map(function (r) { return { doc: r.doc, titulo: r.titulo, seccion: r.seccion, texto: r.texto, puntos: Math.round(r.p * 10) / 10 }; });
}

// Caché en trozos de 90 KB (CacheService guarda hasta 100 KB por clave), 6 horas.
function ponerEnCache(clave, texto) {
  var c = CacheService.getScriptCache(), partes = Math.ceil(texto.length / 90000), o = {};
  for (var i = 0; i < partes; i++) o[clave + '_' + i] = texto.slice(i * 90000, (i + 1) * 90000);
  o[clave + '_n'] = String(partes);
  try { c.putAll(o, 21600); } catch (x) { /* si no cabe, se lee de Drive */ }
}
function sacarDeCache(clave) {
  var c = CacheService.getScriptCache(), n = Number(c.get(clave + '_n') || 0);
  if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(clave + '_' + i);
  var v = c.getAll(ks), s = '';
  for (var j = 0; j < n; j++) { if (v[ks[j]] === undefined || v[ks[j]] === null) return null; s += v[ks[j]]; }
  return s;
}

// Límite por celular: por minuto y por día (evita gastar la cuota gratis de Google y de la IA).
function limitar(tipo, dispositivo, porMinuto, porDia) {
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(dispositivo)) throw err('Celular no identificado', 400);
  var c = CacheService.getScriptCache(), ahora = new Date();
  var km = 'lim_' + tipo + '_' + dispositivo + '_' + Math.floor(ahora.getTime() / 60000);
  var kd = 'lim_' + tipo + '_' + dispositivo + '_' + Utilities.formatDate(ahora, 'America/Bogota', 'yyyyMMdd');
  var m = Number(c.get(km) || 0), d = Number(c.get(kd) || 0);
  if (m >= porMinuto) throw err('Vas muy rápido: espera un minuto y vuelve a intentar.', 429);
  if (d >= porDia) throw err('Se acabó el cupo de hoy para este celular. Mañana se renueva.', 429);
  c.put(km, String(m + 1), 120); c.put(kd, String(d + 1), 86400);
}

// ---------------------------------------------------------------------
//  Cerebro del agente con IA (opcional). Las claves viven en Propiedades del script:
//    GEMINI_KEY  (formato nuevo «AQ.…» o «AIza…»; API nativa con encabezado x-goog-api-key)
//    NUBE_KEY    (Groq, de respaldo)   ·   GEMINI_MODELO / NUBE_MODELO (opcionales)
//  La IA solo redacta con los HECHOS que manda la app y los trozos de la biblioteca: no inventa datos.
// ---------------------------------------------------------------------
var INSTRUCCIONES_IA = [
  'Eres el Agente Paletizado del CEDI (Paletizado 3D). Respondes en español sencillo de Colombia, corto y claro, paso a paso cuando ayuda.',
  'Reglas: 1) Usa SOLO los HECHOS DE LA APP y los FRAGMENTOS DE LA BIBLIOTECA que te dan; si un número no está ahí, no lo inventes y di qué dato falta.',
  '2) Si para responder falta un dato importante (pasillo, pedido, zona), haz UNA pregunta corta.',
  '3) Propones, no ejecutas: la reubicación la aprueba el supervisor y el cambio en el WPMS lo hace el CEDI.',
  '4) No inventes reglas del CEDI (altura y peso máximos, mezclas): si no están en los hechos, dilo.',
  '5) Si la pregunta no tiene que ver con logística, la app o el CEDI, responde breve y vuelve al tema.',
  '6) Máximo 8 líneas. Sin saludos largos. Si usaste un fragmento de la biblioteca, nómbralo al final como «Fuente: …».',
].join('\n');

function agenteIA(b) {
  var pr = PropertiesService.getScriptProperties();
  var gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('NUBE_KEY');
  if (!gk && !qk) throw err('La IA no está configurada en la nube (faltan GEMINI_KEY o NUBE_KEY).', 503);
  var pregunta = String(b.mensaje || '').trim().slice(0, 1200);
  if (pregunta.length < 2) throw err('Pregunta vacía', 400);
  var hechos = String(b.hechos || '').slice(0, 6000);
  var historial = (Array.isArray(b.historial) ? b.historial.slice(-8) : []).map(function (m) {
    return { de: m && m.de === 'agente' ? 'agente' : 'yo', texto: String((m && m.texto) || '').slice(0, 600) };
  });
  var trozos = buscarBiblioteca(pregunta + ' ' + (b.tema || ''), 3);
  var contexto = 'HECHOS DE LA APP (datos reales tomados en el CEDI):\n' + (hechos || '(no se enviaron)') +
    '\n\nFRAGMENTOS DE LA BIBLIOTECA:\n' + (trozos.length ? trozos.map(function (t) { return '[' + t.titulo + ' › ' + t.seccion + ']\n' + t.texto; }).join('\n\n') : '(ninguno pertinente)');
  var errores = [];
  if (gk) { try { return { texto: gemini(gk, pr.getProperty('GEMINI_MODELO'), contexto, historial, pregunta), modelo: 'gemini', fuentes: trozos.map(function (t) { return t.titulo + ' › ' + t.seccion; }) }; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (qk) { try { return { texto: groq(qk, pr.getProperty('NUBE_MODELO'), contexto, historial, pregunta), modelo: 'groq', fuentes: trozos.map(function (t) { return t.titulo + ' › ' + t.seccion; }) }; } catch (x) { errores.push('Groq: ' + x.message); } }
  throw err('La IA no respondió (' + errores.join(' · ').slice(0, 200) + ')', 502);
}

function modeloGemini(clave, fijo) {
  if (fijo) return fijo;
  var c = CacheService.getScriptCache(), m = c.get('gemini_modelo');
  if (m) return m;
  m = 'gemini-2.5-flash';
  try {
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': clave }, muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      var lista = (JSON.parse(r.getContentText()).models || []).map(function (x) { return String(x.name || '').replace('models/', ''); })
        .filter(function (n) { return /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n); });
      lista.sort(function (a, b) { var va = parseFloat(a.split('-')[1]), vb = parseFloat(b.split('-')[1]); return vb - va || (a.indexOf('lite') >= 0) - (b.indexOf('lite') >= 0); });
      if (lista.length) m = lista[0];
    }
  } catch (x) { /* se queda con el de siempre */ }
  c.put('gemini_modelo', m, 86400);
  return m;
}

function gemini(clave, fijo, contexto, historial, pregunta) {
  var modelo = modeloGemini(clave, fijo);
  var contenidos = historial.map(function (m) { return { role: m.de === 'agente' ? 'model' : 'user', parts: [{ text: m.texto }] }; });
  contenidos.push({ role: 'user', parts: [{ text: contexto + '\n\nPREGUNTA: ' + pregunta }] });
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': clave },
    payload: JSON.stringify({ systemInstruction: { parts: [{ text: INSTRUCCIONES_IA }] }, contents: contenidos, generationConfig: { temperature: 0.3, maxOutputTokens: 700 } }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Gemini agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var j = JSON.parse(r.getContentText()), c = (j.candidates || [])[0];
  var t = c && c.content && (c.content.parts || []).map(function (p) { return p.text || ''; }).join('').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

function groq(clave, fijo, contexto, historial, pregunta) {
  var msgs = [{ role: 'system', content: INSTRUCCIONES_IA }].concat(historial.map(function (m) { return { role: m.de === 'agente' ? 'assistant' : 'user', content: m.texto }; }));
  msgs.push({ role: 'user', content: contexto + '\n\nPREGUNTA: ' + pregunta });
  var r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + clave },
    payload: JSON.stringify({ model: fijo || 'llama-3.3-70b-versatile', messages: msgs, temperature: 0.3, max_tokens: 700 }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Groq agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var t = ((JSON.parse(r.getContentText()).choices || [])[0] || {}).message;
  t = t && String(t.content || '').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

// ---------------------------------------------------------------------
//  Quien es
// ---------------------------------------------------------------------
function entrar(b) {
  var p = PropertiesService.getScriptProperties();
  // primera vez: la clave escrita en Propiedades del script se guarda como hash y se quita la copia legible
  var plana = p.getProperty('DUENO_CLAVE');
  if (plana) {
    var correoNuevo = String(p.getProperty('DUENO_CORREO') || '').trim().toLowerCase();
    if (!correoNuevo) throw err('Falta DUENO_CORREO en las Propiedades del script', 503);
    var sal = Utilities.getUuid();
    p.setProperty('DUENO_CORREO', correoNuevo);
    p.setProperty('DUENO_SAL', sal);
    p.setProperty('DUENO_HASH', sha256(sal + '|' + plana));
    p.deleteProperty('DUENO_CLAVE');
    p.deleteProperty('SESIONES');
  }
  var correo = String(b.correo || '').trim().toLowerCase(), clave = String(b.clave || '');
  var hash = p.getProperty('DUENO_HASH');
  Utilities.sleep(400); // frena a quien intente adivinar
  if (!hash || correo !== p.getProperty('DUENO_CORREO') || sha256(p.getProperty('DUENO_SAL') + '|' + clave) !== hash) throw err('Datos incorrectos', 400);
  var tk = tokenNuevo() + tokenNuevo();
  var vence = Date.now() + 30 * 864e5;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = sesiones();
    s[sha256('s:' + tk)] = vence;
    p.setProperty('SESIONES', JSON.stringify(s));
  } finally { lock.releaseLock(); }
  return { token: tk, vence: vence };
}

function sesiones() {
  var s = {};
  try { s = JSON.parse(PropertiesService.getScriptProperties().getProperty('SESIONES') || '{}'); } catch (x) { s = {}; }
  var ahora = Date.now();
  for (var k in s) if (s[k] < ahora) delete s[k];
  return s;
}

function esPropietario(token) {
  token = String(token || '');
  if (token.length < 40) return false;
  var v = sesiones()[sha256('s:' + token)];
  return !!v && v > Date.now();
}

// El codigo de administrador sirve en un solo celular (el primero que lo usa) y hasta su vencimiento.
function quienEs(b, dispositivo) {
  if (esPropietario(b.token)) return { rol: 'propietario', nombre: 'Administración' };
  var c = limpiarCodigo(b.admin);
  if (c.length < 10) return { rol: '', nombre: '' };
  var ta = tabla('admins'), h = sha256('admin:' + c);
  var a = ta.buscar(function (x) { return x.hash === h && !esVerdad(x.quitado); });
  if (!a) return { rol: '', nombre: '', motivo: 'Código no válido o ya fue quitado.' };
  if (a.vence_en && Date.parse(a.vence_en) < Date.now()) return { rol: '', nombre: '', motivo: 'Tu código de administrador venció. Pide uno nuevo.' };
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(dispositivo)) return { rol: '', nombre: '', motivo: 'Celular no identificado.' };
  if (a.dispositivo && a.dispositivo !== dispositivo) return { rol: '', nombre: '', motivo: 'Este código ya se usó en otro celular. Pide uno nuevo.' };
  var cambios = {};
  if (!a.dispositivo) cambios.dispositivo = dispositivo;
  if (!a.ultimo_uso || Date.now() - Date.parse(a.ultimo_uso) > 300000) cambios.ultimo_uso = new Date().toISOString();
  if (Object.keys(cambios).length) conCandado(function () { ta.actualizar(a, cambios); });
  return { rol: 'admin', nombre: a.nombre, id: a.id };
}

// ---------------------------------------------------------------------
//  Posiciones
// ---------------------------------------------------------------------
// Guarda cambios con control de version: si otro ya cambio la posicion, se devuelve como conflicto.
function guardarCambios(cambios, por, dispositivo, tareaId, permitidos) {
  var guardadas = [], conflictos = [], rechazadas = [];
  var tp = tabla('posiciones'), th = tabla('historial');
  var indice = {};
  tp.filas().forEach(function (f) { indice[f.codigo] = f; });
  (Array.isArray(cambios) ? cambios.slice(0, 500) : []).forEach(function (c) {
    var codigo = texto(c && c.codigo, 20);
    var m = codigo.match(RE_CODIGO);
    if (!m || PASILLOS.indexOf(m[1]) < 0 || (permitidos && permitidos.indexOf(m[1]) < 0)) { rechazadas.push(codigo); return; }
    var datos = limpiarDatos((c && c.datos) || {});
    var base = Number(c && c.version_base) || 0;
    var actual = indice[codigo];
    if (actual && JSON.stringify(actual.datos) === JSON.stringify(datos)) { guardadas.push({ codigo: codigo, version: Number(actual.version) }); return; }
    if (actual && Number(actual.version) !== base) {
      conflictos.push({ codigo: codigo, servidor: actual.datos, version: Number(actual.version), por: actual.actualizado_por, en: actual.actualizado_en });
      return;
    }
    var version = (actual ? Number(actual.version) : 0) + 1;
    var fila = { codigo: codigo, datos: datos, version: version, actualizado_por: por, dispositivo: dispositivo, actualizado_en: new Date().toISOString() };
    CAMPOS.forEach(function (k) { fila[k] = datos[k] === undefined ? '' : datos[k]; });
    if (actual) tp.actualizar(actual, fila); else tp.agregar(fila);
    indice[codigo] = Object.assign(actual || {}, fila);
    th.agregar({ fecha: fila.actualizado_en, codigo: codigo, version: version, actualizado_por: por, dispositivo: dispositivo, tarea: tareaId || '', datos: datos });
    guardadas.push({ codigo: codigo, version: version });
  });
  return { guardadas: guardadas, conflictos: conflictos, rechazadas: rechazadas };
}

function posicionesDe(pasillos) {
  return tabla('posiciones').filas().filter(function (f) {
    if (!pasillos) return true;
    var m = String(f.codigo).match(RE_CODIGO);
    return m && pasillos.indexOf(m[1]) >= 0;
  }).slice(0, 5000).map(function (f) { return { codigo: f.codigo, datos: f.datos || {}, version: Number(f.version) || 0, actualizado_por: f.actualizado_por, actualizado_en: f.actualizado_en }; });
}

function limpiarDatos(d) {
  var o = {};
  CAMPOS.forEach(function (k) {
    var v = d[k];
    if (v === undefined || v === null || v === '') return;
    o[k] = typeof v === 'number' ? v : texto(v, k === 'OBSERVACIONES' || k === 'ARTICULO' ? 200 : 60);
  });
  return o;
}

function guardarConfig(id, datos, por, subirVersion) {
  var t = tabla('config'), actual = t.buscar(function (x) { return x.id === id; });
  var version = subirVersion ? ((actual ? Number(actual.version) : 0) + 1) : 1;
  var fila = { id: id, datos: datos, version: version, actualizado_por: por, actualizado_en: new Date().toISOString() };
  if (actual) t.actualizar(actual, fila); else t.agregar(fila);
  return version;
}

// ---------------------------------------------------------------------
//  Hoja de calculo como tablas
// ---------------------------------------------------------------------
var _hoja = null, _tablas = {};
function hojaCalculo() {
  if (!_hoja) {
    var id = PropertiesService.getScriptProperties().getProperty('ID_HOJA');
    if (!id) throw err('La nube no está lista: falta ejecutar inicializar()', 503);
    _hoja = SpreadsheetApp.openById(id);
  }
  return _hoja;
}

function tabla(nombre) {
  if (_tablas[nombre]) return _tablas[nombre];
  var cols = TABLAS[nombre];
  var nombres = cols.map(function (c) { return c.replace(/^[*~]/, ''); });
  var esJson = cols.map(function (c) { return c.charAt(0) === '*'; });
  var hoja = hojaCalculo().getSheetByName(nombre);
  if (!hoja && TABLAS_AUTO.indexOf(nombre) >= 0) {
    hoja = hojaCalculo().insertSheet(nombre);
    hoja.getRange(1, 1, 1, nombres.length).setValues([nombres]).setFontWeight('bold');
    hoja.setFrozenRows(1);
  }
  if (!hoja) throw err('Falta la pestaña ' + nombre + ': ejecuta inicializar()', 503);
  var filas = null;

  function leer() {
    if (filas) return filas;
    var n = hoja.getLastRow() - 1;
    var v = n > 0 ? hoja.getRange(2, 1, n, nombres.length).getValues() : [];
    filas = v.map(function (r, i) {
      var o = { _fila: i + 2 };
      nombres.forEach(function (k, j) {
        var x = r[j];
        if (x instanceof Date) x = x.toISOString();
        if (esJson[j]) { try { x = x === '' ? null : JSON.parse(x); } catch (e) { x = null; } }
        o[k] = x;
      });
      return o;
    });
    return filas;
  }
  function aFila(o) {
    return nombres.map(function (k, j) {
      var x = o[k];
      if (x === undefined || x === null) return '';
      if (esJson[j]) return JSON.stringify(x);
      if (typeof x === 'string' && /^[=+\-@]/.test(x)) return "'" + x; // la hoja no lo toma como formula
      return x;
    });
  }
  var t = {
    filas: function () { return leer().slice(); },
    buscar: function (f) { var l = leer(); for (var i = 0; i < l.length; i++) if (f(l[i])) return l[i]; return null; },
    agregar: function (o) {
      leer();
      var fila = hoja.getLastRow() + 1;
      hoja.getRange(fila, 1, 1, nombres.length).setValues([aFila(o)]);
      var copia = Object.assign({ _fila: fila }, o);
      filas.push(copia);
      return copia;
    },
    actualizar: function (actual, cambios) {
      Object.keys(cambios).forEach(function (k) { actual[k] = cambios[k]; });
      hoja.getRange(actual._fila, 1, 1, nombres.length).setValues([aFila(actual)]);
      return actual;
    },
    siguienteId: function () { var m = 0; leer().forEach(function (x) { m = Math.max(m, Number(x.id) || 0); }); return m + 1; },
  };
  _tablas[nombre] = t;
  return t;
}

// ---------------------------------------------------------------------
//  Ayudantes
// ---------------------------------------------------------------------
function conCandado(f) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return f(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function texto(v, max) { return String(v === undefined || v === null ? '' : v).slice(0, max || 120); }
function num(v, min, max) { var n = Number(v); return isFinite(n) && v !== '' && v !== null && v !== undefined ? Math.min(max, Math.max(min, n)) : undefined; }
function esVerdad(v) { return v === true || String(v).toLowerCase() === 'true'; }
function limpiarCodigo(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function claveDe(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200); }
function hace24h() { return new Date(Date.now() - 864e5).toISOString(); }
function sha256(t) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8);
  return d.map(function (x) { return ((x + 256) % 256).toString(16); }).map(function (h) { return h.length < 2 ? '0' + h : h; }).join('');
}
function tokenNuevo() { return Utilities.base64EncodeWebSafe(Utilities.getUuid() + Utilities.getUuid()).replace(/=+$/, '').slice(0, 32); }
function codigoAdmin() {
  var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
  for (var i = 0; i < 12; i++) s += letras.charAt(((b[i] + 256) % 256) % letras.length);
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8);
}
function err(m, estado) { var e = new Error(m); e.estado = estado; return e; }
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function falla(m, estado) { return salida({ error: m, estado: estado || 500 }); }
