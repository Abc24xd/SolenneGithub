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
const VERSION = "__VERSION__";
const CACHE = `solenne-${VERSION}`;
const ARCHIVOS = __ARCHIVOS__;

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
