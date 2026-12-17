/**
 * Galeria.js
 * Galería con Anterior/Siguiente y contador «Imagen 1 de 3».
 * Los botones se deshabilitan en los límites (no da la vuelta).
 * Clic en la foto (o en «Ampliar») abre el visor a pantalla completa con zoom.
 */
import { el, imagen } from "./dom.js";
import { abrirVisor } from "./Visor.js";

export class Galeria {
  #imagenes;
  #indice = 0;
  #nodos = {};

  /** @param {Array<{src: string, alt: string}>} imagenes */
  constructor(imagenes, etiqueta = "Galería") {
    this.#imagenes = imagenes;
    this.etiqueta = etiqueta;
  }

  get indice() { return this.#indice; }

  render() {
    const img = imagen(this.#imagenes[0].src, this.#imagenes[0].alt);
    const contador = el("p", { clase: "galeria__contador", attrs: { "aria-live": "polite" } });
    const anterior = el("button", { clase: "boton boton--secundario", texto: "Anterior", attrs: { type: "button" }, on: { click: () => this.ir(-1) } });
    const siguiente = el("button", { clase: "boton boton--secundario", texto: "Siguiente", attrs: { type: "button" }, on: { click: () => this.ir(1) } });
    this.#nodos = { img, contador, anterior, siguiente };
    const ampliar = () => abrirVisor(this.#imagenes, this.#indice, this.etiqueta);
    const raiz = el("figure", { clase: "galeria", attrs: { "aria-label": this.etiqueta } },
      el("div", { clase: "galeria__marco" },
        el("button", { clase: "galeria__ampliar-foto", attrs: { type: "button", "aria-label": "Ampliar imagen" }, on: { click: ampliar } }, img),
        el("button", { clase: "galeria__ampliar", texto: "⤢ Ampliar", attrs: { type: "button", "aria-hidden": "true", tabindex: "-1" }, on: { click: ampliar } })),
      el("figcaption", { clase: "galeria__controles" }, anterior, contador, siguiente));
    this.#actualizar();
    return raiz;
  }

  ir(paso) {
    const nuevo = this.#indice + paso;
    if (nuevo < 0 || nuevo >= this.#imagenes.length) return;
    this.#indice = nuevo;
    this.#actualizar();
  }

  #actualizar() {
    const { img, contador, anterior, siguiente } = this.#nodos;
    const actual = this.#imagenes[this.#indice];
    img.src = actual.src;
    img.alt = actual.alt;
    contador.textContent = `Imagen ${this.#indice + 1} de ${this.#imagenes.length}`;
    anterior.disabled = this.#indice === 0;
    siguiente.disabled = this.#indice === this.#imagenes.length - 1;
  }
}
