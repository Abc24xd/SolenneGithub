/**
 * VistasEditoriales.js
 * Savoir-Faire (técnicas), Runway Experience (eventos) y Fashion Journal
 * (artículos), cada uno con su listado y su ficha de detalle.
 * Los tres comparten ListadoEditorial; cada subclase define sus filtros,
 * su orden y cómo se ve su ficha. Los enlaces a prendas inactivas se omiten.
 */
import { Vista } from "./Vista.js";
import { el, encabezadoVista, estadoVacio, imagen, botonVolver, fechaLarga, insignia, listaDatos, normalizar } from "../componentes/dom.js";
import { Filtros, barraResultados } from "../componentes/Filtros.js";
import { Galeria } from "../componentes/Galeria.js";
import { CATEGORIAS_TECNICA, CATEGORIAS_ARTICULO, DIVISIONES, NOMBRE_DIVISION } from "../modelo/Catalogos.js";

/** Lista de enlaces a prendas activas relacionadas (omite las inactivas). */
function prendasRelacionadas(vista, ids, titulo = "Diseños relacionados") {
  const activas = ids.map((id) => vista.casa.prendaActiva(id)).filter(Boolean);
  if (activas.length === 0) return el("p", { clase: "nota", texto: "Por ahora no hay diseños activos relacionados." });
  return el("section", { clase: "relacionadas" },
    el("h2", { texto: titulo }),
    el("ul", { clase: "mini-prendas" }, ...activas.map((p) => el("li", {},
      el("button", { clase: "mini-prenda", attrs: { type: "button" }, on: { click: () => vista.abrirPrenda(p) } },
        imagen(p.imagenes[0], `Fotografía de referencia del diseño ${p.nombre}`),
        el("span", { clase: "mini-prenda__nombre", texto: p.nombre }),
        el("span", { clase: "mini-prenda__codigo", texto: p.id }))))));
}

/** Base de los tres listados editoriales. */
class ListadoEditorial extends Vista {
  #lista;
  #resultados;
  #filtros;

  get clave() { throw new Error("Define la clave de filtros."); }
  get titulo() { return ""; }
  get entradilla() { return ""; }
  get nombrePlural() { return "registros"; }
  get rutaDetalle() { throw new Error("Define la ruta de detalle."); }
  registros() { return []; }
  definirFiltros() { return []; }
  cumple() { return true; }
  ordenar(a, b) { return a.titulo.localeCompare(b.titulo, "es"); }
  /** Contenido extra de cada tarjeta (fecha, estado...). */
  extraTarjeta() { return null; }
  /** Bloque adicional después del listado (calendario en Runway). */
  bloqueExtra() { return null; }

  render() {
    this.#filtros = new Filtros(this.definirFiltros(), this.estado.filtros(this.clave), (v) => {
      this.estado.guardarFiltros(this.clave, v);
      this.#pintar(v);
    });
    this.#resultados = el("div");
    this.#lista = el("div", { clase: "rejilla-editorial" });
    const raiz = el("div", { clase: "vista vista--editorial" },
      encabezadoVista(this.titulo, this.entradilla), this.#filtros.render(), this.#resultados, this.#lista, this.bloqueExtra());
    this.#pintar(this.#filtros.valores);
    return raiz;
  }

  #pintar(v) {
    const todos = this.registros();
    const visibles = todos.filter((r) => r.coincideCon(v.buscar ?? "") && this.cumple(r, v)).sort((a, b) => this.ordenar(a, b, v));
    const limpiar = () => { this.estado.guardarFiltros(this.clave, this.#filtros.vacios); this.gestor.refrescar(); };
    this.#resultados.replaceChildren(barraResultados(visibles.length, todos.length, this.nombrePlural, limpiar));
    if (todos.length === 0) {
      this.#lista.replaceChildren(estadoVacio(`Todavía no hay ${this.nombrePlural} publicados.`, null, "sin-registros"));
      return;
    }
    if (visibles.length === 0) {
      this.#lista.replaceChildren(estadoVacio(`Ningún registro coincide con los filtros.`, { texto: "Limpiar filtros", alHacer: limpiar }));
      return;
    }
    this.#lista.replaceChildren(...visibles.map((r) => el("article", { clase: "tarjeta-editorial" },
      imagen(r.imagen, `Fotografía de «${r.titulo}»`),
      el("div", { clase: "tarjeta-editorial__cuerpo" },
        el("p", { clase: "tarjeta-editorial__tipo", texto: r.categoria ?? r.tipo }),
        el("h2", { texto: r.titulo }),
        el("p", { clase: "nota", texto: r.metaTarjeta() }),
        this.extraTarjeta(r),
        el("button", { clase: "boton boton--secundario", texto: "Leer más", attrs: { type: "button", "aria-label": `Abrir «${r.titulo}»` }, on: { click: () => this.gestor.navegar(this.rutaDetalle, { id: r.id }) } })))));
  }
}

