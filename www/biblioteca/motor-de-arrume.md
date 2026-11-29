# Motor de arrume de palets (conformación de estibas)

Este es el "cerebro" de la APK de conformación de palets en 3D. Recibe los datos del artículo y del palet y devuelve la posición exacta (x, y, z) de cada caja, capa por capa, más las métricas y advertencias. No dibuja nada: el visor 3D (skill `paletizado-app-3d-apk`) solo pinta lo que este motor entrega.

## Reglas de oro
1. Todas las medidas en **milímetros enteros** y pesos en **kg** (evita errores de coma flotante).
2. **Nunca inventar límites.** Si falta peso, resistencia, altura máxima o carga del palet, el motor devuelve `datosFaltantes` y no calcula a ciegas.
3. Determinista: mismos datos → mismo resultado.
4. Código puro TypeScript en `src/motor/`, sin DOM, ejecutado en un Web Worker con tiempo límite (≈2 s en celular) devolviendo la mejor solución encontrada.
5. Cada cambio del motor debe pasar los casos de prueba de la skill `paletizado-datos-y-pruebas`.

## 1. Contrato de datos
Origen de coordenadas: esquina de la cara superior del palet. x = a lo largo del `largo`, y = a lo largo del `ancho`, z = hacia arriba.

```ts
export interface Articulo {
  sku: string; descripcion: string; ean?: string;
  largo: number; ancho: number; alto: number;   // mm, caja de despacho
  peso: number;                                 // kg por caja
  esteLadoArriba: boolean;     // true = el alto siempre vertical (solo gira 90° en planta)
  verticalesPermitidas?: ('alto'|'largo'|'ancho')[]; // si se puede acostar la caja
  cargaMaxEncima?: number;     // kg que soporta encima (compresión)
  maxCajasEncima?: number;     // alternativa práctica si no se conoce el kg
  fragil: boolean;             // va arriba, nada pesado encima
  familia?: string;            // 'quimico' | 'alimento' | 'liquido' | ...
  incompatibleCon?: string[];  // familias que no comparten palet
  secuencia?: number;          // orden de descargue/planograma (mayor = más arriba)
}

export interface Palet {
  id: string; nombre: string;
  largo: number; ancho: number; altoBase: number; tara: number; // tara en kg
  cargaMax: number;          // kg de producto permitidos
  alturaMaxTotal: number;    // mm incluida la base (regla CEDI / rack / vehículo)
  voladizoMax: number;       // mm por lado; 0 = sin voladizo
  holgura?: number;          // mm de juego entre cajas (0–5)
}

export interface Reglas {
  soporteMinimo: number;      // 0.8 = 80 % de la base apoyada
  desviacionCGMax: number;    // 0.10 = CG a máx. 10 % del centro en L y W
  pesadoAbajo: boolean;
  patron: 'columna' | 'entrelazado' | 'auto';
  permitirCapasMixtas: boolean;
}

export interface Colocacion {
  sku: string; x: number; y: number; z: number; // esquina inferior
  dx: number; dy: number; dz: number;           // medidas ya orientadas
  capa: number; orden: number;                   // orden de armado
}

export interface ResultadoPalet {
  palet: Palet; colocaciones: Colocacion[];
  cajasPorCapa: number[]; capas: number; totalCajas: number;
  alturaTotal: number; pesoTotal: number;        // pesoTotal incluye tara
  usoArea: number; usoVolumen: number;           // 0..1
  cg: { x: number; y: number; z: number };
  limitante: 'altura' | 'peso' | 'compresion' | 'cantidad';
  advertencias: string[]; datosFaltantes: string[];
}
```

### Palets predefinidos (editables por el usuario)
| Nombre | Largo × Ancho (mm) | Uso |
|---|---|---|
| Estándar Colombia / ISO | 1200 × 1000 | el más usado en Colombia |
| Europeo EUR/EPAL | 1200 × 800 | exportación Europa |
| Americano GMA | 1219 × 1016 | Norteamérica |
| Asiático | 1100 × 1100 | Asia |
Alto de base típico ≈ 150 mm. Tara, carga máxima y altura máxima: SIEMPRE las define el CEDI.

## 2. Monorreferencia (un solo SKU) — MPLP

### Paso A · Orientaciones verticales
Si `esteLadoArriba` → solo `alto` vertical. Si no, probar cada dimensión de `verticalesPermitidas` como altura `h` y las otras dos como huella (l, w). Calcular todo el proceso para cada opción y quedarse con la mejor según el objetivo (más cajas → menor altura → mejor estabilidad).

### Paso B · Mejor capa 2D (cajas l × w en palet L × W)
Usar L' = L + 2·voladizoMax y W' = W + 2·voladizoMax; sumar `holgura` a l y w.

1. **Un bloque**: `max(⌊L/l⌋·⌊W/w⌋, ⌊L/w⌋·⌊W/l⌋)`.
2. **Cota superior**: `⌊(L·W)/(l·w)⌋`. Si una solución alcanza la cota, parar: es óptima.
3. **DP guillotina sobre puntos raster** (base obligatoria):
```ts
// puntos raster: valores a·l + b·w ≤ D (a,b ≥ 0)
function raster(D: number, l: number, w: number): number[] { /* generar y ordenar */ }
const memo = new Map<string, Sol>();
function mejor(X: number, Y: number): Sol {
  // Sol = { n, plan } donde plan permite reconstruir las posiciones
  let best = unBloque(X, Y);
  for (const x of raster(X, l, w)) if (x > 0 && x <= X / 2) {
    const s = mejor(x, Y).n + mejor(X - x, Y).n;   // corte vertical
    if (s > best.n) best = corteV(x, ...);
  }
  for (const y of raster(Y, l, w)) if (y > 0 && y <= Y / 2) {
    const s = mejor(X, y).n + mejor(X, Y - y).n;   // corte horizontal
    if (s > best.n) best = corteH(y, ...);
  }
  return memorizar(X, Y, best);
}
```
   Reconstruir posiciones recorriendo el plan (cada hoja es un bloque de cajas con una orientación).
