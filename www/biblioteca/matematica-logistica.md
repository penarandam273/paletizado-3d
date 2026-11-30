claves: matematica, matemática, calculo, cálculo, regla de tres, porcentaje, porcentajes, conversion, conversión, unidades, area, área, volumen, m3, metro cubico, densidad, redondeo, proporcion, promedio ponderado, factor, cubicaje, ocupacion
# Biblioteca: Matemática aplicada a la logística

## Conversiones
- 1 m = 100 cm = 1.000 mm. 1 m² = 1.000.000 mm². **1 m³ = 1.000.000.000 mm³** = 1.000 litros.
- 1 kg = 1.000 g. 1 tonelada = 1.000 kg. 1 libra ≈ 0,4536 kg.
- 1 pulgada = 25,4 mm. 1 pie = 304,8 mm.
- Volumen de caja (m³) = largo × ancho × alto (en mm) ÷ 1.000.000.000. Ej.: 400×300×250 = 30.000.000 mm³ = 0,03 m³.

## Porcentajes
- % = parte ÷ total × 100. Ej.: 18 errores en 1.200 líneas = 1,5 %.
- Variación % = (nuevo − anterior) ÷ anterior × 100. De 120 a 150 cajas/h = +25 %.
- Puntos porcentuales: si OTIF pasa de 92 % a 95 % subió **3 puntos** (y 3,26 % relativo). No confundir.
- Aplicar un descuento o aumento: valor × (1 ± %). Dos aumentos seguidos de 10 % no son 20 %: 1,1 × 1,1 = 1,21 → 21 %.

## Regla de tres
- Directa: si 3 personas pickean 450 cajas/h, 5 personas → 450 × 5 ÷ 3 = 750 cajas/h (suponiendo igual ritmo).
- Inversa: si 4 personas tardan 6 h, 6 personas → 4 × 6 ÷ 6 = 4 h.

## Promedios
- Simple: suma ÷ cantidad.
- **Ponderado**: Σ(valor × peso) ÷ Σ pesos. Productividad del turno = cajas totales ÷ horas totales (no el promedio de productividades de cada persona).
- Mediana: valor del medio; mejor que el promedio cuando hay datos extremos (un camión que demoró 5 h).

## Áreas y ocupación
- Área del palet 1200×1000 = 1,2 m². Área de una caja 400×300 = 0,12 m². Máximo teórico por capa = 1,2 ÷ 0,12 = 10 cajas.
- Aprovechamiento de capa = área de cajas ÷ área del palet × 100.
- Cubicaje del palet = volumen de cajas ÷ (largo × ancho × altura útil) × 100.
- Ocupación de camión: por volumen (m³) y por peso (kg); manda el que se llena primero.

## Redondeos que importan
- Cajas por capa, capas, palets y personas: **siempre hacia abajo** lo que cabe (ENTERO) y **hacia arriba** lo que se necesita (REDONDEAR.MAS). Ej.: 245 cajas ÷ 60 por palet = 4,08 → se necesitan **5 palets**.

## Densidad y peso
- Densidad (kg/m³) = peso ÷ volumen. Agua ≈ 1.000 kg/m³; un líquido envasado suele dar 700–1.000 kg/m³ por caja; snacks y papel, menos de 150.
- Peso de palet = Σ peso cajas + tara de la estiba (madera ≈ 20–30 kg; plástica varía).
- Si el peso calculado de una caja da una densidad absurda (más de 1.500 kg/m³ en un producto normal), hay un error de medida o de unidad.

## Tiempos
- Pasar minutos a horas decimales: min ÷ 60 (45 min = 0,75 h). En Excel, una hora es 1/24 de día: horas decimales = (hora fin − hora inicio) × 24.
- Productividad = unidades ÷ tiempo. Tiempo estándar = tiempo observado × factor de ritmo × (1 + suplementos).

## Geometría del palet (centro de gravedad)
- CG en X = Σ(peso_i × x_i) ÷ Σ peso_i (igual en Y y Z).
- Desviación = distancia del CG al centro del palet ÷ mitad del lado. Si pasa del límite (ej. 10 %), el palet se ladea.

## Comprobación rápida (sentido común)
Antes de dar un resultado, preguntarse: ¿la unidad es correcta?, ¿el orden de magnitud tiene sentido? (un palet de 9.000 kg o una caja de 0,001 kg indican error).
