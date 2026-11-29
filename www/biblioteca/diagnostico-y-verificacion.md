# Diagnóstico y verificación de artículos y posiciones

Cualquier persona del equipo puede pedirle al agente: «diagnostica cada artículo y posición del pasillo 07», «verifica la posición 05-004x1», «¿qué datos están mal en Lácteos?». El agente revisa con las funciones de la app (no inventa) y funciona sin internet.

## Qué revisa en cada posición
- **Sin revisar**: no tiene datos. Ir y tomarlos, o marcarla VACÍA.
- **Datos a medias**: falta artículo, código, largo A, ancho B, alto H, peso, empaque, líquido o delicado. El motor no usa artículos incompletos.
- **Peso 0 o fuera de lo normal** (más de 80 kg por caja): pesar 3 cajas y promediar.
- **Unidad equivocada**: medidas menores de 60 mm o mayores de 2 m, o un peso que no cuadra con el tamaño (más de 2.200 kg/m³ o menos de 12 kg/m³). Casi siempre son cm escritos como mm, o gramos como kilos.
- **Medidas al revés**: el largo A es el lado mayor de la base; el ancho B, el menor.
- **No cabe en el hueco**: la caja (girando en planta) es más grande que el ancho, fondo o alto libre medidos.
- **Pesa más de lo que aguanta el nivel**: una caja más pesada que el PESO_MAX del nivel → al piso o a un nivel bajo.
- **Bulto sin marcar**: arroz, azúcar, harina, sal, concentrado o «x 25 kg» marcado como CAJA. Los bultos van planos y hacia la base.
- **Líquido sin marcar**: aceite, agua, gaseosa, leche, cloro, limpiadores, bebidas o «ml / litros». Los líquidos van de pie y nunca sobre un delicado.
- **Delicado sin marcar**: huevos, vidrio, galletas, papas, snacks, ponqués. Van arriba y sin peso encima.

## Qué revisa entre artículos
- **Mismo código con datos distintos** en dos posiciones: una toma está mal o el código está mal escrito.
- **Mismo nombre con varios códigos**: un código mal digitado; los pedidos no lo encuentran.
- **Líquido sobre delicado en la ruta**: en un pasillo, si el delicado se recoge antes que un líquido, el líquido queda encima. Se corrige con la reubicación (líquidos al inicio, delicados al final).

## Cómo verificar en piso
1. Confirmar la etiqueta de la ubicación y el código del artículo.
2. Medir 3 cajas en milímetros (largo A, ancho B, alto H) y anotar el valor MAYOR: las cajas se abomban.
3. Pesar 3 cajas en la báscula y anotar el promedio en kg.
4. Revisar flechas «este lado arriba», si es líquido, delicado o bulto, y cuántas cajas trae encima el palet del proveedor.
5. Si hay dudas de espacio, medir el hueco: ancho, fondo y alto libre.
6. Corregir en «Tomar datos» y marcar la posición como **verificada** (o **con hallazgos**) desde el agente. La marca queda en el celular y, con señal, la ven todos.
7. El informe sale en Excel (hoja VERIFICACION) con qué pasa, por qué importa y cómo corregir.

## Gravedad
- 🔴 **Alta**: cambia el cálculo o es un riesgo (peso 0, unidad mal, no cabe, código con datos distintos, líquido sobre delicado).
- 🟠 **Media**: dato faltante o marca dudosa (bulto, líquido o delicado sin marcar, sin revisar).
- 🟡 **Baja**: detalle (medidas al revés, código en dos ubicaciones).

## Pedidos de prueba, recorrido y reubicación
- «Crea un pedido de prueba de 80 cajas de Seco y ármalo en 2 estibas»: el agente toma solo artículos ya medidos, mezcla BASE, MEDIO y TOPE, lo guarda en «Pedidos» como PRUEBA-… y lo arma con los datos reales (peso, bulto, volumen, líquido, delicado).
- «Muéstrame el recorrido»: lista las paradas en el orden de la ruta del CEDI (por sección y secuencia, lado a lado x1/x2) y cuenta las inversiones (algo pesado que se recoge después de algo liviano).
- «Propón la reubicación del pasillo X»: mueve lo pesado al inicio y lo liviano o delicado al final para que la ruta arme bien el palet. La aprobación es del supervisor y el cambio en el WPMS lo hace el CEDI.
