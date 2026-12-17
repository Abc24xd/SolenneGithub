/**
 * VistaColecciones.js
 * Colecciones por temporada y temática, con filtros AND, orden y conteo.
 * VistaColeccion muestra una colección y solo sus prendas activas.
 */
import { Vista } from "./Vista.js";
import { el, encabezadoVista, estadoVacio, imagen, botonVolver } from "../componentes/dom.js";
import { Filtros, barraResultados } from "../componentes/Filtros.js";
import { TarjetaPrenda } from "../componentes/TarjetaPrenda.js";
import { DIVISIONES, TEMPORADAS, NOMBRE_DIVISION } from "../modelo/Catalogos.js";

export class VistaColecciones extends Vista {
  #lista;
  #resultados;
  #filtros;

  render() {
    const anios = [...new Set(this.casa.colecciones({ soloActivas: true }).map((c) => c.anio))].sort((a, b) => b - a);
    this.#filtros = new Filtros([
      { nombre: "buscar", etiqueta: "Buscar por nombre", tipo: "buscar", placeholder: "Ej. Obsidiana", ancho: "ancho" },
      { nombre: "division", etiqueta: "División", tipo: "select", opciones: [["", "Todas"], ...DIVISIONES.map((d) => [d, NOMBRE_DIVISION[d]])] },
      { nombre: "temporada", etiqueta: "Temporada", tipo: "select", opciones: [["", "Todas"], ...TEMPORADAS.map((t) => [t, t])] },
      { nombre: "anio", etiqueta: "Año", tipo: "select", opciones: [["", "Todos"], ...anios.map((a) => [String(a), String(a)])] },
      { nombre: "orden", etiqueta: "Ordenar por", tipo: "select", opciones: [["nombre", "Nombre (A–Z)"], ["anio", "Año (más reciente)"]], porDefecto: "nombre" }
    ], this.estado.filtros("colecciones"), (valores) => {
      this.estado.guardarFiltros("colecciones", valores);
      this.#pintar(valores);
    });
    this.#resultados = el("div");
    this.#lista = el("div", { clase: "rejilla-colecciones" });
    const raiz = el("div", { clase: "vista vista--colecciones" },
      encabezadoVista("Colecciones", "Las colecciones de la casa por temporada."),
      this.#filtros.render(), this.#resultados, this.#lista);
    this.#pintar(this.#filtros.valores);
    return raiz;
  }

  #pintar(f) {
    const todas = this.casa.colecciones({ soloActivas: true });
    const visibles = todas
      .filter((c) => !f.buscar || c.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
        .includes(f.buscar.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim()))
      .filter((c) => !f.division || c.division === f.division)
      .filter((c) => !f.temporada || c.temporada === f.temporada)
      .filter((c) => !f.anio || String(c.anio) === f.anio)
      .sort(f.orden === "anio" ? (a, b) => b.anio - a.anio || a.nombre.localeCompare(b.nombre, "es") : (a, b) => a.nombre.localeCompare(b.nombre, "es"));
    const limpiar = () => { this.estado.guardarFiltros("colecciones", this.#filtros.vacios); this.gestor.refrescar(); };
    this.#resultados.replaceChildren(barraResultados(visibles.length, todas.length, "colecciones", limpiar));
    if (todas.length === 0) {
      this.#lista.replaceChildren(estadoVacio("Aún no hay colecciones activas.", null, "sin-registros"));
      return;
    }
    if (visibles.length === 0) {
      this.#lista.replaceChildren(estadoVacio("Ninguna colección coincide con los filtros.", { texto: "Limpiar filtros", alHacer: limpiar }));
      return;
    }
    this.#lista.replaceChildren(...visibles.map((c) => {
      const activas = this.casa.prendasDeColeccion(c.id).length;
      return el("article", { clase: "tarjeta-coleccion" },
        imagen(c.imagen, `Fotografía de la colección ${c.nombre}`),
        el("div", { clase: "tarjeta-coleccion__cuerpo" },
          el("p", { clase: "tarjeta-coleccion__division", texto: NOMBRE_DIVISION[c.division] }),
          el("h2", { texto: c.nombre }),
          el("p", { texto: `${c.temporada} ${c.anio}` }),
          el("p", { clase: "tarjeta-coleccion__conteo", texto: `${activas} ${activas === 1 ? "prenda activa" : "prendas activas"}` }),
          el("button", { clase: "boton boton--secundario", texto: "Ver colección", attrs: { type: "button", "aria-label": `Ver colección ${c.nombre}` }, on: { click: () => this.gestor.navegar("coleccion", { id: c.id }) } })));
    }));
  }
}

export class VistaColeccion extends Vista {
  render() {
    const c = this.casa.coleccion(this.params.id);
    const volver = botonVolver(() => this.gestor.volver("colecciones"));
    if (!c || !c.activo) {
      return el("div", { clase: "vista" }, volver, el("h1", { texto: "Colección no disponible", attrs: { tabindex: "-1" } }),
        estadoVacio("Esta colección ya no está activa.", { texto: "Ver colecciones", alHacer: () => this.gestor.navegar("colecciones") }, "sin-registros"));
    }
    const prendas = this.casa.prendasDeColeccion(c.id);
    const perfil = this.estado.perfilActivo;
    return el("div", { clase: "vista vista--coleccion" },
      volver,
      el("div", { clase: "coleccion-cabecera" },
        imagen(c.imagen, `Fotografía de la colección ${c.nombre}`, { diferida: false }),
        el("div", {},
          el("p", { clase: "ficha__division", texto: `${NOMBRE_DIVISION[c.division]}, ${c.temporada} ${c.anio}` }),
          el("h1", { texto: c.nombre, attrs: { tabindex: "-1" } }),
          el("p", { clase: "ficha__descripcion", texto: c.descripcion }),
          el("p", { clase: "nota", texto: `Inspiración: ${c.inspiracion}` }))),
      el("h2", { texto: `Prendas activas (${prendas.length})` }),
      prendas.length === 0
        ? estadoVacio("Esta colección no tiene prendas activas por ahora.", null, "sin-registros")
        : el("div", { clase: "rejilla-prendas" }, ...prendas.map((p) => new TarjetaPrenda(p, {
          esFavorito: this.casa.esFavorito(perfil.id, p.id),
          alAbrir: (prenda) => this.abrirPrenda(prenda),
          alFavorito: (prenda, boton) => this.alternarFavorito(prenda, boton)
        }).render())));
  }
}
