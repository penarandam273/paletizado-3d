# Datos del artículo, reglas del CEDI y validación del paletizado

Un patrón de arrume solo es tan bueno como los datos de la caja. Esta skill cubre: qué datos tomar de cada artículo, cómo medirlos, la plantilla de Excel para cargarlos en la app, las reglas del CEDI y cómo comprobar que el motor calcula bien.

## 1. Ficha mínima del artículo
| Campo | Unidad | Obligatorio | Cómo obtenerlo |
|---|---|---|---|
| SKU / código | — | Sí | Sistema (WPMS / maestro) |
| EAN / DUN-14 de la caja | — | No | Etiqueta de la caja |
| Descripción | — | Sí | Maestro |
| Largo, ancho, alto de la caja | mm | Sí | Medir 3 cajas reales y usar el mayor valor (las cajas se abomban) |
| Peso de la caja | kg | Sí | Pesar 3 cajas en báscula y promediar |
| Unidades por caja | und | No | Maestro |
| Este lado arriba | Sí/No | Sí | Flechas en la caja |
| Frágil | Sí/No | Sí | Rótulo o tipo de producto |
| Cajas que soporta encima | cajas | Recomendado | Ficha del proveedor o práctica del CEDI (el palet del proveedor: capas que trae) |
| Carga máx. encima | kg | Opcional | Ficha técnica (prueba BCT/ECT del cartón) |
| Familia | texto | Sí | Químico, alimento, líquido, aseo, etc. |
| Empaque | CAJA / BULTO | Sí | Bulto = saco (arroz, azúcar, concentrado): se apoya plano y va hacia la base |
| Líquido | SÍ / NO | Sí | Siempre de pie, preferible abajo, nunca encima de un delicado |
| Delicado | SÍ / NO | Sí | Equivale a frágil: va arriba, nada pesado encima |

En el CEDI ATS R10 estos datos se toman **por posición** en la hoja UBICACIONES (artículo, código, A × B × H, peso, empaque, líquido, delicado). Las posiciones vacías no cuentan.
| Incompatible con | lista | Si aplica | Política de segregación del CEDI |
| Palet del proveedor (TI × HI) | cajas | Recomendado | Cómo llega en recepción; sirve para validar |

Regla: no completar un dato con suposiciones. Si falta, la app lo marca como "dato faltante" y el artículo no se usa en cálculos con esa restricción.

## 2. Plantilla de Excel para importar (hoja `ARTICULOS`)
Columnas exactas (fila 1):
`SKU | EAN | DESCRIPCION | LARGO_MM | ANCHO_MM | ALTO_MM | PESO_KG | UND_CAJA | ESTE_LADO_ARRIBA | FRAGIL | MAX_CAJAS_ENCIMA | CARGA_MAX_ENCIMA_KG | FAMILIA | INCOMPATIBLE_CON | TI_PROVEEDOR | HI_PROVEEDOR`
- Sí/No como `SI`/`NO`. Listas separadas por `;`.
- Validaciones al importar: medidas > 0 y < 3000 mm; peso > 0 y < 1000 kg; SKU sin duplicados; avisar si largo < ancho (se puede intercambiar).

Hoja `PALETS`: `ID | NOMBRE | LARGO_MM | ANCHO_MM | ALTO_BASE_MM | TARA_KG | CARGA_MAX_KG | ALTURA_MAX_TOTAL_MM | VOLADIZO_MAX_MM`.

Hoja `REGLAS`: `SOPORTE_MINIMO (0-1) | DESVIACION_CG_MAX (0-1) | PESADO_ABAJO | PATRON | HOLGURA_MM`.

## 3. Reglas del CEDI a confirmar con el usuario (no inventarlas)
- Altura máxima total del palet (rack, puerta del camión, norma de seguridad interna).
- Peso máximo por palet y capacidad del montacargas/estibador.
- Voladizo permitido (normalmente 0).
- Segregación de familias (químicos vs alimentos, líquidos abajo, etc.).
- Si se filma/flejea el palet (afecta si conviene entrelazado).
- Si el palet va a tienda con secuencia de descargue.

## 4. Casos de prueba del motor (Vitest)
Cada caso: entrada → salida esperada. Agregar uno nuevo cada vez que se encuentre un error.

**Importante:** los casos 1 a 6 se configuran con `esteLadoArriba = SÍ` (el alto `h` siempre vertical, la caja solo gira en planta). Si se permite acostar la caja, el motor prueba otras orientaciones y el resultado esperado cambia (ver caso 11).

