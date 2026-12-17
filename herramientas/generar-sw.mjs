/**
 * generar-sw.mjs
 * Escribe sw.js (service worker) con la lista de archivos que se guardan
 * para que la aplicación abra sin internet. La versión es un hash del
 * contenido: si cambia cualquier archivo, el navegador instala la nueva.
 *
 * Uso:  node herramientas/generar-sw.mjs   (después de cambiar archivos)
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const incluir = ["index.html", "manifest.webmanifest", "css", "js", "data", "recursos/fuentes", "recursos/imagenes/marca", "recursos/fotos/ia"];
const extensiones = /\.(html|webmanifest|css|js|json|woff2|svg|png|jpg|jpeg|webp)$/i;

function recorrer(ruta) {
  const completa = join(raiz, ruta);
  if (statSync(completa).isFile()) return [ruta];
  return readdirSync(completa).flatMap((nombre) => recorrer(join(ruta, nombre)));
}

const archivos = incluir.flatMap(recorrer).filter((r) => extensiones.test(r)).map((r) => relative(raiz, join(raiz, r)).split("\\").join("/")).sort();
const hash = createHash("sha256");
archivos.forEach((a) => hash.update(a).update(readFileSync(join(raiz, a))));
const version = hash.digest("hex").slice(0, 10);

const plantilla = readFileSync(join(raiz, "herramientas/sw.plantilla.js"), "utf8");
const salida = plantilla
  .replace("__VERSION__", version)
  .replace("__ARCHIVOS__", JSON.stringify(["./", ...archivos.map((a) => `./${a}`)], null, 2));
writeFileSync(join(raiz, "sw.js"), salida);
console.log(`sw.js escrito: versión ${version}, ${archivos.length} archivos.`);
