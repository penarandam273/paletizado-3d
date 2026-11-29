# Reubicación de artículos por pasillo para una buena conformación de palets

## Idea central
En el CEDI el operador arma el palet mientras recorre los pasillos (pick-to-pallet): **lo primero que recoge queda abajo y lo último queda arriba**. Si un artículo liviano o frágil está al principio de la ruta y uno pesado al final, el palet sale mal armado o hay que rearmarlo. La solución es ordenar las ubicaciones: artículos pesados y resistentes al inicio del recorrido, medianos en el centro y livianos/frágiles al final, agrupando familias (líquidos, enlatados, aseo, papel, snacks…).

Esto se conoce como *slotting* o problema de asignación de ubicaciones (SLAP) con restricciones de precedencia y peso.

La app **propone** la reubicación y la simula; la decisión y el cambio en el sistema (WPMS) los hace el CEDI con su supervisor. La app exporta el plan para eso; no escribe en el WPMS.

Se apoya en: `paletizado-motor-arrume` (modo secuencia de picking), `paletizado-datos-y-pruebas` (ficha del artículo) y `paletizado-app-3d-apk` (pantallas).

## 1. Datos necesarios
### 1.1 Ubicaciones (hoja `UBICACIONES`)
`CODIGO | SECCION | PASILLO | MODULO | POSICION (x1/x2) | SUBPOSICION (A/B) | SECUENCIA_RUTA | SKU_ACTUAL | DESCRIPCION | NIVEL | ANCHO_MM | FONDO_MM | ALTO_LIBRE_MM | PESO_MAX_KG | TIPO (PISO/RACK/ESTANTERIA) | BLOQUEADA (SI/NO) | OBSERVACIONES`
(`SECCION` es la zona: Seco, Lácteos, Temperado, Fruver, Congelado.)
- `SECUENCIA_RUTA` = número de orden en que el operador pasa por esa ubicación (1 = primera). La app lo calcula a partir del tipo de ruta y se puede editar a mano.
- `BLOQUEADA = SI` para ubicaciones que no se pueden mover (producto controlado, contrato, montaje fijo).

**Mapa de ubicaciones del CEDI ATS R10 Valledupar (confirmado por el CEDI):**
| Sección (zona) | Pasillos |
|---|---|
| Seco | 05 al 19 |
| Lácteos | LA52, LA53, LA54 |
| Temperado | TE62, TE63 |
| Fruver | FV42 |
| Congelado | CO31, CO32 |
- Pilas (Rack 1–5) y Canastillas/pallets rojos (zona ZC) **no** son ubicaciones de artículos: no entran en la reubicación.
- Cada pasillo tiene los módulos **001 al 056 sin los múltiplos de 3** (001, 002, 004, 005… = 38 módulos) y cada módulo tiene **dos posiciones: x1 y x2** → 76 posiciones por pasillo, 1.748 en total.
- Código de ubicación: `PASILLO-MODULOxPOSICION`, ej. `05-004x1`, `LA52-001x2`.
- Algunas posiciones se subdividen en 2: la app y la plantilla deben permitir **agregar subposiciones** (`SUBPOSICION` = A / B → código `05-004x1A`, `05-004x1B`). Al subdividir, la posición madre deja de recibir artículo, cada hija tiene sus propias medidas de hueco y la app renumera `SECUENCIA_RUTA` desde ahí.
- Plantilla precargada: Sheet "Ubicaciones CEDI – plantilla para reubicación" (hojas INSTRUCCIONES y UBICACIONES).
- La sección es una restricción de zona: un artículo de Lácteos, Congelado, Temperado o Fruver solo se reubica dentro de su sección; la reubicación general aplica sobre todo a Seco.

### 1.2 Artículos
La ficha de `paletizado-datos-y-pruebas` (medidas, peso, frágil, este lado arriba, cajas que soporta encima, familia) **más**:
`LINEAS_90D` (veces que aparece en pedidos en 90 días), `CAJAS_90D`, `STOCK_MIN_EN_UBICACION` (cajas).

### 1.3 Pedidos históricos (hoja `PEDIDOS`)
`PEDIDO | FECHA | SKU | CAJAS` (exportado del sistema; 1 a 3 meses). Sirve para la rotación, para saber qué artículos salen juntos y para simular el antes y el después. Sin pedidos se puede reubicar igual, pero sin simulación con datos reales.

## 2. Levantamiento en piso (modo "Levantamiento por pasillo" de la app)
1. Elegir pasillo y lado; la app muestra las ubicaciones en orden.
2. En cada ubicación: escanear etiqueta de ubicación → escanear EAN de la caja → medir largo, ancho, alto (3 cajas, se guarda el mayor) → pesar en báscula → marcar frágil / este lado arriba / cuántas cajas aguanta encima (como viene del proveedor) → medir el hueco (ancho, fondo, alto libre) → foto opcional.
3. La app avisa datos raros (peso 0, medidas al revés, caja más grande que el hueco) y deja seguir sin internet.
4. Avance por pasillo (% de ubicaciones levantadas) y exportación a Excel al terminar.

