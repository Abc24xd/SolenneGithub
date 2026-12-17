/**
 * herramientas/generar-semillas.mjs
 * Genera data/semillas.json con datos ficticios coherentes.
 * Usa las mismas clases del modelo: si un dato rompe una regla, el script
 * se detiene antes de escribir. Ejecutar con: node herramientas/generar-semillas.mjs
 */
import { writeFileSync } from "node:fs";
import { CasaDeModas } from "../js/modelo/CasaDeModas.js";
import { Configuracion } from "../js/modelo/Configuracion.js";
import { Tarifario } from "../js/modelo/Tarifario.js";
import { Prenda } from "../js/modelo/Prenda.js";
import { FOTOS } from "../js/core/Fotos.js";

const img = (id) => FOTOS.prenda(id);

const colecciones = [
  { id: "COL-G01", nombre: "Noche de Obsidiana", division: "Gala", temporada: "Otoño-Invierno", anio: 2025,
    inspiracion: "La piedra volcánica pulida: superficies oscuras que guardan destellos.",
    descripcion: "Vestidos de gala y noche en tonos profundos, cortes al bies y brillos contenidos. Una colección pensada para entradas lentas y fotografías con poca luz.",
    imagen: FOTOS.coleccion("COL-G01"), activo: true },
  { id: "COL-G02", nombre: "Jardín de Luz", division: "Gala", temporada: "Primavera-Verano", anio: 2026,
    inspiracion: "Los invernaderos al amanecer y la luz filtrada entre hojas.",
    descripcion: "Organzas ligeras, verdes y rosas de vivero, y un traje sastre para quien prefiere pantalón. Piezas frescas para bodas de día y galas al aire libre.",
    imagen: FOTOS.coleccion("COL-G02"), activo: true },
  { id: "COL-N01", nombre: "Votos de Seda", division: "Novia", temporada: "Primavera-Verano", anio: 2025,
    inspiracion: "Las cartas de amor guardadas en papel de seda.",
    descripcion: "Vestidos nupciales de líneas limpias en seda y satén, con colas moderadas para ceremonias religiosas, civiles y recepciones.",
    imagen: FOTOS.coleccion("COL-N01"), activo: true },
  { id: "COL-N02", nombre: "Catedral de Encaje", division: "Novia", temporada: "Otoño-Invierno", anio: 2026,
    inspiracion: "Los rosetones de las catedrales y el encaje de bolillo.",
    descripcion: "Encajes, tules bordados y colas catedral para bodas de gran formato. Cada vestido combina trabajo artesanal con estructura interna ligera.",
    imagen: FOTOS.coleccion("COL-N02"), activo: true },
  { id: "COL-X01", nombre: "Quince Constelaciones", division: "XV", temporada: "Otoño-Invierno", anio: 2025,
    inspiracion: "Un mapa del cielo dibujado para una sola noche.",
    descripcion: "Vestidos de XV años con cristales como estrellas, azules nocturnos y siluetas que van de la princesa clásica a la sirena moderna.",
    imagen: FOTOS.coleccion("COL-X01"), activo: true },
  { id: "COL-X02", nombre: "Raíces y Coronas", division: "XV", temporada: "Primavera-Verano", anio: 2026,
    inspiracion: "Los jardines de las abuelas y los bordados que pasan de generación en generación.",
    descripcion: "Bordados de inspiración mexicana, jardines encantados y princesas de marfil. Una colección que celebra de dónde viene cada quinceañera.",
    imagen: FOTOS.coleccion("COL-X02"), activo: true }
];

const g = (id, nombre, categoria, color, material, silueta, precioBase, largo, coleccionId, disponibilidad, detallesIncluidos, descripcion, inspiracion, extra = {}) => ({
  id, nombre, division: "Gala", categoria, color, material, silueta, precioBase, largo, coleccionId, disponibilidad,
  detallesIncluidos, descripcion, inspiracion, imagenes: img(id), activo: true, ...extra
});

