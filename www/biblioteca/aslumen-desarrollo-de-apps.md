claves: desarrollo de apps, crear app, aplicacion, aplicación, programador profesional, arquitectura, mvp, node, nodejs, express, api, backend, html, css, javascript, pagina web, página web, pwa, apk, capacitor, android, python, pandas, sql, base de datos, supabase, apps script, google sheets, chart.js, echarts, dashboard web, pdf, ocr, tesseract, playwright, electron, escritorio, regex, expresiones regulares, vba robusto, ia en apps, groq, ollama, gemini
# Biblioteca: Desarrollo de apps y automatizaciones (método y herramientas de ASLUMEN)

Viene de las habilidades de programación de ASLUMEN (THEMENDO). Sirve cuando el usuario pide una herramienta para el CEDI: una página, un script, una macro o una app.

## 1. Método del programador profesional
1. **Entender**: en una línea, qué hace el programa, con qué entra y qué sale. Máximo 2 preguntas; si no, asumir lo razonable y decirlo.
2. **Planear**: archivos, carpetas y pasos (máximo 6 viñetas) antes del código.
3. **Lo más simple que funcione**, gratis y en Windows: una sola página HTML o Node.js con pocas dependencias.
4. **Código completo** (nunca «…resto igual»), con la ruta como título y nombres claros en español.
5. **Errores**: validar entradas, try/catch en red, archivos y base de datos, mensajes claros en español.
6. **Probar**: un ejemplo de entrada con su salida esperada o una prueba automática corta.
7. **Ejecutar**: comandos exactos para Windows y, si sirve, un INICIAR.bat.
8. **Cierre**: qué quedó listo, qué limitación tiene y el siguiente paso. Nunca decir que funciona sin decir cómo probarlo.

## 2. Arquitectura antes de programar
- Objetivo en una frase y usuarios.
- Funciones en 3 grupos: imprescindibles (versión 1, hecha en pocos días), deseables (versión 2), futuras.
- Modelo de datos: tablas con columnas, tipos, claves y relaciones.
- Pantallas o rutas de API: nombre, qué hacen, quién las usa.
- Carpetas: public/ (pantallas), lib/ (lógica), api/ (rutas), datos/ (base de datos).
- Riesgos: seguridad, límites de planes gratis, funcionamiento sin conexión.

## 3. Herramientas según el caso
| Necesidad | Opción recomendada |
|---|---|
| Herramienta para el celular | una página HTML responsive o PWA; APK con Capacitor si debe instalarse |
| Servidor o API | Node.js 18+ con Express (fetch incluido), claves en .env |
| Automatizar Excel en el PC | Python con pandas/openpyxl, o macro VBA |
| Hoja compartida en la nube | Google Sheets + Apps Script (gratis, con activadores por hora) |
| Base de datos | SQL (Postgres/Supabase) o una hoja de Google para algo pequeño |
| Tablero web | Chart.js (pocos gráficos) o Apache ECharts (muchos datos) |
| Leer PDF o fotos | pdf.js o pdfplumber; si es escaneado, OCR con Tesseract (idioma spa) |
| Repetir pasos en una página propia | Playwright |
| Programa de escritorio | modo app de Chrome, Electron o PyInstaller (.exe) |
| Validar o extraer textos | expresiones regulares |

## 4. Páginas web y PWA
- Un solo index.html con style y script; separar en archivos si crece.
- Meta viewport y diseño responsive (flex o grid, rem). Debe verse bien en el celular.
- JavaScript moderno (const/let, async/await, fetch, querySelector).
- Texto del usuario con textContent o escapado (evita inyección de código).
- localStorage dentro de try/catch para datos simples; datos compartidos en una API o en la nube.
- Estados visibles: cargando, error y lista vacía. Un botón principal por pantalla; letra de 16 px mínimo en el celular.
- PWA: manifest con nombre, iconos y display standalone, más un service worker sencillo (funciona sin internet).

## 5. APK con Capacitor (resumen)
1. `npm install @capacitor/core @capacitor/cli @capacitor/android`
2. `npx cap init "Nombre" com.luis.nombreapp --web-dir www` → copiar la web a www/ → `npx cap add android` → `npx cap sync`.
3. Compilar en Android Studio o en GitHub Actions (gratis).
4. Cada cambio de la web: `npx cap sync` y compilar de nuevo.
5. Pedir solo los permisos necesarios. La **llave de firma (.jks)** se guarda segura: sin ella no se pueden publicar actualizaciones.
6. Probar en el celular real con datos móviles y sin conexión.