Consejo: levantar primero 1 pasillo completo y hacer toda la propuesta con él (piloto) antes de medir todo el CEDI.

## 3. Secuencia de ruta
Configurable por el usuario porque cambia de CEDI a CEDI:
- **Serpentina (S)**: se entra por un pasillo y se sale por el otro extremo; el siguiente pasillo se recorre en sentido contrario.
- **Entrada y retorno**: se entra y se sale por la misma cabecera.
- **Zigzag dentro del pasillo**: el operador toma ambos lados al avanzar (la secuencia alterna par/impar por módulo) o **un lado por vez**.
- **Orden de pasillos**: lista editable (no siempre es 1, 2, 3…).
La app numera `SECUENCIA_RUTA` y dibuja el mapa con la ruta para que el usuario lo confirme antes de calcular.

### 3.1 Recorrido confirmado en el CEDI ATS R10
- Por lo general todos los pasillos se recorren entrando por el módulo 001 hacia el 056 (no en serpentina).
- Dentro del pasillo el operador va **de lado a lado**: 001x1, 001x2, 002x1, 002x2, 004x1…
- Pasillos en orden numérico; la numeración de `SECUENCIA_RUTA` empieza en 1 en cada sección (cada sección arma sus propios palets).

### 3.2 Tareas divididas (confirmado: por pasillo y por cantidad de cajas)
Un pedido se divide en varias tareas y cada tarea arma su propio palet. En el CEDI ATS R10 el corte se hace **por pasillo** y, cuando hay muchas cajas, **por cantidad de cajas**: la tarea se cierra al llegar al tope y la siguiente sigue desde ese punto, a veces en mitad del pasillo.

Consecuencia: si solo se ordena de pesado a liviano a lo largo de toda la ruta, una tarea que empieza en otro pasillo o a mitad de pasillo arranca con artículos medianos o livianos y el palet sale mal armado. Por eso la reubicación trabaja por **bloques**:
1. **Cada pasillo es un bloque**: dentro de cada pasillo, BASE al inicio (módulos bajos: 001, 002, 004…), MEDIO en el centro y TOPE al final (módulos altos hasta 056). Así cada tarea por pasillo arranca con base firme.
2. **El tamaño de la tarea es variable** (confirmado: 5, 10, 50, 80, 100, 120, 140, 180, 200 cajas…) y una tarea pide **1 o 2 estibas**. No hay un tope fijo, así que no se parte el pasillo en tramos fijos por cajas. En su lugar:
   - **Frente pesado en cada pasillo**: los artículos BASE de más rotación van en el primer tercio del pasillo, para que cualquier tarea, chica o grande, encuentre base pronto.
   - **Sub-bloques solo donde el histórico lo pide**: con la hoja `TAREAS`, ver en qué módulos suelen empezar tareas a mitad de pasillo. Si un punto concentra muchos arranques, repetir BASE → MEDIO → TOPE desde ahí. Sin histórico, un bloque por pasillo.
   - **Tareas de 2 estibas**: el operador arma las dos a la vez mientras recorre, así que el orden pesado → liviano sirve para ambas. El motor reparte cada caja a la estiba 1 o 2 (modo secuencia con 2 palets) para que las dos queden con base pesada y alturas parecidas, en vez de llenar una y luego la otra.
   - **Tareas chicas (pocas cajas)**: no necesitan reubicación especial; basta con que lo frágil no esté al inicio de su pasillo.
3. **Afinidad**: lo que se pide junto queda en el mismo pasillo o sub-bloque.
4. **Histórico de tareas** (hoja `TAREAS`: `TAREA | PEDIDO | OPERADOR | FECHA | SKU | CAJAS | UBICACION | ORDEN_EN_TAREA`): sirve para ver en qué ubicaciones empiezan las tareas, ajustar los sub-bloques y simular por tarea (sección 6) en vez de por pedido completo.
5. Parámetros en Configuración: `ESTIBAS_POR_TAREA` (1 o 2, según lo pida la tarea) y, si el CEDI lo define, un tope de cajas o de altura por estiba. Si no hay tope fijo, la simulación usa el tamaño real de cada tarea del histórico.
6. Sugerencia operativa: la app puede indicar dónde conviene cortar la tarea (al terminar un sub-bloque) para que la siguiente arranque en un punto de base.

## 4. Índice de arrume de cada artículo
Objetivo: un número que diga qué tan "de base" es el artículo.
```
resistencia = cargaMaxEncima  (o maxCajasEncima × peso, si no hay kg)
IA = 0.45·norm(peso caja) + 0.30·norm(resistencia) + 0.15·norm(densidad kg/m³) + 0.10·norm(alto caja)
norm(v) = posición percentil del artículo dentro del CEDI (0 a 1)
si frágil → IA = min(IA, 0.2)
```
Los pesos (0.45, 0.30, 0.15, 0.10) son un punto de partida y se ajustan en Configuración. El alto entra con poco peso porque las cajas más altas conviene recogerlas antes que las bajas para que las capas queden parejas.

