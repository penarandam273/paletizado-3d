claves: excel, excel avanzado, formulas, fórmulas, buscarv, vlookup, buscarx, xlookup, indice coincidir, index match, sumar.si.conjunto, sumifs, contar.si.conjunto, tabla dinamica, tabla dinámica, power query, macro, vba, validacion, formato condicional, kardex, plantilla, ubicaciones excel
# Biblioteca: Excel avanzado para logística

Complementa el documento «Experto en Excel». Las fórmulas van en español (como las escribe Luis) y entre paréntesis el nombre en inglés. En Excel en español el separador es punto y coma (;).

## Búsquedas
- BUSCARV (VLOOKUP): `=BUSCARV(A2;ARTICULOS!A:H;5;FALSO)` → trae la columna 5 del artículo. Siempre FALSO (coincidencia exacta).
- ÍNDICE + COINCIDIR (INDEX/MATCH), funciona en Excel 2013 y busca a la izquierda: `=INDICE(ARTICULOS!E:E;COINCIDIR(A2;ARTICULOS!A:A;0))`.
- BUSCARX (XLOOKUP, Excel 2021/365): `=BUSCARX(A2;ARTICULOS!A:A;ARTICULOS!E:E;"No existe")`.
- Evitar errores visibles: `=SI.ERROR(fórmula;"")`.
- Códigos con ceros a la izquierda (005, 05-004x1): guardar como texto; si viene como número, `=TEXTO(A2;"000")`.

## Sumas y conteos con condiciones
- `=SUMAR.SI.CONJUNTO(CAJAS;PASILLO;"05";FECHA;">="&F1)` (SUMIFS).
- `=CONTAR.SI.CONJUNTO(ESTADO;"VERIFICADA";SECCION;"Seco")` (COUNTIFS).
- `=PROMEDIO.SI.CONJUNTO(...)` (AVERAGEIFS).
- Duplicados: `=CONTAR.SI($A$2:$A$5000;A2)>1` en formato condicional.

## Fórmulas útiles del CEDI
- Volumen de caja en m³: `=LARGO_MM*ANCHO_MM*ALTO_MM/1000000000`.
- Densidad kg/m³: `=PESO/VOLUMEN`.
- Cajas por capa (un bloque, misma orientación): `=ENTERO(1200/LARGO)*ENTERO(1000/ANCHO)`; probar también girada y quedarse con el mayor: `=MAX(ENTERO(1200/L)*ENTERO(1000/A);ENTERO(1200/A)*ENTERO(1000/L))`.
- Capas por altura: `=ENTERO((ALTURA_MAX-ALTO_BASE)/ALTO_CAJA)`.
- Separar un código `05-004x1`: pasillo `=IZQUIERDA(A2;HALLAR("-";A2)-1)`; módulo `=EXTRAE(A2;HALLAR("-";A2)+1;3)`; posición `=DERECHA(A2;2)`.
- Clase ABC: ordenar por rotación descendente, acumulado `=SUMA($C$2:C2)/SUMA($C:$C)` y `=SI(D2<=0,8;"A";SI(D2<=0,95;"B";"C"))`.
- Días de inventario: `=STOCK/PROMEDIO_DIARIO`.
- Punto de reorden: `=DEMANDA_DIARIA*LEAD_TIME+STOCK_SEGURIDAD`.

## Tablas dinámicas
1. Convertir los datos en tabla (Ctrl+T), con encabezados únicos y sin filas vacías.
2. Insertar → Tabla dinámica. Filas: pasillo; columnas: estado; valores: cuenta de ubicaciones.
3. Segmentaciones (slicers) para filtrar por sección o fecha.
4. Actualizar: clic derecho → Actualizar (o Datos → Actualizar todo).

## Power Query (Datos → Obtener datos)
- Unir varios archivos de una carpeta (todos los reportes diarios) en una sola tabla.
- Limpiar: quitar espacios, cambiar tipos, dividir columnas, quitar duplicados.
- Combinar consultas (como un BUSCARV masivo) entre pedidos y maestro de artículos.
- Se actualiza con un clic cuando llegan archivos nuevos.

## Validación y control de datos
- Datos → Validación: lista de valores (SI/NO, CAJA/BULTO), números entre mínimo y máximo (peso 0,1 a 80).
- Formato condicional: rojo si falta dato, amarillo si el peso no cuadra con el volumen.
- Proteger hoja dejando libres solo las celdas de captura.

## Macros (VBA) básicas
Guardar como .xlsm. Ejemplo: marcar en rojo los pesos vacíos o en cero de la columna G.
```vba
Sub MarcarPesosFaltantes()
    Dim c As Range
    For Each c In Range("G2:G" & Cells(Rows.Count, "A").End(xlUp).Row)
        If IsEmpty(c) Or c.Value <= 0 Then c.Interior.Color = RGB(255, 199, 206)
    Next c
End Sub
```
En PCs corporativos las macros pueden estar bloqueadas: no intentar saltarse la política de TI.

## Kardex (control de movimientos)
Columnas: FECHA | DOCUMENTO | TIPO (ENTRADA/SALIDA/AJUSTE) | CÓDIGO | CANTIDAD | SALDO.
Saldo: `=SUMAR.SI.CONJUNTO(CANT_ENTRADAS;COD;A2;FECHA;"<="&B2)-SUMAR.SI.CONJUNTO(CANT_SALIDAS;COD;A2;FECHA;"<="&B2)`.

## Gráficos recomendados
- Tendencia (OTIF por semana): líneas.
- Comparar pasillos u operadores: barras ordenadas de mayor a menor.
- Pareto de causas: barras + línea de % acumulado.
- Evitar gráficos 3D y de torta con muchas categorías.
