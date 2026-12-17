/**
 * PaisesService.js
 * Catálogo de países de CountriesNow para el formulario de citas:
 * llena la lista de países de residencia y propone la lada telefónica.
 *
 * Endpoint: GET https://countriesnow.space/api/v0.1/countries/codes
 * Respuesta: { "error": false, "msg": "...", "data": [{ "name": "Mexico", "code": "MX", "dial_code": "+52" }, ...] }
 * No requiere clave y permite peticiones desde el navegador (CORS).
 * Antes se usaba REST Countries v3.1, pero desde 2026 bloquea las peticiones
 * del navegador si no se envía una clave privada con el origen autorizado, y la
 * especificación prohíbe incrustar claves.
 * El nombre en español se obtiene con Intl.DisplayNames y la bandera se arma
 * con el código ISO (indicadores regionales Unicode).
 *
 * Los registros se normalizan a { codigo, nombre, lada, bandera }. Si el
 * servicio no responde se usa la caché o una lista local, y se indica cuál.
 */
import { obtenerJSON, ErrorServicio } from "./ClienteHttp.js";

export const PAISES_LOCALES = Object.freeze([
  { codigo: "MX", nombre: "México", lada: "+52", bandera: "" },
  { codigo: "US", nombre: "Estados Unidos", lada: "+1", bandera: "" },
  { codigo: "CA", nombre: "Canadá", lada: "+1", bandera: "" },
  { codigo: "GT", nombre: "Guatemala", lada: "+502", bandera: "" },
  { codigo: "CO", nombre: "Colombia", lada: "+57", bandera: "" },
  { codigo: "AR", nombre: "Argentina", lada: "+54", bandera: "" },
  { codigo: "CL", nombre: "Chile", lada: "+56", bandera: "" },
  { codigo: "ES", nombre: "España", lada: "+34", bandera: "" }
]);

let nombres = null;
function nombreEnEspanol(codigo) {
  try {
    nombres ??= new Intl.DisplayNames(["es-MX", "es"], { type: "region" });
    const nombre = nombres.of(codigo);
    return nombre && nombre !== codigo ? nombre : null;
  } catch (error) {
    return null;
  }
}

/** Bandera emoji a partir del código ISO de dos letras. */
function banderaDe(codigo) {
  return String.fromCodePoint(...[...codigo].map((letra) => 0x1f1e6 + letra.charCodeAt(0) - 65));
}

export class PaisesService {
  #url;
  #claveCache;
  #almacen;

  constructor({
    url = "https://countriesnow.space/api/v0.1/countries/codes",
    claveCache = "solenne-cache-paises",
    almacen = globalThis.localStorage
  } = {}) {
    this.#url = url;
    this.#claveCache = claveCache;
    this.#almacen = almacen;
  }

  get url() { return this.#url; }

  /** Convierte un registro de la API a nuestro formato; null si no sirve. */
  static normalizar(registro) {
    const codigo = registro?.code;
    if (typeof codigo !== "string" || !/^[A-Z]{2}$/.test(codigo)) return null;
    const nombre = nombreEnEspanol(codigo) ?? registro?.name;
    if (typeof nombre !== "string" || nombre.trim() === "") return null;
    const lada = typeof registro?.dial_code === "string" ? registro.dial_code.replace(/\s+/g, "") : "";
    return { codigo, nombre: nombre.trim(), lada: /^\+\d{1,4}$/.test(lada) ? lada : "", bandera: banderaDe(codigo) };
  }

  /**
   * @returns {Promise<{paises: Array, origen: "api"|"cache"|"local", aviso?: string}>}
   */
  async obtenerPaises({ senal = null } = {}) {
    try {
      const json = await obtenerJSON(this.#url, { senal });
      if (!json || json.error === true || !Array.isArray(json.data)) throw new ErrorServicio("datos", "La respuesta de países no trae la lista esperada.");
      const vistos = new Set();
      const paises = json.data.map(PaisesService.normalizar).filter((p) => p && !vistos.has(p.codigo) && vistos.add(p.codigo))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      if (paises.length < 10) throw new ErrorServicio("datos", "La lista de países llegó incompleta.");
      this.#guardarCache(paises);
      return { paises, origen: "api" };
    } catch (error) {
      if (error instanceof ErrorServicio && error.tipo === "cancelado") throw error;
      const cache = this.#leerCache();
      if (cache) {
        return { paises: cache.paises, origen: "cache", aviso: `${error.message} Se usa la lista guardada el ${new Date(cache.guardadoEn).toLocaleDateString("es-MX")}.` };
      }
      return { paises: [...PAISES_LOCALES], origen: "local", aviso: `${error.message} Se usa una lista local reducida.` };
    }
  }

  #leerCache() {
    try {
      const datos = JSON.parse(this.#almacen.getItem(this.#claveCache) ?? "null");
      return datos && Array.isArray(datos.paises) && datos.paises.length > 0 ? datos : null;
    } catch (error) {
      return null;
    }
  }

  #guardarCache(paises) {
    try {
      this.#almacen.setItem(this.#claveCache, JSON.stringify({ guardadoEn: new Date().toISOString(), paises }));
    } catch (error) {
      /* caché opcional */
    }
  }
}
