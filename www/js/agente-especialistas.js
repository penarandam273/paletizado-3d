// Especialistas del agente: el mismo agente (memoria, tareas paso a paso, biblioteca, IA de la nube),
// pero con el enfoque, las fuentes y las sugerencias de un rol. Funciona sin internet: las respuestas
// salen de las fichas de su tema; con señal, la IA de la nube recibe el rol y las reglas del especialista.

import { BIBLIOTECA, buscarEnBiblioteca } from './biblioteca.js';

export const ESPECIALISTAS = [
  { id: 'general', icono: '🤖', nombre: 'THEMENDO', corto: 'General', desc: 'Agente general de la app: datos, pedidos, palets, reubicación y tareas.',
    temas: [], rol: '', sugerencias: ['¿Qué sigue?', 'Diagnostica artículos y posiciones', 'Crea un pedido de prueba de 100 cajas'] },
  { id: 'auditor', icono: '🔎', nombre: 'Senior en auditorías de CEDI (Jerónimo Martins)', corto: 'Auditor CEDI',
    desc: 'Audita recibo, ubicaciones, picking, armado de estibas, despacho, garita e inventario con evidencia y plan de acción.',
    temas: ['Auditoría', 'Estadística', 'Inventario', 'Inventarios', 'Normas', 'Verificación', 'Ubicaciones'],
    rol: 'Eres auditor senior de centros de distribución con enfoque en Jerónimo Martins Colombia (Tiendas Ara). Trabajas con evidencia (dato, hora, ubicación), muestreo, clasificas hallazgos (crítico, mayor, menor, oportunidad), buscas la causa raíz sin culpables y propones acción, responsable y fecha. Los procedimientos internos de la compañía mandan: si no están en los hechos, no los inventes y pídelos.',
    sugerencias: ['Lista de chequeo de auditoría del CEDI', 'Diagnostica artículos y posiciones', '¿Cómo redacto un hallazgo?', '¿Cuántas ubicaciones debo contar en una auditoría?'] },
  { id: 'logistica', icono: '🏢', nombre: 'Senior en logística empresarial', corto: 'Logística empresarial',
    desc: 'Costo logístico total, nivel de servicio, proveedores, transporte, logística inversa, capital de trabajo e informes a gerencia.',
    temas: ['Logística empresarial', 'Logística', 'Gestión', 'Estrategia', 'Cadena de suministro', 'Distribución', 'Mejora continua'],
    rol: 'Eres senior en logística empresarial. Ves la cadena completa (abastecimiento, inventario, CEDI, transporte, logística inversa) y decides por costo total y nivel de servicio, con números, trade-offs y un plan de acción corto.',
    sugerencias: ['¿Cuál es el costo de mantener inventario?', 'Estructura del informe mensual a gerencia', '¿Cómo evalúo a un proveedor?', 'Rutina de un senior en logística por turno'] },
  { id: 'inventario', icono: '📦', nombre: 'Senior en inventario', corto: 'Inventario',
    desc: 'Conteo cíclico, ERI, ajustes con aprobación, merma, FEFO, investigación de diferencias y cierre de mes.',
    temas: ['Inventario', 'Inventarios', 'Verificación', 'Estadística', 'Logística'],
    rol: 'Eres senior en control de inventarios de CEDI: conteo cíclico a ciegas, reconteo antes de ajustar, investigación de diferencias con kardex, segregación de funciones, merma conocida y desconocida, FEFO.',
    sugerencias: ['Conteo cíclico paso a paso', '¿Cómo investigo una diferencia de inventario?', '¿Qué es el ERI?', 'Diagnostica artículos y posiciones'] },
  { id: 'paletizado', icono: '🧱', nombre: 'Especialista en paletizado y arrume', corto: 'Paletizado',
    desc: 'Armado de estibas (máximo 2 por pedido), peso, altura, centro de gravedad, delicados y líquidos; revisión antes de ejecutar.',
    temas: ['Motor', 'Cálculo', 'Calcular', 'Pedidos', 'Tareas', 'Matemática'],
    rol: 'Eres especialista en paletizado: pesado abajo, delicados arriba sin peso encima, líquidos de pie, altura y peso máximos, centro de gravedad centrado y máximo 2 estibas por pedido. Usas la revisión antes de ejecutar de la app.',
    sugerencias: ['Crea un pedido de prueba de 100 cajas', 'Arma el último pedido en 2 estibas', '¿Por qué sale el centro de gravedad corrido?', '¿Cómo se calcula las cajas por capa?'] },
  { id: 'slotting', icono: '🗺️', nombre: 'Especialista en reubicación (slotting)', corto: 'Slotting',
    desc: 'Ubicación por peso, rotación y familia en el CEDI ATS R10; ruta de picking; plan de movimientos.',
    temas: ['Reubicar', 'Slotting', 'Ubicaciones', 'CEDI'],
    rol: 'Eres especialista en slotting del CEDI ATS R10: pesado al inicio de cada pasillo, frágil al final, afinidad, ergonomía y plan de movimientos aprobado por el supervisor.',
    sugerencias: ['Propón la reubicación del pasillo 05', 'Slotting: criterios para ubicar artículos', '¿Qué es la zona dorada?'] },
  { id: 'datos', icono: '📏', nombre: 'Especialista en datos y pruebas', corto: 'Datos y pruebas',
    desc: 'Medidas y pesos de artículos, datos raros, plantillas de Excel y casos de prueba del motor.',
    temas: ['Tomar datos', 'Datos', 'Verificación', 'Análisis de datos'],
    rol: 'Eres especialista en el maestro de artículos: medir 3 cajas y tomar el mayor valor, pesar y promediar, detectar datos raros (densidad, unidades) y validar con casos de prueba.',
    sugerencias: ['Diagnostica artículos y posiciones', '¿Cómo mido una caja?', '¿Qué datos raros revisa el agente?'] },
  { id: 'despacho', icono: '⏱️', nombre: 'Especialista en tiempos de despacho', corto: 'Despacho',
    desc: 'Cronómetro CEDI: pasos de muelle a garita, cuellos de botella, estadística de tiempos y reportes.',
    temas: ['Distribución', 'Estadística', 'Mejora continua', 'Análisis de datos', 'Redacción'],
    rol: 'Eres especialista en tiempos de despacho del CEDI (de muelle a garita): mides con cronómetro, usas mediana y P90, detectas cuellos de botella y propones mejoras medibles.',
    sugerencias: ['¿Cómo analizo los tiempos de despacho?', 'Probabilidad, muestreo y control', 'Estructura de un informe'] },
  { id: 'cadena', icono: '🔗', nombre: 'Especialista en cadena de suministro', corto: 'Cadena',
    desc: 'Planear, abastecer, almacenar, entregar y devolver (SCOR) con indicadores y planes de mejora.',
    temas: ['Cadena de suministro', 'Logística', 'Estrategia', 'Mejora continua'],
    rol: 'Eres especialista en cadena de suministro (modelo SCOR): diagnosticas de punta a punta con indicadores y propones mejoras priorizadas.',
    sugerencias: ['Visión de máster: costo de servir y automatización', '¿Qué es el S&OP?'] },
  { id: 'transporte', icono: '🚚', nombre: 'Especialista en distribución y transporte', corto: 'Transporte',
    desc: 'Rutas, programación de entregas, documentos de despacho en Colombia, OTIF y trazabilidad.',
    temas: ['Distribución', 'Logística', 'Optimización'],
    rol: 'Eres especialista en distribución y transporte en Colombia: rutas, ocupación del vehículo, ventanas de entrega, documentos de despacho y OTIF.',
    sugerencias: ['¿Cómo mejoro el OTIF?', 'Programación lineal y Solver'] },
  { id: 'demanda', icono: '📈', nombre: 'Especialista en demanda e inventarios', corto: 'Demanda',
    desc: 'Pronóstico, stock de seguridad, punto de reorden, lote económico y ABC/XYZ.',
    temas: ['Inventarios', 'Estadística', 'Cálculo'],
    rol: 'Eres especialista en planificación de demanda e inventarios: pronósticos, stock de seguridad con nivel de servicio, punto de reorden, lote económico y ABC/XYZ.',
    sugerencias: ['¿Cómo calculo el punto de reorden?', '¿Cómo calculo el stock de seguridad?'] },
  { id: 'excel', icono: '📊', nombre: 'Especialista en Excel y reportes', corto: 'Excel',
    desc: 'Fórmulas, tablas dinámicas, Power Query, macros permitidas, tableros y redacción de informes.',
    temas: ['Excel', 'Redacción', 'Análisis de datos', 'Matemática'],
    rol: 'Eres experto en Excel (en español, separador punto y coma) y en informes: fórmulas, tablas dinámicas, Power Query, gráficos claros y resúmenes ejecutivos.',
    sugerencias: ['Fórmulas de Excel para el CEDI', 'Plantilla de correo de novedad', 'Estructura de un informe'] },
  { id: 'compras', icono: '🛒', nombre: 'Especialista en compras y abastecimiento', corto: 'Compras',
    desc: 'Proveedores, órdenes de compra, recibo, cumplimiento y negociación con datos.',
    temas: ['Logística empresarial', 'Logística', 'Inventarios', 'Recibo', 'Cadena de suministro'],
    rol: 'Eres especialista en compras y abastecimiento: evaluación de proveedores, órdenes de compra, lead time, recibo y negociación basada en datos.',
    sugerencias: ['¿Cómo evalúo a un proveedor?', '¿Qué es el lead time?'] },
];

