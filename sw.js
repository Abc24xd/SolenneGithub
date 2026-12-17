/**
 * sw.js (service worker de Solenne). ARCHIVO GENERADO: no se edita a mano,
 * se vuelve a crear con `node herramientas/generar-sw.mjs`.
 *
 * Estrategias:
 *  - Al instalarse guarda el «cascarón» de la app (HTML, CSS, JS, fuentes,
 *    datos iniciales e imágenes), para abrir sin internet.
 *  - Páginas, código y datos: primero la red (así siempre se ve la versión
 *    más nueva) y, si no hay conexión, la copia guardada.
 *  - Fotos: primero la copia guardada (no cambian), y si falta, la red.
 *  - Video y APIs externas (Frankfurter, CountriesNow): no se interceptan;
 *    la aplicación ya maneja sus errores y su caché propia.
 */
const VERSION = "0fc3cda638";
const CACHE = `solenne-${VERSION}`;
const ARCHIVOS = [
  "./",
  "./css/estilos.css",
  "./css/layout.css",
  "./css/moderno.css",
  "./css/responsive.css",
  "./data/semillas.json",
  "./index.html",
  "./js/app.js",
  "./js/componentes/Avisos.js",
  "./js/componentes/BarraComparar.js",
  "./js/componentes/Boceto.js",
  "./js/componentes/BuscadorGlobal.js",
  "./js/componentes/CompartirCotizacion.js",
  "./js/componentes/Dialogo.js",
  "./js/componentes/Filtros.js",
  "./js/componentes/Formulario.js",
  "./js/componentes/Galeria.js",
  "./js/componentes/TarjetaPrenda.js",
  "./js/componentes/Visor.js",
  "./js/componentes/dom.js",
  "./js/core/Comparador.js",
  "./js/core/EstadoAplicacion.js",
  "./js/core/Fotos.js",
  "./js/core/GestorVistas.js",
  "./js/core/Marca.js",
  "./js/core/Tema.js",
  "./js/modelo/AsesorVirtual.js",
  "./js/modelo/CasaDeModas.js",
  "./js/modelo/Catalogos.js",
  "./js/modelo/Cita.js",
  "./js/modelo/Cliente.js",
  "./js/modelo/Coleccion.js",
  "./js/modelo/Configuracion.js",
  "./js/modelo/ContenidoEditorial.js",
  "./js/modelo/Cotizacion.js",
  "./js/modelo/Encargo.js",
  "./js/modelo/Prenda.js",
  "./js/modelo/Tarifario.js",
  "./js/modelo/Validacion.js",
  "./js/servicios/ClienteHttp.js",
  "./js/servicios/DatosService.js",
  "./js/servicios/MonedaService.js",
  "./js/servicios/PaisesService.js",
  "./js/servicios/StorageService.js",
  "./js/vistas/Vista.js",
  "./js/vistas/VistaAsesor.js",
  "./js/vistas/VistaAtelier.js",
  "./js/vistas/VistaCatalogo.js",
  "./js/vistas/VistaColecciones.js",
  "./js/vistas/VistaFichaPrenda.js",
  "./js/vistas/VistaMaison.js",
  "./js/vistas/VistaMiMaison.js",
  "./js/vistas/VistaSalon.js",
  "./js/vistas/VistasEditoriales.js",
  "./js/vistas/admin/VistaCrud.js",
  "./js/vistas/admin/VistasAdminCatalogos.js",
  "./js/vistas/admin/VistasAdminOperacion.js",
  "./manifest.webmanifest",
  "./recursos/fotos/ia/ART-001.jpg",
  "./recursos/fotos/ia/ART-002.jpg",
  "./recursos/fotos/ia/ART-003.jpg",
  "./recursos/fotos/ia/ART-004.jpg",
  "./recursos/fotos/ia/ART-005.jpg",
  "./recursos/fotos/ia/ART-006.jpg",
  "./recursos/fotos/ia/BR-001-detalle.jpg",
  "./recursos/fotos/ia/BR-001.jpg",
  "./recursos/fotos/ia/BR-002-detalle.jpg",
  "./recursos/fotos/ia/BR-002.jpg",
  "./recursos/fotos/ia/BR-003-detalle.jpg",
  "./recursos/fotos/ia/BR-003.jpg",
  "./recursos/fotos/ia/BR-004-detalle.jpg",
  "./recursos/fotos/ia/BR-004.jpg",
  "./recursos/fotos/ia/BR-005-detalle.jpg",
  "./recursos/fotos/ia/BR-005.jpg",
  "./recursos/fotos/ia/BR-006-detalle.jpg",
  "./recursos/fotos/ia/BR-006.jpg",
  "./recursos/fotos/ia/BR-007-detalle.jpg",
  "./recursos/fotos/ia/BR-007.jpg",
  "./recursos/fotos/ia/BR-008-detalle.jpg",
  "./recursos/fotos/ia/BR-008.jpg",
  "./recursos/fotos/ia/COL-G01.jpg",
  "./recursos/fotos/ia/COL-G02.jpg",
  "./recursos/fotos/ia/COL-N01.jpg",
  "./recursos/fotos/ia/COL-N02.jpg",
  "./recursos/fotos/ia/COL-X01.jpg",
  "./recursos/fotos/ia/COL-X02.jpg",
  "./recursos/fotos/ia/EVT-001.jpg",
  "./recursos/fotos/ia/EVT-002.jpg",
  "./recursos/fotos/ia/EVT-003.jpg",
  "./recursos/fotos/ia/EVT-004.jpg",
  "./recursos/fotos/ia/HC-001-detalle.jpg",
  "./recursos/fotos/ia/HC-001.jpg",
  "./recursos/fotos/ia/HC-002-detalle.jpg",
  "./recursos/fotos/ia/HC-002.jpg",
  "./recursos/fotos/ia/HC-003-detalle.jpg",
  "./recursos/fotos/ia/HC-003.jpg",
  "./recursos/fotos/ia/HC-004-detalle.jpg",
  "./recursos/fotos/ia/HC-004.jpg",
  "./recursos/fotos/ia/HC-005-detalle.jpg",
  "./recursos/fotos/ia/HC-005.jpg",
  "./recursos/fotos/ia/HC-006-detalle.jpg",
  "./recursos/fotos/ia/HC-006.jpg",
  "./recursos/fotos/ia/HC-007-detalle.jpg",
  "./recursos/fotos/ia/HC-007.jpg",
  "./recursos/fotos/ia/HC-008-detalle.jpg",
  "./recursos/fotos/ia/HC-008.jpg",
  "./recursos/fotos/ia/TEC-001.jpg",
  "./recursos/fotos/ia/TEC-002.jpg",
  "./recursos/fotos/ia/TEC-003.jpg",
  "./recursos/fotos/ia/TEC-004.jpg",
  "./recursos/fotos/ia/TEC-005.jpg",
  "./recursos/fotos/ia/TEC-006.jpg",
  "./recursos/fotos/ia/XV-001-detalle.jpg",
  "./recursos/fotos/ia/XV-001.jpg",
  "./recursos/fotos/ia/XV-002-detalle.jpg",
  "./recursos/fotos/ia/XV-002.jpg",
  "./recursos/fotos/ia/XV-003-detalle.jpg",
  "./recursos/fotos/ia/XV-003.jpg",
  "./recursos/fotos/ia/XV-004-detalle.jpg",
  "./recursos/fotos/ia/XV-004.jpg",
  "./recursos/fotos/ia/XV-005-detalle.jpg",
  "./recursos/fotos/ia/XV-005.jpg",
  "./recursos/fotos/ia/XV-006-detalle.jpg",
  "./recursos/fotos/ia/XV-006.jpg",
  "./recursos/fotos/ia/XV-007-detalle.jpg",
  "./recursos/fotos/ia/XV-007.jpg",
  "./recursos/fotos/ia/XV-008-detalle.jpg",
  "./recursos/fotos/ia/XV-008.jpg",
  "./recursos/fotos/ia/XV-009-detalle.jpg",
  "./recursos/fotos/ia/XV-009.jpg",
  "./recursos/fotos/ia/XV-010-detalle.jpg",
  "./recursos/fotos/ia/XV-010.jpg",
  "./recursos/fotos/ia/XV-011-detalle.jpg",
  "./recursos/fotos/ia/XV-011.jpg",
  "./recursos/fotos/ia/XV-012-detalle.jpg",
  "./recursos/fotos/ia/XV-012.jpg",
  "./recursos/fuentes/bodoni-moda-latin-wght-italic.woff2",
  "./recursos/fuentes/bodoni-moda-latin-wght-normal.woff2",
  "./recursos/fuentes/jost-latin-wght-normal.woff2",
  "./recursos/imagenes/marca/favicon.svg",
  "./recursos/imagenes/marca/icono-192.png",
  "./recursos/imagenes/marca/icono-512.png",
  "./recursos/imagenes/marca/icono-redondeado-192.png",
  "./recursos/imagenes/marca/monograma.svg"
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c.startsWith("solenne-") && c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()));
});

async function primeroRed(peticion) {
  const cache = await caches.open(CACHE);
  try {
    const respuesta = await fetch(peticion);
    if (respuesta.ok) cache.put(peticion, respuesta.clone());
    return respuesta;
  } catch (error) {
    const guardada = await cache.match(peticion, { ignoreSearch: true })
      ?? (peticion.mode === "navigate" ? await cache.match("./index.html") : undefined);
    if (guardada) return guardada;
    throw error;
  }
}

async function primeroCache(peticion) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(peticion);
  if (guardada) return guardada;
  const respuesta = await fetch(peticion);
  if (respuesta.ok) cache.put(peticion, respuesta.clone());
  return respuesta;
}

self.addEventListener("fetch", (evento) => {
  const peticion = evento.request;
  const url = new URL(peticion.url);
  if (peticion.method !== "GET" || url.origin !== self.location.origin) return; // APIs externas: a la red
  if (peticion.headers.has("range") || url.pathname.endsWith(".mp4")) return;   // video: lo maneja el navegador
  const esFoto = /\/recursos\/(fotos|imagenes)\//.test(url.pathname);
  evento.respondWith(esFoto ? primeroCache(peticion) : primeroRed(peticion));
});
