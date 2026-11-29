# Armado de estibas en 3D en tiempo real: qué se investigó y por qué se mejoró la app actual

*Paletizado 3D · noviembre de 2026 · en español sencillo*

## La pregunta

Luis quería ver **cómo se arman los artículos en 1 o 2 estibas, caja por caja, en tiempo real o a pedido**, dentro de la misma APK y **sin que el celular se cuelgue**. THEMENDO había sugerido Godot, Unity, SketchUp y motores de *bin packing* (empaque en 3D) como Boxologic, py3dbp o 3DBinPacking. Se revisaron esas opciones y lo que dice la investigación sobre cómo acomodar cajas.

## 1. Motores de empaque (bin packing) que existen

| Motor | Qué hace | Lo que le falta para el CEDI |
|---|---|---|
| **Boxologic** ([github.com/exad/boxologic](https://github.com/exad/boxologic)) | Programas en C que buscan el mejor acomodo de cajas en un palet y lo muestran. | Es un programa aparte, en C. Su propio repositorio advierte que está en cambios grandes y sin garantías. El visor solo corre en Windows. No es para una app de celular. |
| **py3dbp** ([github.com/enzoruiz/3dbinpacking](https://github.com/enzoruiz/3dbinpacking)) | Librería de Python, basada en el trabajo de Erick Dube, que reparte cajas entre contenedores con un peso máximo. | Es Python, que no corre dentro de la APK. Solo limita el peso total: no dice nada de apoyo, ni de cuántas cajas aguanta encima cada una, ni de delicados. |
| **3d-bpp** ([github.com/wadaboa/3d-bpp](https://github.com/wadaboa/3d-bpp)) | Arma por **capas de altura parecida** y deja que las cajas se asienten para que ninguna quede sin apoyo. Sigue el modelo de Elhedhli, Gzara y Yildiz (2019) para **palets con cajas mezcladas**. | Usa programación matemática en Python, que es pesada para un celular. Su idea de capas sí sirve, y es la que se tomó. |
| **Puntos extremos** ([Crainic, Perboli y Tadei, 2008](https://cirrelt.ca/documentstravail/cirrelt-2007-41.pdf)) | Cada vez que se pone una caja, sus esquinas se proyectan sobre las paredes y las cajas vecinas, y esos puntos son los sitios candidatos para la siguiente. Aprovechan mejor los huecos que el método de las esquinas. | Los autores reportan que su heurística queda a **menos de 2 %** de los mejores métodos lentos y resuelve **en menos de un segundo**, frente a unos 1.000 segundos de esos métodos. |

**Conclusión:** ninguno de esos motores sirve tal cual, porque ninguno conoce las reglas del CEDI: peso que aguanta cada caja, delicados arriba, líquidos de pie, sacos planos y abajo, separar alimentos y no alimentos, y el orden de la ruta. Lo que sí sirve son **dos ideas**, y las dos se programaron dentro de la app, en JavaScript, sin internet:

1. **Capas** (como 3d-bpp y Boxologic): cuando un artículo tiene cajas suficientes, se llenan capas completas con el mejor patrón del motor de un solo artículo.
2. **Puntos extremos** (Crainic y otros): lo que sobra se pone caja por caja en el punto libre más bajo, con apoyo mínimo, sin pasar el peso que aguanta la caja de abajo y sin nada pesado encima de un delicado.

## 2. ¿Godot, Unity o la app actual con Three.js?

| | Godot / Unity | App actual (Three.js) |
|---|---|---|
| Qué habría que hacer | **Rehacer la app desde cero**: pantallas, toma de datos, Excel, nube, agente y pruebas. | **Agregar** lo nuevo. Lo que ya funciona no se toca. |
| Tamaño de la APK | En el foro de Godot, un usuario cuenta que con un proyecto de demostración muy básico la APK apenas baja de 20 MB ([foro de Godot](https://forum.godotengine.org/t/how-to-reduce-android-apk-size-reduce-startup-time-too/25779)). | La APK de Paletizado 3D pesa unos 5 MB. |
| Sin internet | Sí. | Sí: Three.js va dentro de la app (`www/vendor/three`). |
| 3D real con muchas cajas | Sí. | Sí: con `InstancedMesh`, todas las cajas de una estiba se dibujan en **una sola llamada** a la tarjeta gráfica, en vez de una por caja ([explicación](https://salivity.github.io/three.js/article/three-js-instancedmesh-how-to-reduce-draw-calls)). |

**Decisión:** mejorar la app actual. Así lo pidió Luis: *«no quiero que cambies el modelo de Three que ya utiliza sin conexión»*. El visor 3D de siempre (`visor.js`), Three.js y el motor de siempre **no se modificaron**. Lo nuevo va en archivos aparte.

## 3. Lo que se hizo

| Archivo nuevo | Para qué |
|---|---|
| `www/js/motor/armado.js` | Motor nuevo (capas + puntos extremos). Es una **opción**; el predeterminado sigue siendo el de siempre. |
| `www/js/motor/armado-comun.js` | Arma con el motor de siempre o con el nuevo, en el formato de la vista 3D, y lista las alertas. |
| `www/js/motor/trabajador.js` + `cliente.js` | El cálculo corre **aparte de la pantalla** (Web Worker): se ve el avance y se puede cancelar. Si el celular no tiene Workers, calcula por partes. |
| `www/js/armado3d.js` | Vista 3D liviana: `InstancedMesh`, sin sombras, dibuja solo cuando algo cambia y libera la memoria al salir. |
| `www/js/armar-pedido.js` | La tarjeta «Armar a pedido en 3D» en Calcular palet. |
| `www/js/motor/recorrido.js` | Pedidos de prueba, recorrido de picking y reubicación del pedido. |

Lo que puede hacer cualquier persona:
- **Elegir el pedido:** un pedido real, el pedido de la pantalla, uno escrito a mano o un **pedido de prueba**. El pedido de prueba sale al azar (5 a 200 cajas, por sección) o eligiendo los artículos uno por uno, siempre con artículos que ya tienen medidas y peso.
- **Armarlo en 1 o 2 estibas** y verlo **caja por caja**: avanzar, pausar, paso a paso, retroceder, cambiar la velocidad y colorear por artículo o por BASE/MEDIO/TOPE.
- **Tocar una caja** para ver su artículo, código, peso, medidas y nivel.
- **Revisar el panel** de cada estiba: altura, peso, % del volumen, centro de gravedad, cuántas cajas hay de BASE, MEDIO y TOPE, y alertas de sobrepeso, cajas sobre delicados o BASE arriba.
- **Ver el recorrido de picking** en un mapa de pasillos. Sigue el orden de la ruta del CEDI ATS R10: zona, pasillo, y luego 001x1, 001x2, 002x1… El recorrido avisa cuántas veces se recoge algo liviano antes que algo pesado.
- **Pedir la reubicación** de los pasillos que toca el pedido, con BASE al inicio y TOPE al final, y comparar **antes y después**:
  - estibas,
  - inversiones,
  - cajas con sobrepeso,
  - cajas sobre delicados,
  - BASE arriba,
  - % de estibas que se arman sin rearmar.
- **Llevarse el resultado:** descargar el plan de movimientos (CSV) y ver en 3D cómo queda después de reubicar.

## 4. Resultados medidos

Las pruebas de pantalla se hicieron en Chrome, tamaño celular 390×844, con la **CPU 4 veces más lenta** para simular un celular de gama media.

| Medida | Resultado |
|---|---|
| Pedido de 524 cajas: calcular y abrir la vista | 0,5 a 0,9 s |
| Cuadros por segundo armando 524 cajas a 60 cajas/s | 27 a 35 |
| Cuadros por segundo girando con el dedo | 61 |
| Tarea más larga de la pantalla mientras calcula | 87 a 126 ms (sin congelarse) |
| Sin internet | Todo funciona: las peticiones externas se cortaron |
| Pruebas de pantalla | 33 de 33 (incluye que el agente use el mismo generador y el mismo recorrido) |
| Pruebas del motor (`npm test`) | 80 de 80, incluidos los casos 1 a 11 del CEDI |

Con los artículos de prueba del CEDI, armando en orden de la ruta en 2 estibas, la reubicación propuesta da esto:

| | Seco no alimentos | Seco alimentos |
|---|---|---|
| Inversiones | 15 → 0 | 29 → 0 |
| Cajas con sobrepeso | 9 → 0 | 12 → 0 |
| Cajas sobre delicados | 13 → 0 | 13 → 0 |
| Estibas sin rearmar | 0 % → 100 % | 0 % → 100 % |

En 60 pedidos de prueba al azar de 80 cajas, la reubicación **nunca empeoró** una cifra. En algunos sale una estiba más, y es **porque ya no se aplastan cajas**: antes se apilaba lo pesado sobre delicados. La app lo explica en la misma tabla.

## 5. Límites honestos

- El armado es una **guía**: la decisión y el cambio en el WPMS los hace el CEDI con su supervisor.
- La reubicación se propone **dentro de cada pasillo**, como pide el procedimiento. No mezcla secciones.
- Con pocos artículos medidos, los pedidos de prueba tienen pocas líneas. La app lo avisa.
