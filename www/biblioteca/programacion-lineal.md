claves: programacion lineal, programación lineal, optimizacion, optimización, solver, simplex, funcion objetivo, restricciones, variables de decision, transporte, asignacion, asignación, metodo hungaro, mochila, bin packing, entera, maximizar, minimizar, modelo matematico, investigacion de operaciones
# Biblioteca: Programación lineal y optimización en logística

## Qué es
Una forma de decidir **la mejor combinación** (mínimo costo o máximo beneficio) respetando límites. Tiene tres partes:
1. **Variables de decisión**: lo que se decide (cuántas cajas, qué artículo va en qué ubicación).
2. **Función objetivo**: lo que se minimiza o maximiza (costo, distancia, palets).
3. **Restricciones**: límites (capacidad, peso, demanda, horas).
Es «lineal» cuando todo se escribe como sumas de variables por números. Si las variables deben ser enteras (palets, personas) es **programación entera**.

## Método de solución
- **Gráfico**: solo con 2 variables (útil para entender).
- **Simplex**: el método estándar; recorre las esquinas del espacio factible hasta la mejor.
- **Ramificación y acotamiento**: para variables enteras.
- En la práctica: **Solver de Excel** (Datos → Solver; activarlo en Archivo → Opciones → Complementos). Elegir «Simplex LP» si el modelo es lineal.

## Pasos con Solver
1. Celdas de variables (ej. B2:D4), inicialmente en 0.
2. Celda objetivo con `=SUMAPRODUCTO(costos;variables)`.
3. Restricciones: celdas de suma ≤, =, ≥ límites; variables ≥ 0; «entero» si aplica.
4. Resolver y leer el informe de sensibilidad (precios sombra: cuánto mejora el objetivo si se afloja una restricción en 1 unidad).

## Modelos clásicos en logística
**1. Transporte** (desde CEDIs a tiendas, mínimo costo)
- x(i,j) = unidades del origen i al destino j.
- Min Σ c(i,j)·x(i,j). Sujeto a: Σj x(i,j) ≤ oferta(i); Σi x(i,j) ≥ demanda(j); x ≥ 0.

**2. Asignación** (slotting, personas a tareas)
- x(i,j) = 1 si el artículo i va en la ubicación j.
- Min Σ costo(i,j)·x(i,j); cada artículo en una ubicación (Σj x = 1); cada ubicación con un artículo como máximo (Σi x ≤ 1).
- Costo(i,j) puede ser: rotación × distancia de j + penalidad si un pesado queda al final de la ruta.
- Se resuelve exacto con el **método húngaro** o Solver para decenas de artículos; para cientos o miles, heurísticas.

**3. Mezcla / mochila** (llenar un camión o un palet)
- Max valor o volumen cargado sujeto a peso ≤ capacidad y volumen ≤ capacidad.
- Mochila 0-1: cada ítem entra o no entra.

**4. Bin packing** (mínimo número de palets o camiones)
- Minimizar contenedores usados sin superar capacidad. Es difícil (NP-difícil): se usan heurísticas como **First Fit Decreasing** (ordenar de mayor a menor y meter cada ítem en el primer contenedor donde quepa), que da buenas soluciones rápido. El motor de la app usa ideas de este tipo, más reglas de peso y soporte.

**5. Programación de personal**
- Mínimo de personas por franja horaria, turnos de 8 h: Min Σ personas por turno sujeto a cobertura ≥ requerida en cada hora.

**6. Ruteo de vehículos (VRP)**
- Visitar tiendas con mínimo recorrido respetando capacidad y ventanas horarias. Muy difícil exacto; se usan heurísticas (vecino más cercano + mejoras 2-opt) o software especializado.

## Ejemplo pequeño (gráfico)
Un CEDI arma palets tipo A (ganancia 5) y B (ganancia 4). A usa 2 h de montacargas, B 1 h (máx. 100 h). A usa 1 muelle-hora, B 1 (máx. 80).
Max 5A + 4B; 2A + B ≤ 100; A + B ≤ 80; A, B ≥ 0. Esquinas: (0,80) → 320; (20,60) → 340; (50,0) → 250. **Óptimo: A = 20, B = 60, ganancia 340.**

## Buenas prácticas
- Validar el modelo con un caso pequeño resuelto a mano.
- Si Solver dice «no factible», revisar restricciones contradictorias (demanda mayor que la oferta).
- Un óptimo matemático debe pasar la prueba de piso (seguridad, ergonomía, sentido común).
