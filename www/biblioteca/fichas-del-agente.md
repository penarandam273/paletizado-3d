# Fichas del agente de Paletizado 3D

Respuestas cortas que el agente usa sin internet, por tema.

## App

### Qué hace la app

Paletizado 3D ayuda a ubicar cada producto en el pasillo correcto para que, al recorrer la ruta de picking, el palet salga bien armado: pesado abajo, delicado arriba.

Pasos: 1) tomar los datos de cada posición, 2) la app calcula la clase de cada artículo (BASE, MEDIO, TOPE), 3) propone la reubicación dentro de cada pasillo, 4) la prueba con pedidos reales y la muestra en 3D o en video.

### Pantallas de la app

Inicio: avance, cargar Excel y descargar Excel completo. Tomar datos: las posiciones por pasillo. Agente: diagnóstico y preguntas. Ubicaciones: clase de cada posición. Reubicar: plan de movimientos. Pedidos: armar pedidos reales y video. Calcular palet: palet de un solo artículo. Tareas: enlaces de WhatsApp y usuarios. Ajustes: medidas del palet y reglas.

## Tomar datos

### Cómo tomar los datos de una posición

1. Artículo y código como salen en la etiqueta o en el WPMS.

2. Medidas de la caja: A = largo (lado más largo de la base), B = ancho, H = alto. Mide 3 cajas y anota la mayor (las cajas se abomban). Puedes escribir en mm, cm o m.

3. Peso de una caja o bulto en kg.

4. Empaque CAJA o BULTO; Líquido SÍ si tiene botellas, galones o bolsas con líquido; Delicado SÍ si se aplasta o se rompe.

5. Si no hay artículo, "Marcar vacía": no cuenta. Si el código ya se tomó en otra posición, la app llena el resto sola.

### Medidas en mm, cm o metros

Arriba del formulario eliges "Medidas en mm, cm o m". Si cambias de unidad, lo escrito se convierte solo. La app siempre guarda en milímetros: 0,4 m = 40 cm = 400 mm.

Si una medida queda menor de 60 mm o mayor de 2.000 mm, avisa "revisa la unidad" y pide tocar Guardar otra vez.

### Agregar posiciones a un módulo (x3, y1…z3)

Cada módulo trae fijas x1 y x2 (ej. 05-001x1, 05-001x2, luego 05-002x1…). Si el módulo tiene más, abre cualquiera de sus posiciones y toca "Agregar posiciones al módulo": elige x3, y1, y2, y3, z1, z2 o z3 y "Agregar" (o "Agregar todas").

En la ruta quedan en este orden: x1, x2, x3, y1, y2, y3, z1, z2, z3. Se comparten con todos por la nube.

Una posición agregada que no se llena (o se marca vacía) no cuenta en el avance.

### Borrar una posición agregada

Abre la posición agregada (x3, y1…z3) y toca "Borrar". x1 y x2 son fijas y no se pueden borrar.

Si tenía datos, la app pregunta antes. El borrado llega a los demás celulares; si otra persona ya la había llenado, no se borra y queda su dato.

### Dato que no aplica

Si un dato no corresponde al artículo, toca "No aplica": en Código, Largo, Alto, Ancho y Peso hay un botón al lado del nombre; en Empaque, Líquido y Delicado es la tercera opción. La posición queda completa.

Si no aplican las medidas o el peso, el artículo no entra al cálculo del palet (sin medidas no se puede acomodar). Empaque "no aplica" se calcula como caja; líquido y delicado "no aplica", como NO. En Excel se escribe NO APLICA o N/A.

### Dos artículos en una posición

Ya no se divide en A y B. Si el módulo tiene más espacios, agrégale posiciones (x3, y1…z3) y pon cada artículo en la suya.

### Posición vacía

Si no hay artículo en la posición, toca "Marcar vacía". Las vacías no cuentan en los datos, en los indicadores ni en el cálculo.

### Autocompletar un artículo repetido

Si el mismo código de artículo ya está completo en otra posición, al escribir el código la app copia medidas, peso y características. Revisa que coincidan.

## Administración

### Enlazar Google Drive (pestaña Drive)

Pestaña Drive (solo administradores): pega la dirección de una o varias carpetas de Drive, una por línea, y toca "Crear el código del puente". También puedes tocar "Pedírselo a THEMENDO".

Abre script.google.com con la cuenta dueña de las carpetas → Nuevo proyecto → pega el código → Guardar → Implementar → Nueva implementación → Aplicación web (Ejecutar como: Yo · Quién tiene acceso: Cualquier persona) → Autorizar.

Copia la URL que termina en /exec, pégala en "Conectar el puente" y toca "Guardar y probar". Luego "Enviar Excel de Paletizado" guarda el Excel en la carpeta que elijas.

El puente solo atiende a los administradores, solo escribe en esas carpetas y nunca borra: si reenvías, el archivo anterior va a la papelera de Drive.

### Entrar como administrador

En Tareas → "Entrar como administrador" escribe el código personal que te entregaron (XXXX-XXXX-XXXX). Con él puedes crear y anular tareas, ver los usuarios, bajar y editar la información de todos, publicar los ajustes del palet, responder sugerencias y enseñar al agente.

El código es personal: sirve en un solo celular (el primero donde se usa) y tiene fecha de vencimiento. Si te lo quitan o vence, deja de funcionar y hay que pedir uno nuevo. Desde la app no se puede cambiar el código del programa.

### Enseñar al agente

Cuando el agente no sabe algo, la pregunta le llega a la administración. En la pestaña Agente → "Enseñar al agente" el administrador escribe la respuesta y toca "Enseñar": la lección llega a todos los celulares.

