claves: maestro de ubicaciones, cargar maestro, importar ubicaciones, columnas, alias de columnas, formato de ubicacion, formato de ubicación, a-01-02-3, validar pedido, validar pedidos, faltantes, stock insuficiente, consolidar lineas, consolidar líneas, lista de picking, etiquetas de picking, estibas estimadas, cajas por estiba, historico de pedidos, histórico de pedidos, afinidad, zigzag, serpentina, plantilla cedi
# Biblioteca: Pedidos y picking con el maestro de ubicaciones (método del Especialista CEDI de ASLUMEN)

Este documento viene del especialista CEDI de ASLUMEN (THEMENDO). Complementa «Reubicación de artículos por pasillo» y «Ubicaciones y layout del CEDI»: aquí está **cómo leer cualquier Excel del CEDI, validar un pedido y entregar la lista de picking** sin inventar datos.

## 1. Leer el Excel que trae el usuario (detectar columnas solas)
Los archivos del trabajo nunca traen los mismos encabezados. Antes de calcular, se compara cada encabezado (en minúscula, sin tildes y sin espacios sobrantes) con esta lista de sinónimos:
| Campo | Encabezados que se aceptan |
|---|---|
| Código | codigo, código artículo, sku, referencia, ref, item, material, cod, clave |
| Descripción | articulo, descripcion, nombre, producto, detalle |
| Ubicación | ubicacion, posicion, localizacion, slot, bin, casilla, ubicacion picking |
| Pasillo | pasillo, calle, modulo, nave |
| Rack | rack, estante, columna, cuerpo |
| Nivel | nivel, altura, piso |
| Posición | posicion, celda, pos, hueco |
| Zona | zona, area, bodega, sector, almacen |
| Tienda | tienda, destino, cliente, sucursal, punto |
| Cajas | cajas, cantidad, unidades, und, cant, qty |
| Stock | stock, existencia, disponible, saldo, inventario |
| Unidad | unidad, uom, udm, unidad de medida |
Reglas:
- Si el libro tiene varias hojas, se elige la que tenga las columnas necesarias (código y ubicación para el maestro; código y cajas para un pedido) y un nombre parecido a ubicaciones, maestro, inventario, picking o pedido. No siempre es la primera hoja.
- Si falta una columna obligatoria, se dice cuál falta y qué columnas sí hay. Se le pide al usuario que la renombre (por ejemplo a CODIGO o SKU). Nunca se adivina.
- Si no hay columna UBICACION se arma con PASILLO + RACK + NIVEL + POSICION.

## 2. Formatos de ubicación que se reconocen
- `A-01-02-3` = pasillo A, rack 01, nivel 02, posición 3.
- `P01-R02-N03-C04` = con letras de prefijo (P pasillo, R rack, N nivel, C casilla).
- `CEDI1 A 01 02 03` = zona primero y luego las partes separadas por espacios.
- Formato del CEDI ATS R10: `05-004x1` (pasillo-módulo x posición), con subposición A/B.
Se guarda una **clave normalizada** (todo en mayúscula, partes unidas con guion) para comparar sin errores de escritura. Al ordenar se usa orden natural (2 antes que 10).

## 3. Validar un pedido antes de alistarlo
Para cada línea del pedido (código + cajas):
1. Cantidad vacía o en cero → va a FALTANTES con motivo «cantidad vacía o en cero».
2. El código no está en el maestro → FALTANTES: «no encontré el artículo». Primero se busca exacto y luego por coincidencia parcial del código.
3. El artículo está en varias ubicaciones → se prefiere la que tenga stock suficiente; si ninguna alcanza, la de más stock.
4. Stock menor a lo pedido → se alista lo que hay y se reporta «stock insuficiente: piden X y hay Y».
5. Artículo sin ubicación → FALTANTES: «sin ubicación en el maestro».
6. Líneas repetidas del mismo código en la misma ubicación → se **consolidan** (se suman las cajas) para no visitar dos veces la misma posición.
Regla de oro: lo que no se puede ubicar o no tiene stock **no se inventa**; se marca y se propone una alternativa.

## 4. Orden de la ruta
- Ruta genérica de ASLUMEN: zona → pasillo (orden natural) → rack en **zigzag/serpentina** (un pasillo de ida y el siguiente de vuelta) → nivel → posición.
- En el CEDI ATS R10 **manda la ruta confirmada**: cada pasillo del módulo 001 al 056, de lado a lado (001x1, 001x2, 002x1…), sin serpentina. La serpentina solo se usa si el CEDI la confirma.

## 5. Estimar estibas por cajas (cálculo rápido)
Cuando todavía no hay medidas de las cajas, se estima con un tope de cajas por estiba (por defecto 60, configurable):
- Estiba de cada línea = redondear hacia arriba (cajas acumuladas en la ruta ÷ cajas por estiba).
- Estibas del pedido = redondear hacia arriba (total de cajas ÷ cajas por estiba).
Es una estimación. Con medidas y pesos reales, el armado del motor 3D da el número correcto de estibas y su altura.

## 6. Qué se entrega (Excel + hoja imprimible)
| Hoja | Contenido |
|---|---|
| PEDIDO | ORDEN, PEDIDO, TIENDA, FECHA, CODIGO, ARTICULO, UBICACION, PASILLO, RACK, NIVEL, POSICION, CAJAS, ESTIBA, UNIDAD, OBSERVACIONES |
| RESUMEN | líneas, cajas, estibas estimadas, faltantes y tabla por pasillo (líneas y cajas) |
| ETIQUETAS | una fila por ubicación para imprimir y pegar |
| FALTANTES | código y motivo (solo si hay) |
Además, una lista de picking imprimible con casilla ☐ por línea, ubicación resaltada y cajas.

## 7. Analizar el histórico de pedidos
Con un Excel de pedidos pasados (código, cajas, pedido, ubicación, fecha):
- **Frecuencia por artículo**: veces que aparece y cajas totales → los de más rotación.
- **Carga por ubicación**: visitas y cajas por posición → dónde se concentra el trabajo (congestión).
- **Afinidad**: pares de artículos que salen en el mismo pedido → conviene ubicarlos cerca.
- Recomendación: los de mayor rotación, a la zona dorada (nivel 2–3, cerca del despacho) y juntos con sus afines, **sin romper la regla de peso** (pesado al inicio de la ruta, liviano y frágil al final).

## 8. Plantilla mínima para empezar
- Hoja UBICACIONES: CODIGO, ARTICULO, UBICACION, ZONA, PASILLO, RACK, NIVEL, POSICION, STOCK, TIENDA, UNIDAD. Mínimo CODIGO y UBICACION.
- Hoja PEDIDOS: PEDIDO, TIENDA, FECHA, CODIGO, CAJAS, OBSERVACIONES. Obligatorios CODIGO y CAJAS.
- Hoja INSTRUCCIONES con estos mismos pasos.
