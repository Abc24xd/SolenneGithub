/**
 * TarjetaPrenda.js
 * Tarjeta reutilizable de una prenda (catálogos, colecciones, favoritos,
 * asesor). Recibe callbacks para abrir la ficha y alternar favorito.
 */
import { el, mxn, imagen, insignia } from "./dom.js";
import { comparador } from "../core/Comparador.js";

/**
 * Botón «Comparar» de una tarjeta. La barra de comparación (BarraComparar.js)
 * actualiza todos estos botones cuando cambia la selección.
 */
export function botonComparar(p) {
  const marcado = comparador.contiene(p.id);
  return el("button", {
    clase: "boton-comparar",
    attrs: { type: "button", "aria-pressed": String(marcado), "aria-label": `Comparar ${p.nombre}` },
    dataset: { comparar: p.id },
    on: {
      click: () => {
        if (!comparador.alternar(p.id)) document.dispatchEvent(new CustomEvent("comparar-lleno"));
      }
    }
  }, el("span", { attrs: { "aria-hidden": "true" }, texto: marcado ? "✓" : "+" }), " Comparar");
}

export class TarjetaPrenda {
  #prenda;
  #opciones;

  /**
   * @param {Prenda} prenda
   * @param {{coleccion?: string, esFavorito: boolean, alAbrir: Function, alFavorito?: Function, extra?: Node}} opciones
   */
  constructor(prenda, opciones) {
    this.#prenda = prenda;
    this.#opciones = opciones;
  }

  render() {
    const p = this.#prenda;
    const { coleccion, esFavorito, alAbrir, alFavorito, extra } = this.#opciones;
    const idTitulo = `tp-${p.id}-${Math.random().toString(36).slice(2, 6)}`;
    const botonFavorito = alFavorito
      ? el("button", {
        clase: "boton-favorito",
        attrs: { type: "button", "aria-pressed": String(esFavorito), "aria-label": `${esFavorito ? "Quitar de" : "Guardar en"} favoritos: ${p.nombre}` },
        on: { click: (e) => alFavorito(p, e.currentTarget) }
      }, el("span", { clase: "boton-favorito__icono", attrs: { "aria-hidden": "true" }, texto: esFavorito ? "♥" : "♡" }),
      el("span", { clase: "boton-favorito__texto", texto: esFavorito ? "Guardado" : "Favorito" }))
      : null;

    return el("article", { clase: "tarjeta-prenda", attrs: { "aria-labelledby": idTitulo } },
      el("div", { clase: "tarjeta-prenda__imagen" },
        imagen(p.imagenes[0], `Fotografía de referencia del diseño ${p.nombre}, ${p.silueta.toLowerCase()} en ${p.material.toLowerCase()}`),
        botonFavorito),
      el("div", { clase: "tarjeta-prenda__cuerpo" },
        el("p", { clase: "tarjeta-prenda__codigo", texto: `${p.id}, ${p.categoria}` }),
        el("h3", { clase: "tarjeta-prenda__nombre", attrs: { id: idTitulo } }, p.nombre),
        coleccion ? el("p", { clase: "tarjeta-prenda__coleccion", texto: `Colección ${coleccion}` }) : null,
        el("p", { clase: "tarjeta-prenda__atributos", texto: `${p.material}, ${p.color.toLowerCase()}, ${p.silueta.toLowerCase()}` }),
        el("div", { clase: "tarjeta-prenda__pie" },
          el("p", { clase: "precio", texto: mxn(p.precioBase) }),
          insignia(p.disponibilidad, p.disponibilidad === "Disponible" ? "exito" : "neutra")),
        botonComparar(p),
        extra ?? null,
        el("button", { clase: "boton boton--secundario boton--bloque", texto: "Ver diseño", attrs: { type: "button", "aria-describedby": idTitulo }, on: { click: () => alAbrir(p) } })
      ));
  }
}
