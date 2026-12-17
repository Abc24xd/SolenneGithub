/**
 * VistaMaison.js
 * Portada: identidad con el video de la pasarela, tres destacados tomados
 * del catálogo y contadores calculados.
 */
import { Vista } from "./Vista.js";
import { el, imagen, mxn } from "../componentes/dom.js";
import { MARCA } from "../core/Marca.js";
import { VIDEO_PASARELA } from "../core/Fotos.js";

/*
 * Video de la pasarela en la portada (se configura en js/core/Fotos.js).
 * Si no hay video o no se puede reproducir, la portada queda solo con texto.
 */
function videoPortada() {
  if (!VIDEO_PASARELA) return null;
  const sinMovimiento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const video = el("video", {
    clase: "portada__video",
    attrs: { src: VIDEO_PASARELA, controls: "", muted: "", loop: "", playsinline: "", preload: "metadata",
      "aria-label": "Video de la pasarela de Solenne" }
  });
  video.muted = true; // necesario para que el navegador permita la reproducción automática
  if (!sinMovimiento) video.autoplay = true;
  const marco = el("div", { clase: "portada__medio" }, video);
  video.addEventListener("error", () => {
    marco.closest(".portada")?.classList.add("portada--solo-texto");
    marco.remove();
  }, { once: true });
  return marco;
}

export class VistaMaison extends Vista {
  render() {
    const ind = this.casa.indicadores();

    const portada = el("section", { clase: "portada", attrs: { "aria-labelledby": "titulo-maison" } },
      el("div", { clase: "portada__texto" },
        el("p", { clase: "portada__descriptor", texto: `${MARCA.descriptor}, desde ${MARCA.fundacion}` }),
        el("h1", { clase: "portada__marca", texto: MARCA.nombre, attrs: { id: "titulo-maison", tabindex: "-1" } }),
        el("p", { clase: "portada__lema", texto: MARCA.lema }),
        el("p", { clase: "portada__conteo", attrs: { "aria-live": "polite" } },
          el("strong", { texto: String(ind.prendasActivas) }), " diseños activos en ",
          el("strong", { texto: String(ind.coleccionesActivas) }), " colecciones activas"),
        el("div", { clase: "portada__acciones" },
          el("button", { clase: "boton boton--primario", texto: "Ver colecciones", attrs: { type: "button" }, on: { click: () => this.gestor.navegar("colecciones") } }),
          el("button", { clase: "boton boton--secundario", texto: "Diseñar en el Atelier", attrs: { type: "button" }, on: { click: () => this.gestor.navegar("atelier") } }))),
      videoPortada());
    if (!portada.querySelector(".portada__medio")) portada.classList.add("portada--solo-texto");

    // Un destacado por división: el diseño activo de mayor precio (viene del catálogo, no del HTML)
    const destacados = ["Gala", "Novia", "XV"]
      .map((division) => this.casa.prendas({ division, soloActivas: true }).sort((a, b) => b.precioBase - a.precioBase)[0])
      .filter(Boolean);

    const bloqueDestacados = el("section", { clase: "bloque", attrs: { "aria-labelledby": "titulo-destacados" } },
      el("h2", { texto: "Diseños destacados", attrs: { id: "titulo-destacados" } }),
      destacados.length === 0
        ? el("p", { texto: "No hay diseños activos en este momento." })
        : el("ul", { clase: "destacados" }, ...destacados.map((p) => el("li", {},
          el("button", { clase: "destacado", attrs: { type: "button" }, on: { click: () => this.abrirPrenda(p) } },
            imagen(p.imagenes[0], `Fotografía de referencia del diseño ${p.nombre}`),
            el("span", { clase: "destacado__division", texto: p.nombreDivision }),
            el("span", { clase: "destacado__nombre", texto: p.nombre }),
            el("span", { clase: "destacado__precio", texto: `Desde ${mxn(p.precioBase)}` }))))));

    const historia = el("section", { clase: "bloque historia", attrs: { "aria-labelledby": "titulo-historia" } },
      el("div", {},
        el("h2", { texto: "Nuestra historia", attrs: { id: "titulo-historia" } }),
        ...MARCA.historia.map((p) => el("p", { texto: p }))),
      el("div", { clase: "historia__filosofia" },
        el("h2", { texto: "Filosofía" }),
        el("p", { clase: "cita-marca", texto: MARCA.filosofia }),
        el("p", { clase: "firma", texto: `${MARCA.director}, ${MARCA.cargoDirector.toLowerCase()}` })));

    return el("div", { clase: "vista vista--maison" }, portada, bloqueDestacados, historia);
  }
}