const prendasGala = [
  g("HC-001", "Obsidiana", "Gala", "Negro", "Seda", "Sirena", 32000, "Largo", "COL-G01", "Disponible", ["Cristales"],
    "Vestido sirena en seda negra con cristales cosidos a mano a lo largo del corpiño. El corte al bies sigue el cuerpo y se abre a partir de la rodilla.",
    "El brillo de la obsidiana cuando la toca la luz de una vela."),
  g("HC-002", "Medianoche Real", "Noche", "Azul royal", "Satén", "Línea A", 26500, "Largo", "COL-G01", "Sobre pedido", [],
    "Vestido de noche en satén azul royal con falda línea A y bolsillos ocultos. Un diseño sobrio que funciona igual en una cena que en una gala.",
    "Los uniformes de gala de principios del siglo XX."),
  g("HC-003", "Brasa", "Alfombra roja", "Borgoña", "Seda", "Sirena", 42000, "Largo", "COL-G01", "Sobre pedido", ["Bordado"],
    "Pieza de alfombra roja en seda borgoña con bordado dorado que sube desde el bajo hasta la cadera.",
    "Las brasas que quedan encendidas al final de la noche."),
  g("HC-004", "Champagne Noir", "Cóctel", "Champagne", "Satén", "Línea A", 15800, "Corto", "COL-G01", "Disponible", [],
    "Vestido de cóctel corto en satén champagne, con escote recto y falda con vuelo moderado.",
    "Las copas alineadas antes del brindis."),
  g("HC-005", "Esmeralda de Agua", "Gala", "Esmeralda", "Organza", "Princesa", 29500, "Largo", "COL-G02", "Sobre pedido", [],
    "Vestido princesa con varias capas de organza esmeralda que se mueven con el paso. Corpiño estructurado y espalda descubierta.",
    "Los estanques de un jardín botánico al amanecer."),
  g("HC-006", "Rosa de Bruma", "Cóctel", "Rosa", "Organza", "Línea A", 14200, "Midi", "COL-G02", "Disponible", [],
    "Vestido midi en organza rosa con mangas cortas de volante, ideal para bodas de día.",
    "La neblina de la mañana sobre un campo de rosas."),
  g("HC-007", "Marfil Solar", "Noche", "Marfil", "Encaje", "Sirena", 34800, "Largo", "COL-G02", "Sobre pedido", ["Capa"],
    "Vestido sirena de encaje marfil con capa ligera que cae desde los hombros.",
    "La luz del mediodía filtrada por una celosía."),
  g("HC-008", "Sastre Jardín", "Traje", "Negro", "Seda", "Recta", 21500, "Largo", "COL-G02", "Disponible", [],
    "Traje de dos piezas con saco recto y pantalón de pierna amplia en seda negra. Para quien prefiere pantalón en una gala.",
    "Los jardineros elegantes de los invernaderos victorianos.", { complementosAdmitidos: ["Bordado"] })
];

const n = (id, nombre, categoria, color, material, silueta, cola, escote, precioBase, coleccionId, disponibilidad, detallesIncluidos, descripcion, inspiracion) => ({
  id, nombre, division: "Novia", categoria, color, material, silueta, cola, escote, precioBase, coleccionId, disponibilidad,
  detallesIncluidos, descripcion, inspiracion, imagenes: img(id), activo: true
});

