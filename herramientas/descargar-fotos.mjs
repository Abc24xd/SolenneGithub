/**
 * herramientas/descargar-fotos.mjs
 * Descarga todas las fotos de Pexels a recursos/fotos/ para que el proyecto
 * funcione sin internet y cumpla con «imágenes locales» (RF-SAV-04).
 *
 * Uso (desde la carpeta del proyecto, con Node 18 o más reciente):
 *   node herramientas/descargar-fotos.mjs
 *
 * Al terminar cambia USAR_LOCALES a true en js/core/Fotos.js y vuelve a
 * generar data/semillas.json con las rutas locales. Después, en la página,
 * usa Backstage > Gestión de datos > Restablecer datos de demostración
 * (o borra los datos del sitio) para que el navegador lea las semillas nuevas.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { idsUsados, pexels } from "../js/core/Fotos.js";

const carpeta = new URL("../recursos/fotos/", import.meta.url);
mkdirSync(carpeta, { recursive: true });

const ids = idsUsados();
let fallidas = 0;
for (const ref of ids) {
  const [id, ext] = ref.split(".");
  const nombre = `${id}.${ext === "png" ? "png" : "jpg"}`;
  const destino = new URL(nombre, carpeta);
  if (existsSync(destino)) { console.log(`Ya existe ${nombre}`); continue; }
  const url = pexels(ref, 1200);
  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    writeFileSync(destino, Buffer.from(await respuesta.arrayBuffer()));
    console.log(`Descargada ${nombre}`);
  } catch (error) {
    fallidas += 1;
    console.error(`No se pudo descargar ${nombre}: ${error.message}`);
  }
}

if (fallidas > 0) {
  console.error(`\n${fallidas} foto(s) no se descargaron. Vuelve a ejecutar el script; no se cambió nada más.`);
  process.exit(1);
}

const rutaFotos = new URL("../js/core/Fotos.js", import.meta.url);
writeFileSync(rutaFotos, readFileSync(rutaFotos, "utf8").replace("export const USAR_LOCALES = false;", "export const USAR_LOCALES = true;"));
execFileSync(process.execPath, [fileURLToPath(new URL("./generar-semillas.mjs", import.meta.url))], { stdio: "inherit" });
console.log(`\nListo: ${ids.length} fotos en recursos/fotos/ y semillas con rutas locales.`);
