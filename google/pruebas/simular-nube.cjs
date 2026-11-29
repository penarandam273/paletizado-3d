// Simula lo minimo de Google Apps Script para probar google/paletizado/Codigo.gs
const fs = require('fs'), crypto = require('crypto'), vm = require('vm');
const props = {}; const hojas = {};
function Hoja(n) { this.n = n; this.d = []; }
Hoja.prototype.getLastRow = function () { return this.d.length; };
Hoja.prototype.getRange = function (r, c, nr, nc) { const h = this; return {
  getValues() { return h.d.slice(r - 1, r - 1 + nr).map(f => { const x = f.slice(c - 1, c - 1 + nc); while (x.length < nc) x.push(''); return x; }); },
  setValues(v) { v.forEach((f, i) => { h.d[r - 1 + i] = f.slice(); }); return this; }, setFontWeight() { return this; } }; };
Hoja.prototype.setFrozenRows = function () {};
const libro = { getSheetByName: n => hojas[n] || null, insertSheet: n => (hojas[n] = new Hoja(n)), getSheets: () => Object.values(hojas), deleteSheet: () => {}, getId: () => 'H1', getUrl: () => 'url' };

// ---- Drive, caché y conexión externa simulados (biblioteca y cerebro del agente) ----
const drive = { carpetas: [], archivos: [] };
function Archivo(a) { return { getId: () => a.id, getName: () => a.nombre, setContent: (t) => { a.contenido = String(t); a.ediciones = (a.ediciones || 0) + 1; return this; }, getBlob: () => ({ getDataAsString: () => a.contenido }), setTrashed: () => { throw new Error('PROHIBIDO: la nube no debe borrar archivos'); } }; }
function iterador(l, f) { let i = 0; return { hasNext: () => i < l.length, next: () => f(l[i++]) }; }
function Carpeta(c) { return { getId: () => c.id, getUrl: () => 'https://drive.google.com/drive/folders/' + c.id, getName: () => c.nombre,
  getFilesByName: (n) => iterador(drive.archivos.filter((a) => a.carpeta === c.id && a.nombre === n), Archivo),
  createFile: (n, t, mime) => { const a = { id: 'f' + (drive.archivos.length + 1), carpeta: c.id, nombre: n, contenido: String(t), mime }; drive.archivos.push(a); return Archivo(a); } }; }
const DriveApp = {
  getFolderById: (id) => { const c = drive.carpetas.find((x) => x.id === id); if (!c) throw new Error('No existe'); return Carpeta(c); },
  getFoldersByName: (n) => iterador(drive.carpetas.filter((x) => x.nombre === n), Carpeta),
  createFolder: (n) => { const c = { id: 'carpeta' + (drive.carpetas.length + 1) + 'xxxxxxxx', nombre: n }; drive.carpetas.push(c); return Carpeta(c); },
  getFileById: (id) => Archivo(drive.archivos.find((a) => a.id === id)),
};
const cacheMap = new Map();
const CacheService = { getScriptCache: () => ({ get: (k) => cacheMap.has(k) ? cacheMap.get(k) : null, put: (k, v) => { cacheMap.set(k, String(v)); },
  putAll: (o) => { for (const k in o) { if (String(o[k]).length > 100000) throw new Error('valor muy grande'); cacheMap.set(k, String(o[k])); } },
  getAll: (ks) => { const o = {}; ks.forEach((k) => { if (cacheMap.has(k)) o[k] = cacheMap.get(k); }); return o; } }) };