const prendasNovia = [
  n("BR-001", "Alba", "Ceremonia", "Marfil", "Seda", "Línea A", "Capilla", "Corazón", 48000, "COL-N01", "Sobre pedido", ["Velo"],
    "Vestido nupcial en seda marfil con escote corazón y cola capilla. Incluye velo de tul a juego.",
    "El primer rayo de luz que entra a una capilla."),
  n("BR-002", "Promesa", "Civil", "Marfil", "Satén", "Sirena", "Sin cola", "V", 31000, "COL-N01", "Disponible", [],
    "Vestido sirena para boda civil, sin cola, con escote en V y espalda con botones forrados.",
    "La firma de un acta escrita con la mejor pluma de la casa."),
  n("BR-003", "Brisa de Abril", "Recepción", "Champagne", "Organza", "Princesa", "Barrida", "Redondo", 36500, "COL-N01", "Disponible", [],
    "Vestido para la recepción en organza champagne, con falda amplia que permite bailar toda la noche.",
    "Las tardes templadas de abril en una hacienda."),
  n("BR-004", "Seda Lunar", "Ceremonia", "Marfil", "Seda", "Sirena", "Catedral", "V", 52000, "COL-N01", "Sobre pedido", ["Cristales"],
    "Vestido sirena con cola catedral y cristales distribuidos como reflejos de luna.",
    "La luna llena reflejada en el agua."),
  n("BR-005", "Catedral", "Ceremonia", "Marfil", "Encaje", "Princesa", "Catedral", "Corazón", 68000, "COL-N02", "Sobre pedido", ["Velo", "Bordado"],
    "La pieza principal de la colección: encaje completo, bordado a mano y cola catedral de cuatro metros.",
    "Los rosetones de vitral y su geometría repetida."),
  n("BR-006", "Rosa Antigua", "Ceremonia", "Rosa", "Tul bordado", "Línea A", "Capilla", "Corazón", 45000, "COL-N02", "Sobre pedido", [],
    "Vestido de novia en tul bordado rosa empolvado, para quien busca una alternativa al blanco.",
    "Las fotografías de boda coloreadas a mano."),
  n("BR-007", "Encaje del Valle", "Civil", "Champagne", "Encaje", "Sirena", "Sin cola", "Redondo", 39500, "COL-N02", "Disponible", [],
    "Vestido de encaje champagne con escote redondo y mangas que pueden añadirse en la prueba.",
    "Los manteles de encaje de las fiestas de pueblo."),
  n("BR-008", "Último Baile", "Recepción", "Marfil", "Tul bordado", "Línea A", "Barrida", "V", 33000, "COL-N02", "Disponible", ["Cristales"],
    "Vestido ligero para el cambio de la recepción, con tul bordado y cristales que brillan en la pista.",
    "El último vals, cuando ya solo quedan los amigos.")
];

const TODOS_XV = ["Bordado", "Cristales", "Capa", "Sobrefalda", "Tiara"];
const x = (id, nombre, tematica, color, material, silueta, precioBase, coleccionId, disponibilidad, complementosAdmitidos, detallesIncluidos, caracteristicas, descripcion, inspiracion) => ({
  id, nombre, division: "XV", categoria: "Vestido de XV", tematica, color, material, silueta, precioBase, coleccionId, disponibilidad,
  complementosAdmitidos, detallesIncluidos, caracteristicas, descripcion, inspiracion, imagenes: img(id), activo: true
});

