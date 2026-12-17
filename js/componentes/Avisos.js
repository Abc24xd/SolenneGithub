/**
 * Avisos.js
 * Mensajes breves de estado en una región aria-live (éxito, error, info).
 */
import { el } from "./dom.js";

export class Avisos {
  #region;
  #temporizadores = new Set();

  constructor(region) {
    this.#region = region;
  }

  mostrar(mensaje, tipo = "info", duracion = 4500) {
    const aviso = el("div", { clase: `aviso aviso--${tipo}`, attrs: { role: tipo === "error" ? "alert" : "status" } },
      el("span", { clase: "aviso__tipo", texto: { exito: "Listo", error: "Atención", info: "Aviso" }[tipo] ?? "Aviso" }),
      el("span", { texto: mensaje }),
      el("button", { clase: "aviso__cerrar", texto: "Cerrar", attrs: { type: "button" }, on: { click: () => aviso.remove() } }));
    this.#region.append(aviso);
    // Se mantienen como máximo tres avisos visibles: el más antiguo se retira
    while (this.#region.children.length > 3) this.#region.firstElementChild.remove();
    const t = setTimeout(() => { aviso.remove(); this.#temporizadores.delete(t); }, duracion);
    this.#temporizadores.add(t);
  }

  exito(mensaje) { this.mostrar(mensaje, "exito"); }
  error(mensaje) { this.mostrar(mensaje, "error", 7000); }
  info(mensaje) { this.mostrar(mensaje, "info"); }
}
