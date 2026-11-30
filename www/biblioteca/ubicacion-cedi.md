claves: ubicacion, ubicación, ubicaciones, layout, distribucion del cedi, plano, zonas, codigo de ubicacion, código de ubicación, pasillo, modulo, módulo, nivel, posicion, posición, rack, piso, reserva, picking, muelle, flujo, cross docking, capacidad, señalizacion, etiqueta de ubicacion
# Biblioteca: Ubicaciones y layout del CEDI

## Zonas de un CEDI
1. **Muelles de recibo**: descargue, conferencia (auditoría) y etiquetado.
2. **Zona de cuarentena / novedades**: averías, faltantes, producto por devolver.
3. **Almacenamiento de reserva**: palets completos en estantería alta o piso (bloque).
4. **Zona de picking**: frentes donde el operador toma cajas (nivel bajo de la estantería).
5. **Zonas especiales**: frío (lácteos, congelado), temperado, fruver, químicos y aseo, alto valor (jaula).
6. **Consolidación y despacho**: palets armados esperando camión, por ruta o tienda.
7. **Cross-docking**: lo que entra y sale el mismo día sin almacenarse.
8. **Servicios**: carga de baterías, estibas vacías, residuos, oficinas.

## Tipos de flujo
- **En U**: recibo y despacho por el mismo lado. Comparte muelles, menos recorrido para cross-docking.
- **En I (pasante)**: recibo de un lado y despacho del otro. Flujo limpio, más recorrido.
- **En L**: recibo y despacho en lados contiguos.

## Código de ubicación (estructura)
Buena práctica: de lo general a lo particular, mismo largo siempre y legible en voz alta.
`ZONA/PASILLO – MÓDULO – NIVEL – POSICIÓN`
En el CEDI ATS R10: `PASILLO-MÓDULOxPOSICIÓN`, por ejemplo `05-004x1`, `LA52-001x2`, con subposición A/B si el hueco se divide (`05-004x1A`).
- Seco: pasillos 05 al 19. Lácteos: LA52–LA54. Temperado: TE62–TE63. Fruver: FV42. Congelado: CO31–CO32.
- Módulos 001 a 056 sin múltiplos de 3 y dos posiciones (x1, x2) por módulo.
- Recorrido: del módulo 001 al 056, de lado a lado (001x1, 001x2, 002x1…).

## Etiquetas y señalización
- Etiqueta de ubicación con código legible y código de barras; en niveles altos, etiqueta con flecha o código para lectura a distancia.
- Placa de carga visible en cada módulo de estantería.
- Demarcación de piso: pasillos peatonales, zonas de montacargas, áreas de staging.
- Colores por zona ayudan a no confundir (ej. azul frío, amarillo químicos).

## Capacidad del CEDI
- Posiciones útiles = posiciones totales − bloqueadas − dañadas.
- Ocupación sana: 80–90 %. Por encima de 90 % se pierde tiempo buscando espacio y se multiplican movimientos.
- Capacidad en palets = Σ posiciones × palets por posición. En picking: cajas por ubicación = (ancho ÷ ancho caja) × (fondo ÷ fondo caja) × (alto libre ÷ alto caja), redondeando hacia abajo.

## Reglas para decidir dónde va cada cosa
1. **Compatibilidad**: alimentos lejos de químicos; frío solo en su sección.
2. **Peso**: pesado en niveles bajos y al inicio de la ruta; liviano y frágil al final.
3. **Rotación**: lo que más se pide, más accesible (zona dorada) y sin congestionar un solo pasillo.
4. **Tamaño**: la caja debe caber con holgura (10–20 mm) y el frente debe cubrir al menos 1 día de demanda.
5. **Seguridad**: nunca superar la placa de carga; nada pesado arriba del hombro.
6. **Similares separados**: presentaciones parecidas no van juntas.

## Ubicación fija vs. dinámica
- **Fija**: cada artículo siempre en la misma ubicación de picking. Fácil de aprender, desperdicia espacio si el artículo se agota.
- **Dinámica (caótica)**: el sistema asigna la ubicación libre. Aprovecha espacio, exige sistema confiable (WMS) y lectura de códigos.
- Lo común: picking fijo + reserva dinámica.

## Verificación de ubicaciones (auditoría)
- Contar ubicaciones vacías que el sistema dice llenas y viceversa.
- Confirmar que el artículo físico coincide con el del sistema.
- Medir el hueco real y comparar con lo registrado.
- Registrar posiciones dañadas o bloqueadas para sacarlas del cálculo.