También se puede escribir una lección nueva, convertir la respuesta de una sugerencia en lección, u "Olvidar" una que esté mal. Además, cada madrugada el agente recibe una lección nueva de logística (aprendizaje diario).

### El agente aprende de Copilot (THEMENDO)

Las lecciones que THEMENDO deja en Copilot y que se guardan en su Cuaderno también llegan al agente de la app. Solo pasan las de trabajo (logística, CEDI, inventarios, Excel, SAP, recibo, despacho…).

Si una lección se descarta en el Cuaderno, el agente la olvida. También se puede olvidar desde Agente → "Enseñar al agente" → "Lo que ya aprendió".

### Ajustes iguales para todos

En Ajustes, un administrador toca "Guardar y aplicar a todos los celulares". Los demás reciben las medidas del palet y el apoyo mínimo la próxima vez que abran la app con señal.

## Nube

### Una sola información para todos

Lo que guarda Luis (con sesión) o un operador (con enlace de tarea) se sube a la nube y le llega a todos. Si no hay señal, queda en el celular con un punto ● y se envía solo al volver la conexión.

Sin tarea ni sesión los datos quedan solo en ese celular.

### Conflicto: otra persona cambió la misma posición

Si dos personas cambian la misma posición (ej. 05-004x1), la segunda ve "⚠ Cambios al mismo tiempo" en Tomar datos, con los dos datos. Elige "Dejar la mía" o "Usar la suya". Todo cambio queda en el historial.

## Tareas

### Tareas por WhatsApp

En Tareas (con sesión de Luis): escribe a quién, elige pasillos y días de vigencia, y "Crear enlace". Sale un enlace para mandar por WhatsApp.

El operador lo abre una vez con internet; después trabaja sin conexión. Al tocar "Terminar y enviar" se suben los datos y el enlace queda inhabilitado. Solo puede tocar los pasillos de su tarea.

### Errores del enlace de tarea

"Ya se usó": la tarea se envió y quedó cerrada. "Venció": pasó la fecha; crea otra. "Ya se abrió en otro celular": el enlace queda atado al primer celular que lo abre. "Anulada": Luis la anuló.

### Cuántos usuarios tiene la app

En Tareas → "Usuarios de la app" (con sesión de Luis) se ve el total de celulares, cuántos con APK y cuántos por la web, y los activos de los últimos 7 días.

## Sugerencias

### Enviar una sugerencia

En la pestaña Sugerencias elige el tipo (mejora de la app, ubicación o reubicación, dato equivocado, agente u otro), escribe la idea y toca "Enviar sugerencia". Funciona sin señal: se envía cuando vuelva la conexión.

En "Mis sugerencias" ves el estado (nueva, en revisión, aprobada, hecha o descartada) y la respuesta de la administración. Toca "Ver respuestas" para actualizar.

## Reubicar

### Plan de reubicación

La pestaña Reubicar ordena cada pasillo por separado: BASE en los primeros módulos, MEDIO en el centro y TOPE al final, sin cambiar de zona. Mueve lo menos posible.

Si hay "cadenas cerradas" (A va donde B y B donde A) hace falta una ubicación temporal libre. El plan se descarga en Excel; lo aprueba el supervisor y el cambio en el WPMS lo hace el CEDI.

### Tareas divididas por pasillo y por cantidad de cajas

En el CEDI la tarea se corta por pasillo y, si hay muchas cajas, por cantidad (5 a 200). Por eso cada pasillo es un bloque: BASE al inicio, MEDIO en el centro y TOPE al final, para que cualquier tarea arranque con base firme.

Frente pesado: los BASE de más rotación van en el primer tercio del pasillo. Solo se repite BASE → MEDIO → TOPE a mitad de pasillo si el histórico muestra muchas tareas que empiezan ahí.

### Simulación antes y después

Con pedidos reales, la app arma cada pedido en el orden de la ruta con la ubicación actual y con la propuesta, y compara: % de palets sin rearme, inversiones (algo liviano debajo de algo pesado), delicados con sobrecarga (meta 0), centro de gravedad, palets por pedido y recorrido.

Si la propuesta no mejora estos números, no se lleva al supervisor.

### Cadenas de movimientos y ubicación temporal

A veces los movimientos forman una cadena cerrada (A va donde B, B donde C y C donde A). Para hacerlos hace falta una ubicación temporal libre: se lleva uno ahí, se mueven los demás y se cierra.

El plan se agrupa por pasillo, empieza por el piloto y se programa en horas de baja operación. Después de mover se re-etiqueta y se mide otra vez a las 2 y 4 semanas.

### Cada cuánto revisar la reubicación

Se recalcula cuando entran artículos nuevos o cambia la temporada; un artículo nuevo se ubica en el tramo de su clase sin mover todo. Revisión completa sugerida: cada trimestre.

### Levantamiento en piso: empezar por un piloto

Levanta primero un pasillo completo y haz con él toda la propuesta y la prueba con pedidos. Así se corrigen errores de medición y del proceso antes de medir todo el CEDI.

## Pedidos

### Probar con pedidos reales

Carga la hoja PEDIDOS (pedido, tienda, fecha, código, artículo, cajas, estibas) en Inicio. En Pedidos, la app arma cada pedido en el orden de la ruta con la ubicación actual y con la propuesta, y compara: cajas mal puestas, sobrepeso, delicados aplastados y palets por pedido.

### Video del armado del palet

