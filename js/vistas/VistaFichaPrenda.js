/**
 * VistaFichaPrenda.js
 * Ficha común de diseño (las tres divisiones). Los datos propios de cada
 * división salen de prenda.detallesEspecificos(): la ficha no pregunta de
 * qué clase es la prenda.
 */
import { Vista } from "./Vista.js";
import { el, mxn, listaDatos, botonVolver, insignia, estadoVacio } from "../componentes/dom.js";
import { Galeria } from "../componentes/Galeria.js";
import { botonComparar } from "../componentes/TarjetaPrenda.js";
import { Dialogo } from "../componentes/Dialogo.js";
import { Configuracion } from "../modelo/Configuracion.js";
import { TARIFAS } from "../modelo/Tarifario.js";
import { detallesPorTipo } from "../modelo/Catalogos.js";

export class VistaFichaPrenda extends Vista {
  get prenda() { return this.casa.prendaActiva(this.params.id); }

  render() {
    const p = this.prenda;
    const volver = botonVolver(() => this.gestor.volver());
    if (!p) {
      return el("div", { clase: "vista vista--ficha" }, volver,
        el("h1", { texto: "Diseño no disponible", attrs: { tabindex: "-1" } }),
        estadoVacio("Este diseño ya no está activo en el catálogo. Puede que se haya desactivado desde Backstage.", { texto: "Ir a La Maison", alHacer: () => this.gestor.navegar("maison") }, "sin-registros"));
    }
    const coleccion = this.casa.coleccion(p.coleccionId);
    const perfil = this.estado.perfilActivo;
    const esFavorito = this.casa.esFavorito(perfil.id, p.id);

    const galeria = new Galeria(p.imagenes.map((src, i) => ({
      src, alt: `Fotografía de referencia ${i + 1} del diseño ${p.nombre}, ${p.silueta.toLowerCase()} en ${p.material.toLowerCase()}`
    })), `Imágenes de ${p.nombre}`);

    const botonFavorito = el("button", {
      clase: "boton boton--secundario", attrs: { type: "button", "aria-pressed": String(esFavorito) },
      texto: esFavorito ? "♥ En favoritos" : "♡ Guardar favorito",
      on: { click: (e) => this.#alternarFavorito(p, e.currentTarget) }
    });

    const enlaceColeccion = coleccion
      ? el("button", { clase: "enlace", texto: coleccion.nombre, attrs: { type: "button" }, on: { click: () => this.gestor.navegar("coleccion", { id: coleccion.id }) } })
      : "Sin colección";

    const permitidos = detallesPorTipo(p.tipoConfigurable).filter((d) => p.complementosAdmitidos.includes(d));
    const complementos = el("section", { clase: "ficha__complementos", attrs: { "aria-labelledby": "titulo-complementos" } },
      el("h2", { texto: "Complementos compatibles", attrs: { id: "titulo-complementos" } }),
      permitidos.length === 0
        ? el("p", { texto: "Este diseño no admite complementos adicionales." })
        : el("ul", { clase: "lista-complementos" }, ...permitidos.map((d) => el("li", {},
          el("span", { texto: d }),
          p.detallesIncluidos.includes(d) ? insignia("Incluido", "exito") : el("span", { clase: "precio-chico", texto: `+ ${mxn(TARIFAS.detalle[d])}` })))),
      el("p", { clase: "nota", texto: "Puedes agregarlos en el Atelier Privé al personalizar este diseño." }));

    const tecnicas = this.casa.tecnicas().filter((t) => t.prendasRelacionadas().includes(p.id));

    return el("article", { clase: "vista vista--ficha", attrs: { "aria-labelledby": "titulo-ficha" } },
      volver,
      el("div", { clase: "ficha" },
        el("div", { clase: "ficha__galeria" }, galeria.render()),
        el("div", { clase: "ficha__info" },
          el("p", { clase: "ficha__division", texto: `${p.nombreDivision}, ${p.categoria}` }),
          el("h1", { texto: p.nombre, attrs: { id: "titulo-ficha", tabindex: "-1" } }),
          el("p", { clase: "ficha__precio" }, el("span", { clase: "precio", texto: mxn(p.precioBase) }), " ", insignia(p.disponibilidad, p.disponibilidad === "Disponible" ? "exito" : "neutra")),
          el("p", { clase: "ficha__descripcion", texto: p.descripcion }),
          el("div", { clase: "ficha__acciones" },
            el("button", { clase: "boton boton--primario", texto: "Personalizar en el Atelier", attrs: { type: "button" }, on: { click: () => this.#personalizar(p) } }),
            el("button", { clase: "boton boton--secundario", texto: p.division === "Gala" ? "Solicitar cita" : "Solicitar prueba privada", attrs: { type: "button" }, on: { click: () => this.gestor.navegar("salon", { prendaId: p.id, division: p.division }) } }),
            botonFavorito, botonComparar(p)),
          listaDatos([
            { etiqueta: "Código", valor: p.id },
            { etiqueta: "Colección", valor: enlaceColeccion },
            { etiqueta: "Material", valor: p.material },
            { etiqueta: "Color", valor: p.color },
            { etiqueta: "Silueta", valor: p.silueta },
            ...p.detallesEspecificos(),
            { etiqueta: "Inspiración", valor: p.inspiracion }
          ], "datos datos--ficha"),
          complementos,
          tecnicas.length > 0 ? el("section", { clase: "ficha__tecnicas" },
            el("h2", { texto: "Técnicas que lo hacen posible" }),
            el("ul", { clase: "lista-enlaces" }, ...tecnicas.map((t) => el("li", {},
              el("button", { clase: "enlace", texto: t.titulo, attrs: { type: "button" }, on: { click: () => this.gestor.navegar("tecnica", { id: t.id }) } }))))) : null)));
  }

  #alternarFavorito(prenda, boton) {
    this.alternarFavorito(prenda);
    const es = this.casa.esFavorito(this.estado.perfilActivo.id, prenda.id);
    boton.setAttribute("aria-pressed", String(es));
    boton.textContent = es ? "♥ En favoritos" : "♡ Guardar favorito";
  }

  async #personalizar(prenda) {
    const borrador = this.estado.borrador;
    if (borrador?.sucio && borrador.configuracion.prendaId !== prenda.id) {
      const reemplazar = await Dialogo.confirmar({
        titulo: "Tienes un borrador sin guardar",
        mensaje: "Si personalizas este diseño, el borrador actual del Atelier se reemplazará.",
        aceptar: "Reemplazar borrador", cancelar: "Conservar el borrador"
      });
      if (!reemplazar) return;
    }
    if (borrador?.configuracion.prendaId !== prenda.id || !borrador?.sucio) {
      this.estado.fijarBorrador(Configuracion.desdePrenda(prenda));
    }
    this.gestor.navegar("atelier");
  }
}
