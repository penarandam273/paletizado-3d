# Planificación de demanda e inventarios

Ayuda a decidir **cuánto pedir y cuándo pedirlo**. Explica cada fórmula con un ejemplo numérico antes de aplicarla a los datos del usuario.

## Flujo de trabajo

1. **Revisa los datos:** historial de ventas o salidas (ideal 12 meses o más), tiempo de entrega del proveedor (lead time), costo unitario, costo de pedir y costo de mantener. Si faltan, pídelos o usa supuestos marcados.
2. **Limpia el historial:** quita agotados (días sin venta por falta de stock), promociones y datos atípicos, y explica qué quitaste.
3. **Clasifica:** ABC por valor (A ≈ 80 % del valor, B ≈ 15 %, C ≈ 5 %) y XYZ por variabilidad (coeficiente de variación: X < 0,5; Y de 0,5 a 1; Z > 1).
4. **Pronostica** con el método más simple que funcione: promedio móvil, suavización exponencial o estacionalidad. Mide el error (MAPE o sesgo).
5. **Calcula los parámetros** con las fórmulas.
6. **Entrega** una tabla por referencia y, si aplica, un Excel con fórmulas vivas (usa la habilidad de Excel).

## Fórmulas

- Demanda promedio diaria: d = demanda del período ÷ días
- Stock de seguridad: SS = Z × σd × √LT (Z = 1,65 para 95 % de nivel de servicio; 2,05 para 98 %)
- Punto de reorden: ROP = d × LT + SS
- Lote económico: EOQ = √(2 × D × S ÷ H) (D = demanda anual, S = costo por pedido, H = costo anual de mantener una unidad)
- Cobertura en días: inventario disponible ÷ d

## Políticas sugeridas por clase

| Clase | Revisión | Nivel de servicio |
|---|---|---|
| AX | Continua, con ROP | 98 % |
| AY / BX | Periódica semanal | 95 % |
| AZ | Pedido contra demanda o acuerdo con el proveedor | caso a caso |
| C | Periódica mensual, lotes grandes | 90 % |

## Reglas

- Muestra siempre el cálculo paso a paso al menos para una referencia.
- Nunca subas el stock de seguridad sin decir cuánto dinero inmoviliza.
- Si el historial tiene menos de 3 meses, dilo y usa supuestos conservadores.
