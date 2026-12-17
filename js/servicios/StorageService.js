/**
 * StorageService.js
 * Guarda el estado de negocio en localStorage como un objeto JSON versionado:
 * { version, guardadoEn, datos, preferencias }.
 * Nunca lanza errores hacia la interfaz: devuelve un resultado que indica
 * si se guardó o si el cambio quedó solo en memoria.
 */

export const VERSION_DATOS = 1;

export class StorageService {
  #clave;
  #almacen;

  constructor(clave = "solenne-atelier-v5", almacen = globalThis.localStorage) {
    this.#clave = clave;
    this.#almacen = almacen;
  }

  get clave() { return this.#clave; }

  /**
   * @returns {{estado: "vacio"|"ok"|"corrupto"|"sin-acceso", contenido?: object, error?: string}}
   */
  cargar() {
    let texto;
    try {
      texto = this.#almacen.getItem(this.#clave);
    } catch (error) {
      return { estado: "sin-acceso", error: "El navegador no permite leer el almacenamiento local." };
    }
    if (texto === null) return { estado: "vacio" };
    try {
      const contenido = JSON.parse(texto);
      if (!contenido || typeof contenido !== "object" || contenido.version !== VERSION_DATOS || typeof contenido.datos !== "object") {
        return { estado: "corrupto", error: "Los datos guardados tienen una versión o estructura desconocida." };
      }
      return { estado: "ok", contenido };
    } catch (error) {
      return { estado: "corrupto", error: "Los datos guardados no son JSON válido." };
    }
  }

  /** @returns {{ok: boolean, guardadoEn?: string, error?: string}} */
  guardar(datos, preferencias = {}) {
    const guardadoEn = new Date().toISOString();
    try {
      const texto = JSON.stringify({ version: VERSION_DATOS, guardadoEn, datos, preferencias });
      this.#almacen.setItem(this.#clave, texto);
      return { ok: true, guardadoEn };
    } catch (error) {
      const cuota = error && (error.name === "QuotaExceededError" || error.code === 22);
      return {
        ok: false,
        error: cuota
          ? "El almacenamiento del navegador está lleno. El cambio quedó solo en memoria."
          : "No se pudo guardar en este navegador. El cambio quedó solo en memoria."
      };
    }
  }

  /** Respalda el contenido dañado con otra clave antes de reemplazarlo. */
  apartarDanado() {
    try {
      const texto = this.#almacen.getItem(this.#clave);
      if (texto !== null) this.#almacen.setItem(`${this.#clave}-danado`, texto);
    } catch (error) {
      /* si tampoco se puede, se continúa: la interfaz ya avisó */
    }
  }

  borrar() {
    try {
      this.#almacen.removeItem(this.#clave);
      return true;
    } catch (error) {
      return false;
    }
  }
}
