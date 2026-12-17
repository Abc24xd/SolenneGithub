/**
 * Cotizacion.js
 * Estimación guardada. Conserva una copia de la configuración y de sus
 * importes: si después cambia el catálogo, la cotización no cambia.
 * No representa un pedido confirmado ni un pago.
 */
import { ErrorValidacion, identificador, numeroPositivo, opcion } from "./Validacion.js";
import { Configuracion } from "./Configuracion.js";

export class Cotizacion {
  #id; #clienteId; #fecha; #configuracion; #desglose; #totalMXN; #conversion;

  constructor(datos) {
    this.#id = identificador(datos.id, "id");
    this.#clienteId = identificador(datos.clienteId, "clienteId", "El cliente");
    if (typeof datos.fecha !== "string" || Number.isNaN(Date.parse(datos.fecha))) {
      throw new ErrorValidacion("fecha", "La fecha de la cotización no es válida.");
    }
    this.#fecha = datos.fecha;
    // Copia profunda validada: se reconstruye con su clase y se vuelve a serializar.
    const config = new Configuracion(datos.configuracion ?? {});
    config.validarCompleta();
    this.#configuracion = Object.freeze(config.toJSON());
    this.#desglose = Cotizacion.#validarDesglose(datos.desglose);
    this.#totalMXN = numeroPositivo(datos.totalMXN, "totalMXN", "El total");
    const suma = Math.round(this.#desglose.reduce((s, l) => s + l.importe, 0) * 100) / 100;
    if (suma !== this.#totalMXN) {
      throw new ErrorValidacion("totalMXN", `El total (${this.#totalMXN}) no coincide con el desglose (${suma}).`);
    }
    this.#conversion = datos.conversion ? Cotizacion.#validarConversion(datos.conversion) : null;
  }

  static #validarDesglose(desglose) {
    if (!Array.isArray(desglose) || desglose.length === 0) {
      throw new ErrorValidacion("desglose", "La cotización necesita un desglose.");
    }
    return Object.freeze(desglose.map((linea) => {
      if (typeof linea.concepto !== "string" || typeof linea.importe !== "number" || !Number.isFinite(linea.importe) || linea.importe < 0) {
        throw new ErrorValidacion("desglose", "Una línea del desglose no es válida.");
      }
      return Object.freeze({ concepto: linea.concepto, detalle: String(linea.detalle ?? ""), importe: linea.importe, incluido: Boolean(linea.incluido) });
    }));
  }

  static #validarConversion(c) {
    opcion(c.moneda, "conversion", ["USD", "EUR"], "La moneda");
    numeroPositivo(c.tasa, "conversion", "La tasa");
    numeroPositivo(c.resultado, "conversion", "El resultado");
    return Object.freeze({
      moneda: c.moneda, tasa: c.tasa, resultado: c.resultado,
      fechaReferencia: String(c.fechaReferencia ?? ""), fuente: String(c.fuente ?? ""),
      consultadaEn: String(c.consultadaEn ?? ""), origen: c.origen === "respaldo" ? "respaldo" : "api"
    });
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get fecha() { return this.#fecha; }
  get configuracion() { return { ...this.#configuracion, detalles: [...this.#configuracion.detalles], medidas: { ...this.#configuracion.medidas } }; }
  get prendaId() { return this.#configuracion.prendaId; }
  get desglose() { return this.#desglose.map((l) => ({ ...l })); }
  get totalMXN() { return this.#totalMXN; }
  get conversion() { return this.#conversion ? { ...this.#conversion } : null; }

  /** Nombre corto para listas: «XV · Princesa · Rosa». */
  get descripcionCorta() {
    const c = this.#configuracion;
    return `${c.tipo}, silueta ${c.silueta.toLowerCase()}, ${c.color.toLowerCase()} en ${c.tejido.toLowerCase()}`;
  }

  /** Nuevo borrador editable a partir de esta cotización. */
  duplicarComoBorrador() {
    const datos = { ...this.configuracion };
    delete datos.id;
    return new Configuracion(datos);
  }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, fecha: this.#fecha,
      configuracion: this.configuracion, desglose: this.desglose,
      totalMXN: this.#totalMXN, conversion: this.conversion
    };
  }
}