Debajo de la vista 3D (Pedidos o Calcular palet) toca "🎬 Video del armado". Muestra cada caja en el orden en que se recoge, con artículo, código y ubicación. Sale en MP4 vertical; "Guardar o enviar video" lo comparte por WhatsApp.

Mientras graba no cambies de pantalla. Dura entre unos 10 y 35 segundos según las cajas.

## Excel

### Exportar a Excel y editar en el PC

Inicio → "Descargar Excel completo": hojas UBICACIONES, ARTICULOS, REUBICACION, PEDIDOS, PRUEBA_PEDIDOS y DIAGNOSTICO. En la APK se abre "Compartir" para guardarlo en Drive, Descargas o mandarlo.

Puedes editar UBICACIONES o PEDIDOS en el PC (sin cambiar títulos ni CODIGO) y volverlo a cargar en Inicio. Lo que cambió se sube a la nube.

### Diagnóstico

En la pestaña Agente: avance, zonas, mejoras y siguiente paso. Botones: "Diagnóstico en Excel", "Enviar por WhatsApp" (texto listo) y "Copiar".

### Fórmulas clave en Excel (Colombia)

En Colombia el separador es punto y coma (;) y las funciones van en español.

Ejemplos: =BUSCARX(A2;Articulos!A:A;Articulos!C:C;"no está") · =SUMAR.SI.CONJUNTO(Cajas;Pasillo;"07";Zona;"Seco alimentos") · =CONTAR.SI(Estado;"COMPLETA") · =SI.ERROR(B2/C2;0) · =UNICOS(Pasillo) · =FILTRAR(Tabla;Tabla[Estado]="INCOMPLETA").

### Archivos de Excel bien hechos

Encabezados en negrita, fila inmovilizada y filtros. Datos como Tabla con nombre. Fórmulas en vez de valores fijos. Listas desplegables para campos repetidos. Formato condicional para alertas (bajo mínimo en rojo).

Una hoja de instrucciones corta si la plantilla es para otras personas.

## Calcular

### Calcular un palet de un solo artículo

En Calcular palet, abajo, escribe las medidas y el peso de la caja o elige el artículo: la app busca el mejor acomodo por capa (incluye girar cajas en bloques), cuántas capas caben por altura y peso, y lo muestra en 3D.

### Armar palets de un pedido con varios artículos

1. Calcular palet → "Armar palets de un pedido". Busca el artículo medido (código o nombre), escribe las cajas y toca Agregar. Repite con cada artículo; puedes cambiar las cajas o quitar (×).

2. Orden: "Pesado primero" (recomendado: BASE → MEDIO → TOPE, delicados al final) u "Orden de la ruta". Deja marcado "Alimentos y no alimentos en palets aparte".

3. Toca "Armar palets": sale cuántos palets, qué lleva cada uno de abajo hacia arriba, su peso con estiba, sus medidas (largo × ancho × alto) y las alertas. "Ver en 3D y video" muestra cada palet y "Descargar Excel del armado" deja la lista de carga.

Solo entran artículos con medidas y peso completos; los demás salen en un aviso para tomarlos en "Tomar datos".

### Cargar la lista del pedido (Excel, CSV o pegar)

En Armar palets de un pedido: "Cargar Excel o CSV" lee la primera hoja con una columna de código (CODIGO, CODIGO_ARTICULO, SKU, EAN) y una de cantidad (CAJAS, CANTIDAD, BULTOS). También puedes pegar una lista en "Pegar una lista": una línea por artículo, por ejemplo 7701234;10, 7701234 10 o 10 x 7701234. Los códigos repetidos se suman y el peso del empaque (500G, 3000ML) no se toma como cantidad.

### Foto del pedido: THEMENDO arma la lista

1. En Armar palets de un pedido toca "📷 Foto del pedido → THEMENDO": la app copia las instrucciones y abre THEMENDO en Copilot.

2. En Copilot pega el texto, adjunta la foto del pedido o la lista impresa (📎 o cámara) y envía.

3. THEMENDO responde una lista CODIGO;CAJAS. Cópiala, vuelve a la app y pégala en "Pegar una lista" → "Agregar la lista al pedido".

Lo que THEMENDO no lea bien viene marcado REVISAR y la app lo muestra aparte para corregirlo a mano.

### Peso y medidas para mover artículos

Después de armar un pedido, "Datos para mover cada artículo" muestra cómo queda un palet completo de cada artículo: cajas por capa × capas (TI × HI), cajas, peso con estiba y altura. Úsalo para planear una reubicación o para saber si el equipo (estibador o montacargas) aguanta ese peso: la capacidad está en la placa del equipo. Cada palet armado del pedido también trae su peso y sus medidas.

## Ajustes

### Medidas del palet y reglas

En Ajustes: largo, ancho y alto de la estiba, peso de la estiba vacía, carga máxima, altura máxima total, voladizo permitido y apoyo mínimo de cada caja. Vienen de ejemplo (1.200 × 1.000 mm, 1.800 mm, 1.000 kg) hasta que se confirmen con el CEDI.

## APK

### Instalar o actualizar la app

La APK oficial está en Mis APK de la Central de Luis; cada versión nueva se instala encima. También está la página web en GitHub Pages (funciona en el navegador del celular).

### Conflicto de paquetes al instalar

Android solo actualiza si la APK nueva tiene la misma firma. Desde la versión 0.4.6 la firma es fija. Si sale el error, sube o exporta tus datos, desinstala una vez e instala desde Mis APK. No mezcles con la APK de GitHub Releases hasta que tenga la misma firma.

## Problemas

### La vista 3D no aparece

