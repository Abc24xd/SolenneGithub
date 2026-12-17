/**
 * CompartirCotizacion.js
 * Tres formas de sacar una cotización de la aplicación:
 *  - WhatsApp: abre wa.me con el resumen ya escrito (la persona elige el chat).
 *  - Compartir: menú nativo del sistema (Web Share API), si el navegador lo tiene.
 *  - PDF: arma una hoja limpia y abre la impresión del navegador, donde se
 *    elige «Guardar como PDF». No se usa ninguna biblioteca externa.
 */
import { el, mxn, fechaLarga } from "./dom.js";
import { MARCA } from "../core/Marca.js";

export function textoCotizacion(c, prenda) {
  const lineas = c.desglose.map((l) => `• ${l.concepto}: ${l.detalle} — ${l.incluido ? "Incluido" : mxn(l.importe)}`);
  return [
    `Cotización ${c.id} de ${MARCA.nombre}`,
    `${c.descripcionCorta}${prenda ? `, a partir de ${prenda.nombre}` : ", desde cero"}`,
    ...lineas,
    `Total estimado: ${mxn(c.totalMXN)}`,
    "Es una estimación, no un pedido."
  ].join("\n");
}

export function accionesCompartir(c, prenda) {
  const texto = textoCotizacion(c, prenda);
  return el("div", { clase: "fila-botones compartir" },
    el("a", {
      clase: "boton boton--secundario", texto: "Enviar por WhatsApp",
      attrs: { href: `https://wa.me/?text=${encodeURIComponent(texto)}`, target: "_blank", rel: "noopener noreferrer" }
    }),
    typeof navigator.share === "function"
      ? el("button", {
        clase: "boton boton--secundario", texto: "Compartir…", attrs: { type: "button" },
        on: { click: () => navigator.share({ title: `Cotización ${c.id}`, text: texto }).catch(() => { /* la persona canceló */ }) }
      })
      : null,
    el("button", { clase: "boton boton--secundario", texto: "Descargar PDF", attrs: { type: "button" }, on: { click: () => imprimirCotizacion(c, prenda) } }));
}

export function imprimirCotizacion(c, prenda) {
  const hoja = el("article", { clase: "hoja-impresion", attrs: { id: "hoja-impresion" } },
    el("header", { clase: "hoja-impresion__cabecera" },
      el("p", { clase: "hoja-impresion__marca", texto: MARCA.nombre }),
      el("p", { texto: `${MARCA.descriptor} · ${MARCA.ciudad}` })),
    el("h1", { texto: `Cotización ${c.id}` }),
    el("p", { texto: `${c.descripcionCorta}${prenda ? `, a partir de ${prenda.nombre}` : ", desde cero"}.` }),
    el("p", { texto: `Fecha: ${fechaLarga(c.fecha.slice(0, 10))}` }),
    el("table", {},
      el("thead", {}, el("tr", {}, el("th", { texto: "Concepto" }), el("th", { texto: "Detalle" }), el("th", { texto: "Importe" }))),
      el("tbody", {}, ...c.desglose.map((l) => el("tr", {},
        el("td", { texto: l.concepto }), el("td", { texto: l.detalle }), el("td", { texto: l.incluido ? "Incluido" : mxn(l.importe) })))),
      el("tfoot", {}, el("tr", {}, el("th", { texto: "Total", attrs: { colspan: "2" } }), el("td", { texto: mxn(c.totalMXN) })))),
    el("p", { clase: "hoja-impresion__nota", texto: `Cotización estimada, no es un pedido. ${MARCA.aviso}` }));
  document.getElementById("hoja-impresion")?.remove();
  document.body.append(hoja);
  document.body.classList.add("imprimiendo");
  const limpiar = () => { document.body.classList.remove("imprimiendo"); hoja.remove(); };
  window.addEventListener("afterprint", limpiar, { once: true });
  window.print();
}
