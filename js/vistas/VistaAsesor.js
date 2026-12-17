/**
 * VistaAsesor.js  (innovación)
 * Asesor virtual: la clienta indica evento, presupuesto, fecha, colores,
 * silueta y estilo; el AsesorVirtual devuelve tres diseños con su puntaje y
 * las razones. Las preferencias se guardan por perfil.
 */
import { Vista } from "./Vista.js";
import { el, encabezadoVista, mxn, imagen } from "../componentes/dom.js";
import { Formulario } from "../componentes/Formulario.js";
import { Dialogo } from "../componentes/Dialogo.js";
import { AsesorVirtual, ESTILOS, DIAS_CONFECCION } from "../modelo/AsesorVirtual.js";
import { DIVISIONES, NOMBRE_DIVISION, NOMBRES_COLOR, SILUETAS_VESTIDO } from "../modelo/Catalogos.js";
import { Configuracion } from "../modelo/Configuracion.js";
import { hoyISO } from "../modelo/Validacion.js";

const EVENTO = { Gala: "Gala o evento formal", Novia: "Boda", XV: "XV años" };

export class VistaAsesor extends Vista {
  #formulario;
  #resultado;

  render() {
    const perfil = this.estado.perfilActivo;
    const guardadas = this.estado.preferenciasAsesor(perfil.id);
    this.#formulario = new Formulario([
      { nombre: "division", etiqueta: "¿Para qué evento?", tipo: "select", requerido: true, opciones: DIVISIONES.map((d) => [d, EVENTO[d]]) },
      { nombre: "presupuesto", etiqueta: "Presupuesto máximo (MXN)", tipo: "numero", requerido: true, min: 1, paso: 500, ayuda: "Se aceptan diseños hasta 10 % por encima, con menos puntos." },
      { nombre: "fechaEvento", etiqueta: "Fecha del evento (opcional)", tipo: "fecha", min: hoyISO(), ayuda: `Un diseño sobre pedido necesita al menos ${DIAS_CONFECCION} días.` },
      { nombre: "colores", etiqueta: "Colores que te gustan (hasta tres)", tipo: "casillas", opciones: NOMBRES_COLOR },
      { nombre: "silueta", etiqueta: "Silueta preferida", tipo: "select", opciones: [["", "Sin preferencia"], ...SILUETAS_VESTIDO.map((s) => [s, s])] },
      { nombre: "estilo", etiqueta: "Estilo", tipo: "select", opciones: [["", "Sin preferencia"], ...Object.keys(ESTILOS).map((e) => [e, e])] }
    ], { division: "XV", presupuesto: "", fechaEvento: "", colores: [], silueta: "", estilo: "", ...guardadas });

    this.#resultado = el("section", { clase: "asesor__resultado", attrs: { "aria-live": "polite", "aria-labelledby": "titulo-sugerencias" } },
      el("div", { clase: "asesor__inicio" },
        el("h2", { texto: "Cómo funciona", attrs: { id: "titulo-sugerencias" } }),
        el("p", { texto: "Responde y te recomendamos los tres diseños que mejor se ajustan a ti, con la razón de cada uno." })));

    const formulario = el("form", { clase: "formulario asesor__formulario", attrs: { novalidate: true }, on: { submit: (e) => { e.preventDefault(); this.#recomendar(); } } },
      this.#formulario.render(),
      el("div", { clase: "formulario__acciones" },
        el("button", { clase: "boton boton--primario", texto: "Recomendarme diseños", attrs: { type: "submit" } })));

    const vista = el("div", { clase: "vista vista--asesor" },
      encabezadoVista("Asesor Solenne", "Cuéntanos de tu evento y te sugerimos tres diseños."),
      el("div", { clase: "asesor" }, formulario, this.#resultado));
    this.#teniaPreferencias = Boolean(guardadas.division && guardadas.presupuesto);
    return vista;
  }

  #teniaPreferencias = false;

  /** Si el perfil ya había usado el asesor, se muestran de nuevo sus sugerencias. */
  mount() {
    if (this.#teniaPreferencias) this.#recomendar(false);
  }

  async #personalizar(prenda) {
    if (this.estado.borrador?.sucio) {
      const ok = await Dialogo.confirmar({ titulo: "Tienes un borrador sin guardar", mensaje: "Se reemplazará el borrador actual del Atelier.", aceptar: "Reemplazar borrador" });
      if (!ok) return;
    }
    this.estado.fijarBorrador(Configuracion.desdePrenda(prenda));
    this.gestor.navegar("atelier");
  }

  #recomendar(guardar = true) {
    const f = this.#formulario;
    if (!f.validarObligatorios()) return;
    const datos = f.valores();
    let asesor;
    try {
      asesor = new AsesorVirtual(datos);
    } catch (error) {
      if (!f.mostrarError(error.campo, error.message)) this.avisos.error(error.message);
      return;
    }
    const perfil = this.estado.perfilActivo;
    if (guardar) this.estado.guardarPreferenciasAsesor(perfil.id, datos);
    const { recomendaciones, descartadas, sugerencia } = asesor.recomendar(this.casa.prendas({ soloActivas: true }), this.casa.favoritos(perfil.id));

    const encabezado = el("h2", { texto: "Sugerencias para ti", attrs: { id: "titulo-sugerencias", tabindex: "-1" } });
    if (recomendaciones.length === 0) {
      this.#resultado.replaceChildren(encabezado,
        el("div", { clase: "vacio", attrs: { role: "status" } },
          el("p", { texto: `No encontramos diseños de ${NOMBRE_DIVISION[datos.division]} hasta ${mxn(Number(datos.presupuesto) * 1.1)}.` }),
          el("p", { texto: sugerencia }),
          el("button", { clase: "boton boton--secundario", texto: "Diseñar desde cero", attrs: { type: "button" }, on: { click: () => this.gestor.navegar("atelier") } })));
      return;
    }
    this.#resultado.replaceChildren(encabezado,
      el("p", { clase: "nota", texto: `${recomendaciones.length} sugerencia(s) de ${NOMBRE_DIVISION[datos.division]}. ${descartadas ? `${descartadas} diseño(s) quedaron fuera por precio.` : ""}` }),
      el("ol", { clase: "recomendaciones" }, ...recomendaciones.map(({ prenda, puntaje, razones }, i) => el("li", { clase: "recomendacion" },
        imagen(prenda.imagenes[0], `Fotografía de referencia del diseño ${prenda.nombre}`),
        el("div", { clase: "recomendacion__cuerpo" },
          el("p", { clase: "recomendacion__lugar", texto: `Opción ${i + 1}` }),
          el("h3", { texto: prenda.nombre }),
          el("p", { clase: "precio", texto: mxn(prenda.precioBase) }),
          el("div", { clase: "afinidad" },
            el("div", { clase: "afinidad__barra", attrs: { role: "meter", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(puntaje), "aria-label": `Afinidad ${puntaje} de 100` } },
              (() => { const r = el("span", { clase: "afinidad__relleno" }); r.style.width = `${puntaje}%`; return r; })()),
            el("span", { clase: "afinidad__valor", texto: `${puntaje} de 100` })),
          el("ul", { clase: "razones" }, ...razones.map((r) => el("li", { clase: r.puntos < 0 ? "razon razon--negativa" : "razon" },
            el("span", { clase: "razon__puntos", texto: `${r.puntos > 0 ? "+" : ""}${r.puntos}` }), ` ${r.texto}`))),
          el("div", { clase: "fila-botones" },
            el("button", { clase: "boton boton--secundario", texto: "Ver diseño", attrs: { type: "button" }, on: { click: () => this.abrirPrenda(prenda) } }),
            el("button", { clase: "boton boton--texto", texto: "Personalizar", attrs: { type: "button" }, on: { click: () => this.#personalizar(prenda) } })))))));
    if (guardar) encabezado.focus();
  }
}
