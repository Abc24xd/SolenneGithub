/**
 * Filtros.js
 * Barra de búsqueda, filtros y orden generada a partir de definiciones.
 * Se reutiliza en catálogos, colecciones, contenido editorial y Backstage.
 */
import { el } from "./dom.js";

let contador = 0;

export class Filtros {
  #definiciones;
  #valores;
  #alCambiar;
  #inicial;

  /**
   * @param {Array<{nombre, etiqueta, tipo: "buscar"|"select"|"numero"|"fecha", opciones?, placeholder?}>} definiciones
   * @param {object} valores valores actuales (se conservan al volver de una ficha)
   * @param {(valores: object) => void} alCambiar
   */
  constructor(definiciones, valores, alCambiar) {
    this.#definiciones = definiciones;
    this.#inicial = Object.fromEntries(definiciones.map((d) => [d.nombre, d.porDefecto ?? ""]));
    this.#valores = { ...this.#inicial, ...valores };
    this.#alCambiar = alCambiar;
  }

  get valores() { return { ...this.#valores }; }
  get vacios() { return { ...this.#inicial }; }

  render() {
    contador += 1;
    const formulario = el("form", { clase: "filtros", attrs: { role: "search", "aria-label": "Buscar y filtrar" }, on: { submit: (e) => e.preventDefault() } });
    this.#definiciones.forEach((def) => {
      const id = `f${contador}-${def.nombre}`;
      let control;
      if (def.tipo === "select") {
        control = el("select", { attrs: { id, name: def.nombre } },
          ...def.opciones.map((op) => {
            const [valor, texto] = Array.isArray(op) ? op : [op, op];
            return el("option", { texto, attrs: { value: valor, selected: String(this.#valores[def.nombre]) === String(valor) } });
          }));
      } else {
        control = el("input", {
          attrs: {
            id, name: def.nombre, type: def.tipo === "buscar" ? "search" : def.tipo === "numero" ? "number" : def.tipo === "fecha" ? "date" : "text",
            value: this.#valores[def.nombre] ?? "", placeholder: def.placeholder ?? "",
            min: def.min ?? false, step: def.paso ?? false, inputmode: def.tipo === "numero" ? "numeric" : false
          }
        });
      }
      const evento = def.tipo === "select" || def.tipo === "fecha" ? "change" : "input";
      control.addEventListener(evento, () => {
        this.#valores[def.nombre] = control.value;
        this.#alCambiar(this.valores);
      });
      formulario.append(el("div", { clase: `campo campo--${def.tipo}${def.ancho ? ` campo--${def.ancho}` : ""}` },
        el("label", { texto: def.etiqueta, attrs: { for: id } }), control));
    });
    return formulario;
  }
}

/** Contador de resultados + botón Limpiar filtros. */
export function barraResultados(visibles, total, nombre, alLimpiar) {
  return el("div", { clase: "resultados", attrs: { role: "status", "aria-live": "polite" } },
    el("p", { clase: "resultados__conteo", texto: `${visibles} de ${total} ${nombre}` }),
    el("button", { clase: "boton boton--texto", texto: "Limpiar filtros", attrs: { type: "button" }, on: { click: alLimpiar } }));
}
