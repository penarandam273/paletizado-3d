claves: estadistica, estadística, probabilidad, probabilidades, distribucion normal, normal, poisson, binomial, desviacion estandar, varianza, nivel de servicio, z, muestreo, muestra, intervalo de confianza, control estadistico, grafico de control, carta de control, pareto, hipotesis, correlacion, regresion, pronostico
# Biblioteca: Estadística y probabilidad para logística

Complementa «Estadística aplicada (Excel)», que trae fórmulas básicas, pronósticos y atípicos.

## Probabilidad básica
- P(A) = casos favorables ÷ casos posibles (entre 0 y 1).
- Complemento: P(no A) = 1 − P(A).
- Independientes: P(A y B) = P(A) × P(B). Si la probabilidad de error por línea es 0,5 %, la de un pedido de 20 líneas sin error es 0,995^20 ≈ 90,5 %. **Por eso pedidos largos acumulan errores.**
- Al menos uno: P(al menos un error) = 1 − P(ninguno).

## Distribuciones útiles
| Distribución | Cuándo | Excel |
|---|---|---|
| Normal | demanda diaria de artículos de alta rotación, tiempos promedio | DISTR.NORM.N, INV.NORM |
| Poisson | conteo de eventos raros por periodo: camiones por hora, averías por día, pedidos de artículos lentos | POISSON.DIST |
| Binomial | n intentos con probabilidad p: cajas dañadas en un lote, errores en n líneas | DISTR.BINOM.N |
| Exponencial | tiempo entre llegadas (camiones, pedidos) | DISTR.EXP.N |

## Nivel de servicio y stock de seguridad
- Stock de seguridad = **z × σ_demanda diaria × √(lead time en días)** (demanda variable, tiempo fijo).
- Si también varía el tiempo de entrega: SS = z × √(LT × σd² + d̄² × σLT²).
- Valores de z: 90 % → 1,28; 95 % → 1,65; 97,5 % → 1,96; 98 % → 2,05; 99 % → 2,33. En Excel: `=INV.NORM.ESTAND(0,95)`.
- Ejemplo: σ = 40 cajas/día, LT = 4 días, 95 % → 1,65 × 40 × 2 = 132 cajas.

## Muestreo (para auditorías y conteos)
- Tamaño de muestra para estimar una proporción: n = z² × p × (1 − p) ÷ e². Con 95 % (z = 1,96), p = 0,5 (peor caso) y error ±5 % → n ≈ 385. Con ±10 % → 97.
- Población pequeña (N): n_ajustado = n ÷ (1 + (n − 1) ÷ N). Para 1.748 ubicaciones y ±5 % → ≈ 316.
- Muestra aleatoria en Excel: columna `=ALEATORIO()`, ordenar y tomar las primeras n.
- Estratificar: si hay secciones (Seco, Lácteos…), muestrear en cada una en proporción a su tamaño.

## Intervalo de confianza
- Para un promedio: x̄ ± z × s ÷ √n. Ej.: tiempo medio de cargue 42 min, s = 12, n = 36 → 42 ± 1,96 × 2 = 38,1 a 45,9 min.
- Para una proporción: p ± z × √(p(1 − p) ÷ n).

## Control estadístico de procesos
- Gráfico de control (carta X o I-MR): línea central = promedio; límites = promedio ± 3σ.
- Señales de proceso fuera de control: un punto fuera de límites; 7 u 8 puntos seguidos del mismo lado del promedio; 6 puntos seguidos subiendo o bajando.
- Carta p (proporción de defectuosos por día): límites = p̄ ± 3√(p̄(1 − p̄) ÷ n).
- Sirve para distinguir un mal día (variación normal) de un cambio real del proceso.

## Pareto (80/20)
Ordenar causas de mayor a menor, calcular % acumulado y atacar las que suman ~80 %. Aplica a errores de picking, averías, demoras.

## Correlación y regresión
- CORREL entre −1 y 1. **Correlación no es causa**: dos cosas pueden subir juntas por una tercera (temporada).
- Regresión lineal: y = a + b·x (PENDIENTE, INTERSECCION.EJE, R² con COEFICIENTE.R2). R² cercano a 1 = buen ajuste. Ej.: tiempo de cargue vs. cajas del camión.

## Pruebas de hipótesis (cuándo un cambio sí funcionó)
1. H0: no hubo cambio. H1: sí hubo.
2. Comparar antes y después con prueba t (Excel: `=PRUEBA.T(antes;después;2;3)`).
3. Si el valor p < 0,05, la diferencia es significativa (difícil que sea casualidad).
4. Medir suficiente tiempo (al menos 2–4 semanas) y en condiciones comparables.

## Errores frecuentes
- Sacar conclusiones con muy pocos datos.
- Usar el promedio con datos muy sesgados (usar mediana y percentiles, ej. P90 del tiempo de cargue).
- Comparar semanas con volúmenes muy distintos sin normalizar (por caja o por hora).
