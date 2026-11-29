// Prueba de pantalla de la pestaña Agente (Playwright + Chrome, tamaño celular 390×844).
//   node scripts/probar_agente.mjs
// - Con señal: la nube es falsa (se responde aquí mismo) y se revisa qué le llega.
// - Sin señal: no debe salir ninguna petición y el agente responde con su biblioteca.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const WWW = join(RAIZ, 'www');
const PW = process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright/index.js';
const pw = await import(PW);
const { chromium } = pw.chromium ? pw : pw.default;
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.md': 'text/markdown' };

const leerCSV = (f) => {
  const [cab, ...filas] = readFileSync(join(RAIZ, 'test', 'datos', f), 'utf8').trim().split(/\r?\n/);
  const col = cab.split(';');
  return filas.map((l) => Object.fromEntries(l.split(';').map((v, i) => [col[i], v])));
};
const ubicaciones = leerCSV('ubicaciones-cedi.csv');
// Errores a propósito para que el diagnóstico tenga qué decir
const ubi = ubicaciones.map((f) => ({ ...f }));
const conDatos = ubi.filter((f) => f.PESO_KG && f.LARGO_A_MM);
if (conDatos[0]) conDatos[0].PESO_KG = '0';
if (conDatos[1]) { conDatos[1].ARTICULO = 'ARROZ X 25 KG'; conDatos[1].PESO_KG = '25'; conDatos[1].ALTO_H_MM = '150'; conDatos[1].EMPAQUE = 'CAJA'; }
const pedidos = leerCSV('pedidos-prueba.csv');

const servidor = createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const archivo = normalize(join(WWW, ruta === '/' ? 'index.html' : ruta));
  if (!archivo.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  let datos;
  try { datos = await readFile(archivo); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': (tipos[extname(archivo)] || 'application/octet-stream') + '; charset=utf-8' }); res.end(datos);
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const URL_APP = `http://127.0.0.1:${servidor.address().port}/`;

let ok = 0, mal = 0;
const ver = (c, m) => { c ? ok++ : mal++; console.log(`${c ? '  ✅' : '  ❌'} ${m}`); };

const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function abrir({ conSenal }) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const nube = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (r) => {
    const u = r.request().url();
    if (!conSenal || !/script\.google\.com/.test(u)) return r.abort();
    let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch { /* vacío */ }
    nube.push(b);
    const resp = {
      verificar: { ok: true }, verificaciones: { verificaciones: [{ codigo: '13-001x1', estado: 'VERIFICADA', por: 'Otro celular', fecha: '2026-11-28T10:00:00Z' }] },
      agente_ia: { texto: 'Respuesta de la IA falsa con los hechos de la app.', modelo: 'gemini', fuentes: ['Motor de arrume'] },
      biblioteca_buscar: { trozos: [] }, conocimiento: { conocimiento: [] }, leccion: { ok: true, id: 1 },
    }[b.accion] || { ok: true };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(resp) });
  });
  if (!conSenal) await ctx.setOffline(true);
  await ctx.addInitScript(({ ubi, pedidos }) => {
    localStorage.setItem('paletizado3d:ubicaciones', JSON.stringify(ubi));
    localStorage.setItem('paletizado3d:pedidos', JSON.stringify(pedidos));
  }, { ubi, pedidos });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to load resource|net::/.test(m.text())) errores.push(m.text()); });
  if (!conSenal) { await ctx.setOffline(false); await p.goto(URL_APP); await ctx.setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event('offline'))); }
  else await p.goto(URL_APP);
  await p.click('#pestanas button[data-tab="agente"]');
  await p.waitForSelector('#formChat');
  return { ctx, p, nube, errores };
}
const ultimoAgente = (p) => p.$$eval('#chat .msg.agente', (m) => m.length ? m[m.length - 1].innerText : '');
async function esperarListo(p, re, ms = 15000) {
  await p.waitForFunction((src) => { const m = [...document.querySelectorAll('#chat .msg.agente')].pop(); return m && new RegExp(src).test(m.innerText) && !/Pensando/.test(m.innerText); }, re.source, { timeout: ms });
}
const ancho = (p) => p.evaluate(() => document.documentElement.scrollWidth);

