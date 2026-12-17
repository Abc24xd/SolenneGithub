/**
 * Fotos.js
 * Catálogo central de fotografías. Todas las imágenes del sitio salen de aquí
 * (semillas, portada y diseños nuevos de Backstage).
 *
 * Fuente: Pexels (https://www.pexels.com). Licencia Pexels: uso gratuito,
 * comercial y no comercial, sin atribución obligatoria. Son fotos de
 * referencia: muestran el estilo de cada pieza, no el diseño exacto.
 *
 * Para usar fotos propias (por ejemplo, generadas con Leonardo AI):
 *  - Guarda el archivo en recursos/fotos/ y escribe aquí su ruta local
 *    (ej. "recursos/fotos/HC-001-frente.jpg"), o
 *  - edita la imagen del diseño desde Backstage.
 * `node herramientas/descargar-fotos.mjs` descarga todas las fotos a
 * recursos/fotos/ y deja el proyecto sin depender de internet.
 */

/**
 * false: las fotos se cargan desde Pexels por enlace.
 * true: se usan las copias de recursos/fotos/ (las deja listas descargar-fotos.mjs).
 */
export const USAR_LOCALES = false;

/*
 * Cada foto se identifica por su número de Pexels. Casi todas son JPEG;
 * las que Pexels guarda como PNG llevan la extensión: "9004584.png".
 * Todas las direcciones se verificaron contra las páginas de Pexels.
 */
const archivo = (ref) => {
  const [id, ext = "jpeg"] = String(ref).split(".");
  return { id, ext };
};

/** URL (o ruta local) de una foto de Pexels por su número, con el ancho pedido. */
export const pexels = (ref, ancho = 900) => {
  const { id, ext } = archivo(ref);
  return USAR_LOCALES
    ? `recursos/fotos/${id}.${ext === "png" ? "png" : "jpg"}`
    : `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${ext}?auto=compress&cs=tinysrgb&w=${ancho}`;
};

/** Dos fotos por diseño: [principal, segunda vista]. */
const PRENDAS = {
  // Haute Couture (gala, noche, cóctel, traje)
  "HC-001": [33665482, 14801160],
  "HC-002": [28115171, 18457620],
  "HC-003": [36259252, 14806357],
  "HC-004": [14801145, 30075298],
  "HC-005": [20671497, 20264904],
  "HC-006": [31649554, 31205525],
  "HC-007": [34362937, 35205921],
  "HC-008": [36484360, 27691960],
  // Bridal Couture
  "BR-001": [14793041, 15120548],
  "BR-002": [39613157, 40720662],
  "BR-003": [27379786, 8910882],
  "BR-004": [8770911, 4637461],
  "BR-005": [18610536, 11439356],
  "BR-006": [6652684, 752823],
  "BR-007": [29995659, 5860429],
  "BR-008": [14358523, 36553761],
  // Quinceañera Couture
  "XV-001": [27367991, 29886212],
  "XV-002": [6639599, 36240511],
  "XV-003": [35047203, 17731609],
  "XV-004": [20017822, 18687702],
  "XV-005": [16999949, 33114164],
  "XV-006": [19673672, 12700305],
  "XV-007": ["28439500.png", 16497419],
  "XV-008": [31303410, 19726278],
  "XV-009": [5824378, 16744697],
  "XV-010": [31303402, 31331094],
  "XV-011": [40607537, 32274281],
  "XV-012": [8630202, 20017829]
};

const COLECCIONES = {
  "COL-G01": 17559253, "COL-G02": 6234216,
  "COL-N01": 7612730, "COL-N02": 20194301,
  "COL-X01": 8467349, "COL-X02": 31303411
};

const TECNICAS = {
  "TEC-001": 12991912, // bordado con pedrería
  "TEC-002": 7147570,  // trazado de patrón
  "TEC-003": 17259521, // prenda sobre maniquí
  "TEC-004": 33187300, // aplicación de encaje
  "TEC-005": 20745887, // bordado sobre tela negra
  "TEC-006": 6461121   // corte y confección
};

const EVENTOS = {
  "EVT-001": [9509647, 9509649, 13057761],
  "EVT-002": [27912970, 32498329, "9004583.png"],
  "EVT-003": [17931439, 16999946, 18310612],
  "EVT-004": [1655841, 13057811, 1343524]
};

const ARTICULOS = {
  "ART-001": 13057769, "ART-002": 8769327, "ART-003": 6665034,
  "ART-004": 15177559, "ART-005": 39873870, "ART-006": 39872255
};

const GENERICAS = { Gala: [32678845, 41398141], Novia: [14793041, 39613157], XV: [20017822, 40607537] };

/** Todas las fotos usadas (para descargarlas). */
export const idsUsados = () => [...new Set([39873868,
  ...Object.values(PRENDAS).flat(), ...Object.values(COLECCIONES), ...Object.values(TECNICAS),
  ...Object.values(EVENTOS).flat(), ...Object.values(ARTICULOS), ...Object.values(GENERICAS).flat()].map(String))];

/*
 * Imágenes generadas con Leonardo AI a partir del texto de cada diseño y de
 * cada sección (instrucciones en el documento del equipo). Están en
 * recursos/fotos/ia/ y se llaman igual que el id: HC-001.jpg, COL-G01.jpg…
 * Cada diseño usa su imagen completa y un acercamiento («-detalle»); cada
 * evento usa su imagen y la de la colección que presenta.
 */
const ia = (nombre) => `recursos/fotos/ia/${nombre}.jpg`;
const COLECCION_DEL_EVENTO = { "EVT-001": "COL-G01", "EVT-002": "COL-N01", "EVT-003": "COL-X01", "EVT-004": "COL-G02" };

/** Ids con imagen de Leonardo AI; los demás siguen usando su foto de Pexels. */
const CON_IA = new Set([
  ...Object.keys(PRENDAS), ...Object.keys(COLECCIONES), ...Object.keys(TECNICAS),
  ...Object.keys(EVENTOS), ...Object.keys(ARTICULOS)
]);

export const FOTOS = Object.freeze({
  portada: pexels(39873868, 1600),
  prenda: (id) => CON_IA.has(id) ? [ia(id), ia(`${id}-detalle`)] : (PRENDAS[id] ?? []).map((n) => pexels(n)),
  coleccion: (id) => CON_IA.has(id) ? ia(id) : pexels(COLECCIONES[id], 1200),
  tecnica: (id) => CON_IA.has(id) ? ia(id) : pexels(TECNICAS[id], 1200),
  evento: (id) => CON_IA.has(id) ? [ia(id), ia(COLECCION_DEL_EVENTO[id])] : (EVENTOS[id] ?? []).map((n) => pexels(n, 1200)),
  articulo: (id) => CON_IA.has(id) ? ia(id) : pexels(ARTICULOS[id], 1200)
});

/**
 * Video de la pasarela en La Maison. Pon aquí la ruta del archivo cuando lo
 * tengas, por ejemplo "recursos/video/pasarela.mp4". Con null se muestra una foto.
 */
export const VIDEO_PASARELA = "recursos/video/pasarela.mp4";

/** Foto que se usa si otra no carga. */
export const FOTO_RESPALDO = pexels(32678845);

/** Fotos que reciben los diseños nuevos creados en Backstage. */
export const FOTOS_GENERICAS = Object.freeze({
  Gala: GENERICAS.Gala.map((n) => pexels(n)),
  Novia: GENERICAS.Novia.map((n) => pexels(n)),
  XV: GENERICAS.XV.map((n) => pexels(n))
});