const llamadas = [];
let modoIA = 'ok';
const UrlFetchApp = { fetch: (url, op = {}) => {
  llamadas.push({ url, op });
  const res = (code, o) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(o) });
  if (url.includes('generativelanguage') && url.includes('/models?')) return res(200, { models: [{ name: 'models/gemini-2.0-flash' }, { name: 'models/gemini-2.5-flash' }, { name: 'models/gemini-2.5-flash-lite' }, { name: 'models/gemini-2.5-pro' }] });
  if (url.includes('generateContent')) {
    if (modoIA === 'gemini429') return res(429, { error: { message: 'quota' } });
    const cuerpo = JSON.parse(op.payload); const ultimo = cuerpo.contents[cuerpo.contents.length - 1].parts[0].text;
    return res(200, { candidates: [{ content: { parts: [{ text: 'GEMINI OK · ' + (ultimo.includes('HECHOS DE LA APP') ? 'con hechos' : 'sin hechos') + (ultimo.includes('[') ? ' · con biblioteca' : '') }] } }] });
  }
  if (url.includes('api.groq.com')) return res(200, { choices: [{ message: { content: 'GROQ OK' } }] });
  return res(404, {});
} };
const ctx = {
  DriveApp, CacheService, UrlFetchApp,
  console, Logger: { log: console.log }, JSON, Date, Math, Object, String, Number, Array, Error, isFinite,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
  SpreadsheetApp: { create: () => libro, openById: () => libro, flush() {} },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { formatDate: (d) => d.toISOString().slice(0, 10).replace(/-/g, ''), getUuid: () => crypto.randomUUID(), sleep() {}, DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (a, t) => [...crypto.createHash('sha256').update(String(t), 'utf8').digest()].map(b => b > 127 ? b - 256 : b),
    base64EncodeWebSafe: s => Buffer.from(String(s)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_') },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType() { return { t }; } }) },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'paletizado', 'Codigo.gs'), 'utf8'), ctx);
const post = (b) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).t);
let fallas = 0; const ok = (c, m) => { if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
ctx.inicializar();
props.DUENO_CORREO='Luis@correo.com'; props.DUENO_CLAVE='clave-secreta';
const D1 = 'cel-aaaa-1111', D2 = 'cel-bbbb-2222';
ok(post({ accion: 'registrar', id: D1, plataforma: 'android', version: '1.0', dispositivo: D1 }).ok, 'registrar celular');
ok(post({ accion: 'entrar', correo: 'luis@correo.com', clave: 'mala' }).error === 'Datos incorrectos', 'clave mala rechazada');
const s = post({ accion: 'entrar', correo: 'Luis@correo.com ', clave: 'clave-secreta' });
ok(s.token && s.token.length >= 40, 'Luis entra y recibe sesión');
ok(post({ accion: 'quien', token: s.token, dispositivo: D1 }).rol === 'propietario', 'quien = propietario');
ok(post({ accion: 'tareas', dispositivo: D1 }).estado === 401, 'sin acceso: tareas bloqueadas');
const inv = post({ accion: 'invitar_admin', nombre: 'Edwin', dias: 30, token: s.token, dispositivo: D1 });
ok(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(inv.codigo), 'código de administrador creado: ' + inv.codigo);
const q = post({ accion: 'quien', admin: inv.codigo, dispositivo: D2 });
ok(q.rol === 'admin' && q.nombre === 'Edwin', 'el código entra como administrador');
ok(post({ accion: 'quien', admin: inv.codigo, dispositivo: D1 }).motivo.includes('otro celular'), 'el código queda amarrado a un celular');
ok(post({ accion: 'invitar_admin', nombre: 'X', admin: inv.codigo, dispositivo: D2 }).error === 'acción desconocida', 'un admin no puede crear admins');
const g = post({ accion: 'guardar', cambios: [{ codigo: '05-004x1', version_base: 0, datos: { ARTICULO: 'Aceite 900 ml', PESO_KG: 10.5, LIQUIDO: 'SI' } }, { codigo: 'ZZ-001x1', datos: {} }], admin: inv.codigo, dispositivo: D2 });
ok(g.guardadas.length === 1 && g.rechazadas[0] === 'ZZ-001x1', 'guardar posición y rechazar código inválido');
const c2 = post({ accion: 'guardar', cambios: [{ codigo: '05-004x1', version_base: 0, datos: { ARTICULO: 'Otro' } }], token: s.token, dispositivo: D1 });
ok(c2.conflictos.length === 1, 'conflicto si otro ya cambió la posición');
const t = post({ accion: 'crear_tarea', pasillos: ['05', '99'], asignado_a: 'Arregoces', dias: 2, token: s.token, dispositivo: D1 }).tarea;
ok(t && t.token && t.pasillos.join() === '05', 'crear tarea por enlace');
const ab = post({ accion: 'tarea_abrir', token: t.token, dispositivo: D2 });
ok(ab.posiciones.length === 1 && ab.tarea.asignado_a === 'Arregoces', 'abrir tarea con su enlace');
ok(post({ accion: 'tarea_abrir', token: t.token, dispositivo: D1 }).estado === 409, 'el enlace no se abre en otro celular');
const en = post({ accion: 'tarea_enviar', token: t.token, dispositivo: D2, cerrar: true, cambios: [{ codigo: '05-002x2', version_base: 0, datos: { ARTICULO: 'Arroz' } }, { codigo: '06-001x1', datos: { ARTICULO: 'fuera' } }] });
ok(en.cerrada && en.guardadas.length === 1 && en.rechazadas.length === 1, 'enviar y cerrar tarea (solo sus pasillos)');
ok(post({ accion: 'tarea_abrir', token: t.token, dispositivo: D2 }).estado === 410, 'tarea cerrada no se vuelve a usar');
ok(post({ accion: 'sugerir', texto: 'Poner el pasillo 07 primero', categoria: 'Agente', dispositivo: D2 }).ok, 'sugerir');
ok(post({ accion: 'mis_sugerencias', dispositivo: D2 }).sugerencias.length === 1, 'mis sugerencias');
const su = post({ accion: 'sugerencias', token: s.token, dispositivo: D1 }).sugerencias[0];
ok(post({ accion: 'responder_sugerencia', id: su.id, estado: 'APROBADA', respuesta: 'Listo', token: s.token, dispositivo: D1 }).ok, 'responder sugerencia');
post({ accion: 'pregunta', texto: '¿Qué va primero, el aceite o el arroz?', dispositivo: D2 });
post({ accion: 'pregunta', texto: 'Que va primero el aceite o el arroz', dispositivo: D1 });
const pr = post({ accion: 'preguntas', admin: inv.codigo, dispositivo: D2 }).preguntas;
ok(pr.length === 1 && pr[0].veces === 2, 'preguntas sin respuesta se agrupan');
ok(post({ accion: 'ensenar', titulo: 'Aceite o arroz', contenido: 'El líquido va abajo, primero en la ruta.', pregunta_id: pr[0].id, admin: inv.codigo, dispositivo: D2 }).ok, 'enseñar al agente');
ok(post({ accion: 'conocimiento', dispositivo: D1 }).conocimiento[0].titulo === 'Aceite o arroz', 'todos reciben el aprendizaje');
ok(post({ accion: 'guardar_config', datos: { palet: { largo: 1200, ancho: 1000, altoBase: 150, tara: 25, cargaMax: 1000, alturaMaxTotal: 1650, voladizoMax: 0 }, reglas: { soporteMinimo: 0.8 } }, token: s.token, dispositivo: D1 }).version === 1, 'ajustes para todos');
ok(post({ accion: 'config', dispositivo: D2 }).config.datos.palet.largo === 1200, 'leer ajustes');
const u = post({ accion: 'usuarios', token: s.token, dispositivo: D1 });
ok(u.total === 1 && u.apk === 1, 'usuarios');
ok(post({ accion: 'quitar_admin', id: inv.id, token: s.token, dispositivo: D1 }).ok && post({ accion: 'quien', admin: inv.codigo, dispositivo: D2 }).rol === 'ninguno', 'quitar administrador');
ok(hojas.posiciones.d.length === 3 && hojas.posiciones.d[1][0] === '05-004x1' && hojas.posiciones.d[1][13] === 'Aceite 900 ml', 'la hoja muestra las posiciones en columnas legibles');
ok(hojas.historial.d.length === 3, 'historial de cambios');
ok(!props.DUENO_CLAVE && props.DUENO_HASH, 'la clave legible se quitó y quedó solo el hash');

// ================= Biblioteca en Drive, cerebro con IA y lecciones =================
const path = require('path');
const carpetaBib = path.join(__dirname, '..', '..', 'www', 'biblioteca');
const documentos = fs.readdirSync(carpetaBib).filter((n) => n.endsWith('.md')).map((n) => ({ nombre: n, contenido: fs.readFileSync(path.join(carpetaBib, n), 'utf8') }));
ok(drive.carpetas.length === 1 && drive.carpetas[0].nombre === 'Paletizado 3D - biblioteca (no borrar)', 'inicializar crea la carpeta de la biblioteca en Drive');
ok(post({ accion: 'biblioteca_importar', documentos, dispositivo: D2 }).estado === 401, 'subir la biblioteca exige administrador');
const imp = post({ accion: 'biblioteca_importar', documentos, token: s.token, dispositivo: D1 });
ok(imp.ok && imp.guardados === documentos.length && imp.documentos === documentos.length, `subir la biblioteca: ${imp.guardados} documentos en Drive`);
ok(drive.archivos.filter((a) => a.nombre.endsWith('.md')).length === documentos.length && drive.archivos.some((a) => a.nombre === 'indice.json'), 'un .md por tema + indice.json en la carpeta');
const otra = post({ accion: 'biblioteca_importar', documentos, token: s.token, dispositivo: D1 });
ok(otra.guardados === 0 && otra.saltados === documentos.length, 'subirla otra vez no duplica (salta lo que ya está)');
const est = post({ accion: 'biblioteca_estado', dispositivo: D2 });
ok(est.documentos === documentos.length && est.trozos > 50 && est.carpeta && est.ia.gemini === false, `estado: ${est.documentos} documentos y ${est.trozos} trozos`);
const bus = post({ accion: 'biblioteca_buscar', consulta: '¿Cómo se calcula el punto de reorden y el stock de seguridad?', dispositivo: D2 });
ok(bus.trozos.length && /reorden|seguridad/i.test(bus.trozos[0].texto) && bus.trozos.every((t) => t.texto.length <= 1900), `buscar devuelve trozos cortos y pertinentes (1.º: ${bus.trozos[0] && bus.trozos[0].titulo} › ${bus.trozos[0] && bus.trozos[0].seccion})`);
const bus2 = post({ accion: 'biblioteca_buscar', consulta: 'tareas divididas por pasillo frente pesado', dispositivo: D2 });
ok(bus2.trozos.length && /pasillo/i.test(bus2.trozos[0].texto), 'buscar: tareas divididas por pasillo');
ok(post({ accion: 'biblioteca_listar', dispositivo: D2 }).documentos.length === documentos.length, 'listar documentos');
ok(/^# /m.test(post({ accion: 'biblioteca_leer', nombre: 'motor-de-arrume', dispositivo: D2 }).contenido), 'leer un documento completo');
ok(post({ accion: 'biblioteca_leer', nombre: 'no-existe', dispositivo: D2 }).estado === 404, 'documento que no existe → 404');
ok(post({ accion: 'biblioteca_guardar', nombre: 'Clave mala', contenido: '# x\n\nAIzaSyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', token: s.token, dispositivo: D1 }).estado === 400, 'no guarda documentos con claves');
const g2 = post({ accion: 'biblioteca_guardar', nombre: 'Lecciones de piso', contenido: '# Lecciones de piso\n\n## Pasillo 07\n\nEl pasillo 07 tiene columnas que estorban en el módulo 040: medir con cuidado.', token: s.token, dispositivo: D1 });
ok(g2.ok && post({ accion: 'biblioteca_buscar', consulta: 'columnas pasillo 07 modulo 040', dispositivo: D2 }).trozos[0].doc === 'lecciones-de-piso.md', 'agregar un documento nuevo y encontrarlo');
cacheMap.clear();
ok(post({ accion: 'biblioteca_estado', dispositivo: D2 }).documentos === documentos.length + 1, 'sin caché, el índice se lee de Drive');
// límites por celular
let l429 = 0; for (let i = 0; i < 32; i++) if (post({ accion: 'biblioteca_buscar', consulta: 'palet', dispositivo: 'cel-limite-0001' }).estado === 429) l429++;
ok(l429 === 2, 'límite de 30 búsquedas por minuto por celular (429, no bloqueo)');
// IA
ok(post({ accion: 'agente_ia', mensaje: 'hola', dispositivo: D2 }).estado === 503, 'sin claves la IA avisa 503 (el agente sigue sin IA)');
props.GEMINI_KEY = 'AQ.clave-de-prueba'; props.NUBE_KEY = 'gsk_prueba';
const ia = post({ accion: 'agente_ia', mensaje: '¿Cómo calculo el punto de reorden?', hechos: 'Posiciones revisadas: 120 de 1748.', historial: [{ de: 'yo', texto: 'hola' }, { de: 'agente', texto: 'hola, ¿en qué te ayudo?' }], dispositivo: D2 });
ok(ia.modelo === 'gemini' && /con hechos · con biblioteca/.test(ia.texto) && ia.fuentes.length, 'la IA (Gemini) recibe los hechos de la app y trozos de la biblioteca');
const llam = llamadas.filter((x) => x.url.includes('generateContent'));
ok(llam.length === 1 && llam[0].op.headers['x-goog-api-key'] === 'AQ.clave-de-prueba' && !llam[0].url.includes('key='), 'Gemini con encabezado x-goog-api-key (sirve la clave «AQ.…»), sin la clave en la dirección');
ok(/gemini-2\.5-flash:generateContent/.test(llam[0].url), 'elige el modelo flash más nuevo (no el lite ni el pro)');
modoIA = 'gemini429';
const ia2 = post({ accion: 'agente_ia', mensaje: 'otra pregunta', dispositivo: D2 });
ok(ia2.modelo === 'groq' && ia2.texto === 'GROQ OK', 'si Gemini agota su cupo (429), responde Groq');
let i429 = 0; for (let i = 0; i < 6; i++) if (post({ accion: 'agente_ia', mensaje: 'pregunta ' + i, dispositivo: D2 }).estado === 429) i429++;
ok(i429 >= 2, 'límite de preguntas a la IA por minuto por celular');
// lecciones de los procesos
const le = post({ accion: 'leccion', tema: 'Reubicación', titulo: 'Reubicación del pasillo 07', contenido: 'Funcionó: calcular con 40 posiciones completas. Para la próxima: completar primero las incompletas.', dispositivo: D2 });
ok(le.ok, 'el agente guarda la lección de un proceso');
ok(post({ accion: 'conocimiento', dispositivo: D1 }).conocimiento.some((k) => k.origen === 'proceso' && k.titulo === 'Reubicación del pasillo 07'), 'todos reciben la lección (origen proceso)');
let lec429 = 0; for (let i = 0; i < 4; i++) if (post({ accion: 'leccion', titulo: 'Lección ' + i, contenido: 'contenido de prueba largo', dispositivo: D2 }).estado === 429) lec429++;
ok(lec429 >= 1, 'límite de lecciones por minuto por celular');
// verificación en piso de posiciones (cualquier celular; la pestaña se crea sola)
delete hojas.verificaciones;
ok(post({ accion: 'verificar', codigo: '05-004x1', estado: 'VERIFICADA', por: 'Arregoces', fecha: '2026-11-29T10:00:00Z', dispositivo: D2 }).ok, 'marcar una posición verificada (crea la pestaña sola)');
ok(post({ accion: 'verificar', codigo: '05-004x1', estado: 'CON_HALLAZGOS', por: 'Otro', fecha: '2026-11-28T10:00:00Z', dispositivo: D1 }).vieja === true, 'una marca más vieja no pisa la más nueva');
ok(post({ accion: 'verificar', codigo: '05-004x1', estado: 'CON_HALLAZGOS', por: 'Edwin', fecha: '2026-11-29T11:00:00Z', dispositivo: D1 }).ok, 'una marca más nueva sí la reemplaza');
ok(post({ accion: 'verificar', codigo: 'ZZ-1', estado: 'VERIFICADA', dispositivo: D2 }).estado === 400 && post({ accion: 'verificar', codigo: '05-005x1', estado: 'OTRO', dispositivo: D2 }).estado === 400, 'rechaza código o estado inválidos');
const vs = post({ accion: 'verificaciones', dispositivo: D2 }).verificaciones;
ok(vs.length === 1 && vs[0].estado === 'CON_HALLAZGOS' && vs[0].por === 'Edwin', 'todos ven la verificación más reciente');
ok(!JSON.stringify(vs).includes(D1), 'la lista no muestra el id de los celulares');
ok(!drive.archivos.some((a) => a.borrado), 'la nube nunca borra archivos de Drive');
console.log(fallas ? `\n${fallas} fallas` : '\nTodas las pruebas pasaron');
process.exit(fallas ? 1 : 0);
