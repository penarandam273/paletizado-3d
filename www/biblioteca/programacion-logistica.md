claves: programacion, programación, programar, codigo, código, javascript, python, vba, apps script, algoritmo, algoritmos, git, github, json, api, base de datos, sql, automatizar, script, depurar, error de codigo, pruebas, apk, capacitor
# Biblioteca: Programación aplicada a la logística

## Para qué sirve programar en un CEDI
Automatizar lo repetitivo (reportes, cruces de datos), calcular lo difícil (palets, rutas, slotting) y construir herramientas como esta app. Lenguajes más útiles:
| Lenguaje | Uso típico |
|---|---|
| Excel + VBA | macros dentro de Excel, en PCs de oficina |
| Power Query (M) | limpiar y unir datos sin programar mucho |
| Apps Script (JavaScript de Google) | automatizar Sheets, Drive, Gmail; las «nubes» de las apps de Luis |
| JavaScript | apps web y APK (esta app usa JavaScript + Three.js + Capacitor) |
| Python | análisis de datos (pandas), optimización (PuLP, OR-Tools), scripts |
| SQL | consultar bases de datos |

## Conceptos base
- **Variable**: guarda un dato (`let cajas = 40`).
- **Tipos**: número, texto, verdadero/falso, lista (arreglo), objeto (registro con campos).
- **Condición**: `if (peso > 25) { ... } else { ... }`.
- **Ciclo**: recorrer una lista (`for (const art of articulos) { ... }`).
- **Función**: bloque reutilizable con entrada y salida.
- **JSON**: formato de datos en texto: `{"codigo":"05-004x1","peso":12.5}`.

## Algoritmos útiles en logística
- **Ordenar** (sort): por peso, rotación, secuencia de ruta.
- **Agrupar** (group by): cajas por pasillo, pedidos por tienda.
- **Buscar** con un mapa/diccionario (rápido): artículo por código.
- **Voraz (greedy)**: tomar la mejor opción local en cada paso (asignar la ubicación más cercana libre). Rápido, no siempre óptimo.
- **Búsqueda local**: partir de una solución y probar intercambios que mejoran (como el slotting de la app).
- **First Fit Decreasing**: empacar de mayor a menor en el primer contenedor donde quepa.
- **Vecino más cercano + 2-opt**: rutas.

## Ejemplo en JavaScript: ordenar paradas por la ruta del CEDI
```js
const paradas = [{ ub: '05-010x2', peso: 4 }, { ub: '05-001x1', peso: 18 }, { ub: '05-002x2', peso: 9 }];
const clave = (u) => { const [p, r] = u.split('-'); const [m, x] = r.split('x'); return [p, Number(m), x]; };
paradas.sort((a, b) => { const A = clave(a.ub), B = clave(b.ub); return A[0].localeCompare(B[0]) || A[1] - B[1] || A[2].localeCompare(B[2]); });
// Inversiones: una caja más pesada que aparece después de una más liviana
let inversiones = 0;
for (let i = 0; i < paradas.length; i++) for (let j = i + 1; j < paradas.length; j++) if (paradas[j].peso > paradas[i].peso) inversiones++;
```

## Ejemplo en Python: clase ABC
```python
import pandas as pd
df = pd.read_excel('pedidos.xlsx')
r = df.groupby('SKU')['CAJAS'].sum().sort_values(ascending=False).to_frame()
r['acum'] = r['CAJAS'].cumsum() / r['CAJAS'].sum()
r['clase'] = pd.cut(r['acum'], [0, .8, .95, 1], labels=['A', 'B', 'C'])
```

## Buenas prácticas
- Nombres claros en español (`pesoCaja`, no `x1`).
- Funciones cortas que hacen una sola cosa.
- **Pruebas**: casos con resultado conocido (ver «Datos del artículo… casos de prueba»). Cada error encontrado se convierte en una prueba nueva.
- **Git**: guardar cada cambio con mensaje claro; una rama para probar sin dañar lo que funciona.
- **Nunca** poner claves, contraseñas o tokens dentro del código ni en documentos: van en propiedades del script o secretos del repositorio.
- Probar sin internet: las apps del CEDI deben funcionar offline y sincronizar después.

## Depurar (cuando algo falla)
1. Leer el mensaje de error completo (línea y archivo).
2. Reproducir con el caso más pequeño posible.
3. Imprimir valores intermedios (`console.log`, `Logger.log` en Apps Script, `Debug.Print` en VBA).
4. Cambiar una sola cosa a la vez y volver a probar.
5. Cuando funcione, dejar una prueba que lo cubra.

## Cómo encaja en esta app
- Motor de arrume: cálculo de capas y armado caja por caja en un trabajador (Web Worker) para no congelar la pantalla.
- Visor 3D: Three.js con InstancedMesh (miles de cajas sin trabarse).
- Nube: Apps Script + Google Sheets + Drive (biblioteca del agente).
- APK: Capacitor compila la web como app de Android en GitHub Actions.