const prendasXV = [
  x("XV-001", "Corona de Zafiro", "Royal Princess", "Azul royal", "Satén", "Princesa", 27500, "COL-X01", "Sobre pedido",
    TODOS_XV, ["Tiara"], ["Corsé con varillas", "Falda con crinolina"],
    "Vestido princesa en satén azul royal con corsé estructurado y tiara incluida.", "Las joyas de una corona guardadas en terciopelo."),
  x("XV-002", "Reina de Marfil", "Royal Princess", "Marfil", "Seda", "Princesa", 31000, "COL-X02", "Sobre pedido",
    TODOS_XV, ["Cristales"], ["Corsé con varillas"],
    "Vestido de seda marfil con cristales en el corpiño y falda de gran volumen.", "Los retratos de reinas pintados al óleo."),
  x("XV-003", "Jardín Secreto", "Enchanted Garden", "Esmeralda", "Tul bordado", "Princesa", 24800, "COL-X02", "Disponible",
    ["Bordado", "Capa", "Sobrefalda", "Tiara"], ["Bordado"], ["Mangas desmontables"],
    "Tul bordado esmeralda con flores aplicadas que suben por la falda. Las mangas se retiran para el baile.", "Un jardín escondido detrás de una puerta de hierro."),
  x("XV-004", "Flor de Durazno", "Enchanted Garden", "Rosa", "Organza", "Línea A", 19800, "COL-X02", "Disponible",
    ["Bordado", "Sobrefalda", "Tiara"], [], ["Mangas desmontables"],
    "Vestido línea A en organza rosa, ligero y fácil de llevar durante toda la fiesta.", "Los árboles de durazno en floración."),
  x("XV-005", "Vía Láctea", "Celestial Dreams", "Azul royal", "Tul bordado", "Princesa", 29900, "COL-X01", "Sobre pedido",
    TODOS_XV, ["Cristales"], ["Falda con crinolina"],
    "Cientos de cristales sobre tul azul que recuerdan un cielo despejado.", "La Vía Láctea vista desde la sierra."),
  x("XV-006", "Luna Champagne", "Celestial Dreams", "Champagne", "Satén", "Sirena", 23500, "COL-X01", "Disponible",
    ["Cristales", "Capa", "Tiara"], [], [],
    "Silueta sirena en satén champagne para una quinceañera que busca un estilo más adulto.", "La luna creciente sobre el horizonte."),
  x("XV-007", "Línea Pura", "Modern Elegance", "Negro", "Satén", "Sirena", 21000, "COL-X01", "Disponible",
    ["Cristales", "Capa"], [], [],
    "Vestido negro de líneas limpias, sin adornos de más. Elegancia moderna para el cambio de la noche.", "La arquitectura minimalista y sus sombras."),
  x("XV-008", "Borgoña Moderna", "Modern Elegance", "Borgoña", "Seda", "Línea A", 22400, "COL-X01", "Sobre pedido",
    ["Bordado", "Cristales", "Capa", "Tiara"], [], ["Mangas desmontables"],
    "Seda borgoña con falda línea A y mangas desmontables para pasar del vals a la pista.", "El terciopelo de los teatros antiguos."),
  x("XV-009", "Talavera", "Herencia Mexicana", "Marfil", "Tul bordado", "Princesa", 33500, "COL-X02", "Sobre pedido",
    ["Bordado", "Cristales", "Sobrefalda", "Tiara"], ["Bordado"], ["Corsé con varillas"],
    "Tul marfil con bordado inspirado en los patrones de la cerámica de talavera.", "Los azulejos de una cocina poblana."),
  x("XV-010", "Rebozo de Seda", "Herencia Mexicana", "Borgoña", "Seda", "Línea A", 26000, "COL-X02", "Sobre pedido",
    ["Bordado", "Capa", "Tiara"], ["Bordado"], [],
    "Vestido de seda borgoña con capa ligera que se lleva como rebozo sobre los hombros.", "Los rebozos de seda de Santa María del Río."),
  x("XV-011", "Primer Vals", "Romantic Dreams", "Rosa", "Tul bordado", "Princesa", 25500, "COL-X01", "Disponible",
    TODOS_XV, ["Tiara"], ["Falda con crinolina"],
    "El vestido clásico de quinceañera: tul rosa, falda amplia y tiara incluida.", "La música de una caja de recuerdos."),
  x("XV-012", "Carta de Amor", "Romantic Dreams", "Marfil", "Encaje", "Línea A", 28000, "COL-X02", "Disponible",
    TODOS_XV, [], ["Mangas desmontables"],
    "Encaje marfil con espalda de botones y mangas desmontables de tul.", "Una carta escrita a mano y guardada en un cajón.")
];

const prendas = [...prendasGala, ...prendasNovia, ...prendasXV];

const clientes = [
  { id: "CLI-001", nombre: "Mariana Ortega Salas", correo: "mariana.ortega@example.com", telefono: "+52 715 100 2001", pais: "MX" },
  { id: "CLI-002", nombre: "Daniela Rivas Peña", correo: "daniela.rivas@example.com", telefono: "+52 443 200 3002", pais: "MX" },
  { id: "CLI-003", nombre: "Jorge Luis Medina Cruz", correo: "jorge.medina@example.com", telefono: "+52 715 300 4003", pais: "MX" }
];