4. **Mejora opcional (no guillotina)**: heurística recursiva de 5 bloques (Morabito & Morales, 1998) y enfoque L (Lins, Lins & Morabito, 2003; Birgin, Lobato & Morabito, 2010). Solo implementarla cuando la DP no llegue a la cota en casos reales.

Caso que la DP debe resolver: palet 1200×1000, caja 400×300 → 10 cajas/capa (franja 1200×600 con 3×2 cajas + franja 1200×400 con 4 cajas giradas) = 100 % de área.

### Paso C · Número de capas y limitante
```
capasAltura     = ⌊(alturaMaxTotal − altoBase) / h⌋
cajasPorPeso    = ⌊cargaMax / peso⌋
capasCompresion = cargaMaxEncima ? ⌊cargaMaxEncima / peso⌋ + 1
                 : maxCajasEncima ? maxCajasEncima + 1 : ∞
capas = min(capasAltura, capasCompresion, ⌈cajasPorPeso / n⌉)
total = min(capas·n, cajasPorPeso, cantidadPedida?)
```
`limitante` = la restricción que dio el mínimo. Si la última capa queda incompleta: llenarla desde una esquina siguiendo dos bordes (o simétrica respecto al centro si hay muchas cajas) y añadir la advertencia "capa superior incompleta".

### Paso D · Patrón entre capas
- **Columna**: la misma capa repetida; máxima resistencia a compresión. Usar si la compresión es el limitante o las cajas son débiles.
- **Entrelazado**: alternar la capa A con una variante A' del mismo número de cajas (espejo, rotada 180°, o la siguiente mejor distribución de la DP) para que las juntas verticales no coincidan. Medir `traslape = % del área de cada caja apoyada sobre 2 o más cajas`.
- **Auto**: entrelazado si no hay riesgo de compresión y la capa lo permite sin perder cajas; si no, columna.

## 3. Multirreferencia (varios SKU) — DPLP
Es NP-difícil: usar heurística por capas, que es como se arma en piso.
1. Separar artículos incompatibles (`familia` / `incompatibleCon`) en palets distintos.
2. Para cada SKU calcular su capa óptima (Paso B). Si la cantidad alcanza, formar **capas completas homogéneas**.
3. Ordenar las capas de abajo hacia arriba: frágiles al final; si `pesadoAbajo`, por peso por m² descendente; respetar `secuencia` cuando exista.
4. Remanentes → **capas mixtas** con heurística de puntos extremos:
   - Orden de cajas: no frágiles primero, peso desc, área de base desc.
   - Para cada caja, probar cada punto candidato y orientación válida; aceptar solo si: cabe en el palet (con voladizo), no choca, soporte ≥ `soporteMinimo`, compresión de las cajas de abajo OK, altura y peso OK.
   - Elegir el candidato con menor z, luego menor y, luego menor x; actualizar puntos extremos.
5. Si una caja no cabe → abrir un nuevo palet (resultado = lista de `ResultadoPalet`).
6. Validación final (sección 4) y cálculo de métricas.
7. Mejora opcional: búsqueda local / GRASP / genético sobre el orden de las cajas, con el mismo validador.

Puntaje para comparar soluciones: `+ volumen ocupado − 2·desviación CG − 0.5·irregularidad de la cara superior − 10·palets extra`.

## 4. Validador (se usa siempre, mono y multi)
- **Soporte**: área de la base de la caja que descansa sobre caras superiores a la misma z (o el palet) ÷ área de la base ≥ `soporteMinimo`.
- **Compresión**: recorrer de arriba hacia abajo; el peso de cada caja más lo que carga se reparte a las de abajo en proporción al área de contacto; cada caja acumulada ≤ `cargaMaxEncima`.
- **Frágil**: nada con peso > 0 encima de una caja `fragil` salido de otra familia, salvo que `cargaMaxEncima` lo permita.
- **Centro de gravedad**: `cg = Σ(mᵢ·cᵢ)/Σmᵢ` (incluye la tara en el centro de la base). Advertir si |cg.x − L/2|/L o |cg.y − W/2|/W > `desviacionCGMax`.
- **Límites**: alturaTotal ≤ alturaMaxTotal; peso producto ≤ cargaMax; voladizo ≤ voladizoMax.

## 5. Métricas de salida
Cajas por capa, capas, total de cajas, altura total, peso total (con tara), % uso de área por capa, % cubicaje (volumen cajas ÷ L·W·(alturaMax−base)), CG, limitante y advertencias. Mostrar también el formato de bodega **TI × HI** (cajas por capa × capas).

## 6. Referencias
- Morabito & Morales (1998), procedimiento recursivo para MPLP — J. Oper. Res. Soc.
- Lins, Lins & Morabito (2003), enfoque L — J. Oper. Res. Soc.
- Birgin, Lobato & Morabito (2010), partición recursiva (5 bloques + L).
- Dell'Amico & Magnani (2021), DPLP real por capas con estabilidad y compresión — MCA 26(3):53.
- Yildiz, B. C., tesis "Models and Solution Methods for the Pallet Loading Problem" (U. Waterloo): soporte vertical, carga, secuencia y peso.