// ======================================================================
// Savoir-Faire
// ======================================================================

export class VistaSavoirFaire extends ListadoEditorial {
  get clave() { return "savoir-faire"; }
  get titulo() { return "Savoir-Faire"; }
  get entradilla() { return "Las técnicas detrás de cada pieza."; }
  get nombrePlural() { return "técnicas"; }
  get rutaDetalle() { return "tecnica"; }
  registros() { return this.casa.tecnicas(); }
  definirFiltros() {
    return [
      { nombre: "buscar", etiqueta: "Buscar por título", tipo: "buscar", placeholder: "Ej. bordado", ancho: "ancho" },
      { nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: [["", "Todas"], ...CATEGORIAS_TECNICA.map((c) => [c, c])] }
    ];
  }
  cumple(t, v) { return !v.categoria || t.categoria === v.categoria; }
}

export class VistaTecnica extends Vista {
  render() {
    const t = this.casa.tecnica(this.params.id);
    const volver = botonVolver(() => this.gestor.volver("savoir-faire"));
    if (!t) return el("div", { clase: "vista" }, volver, el("h1", { texto: "Técnica no encontrada", attrs: { tabindex: "-1" } }));
    return el("article", { clase: "vista vista--detalle" }, volver,
      el("div", { clase: "detalle" },
        imagen(t.imagen, `Fotografía de la técnica ${t.titulo}`, { diferida: false }),
        el("div", {},
          el("p", { clase: "ficha__division", texto: `Savoir-Faire, ${t.categoria}` }),
          el("h1", { texto: t.titulo, attrs: { tabindex: "-1" } }),
          el("p", { clase: "ficha__descripcion", texto: t.descripcion }),
          el("h2", { texto: "Etapas del proceso" }),
          el("ol", { clase: "lista-etapas" }, ...t.etapas.map((e) => el("li", { texto: e }))))),
      prendasRelacionadas(this, t.prendasRelacionadas(), "Diseños donde se usa"));
  }
}

// ======================================================================
// Runway Experience
// ======================================================================

export class VistaRunway extends ListadoEditorial {
  get clave() { return "runway"; }
  get titulo() { return "Runway Experience"; }
  get entradilla() { return "Desfiles y presentaciones de la casa."; }
  get nombrePlural() { return "eventos"; }
  get rutaDetalle() { return "evento"; }
  registros() { return this.casa.eventos(); }
  definirFiltros() {
    const anios = [...new Set(this.casa.eventos().map((e) => e.anio))].sort();
    return [
      { nombre: "buscar", etiqueta: "Buscar evento o lugar", tipo: "buscar", placeholder: "Ej. pasarela", ancho: "ancho" },
      { nombre: "anio", etiqueta: "Año", tipo: "select", opciones: [["", "Todos"], ...anios.map((a) => [String(a), String(a)])] },
      { nombre: "division", etiqueta: "División", tipo: "select", opciones: [["", "Todas"], ...DIVISIONES.map((d) => [d, NOMBRE_DIVISION[d]])] },
      { nombre: "estado", etiqueta: "Estado", tipo: "select", opciones: [["", "Todos"], ["Próximo", "Próximos"], ["Realizado", "Realizados"]] },
      { nombre: "orden", etiqueta: "Ordenar por fecha", tipo: "select", opciones: [["asc", "Más antiguo primero"], ["desc", "Más reciente primero"]], porDefecto: "asc" }
    ];
  }
  cumple(e, v) {
    return (!v.anio || String(e.anio) === v.anio) && (!v.division || e.division === v.division) && (!v.estado || e.estado() === v.estado);
  }
  ordenar(a, b, v) { return v.orden === "desc" ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha); }
  extraTarjeta(e) {
    return el("p", {}, el("span", { texto: `${fechaLarga(e.fecha)} ` }), insignia(e.estado(), e.estado() === "Próximo" ? "exito" : "neutra"));
  }
  /** Calendario: listado cronológico con fecha y lugar. */
  bloqueExtra() {
    const eventos = this.casa.eventos().sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (eventos.length === 0) return null;
    return el("section", { clase: "calendario", attrs: { "aria-labelledby": "titulo-calendario" } },
      el("h2", { texto: "Calendario", attrs: { id: "titulo-calendario" } }),
      el("ol", { clase: "calendario__lista" }, ...eventos.map((e) => el("li", { clase: `calendario__item calendario__item--${e.estado() === "Próximo" ? "proximo" : "realizado"}` },
        el("time", { texto: fechaLarga(e.fecha), attrs: { datetime: e.fecha } }),
        el("span", { clase: "calendario__titulo", texto: e.titulo }),
        el("span", { clase: "calendario__lugar", texto: e.lugar }),
        el("span", { clase: "solo-lectores", texto: `, ${e.estado()}` })))));
  }
}