// Cotizaciones: el desglose se calcula con el Tarifario real
const porId = Object.fromEntries(prendas.map((p) => [p.id, Prenda.desdeJSON(p)]));
function cotizacion(id, clienteId, fecha, config) {
  const conf = new Configuracion(config);
  const prenda = conf.prendaId ? porId[conf.prendaId] : null;
  conf.validarCompleta(prenda);
  const { lineas, total } = Tarifario.calcular(conf, prenda);
  return { id, clienteId, fecha, configuracion: conf.toJSON(), desglose: lineas, totalMXN: total, conversion: null };
}

const cotizaciones = [
  cotizacion("COT-001", "CLI-003", "2026-10-30T17:20:00.000Z", {
    id: "CFG-SEED0001", prendaId: "XV-003", tipo: "XV", silueta: "Princesa", tejido: "Tul bordado", color: "Esmeralda",
    escote: "Corazón", mangas: "Corta", detalles: ["Bordado", "Tiara"], confeccion: "A medida",
    medidas: { busto: 86, cintura: 68, cadera: 94, estatura: 160 }
  }),
  cotizacion("COT-002", "CLI-001", "2026-11-15T19:05:00.000Z", {
    id: "CFG-SEED0002", prendaId: "", tipo: "Gala", silueta: "Sirena", tejido: "Seda", color: "Negro",
    escote: "V", mangas: "Sin mangas", detalles: ["Cristales", "Capa"], confeccion: "Estándar"
  })
];

const encargos = [
  { id: "ENC-001", clienteId: "CLI-003", cotizacionId: "COT-001", fechaCreacion: "2026-11-02", fechaEstimada: "2027-03-15",
    etapasCompletadas: 3, historial: [
      { etapa: "Consulta", fecha: "2026-11-02T18:00:00.000Z" },
      { etapa: "Aprobación", fecha: "2026-11-06T17:30:00.000Z" },
      { etapa: "Medidas", fecha: "2026-11-12T16:00:00.000Z" }
    ] }
];

const citas = [
  { id: "CIT-001", clienteId: "CLI-001", servicio: "Asesoría", fecha: "2026-11-20", hora: "11:00", division: "Gala",
    prendaId: "HC-001", cotizacionId: "", observaciones: "Busca vestido para una gala de fin de año.", estado: "Realizada",
    fechaRegistro: "2026-11-10T16:00:00.000Z", historial: [
      { estado: "Pendiente", fecha: "2026-11-10T16:00:00.000Z" },
      { estado: "Confirmada", fecha: "2026-11-11T15:00:00.000Z" },
      { estado: "Realizada", fecha: "2026-11-20T18:10:00.000Z" }
    ] },
  { id: "CIT-002", clienteId: "CLI-003", servicio: "Prueba", fecha: "2026-11-28", hora: "16:00", division: "XV",
    prendaId: "", cotizacionId: "COT-001", observaciones: "Primera prueba del vestido Jardín Secreto. Asiste con su hija.",
    estado: "Confirmada", fechaRegistro: "2026-11-13T17:00:00.000Z", historial: [
      { estado: "Pendiente", fecha: "2026-11-13T17:00:00.000Z" },
      { estado: "Confirmada", fecha: "2026-11-14T16:20:00.000Z" }
    ] },
  { id: "CIT-003", clienteId: "CLI-002", servicio: "Consulta de diseño", fecha: "2027-01-16", hora: "12:00", division: "Novia",
    prendaId: "BR-005", cotizacionId: "", observaciones: "Boda en octubre de 2027; le interesa la cola catedral.",
    estado: "Pendiente", fechaRegistro: "2026-11-25T20:00:00.000Z" },
  { id: "CIT-004", clienteId: "CLI-001", servicio: "Toma de medidas", fecha: "2027-01-18", hora: "10:00", division: "Gala",
    prendaId: "", cotizacionId: "COT-002", observaciones: "", estado: "Confirmada", fechaRegistro: "2026-11-26T18:00:00.000Z",
    historial: [
      { estado: "Pendiente", fecha: "2026-11-26T18:00:00.000Z" },
      { estado: "Confirmada", fecha: "2026-11-27T15:00:00.000Z" }
    ] }
];

