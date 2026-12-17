/**
 * DatosService.js
 * Carga las semillas JSON con fetch desde el servidor HTTP.
 * El navegador nunca sobrescribe este archivo: los cambios se guardan
 * en localStorage mediante StorageService.
 */

export class DatosService {
  #url;

  constructor(url = "data/semillas.json") {
    this.#url = url;
  }

  async cargarSemillas() {
    let respuesta;
    try {
      respuesta = await fetch(this.#url, { cache: "no-cache" });
    } catch (error) {
      throw new Error("No se pudieron descargar los datos iniciales. Abre el proyecto con un servidor HTTP (por ejemplo Live Server).");
    }
    if (!respuesta.ok) {
      throw new Error(`El servidor respondió ${respuesta.status} al pedir los datos iniciales.`);
    }
    try {
      return await respuesta.json();
    } catch (error) {
      throw new Error("El archivo de datos iniciales no es JSON válido.");
    }
  }
}
