// Conocimiento de THEMENDO para el agente de Paletizado 3D (funciona sin internet).
// Viene de las habilidades de Luis (motor de arrume, datos y pruebas, reubicación, cadena de suministro,
// inventarios, distribución, Excel, mejora continua) y de la biblioteca del agente de Recibo.
// Mismo formato que biblioteca.js: { tema, titulo, claves (minúscula, sin tildes), texto: párrafos }.
// La versión larga (documentos completos) está en www/biblioteca/*.md y se guarda en Google Drive.

export const BIBLIOTECA_THEMENDO = [
  // ───────────── Diagnóstico y verificación ─────────────
  { tema: 'Verificación', titulo: 'Cómo verificar una posición en piso', claves: ['verificar', 'verificacion', 'verificada', 'como verifico', 'revisar en piso', 'medir 3 cajas', 'pesar 3 cajas'], texto: [
    '1) Confirma la etiqueta de la ubicación y el código del artículo. 2) Mide 3 cajas en milímetros (largo A = lado mayor, ancho B, alto H) y anota el valor mayor, porque las cajas se abomban. 3) Pesa 3 cajas y anota el promedio en kg.',
    '4) Revisa flechas «este lado arriba» y marca si es líquido, delicado o bulto. 5) Si hay duda de espacio, mide el hueco (ancho, fondo y alto libre). 6) Corrige en «Tomar datos» y pídeme «verifica la posición 05-004x1» para marcarla como verificada.'] },
  { tema: 'Verificación', titulo: 'Errores comunes al tomar datos', claves: ['errores', 'datos malos', 'datos raros', 'peso 0', 'unidad', 'centimetros', 'gramos', 'medidas al reves', 'no cabe', 'bulto sin marcar'], texto: [
    'Peso 0 o mayor de 80 kg; medidas en cm escritas como mm (o al revés); un peso que no cuadra con el tamaño; ancho mayor que el largo; una caja más grande que su hueco.',
    'Bultos (arroz, azúcar, harina, concentrado) marcados como CAJA; líquidos (aceite, agua, cloro, bebidas) sin marcar; delicados (huevos, vidrio, galletas, snacks) sin marcar; un mismo código con medidas distintas en dos posiciones.',
    'Pídeme «diagnostica cada artículo y posición» y te digo cuáles corregir primero, por qué y cómo.'] },
  { tema: 'Pedidos', titulo: 'Pedidos de prueba, recorrido y reubicación', claves: ['pedido de prueba', 'pedido aleatorio', 'recorrido', 'ruta de picking', 'orden de picking', 'inversiones'], texto: [
    'Pídeme «crea un pedido de prueba de 80 cajas de Seco y ármalo en 2 estibas»: uso solo artículos ya medidos, mezclo BASE, MEDIO y TOPE, lo guardo en «Pedidos» como PRUEBA-… y lo armo con peso, bulto, volumen, líquido y delicado reales.',
    '«Muéstrame el recorrido» lista las paradas en el orden de la ruta y cuenta las inversiones (algo pesado que se recoge después de algo liviano). Si hay muchas, «propón la reubicación del pasillo X».'] },
  // ───────────── Motor de arrume ─────────────
  { tema: 'Motor', titulo: 'Cómo calcula un palet de un solo artículo (paso a paso)', claves: ['monorreferencia', 'un solo sku', 'paso a paso', 'capa 2d', 'orientacion', 'limitante', 'como calcula'], texto: [
    'A · Orientaciones: si la caja tiene "este lado arriba", el alto siempre queda vertical y solo gira en planta; si no, prueba las 3 orientaciones.',
    'B · Mejor capa: busca el patrón que mete más cajas en el palet (un bloque, dos bloques o más), sin pasarse del voladizo permitido.',
    'C · Número de capas: el menor entre altura disponible ÷ alto de caja, peso disponible ÷ peso de capa y cajas que aguanta encima + 1. El que corta se llama "limitante" (altura, peso o compresión).',
    'D · Patrón entre capas: columna (más resistente a la compresión) o trabado (más estable). Si la última capa no se llena, queda incompleta y se dice.'] },
  { tema: 'Motor', titulo: 'Palet con varios artículos (multirreferencia)', claves: ['multirreferencia', 'varios articulos', 'mixto', 'varios sku', 'mezcla'], texto: [
    'Orden de armado: primero lo pesado y resistente (BASE), luego MEDIO y arriba lo liviano o delicado (TOPE). Los líquidos siempre de pie y nunca encima de un delicado; los bultos hacia la base.',
    'Cada caja busca el punto más bajo y más atrás donde quepa con soporte suficiente debajo. Artículos incompatibles (alimentos y no alimentos, zonas frías) van en palets separados.'] },
  { tema: 'Motor', titulo: 'Validador: soporte, choques y centro de gravedad', claves: ['validador', 'soporte', 'centro de gravedad', 'cg', 'choque', 'flotando', 'voladizo'], texto: [
    'Todo resultado pasa por el validador: ninguna caja se cruza con otra, ninguna queda flotando (soporte mínimo debajo, por defecto 75 % del área), el centro de gravedad queda dentro del límite y no hay voladizo si el CEDI no lo permite.',
    'Si algo no cumple, el palet se marca con aviso (por ejemplo "CG fuera" o "sobrecarga sobre delicado") en vez de esconderlo.'] },
  { tema: 'Motor', titulo: 'Tareas de 1 o 2 estibas a la vez', claves: ['2 estibas', 'dos estibas', 'una estiba', '1 estiba', 'reparto', 'estibas por tarea'], texto: [
    'El operador puede armar 2 estibas al mismo tiempo mientras recorre. La app reparte cada caja a la estiba 1 o 2 para que las dos queden con base pesada y alturas parecidas, en vez de llenar una y luego la otra.',
    'Pídele al agente: "arma el pedido 123 en 2 estibas" y compara con 1 estiba (cajas mal puestas, alturas, peso).'] },
  { tema: 'Motor', titulo: 'Datos faltantes: el motor no supone', claves: ['dato faltante', 'falta peso', 'sin peso', 'suponer', 'no calcula'], texto: [
    'Si a un artículo le falta un dato obligatorio (medidas o peso), el motor no lo inventa: lo marca como "dato faltante" y no lo usa en el cálculo con esa restricción. Primero se completa la posición en "Tomar datos".'] },

  // ───────────── Reubicación ─────────────
  { tema: 'Reubicar', titulo: 'Tareas divididas por pasillo y por cantidad de cajas', claves: ['tarea dividida', 'tareas divididas', 'corte de tarea', 'mitad de pasillo', 'frente pesado'], texto: [
    'En el CEDI la tarea se corta por pasillo y, si hay muchas cajas, por cantidad (5 a 200). Por eso cada pasillo es un bloque: BASE al inicio, MEDIO en el centro y TOPE al final, para que cualquier tarea arranque con base firme.',
    'Frente pesado: los BASE de más rotación van en el primer tercio del pasillo. Solo se repite BASE → MEDIO → TOPE a mitad de pasillo si el histórico muestra muchas tareas que empiezan ahí.'] },
  { tema: 'Reubicar', titulo: 'Simulación antes y después', claves: ['antes y despues', 'simulacion', 'comparar escenario', 'indicadores reubicacion', 'inversiones'], texto: [
    'Con pedidos reales, la app arma cada pedido en el orden de la ruta con la ubicación actual y con la propuesta, y compara: % de palets sin rearme, inversiones (algo liviano debajo de algo pesado), delicados con sobrecarga (meta 0), centro de gravedad, palets por pedido y recorrido.',
    'Si la propuesta no mejora estos números, no se lleva al supervisor.'] },
  { tema: 'Reubicar', titulo: 'Cadenas de movimientos y ubicación temporal', claves: ['cadena', 'ciclo', 'ubicacion temporal', 'orden de movimientos', 'plan de movimientos'], texto: [
    'A veces los movimientos forman una cadena cerrada (A va donde B, B donde C y C donde A). Para hacerlos hace falta una ubicación temporal libre: se lleva uno ahí, se mueven los demás y se cierra.',
    'El plan se agrupa por pasillo, empieza por el piloto y se programa en horas de baja operación. Después de mover se re-etiqueta y se mide otra vez a las 2 y 4 semanas.'] },
  { tema: 'Reubicar', titulo: 'Cada cuánto revisar la reubicación', claves: ['mantenimiento', 'trimestral', 'temporada', 'articulo nuevo', 'recalcular'], texto: [
    'Se recalcula cuando entran artículos nuevos o cambia la temporada; un artículo nuevo se ubica en el tramo de su clase sin mover todo. Revisión completa sugerida: cada trimestre.'] },
  { tema: 'Reubicar', titulo: 'Levantamiento en piso: empezar por un piloto', claves: ['piloto', 'levantamiento', 'primer pasillo', 'empezar'], texto: [
    'Levanta primero un pasillo completo y haz con él toda la propuesta y la prueba con pedidos. Así se corrigen errores de medición y del proceso antes de medir todo el CEDI.'] },

  // ───────────── Datos y pruebas ─────────────
  { tema: 'Datos', titulo: 'Ficha mínima del artículo', claves: ['ficha', 'datos minimos', 'que datos', 'bct', 'ect', 'cajas encima', 'resistencia'], texto: [
    'Obligatorios: código, descripción, largo × ancho × alto en mm (mide 3 cajas y usa la mayor), peso (pesa 3 y promedia), este lado arriba, frágil/delicado, familia, empaque (caja o bulto) y líquido.',
    'Recomendados: cuántas cajas aguanta encima (como llega del proveedor) y el TI × HI del proveedor, que sirve para validar el cálculo. La carga máxima encima en kg sale de la ficha técnica del cartón (pruebas BCT/ECT).'] },
  { tema: 'Datos', titulo: 'Reglas del CEDI que se confirman, no se inventan', claves: ['reglas del cedi', 'confirmar', 'altura maxima', 'peso maximo', 'segregacion'], texto: [
    'Antes de calcular en serio se confirman con el CEDI: altura máxima del palet (rack, puerta del camión, norma interna), peso máximo y capacidad del montacargas, voladizo permitido (normalmente 0), qué familias no se mezclan, si se filma o flejea y si hay secuencia de descargue en tienda.',
    'Mientras no estén confirmados, la app avisa que usa valores de ejemplo.'] },
  { tema: 'Datos', titulo: 'Prueba en piso: tolerancias', claves: ['prueba en piso', 'tolerancia', 'cronometrar', 'validar en piso'], texto: [
    'Arma físicamente 3 palets con el instructivo de la app, cronometra, mide la altura real y pesa el palet terminado. Tolerancia sugerida: ±3 % en peso y ±20 mm en altura.',
    'Cada problema que salga (cajas que se ladean, capa superior inestable) se convierte en un caso de prueba nuevo del motor.'] },

  // ───────────── Cadena de suministro ─────────────
  { tema: 'Cadena de suministro', titulo: 'Modelo SCOR: dónde está el problema', claves: ['scor', 'cadena de suministro', 'planear', 'abastecer', 'entregar', 'devolver'], texto: [
    'Todo problema logístico cae en una etapa: Planear, Abastecer, Producir/Almacenar, Entregar, Devolver o Habilitar (personas, datos y sistemas). Ubicarlo ayuda a saber a quién y qué medir.',
    'Método: ubicar la etapa → pedir datos mínimos (volumen, tiempos, costos, capacidad) → medir 2 o 3 indicadores → mejoras rápidas, de proceso y estructurales → siguiente paso concreto con responsable y fecha.'] },
  { tema: 'Cadena de suministro', titulo: 'OTIF, fill rate y exactitud de inventario', claves: ['otif', 'fill rate', 'exactitud de inventario', 'nivel de servicio', 'pedido perfecto'], texto: [
    'OTIF = pedidos a tiempo y completos ÷ total × 100. Fill rate = unidades despachadas ÷ unidades pedidas × 100.',
    'Exactitud de inventario = ubicaciones sin diferencia ÷ ubicaciones contadas × 100. Productividad de alistamiento = líneas o cajas alistadas ÷ hora-hombre.'] },
  { tema: 'Cadena de suministro', titulo: 'Rotación y días de inventario', claves: ['rotacion', 'dias de inventario', 'cobertura', 'inventario promedio'], texto: [
    'Rotación = costo de ventas ÷ inventario promedio. Días de inventario = 365 ÷ rotación. Cobertura en días = inventario disponible ÷ demanda diaria.',
    'Ejemplo: si vendes 1.200.000 al año a costo y tienes 100.000 en promedio, la rotación es 12 y el inventario dura unos 30 días.'] },

  // ───────────── Inventarios ─────────────
  { tema: 'Inventarios', titulo: 'Stock de seguridad y punto de reorden', claves: ['stock de seguridad', 'punto de reorden', 'reorden', 'rop', 'cuando pedir', 'lead time', 'reabastecer', 'reposicion'], texto: [
    'Stock de seguridad: SS = Z × σd × √LT (Z = 1,65 para 95 % de nivel de servicio; 2,05 para 98 %).',
    'Punto de reorden: ROP = demanda diaria × lead time + SS. Ejemplo: 40 cajas/día, 5 días de entrega y SS de 60 → se pide cuando queden 260 cajas.',
    'Nunca subas el stock de seguridad sin decir cuánto dinero inmoviliza.'] },
  { tema: 'Inventarios', titulo: 'Lote económico (EOQ)', claves: ['eoq', 'lote economico', 'cuanto pedir', 'costo de pedir', 'costo de mantener'], texto: [
    'EOQ = √(2 × D × S ÷ H): D = demanda anual, S = costo de hacer un pedido, H = costo anual de mantener una unidad.',
    'Ejemplo: D = 12.000, S = 50.000 y H = 2.000 → √(2 × 12.000 × 50.000 ÷ 2.000) ≈ 775 unidades por pedido.'] },
  { tema: 'Inventarios', titulo: 'Clasificación ABC + XYZ y políticas', claves: ['xyz', 'abc xyz', 'variabilidad', 'politica de inventario', 'coeficiente de variacion'], texto: [
    'ABC por valor (A ≈ 80 % del valor, B ≈ 15 %, C ≈ 5 %) y XYZ por variabilidad de la demanda (coeficiente de variación: X < 0,5; Y de 0,5 a 1; Z > 1).',
    'Políticas sugeridas: AX revisión continua con punto de reorden y 98 % de servicio; AY/BX revisión semanal y 95 %; AZ caso a caso; C revisión mensual, lotes grandes y 90 %.'] },
  { tema: 'Inventarios', titulo: 'Pronóstico simple y su error', claves: ['pronostico', 'promedio movil', 'suavizacion', 'mape', 'demanda'], texto: [
    'Usa el método más simple que funcione: promedio móvil, suavización exponencial o estacionalidad. Antes, limpia el historial (agotados, promociones, datos atípicos).',
    'Mide el error con MAPE (error porcentual promedio) o el sesgo. Con menos de 3 meses de historial, usa supuestos conservadores y dilo.'] },

  // ───────────── Distribución ─────────────
  { tema: 'Distribución', titulo: 'Programar entregas', claves: ['programar entregas', 'ventana horaria', 'asignar vehiculo', 'despacho', 'corte de pedidos'], texto: [
    'Por cada pedido: qué, para quién, cuándo (ventana), cuánto pesa y ocupa, en qué vehículo y con qué cuidado.',
    'Pasos: corte de pedidos → priorizar (hora fija, perecederos, clientes clave) → asignar vehículo por peso y volumen → horarios hacia atrás desde la entrega con colchón → confirmar. La ventana del cliente manda sobre la ocupación del vehículo.'] },
  { tema: 'Distribución', titulo: 'Elegir ruta con matriz ponderada', claves: ['ruta', 'matriz ponderada', 'elegir ruta', 'seleccion de ruta', 'decidir'], texto: [
    'Criterios: distancia, tiempo real con tráfico, costo total (combustible, peajes, horas del conductor) y condiciones de entrega. Pesos que sumen 100 %, calificación de 1 a 5 y suma de productos.',
    'La ruta más corta no siempre gana. La misma matriz sirve para elegir proveedores o distribuciones de bodega.'] },
  { tema: 'Distribución', titulo: 'Documentos del transporte en Colombia', claves: ['remesa', 'manifiesto', 'rndc', 'documentos transporte', 'factura electronica', 'cumplido'], texto: [
    'Internos: orden de despacho y lista de empaque. Comercial: factura electrónica (DIAN). Transporte: remesa terrestre de carga y manifiesto electrónico de carga registrados en el RNDC, y el cumplido o prueba de entrega.',
    'Las normas cambian seguido: verifica la versión vigente en la página del Ministerio de Transporte antes de citarla. Chequeo: cantidades contra factura, misma placa en todos los documentos, dirección completa, peso y valor correctos.'] },
  { tema: 'Distribución', titulo: 'Seguimiento y trazabilidad', claves: ['seguimiento', 'trazabilidad', 'rastreo', 'lote', 'gps'], texto: [
    'Seguimiento = dónde va el pedido ahora (GPS, estados, avisos). Trazabilidad = por dónde pasó (código de barras o QR, lote, registros con fecha y hora). Las fallas se analizan por causa con Pareto.'] },

  // ───────────── Mejora continua ─────────────
  { tema: 'Mejora continua', titulo: 'Encontrar la causa raíz (5 porqués e Ishikawa)', claves: ['causa raiz', '5 porques', 'cinco porques', 'ishikawa', 'espina de pescado'], texto: [
    '5 porqués: pregunta "¿por qué?" hasta llegar a algo que se pueda corregir (no a una persona).',
    'Ishikawa: revisa método, personas, materiales, medición, entorno y sistema. Escribe cada causa con un dato que la respalde.'] },
  { tema: 'Mejora continua', titulo: 'Priorizar con la matriz impacto/esfuerzo', claves: ['impacto esfuerzo', 'priorizar', 'quick win', 'propuesta de mejora', 'plan de mejora'], texto: [
    'Cada propuesta: situación actual con dato, causa raíz, propuesta, impacto esperado (minutos, cajas o pesos), esfuerzo (bajo, medio, alto), responsable, indicador con meta y plazo.',
    'Empieza por alto impacto y bajo esfuerzo. Redacta con datos y sin culpar a personas.'] },
  { tema: 'Mejora continua', titulo: 'Lean y 5S en el muelle', claves: ['lean', '5s', 'desperdicio', 'muelle', 'espera', 'trabajo estandar'], texto: [
    'Lean busca quitar esperas, transportes y reprocesos: haz un mapa del flujo con tiempos y ataca el paso más lento.',
    '5S: clasificar, ordenar, limpiar, estandarizar y sostener. En el muelle ayuda a que el palet y los documentos estén listos cuando llega el vehículo.'] },
  { tema: 'Mejora continua', titulo: 'Tiempos de despacho de muelle a garita', claves: ['muelle a garita', 'tiempos de despacho', 'cronometro', 'permanencia', 'vehiculo'], texto: [
    'Pasos medidos: cumplido recepcionista → reciservicio, cumplido → conductor, pago, facturación, salida de muelle, vehículo en garita (verificación en el WPMS) y salida del CEDI.',
    'Indicadores: tiempo de permanencia, % de vehículos dentro de la meta, promedio por paso y vehículos por hora.'] },

  // ───────────── Recibo ─────────────
  { tema: 'Recibo', titulo: 'Recibo de mercancía y conferencia', claves: ['recibo', 'conferencia', 'auditoria de recibo', 'recepcion', 'novedad'], texto: [
    'Flujo: cita y llegada del vehículo → descargue → conteo y verificación contra el documento → novedades (faltante, sobrante, avería, vencimiento corto) → ingreso al sistema → ubicación.',
    'En recibo se aplica FEFO: se revisa la fecha de vencimiento y lo que vence primero sale primero. Las novedades se registran con foto y se informan al proveedor.'] },

  // ───────────── Excel y datos ─────────────
  { tema: 'Excel', titulo: 'Fórmulas clave en Excel (Colombia)', claves: ['buscarx', 'buscarv', 'sumar si', 'sumar.si.conjunto', 'contar.si', 'formula', 'si.error'], texto: [
    'En Colombia el separador es punto y coma (;) y las funciones van en español.',
    'Ejemplos: =BUSCARX(A2;Articulos!A:A;Articulos!C:C;"no está") · =SUMAR.SI.CONJUNTO(Cajas;Pasillo;"07";Zona;"Seco alimentos") · =CONTAR.SI(Estado;"COMPLETA") · =SI.ERROR(B2/C2;0) · =UNICOS(Pasillo) · =FILTRAR(Tabla;Tabla[Estado]="INCOMPLETA").'] },
  { tema: 'Excel', titulo: 'Archivos de Excel bien hechos', claves: ['buenas practicas excel', 'tabla de excel', 'validacion de datos', 'formato condicional', 'plantilla'], texto: [
    'Encabezados en negrita, fila inmovilizada y filtros. Datos como Tabla con nombre. Fórmulas en vez de valores fijos. Listas desplegables para campos repetidos. Formato condicional para alertas (bajo mínimo en rojo).',
    'Una hoja de instrucciones corta si la plantilla es para otras personas.'] },
  { tema: 'Análisis de datos', titulo: 'Detectar datos atípicos (método IQR)', claves: ['atipico', 'outlier', 'iqr', 'cuartil', 'dato raro'], texto: [
    'Calcula Q1 y Q3 (=CUARTIL.INC(rango;1) y ;3), IQR = Q3 − Q1. Es atípico lo que esté por debajo de Q1 − 1,5 × IQR o por encima de Q3 + 1,5 × IQR.',
    'En la toma de datos ayuda a encontrar medidas mal escritas (por ejemplo cm en vez de mm).'] },
  { tema: 'Análisis de datos', titulo: 'Tablero (dashboard) de bodega', claves: ['dashboard', 'tablero', 'kpi', 'grafico', 'que grafico'], texto: [
    'Pasos: pregunta que responde → datos limpios en una Tabla → tabla dinámica → gráfico → una sola página con 4 a 6 indicadores.',
    'Gráficos: barras para comparar, líneas para tendencia, Pareto para causas. Evita tortas con muchas partes.'] },

  // ───────────── Gestión senior, slotting y normas ─────────────
  { tema: 'Gestión', titulo: 'Rutina de un senior en logística por turno', claves: ['senior', 'jefe de turno', 'coordinador', 'gestionar el turno', 'rutina del turno', 'liderazgo', 'capacidad del turno', 'cuantas personas', 'personas necesito', 'personas necesito en el turno', 'personal necesario'], texto: [
    'Antes: volumen del día, personal, equipos y pendientes. Arranque de 5 a 10 minutos con meta, prioridades y un tema de seguridad. Seguimiento cada 2 horas de plan contra real, moviendo gente al cuello de botella. Cierre con indicadores, novedades escritas y pendientes con responsable.',
    'Personas necesarias = cajas del día ÷ cajas por hora-hombre ÷ (horas de jornada × 0,85). Ej.: 12.000 cajas, 150 cajas/h, 8 h → 12 personas.'] },
  { tema: 'Slotting', titulo: 'Slotting: criterios para ubicar artículos', claves: ['slotting', 'eslotin', 'eslotting', 'asignacion de ubicaciones', 'zona dorada', 'golden zone', 'coi', 'afinidad', 'reslotting'], texto: [
    'Orden de criterios: compatibilidad (alimentos lejos de químicos, frío en su sección) → peso (pesado al inicio de la ruta y en niveles bajos) → rotación (lo más pedido en la zona dorada, entre cintura y pecho, sin congestionar un pasillo) → afinidad (lo que sale junto, cerca) → tamaño (el frente cubre al menos 1 día de demanda).',
    'COI = volumen del artículo ÷ pedidos en que aparece: menor COI, más cerca. Re-slotting: revisar cada mes los que cambiaron de clase y completo cada trimestre, moviendo primero lo que más ahorra.'] },
  { tema: 'Normas', titulo: 'Normas para el CEDI y el slotting', claves: ['norma', 'normas', 'iso', 'iso 9001', 'iso 45001', 'en 15635', 'placa de carga', 'manipulacion manual', '11228', 'resolucion 0312', '4272', 'trabajo en alturas', 'gs1'], texto: [
    'No hay una ISO específica de slotting; se apoya en: ISO 9001 (procesos y control de cambios), ISO 45001 y Resolución 0312 de 2019 (SG-SST), ISO 11228-1 (levantar cargas, 25 kg como referencia en condiciones ideales), EN 15635 (inspección de estanterías con semáforo verde, ámbar y rojo), ISO 22000/HACCP (alimentos), Resolución 4272 de 2021 (trabajo en alturas) y GS1 (códigos de barras).',
    'Al reubicar: nada pesado arriba del hombro, nunca superar la placa de carga del nivel, químicos lejos de alimentos y el cambio aprobado y registrado en el sistema.'] },
  { tema: 'Ubicaciones', titulo: 'Zonas y layout del CEDI', claves: ['layout', 'zonas del cedi', 'flujo en u', 'cross docking', 'reserva', 'zona de picking', 'ocupacion del cedi', 'ubicacion fija', 'ubicacion dinamica'], texto: [
    'Zonas: muelles de recibo, cuarentena, reserva (palets completos), picking, zonas especiales (frío, químicos, alto valor), consolidación y despacho, cross-docking.',
    'Ocupación sana 80 a 90 %; arriba de 90 % se pierde tiempo y aumentan los movimientos. Lo común: picking fijo (cada artículo siempre en su sitio) y reserva dinámica (el sistema asigna).'] },
  // ───────────── Sistemas ─────────────
  { tema: 'Sistemas', titulo: 'SAP: transacciones de inventario y bodega', claves: ['sap', 'transaccion', 'mmbe', 'mb52', 'mb51', 'migo', 'lx02', 'ls24', 'lt01', 'lt10', 'mi01', 'mi04', 'mi07', 'clase de movimiento', 'ewm'], texto: [
    'Stock: MMBE (un material), MB52 (varios), LS24 (ubicaciones de un material), LX02 (stock por ubicación), LX03 (estado de ubicaciones). Historial: MB51. Movimientos: MIGO. Reubicar: LT01 o LT10 y confirmar con LT12. Inventario: MI01 crear, MI04 contar, MI20 diferencias, MI07 contabilizar.',
    'Clases de movimiento: 101 entrada por compra, 311 traslado entre almacenes, 601 salida por entrega, 701/702 diferencias de inventario. La empresa puede tener transacciones propias (Z).'] },
  { tema: 'Sistemas', titulo: 'WPMS y WMS: cómo trabajar con el sistema', claves: ['wpms', 'wms', 'rf', 'radiofrecuencia', 'pistola', 'lpn', 'put away', 'reabastecimiento', 'sistema caido', 'contingencia'], texto: [
    'El WPMS controla qué hay, dónde y qué tarea toca: recibo, ubicación (put-away), reabastecimiento, picking por tarea u ola, despacho, inventario y garita. Escanea siempre; no confirmes una tarea sin hacerla en físico; reporta en el momento lo que no cuadra.',
    'La app no escribe en el WPMS: exporta el plan en Excel para que el supervisor lo ejecute. Si el sistema se cae: avisar con la hora, seguir en formato de papel y digitar y contar lo tocado al volver.'] },
  // ───────────── Oficina ─────────────
  { tema: 'Redacción', titulo: 'Plantilla de correo de novedad', claves: ['correo', 'redactar correo', 'email', 'novedad', 'asunto', 'plantilla de correo', 'escribir al jefe'], texto: [
    'Asunto: proceso + fecha + resumen + acción (ej. «Novedad recibo 29/11 – faltan 12 cajas de aceite – requiere ajuste»). Primera línea: qué pasó. Luego datos (código, cantidad, documento), acción tomada, qué se necesita, de quién y para cuándo. Cierre con firma.',
    'Si es delicado, hablar primero en persona y dejar en el correo solo hechos, sin culpables. El agente redacta el borrador; tú lo revisas y lo envías.'] },
  { tema: 'Redacción', titulo: 'Estructura de un informe', claves: ['informe', 'reporte', 'estructura de informe', 'resumen ejecutivo', 'acta'], texto: [
    'Título y periodo → resumen ejecutivo (3 a 5 líneas con el resultado, el problema y la decisión que se pide) → objetivo y alcance → cómo se tomaron los datos → resultados con una frase de lectura por gráfico → causas → conclusiones numeradas → plan de acción (qué, quién, cuándo, indicador) → anexos.'] },
  { tema: 'Excel', titulo: 'Fórmulas de Excel para el CEDI', claves: ['indice coincidir', 'cajas por capa excel', 'separar codigo', 'clase abc excel', 'power query', 'macro', 'vba', 'kardex'], texto: [
    'Cajas por capa (probando girar): =MAX(ENTERO(1200/L)*ENTERO(1000/A);ENTERO(1200/A)*ENTERO(1000/L)). Pasillo de 05-004x1: =IZQUIERDA(A2;HALLAR("-";A2)-1). Volumen en m³: =L*A*H/1000000000.',
    'Buscar en Excel 2013: =INDICE(col_resultado;COINCIDIR(A2;col_codigo;0)). Power Query une y limpia muchos archivos con un clic de actualizar. Macros solo si TI lo permite.'] },
  // ───────────── Matemática, estadística y optimización ─────────────
  { tema: 'Matemática', titulo: 'Cálculos rápidos de logística', claves: ['matematica', 'regla de tres', 'porcentaje', 'puntos porcentuales', 'conversion', 'metro cubico', 'densidad', 'redondear', 'promedio ponderado'], texto: [
    '1 m³ = 1.000.000.000 mm³: una caja de 400×300×250 mm ocupa 0,03 m³. Densidad = peso ÷ volumen (más de 1.500 kg/m³ en un producto normal indica error de medida).',
    'Lo que cabe se redondea hacia abajo y lo que se necesita hacia arriba: 245 cajas ÷ 60 por palet = 5 palets. Si el OTIF pasa de 92 % a 95 % subió 3 puntos porcentuales. Productividad del turno = cajas totales ÷ horas totales, no el promedio de cada persona.'] },
  { tema: 'Estadística', titulo: 'Probabilidad, muestreo y control', claves: ['probabilidad', 'muestreo', 'tamano de muestra', 'cuantas ubicaciones contar', 'cuantas ubicaciones debo contar', 'auditoria', 'auditar', 'muestra', 'intervalo de confianza', 'grafico de control', 'carta de control', 'poisson', 'distribucion normal', 'prueba t'], texto: [
    'Errores que se acumulan: con 0,5 % de error por línea, un pedido de 20 líneas sale perfecto solo el 90,5 % de las veces (0,995^20).',
    'Muestra para auditar con 95 % de confianza: ±5 % → unas 385 (316 si son 1.748 ubicaciones); ±10 % → unas 97. Gráfico de control: promedio ± 3 desviaciones; un punto fuera o 7 seguidos del mismo lado indican un cambio real. Para saber si una mejora funcionó: prueba t, valor p menor a 0,05.'] },
  { tema: 'Optimización', titulo: 'Programación lineal y Solver', claves: ['programacion lineal', 'optimizacion', 'solver', 'simplex', 'funcion objetivo', 'restricciones', 'problema de transporte', 'metodo hungaro', 'bin packing', 'mochila'], texto: [
    'Un modelo tiene variables (qué se decide), una función objetivo (minimizar costo o maximizar beneficio) y restricciones (capacidad, peso, demanda). En Excel: Datos → Solver, objetivo con SUMAPRODUCTO, método Simplex LP y "entero" si son palets o personas.',
    'Modelos típicos: transporte (CEDI → tiendas), asignación (artículo → ubicación, método húngaro), mochila y bin packing (llenar camión o palet; First Fit Decreasing), turnos de personal y rutas (vecino más cercano + 2-opt).'] },
  // ───────────── Inventario ─────────────
  { tema: 'Inventario', titulo: 'Conteo cíclico paso a paso', claves: ['conteo ciclico', 'conteo', 'contar', 'inventario fisico', 'conteo a ciegas', 'reconteo', 'ajuste', 'fefo', 'fifo'], texto: [
    'Planear qué y cuándo (A cada mes o más, B cada trimestre, C cada semestre) → contar a ciegas escaneando ubicación y producto → comparar → reconteo por otra persona si supera la tolerancia → investigar la causa → ajustar con aprobación → registrar la causa raíz.',
    'Salida: FIFO como regla general; FEFO (primero en vencer) obligatorio en alimentos y lácteos. Reporta el ERI neto y el absoluto: el neto esconde problemas.'] },
  { tema: 'Inventario', titulo: 'Senior en inventario: control y diferencias', claves: ['senior inventario', 'jefe de inventario', 'investigar diferencia', 'investigo una diferencia', 'diferencia de inventario', 'eri', 'exactitud de inventario', 'merma', 'segregacion de funciones', 'obsoletos', 'vencidos', 'cierre de mes', 'auditoria de procesos'], texto: [
    'Investigar una diferencia: kardex desde el último conteo bueno → recibos, despachos, traslados y devoluciones → buscar en ubicaciones vecinas o en presentaciones parecidas (cruce de códigos) → revisar el factor caja/unidad del maestro. Solo después ajustar, con aprobación.',
    'Segregación: quien cuenta no aprueba su ajuste. Merma conocida (averías, vencidos) y desconocida (sin explicación); atacar por Pareto de valor.'] },
  { tema: 'Estrategia', titulo: 'Visión de máster: costo de servir y automatización', claves: ['master', 'maestria', 'estrategia', 'costo de servir', 'cost to serve', 'automatizacion', 'roi', 'lean six sigma', 'dmaic', '3pl'], texto: [
    'Costo por caja = (personal + equipos + espacio + sistemas + transporte + mermas) ÷ cajas, separado por actividad: el picking suele ser lo más caro en mano de obra.',
    'Automatizar después de estandarizar: RF → voz o pick-to-light → transportadores → robots → AS/RS, cada paso justificado con ROI y periodo de recuperación. Mejora con DMAIC: Definir, Medir, Analizar, Mejorar, Controlar.'] },
  { tema: 'Programación', titulo: 'Programar herramientas de logística', claves: ['programacion', 'programar', 'codigo', 'javascript', 'python', 'apps script', 'algoritmo', 'git', 'depurar'], texto: [
    'Excel + VBA o Power Query para la oficina; Apps Script para Google (Sheets, Drive); JavaScript para apps web y APK (esta app usa Three.js y Capacitor); Python con pandas para análisis y OR-Tools o PuLP para optimizar.',
    'Algoritmos útiles: ordenar, agrupar, voraz, búsqueda local por intercambios, First Fit Decreasing. Nunca pongas claves en el código. Para depurar: leer el error, reproducir con el caso más pequeño, imprimir valores, cambiar una cosa a la vez y dejar una prueba.'] },

  // ───────────── Auditoría de CEDI (enfoque Jerónimo Martins / Tiendas Ara) ─────────────
  { tema: 'Auditoría', titulo: 'Lista de chequeo de auditoría del CEDI', claves: ['lista de chequeo', 'checklist', 'auditoria del cedi', 'que reviso en una auditoria', 'jeronimo martins', 'ara'], texto: [
    'Recibo: conferencia a ciegas, novedades registradas en el momento, lote y vencimiento (FEFO), palet ubicado el mismo turno.',
    'Ubicaciones: producto físico = sistema (WPMS) en una muestra, bloqueos con motivo, placa de carga y estantería sin daño, químicos lejos de alimentos.',
    'Picking y estibas: escaneo de cada línea; pesado abajo, delicados sin peso encima, líquidos de pie, altura y peso en el máximo, centro de gravedad centrado, máximo 2 estibas por pedido.',
    'Despacho y garita: cargado = facturado, sellos y verificación del retiro en el WPMS. Inventario: calendario cíclico, reconteo antes de ajustar, aprobación de ajustes.',
    'Los procedimientos internos de la compañía mandan: compártelos y el agente los aprende.'] },
  { tema: 'Auditoría', titulo: 'Cómo redactar y clasificar un hallazgo', claves: ['hallazgo', 'redactar hallazgo', 'no conformidad', 'clasificar hallazgo', 'critico mayor menor', 'accion correctiva', 'plan de accion de auditoria'], texto: [
    'Clasifica: crítico (riesgo para personas, inocuidad o pérdida grande), mayor (incumple el procedimiento y afecta inventario o servicio), menor (falla puntual) u oportunidad de mejora.',
    'Escribe: dónde y cuánto (ej. pasillo 07, 12 de 40 ubicaciones = 30 %), evidencia (fotos, hora, lista), criterio que se incumple, causa probable (sin culpables), acción, responsable y fecha. Se cierra solo con evidencia de que se corrigió.'] },
  { tema: 'Auditoría', titulo: 'Ciclo de auditoría y seguimiento', claves: ['ciclo de auditoria', 'planear auditoria', 'informe de auditoria', 'seguimiento de hallazgos', 'cerrar hallazgo'], texto: [
    'Planear (alcance, criterio, muestra y fechas) → ejecutar en piso con evidencia → clasificar hallazgos → informe con resumen ejecutivo → seguimiento en la fecha acordada.',
    'Indicadores del auditor: ERI, exactitud de picking, OTIF, dock-to-stock, % de estibas sin rearme, ajustes en $, hallazgos abiertos y vencidos, % de acciones cerradas a tiempo.'] },
  // ───────────── Logística empresarial ─────────────
  { tema: 'Logística empresarial', titulo: 'Costo logístico total y costo de mantener inventario', claves: ['costo logistico', 'costo de mantener inventario', 'costo total', 'capital de trabajo', 'ciclo de caja', 'logistica empresarial'], texto: [
    'Costo logístico = compras + mantener inventario + almacenamiento + transporte + mermas + administración. Mantener inventario cuesta cerca de 15 a 30 % al año de su valor (capital, espacio, seguros, obsolescencia).',
    'Capital de trabajo = inventario + cuentas por cobrar − cuentas por pagar; ciclo de caja = días de inventario + días de cobro − días de pago. Bajar inventario libera caja.'] },
  { tema: 'Logística empresarial', titulo: 'Evaluar a un proveedor', claves: ['evaluar proveedor', 'evaluacion de proveedores', 'proveedor', 'ans', 'acuerdo de nivel de servicio', 'cumplimiento del proveedor'], texto: [
    'Mide: cumplimiento a tiempo y completo, calidad (averías, vencimientos), documentos correctos y precio. Acuerda niveles de servicio (ANS) y citas de recibo.',
    'Pide estibas bien armadas, rotuladas con código de barras GS1 y dentro de la altura máxima del CEDI.'] },
  { tema: 'Logística empresarial', titulo: 'Informe mensual a gerencia', claves: ['informe mensual', 'informe a gerencia', 'reporte gerencial', 'informe ejecutivo'], texto: [
    '1) Cinco indicadores contra la meta (OTIF, costo por caja, ERI, días de inventario, accidentalidad). 2) Tres causas principales de desviación (Pareto). 3) Acciones en curso con responsable y fecha. 4) Decisiones que se le piden a la gerencia.'] },

  // ───────────── El agente ─────────────
  { tema: 'Agente', titulo: 'Tareas grandes que el agente resuelve paso a paso', claves: ['tarea compleja', 'tareas grandes', 'que puedes hacer', 'paso a paso', 'plan'], texto: [
    'Pídele en una frase y él arma el plan, lo ejecuta con los datos reales de la app y te muestra el avance:',
    '• "Propón la reubicación del pasillo 07" · "¿Qué posiciones faltan por medir en lácteos?" · "Arma el pedido 123 en 2 estibas" · "¿Qué hago hoy?".',
    'Si le falta un dato (qué pasillo, qué pedido) te hace una pregunta corta con opciones. Al terminar guarda una lección para hacerlo mejor la próxima vez.'] },
  { tema: 'Agente', titulo: 'Hablar con el agente', claves: ['voz', 'hablar', 'microfono', 'manos libres', 'leer en voz alta', 'escuchar'], texto: [
    'Toca 🎤 para dictar la pregunta. Con 🔊 el agente lee sus respuestas en voz alta. "Manos libres" vuelve a escuchar solo después de responder, útil en el pasillo. 🔇 lo calla de inmediato.'] },
  { tema: 'Agente', titulo: 'Biblioteca en Google Drive', claves: ['biblioteca en drive', 'drive', 'documentos del agente', 'subir biblioteca'], texto: [
    'Además de estas fichas, la biblioteca completa (documentos largos por tema) se guarda en Google Drive, en la carpeta "Paletizado 3D - biblioteca (no borrar)". Cuando hay internet, el agente busca ahí los trozos que sirven a tu pregunta.',
    'La administración la sube una vez desde Agente → Enseñar al agente → "Subir biblioteca a Drive", y puede agregar documentos nuevos.'] },
];