const tecnicas = [
  { id: "TEC-001", titulo: "Bordado a mano con hilo metálico", categoria: "Bordado", imagen: FOTOS.tecnica("TEC-001"),
    descripcion: "El bordado se trabaja sobre bastidor, puntada por puntada, con hilo metálico dorado y seda. Un panel de corpiño puede llevar entre 30 y 60 horas de trabajo. Se borda antes de armar la prenda para que el dibujo continúe sobre las costuras.",
    etapas: ["Dibujo del motivo a escala real", "Transferencia del dibujo a la tela", "Montaje en bastidor", "Bordado de contornos", "Relleno y aplicación de hilo metálico", "Planchado al reverso y revisión"],
    prendas: ["HC-003", "BR-005", "XV-009"] },
  { id: "TEC-002", titulo: "Patronaje a la medida", categoria: "Patronaje", imagen: FOTOS.tecnica("TEC-002"),
    descripcion: "Cada pieza parte de un patrón base que se ajusta con las medidas de la persona. El patrón se corta primero en tela de prueba (toile) para corregir el ajuste antes de tocar la tela definitiva.",
    etapas: ["Toma de medidas", "Trazo del patrón base", "Ajuste por silueta", "Corte de la tela de prueba", "Prueba y correcciones", "Patrón final"],
    prendas: ["HC-008", "BR-002"] },
  { id: "TEC-003", titulo: "Drapeado sobre maniquí", categoria: "Drapeado", imagen: FOTOS.tecnica("TEC-003"),
    descripcion: "En lugar de dibujar en papel, la tela se prende con alfileres directamente sobre el maniquí. Así se ve cómo cae la seda antes de cortar, algo esencial en cortes al bies.",
    etapas: ["Preparación del maniquí", "Colocación de la tela al hilo o al bies", "Pliegues y fruncidos con alfileres", "Marcado de costuras", "Traslado al patrón"],
    prendas: ["HC-001", "HC-005"] },
  { id: "TEC-004", titulo: "Aplicación de encaje", categoria: "Encaje", imagen: FOTOS.tecnica("TEC-004"),
    descripcion: "El encaje se recorta siguiendo sus propios motivos y se cose a mano sobre un tul de base, de modo que las uniones no se noten. Los bordes festoneados se conservan para terminar mangas y bajos.",
    etapas: ["Selección de motivos", "Recorte siguiendo el dibujo", "Colocación sobre tul", "Puntada invisible", "Remate de festones"],
    prendas: ["BR-005", "BR-007", "XV-012"] },
  { id: "TEC-005", titulo: "Aplicaciones de cristal", categoria: "Aplicaciones", imagen: FOTOS.tecnica("TEC-005"),
    descripcion: "Los cristales se cosen uno a uno, nunca se pegan, para que resistan el movimiento del baile. Se distribuyen en degradado: más densos en el corpiño y dispersos hacia el bajo.",
    etapas: ["Diseño del degradado", "Marcado de posiciones", "Costura de cada cristal", "Revisión de firmeza"],
    prendas: ["HC-001", "BR-004", "XV-005"] },
  { id: "TEC-006", titulo: "Confección y acabados", categoria: "Confección", imagen: FOTOS.tecnica("TEC-006"),
    descripcion: "El armado final incluye forros, varillas del corsé, crinolinas y cierres ocultos. Los acabados interiores se hacen con el mismo cuidado que el exterior porque sostienen la forma de la prenda.",
    etapas: ["Unión de piezas", "Estructura interna", "Forro", "Cierres y botones", "Dobladillo a mano", "Planchado final"],
    prendas: ["XV-001", "XV-002", "BR-001"] }
];