La primera vez la vista 3D necesita que la app esté actualizada. Cierra y abre la app; si sigue, revisa que el celular tenga el navegador del sistema (WebView) actualizado en Play Store.

### No descarga el archivo

En la APK, al descargar se abre "Compartir": elige Drive, Archivos o WhatsApp. En el navegador baja a Descargas. Si nada funciona, usa el botón "Copiar" y pega en Excel.

### Desinstalar sin perder datos

Antes de desinstalar: sube lo pendiente (Tareas → "Subir mis cambios") o descarga el Excel completo. Lo que está en la nube no se pierde; lo que solo está en el celular sí.

## CEDI

### Zonas y pasillos

Seco no alimentos: 05 al 11. Seco alimentos: 12 al 19. Lácteos: LA52, LA53, LA54. Temperado: TE62, TE63. Fruver: FV42. Congelado: CO31, CO32. Pilas y canastillas no son ubicaciones de artículos.

Alimentos y no alimentos nunca van en el mismo palet.

### Módulos y códigos de ubicación

Cada pasillo tiene módulos 001 a 056 sin los múltiplos de 3 (38 módulos). Cada módulo tiene fijas x1 y x2 y se le pueden agregar x3, y1–y3, z1–z3. Código: PASILLO-MODULOPOSICION (ej. 05-004x1, 05-004y2).

Con x1 y x2 son 76 posiciones por pasillo y 1.748 en total.

### Ruta de picking

Se entra a cada pasillo por el 001 hacia el 056, de lado a lado (001x1, 001x2, 002x1…). La secuencia empieza en 1 en cada zona. Lo primero que se recoge queda abajo en el palet; lo último, arriba.

Una tarea se divide por pasillo y por cajas (5 a 200) y pide 1 o 2 estibas que se arman a la vez.

### Quién aprueba los cambios

La app propone; no ejecuta. La reubicación la aprueba el supervisor y el cambio de ubicación en el WPMS lo hace el CEDI. Recomendación: empezar con un pasillo piloto.

## Cálculo

### Índice de arrume

Índice de 0 a 1 por artículo = 45 % peso + 30 % resistencia + 15 % densidad + 10 % alto (cada uno comparado con los demás artículos). Bulto +0,1 y líquido +0,1; delicado se multiplica por 0,2 (siempre queda TOPE).

### Clases BASE, MEDIO y TOPE

BASE (índice ≥ 0,66): pesado y resistente, va al inicio del pasillo para quedar abajo. MEDIO: centro del pasillo. TOPE (< 0,33 o delicado): liviano o frágil, va al final para quedar arriba.

Así cualquier tarea que empiece en un pasillo arranca con base firme.

### Delicados, líquidos y bultos

Delicado: arriba, nada pesado encima; aguanta hasta 2 veces su propio peso. Líquido: siempre de pie, preferible abajo, nunca encima de un delicado. Bulto (saco): base, se apoya plano, se puede acostar.

### Estabilidad del palet

Cada caja debe apoyarse al menos 70 % sobre lo de abajo. El centro de gravedad no debe alejarse más del 10 % del centro del palet. Las cajas no deben sobresalir del borde: 2,5 cm de sobresaliente pueden quitar 15–18 % de resistencia a la caja.

### Cómo arma el palet en orden de ruta

El motor pone las cajas en el orden en que se recogen. Para cada caja prueba los "puntos extremos" (esquinas libres) y sus giros, y elige el lugar más bajo y pegado que cumpla apoyo, peso encima y centro de gravedad. Si no cabe, pasa a la segunda estiba.

## Logística

### Palet estándar en Colombia

El más usado en Colombia es 1,20 × 1,00 m (base ≈ 150 mm). Existen el europeo 1,20 × 0,80 m y el americano 1,219 × 1,016 m. La altura y el peso máximo dependen del rack, el vehículo y la regla del CEDI.

### TI-HI (cajas por capa y capas)

TI = cajas por capa (cama); HI = número de capas. TI × HI = cajas por palet. Se usa para recibo, almacenamiento y pedidos de palet completo.

### Arrume en columna vs trabado

En columna (esquina sobre esquina) las cajas pierden 12–20 % de resistencia; trabado (tipo ladrillo) pierde 45–54 % pero amarra mejor. Columna para cajas pesadas o débiles que se apilan alto; trabado en capas de arriba o carga liviana, siempre con película stretch.

### Slotting (asignar ubicaciones)

Slotting es decidir en qué ubicación va cada producto para picar más rápido y armar mejor. Se cruza rotación (ABC), peso, tamaño, fragilidad y familia. En la investigación se llama SLAP (Storage Location Assignment Problem).

### Análisis ABC

Ordena los códigos por líneas de pedido (no por valor): A ≈ 20 % de los códigos con 70–80 % de las líneas, B hasta ~95 % acumulado, C el resto. En Excel: =SI(acum<=0,8;"A";SI(acum<=0,95;"B";"C")). Cruza con peso: A pesados al inicio de la ruta, frágiles al final.

### FIFO, FEFO y LIFO

FIFO: sale primero lo que entró primero. FEFO: sale primero lo que vence primero (alimentos, lácteos). LIFO: sale primero lo último que entró (poco usado en alimentos).

### Picking

Picking es recoger las cajas de un pedido en las ubicaciones. Su costo depende sobre todo del recorrido. Un buen slotting acerca lo de más rotación y ordena por peso para no rearmar el palet.

### Indicadores de bodega

Exactitud de inventario (%), OTIF (pedidos completos y a tiempo), cajas por hora por operador, % palets sin rearme, daños por manipulación, ocupación de ubicaciones. En este proyecto: cajas mal puestas, delicados aplastados y palets por pedido.

