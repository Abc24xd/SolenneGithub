/**
 * MonedaService.js
 * Convierte importes de MXN a USD o EUR con la API pública Frankfurter
 * (datos del Banco Central Europeo). Sin claves privadas.
 *
 * Endpoint: GET {urlBase}/latest?base=MXN&symbols=USD
 * Respuesta: { "amount": 1.0, "base": "MXN", "date": "AAAA-MM-DD", "rates": { "USD": 0.05 } }
 *
 * Guarda la última tasa válida por moneda en una caché SEPARADA de los datos
 * de negocio. Si la API falla, ofrece ese respaldo indicando su antigüedad.
 */
import { obtenerJSON, ErrorServicio } from "./ClienteHttp.js";

export const MONEDAS = Object.freeze(["USD", "EUR"]);

export class MonedaService {
  #urlBase;
  #claveCache;
  #almacen;

  constructor({ urlBase = "https://api.frankfurter.dev/v1", claveCache = "solenne-cache-tasas", almacen = globalThis.localStorage } = {}) {
    this.#urlBase = urlBase.replace(/\/$/, "");
    this.#claveCache = claveCache;
    this.#almacen = almacen;
  }

  get fuente() { return "Frankfurter (Banco Central Europeo)"; }
  get urlBase() { return this.#urlBase; }

  /** URL exacta que se consulta (útil para la documentación y las pruebas). */
  urlTasa(moneda) {
    return `${this.#urlBase}/latest?base=MXN&symbols=${moneda}`;
  }

  /**
   * Consulta la tasa MXN → moneda.
   * @returns {Promise<{moneda, tasa, fechaReferencia, fuente, consultadaEn, origen: "api"}>}
   */
  async obtenerTasa(moneda, { senal = null } = {}) {
    if (!MONEDAS.includes(moneda)) {
      throw new ErrorServicio("datos", "Moneda no soportada.");
    }
    const json = await obtenerJSON(this.urlTasa(moneda), { senal });
    const tasa = json?.rates?.[moneda];
    if (json?.base !== "MXN" || typeof tasa !== "number" || !Number.isFinite(tasa) || tasa <= 0 || typeof json?.date !== "string") {
      throw new ErrorServicio("datos", "La respuesta no trae una tasa válida para la moneda pedida.");
    }
    const resultado = {
      moneda, tasa, fechaReferencia: json.date, fuente: this.fuente,
      consultadaEn: new Date().toISOString(), origen: "api"
    };
    this.#guardarRespaldo(resultado);
    return resultado;
  }

  /** Multiplica el total en MXN por la tasa y redondea a dos decimales. */
  static convertir(totalMXN, tasa) {
    return Math.round(totalMXN * tasa * 100) / 100;
  }

  #leerCache() {
    try {
      const datos = JSON.parse(this.#almacen.getItem(this.#claveCache) ?? "{}");
      return datos && typeof datos === "object" ? datos : {};
    } catch (error) {
      return {};
    }
  }

  #guardarRespaldo(registro) {
    try {
      const cache = this.#leerCache();
      cache[registro.moneda] = registro;
      this.#almacen.setItem(this.#claveCache, JSON.stringify(cache));
    } catch (error) {
      /* la caché es opcional: si no se puede guardar, la conversión sigue funcionando */
    }
  }

  /** Última tasa válida guardada, marcada como respaldo, o null. */
  respaldo(moneda) {
    const registro = this.#leerCache()[moneda];
    const valido = registro && typeof registro.tasa === "number" && Number.isFinite(registro.tasa) && registro.tasa > 0;
    return valido ? { ...registro, origen: "respaldo" } : null;
  }
}
