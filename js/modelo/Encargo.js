/**
 * Encargo.js
 * Confección sobre pedido creada a partir de una cotización.
 * Avanza una etapa a la vez; «Entrega» es terminal.
 * Progreso = etapas completadas / 8 × 100.
 */
import { ErrorValidacion, identificador, fechaISO, numeroEnRango } from "./Validacion.js";
import { ETAPAS_ENCARGO } from "./Catalogos.js";

export class Encargo {
  #id; #clienteId; #cotizacionId; #fechaCreacion; #fechaEstimada; #etapasCompletadas; #historial;

  constructor(datos) {
    this.#id = identificador(datos.id, "id");
    this.#clienteId = identificador(datos.clienteId, "clienteId", "El cliente");
    this.#cotizacionId = identificador(datos.cotizacionId, "cotizacionId", "La cotización");
    this.#fechaCreacion = fechaISO(datos.fechaCreacion, "fechaCreacion", "La fecha de creación");
    this.#fechaEstimada = fechaISO(datos.fechaEstimada, "fechaEstimada", "La fecha estimada");
    if (this.#fechaEstimada < this.#fechaCreacion) {
      throw new ErrorValidacion("fechaEstimada", "La fecha estimada no puede ser anterior a la creación del encargo.");
    }
    this.#etapasCompletadas = numeroEnRango(datos.etapasCompletadas ?? 0, "etapasCompletadas", 0, ETAPAS_ENCARGO.length, "Las etapas completadas", true);
    const historial = Array.isArray(datos.historial) ? datos.historial : [];
    if (historial.length !== this.#etapasCompletadas) {
      throw new ErrorValidacion("historial", "El historial debe registrar una fecha por cada etapa completada.");
    }
    this.#historial = historial.map((h, i) => {
      if (h.etapa !== ETAPAS_ENCARGO[i]) {
        throw new ErrorValidacion("historial", "Las etapas del historial deben ir en orden, sin saltos.");
      }
      return { etapa: h.etapa, fecha: String(h.fecha) };
    });
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get cotizacionId() { return this.#cotizacionId; }
  get fechaCreacion() { return this.#fechaCreacion; }
  get fechaEstimada() { return this.#fechaEstimada; }
  get etapasCompletadas() { return this.#etapasCompletadas; }
  get historial() { return this.#historial.map((h) => ({ ...h })); }
  get totalEtapas() { return ETAPAS_ENCARGO.length; }
  get progreso() { return Math.round((this.#etapasCompletadas / ETAPAS_ENCARGO.length) * 100); }
  get entregado() { return this.#etapasCompletadas === ETAPAS_ENCARGO.length; }

  /** Etapa en curso (la siguiente por completar) o null si ya se entregó. */
  get etapaActual() { return this.entregado ? null : ETAPAS_ENCARGO[this.#etapasCompletadas]; }

  get estado() { return this.entregado ? "Entregado" : `En ${this.etapaActual.toLowerCase()}`; }

  /** Completa la etapa actual. No hay saltos ni retrocesos. */
  avanzar(ahora = new Date()) {
    if (this.entregado) {
      throw new ErrorValidacion("etapasCompletadas", "El encargo ya fue entregado; no admite más cambios.");
    }
    this.#historial.push({ etapa: ETAPAS_ENCARGO[this.#etapasCompletadas], fecha: ahora.toISOString() });
    this.#etapasCompletadas += 1;
  }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, cotizacionId: this.#cotizacionId,
      fechaCreacion: this.#fechaCreacion, fechaEstimada: this.#fechaEstimada,
      etapasCompletadas: this.#etapasCompletadas, historial: this.historial
    };
  }
}