### Ergonomía en el picking

Lo pesado a la altura de la cintura (aprox. 70–120 cm), nunca en lo alto ni pegado al piso si se puede evitar. Las cajas pesadas al inicio de la ruta también reducen esfuerzo al armar.

### Película stretch y aseguramiento

Envolver desde la base (2–3 vueltas abajo amarrando el palet) y subir traslapando. Esquineros protegen las esquinas en cargas altas o frágiles.

## Sistemas

### WMS / WPMS

El WMS (en el CEDI lo llaman WPMS) es el sistema que controla ubicaciones, recibos, tareas de picking, inventario y despachos. La app no cambia el WPMS: entrega el plan para que el CEDI haga los cambios allí.

### SAP en bodegas

SAP maneja materiales (MM), ventas (SD) y bodega (WM o EWM). En WM: LS01N/LS03N ubicaciones, LT01 crear orden de transporte, LT10 traslados, LX02 stock por ubicación. En EWM se manejan tareas y ubicaciones con el monitor de almacén. El maestro de materiales guarda medidas y peso por unidad.

## Datos

### Análisis de datos en Excel

Convierte el rango en tabla (Ctrl+T), usa tablas dinámicas para resumir por pasillo o clase, BUSCARX/BUSCARV para cruzar códigos y formato condicional para resaltar datos raros. El Excel de la app ya trae autofiltro en cada hoja.

### Power BI

Carga el Excel de la app en Power BI, relaciona ARTICULOS con PEDIDOS por CODIGO_ARTICULO y arma: avance por zona, mapa de calor por pasillo y Pareto ABC con medidas DAX (CALCULATE, ALL, RANKX).

### Ficha mínima del artículo

Obligatorios: código, descripción, largo × ancho × alto en mm (mide 3 cajas y usa la mayor), peso (pesa 3 y promedia), este lado arriba, frágil/delicado, familia, empaque (caja o bulto) y líquido.

Recomendados: cuántas cajas aguanta encima (como llega del proveedor) y el TI × HI del proveedor, que sirve para validar el cálculo. La carga máxima encima en kg sale de la ficha técnica del cartón (pruebas BCT/ECT).

### Reglas del CEDI que se confirman, no se inventan

Antes de calcular en serio se confirman con el CEDI: altura máxima del palet (rack, puerta del camión, norma interna), peso máximo y capacidad del montacargas, voladizo permitido (normalmente 0), qué familias no se mezclan, si se filma o flejea y si hay secuencia de descargue en tienda.

Mientras no estén confirmados, la app avisa que usa valores de ejemplo.

### Prueba en piso: tolerancias

Arma físicamente 3 palets con el instructivo de la app, cronometra, mide la altura real y pesa el palet terminado. Tolerancia sugerida: ±3 % en peso y ±20 mm en altura.

Cada problema que salga (cajas que se ladean, capa superior inestable) se convierte en un caso de prueba nuevo del motor.

## Normas

### Qué normas aplican en un CEDI

Estiba: ISO 6780 (medidas), ISO 8611 (ensayos y carga), ISO 445 (vocabulario). Cajas y unidad de carga: ISO 3394 (módulo 600 × 400) e ISO 3676 (unidad de carga 1.200 × 1.000). Etiquetas: GS1 (SSCC en GS1-128). Alimentos: Resolución 2674 de 2013 (BPM, almacenamiento). Seguridad: Resolución 2400 de 1979, Decreto 1072 de 2015 y Resolución 0312 de 2019 (SG-SST). Estibas de madera para exportar: NIMF 15. Transporte: EN 12195-1 y EUMOS 40509 (estabilidad). Racks: EN 15635 y EN 15512. Montacargas: ISO 3691-1. Gestión: ISO 9001, ISO 28000, ISO 45001 e ISO 14001.

Las normas ISO y EN son voluntarias salvo que un cliente o el CEDI las exijan; las resoluciones colombianas sí son obligatorias. Pregúntame por cada una.

### Estibas: ISO 6780, ISO 8611 e ISO 445

ISO 6780 reconoce seis medidas de estiba plana; las más usadas son 1.200 × 800 (europea), 1.200 × 1.000, 1.219 × 1.016 (americana, 48 × 40 pulgadas), 1.067 × 1.067 y 1.100 × 1.100 mm. También fija entradas y holguras para montacargas y estibadores.

ISO 8611 trae los ensayos de la estiba y cómo calcular su carga de trabajo; ISO 445 define los nombres (larguero, taco, tabla, entrada). En el CEDI la de referencia es 1.200 × 1.000 mm; su carga máxima la da el fabricante y se escribe en Ajustes.

### Módulo 600 × 400 (ISO 3394 e ISO 3676)

ISO 3394 da medidas de cajas de transporte basadas en el módulo 600 × 400 mm (y sus múltiplos y submúltiplos: 300 × 400, 300 × 200, 1.200 × 800…). ISO 3676 toma 1.200 × 1.000 mm como unidad de carga preferida.

Para la app: cajas que son submúltiplos del módulo llenan la estiba sin huecos ni voladizo (por ejemplo 400 × 300 da 10 por capa en 1.200 × 1.000). Si un proveedor cambia la caja, vuelve a medirla.

### Alimentos: Resolución 2674 de 2013 (almacenamiento)

Artículo 28: rotación de primeras entradas, primeras salidas (PEPS); las pilas o estibas a mínimo 60 cm de las paredes perimetrales y sobre estibas limpias y en buen estado, elevadas mínimo 15 cm del piso, para inspeccionar, limpiar y fumigar.

