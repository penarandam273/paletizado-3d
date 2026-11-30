claves: tecnicas de inventario, técnicas de inventario, conteo, conteo ciclico, conteo cíclico, inventario general, inventario fisico, abc, fifo, fefo, lifo, peps, kardex, exactitud, eri, diferencias, ajuste, reconteo, conteo a ciegas, merma, faltante, sobrante, valoracion, costo promedio
# Biblioteca: Técnicas de inventario

## Tipos de conteo
1. **Inventario general (físico total)**: se cuenta todo, normalmente con la operación detenida. Una o dos veces al año.
2. **Conteo cíclico**: se cuenta una parte cada día o semana, sin parar la operación. Todo el CEDI se cubre en un ciclo.
   - Por clase ABC: A cada mes (o más), B cada trimestre, C cada semestre.
   - Por ubicación: todas las ubicaciones de un pasillo por día.
   - Por oportunidad: cuando la ubicación queda en cero o con muy poco (contar es fácil), o tras una novedad.
3. **Conteo a ciegas**: el contador no ve la cantidad del sistema (evita sesgo). Recomendado siempre.
4. **Conteo de control / auditoría**: una muestra recontada por otra persona para medir la calidad del conteo.

## Procedimiento de conteo (paso a paso)
1. Planear: qué se cuenta, quién, cuándo; congelar movimientos de esas ubicaciones o registrar la hora de corte.
2. Contar: ubicación por ubicación, escanear ubicación y producto, contar en unidad de manejo (cajas) y sueltos aparte.
3. Comparar con el sistema.
4. Reconteo por otra persona de toda diferencia que supere la tolerancia.
5. Investigar causa antes de ajustar (movimiento sin registrar, producto en otra ubicación, error de recibo o picking).
6. Ajustar con aprobación y documento.
7. Registrar causa raíz y acción para que no se repita.

## Exactitud de inventario (ERI)
- Por ubicación: ubicaciones sin diferencia ÷ ubicaciones contadas × 100.
- Por unidades: 1 − Σ|diferencias| ÷ Σ unidades del sistema.
- Con tolerancia: A ±0 %, B ±2 %, C ±5 % (ejemplo; la empresa define).
- Reportar los dos: el neto (sobrantes y faltantes se compensan) esconde problemas; el absoluto no.

## Métodos de rotación (salida)
- **FIFO / PEPS**: primero en entrar, primero en salir. Regla general.
- **FEFO**: primero en vencer, primero en salir. Obligatorio en alimentos, lácteos, medicamentos.
- **LIFO / UEPS**: último en entrar, primero en salir (por practicidad física en bloques, no recomendado con perecederos).
- Para cumplir FEFO: ubicar el lote más próximo a vencer al frente y registrar lote y vencimiento en el recibo.

## Valoración del inventario (contable)
- **Costo promedio ponderado**: el más usado en Colombia y en SAP (precio variable).
- **FIFO / PEPS**: el costo de lo que sale es el de lo más antiguo.
- **Precio estándar**: costo fijo, las diferencias van a variaciones.

## Clasificación ABC
- Por valor anual (costo × unidades): A ≈ 80 % del valor, B ≈ 15 %, C ≈ 5 %.
- **ABC/XYZ**: XYZ mide variabilidad (coeficiente de variación): X estable, Y variable, Z errático. AX: control fino y reposición automática; CZ: revisar si vale la pena tenerlo.

## Causas típicas de diferencias
| Causa | Prevención |
|---|---|
| Recibo mal contado | conferencia a ciegas y doble verificación de alto valor |
| Picking de artículo parecido | separar presentaciones similares, escanear siempre |
| Producto en ubicación equivocada | escanear ubicación al guardar |
| Averías no registradas | registrar la baja en el momento |
| Unidad de medida errada (caja vs. unidad) | revisar maestro y factor de conversión |
| Devoluciones sin ingresar | proceso de devolución con documento |
| Hurto | control de acceso, cámaras, jaula para alto valor |

## Kardex
Registro cronológico de entradas, salidas y saldo por artículo. Sirve para rastrear cuándo nació una diferencia.

## Indicadores
ERI, valor de ajustes ÷ valor de inventario, días de inventario, rotación (costo de ventas ÷ inventario promedio), inventario obsoleto o vencido, % ubicaciones contadas en el ciclo.
