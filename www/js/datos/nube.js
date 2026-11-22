// Conexión con la información compartida: nube de Google (Apps Script + hoja de cálculo de Luis).
// Antes era Supabase; las acciones son las mismas. La nube decide qué puede hacer cada quien
// (enlace de tarea, código de administrador o la cuenta de Luis).
import { guardar, leer } from './almacen.js';

export const NUBE = {
  // Dirección de la aplicación web de Apps Script (google/paletizado/Codigo.gs)
  url: 'https://script.google.com/macros/s/AKfycby7W5ICTLeydDMBxv_74wtoub95S3ZqHIJDFf5PX13blUZME_eFEiyy50wwltIa-ZXIGg/exec',
  llave: '',
};
export const FUNCION = NUBE.url;

export function idDispositivo() {
  let id = leer('dispositivo', null);
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
    guardar('dispositivo', id);
  }
  return id;
}

export function plataforma() {
  return window.Capacitor?.getPlatform?.() === 'android' ? 'android' : 'web';
}

export function enLinea() { return navigator.onLine !== false; }

// acceso: token de la cuenta principal (texto), { token } o { codigo } de un administrador.
// Google no deja leer encabezados propios: todo va en el cuerpo, como texto (sin consulta previa del navegador).
export async function llamar(accion, datos = {}, acceso = null) {
  const token = typeof acceso === 'string' ? acceso : acceso?.token;
  const codigo = acceso && typeof acceso === 'object' ? acceso.codigo : null;
  let r;
  try {
    r = await fetch(FUNCION, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, dispositivo: idDispositivo(), ...datos, ...(token ? { token } : {}), ...(codigo ? { admin: codigo } : {}) }),
      redirect: 'follow',
    });
  } catch {
    const e = new Error('Sin conexión con la nube');
    e.codigo = 0;
    throw e;
  }
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok || cuerpo.error) {
    const e = new Error(cuerpo.error || `Error ${r.status}`);
    e.codigo = cuerpo.estado || r.status;
    throw e;
  }
  return cuerpo;
}

// Cuenta principal (correo y clave de Luis, guardados en la nube solo como hash). No se muestra a nadie más en la app.
export async function iniciarSesion(correo, clave) {
  const d = await llamar('entrar', { correo, clave });
  const sesion = { token: d.token, vence: d.vence };
  guardar('sesion', sesion);
  return sesion;
}

export async function sesionVigente() {
  const s = leer('sesion', null);
  if (!s || !s.token) return null;
  if (Date.now() < (s.vence || 0) - 60000) return s.token;
  guardar('sesion', null); // la sesión dura 30 días; luego se vuelve a entrar
  return null;
}

export function cerrarSesion() { guardar('sesion', null); guardar('admin', null); }

// Administrador con código personal (lo crea la cuenta principal)
export const adminGuardado = () => leer('admin', null);
export function guardarAdmin(codigo, nombre) { guardar('admin', { codigo: String(codigo).toUpperCase().trim(), nombre }); }
export async function accesoAdmin() {
  const t = await sesionVigente();
  if (t) return { token: t };
  const a = adminGuardado();
  return a?.codigo ? { codigo: a.codigo } : null;
}

// Enlace de una tarea (abre la página pública en cualquier celular)
export const PAGINA = 'https://penarandam273.github.io/paletizado-3d/';
export function enlaceTarea(token) { return `${PAGINA}#tarea-${token}`; }
export function tokenDeLaDireccion() {
  const h = decodeURIComponent(location.hash || '');
  const m = h.match(/^#tarea-([A-Za-z0-9_-]{16,64})$/);
  if (m) return m[1];
  const q = new URLSearchParams(location.search).get('tarea');
  return q && /^[A-Za-z0-9_-]{16,64}$/.test(q) ? q : null;
}
export function mensajeWhatsApp(tarea) {
  const texto = `Hola ${tarea.asignado_a}, tienes una tarea de toma de datos en Paletizado 3D: ${tarea.titulo} (pasillos ${tarea.pasillos.join(', ')}).\n`
    + `Abre este enlace en tu celular. Funciona sin internet; al terminar toca "Terminar y enviar". El enlace sirve una sola vez.\n${enlaceTarea(tarea.token)}`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
export function mensajeAdmin(nombre, codigo) {
  const texto = `Hola ${nombre}, quedaste como administrador de Paletizado 3D.\n1. Abre la app: ${PAGINA}\n2. Ve a Tareas → "Entrar como administrador".\n3. Escribe tu código: ${codigo}\nNo compartas el código: es personal.`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
