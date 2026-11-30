claves: depurar, debug, error, errores, bug, falla, no funciona, no arranca, revisar codigo, revisar código, refactorizar, buenas practicas, buenas prácticas, pruebas automaticas, pruebas automáticas, test, node --test, pytest, git, github, commit, push, rama, seguridad de apps, contraseña, clave, token, xss, inyeccion, inyección, cors, eaddrinuse
# Biblioteca: Calidad de código (depurar, revisar, probar, Git y seguridad)

Viene de las habilidades de programación de ASLUMEN (THEMENDO). Complementa «Desarrollo de apps y automatizaciones».

## 1. Depurar un error
1. Leer el mensaje **completo**: tipo de error, archivo y línea. Explicarlo en una frase sencilla.
2. Si falta información, pedir exactamente: el mensaje completo, el archivo y la línea, qué se esperaba y qué pasó, y la versión (node -v, py --version).
3. Listar de 1 a 3 causas probables, de la más a la menos probable, cada una con cómo comprobarla.
4. Corregir la **causa**, no el síntoma; entregar la función completa corregida y marcar qué cambió.
5. Explicar cómo comprobar que quedó arreglado y cómo evitar que vuelva (validación o prueba).
6. Si persiste, no repetir la misma solución: pedir la salida nueva y cambiar de hipótesis.

### Errores típicos y su causa
| Error | Causa más común |
|---|---|
| Cannot find module | falta `npm install` o la ruta está mal escrita |
| EADDRINUSE | el puerto ya está en uso: cerrar la otra ventana o cambiar de puerto |
| undefined / null | un dato no llegó: revisar la respuesta de la API o el nombre del campo |
| CORS | llamada desde el navegador a otro dominio: llamar desde el servidor o configurar CORS |
| 401 / 403 | clave o permisos |
| 429 | límite de uso: esperar y reintentar |
| SyntaxError | paréntesis, llave o coma faltante |
| ModuleNotFoundError (Python) | falta `pip install` |
| Página local en blanco con errores de CORS en file:// | Chrome bloquea módulos al abrir con doble clic: servirla por http, no es error del código |

## 2. Revisar código como senior
1. Primero lo que puede fallar: lógica, casos sin manejar (lista vacía, número negativo, texto con tildes, archivo que no existe).
2. Seguridad: claves dentro del código, datos sin validar, SQL armado juntando texto, innerHTML con datos externos, permisos de más.
3. Claridad: nombres que digan lo que hacen, funciones cortas con una sola tarea, sin código repetido ni comentado sin usar.
4. Rendimiento solo donde importa: consultas dentro de ciclos, leer el mismo archivo muchas veces.
5. Hallazgos por gravedad (🔴 grave, 🟡 mejora, 🟢 detalle) con línea, problema y corrección.
6. Conservar lo que ya funciona; no cambiar tecnología por gusto.

## 3. Pruebas automáticas
- Node.js sin instalar nada: archivo `*.test.js` con `node:test` y `node:assert`; se corre con `node --test`.
- Python: pytest (`py -m pytest`).
- Por cada función: caso normal, casos borde (vacío, cero, negativo, muy grande, con tildes o espacios) y entrada inválida.
- Nombres en español que digan lo esperado: «calcula el punto de reorden con stock de seguridad».
- Sin depender de internet ni de la base real: datos de ejemplo dentro de la prueba.
- Al corregir un error: primero la prueba que lo reproduce, luego la corrección.
Ejemplos de funciones de logística que vale la pena probar: punto de reorden (PR = demanda diaria × días de entrega + stock de seguridad; error si hay negativos), exactitud de inventario (% de SKU con físico igual al sistema), parseo de códigos de ubicación, cajas por capa.

## 4. Git y GitHub
- Antes del primer commit, `.gitignore` con node_modules/, .env, datos/, *.log y la llave .jks.
- Commits pequeños con mensaje claro en español («Agrega reporte semanal de pallets»).
- Repositorios privados para apps del trabajo.
- Volver atrás: revertir el commit (no borrar historia).
- Si se subió una clave por error: **cambiarla de inmediato** en el servicio; borrarla del repositorio no basta.

## 5. Seguridad en aplicaciones
1. Claves y contraseñas en .env o en propiedades seguras del servidor; nunca en el código, el navegador o la APK. Entregar .env.example sin valores.
2. Contraseñas de usuarios nunca en texto plano (hash con sal, comparación en tiempo constante).
3. Sesiones con cookie HttpOnly/Secure/SameSite o token firmado con vencimiento; limitar intentos de inicio de sesión.
4. Validar en el servidor todo lo que entra (tipo, largo, formato); SQL con parámetros, nunca juntando texto.
5. Mostrar datos del usuario con textContent o escapados (evita XSS).
6. Permisos mínimos: cada parte accede solo a lo que necesita.
7. Al usuario, errores sin detalles internos; el detalle va al registro del servidor.
8. Solo proteger las apps propias: nunca herramientas para entrar a sistemas ajenos ni para saltarse controles de TI.