Devueltos y vencidos en área exclusiva e identificada, con registro; plaguicidas, detergentes y sustancias peligrosas en área separada y señalizada; congelación a −18 °C o menos. En el almacén no se hacen otras actividades.

Artículo 29 (transporte): los alimentos no van directo sobre el piso del vehículo y no se transportan con sustancias peligrosas.

### Seguridad: Resolución 2400 de 1979

Art. 392: carga máxima para levantar: 25 kg de carga compacta para un hombre y 12,5 kg para una mujer. Art. 390: nadie carga al hombro bultos de más de 50 kg (20 kg una mujer) y los bultos de 50 kg o más llevan su peso marcado.

Art. 396: las pilas de cajas de cartón se estabilizan (esquineros y amarres) y nunca se arruma frente a extintores, hidrantes ni salidas de emergencia. Art. 440 y 441: los equipos de carga motorizados tienen su carga máxima en una placa visible y solo los manejan personas entrenadas y autorizadas.

Pasillos interiores de trabajo: mínimo 1,20 m de ancho. Para la app: cajas de más de 25 kg son pesadas para una persona: van abajo, al inicio de la ruta y a la altura de la cintura.

### SG-SST: Decreto 1072 de 2015 y Resolución 0312 de 2019

En Colombia toda empresa debe tener el Sistema de Gestión de Seguridad y Salud en el Trabajo (Decreto 1072 de 2015) con los estándares mínimos de la Resolución 0312 de 2019. ISO 45001 es la norma internacional equivalente (voluntaria).

En bodega se traduce en: matriz de riesgos (cargas, caídas de mercancía, montacargas), capacitación en levantamiento, inspección de racks y equipos y reporte de incidentes. Un plan de reubicación que baje lo pesado ayuda a reducir el riesgo de manipulación.

### Etiqueta logística GS1: SSCC y GS1-128

Cada palet (unidad logística) se identifica con un SSCC único de 18 dígitos, codificado en GS1-128 con el identificador (00); es el único dato obligatorio de la etiqueta logística y va en el código de más abajo. Puede llevar además GTIN (01 o 02), lote (10) y vencimiento (17).

El artículo (caja) se identifica con su GTIN/EAN. Si la foto de un pedido trae EAN en vez del código interno, hay que cruzarlo con el maestro antes de armar.

### Estibas de madera para exportar: NIMF 15

Las estibas y embalajes de madera que cruzan fronteras deben ir tratadas (térmico HT o fumigación MB) y con el sello NIMF 15 de un operador autorizado por el ICA (Resolución ICA 38438 de 2018). El sello lleva el país (CO), el registro del productor y el tratamiento.

No aplica a estibas plásticas ni a madera de 6 mm o menos, ni a la distribución nacional entre CEDI y tiendas.

### Estabilidad para transporte: EN 12195-1 y EUMOS 40509

EN 12195-1 calcula las fuerzas para amarrar la carga en vehículos. EUMOS 40509 prueba qué tan rígida es una unidad de carga: deformación permanente máxima 5 %, deformación durante el frenado máxima 10 % y desplazamiento entre capas máximo 2 %.

En la práctica: capas parejas, sin voladizo, centro de gravedad al centro, película stretch amarrando la estiba y esquineros en cargas altas. La app avisa el centro de gravedad corrido y lo que no tiene apoyo suficiente.

### Racks y montacargas: EN 15635, EN 15512 e ISO 3691-1

EN 15512 es para diseñar racks de estibas; EN 15635 para usarlos: placa con la carga por nivel visible, inspección periódica por una persona competente (al menos una vez al año) y daños clasificados en verde (vigilar), ámbar (descargar pronto) y rojo (descargar ya).

ISO 3691-1 son los requisitos de seguridad de los montacargas. Nunca pongas en un nivel un palet más pesado que la placa del rack ni subas uno más pesado de lo que dice la placa del equipo.

### Gestión: ISO 9001, ISO 28000 e ISO 14001

ISO 9001: procesos documentados y mejora continua (por ejemplo, un procedimiento de reubicación con indicadores). ISO 28000: seguridad de la cadena de suministro (control de accesos, sellos, trazabilidad). ISO 14001: gestión ambiental (reciclaje de película stretch, reparación de estibas).

La app ayuda dejando trazabilidad: quién tomó cada dato, historial de cambios y Excel del plan.

### Buenas prácticas de slotting en CEDI

No es una norma ISO: son prácticas aceptadas. 1) ABC por líneas de pedido: lo A cerca y en la zona dorada (cintura a hombro). 2) Pesado y resistente al inicio de la ruta y en el nivel bajo; liviano y delicado al final. 3) Índice COI (espacio que ocupa ÷ pedidos al mes): menor COI, más cerca. 4) Familias juntas y separar alimentos de no alimentos y químicos. 5) Perecederos con FEFO y frío separado. 6) Revisar cada temporada.

Eso es justo lo que hace "Reubicar" con la clase BASE/MEDIO/TOPE y la ruta del pasillo.

### Buenas prácticas para conformar el palet

1) Lo más pesado y resistente abajo; líquidos abajo y de pie; delicados arriba. 2) Sin voladizo: nada sale de la estiba. 3) Capas parejas y planas; huecos al centro, nunca en las esquinas. 4) Centro de gravedad al centro y bajo. 5) No pasar la altura ni el peso máximo (Ajustes). 6) Alimentos y no alimentos en palets distintos (BPM). 7) Película stretch desde la estiba, esquineros si es alto, y etiqueta en dos lados.

