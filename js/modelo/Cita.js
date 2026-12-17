/**
 * Cita.js
 * Solicitud de atención con sus transiciones de estado:
 * Pendiente → Confirmada → Realizada, y Cancelada desde Pendiente o Confirmada.
 */
import {
  ErrorValidacion, texto, opcion, fechaISO, horaHHMM, identificador, aFechaLocal
} from "./Validacion.js";
import { SERVICIOS, DIVISIONES, ESTADOS_CITA, HORARIO } from "./Catalogos.js";

export class Cita {
  #id; #clienteId; #servicio; #fecha; #hora; #division; #prendaId; #cotizacionId;
  #observaciones; #estado; #fechaRegistro; #historial;

  constructor(datos) {
    this.#id = identificador(datos.id, "id");
    this.#clienteId = identificador(datos.clienteId, "clienteId", "El cliente");
    this.#servicio = opcion(datos.servicio, "servicio", SERVICIOS, "El servicio");
    this.#fecha = fechaISO(datos.fecha, "fecha", "La fecha");
    this.#hora = horaHHMM(datos.hora, "hora", "La hora");
    Cita.validarHorario(this.#fecha, this.#hora);
    this.#division = opcion(datos.division, "division", DIVISIONES, "La división");
    this.#prendaId = datos.prendaId ? identificador(datos.prendaId, "prendaId", "El diseño") : "";
    this.#cotizacionId = datos.cotizacionId ? identificador(datos.cotizacionId, "cotizacionId", "La cotización") : "";
    this.#observaciones = texto(datos.observaciones ?? "", "observaciones", { max: 500, requerido: false, etiqueta: "Las observaciones" });
    this.#estado = opcion(datos.estado ?? "Pendiente", "estado", ESTADOS_CITA, "El estado");
    this.#fechaRegistro = typeof datos.fechaRegistro === "string" ? datos.fechaRegistro : new Date().toISOString();
    this.#historial = Array.isArray(datos.historial)
      ? datos.historial.map((h) => ({ estado: opcion(h.estado, "historial", ESTADOS_CITA), fecha: String(h.fecha) }))
      : [{ estado: this.#estado, fecha: this.#fechaRegistro }];
  }

  /** Lunes a sábado; inicios de 10:00 a 17:00 en punto. */
  static validarHorario(fecha, hora) {
    const dia = aFechaLocal(fecha).getDay();
    if (!HORARIO.diasHabiles.includes(dia)) {
      throw new ErrorValidacion("fecha", "Atendemos de lunes a sábado. Elige otro día.");
    }
    if (!HORARIO.horas.includes(hora)) {
      throw new ErrorValidacion("hora", "Las citas inician en punto, de 10:00 a 17:00.");
    }
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get servicio() { return this.#servicio; }
  get fecha() { return this.#fecha; }
  get hora() { return this.#hora; }
  get division() { return this.#division; }
  get prendaId() { return this.#prendaId; }
  get cotizacionId() { return this.#cotizacionId; }
  get observaciones() { return this.#observaciones; }
  get estado() { return this.#estado; }
  get fechaRegistro() { return this.#fechaRegistro; }
  get historial() { return this.#historial.map((h) => ({ ...h })); }
  get inicio() { return aFechaLocal(this.#fecha, this.#hora); }

  /** Una cita activa ocupa su horario. */
  get estaActiva() { return this.#estado === "Pendiente" || this.#estado === "Confirmada"; }

  yaInicio(ahora = new Date()) { return this.inicio <= ahora; }

  #cambiarEstado(nuevo, ahora) {
    this.#estado = nuevo;
    this.#historial.push({ estado: nuevo, fecha: ahora.toISOString() });
  }

  confirmar(ahora = new Date()) {
    if (this.#estado !== "Pendiente") {
      throw new ErrorValidacion("estado", "Solo se confirma una cita pendiente.");
    }
    if (this.yaInicio(ahora)) {
      throw new ErrorValidacion("estado", "No se puede confirmar una cita cuya hora ya pasó.");
    }
    this.#cambiarEstado("Confirmada", ahora);
  }

  cancelar(ahora = new Date()) {
    if (!this.estaActiva) {
      throw new ErrorValidacion("estado", "Solo se cancelan citas pendientes o confirmadas.");
    }
    this.#cambiarEstado("Cancelada", ahora);
  }

  marcarRealizada(ahora = new Date()) {
    if (this.#estado !== "Confirmada") {
      throw new ErrorValidacion("estado", "Solo se marca como realizada una cita confirmada.");
    }
    if (!this.yaInicio(ahora)) {
      throw new ErrorValidacion("estado", "La cita aún no ha comenzado.");
    }
    this.#cambiarEstado("Realizada", ahora);
  }

  toJSON() {
    return {
      id: this.#id, clienteId: this.#clienteId, servicio: this.#servicio, fecha: this.#fecha,
      hora: this.#hora, division: this.#division, prendaId: this.#prendaId,
      cotizacionId: this.#cotizacionId, observaciones: this.#observaciones, estado: this.#estado,
      fechaRegistro: this.#fechaRegistro, historial: this.historial
    };
  }
}