## 6. Python para automatizar
- Instalar Python con «Add Python to PATH»; `py -m pip install pandas openpyxl`.
- Configuración arriba (rutas, hojas), funciones pequeñas, `if __name__ == '__main__': main()`.
- Rutas con pathlib. **Nunca sobrescribir el archivo original**: guardar el resultado con otro nombre.
- Errores comunes: archivo abierto en Excel (PermissionError), hoja o columna que no existe (KeyError).
- Mostrar avance («Leídas 1.250 filas…») y resumen final. Doble clic con un .bat (`py script.py` + `pause`).

## 7. SQL
- Cada tabla con id, fecha de creación y tipos correctos (numeric para cantidades y dinero, date/timestamptz para fechas).
- `create table if not exists` y `add column if not exists` para poder correr el script varias veces.
- Índices en las columnas por las que se filtra mucho.
- Antes de borrar o cambiar datos en masa: primero un SELECT para ver qué se afecta, y copia de respaldo.
- Con Supabase: RLS activado en todas las tablas; la clave de servicio solo en el servidor, nunca en la página ni en la APK.

## 8. Macros VBA robustas
- `Option Explicit` y variables con tipo (`Dim fila As Long, ws As Worksheet`).
- Referencias explícitas: `Set ws = ThisWorkbook.Worksheets("Datos")`; nada de Select ni Activate.
- Última fila: `ws.Cells(ws.Rows.Count, "A").End(xlUp).Row`.
- Muchos datos: leer el rango a un arreglo, procesar en memoria y escribir de una vez.
- Velocidad: `Application.ScreenUpdating = False` y cálculo manual, y restaurarlos al final aunque haya error (`On Error GoTo Salir`).
- Mensajes claros y un MsgBox final con el resumen («Procesadas 320 filas»).
- Botón: Programador → Insertar → Botón. En PCs corporativos las macros pueden estar bloqueadas: no saltarse la política de TI.

## 9. Google Sheets con Apps Script
- Extensiones → Apps Script. Leer y escribir por bloques (getValues/setValues), nunca celda por celda en un ciclo.
- Activadores por tiempo (cada día 7 a. m.) o al enviar un formulario.
- La primera ejecución pide permisos con la cuenta del usuario.
- Menú personalizado con onOpen para correr el script con un clic.
- Fórmulas: punto y coma si la hoja está en español, coma si está en inglés.

## 10. Tableros web
- Arriba tarjetas KPI (número grande + variación), gráficos en medio y tabla de detalle abajo.
- Barras para comparar, línea para tiempo, torta solo con pocas partes, histograma para distribución de tiempos.
- Números con formato colombiano (1.234,5).

## 11. Leer PDF y fotos
1. Distinguir PDF con texto (se puede seleccionar) de escaneado (imagen).
2. Con texto: pdf.js o pdfplumber (también saca tablas).
3. Escaneado o foto: OCR con Tesseract en español; mejorar con imagen derecha, buena luz, recorte y escala de grises.
4. Limpiar espacios dobles, saltos partidos y números con punto o coma; avisar qué campos revisar a mano.

## 12. Expresiones regulares útiles
- Placa de vehículo: `^[A-Z]{3}\d{3}$` · Fecha: `\d{4}-\d{2}-\d{2}` · Solo números: `\d+` · Espacios dobles: `\s{2,}`.
- Ubicación ATS R10: `^[A-Z]{0,2}\d{2}-\d{3}x[12][AB]?$` (ej. 05-004x1, LA52-001x2A).
- Normalizar antes de comparar: mayúsculas, sin tildes, sin espacios al inicio y al final. Probar con datos reales antes de usarla en masa.

## 13. IA dentro de una app
- Groq, Gemini, OpenRouter y Ollama aceptan el formato compatible con OpenAI (chat/completions con model y messages).
- La clave va en el servidor o en propiedades seguras, nunca en el navegador ni en la APK.
- Prompt de sistema con rol, reglas y formato; si se piden datos, pedir JSON y validarlo.
- Límite de uso (error 429): esperar lo que indica y tener un respaldo (otra IA o la biblioteca sin conexión).
- Responder con documentos propios (RAG): partir el texto en trozos, buscar los trozos de la pregunta y enviarlos en el prompt (así funciona esta biblioteca).
- Temperatura baja (0,1–0,3) para datos y código; más alta (0,7) para ideas.
- Medir la calidad con un examen fijo de preguntas antes y después de cambiar el modelo.
