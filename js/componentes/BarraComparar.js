/**
 * BarraComparar.js
 * Barra flotante «Comparar (n)» y ventana con los diseños lado a lado:
 * foto, división, precio, material, color, silueta y detalles incluidos.
 * Escucha al comparador (patrón observador) para mantenerse al día.
 */
import { el, imagen, mxn } from "./dom.js";
import { comparador, MAXIMO_COMPARAR } from "../core/Comparador.js";

export class BarraComparar {
  #ctx;
  #nodos = {};

  /** @param {{estado, avisos, abrirPrenda: (prenda) => void}} ctx */
  constructor(ctx) {
    this.#ctx = ctx;
  }

  montar() {
    this.#nodos.texto = el("p", { clase: "comparar__texto", attrs: { "aria-live": "polite" } });
    this.#nodos.miniaturas = el("ul", { clase: "comparar__miniaturas" });
    this.#nodos.ver = el("button", { clase: "boton boton--primario", texto: "Comparar", attrs: { type: "button" }, on: { click: () => this.abrir() } });
    this.#nodos.barra = el("aside", { clase: "comparar", attrs: { "aria-label": "Diseños para comparar", hidden: "" } },
      this.#nodos.miniaturas, this.#nodos.texto,
      el("div", { clase: "comparar__acciones" },
        this.#nodos.ver,
        el("button", { clase: "boton boton--texto", texto: "Limpiar", attrs: { type: "button" }, on: { click: () => comparador.limpiar() } })));
    document.body.append(this.#nodos.barra);
    comparador.suscribir(() => this.#actualizar());
    document.addEventListener("comparar-lleno", () =>
      this.#ctx.avisos.error(`Puedes comparar hasta ${MAXIMO_COMPARAR} diseños. Quita uno para agregar otro.`));
    this.#actualizar();
  }

  /** Vuelve a pintar (por ejemplo, si en Backstage se desactivó un diseño elegido). */
  refrescar() { if (this.#nodos.barra) this.#actualizar(); }

  #prendas() {
    const casa = this.#ctx.estado.casa;
    comparador.depurar((id) => Boolean(casa.prendaActiva(id)));
    return comparador.ids.map((id) => casa.prendaActiva(id)).filter(Boolean);
  }

  #actualizar() {
    const prendas = this.#prendas();
    const n = prendas.length;
    this.#nodos.barra.hidden = n === 0;
    document.body.classList.toggle("con-comparador", n > 0);
    this.#nodos.texto.textContent = n === 1 ? "1 diseño elegido. Agrega otro para comparar." : `${n} diseños elegidos`;
    this.#nodos.ver.disabled = n < 2;
    this.#nodos.miniaturas.replaceChildren(...prendas.map((p) => el("li", {},
      imagen(p.imagenes[0], ""),
      el("span", { clase: "solo-lectores", texto: p.nombre }))));
    // Botones «Comparar» de las tarjetas visibles
    document.querySelectorAll(".boton-comparar[data-comparar]").forEach((b) => {
      const marcado = comparador.contiene(b.dataset.comparar);
      b.setAttribute("aria-pressed", String(marcado));
      b.firstElementChild.textContent = marcado ? "✓" : "+";
    });
  }

  abrir() {
    const prendas = this.#prendas();
    if (prendas.length < 2) return;
    const filas = [
      ["División", (p) => p.nombreDivision],
      ["Categoría", (p) => p.categoria],
      ["Precio base", (p) => mxn(p.precioBase)],
      ["Material", (p) => p.material],
      ["Color", (p) => p.color],
      ["Silueta", (p) => p.silueta],
      ["Disponibilidad", (p) => p.disponibilidad],
      ["Detalles incluidos", (p) => p.detallesIncluidos.join(", ") || "Ninguno"]
    ];
    const masBarato = Math.min(...prendas.map((p) => p.precioBase));
    const origen = document.activeElement;
    const dialogo = el("dialog", { clase: "dialogo dialogo--ancho", attrs: { "aria-labelledby": "titulo-comparar" } });
    const cerrar = () => dialogo.close();
    dialogo.append(
      el("div", { clase: "dialogo__cabecera" },
        el("h2", { clase: "dialogo__titulo", texto: "Comparar diseños", attrs: { id: "titulo-comparar" } }),
        el("button", { clase: "boton boton--texto", texto: "Cerrar", attrs: { type: "button" }, on: { click: cerrar } })),
      el("div", { clase: "comparar__tabla-marco" },
        el("table", { clase: "tabla comparar__tabla" },
          el("thead", {}, el("tr", {}, el("td", {}),
            ...prendas.map((p) => el("th", { attrs: { scope: "col" } },
              imagen(p.imagenes[0], `Fotografía del diseño ${p.nombre}`),
              el("span", { clase: "comparar__nombre", texto: p.nombre }),
              el("span", { clase: "nota", texto: p.id }))))),
          el("tbody", {}, ...filas.map(([etiqueta, valor]) => el("tr", {},
            el("th", { texto: etiqueta, attrs: { scope: "row" } }),
            ...prendas.map((p) => el("td", {
              clase: etiqueta === "Precio base" && p.precioBase === masBarato ? "comparar__mejor" : "",
              texto: valor(p)
            })))),
          el("tr", {}, el("th", { texto: "", attrs: { scope: "row" } }),
            ...prendas.map((p) => el("td", {},
              el("button", { clase: "boton boton--secundario", texto: "Ver diseño", attrs: { type: "button" }, on: { click: () => { cerrar(); this.#ctx.abrirPrenda(p); } } }),
              el("button", { clase: "boton boton--texto", texto: "Quitar", attrs: { type: "button" }, on: { click: () => { comparador.quitar(p.id); cerrar(); if (comparador.ids.length >= 2) this.abrir(); } } }))))))));
    dialogo.addEventListener("close", () => {
      dialogo.remove();
      if (origen && document.contains(origen)) origen.focus();
    });
    document.body.append(dialogo);
    dialogo.showModal();
    dialogo.querySelector("button").focus();
  }
}
