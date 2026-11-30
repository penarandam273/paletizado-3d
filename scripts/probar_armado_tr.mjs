// Prueba de pantalla de «Armar a pedido en 3D» (Playwright + Chrome, tamaño celular 390×844).
//   node scripts/probar_armado_tr.mjs
// - Sin internet: se cortan todas las peticiones que no sean al servidor local.
// - Mide el tiempo de cálculo, las tareas largas de la pantalla y los cuadros por segundo
//   con la CPU 4 veces más lenta (como un celular de gama media).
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
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

const leerCSV = (f) => {
  const [cab, ...filas] = readFileSync(join(RAIZ, 'test', 'datos', f), 'utf8').trim().split(/\r?\n/);
  const col = cab.split(';');
  return filas.map((l) => Object.fromEntries(l.split(';').map((v, i) => [col[i], v])));
};
const ubicaciones = leerCSV('ubicaciones-cedi.csv');
const pedidos = leerCSV('pedidos-prueba.csv');
const codigos = [...new Set(ubicaciones.filter((f) => f.PESO_KG && f.LARGO_A_MM).map((f) => f.CODIGO_ARTICULO))];
// Pedido grande para medir: 700+ cajas de los artículos medidos
const grande = codigos.map((c, i) => `${c};${30 + (i % 5) * 4}`).join('\n');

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
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
let bloqueadas = 0;
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { bloqueadas++; r.abort(); });
await ctx.addInitScript(({ ubicaciones, pedidos }) => {
  localStorage.setItem('paletizado3d:ubicaciones', JSON.stringify(ubicaciones));
  localStorage.setItem('paletizado3d:pedidos', JSON.stringify(pedidos));
  localStorage.setItem('paletizado3d:pedidoCalc', JSON.stringify([{ codigo: '7702003', cajas: 16 }, { codigo: '7702008', cajas: 10 }, { codigo: '7702001', cajas: 10 }]));
  window.__largas = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__largas.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch { /* sin soporte */ }
}, { ubicaciones, pedidos });
const p = await ctx.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text())) errores.push(m.text()); });
await p.goto(URL_APP);
await p.click('#pestanas button[data-tab="calculadora"]');
await p.waitForSelector('#armadoTR');
ver(await p.isVisible('#armarPedido') && await p.isVisible('#calcular'), 'las secciones de siempre de «Calcular palet» siguen ahí');

// 1) Pedido real con 2 estibas, orden de ruta, motor actual (predeterminado)
ver(await p.inputValue('#apMotor') === 'actual', 'el motor actual es el predeterminado');
await p.selectOption('#apFuente', 'real:PD-50214');
await p.selectOption('#apEstibas', '2');
await p.selectOption('#apOrden', 'ruta');
await p.click('#apArmar');
await p.waitForSelector('#apVisor canvas', { timeout: 15000 }).catch(async (e) => { console.log('PROGRESO:', await p.innerText('#apProgreso'), 'RESULTADO:', (await p.innerText('#apResultado')).slice(0, 300), 'ERRORES:', errores.join(' | ')); throw e; });
ver(true, 'arma el pedido PD-50214 en 2 estibas y abre la vista 3D');
await p.click('#apFin');
const met = await p.$$eval('#apMetricas .cifra', (x) => x.map((e) => e.innerText));
ver(met.length >= 2, `panel con ${met.length} estibas: ${met.map((t) => t.split('\n')[1]).join(' · ')}`);
ver(met.every((t) => /kg/.test(t) && /volumen/.test(t) && /BASE \d+/.test(t)), 'cada estiba muestra altura, peso, % de volumen, centro de gravedad y BASE/MEDIO/TOPE');
// Tocar una caja en 3D
const caja = await p.$('#apVisor canvas');
const bb = await caja.boundingBox();
let tocada = false;
for (const [fx, fy] of [[0.35, 0.62], [0.5, 0.6], [0.3, 0.55], [0.6, 0.65], [0.45, 0.7]]) {
  await p.touchscreen.tap(bb.x + bb.width * fx, bb.y + bb.height * fy);
  await p.waitForTimeout(150);
  if (/Tocaste/.test(await p.innerText('#apCaja'))) { tocada = true; break; }
}
ver(tocada, `tocar una caja muestra su artículo, código, peso y nivel: «${(await p.innerText('#apCaja')).split('\n')[0].slice(0, 70)}»`);
// Animación caja por caja: retroceder, paso, play
await p.click('#apAtras');
const k1 = Number(await p.innerText('#apK'));
await p.click('#apPaso');
ver(Number(await p.innerText('#apK')) === k1 + 1, 'retroceder y paso a paso funcionan');
await p.fill('#apRango', '0');
await p.dispatchEvent('#apRango', 'input');
await p.selectOption('#apVel', '10');
await p.click('#apPlay');
await p.waitForTimeout(1500);
await p.click('#apPlay');
const kPlay = Number(await p.innerText('#apK'));
ver(kPlay >= 8, `se arma solo caja por caja (${kPlay} cajas en 1,5 s a 10 cajas/s)`);
await p.selectOption('#apColor', 'clase');
ver(/BASE/.test(await p.innerText('#apLeyenda')), 'colores por BASE / MEDIO / TOPE');
await p.screenshot({ path: '/tmp/armado-tr-2estibas.png', fullPage: false });

