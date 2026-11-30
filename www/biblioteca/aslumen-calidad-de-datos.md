claves: calidad de datos, limpiar datos, limpieza de datos, datos sucios, normalizar, sin tildes, numeros, números, formato colombiano, separador decimal, coma decimal, punto de miles, fechas, csv, separador, punto y coma, duplicados, perfil de datos, perfilar, tipo de columna, atipicos, atípicos, agrupar, reporte de datos, hallazgos
# Biblioteca: Calidad y limpieza de datos (Excel y CSV del CEDI)

Viene del analista de datos de ASLUMEN (THEMENDO). Antes de calcular palets, rotación o diferencias de inventario, los datos tienen que estar limpios. Complementa «Estadística aplicada» y «Datos del artículo…».

## 1. Normalizar textos antes de comparar
- Minúsculas (o mayúsculas), sin tildes, sin espacios al inicio, al final ni dobles.
- Así «Ubicación », «UBICACION» y «ubicacion» son la misma columna, y «Jabón Polvo» = «JABON POLVO».
- Los códigos se comparan como texto (un código «000123» no es el número 123: no perder los ceros a la izquierda).

## 2. Leer números en formato colombiano sin equivocarse
| Texto | Valor | Regla |
|---|---|---|
| 1.234,5 | 1234,5 | si hay punto y coma, el **último** separador es el decimal |
| 1,234.5 | 1234,5 | ídem (formato en inglés) |
| 1,5 | 1,5 | una sola coma con 1 o 2 dígitos después = decimal |
| 1,234,567 | 1234567 | varias comas = miles |
| 1.234.567 | 1234567 | varios puntos = miles |
| 1.234 | 1234 | un punto con 3 dígitos después y parte entera corta = miles (revisar si es peso en kg) |
| (250) | −250 | paréntesis = negativo (formato contable) |
| $ 12.500 COP | 12500 | quitar símbolos de moneda, %, espacios |
Cuidado con pesos y medidas: «1.250» puede ser 1,25 kg escrito con punto decimal o 1250 g. Si el resultado no cuadra con el tamaño de la caja, preguntar o marcar «dato raro».

## 3. Fechas
- Formato recomendado para guardar: AAAA-MM-DD (2026-11-29).
- Aceptar también DD/MM/AAAA (formato colombiano) y nombres de mes cortos (ene, feb, mar, abr, may, jun, jul, ago, sep, oct, nov, dic).
- Ojo con Excel en inglés: 03/04/2026 puede ser 3 de abril o 4 de marzo. Confirmar con una fecha cuyo día sea mayor que 12.

## 4. CSV
- Detectar el separador mirando la primera línea: punto y coma (común en Excel en español), coma o tabulador.
- Campos entre comillas pueden traer el separador dentro («ARROZ, 500 G»).
- Guardar CSV en UTF-8 para que no se dañen las tildes y la ñ.

## 5. Perfil rápido de una tabla (lo primero que se hace)
Por cada columna: tipo (número, fecha, texto), cantidad de vacíos, valores distintos, mínimo, máximo, promedio y mediana (si es número), los 5 valores más frecuentes (si es texto).
Señales de alarma:
- Columna numérica con textos mezclados («N/A», «-», «sin dato»).
- Muchos vacíos en una columna obligatoria (peso, medidas).
- Un código con varias descripciones o medidas distintas.
- Valores imposibles: peso 0, medidas negativas, fechas en el futuro.

## 6. Duplicados y atípicos
- **Duplicados**: filas idénticas en las columnas clave (código + ubicación, o pedido + código). Revisar antes de borrar: pueden ser dos líneas reales que deben sumarse.
- **Atípicos**: fuera de Q1 − 1,5×RIC o Q3 + 1,5×RIC. No se borran sin revisar: a veces son el problema real (un error de digitación o un caso que hay que atender).

## 7. Agrupar y resumir
- Agrupar por una o más columnas (pasillo, tienda, operador, fecha) y calcular suma, promedio, conteo, mínimo y máximo.
- Correlación entre dos columnas numéricas (−1 a 1) solo para orientar: correlación no es causa.

## 8. Cómo entregar el análisis
1. Qué archivo y hoja se usaron, cuántas filas.
2. Problemas de calidad encontrados y qué se hizo con ellos.
3. Tabla resumen y un gráfico que cuente la historia.
4. **3 a 5 hallazgos accionables** en español sencillo (no solo números).
5. Nunca inventar cifras: si falta un dato, decirlo.
6. El archivo original no se modifica: el resultado va en un archivo nuevo.
