claves: sap, transaccion, transacción, mm, wm, ewm, migo, mmbe, mb52, mb51, lx02, ls24, lt01, lt10, lt12, mi01, mi04, mi07, li01n, vl02n, clase de movimiento, 101, 311, 601, 701, 702, orden de transporte, inventario sap, almacen sap, ubicacion sap, s4hana
# Biblioteca: SAP para logística y CEDI (MM, WM y EWM)

## Módulos
- **MM (Materials Management)**: compras, entradas y salidas de mercancía, inventario por centro y almacén.
- **WM (Warehouse Management, clásico)**: ubicaciones dentro del almacén, órdenes de transporte (OT). En S/4HANA está siendo reemplazado por EWM.
- **EWM (Extended Warehouse Management)**: gestión avanzada: tareas, olas, recursos, RF, slotting integrado.
- **SD (ventas y distribución)**: pedidos de cliente, entregas, despachos.
Los nombres de transacción pueden variar si la empresa tiene transacciones propias (las que empiezan por Z).

## Transacciones más usadas (MM / inventario)
| Transacción | Para qué |
|---|---|
| MMBE | Resumen de stock de un material (por centro, almacén, lote, estado) |
| MB52 | Stock de varios materiales por almacén |
| MB51 | Lista de documentos de material (historial de movimientos) |
| MIGO | Registrar movimientos: entrada, salida, traslado |
| MB1B / MIGO | Traslados entre almacenes |
| ME23N | Ver un pedido de compra |
| MM03 | Ver el maestro del material (unidades, peso, medidas) |
| MI01 / MI31 | Crear documento de inventario físico |
| MI04 | Registrar el conteo |
| MI20 | Lista de diferencias |
| MI07 | Contabilizar diferencias |

## Transacciones WM (ubicaciones)
| Transacción | Para qué |
|---|---|
| LX02 | Lista de stock por ubicación |
| LS24 | Stock de un material en todas sus ubicaciones |
| LS03N | Ver una ubicación |
| LX03 | Estado de ubicaciones (llenas, vacías, bloqueadas) |
| LX01 | Ubicaciones vacías |
| LT01 | Crear orden de transporte (mover de una ubicación a otra) |
| LT10 | Traslado de stock en masa (reubicaciones) |
| LT12 | Confirmar orden de transporte |
| LT21 / LT24 | Ver órdenes de transporte |
| LI01N / LI11N / LI20 | Inventario en WM: crear, contar, compensar |
| LX16 | Inventario continuo (conteo cíclico) |

## EWM (si la empresa ya migró)
- /SCWM/MON: monitor del almacén (casi todo se consulta aquí).
- /SCWM/PRDI y /SCWM/PRDO: entregas de entrada y de salida.
- /SCWM/ADPROD: movimiento ad hoc de producto.
- /SCWM/PI_PROCESS: inventario físico.
- /SCWM/RFUI: pantallas de radiofrecuencia.
- /SCWM/SLOT: slotting (propone tipo de ubicación según rotación y medidas).

## Clases de movimiento frecuentes
| Clase | Significado |
|---|---|
| 101 | Entrada de mercancía por pedido de compra |
| 102 | Anulación de la 101 |
| 122 | Devolución al proveedor |
| 201 / 261 | Salida a centro de costo / a orden |
| 301 / 311 | Traslado entre centros / entre almacenes del mismo centro |
| 551 | Desguace (baja por daño) |
| 601 | Salida por entrega a cliente (despacho) |
| 701 / 702 | Diferencias de inventario (sobrante / faltante) |
Cada empresa puede tener clases propias (9xx, Zxx). Confirmar con el usuario clave.

## Procesos típicos
1. **Recibo**: entrega de entrada → conferencia → MIGO 101 → OT de ubicación (LT01 / EWM tarea).
2. **Reubicación**: LT10 o LT01 de ubicación origen a destino → confirmar (LT12) → verificar en LS24.
3. **Despacho**: pedido de cliente → entrega (VL01N) → picking (OT) → confirmar → salida de mercancía (VL02N, clase 601).
4. **Inventario**: MI01 → contar → MI04 → revisar MI20 → reconteo de diferencias grandes → MI07.

## Buenas prácticas
- Nunca contabilizar diferencias sin reconteo y sin aprobación.
- Si el maestro (MM03) tiene medidas o peso equivocados, el cálculo de palets y camiones sale mal: reportarlo.
- Exportar listas a Excel desde el menú «Lista → Exportar → Hoja de cálculo» y analizar con tablas dinámicas.
- El agente no entra a SAP: explica, prepara plantillas y analiza lo que el usuario exporta.