En la app: "Armar palets de un pedido" aplica 1, 2, 4, 5 y 6 y avisa lo que no cumple.

## Investigación

### Calculadoras gratuitas para comparar

Gratis: Premier Tech Pallet Calculator, EasyCargo 3D, CarraGlobe, Freight Sidekick y Stow8 (15 al mes). De pago con prueba: Quick Pallet Maker y LoadOptimizer. "Hansatic" y "3PL Hub" no se pudieron verificar.

### Base teórica del cálculo

Un solo artículo: Manufacturer's Pallet Loading Problem (bloques y cortes de guillotina; Morabito, Lins, Birgin). Varios artículos: Distributor's Pallet Loading Problem, por capas con apoyo y compresión (Dell'Amico y Magnani 2021). Slotting: SLAP con precedencia y peso (Trindade y otros 2021).

## Motor

### Cómo calcula un palet de un solo artículo (paso a paso)

A · Orientaciones: si la caja tiene "este lado arriba", el alto siempre queda vertical y solo gira en planta; si no, prueba las 3 orientaciones.

B · Mejor capa: busca el patrón que mete más cajas en el palet (un bloque, dos bloques o más), sin pasarse del voladizo permitido.

C · Número de capas: el menor entre altura disponible ÷ alto de caja, peso disponible ÷ peso de capa y cajas que aguanta encima + 1. El que corta se llama "limitante" (altura, peso o compresión).

D · Patrón entre capas: columna (más resistente a la compresión) o trabado (más estable). Si la última capa no se llena, queda incompleta y se dice.

### Palet con varios artículos (multirreferencia)

Orden de armado: primero lo pesado y resistente (BASE), luego MEDIO y arriba lo liviano o delicado (TOPE). Los líquidos siempre de pie y nunca encima de un delicado; los bultos hacia la base.

Cada caja busca el punto más bajo y más atrás donde quepa con soporte suficiente debajo. Artículos incompatibles (alimentos y no alimentos, zonas frías) van en palets separados.

### Validador: soporte, choques y centro de gravedad

Todo resultado pasa por el validador: ninguna caja se cruza con otra, ninguna queda flotando (soporte mínimo debajo, por defecto 75 % del área), el centro de gravedad queda dentro del límite y no hay voladizo si el CEDI no lo permite.

Si algo no cumple, el palet se marca con aviso (por ejemplo "CG fuera" o "sobrecarga sobre delicado") en vez de esconderlo.

### Tareas de 1 o 2 estibas a la vez

El operador puede armar 2 estibas al mismo tiempo mientras recorre. La app reparte cada caja a la estiba 1 o 2 para que las dos queden con base pesada y alturas parecidas, en vez de llenar una y luego la otra.

Pídele al agente: "arma el pedido 123 en 2 estibas" y compara con 1 estiba (cajas mal puestas, alturas, peso).

### Datos faltantes: el motor no supone

Si a un artículo le falta un dato obligatorio (medidas o peso), el motor no lo inventa: lo marca como "dato faltante" y no lo usa en el cálculo con esa restricción. Primero se completa la posición en "Tomar datos".

## Cadena de suministro

### Modelo SCOR: dónde está el problema

Todo problema logístico cae en una etapa: Planear, Abastecer, Producir/Almacenar, Entregar, Devolver o Habilitar (personas, datos y sistemas). Ubicarlo ayuda a saber a quién y qué medir.

Método: ubicar la etapa → pedir datos mínimos (volumen, tiempos, costos, capacidad) → medir 2 o 3 indicadores → mejoras rápidas, de proceso y estructurales → siguiente paso concreto con responsable y fecha.

### OTIF, fill rate y exactitud de inventario

OTIF = pedidos a tiempo y completos ÷ total × 100. Fill rate = unidades despachadas ÷ unidades pedidas × 100.

Exactitud de inventario = ubicaciones sin diferencia ÷ ubicaciones contadas × 100. Productividad de alistamiento = líneas o cajas alistadas ÷ hora-hombre.

### Rotación y días de inventario

Rotación = costo de ventas ÷ inventario promedio. Días de inventario = 365 ÷ rotación. Cobertura en días = inventario disponible ÷ demanda diaria.

Ejemplo: si vendes 1.200.000 al año a costo y tienes 100.000 en promedio, la rotación es 12 y el inventario dura unos 30 días.

## Inventarios

### Stock de seguridad y punto de reorden

Stock de seguridad: SS = Z × σd × √LT (Z = 1,65 para 95 % de nivel de servicio; 2,05 para 98 %).

Punto de reorden: ROP = demanda diaria × lead time + SS. Ejemplo: 40 cajas/día, 5 días de entrega y SS de 60 → se pide cuando queden 260 cajas.

Nunca subas el stock de seguridad sin decir cuánto dinero inmoviliza.

### Lote económico (EOQ)

EOQ = √(2 × D × S ÷ H): D = demanda anual, S = costo de hacer un pedido, H = costo anual de mantener una unidad.

Ejemplo: D = 12.000, S = 50.000 y H = 2.000 → √(2 × 12.000 × 50.000 ÷ 2.000) ≈ 775 unidades por pedido.

### Clasificación ABC + XYZ y políticas

ABC por valor (A ≈ 80 % del valor, B ≈ 15 %, C ≈ 5 %) y XYZ por variabilidad de la demanda (coeficiente de variación: X < 0,5; Y de 0,5 a 1; Z > 1).

Políticas sugeridas: AX revisión continua con punto de reorden y 98 % de servicio; AY/BX revisión semanal y 95 %; AZ caso a caso; C revisión mensual, lotes grandes y 90 %.

### Pronóstico simple y su error

Usa el método más simple que funcione: promedio móvil, suavización exponencial o estacionalidad. Antes, limpia el historial (agotados, promociones, datos atípicos).

Mide el error con MAPE (error porcentual promedio) o el sesgo. Con menos de 3 meses de historial, usa supuestos conservadores y dilo.

## Distribución

### Programar entregas

Por cada pedido: qué, para quién, cuándo (ventana), cuánto pesa y ocupa, en qué vehículo y con qué cuidado.

Pasos: corte de pedidos → priorizar (hora fija, perecederos, clientes clave) → asignar vehículo por peso y volumen → horarios hacia atrás desde la entrega con colchón → confirmar. La ventana del cliente manda sobre la ocupación del vehículo.

### Elegir ruta con matriz ponderada

Criterios: distancia, tiempo real con tráfico, costo total (combustible, peajes, horas del conductor) y condiciones de entrega. Pesos que sumen 100 %, calificación de 1 a 5 y suma de productos.

La ruta más corta no siempre gana. La misma matriz sirve para elegir proveedores o distribuciones de bodega.

### Documentos del transporte en Colombia

Internos: orden de despacho y lista de empaque. Comercial: factura electrónica (DIAN). Transporte: remesa terrestre de carga y manifiesto electrónico de carga registrados en el RNDC, y el cumplido o prueba de entrega.

Las normas cambian seguido: verifica la versión vigente en la página del Ministerio de Transporte antes de citarla. Chequeo: cantidades contra factura, misma placa en todos los documentos, dirección completa, peso y valor correctos.

### Seguimiento y trazabilidad

Seguimiento = dónde va el pedido ahora (GPS, estados, avisos). Trazabilidad = por dónde pasó (código de barras o QR, lote, registros con fecha y hora). Las fallas se analizan por causa con Pareto.

## Mejora continua

### Encontrar la causa raíz (5 porqués e Ishikawa)

5 porqués: pregunta "¿por qué?" hasta llegar a algo que se pueda corregir (no a una persona).

Ishikawa: revisa método, personas, materiales, medición, entorno y sistema. Escribe cada causa con un dato que la respalde.

### Priorizar con la matriz impacto/esfuerzo

Cada propuesta: situación actual con dato, causa raíz, propuesta, impacto esperado (minutos, cajas o pesos), esfuerzo (bajo, medio, alto), responsable, indicador con meta y plazo.

Empieza por alto impacto y bajo esfuerzo. Redacta con datos y sin culpar a personas.

### Lean y 5S en el muelle

Lean busca quitar esperas, transportes y reprocesos: haz un mapa del flujo con tiempos y ataca el paso más lento.

5S: clasificar, ordenar, limpiar, estandarizar y sostener. En el muelle ayuda a que el palet y los documentos estén listos cuando llega el vehículo.

### Tiempos de despacho de muelle a garita

Pasos medidos: cumplido recepcionista → reciservicio, cumplido → conductor, pago, facturación, salida de muelle, vehículo en garita (verificación en el WPMS) y salida del CEDI.

Indicadores: tiempo de permanencia, % de vehículos dentro de la meta, promedio por paso y vehículos por hora.

## Recibo

### Recibo de mercancía y conferencia

Flujo: cita y llegada del vehículo → descargue → conteo y verificación contra el documento → novedades (faltante, sobrante, avería, vencimiento corto) → ingreso al sistema → ubicación.

En recibo se aplica FEFO: se revisa la fecha de vencimiento y lo que vence primero sale primero. Las novedades se registran con foto y se informan al proveedor.

## Análisis de datos

### Detectar datos atípicos (método IQR)

Calcula Q1 y Q3 (=CUARTIL.INC(rango;1) y ;3), IQR = Q3 − Q1. Es atípico lo que esté por debajo de Q1 − 1,5 × IQR o por encima de Q3 + 1,5 × IQR.

En la toma de datos ayuda a encontrar medidas mal escritas (por ejemplo cm en vez de mm).

### Tablero (dashboard) de bodega

Pasos: pregunta que responde → datos limpios en una Tabla → tabla dinámica → gráfico → una sola página con 4 a 6 indicadores.

Gráficos: barras para comparar, líneas para tendencia, Pareto para causas. Evita tortas con muchas partes.

## Agente

### Tareas grandes que el agente resuelve paso a paso

Pídele en una frase y él arma el plan, lo ejecuta con los datos reales de la app y te muestra el avance:

• "Propón la reubicación del pasillo 07" · "¿Qué posiciones faltan por medir en lácteos?" · "Arma el pedido 123 en 2 estibas" · "¿Qué hago hoy?".

Si le falta un dato (qué pasillo, qué pedido) te hace una pregunta corta con opciones. Al terminar guarda una lección para hacerlo mejor la próxima vez.

### Hablar con el agente

Toca 🎤 para dictar la pregunta. Con 🔊 el agente lee sus respuestas en voz alta. "Manos libres" vuelve a escuchar solo después de responder, útil en el pasillo. 🔇 lo calla de inmediato.

### Biblioteca en Google Drive

Además de estas fichas, la biblioteca completa (documentos largos por tema) se guarda en Google Drive, en la carpeta "Paletizado 3D - biblioteca (no borrar)". Cuando hay internet, el agente busca ahí los trozos que sirven a tu pregunta.

La administración la sube una vez desde Agente → Enseñar al agente → "Subir biblioteca a Drive", y puede agregar documentos nuevos.