export class VistaEvento extends Vista {
  render() {
    const e = this.casa.evento(this.params.id);
    const volver = botonVolver(() => this.gestor.volver("runway"));
    if (!e) return el("div", { clase: "vista" }, volver, el("h1", { texto: "Evento no encontrado", attrs: { tabindex: "-1" } }));
    const coleccion = this.casa.coleccion(e.coleccionId);
    const galeria = new Galeria(e.imagenes.map((src, i) => ({ src, alt: `Fotografía ${i + 1} del evento ${e.titulo}` })), `Galería de ${e.titulo}`);
    return el("article", { clase: "vista vista--detalle" }, volver,
      el("div", { clase: "detalle" },
        galeria.render(),
        el("div", {},
          el("p", { clase: "ficha__division" }, `Runway Experience, ${NOMBRE_DIVISION[e.division]} `, insignia(e.estado(), e.estado() === "Próximo" ? "exito" : "neutra")),
          el("h1", { texto: e.titulo, attrs: { tabindex: "-1" } }),
          listaDatos([
            { etiqueta: "Fecha", valor: fechaLarga(e.fecha) },
            { etiqueta: "Lugar", valor: e.lugar },
            { etiqueta: "Colección", valor: coleccion?.nombre ?? e.coleccionId }
          ], "datos datos--compacto"),
          el("p", { clase: "ficha__descripcion", texto: e.descripcion }))),
      prendasRelacionadas(this, e.prendasRelacionadas(), "Orden de salida en la pasarela"));
  }
}

// ======================================================================
// Fashion Journal
// ======================================================================

export class VistaJournal extends ListadoEditorial {
  get clave() { return "journal"; }
  get titulo() { return "Fashion Journal"; }
  get entradilla() { return "Artículos de moda, historia y diseño."; }
  get nombrePlural() { return "artículos"; }
  get rutaDetalle() { return "articulo"; }
  registros() { return this.casa.articulos(); }
  definirFiltros() {
    return [
      { nombre: "buscar", etiqueta: "Buscar en título o resumen", tipo: "buscar", placeholder: "Ej. bordado", ancho: "ancho" },
      { nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: [["", "Todas"], ...CATEGORIAS_ARTICULO.map((c) => [c, c])] }
    ];
  }
  cumple(a, v) { return !v.categoria || a.categoria === v.categoria; }
  ordenar(a, b) { return b.fecha.localeCompare(a.fecha); }
  extraTarjeta(a) {
    return el("div", {}, el("p", { clase: "tarjeta-editorial__resumen", texto: a.resumen }), el("p", { clase: "nota" }, el("time", { texto: fechaLarga(a.fecha), attrs: { datetime: a.fecha } })));
  }
}

export class VistaArticulo extends Vista {
  render() {
    const a = this.casa.articulo(this.params.id);
    const volver = botonVolver(() => this.gestor.volver("journal"));
    if (!a) return el("div", { clase: "vista" }, volver, el("h1", { texto: "Artículo no encontrado", attrs: { tabindex: "-1" } }));
    // El cuerpo se divide en párrafos y cada uno se inserta con textContent
    const parrafos = a.cuerpo.split(/\n{2,}/).map((t) => el("p", { texto: t.trim() }));
    return el("article", { clase: "vista vista--lectura" }, volver,
      el("header", { clase: "lectura__cabecera" },
        el("p", { clase: "ficha__division", texto: `Fashion Journal, ${a.categoria}` }),
        el("h1", { texto: a.titulo, attrs: { tabindex: "-1" } }),
        el("p", { clase: "lectura__entradilla", texto: a.resumen }),
        el("p", { clase: "nota" }, `${a.autor}, `, el("time", { texto: fechaLarga(a.fecha), attrs: { datetime: a.fecha } }))),
      imagen(a.imagen, `Fotografía del artículo «${a.titulo}»`, { diferida: false, clase: "lectura__imagen" }),
      el("div", { clase: "lectura__cuerpo" }, ...parrafos),
      a.fuente ? el("p", { clase: "fuente" }, "Fuente: ", el("a", { texto: new URL(a.fuente).hostname, attrs: { href: a.fuente, target: "_blank", rel: "noopener noreferrer" } }), el("span", { clase: "solo-lectores", texto: " (se abre en una pestaña nueva)" })) : null,
      a.prendasRelacionadas().length ? prendasRelacionadas(this, a.prendasRelacionadas()) : null);
  }
}

export { normalizar };
