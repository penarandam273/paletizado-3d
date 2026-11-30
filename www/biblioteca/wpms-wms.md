claves: wpms, wms, sistema de bodega, rf, radiofrecuencia, pistola, lpn, asn, ola, tarea, put away, putaway, reabastecimiento, reposicion, garita, retiro de vehiculos, confirmar, escanear, sistema del cedi
# Biblioteca: WPMS y sistemas WMS de bodega

## Qué es
**WPMS** es el sistema del CEDI que Luis usa en su trabajo (por ejemplo, para verificar en garita el retiro de vehículos). Funciona como un **WMS (Warehouse Management System)**: controla qué hay, dónde está y qué tarea toca hacer. Las pantallas y nombres exactos dependen de la empresa: el agente no las inventa. Si el usuario describe una pantalla o un reporte, el agente lo guarda como lección para la próxima vez.

## Funciones típicas de un WMS
1. **Recibo**: aviso de llegada (ASN), cita de muelle, conferencia contra la orden de compra, registro de novedades (faltantes, sobrantes, averías), etiqueta de palet (LPN o SSCC).
2. **Ubicación (put-away)**: el sistema sugiere dónde guardar según reglas (zona, tamaño, rotación); el operador escanea palet y ubicación para confirmar.
3. **Reabastecimiento**: mueve de reserva a picking cuando el frente baja del mínimo (o antes de la ola).
4. **Picking**: por pedido, por tarea o por ola; el operador escanea ubicación y producto y confirma cantidad.
5. **Consolidación y despacho**: palets por ruta o tienda, cargue del vehículo, documentos, cierre.
6. **Inventario**: conteos cíclicos, ajustes con aprobación, bloqueos de ubicación.
7. **Control de patio y garita**: entrada y salida de vehículos, sellos, verificación de lo que sale.
8. **Reportes**: productividad por operador, avance de olas, exactitud, ocupación.

## Conceptos clave
- **LPN / SSCC**: código único del palet o contenedor; permite rastrearlo sin abrirlo.
- **Tarea**: unidad de trabajo asignada a un operador (en el CEDI ATS R10, la tarea se divide por pasillo y por cantidad de cajas y se arma en 1 o 2 estibas).
- **Ola**: grupo de pedidos que se liberan juntos para trabajar en paralelo.
- **Mínimo / máximo de picking**: disparadores de reabastecimiento.
- **Bloqueo**: ubicación o producto que no se puede usar (avería, conteo, cuarentena).

## Buenas prácticas de uso
- Escanear siempre; teclear a mano solo si el código está dañado, y reportarlo.
- No confirmar una tarea sin haberla hecho físicamente (genera diferencias de inventario).
- Reportar en el momento: ubicación vacía con saldo en sistema, producto en ubicación equivocada, código que no lee.
- Al reubicar, el cambio en el sistema se hace en el mismo momento que el movimiento físico.

## Cómo conectar el WPMS con la app de Paletizado
- La app **no escribe** en el WPMS. Exporta planes (reubicación, verificaciones) en Excel para que el supervisor los cargue o ejecute en el sistema.
- Desde el WPMS se pueden exportar (si el usuario tiene permiso): maestro de ubicaciones, pedidos o tareas históricas y stock por ubicación. Con eso la app calcula rotación, simula tareas y propone el slotting.
- Columnas recomendadas para importar: ver hojas UBICACIONES, PEDIDOS y TAREAS del documento «Reubicación de artículos por pasillo».

## Si el sistema se cae (contingencia)
1. Avisar al supervisor y a TI con la hora.
2. Trabajar con formato en papel (pedido, ubicación, cantidad, operador, hora).
3. Al volver el sistema, digitar todo en orden y conciliar.
4. Hacer conteo de las ubicaciones tocadas durante la caída.