const eventos = [
  { id: "EVT-001", titulo: "Pasarela Noche de Obsidiana", fecha: "2025-10-18", lugar: "Salón Las Acacias, Zitácuaro",
    coleccionId: "COL-G01", division: "Gala",
    descripcion: "Presentación de la colección de gala otoño-invierno 2025 con iluminación baja y música en vivo.",
    imagenes: FOTOS.evento("EVT-001"),
    prendas: ["HC-001", "HC-002", "HC-003", "HC-004"] },
  { id: "EVT-002", titulo: "Votos al atardecer", fecha: "2026-05-23", lugar: "Jardín de la Hacienda El Ocote (ficticio)",
    coleccionId: "COL-N01", division: "Novia",
    descripcion: "Desfile nupcial al aire libre durante la puesta de sol, con la colección Votos de Seda.",
    imagenes: FOTOS.evento("EVT-002"),
    prendas: ["BR-001", "BR-002", "BR-003", "BR-004"] },
  { id: "EVT-003", titulo: "Constelaciones: noche de XV", fecha: "2027-02-20", lugar: "Planetario Municipal (ficticio)",
    coleccionId: "COL-X01", division: "XV",
    descripcion: "Pasarela de vestidos de XV bajo una cúpula estrellada. Entrada libre con registro previo.",
    imagenes: FOTOS.evento("EVT-003"),
    prendas: ["XV-001", "XV-005", "XV-006", "XV-007", "XV-011"] },
  { id: "EVT-004", titulo: "Jardín de Luz en pasarela", fecha: "2027-05-15", lugar: "Invernadero del Parque Central (ficticio)",
    coleccionId: "COL-G02", division: "Gala",
    descripcion: "Presentación de la colección primavera-verano 2026 entre plantas y luz natural.",
    imagenes: FOTOS.evento("EVT-004"),
    prendas: ["HC-005", "HC-006", "HC-007", "HC-008"] }
];