| # | Palet (L×W) | Caja (l×w×h, kg) | Restricción | Esperado |
|---|---|---|---|---|
| 1 | 1200×800 | 600×400×300, 10 | este lado arriba = SÍ | 4 cajas/capa (un bloque) |
| 2 | 1200×1000 | 400×300×250, 8 | este lado arriba = SÍ | 10 cajas/capa (dos bloques, 100 % área) |
| 3 | 1200×1000 | 400×300×250, 8 | este lado arriba = SÍ; altura máx. 1650, base 150 | 6 capas → 60 cajas, limitante altura |
| 4 | 1200×1000 | 400×300×250, 30 | este lado arriba = SÍ; carga máx. 1000 kg | 33 cajas (3 capas completas + 3 cajas), limitante peso, capa superior incompleta |
| 5 | 1200×1000 | 400×300×250, 8 | este lado arriba = SÍ; máx. 3 cajas encima | 4 capas → 40 cajas, limitante compresión |
| 6 | 1200×1000 | 1300×500×200 | este lado arriba = SÍ; voladizo 0 | 0 cajas + advertencia "caja más grande que el palet" |
| 7 | 1200×1000 | caja sin peso | — | no calcula, `datosFaltantes` = [peso] |
| 8 | multi: 2 SKU incompatibles | — | — | 2 palets separados |
| 9 | multi: SKU pesado + SKU frágil | — | pesado abajo | el frágil queda en las capas superiores |
| 10 | cualquier resultado | — | — | ninguna caja se cruza, todas con soporte ≥ mínimo, CG dentro del límite |
| 11 | 1200×1000 | 400×300×250, 8 | este lado arriba = NO; altura máx. 1350, base 150 (1200 mm útiles) | 48 cajas con la caja acostada (huella 300×250 → 16/capa × 3 capas, o huella 400×250 → 12/capa × 4 capas); de pie daría solo 40 (10 × 4). El motor debe escoger acostada |

El caso 10 es una prueba de propiedades: generar 200 artículos aleatorios y verificar con el validador que nunca hay choques ni cajas flotando.

## 5. Comparación con calculadoras gratuitas (validación externa)
Usarlas solo para comparar números, no para copiar su diseño.
| Herramienta | Acceso | Sirve para comparar |
|---|---|---|
| Premier Tech – calculadora de palets 3D (ptchronos.com/pallet-calculator) | Gratis | Monorreferencia: cajas/capa, altura, peso |
| EasyCargo – 3D Pallet Loading Calculator | Gratis, sin tarjeta | Cajas mixtas y orden de carga |
| Stow8 Pallet Optimizer | 15 optimizaciones/mes gratis | Multi-palet, reglas de apilado |
| CarraGlobe Pallet Calculator | Gratis, sin registro | Cajas uniformes, arreglos mixtos por capa |
| Freight Sidekick Pallet Calculator | Gratis | Cajas/capa, capas y qué límite partió la carga |
No son gratuitas (solo prueba): Quick Pallet Maker (pago único) y LoadOptimizer.ai (suscripción). "Hansatic" y "3PL Hub" no se pudieron verificar: pedir el enlace antes de usarlos.

Procedimiento:
1. Tomar 10 artículos reales del CEDI (variedad: pequeños, pesados, frágiles, líquidos).
2. Calcular en la app y en 2 calculadoras gratuitas con el mismo palet y altura.
3. Registrar en Excel: cajas/capa, capas, total, altura, peso y diferencia %.
4. Si la app da menos cajas que otra herramienta con las mismas restricciones → revisar el Paso B del motor (posible mejora de 5 bloques). Si da más → revisar que no esté violando una restricción.
5. Validar también contra el TI × HI con que llega el proveedor.

## 5b. Pruebas con pedidos reales de tiendas
1. Pegar en la hoja PEDIDOS pedidos reales (pedido, tienda, fecha, código, artículo, cajas, estibas de la tarea). Empezar con 10 a 20 pedidos de distinto tamaño (5 a 200 cajas) y de varias tiendas.
2. Revisar que todos los códigos del pedido existan en UBICACIONES con datos completos; los que falten se listan y se miden antes de simular.
3. Para cada pedido: ordenar las cajas por `SECUENCIA_RUTA`, armar con el motor en modo secuencia (1 o 2 estibas) con la ubicación actual y con la propuesta.
4. Tabla de resultado por pedido: palets, altura, peso, % sin rearme, cajas mal puestas, delicados con sobrecarga, desviación del CG; total y promedio por escenario.
5. Elegir 2 o 3 pedidos y armarlos en piso con el instructivo de la app para confirmar (sección 6).

## 6. Prueba en piso
- Armar físicamente 3 palets con el instructivo de la app y cronometrar.
- Medir altura real y pesar el palet terminado; comparar con lo calculado (tolerancia sugerida: ±3 % peso, ±20 mm altura).
- Anotar problemas (cajas que se ladean, capa superior inestable) y convertir cada uno en un caso de prueba nuevo.

## 7. Reporte de validación
Entregar una tabla por artículo con: datos usados, resultado de la app, resultado de cada calculadora, TI×HI del proveedor, diferencia y conclusión (OK / revisar). Cerrar con los hallazgos y los cambios propuestos al motor.
