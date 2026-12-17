/**
 * BuscadorGlobal.js
 * Búsqueda instantánea en toda la casa (diseños, colecciones, técnicas,
 * eventos y artículos). Se abre con Ctrl + K (⌘ + K en Mac), con «/» o con
 * el botón del encabezado. Flechas para moverse, Enter para abrir, Escape
 * para cerrar. La búsqueda ignora mayúsculas y acentos.
 */
import { el, imagen, mxn } from "./dom.js";

const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const LIMITE = 8;

export class BuscadorGlobal {
  #ctx;
  #dialogo = null;
  #resultados = [];
  #seleccion = 0;
  #nodos = {};

  /** @param {{estado, navegar: (clave, params) => void}} ctx */
  constructor(ctx) {
    this.#ctx = ctx;
  }

  montar(boton) {
    boton?.addEventListener("click", () => this.abrir());
    document.addEventListener("keydown", (e) => {
      const enCampo = e.target.closest?.("input, textarea, select, [contenteditable]");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); this.abrir(); }
      else if (e.key === "/" && !enCampo && !this.#dialogo) { e.preventDefault(); this.abrir(); }
    });
  }

  /** Índice de búsqueda: se arma cada vez que se abre, así siempre refleja los datos actuales. */
  #indice() {
    const casa = this.#ctx.estado.casa;
    return [
      ...casa.prendas({ soloActivas: true }).map((p) => ({
        tipo: "Diseño", titulo: p.nombre, detalle: `${p.nombreDivision}, ${mxn(p.precioBase)}`, imagen: p.imagenes[0],
        texto: [p.id, p.nombre, p.nombreDivision, p.categoria, p.color, p.material, p.silueta, p.descripcion].join(" "),
        ir: ["prenda", { id: p.id }]
      })),
      ...casa.colecciones({ soloActivas: true }).map((c) => ({
        tipo: "Colección", titulo: c.nombre, detalle: `${c.nombreDivision}, ${c.temporada} ${c.anio}`, imagen: c.imagen,
        texto: [c.nombre, c.nombreDivision, c.temporada, c.inspiracion, c.descripcion].join(" "), ir: ["coleccion", { id: c.id }]
      })),
      ...casa.tecnicas().map((t) => ({
        tipo: "Técnica", titulo: t.titulo, detalle: t.categoria, imagen: t.imagen,
        texto: [t.titulo, t.categoria, t.descripcion].join(" "), ir: ["tecnica", { id: t.id }]
      })),
      ...casa.eventos().map((e) => ({
        tipo: "Evento", titulo: e.titulo, detalle: e.lugar, imagen: e.imagenes[0],
        texto: [e.titulo, e.lugar, e.descripcion].join(" "), ir: ["evento", { id: e.id }]
      })),
      ...casa.articulos().map((a) => ({
        tipo: "Artículo", titulo: a.titulo, detalle: a.categoria, imagen: a.imagen,
        texto: [a.titulo, a.categoria, a.resumen, a.autor].join(" "), ir: ["articulo", { id: a.id }]
      }))
    ].map((r) => ({ ...r, clave: normalizar(r.texto), claveTitulo: normalizar(r.titulo) }));
  }

  abrir() {
    if (this.#dialogo) return;
    const indice = this.#indice();
    const origen = document.activeElement;
    const entrada = el("input", {
      clase: "buscador__entrada",
      attrs: { type: "search", placeholder: "Busca vestidos, colores, colecciones, técnicas…", "aria-label": "Buscar en Solenne",
        role: "combobox", "aria-expanded": "true", "aria-controls": "buscador-lista", "aria-autocomplete": "list", autocomplete: "off" }
    });
    const lista = el("ul", { clase: "buscador__lista", attrs: { id: "buscador-lista", role: "listbox", "aria-label": "Resultados" } });
    const estado = el("p", { clase: "buscador__estado", attrs: { "aria-live": "polite" } });
    const dialogo = el("dialog", { clase: "dialogo buscador", attrs: { "aria-label": "Buscar en Solenne" } },
      entrada, estado, lista,
      el("p", { clase: "buscador__ayuda" }, el("kbd", { texto: "↑" }), " ", el("kbd", { texto: "↓" }), " moverse · ",
        el("kbd", { texto: "Enter" }), " abrir · ", el("kbd", { texto: "Esc" }), " cerrar"));
    this.#dialogo = dialogo;
    this.#nodos = { entrada, lista, estado };

    const buscar = () => {
      const terminos = normalizar(entrada.value).split(/\s+/).filter(Boolean);
      this.#resultados = terminos.length === 0 ? [] : indice
        .filter((r) => terminos.every((t) => r.clave.includes(t)))
        .sort((a, b) => Number(b.claveTitulo.startsWith(terminos[0])) - Number(a.claveTitulo.startsWith(terminos[0])))
        .slice(0, LIMITE);
      this.#seleccion = 0;
      this.#pintar(terminos.length > 0);
    };
    entrada.addEventListener("input", buscar);
    entrada.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); this.#mover(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); this.#mover(-1); }
      else if (e.key === "Enter") { e.preventDefault(); this.#elegir(this.#resultados[this.#seleccion]); }
      else if (e.key === "Escape") { e.preventDefault(); dialogo.close(); } // en un campo de búsqueda, Escape solo lo vaciaría
    });
    dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
    dialogo.addEventListener("close", () => {
      dialogo.remove();
      this.#dialogo = null;
      if (!this.#navego && origen && document.contains(origen)) origen.focus();
      this.#navego = false;
    });
    document.body.append(dialogo);
    dialogo.showModal();
    entrada.focus();
    this.#pintar(false);
  }

  #navego = false;

  #pintar(hayBusqueda) {
    const { lista, estado, entrada } = this.#nodos;
    estado.textContent = !hayBusqueda ? "Escribe para buscar en toda la casa."
      : this.#resultados.length === 0 ? "Sin resultados. Prueba con otro nombre, color o tela."
        : `${this.#resultados.length} resultado(s)`;
    lista.replaceChildren(...this.#resultados.map((r, i) => {
      const opcion = el("li", {
        clase: "buscador__opcion",
        attrs: { role: "option", id: `buscador-op-${i}`, "aria-selected": String(i === this.#seleccion) },
        on: { click: () => this.#elegir(r), mousemove: () => { if (this.#seleccion !== i) { this.#seleccion = i; this.#marcar(); } } }
      },
      r.imagen ? imagen(r.imagen, "") : el("span"),
      el("span", { clase: "buscador__textos" },
        el("span", { clase: "buscador__titulo", texto: r.titulo }),
        el("span", { clase: "buscador__detalle", texto: r.detalle })),
      el("span", { clase: "buscador__tipo", texto: r.tipo }));
      return opcion;
    }));
    entrada.setAttribute("aria-activedescendant", this.#resultados.length ? `buscador-op-${this.#seleccion}` : "");
  }

  #mover(paso) {
    if (this.#resultados.length === 0) return;
    this.#seleccion = (this.#seleccion + paso + this.#resultados.length) % this.#resultados.length;
    this.#marcar();
  }

  #marcar() {
    this.#nodos.lista.querySelectorAll(".buscador__opcion").forEach((li, i) => li.setAttribute("aria-selected", String(i === this.#seleccion)));
    this.#nodos.entrada.setAttribute("aria-activedescendant", `buscador-op-${this.#seleccion}`);
    this.#nodos.lista.children[this.#seleccion]?.scrollIntoView({ block: "nearest" });
  }

  #elegir(resultado) {
    if (!resultado) return;
    this.#navego = true;
    this.#dialogo?.close();
    this.#ctx.navegar(...resultado.ir);
  }
}