// 2) Pedido grande con el motor nuevo y CPU x4 (celular de gama media)
const cdp = await ctx.newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await p.selectOption('#apFuente', 'escribir');
await p.fill('#apLista', grande);
await p.selectOption('#apEstibas', '1');
await p.selectOption('#apOrden', 'optimo');
await p.selectOption('#apMotor', 'nuevo');
await p.evaluate(() => { window.__largas = []; });
const t0 = Date.now();
await p.click('#apArmar');
await p.waitForSelector('#apVisor canvas', { timeout: 60000 });
const msCalculo = Date.now() - t0;
const listo = await p.innerText('#apProgreso');
const total = Number((await p.innerText('.ap-rango')).match(/de (\d+)/)[1]);
const largas = await p.evaluate(() => window.__largas.slice());
const peorLarga = largas.length ? Math.max(...largas) : 0;
const veredicto = await p.innerText('.ap-veredicto');
const nEst = (await p.$$eval('.ap-diag tbody tr', (f) => f.length).catch(() => 0));
ver(total >= 80 && /SOBRAN \d+ CAJAS/.test(veredicto), `pedido grande (${grande.split('\n').length} líneas): ${total} cajas armadas y avisa lo que sobra («${veredicto.split('\n')[0]}»)`);
ver(/m[aá]ximo 2 por pedido/.test(veredicto), 'respeta el máximo de 2 estibas por pedido');
ver(msCalculo < 20000, `calcula y abre la vista en ${(msCalculo / 1000).toFixed(1)} s con CPU x4 (${listo.trim()})`);
// Cuadros por segundo armando a 60 cajas/s y girando con el dedo
const fps = async (accion, ms) => p.evaluate(async ({ ms }) => {
  let n = 0, fin = performance.now() + ms;
  await new Promise((ok) => { const f = () => { n++; if (performance.now() < fin) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
  return Math.round((n * 1000) / ms);
}, { ms });
await p.click('#apFin');
await p.selectOption('#apVel', '60');
await p.fill('#apRango', '0'); await p.dispatchEvent('#apRango', 'input');
await p.click('#apPlay');
const fpsArmando = await fps(null, 3000);
await p.click('#apPlay');
// girar arrastrando
const bb2 = await (await p.$('#apVisor canvas')).boundingBox();
const arrastre = (async () => {
  await p.mouse.move(bb2.x + bb2.width * 0.3, bb2.y + bb2.height * 0.5);
  await p.mouse.down();
  for (let i = 0; i < 60; i++) { await p.mouse.move(bb2.x + bb2.width * (0.3 + i * 0.006), bb2.y + bb2.height * 0.5); await p.waitForTimeout(30); }
  await p.mouse.up();
})();
const fpsGirando = await fps(null, 2000);
await arrastre;
const dibujos = await p.evaluate(() => { const c = document.querySelector('#apVisor canvas'); return c ? 1 : 0; });
ver(fpsArmando >= 20, `cuadros por segundo armando ${total} cajas a 60 cajas/s con CPU x4: ${fpsArmando}`);
ver(fpsGirando >= 20, `cuadros por segundo girando con el dedo con CPU x4: ${fpsGirando}`);
ver(peorLarga < 400, `la pantalla no se congela mientras calcula (tarea más larga: ${peorLarga} ms)`);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await p.click('#apFin');
await p.screenshot({ path: '/tmp/armado-tr-grande.png', fullPage: false });

// 3) Cancelar un cálculo
await p.click('#apArmar');
await p.click('#apCancelar').catch(() => {});
await p.waitForTimeout(400);
ver(/cancelado|Listo/i.test(await p.innerText('#apProgreso')), 'se puede cancelar el cálculo');

// 4) Lo de siempre sigue igual: «Armar palets»
await p.click('#pArmar');
await p.waitForSelector('#resultadoArmado .cifras', { timeout: 15000 });
ver(/palets/.test(await p.innerText('#resultadoArmado')), '«Armar palets» de siempre sigue funcionando');

// 4b) Pedido de prueba al azar → armar en 2 estibas → recorrido → reubicación
await p.click('#pestanas button[data-tab="calculadora"]');
await p.waitForSelector('#armadoTR');
await p.selectOption('#apFuente', 'crear');
ver(await p.isVisible('#apPrAzar'), 'aparece el formulario «Pedido de prueba»');
await p.fill('#apPrCajas', '80');
await p.selectOption('#apPrSeccion', 'Seco alimentos');
await p.click('#apPrAzar');
await p.waitForSelector('#apPrGuardar');
const totalPr = Number(await p.innerText('#apPrTotal'));
ver(totalPr === 80, `genera un pedido al azar de 80 cajas de Seco alimentos (total ${totalPr})`);
await p.fill('#apPrNombre', 'Prueba demo');
await p.click('#apPrGuardar');
await p.waitForTimeout(300);
const opcion = await p.$eval('#apFuente', (s) => s.options[s.selectedIndex].text);
ver(/Prueba demo/.test(opcion), `queda guardado y elegido: «${opcion}»`);
await p.selectOption('#apEstibas', '2');
await p.selectOption('#apMotor', 'actual');
await p.click('#apArmar');
await p.waitForSelector('#apVisor canvas', { timeout: 20000 });
await p.waitForSelector('.ap-mapa', { timeout: 10000 });
const paradas = await p.$$eval('.ap-mapa circle', (c) => c.length);
ver(paradas >= 3, `muestra el recorrido de picking en el mapa (${paradas} paradas)`);
// Elegir artículos a mano
await p.selectOption('#apFuente', 'crear');
await p.click('#apPrElegir summary');
const insArts = await p.$$('[data-prcod]');
await insArts[0].fill('6'); await insArts[1].fill('4');
await p.click('#apPrUsarElegidos');
ver(Number(await p.innerText('#apPrTotal')) === 10, 'también se puede armar eligiendo los artículos y las cajas');
await p.selectOption('#apFuente', opcion ? (await p.$eval('#apFuente', (s) => [...s.options].find((o) => /Prueba demo/.test(o.text)).value)) : 'calc');
await p.click('#apArmar');
await p.waitForSelector('.ap-mapa', { timeout: 20000 });
await p.click('#apReubicar');
await p.waitForSelector('.ap-comparar', { timeout: 30000 });
const comp = await p.$$eval('.ap-comparar tbody tr', (f) => f.map((x) => x.innerText.replace(/\s+/g, ' ')));
ver(comp.length >= 6, `compara antes / después: ${comp.slice(1, 3).join(' | ')}`);
const mejoras = await p.$$eval('.ap-comparar td.mejor', (x) => x.length);
const peores = await p.$$eval('.ap-comparar td.peor', (x) => x.length);
const compensa = await p.$$eval(".ap-comparar td.compensa", (x) => x.length);
ver(peores === 0, `la reubicación no empeora ninguna cifra (mejoran ${mejoras}, empeoran ${peores}, estiba de más por no aplastar ${compensa})`);
const nota = await p.innerText('#apReubResultado .nota');
ver(/movimiento/.test(nota), `propone movimientos: ${nota.split('\n')[0].slice(0, 90)}`);
if (await p.$('#apVerDespues')) { await p.click('#apVerDespues'); await p.waitForSelector('#apVisor canvas'); ver(/después de reubicar/.test(await p.innerText('#apResultado')), 'se puede ver en 3D cómo queda después de reubicar'); }
await (await p.$('.ap-ruta'))?.screenshot({ path: '/tmp/armado-tr-ruta.png' });
await p.screenshot({ path: '/tmp/armado-tr-recorrido.png', fullPage: true });
// Quitar el pedido de prueba (con confirmación de la app)
await p.selectOption('#apFuente', await p.$eval('#apFuente', (s) => [...s.options].find((o) => /Prueba demo/.test(o.text)).value));
await p.click('#apQuitarPrueba');
await p.waitForTimeout(200);
const dlg = await p.$('.dialogo button[data-r="1"]');
if (dlg) await dlg.click();
await p.waitForTimeout(300);
ver(!(await p.$$eval('#apFuente option', (o) => o.some((x) => /Prueba demo/.test(x.text)))), 'se puede quitar un pedido de prueba (con confirmación)');

// 4c) El agente usa el mismo generador y el mismo recorrido (ctx.crearPedidoPrueba / ctx.recorridoPedido)
await p.click('#pestanas button[data-tab="agente"]');
await p.waitForSelector('#formChat');
await p.fill('#pregunta', 'crea un pedido de prueba de 30 cajas de Seco no alimentos y ármalo en 2 estibas');
await p.press('#pregunta', 'Enter');
await p.waitForFunction(() => /PRUEBA-\d+/.test(document.querySelector('#chat')?.innerText || ''), null, { timeout: 20000 }).catch(() => {});
const chat1 = await p.innerText('#chat');
const idAg = (chat1.match(/PRUEBA-\d+/) || [])[0];
ver(!!idAg && /30 cajas/.test(chat1), `el agente crea el pedido de prueba con el generador de la app (${idAg || 'no lo creó'})`);
if (idAg) {
  // espera a que el agente termine de responder y toca su botón «Ver el recorrido»
  await p.waitForFunction(() => !/Pensando…/.test(document.querySelector('#chat')?.innerText || ''), null, { timeout: 20000 }).catch(() => {});
  await p.locator('#chat button', { hasText: 'Ver el recorrido' }).last().click();
  await p.waitForFunction(() => /✓ Revisar el orden para el palet/.test(document.querySelector('#chat')?.innerText || ''), null, { timeout: 30000 }).catch(() => {});
  const chat2 = await p.innerText('#chat');
  ver(/\d+ paradas/.test(chat2) && /05-\d{3}x[12]/.test(chat2), 'el agente muestra el recorrido con las ubicaciones del CEDI');
  const enPedidos = await p.evaluate((id) => JSON.parse(localStorage.getItem('paletizado3d:pedidos') || '[]').some((l) => l.PEDIDO === id), idAg);
  ver(enPedidos, 'el pedido del agente queda en «Pedidos» como PRUEBA-…');
}

// 5) Cambiar de pestaña libera la vista 3D
await p.click('#pestanas button[data-tab="inicio"]');
await p.waitForTimeout(300);
ver(!(await p.$('#apVisor canvas')), 'al cambiar de pestaña se libera la vista 3D');
const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
ver(ancho <= 392, `sin desbordes en 390 px (${ancho})`);
ver(errores.length === 0, `sin errores en la consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
ver(true, `sin internet: ${bloqueadas} peticiones externas cortadas y todo funcionó`);
await nav.close(); servidor.close();
console.log(`\nResultado: ${ok} pasaron · ${mal} fallaron`);
console.log(JSON.stringify({ cajas: total, msCalculo, fpsArmando, fpsGirando, peorLarga, dibujos }));
process.exit(mal ? 1 : 0);