const articulos = [
  { id: "ART-001", titulo: "Tendencias de gala para 2027", autor: "Paula Esquivel (redacción ficticia)", fecha: "2026-11-10", categoria: "Tendencias",
    imagen: FOTOS.articulo("ART-001"),
    resumen: "Los tonos joya, las capas ligeras y el regreso del traje sastre marcan la temporada en nuestro taller.",
    cuerpo: "Para la temporada 2027 en el taller vemos tres pedidos que se repiten. El primero son los tonos joya: esmeralda, borgoña y azul royal en lugar del negro de siempre. El segundo son las capas ligeras que caen desde los hombros y se pueden quitar para bailar. El tercero es el traje sastre para gala, cada vez más solicitado por personas que prefieren pantalón.\n\nEstas observaciones son del propio taller y no pretenden describir el mercado en general. Sirven como guía para quien está eligiendo diseño.",
    fuente: "", prendas: ["HC-002", "HC-007", "HC-008"] },
  { id: "ART-002", titulo: "Breve historia de la alta costura", autor: "Tomás Villaseñor (redacción ficticia)", fecha: "2026-09-02", categoria: "Historia",
    imagen: FOTOS.articulo("ART-002"),
    resumen: "Cómo nació en París a mediados del siglo XIX la idea de diseñar colecciones completas para una clientela particular.",
    cuerpo: "La alta costura surgió en París a mediados del siglo XIX, cuando algunos modistos empezaron a presentar colecciones propias en lugar de copiar lo que pedía cada clienta. A Charles Frederick Worth se le suele considerar pionero de esa forma de trabajar.\n\nEn Francia, «haute couture» es una denominación regulada que solo pueden usar las casas que cumplen ciertos requisitos. Por eso Solenne, que es una marca ficticia de un proyecto escolar, habla de alta costura como estilo de trabajo artesanal y no como certificación.",
    fuente: "https://es.wikipedia.org/wiki/Alta_costura", prendas: [] },
  { id: "ART-003", titulo: "Charles Frederick Worth, el modisto que firmó sus vestidos", autor: "Tomás Villaseñor (redacción ficticia)", fecha: "2026-08-15", categoria: "Diseñadores",
    imagen: FOTOS.articulo("ART-003"),
    resumen: "El diseñador inglés que trabajó en París y popularizó la idea de presentar colecciones con modelos vivos.",
    cuerpo: "Charles Frederick Worth nació en Inglaterra y desarrolló su carrera en París. Se le atribuye haber popularizado que el diseñador decidiera el estilo de la colección y la presentara con modelos, en lugar de solo ejecutar los encargos de cada clienta.\n\nEn nuestro taller recordamos su historia cada vez que firmamos la etiqueta interior de un vestido: la idea de que una prenda tiene autoría.",
    fuente: "https://es.wikipedia.org/wiki/Charles_Frederick_Worth", prendas: [] },
  { id: "ART-004", titulo: "Del papel al patrón digital", autor: "Lucía Barragán (redacción ficticia)", fecha: "2026-10-05", categoria: "Tecnología",
    imagen: FOTOS.articulo("ART-004"),
    resumen: "Escanear patrones y probar siluetas en pantalla ahorra tela, pero la prueba en el cuerpo sigue siendo indispensable.",
    cuerpo: "Digitalizar los patrones permite guardarlos, ajustarlos y reutilizarlos sin que el papel se desgaste. En este proyecto, el Atelier Privé hace algo parecido con un boceto que cambia según la silueta, el color y los complementos.\n\nAun así, ningún programa sustituye la prueba en persona: la tela real se mueve distinto en cada cuerpo.",
    fuente: "", prendas: ["XV-003"] },
  { id: "ART-005", titulo: "Un vestido para más de una noche", autor: "Paula Esquivel (redacción ficticia)", fecha: "2026-07-20", categoria: "Sostenibilidad",
    imagen: FOTOS.articulo("ART-005"),
    resumen: "Mangas desmontables, capas y sobrefaldas permiten transformar un vestido y usarlo en otras celebraciones.",
    cuerpo: "Una manera sencilla de que un vestido de fiesta se use más es diseñarlo por partes. Las mangas desmontables, las capas y las sobrefaldas cambian la silueta sin coser nada nuevo.\n\nTambién conservamos los retazos de tela para forrar botones y hacer accesorios a juego.",
    fuente: "", prendas: ["XV-003", "XV-008", "XV-012"] },
  { id: "ART-006", titulo: "Bordados que cuentan de dónde venimos", autor: "Lucía Barragán (redacción ficticia)", fecha: "2026-06-12", categoria: "Moda mexicana",
    imagen: FOTOS.articulo("ART-006"),
    resumen: "La colección Raíces y Coronas toma motivos de la talavera y del rebozo para vestidos de XV.",
    cuerpo: "México tiene una tradición textil enorme y diversa. En la colección Raíces y Coronas nos inspiramos en dos referencias muy conocidas: los dibujos de la talavera poblana y la forma de llevar el rebozo sobre los hombros.\n\nNo copiamos diseños de ninguna comunidad: creamos motivos propios inspirados en esas formas, y lo decimos así.",
    fuente: "", prendas: ["XV-009", "XV-010"] }
];

const favoritos = { "CLI-001": ["HC-001", "HC-007"], "CLI-002": [], "CLI-003": ["XV-003"] };

const datos = { prendas, colecciones, clientes, citas, cotizaciones, encargos, tecnicas, eventos, articulos, favoritos };

// Validación completa con el modelo antes de escribir
const casa = CasaDeModas.desdeJSON(datos);
const ind = casa.indicadores();
if (ind.prendasPorDivision.Gala !== 8 || ind.prendasPorDivision.Novia !== 8 || ind.prendasPorDivision.XV !== 12) {
  throw new Error("Las semillas deben tener 8 de gala, 8 de novia y 12 de XV.");
}
writeFileSync(new URL("../data/semillas.json", import.meta.url), JSON.stringify({ version: 1, ...casa.toJSON() }, null, 2));
console.log("Semillas válidas:", casa.conteos(), "COT-001 =", cotizaciones[0].totalMXN, "COT-002 =", cotizaciones[1].totalMXN);