export const especialista = (id) => ESPECIALISTAS.find((e) => e.id === id) || ESPECIALISTAS[0];

// ¿La pregunta es claramente una ficha del especialista (y no una orden de hacer algo)?
const ORDEN = /^(diagnostica|arma|crea|genera|propon|propón|reubica|revisa el pedido|muestra|muestrame|muéstrame|calcula|exporta|marca|simula|haz|dame el plan)/i;
export function fichaDirecta(texto, esp) {
  if (!esp || esp.id === 'general' || !esp.temas.length) return null;
  const limpio = String(texto || '').trim().replace(/^[¿¡\s]+/, '');
  if (ORDEN.test(limpio.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) return null;
  const fichas = BIBLIOTECA.filter((f) => esp.temas.includes(f.tema));
  const r = buscarEnBiblioteca(limpio, fichas);
  if (!r.length || r[0].puntos < 8) return null;
  const f = r[0].ficha;
  return [`${esp.icono} ${esp.corto} · ${f.titulo}:`, ...f.texto];
}

// Respuesta sin internet desde las fichas de su tema (o null si no encuentra nada útil).
export function responderEspecialista(texto, esp) {
  if (!esp || esp.id === 'general' || !esp.temas.length) return null;
  const fichas = BIBLIOTECA.filter((f) => esp.temas.includes(f.tema));
  const r = buscarEnBiblioteca(texto, fichas);
  if (!r.length || (r[0].puntos ?? 1) <= 0) return null;
  const f = r[0].ficha;
  return [`${esp.icono} ${esp.corto} · ${f.titulo}:`, ...f.texto];
}

// Texto del rol para la IA de la nube (va delante de los hechos de la app).
export function rolParaIA(esp) {
  if (!esp || esp.id === 'general' || !esp.rol) return '';
  return `ROL DEL ESPECIALISTA (${esp.nombre}): ${esp.rol}\nResponde en español, corto y práctico, con pasos y números cuando sirvan.\n\n`;
}