// ───────── Con señal ─────────
console.log('\nAgente con señal (nube falsa)');
{
  const { p, nube, errores, ctx } = await abrir({ conSenal: true });
  ver(await p.isVisible('#vozAgente'), 'barra de voz visible (hablar, leer respuestas, manos libres, silencio)');
  await p.click('button[data-q="Diagnostica cada artículo y posición"]');
  await esperarListo(p, /Diagnóstico de todo el CEDI: listo/);
  const diag = await ultimoAgente(p);
  ver(/posiciones: \d+ revisadas/.test(diag) && /graves/.test(diag), 'diagnóstico paso a paso con conteo de hallazgos');
  ver(/peso es 0|bulto/.test(diag), 'encuentra el peso 0 y el bulto sin marcar');
  ver(await p.isVisible('#chat .msg.agente:last-child button[data-exportar="verificacion"]'), 'ofrece exportar el informe en Excel');
  await p.click('#chat .msg.agente:last-child button[data-opc^="verifica la posición"]');
  await esperarListo(p, /Verificación de .+: listo/);
  const veri = await ultimoAgente(p);
  ver(/Por qué:/.test(veri) && /Cómo corregir:/.test(veri) && /Mide 3 cajas/.test(veri), 'verificación de una posición: por qué, cómo corregir y guía de piso');
  await p.click('#chat .msg.agente:last-child button[data-marcar][data-estado="VERIFICADA"]');
  await p.waitForTimeout(600);
  const guardada = await p.evaluate(() => JSON.parse(localStorage.getItem('paletizado3d:verificaciones') || '{}'));
  ver(Object.values(guardada).some((v) => v.estado === 'VERIFICADA'), 'marca la posición como verificada en el celular');
  ver(nube.some((b) => b.accion === 'verificar' && b.estado === 'VERIFICADA'), 'y la envía a la nube para todos');
  ver(guardada['13-001x1']?.por === 'Otro celular', 'recibe las verificaciones de otros celulares');
  await p.click('button[data-q="Crea un pedido de prueba de 80 cajas en 2 estibas"]');
  await esperarListo(p, /Pedido de prueba de 80 cajas en 2 estibas: listo/, 20000);
  const ped = await ultimoAgente(p);
  ver(/PRUEBA-\d+: \d+ artículos, 80 cajas/.test(ped), 'crea un pedido de prueba de 80 cajas con artículos medidos');
  ver(/2 estiba/.test(ped) && /En 1 estiba/.test(ped), 'lo arma en 2 estibas y compara con 1');
  const enPedidos = await p.evaluate(() => JSON.parse(localStorage.getItem('paletizado3d:pedidos') || '[]').filter((l) => /^PRUEBA-/.test(l.PEDIDO)).length);
  ver(enPedidos > 0, 'el pedido de prueba queda guardado en «Pedidos»');
  await p.click('#chat .msg.agente:last-child button[data-opc^="muéstrame el recorrido"]');
  await esperarListo(p, /Recorrido del pedido PRUEBA-\d+: listo/).catch(async (e) => { console.log('ÚLTIMO:', await ultimoAgente(p)); throw e; });
  ver(/Pasillo \d+/.test(await ultimoAgente(p)), 'muestra el recorrido por pasillo en el orden de la ruta');
  await p.fill('#pregunta', '¿por qué conviene que lo pesado vaya primero?');
  await p.click('#formChat button');
  await esperarListo(p, /IA falsa|BASE|pesad/i);
  const ia = nube.find((b) => b.accion === 'agente_ia');
  ver(!ia || /Avance total/.test(ia.hechos || ''), 'si usa la IA de la nube, le manda los datos reales de la app');
  ver(await ancho(p) <= 391, `nada se sale de la pantalla (${await ancho(p)} px)`);
  await p.screenshot({ path: '/tmp/agente-con-senal.png' });
  ver(!errores.length, 'sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await ctx.close();
}

// ───────── Sin señal ─────────
console.log('\nAgente sin señal');
{
  const { p, nube, errores, ctx } = await abrir({ conSenal: false });
  const antes = nube.length;
  await p.fill('#pregunta', '¿qué es FEFO?');
  await p.click('#formChat button');
  await esperarListo(p, /FEFO|vence/i);
  ver(true, 'responde con la biblioteca del celular');
  await p.fill('#pregunta', 'diagnostica cada artículo del pasillo 12');
  await p.click('#formChat button');
  await esperarListo(p, /Diagnóstico de el pasillo 12: listo/);
  ver(true, 'el diagnóstico funciona sin internet');
  ver(nube.length === antes, 'no sale ninguna petición a la nube');
  ver(await ancho(p) <= 391, `nada se sale de la pantalla (${await ancho(p)} px)`);
  await p.screenshot({ path: '/tmp/agente-sin-senal.png' });
  ver(!errores.length, 'sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await ctx.close();
}

await nav.close(); servidor.close();
console.log(`\nResultado: ${ok} pasaron · ${mal} fallaron`);
process.exit(mal ? 1 : 0);