Clases para explicar fácil en piso:
- **Clase 1 – BASE**: IA ≥ 0.66 y no frágil (típicamente líquidos, enlatados, detergentes).
- **Clase 2 – MEDIO**: 0.33 ≤ IA < 0.66.
- **Clase 3 – TOPE**: IA < 0.33 o frágil (papel, snacks, livianos, vidrio delicado).
Los cortes 0.33/0.66 son terciles por defecto; el usuario puede moverlos.

## 5. Asignación de ubicaciones
Dos modos (el usuario elige):
- **Estricto por clase**: tramo 1 de la ruta = Clase 1, tramo 2 = Clase 2, tramo 3 = Clase 3; dentro de cada tramo, por familia y luego IA de mayor a menor.
- **Por familias** (más parecido a como se surte una tienda): cada familia ocupa un bloque contiguo; las familias se ordenan por su IA mediano y dentro de la familia por IA. Una familia muy mezclada se parte en dos bloques (parte pesada / parte liviana).

Algoritmo:
1. Ordenar las ubicaciones libres (no bloqueadas) por `SECUENCIA_RUTA`.
2. Ordenar los artículos según el modo elegido.
3. Recorrer las ubicaciones; asignar el primer artículo pendiente que **cumpla todo**:
   - la caja cabe en el hueco (probando orientaciones permitidas) y caben al menos `STOCK_MIN_EN_UBICACION` cajas;
   - peso total ≤ `PESO_MAX_KG` del nivel;
   - ergonomía: cajas pesadas (umbral configurable, p. ej. el 20 % más pesado) solo en piso o niveles bajos/medios, nunca arriba del hombro;
   - zona compatible (frío, químico, etc.);
   - si no cumple, buscar el siguiente artículo de la lista dentro de una ventana (p. ej. 10 posiciones) y registrar la excepción.
4. **Mejora por intercambios**: probar intercambiar pares de artículos y aceptar el cambio si baja el costo:
```
costo = 10·inversiones + 1·distancia_ponderada + 3·movimientos + 2·congestión
inversión(i, j) = i se recoge antes que j pero IA(i) < IA(j) − 0.1,
                   ponderada por el número de pedidos donde salen juntos
distancia_ponderada = Σ LINEAS_90D × SECUENCIA_RUTA normalizada (lo que más rota, en el tramo más accesible de su clase)
movimientos = artículos que cambian de ubicación respecto a hoy
congestión = concentración de artículos de alta rotación en un mismo pasillo
```
5. Opción **"mínimos movimientos"**: fijar los artículos cuya ubicación actual ya está en el tramo correcto, y reubicar solo los que están mal.

## 6. Simulación antes / después
Con los pedidos históricos, para cada pedido y para cada escenario (actual y propuesto):
1. Ordenar sus líneas por `SECUENCIA_RUTA` (así recoge el operador).
2. Pasar las cajas en ese orden al motor en **modo secuencia de picking**.
3. Medir.

| Indicador | Meta |
|---|---|
| % palets armables sin rearme | subir |
| Inversiones por pedido | bajar |
| Cajas frágiles con sobrecarga | 0 |
| Desviación del centro de gravedad | dentro del límite |
| Palets por pedido | igual o menor |
| Recorrido (ubicaciones visitadas en orden) | igual o menor |

Mostrar el resultado en tabla y el palet 3D de un pedido de ejemplo antes y después.

## 7. Plan de movimientos
- Lista: `ORDEN | SKU | DESCRIPCION | UBICACION_ACTUAL | UBICACION_NUEVA | CAJAS | PASILLO | TURNO_SUGERIDO`.
- Detectar cadenas y ciclos (A→B→C→A) y usar una ubicación temporal para romperlos.
- Agrupar por pasillo, empezar por el piloto y programar en horas de baja operación.
- Exportar a Excel para que el supervisor apruebe y el CEDI actualice el maestro de ubicaciones en el WPMS.
- Después de mover: re-etiquetar ubicaciones y volver a correr la simulación con pedidos nuevos (seguimiento a 2 y 4 semanas).

## 8. Mantenimiento
Re-calcular cada vez que entran artículos nuevos o cambia la temporada; nuevos SKU se ubican en el tramo de su clase sin mover todo. Revisión completa sugerida cada trimestre.

## 9. Referencias
- MWPVL International – *Warehouse slotting optimization*: cajas pesadas al inicio de la línea de picking, livianas al final, familias agrupadas, cajas más altas antes que las bajas.
- Trindade, Sousa y Moreira (2021) – SLAP con restricciones de precedencia, peso y forma (U.Porto J. Eng. 7:3; Oper. Res. Decis. 2021).
- Bódis, T. – tesis doctoral "Order Picking Routing Problem based on Pallet Loading Feature" (OPRP-PLF).
- Patente US11755994B2 – secuencia de picking para armado de palets sin aplastar el producto inferior.
- Lucas Systems – la calidad del palet se decide antes, en la agrupación y la secuencia de picking.
