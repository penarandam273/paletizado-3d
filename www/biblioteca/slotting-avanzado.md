claves: slotting, eslotin, eslotting, asignacion de ubicaciones, slap, abc, rotacion, golden zone, zona dorada, cube per order, coi, afinidad, re-slotting, reslotting, ubicacion optima, frente de picking, reabastecimiento
# Biblioteca: Slotting avanzado (asignación de ubicaciones)

## Qué es
Slotting es decidir **en qué ubicación va cada artículo** para que el CEDI recoja más rápido, con menos esfuerzo, menos errores y palets mejor armados. En la literatura se llama SLAP (Storage Location Assignment Problem). En el CEDI ATS R10 se combina con la regla de conformación: **pesado al inicio de la ruta, liviano y frágil al final** (ver documento «Reubicación de artículos por pasillo»).

## Datos que necesita
- Por artículo: medidas y peso de la caja, cajas por día (rotación), líneas por día (popularidad), familia, frágil/líquido/bulto, temperatura.
- Por ubicación: medidas del hueco, carga máxima, nivel (piso, cintura, hombro, alto), secuencia en la ruta.
- Pedidos históricos (1–3 meses) para afinidad y simulación.

## Criterios clásicos (de más simple a más completo)
1. **ABC por popularidad** (líneas): A = 80 % de las líneas (≈20 % de los SKU), B = siguiente 15 %, C = último 5 %. Los A van cerca de la salida y en la «zona dorada».
2. **ABC por volumen** (cajas o m³): define el tamaño del frente de picking.
3. **COI (Cube-per-Order Index)** = volumen ocupado por el artículo ÷ número de pedidos en que aparece. Menor COI → más cerca. Equilibra tamaño y popularidad.
4. **Afinidad**: artículos que salen juntos van cerca (misma zona o pasillo). Se mide con co-ocurrencia en pedidos: veces que A y B salen en el mismo pedido ÷ pedidos con A.
5. **Restricciones de conformación**: índice de arrume (pesado y resistente primero). Es la regla que manda en el CEDI ATS R10.
6. **Ergonomía**: lo pesado (más de 15–20 kg) entre rodilla y hombro; nunca arriba del hombro.

## Zona dorada
Altura entre cintura y pecho (aprox. 70–140 cm del piso). Ahí van los artículos A livianos y medianos. Piso: pesados y bultos. Niveles altos: C o reserva.

## Tamaño del frente de picking
- Cajas que debe tener la ubicación = demanda diaria × días de cobertura + stock de seguridad.
- Cobertura típica: 1–3 días para artículos A (reabastecer desde reserva), más días para C.
- Si una ubicación se reabastece más de 2 veces por turno, está chica: ampliar o duplicar el frente.

## Re-slotting (mantener el orden)
- Cada mes: revisar los artículos que cambiaron de clase (temporada, promociones).
- Cada trimestre: re-slotting completo con simulación.
- Mover solo lo que genera más beneficio: ordenar los movimientos por ahorro ÷ costo de mover. Un movimiento cuesta tiempo de 2 personas y riesgo de error; no mover por mover.
- Siempre con plan escrito, en horas de baja operación, y actualizando el sistema (WPMS o SAP) en el mismo momento.

## Cómo medir si el slotting mejoró
| Indicador | Qué debe pasar |
|---|---|
| Distancia o tiempo por línea | baja |
| Inversiones de peso en la ruta | baja |
| Palets rearmados | baja |
| Reabastecimientos por turno | baja o igual |
| Errores de picking por artículos parecidos | baja (no poner juntos artículos casi iguales) |
| Congestión (2 operadores en el mismo pasillo) | baja |

## Errores comunes
- Ubicar solo por rotación y olvidar el peso: el palet sale mal armado.
- Poner juntos dos artículos de presentación parecida (ej. el mismo producto en 500 g y 1 kg): se confunden. Separarlos o marcarlos.
- Concentrar todos los A en un pasillo: congestión.
- No actualizar el sistema al mover: el inventario queda en la ubicación equivocada.

## Relación con programación lineal
El slotting es un problema de asignación: minimizar Σ costo(artículo i en ubicación j) × x(i,j), con cada artículo en una ubicación y cada ubicación con un artículo. Para pocos artículos se resuelve exacto (Solver de Excel o método húngaro); para un CEDI completo se usan heurísticas (ordenar y asignar, luego intercambios), como hace la app.
