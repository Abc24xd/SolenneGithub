/**
 * VistaMiMaison.js
 * Experiencia personal simulada: perfil activo (no es inicio de sesión) y
 * pestañas Favoritos, Cotizaciones, Citas y Encargos con solo los registros
 * de ese perfil.
 */
import { Vista } from "./Vista.js";
import { el, encabezadoVista, estadoVacio, mxn, divisa, fechaLarga, fechaHora, insignia, listaDatos } from "../componentes/dom.js";
import { TarjetaPrenda } from "../componentes/TarjetaPrenda.js";
import { accionesCompartir } from "../componentes/CompartirCotizacion.js";
import { Dialogo } from "../componentes/Dialogo.js";
import { ETAPAS_ENCARGO } from "../modelo/Catalogos.js";
import { Configuracion } from "../modelo/Configuracion.js";

const PESTANAS = [
  ["favoritos", "Favoritos"], ["cotizaciones", "Cotizaciones"], ["citas", "Citas"], ["encargos", "Encargos"]
];
const VARIANTE_CITA = { Pendiente: "advertencia", Confirmada: "exito", Cancelada: "neutra", Realizada: "info" };
const DIVISION_DE_TIPO = { Gala: "Gala", "Cóctel": "Gala", Traje: "Gala", Novia: "Novia", XV: "XV" };

export class VistaMiMaison extends Vista {
  #panel;
  #botones = new Map();

  render() {
    const perfil = this.estado.perfilActivo;
    const conteos = this.#conteos(perfil.id);

    const selector = el("select", { attrs: { id: "perfil-mimaison" } },
      ...this.casa.clientes().map((c) => el("option", { texto: c.nombre, attrs: { value: c.id, selected: c.id === perfil.id } })));
    selector.addEventListener("change", () => {
      this.estado.cambiarPerfil(selector.value);
      this.gestor.refrescar();
      this.avisos.info(`Ahora ves los registros de ${this.estado.perfilActivo.nombre}.`);
    });

    const lista = el("div", { clase: "pestanas", attrs: { role: "tablist", "aria-label": "Secciones de Mi Maison" } });
    PESTANAS.forEach(([clave, texto], i) => {
      const boton = el("button", {
        clase: "pestana", attrs: { type: "button", role: "tab", id: `tab-${clave}`, "aria-controls": "panel-mimaison" },
        on: {
          click: () => this.#seleccionar(clave),
          keydown: (e) => {
            if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
            const siguiente = PESTANAS[(i + (e.key === "ArrowRight" ? 1 : PESTANAS.length - 1)) % PESTANAS.length][0];
            this.#seleccionar(siguiente);
            this.#botones.get(siguiente).focus();
          }
        }
      }, `${texto} `, el("span", { clase: "pestana__conteo", texto: `(${conteos[clave]})` }));
      this.#botones.set(clave, boton);
      lista.append(boton);
    });
    this.#panel = el("div", { clase: "panel-pestana", attrs: { id: "panel-mimaison", role: "tabpanel", tabindex: "0" } });

    const raiz = el("div", { clase: "vista vista--mimaison" },
      encabezadoVista("Mi Maison", "Tus favoritos, cotizaciones, citas y encargos."),
      el("div", { clase: "perfil-activo" },
        el("label", { texto: "Perfil activo", attrs: { for: "perfil-mimaison" } }), selector,
        el("p", { clase: "nota", texto: "Perfil de demostración: no es un inicio de sesión." })),
      lista, this.#panel);
    this.#seleccionar(this.estado.pestanaMiMaison);
    return raiz;
  }

  #conteos(clienteId) {
    return {
      favoritos: this.casa.favoritos(clienteId).length,
      cotizaciones: this.casa.cotizaciones({ clienteId }).length,
      citas: this.casa.citas({ clienteId }).length,
      encargos: this.casa.encargos({ clienteId }).length
    };
  }

  #seleccionar(clave) {
    this.estado.pestanaMiMaison = clave;
    this.#botones.forEach((boton, c) => {
      boton.setAttribute("aria-selected", String(c === clave));
      boton.tabIndex = c === clave ? 0 : -1;
    });
    this.#panel.setAttribute("aria-labelledby", `tab-${clave}`);
    const perfil = this.estado.perfilActivo;
    const contenido = { favoritos: () => this.#favoritos(perfil), cotizaciones: () => this.#cotizaciones(perfil), citas: () => this.#citas(perfil), encargos: () => this.#encargos(perfil) }[clave]();
    this.#panel.replaceChildren(contenido);
  }

  #favoritos(perfil) {
    const prendas = this.casa.favoritos(perfil.id);
    if (prendas.length === 0) {
      return estadoVacio(`${perfil.nombre} aún no guarda favoritos.`, { texto: "Explorar colecciones", alHacer: () => this.gestor.navegar("colecciones") }, "sin-registros");
    }
    return el("div", { clase: "rejilla-prendas" }, ...prendas.map((p) => new TarjetaPrenda(p, {
      coleccion: this.casa.coleccion(p.coleccionId)?.nombre,
      esFavorito: true,
      alAbrir: (prenda) => this.abrirPrenda(prenda),
      alFavorito: (prenda) => { this.alternarFavorito(prenda); this.gestor.refrescar(); }
    }).render()));
  }

  #cotizaciones(perfil) {
    const cotizaciones = this.casa.cotizaciones({ clienteId: perfil.id }).sort((a, b) => b.fecha.localeCompare(a.fecha));
    if (cotizaciones.length === 0) {
      return estadoVacio("No hay cotizaciones guardadas para este perfil.", { texto: "Diseñar en el Atelier", alHacer: () => this.gestor.navegar("atelier") }, "sin-registros");
    }
    return el("ul", { clase: "lista-registros" }, ...cotizaciones.map((c) => {
      const encargo = this.casa.encargoDeCotizacion(c.id);
      const citaRef = this.casa.citas().some((ci) => ci.cotizacionId === c.id);
      const bloqueado = encargo ? "Tiene un encargo vinculado" : citaRef ? "Una cita la usa como referencia" : "";
      const conversion = c.conversion;
      const prenda = c.prendaId ? this.casa.prenda(c.prendaId) : null;
      return el("li", { clase: "registro" },
        el("div", { clase: "registro__cabecera" },
          el("h3", { texto: `${c.id}` }),
          el("p", { clase: "precio", texto: mxn(c.totalMXN) })),
        el("p", { texto: `${c.descripcionCorta}${prenda ? `, a partir de ${prenda.nombre}` : ", desde cero"}.` }),
        el("p", { clase: "nota", texto: `Guardada el ${fechaHora(c.fecha)}` }),
        conversion ? el("p", { clase: "nota", texto: `Conversión guardada: ${divisa(conversion.resultado, conversion.moneda)} con tasa ${conversion.tasa} del ${fechaLarga(conversion.fechaReferencia)} (${conversion.fuente}${conversion.origen === "respaldo" ? ", tasa de respaldo" : ""}).` }) : null,
        encargo ? el("p", {}, insignia(`Encargo ${encargo.id}: ${encargo.estado}`, "info")) : null,
        el("details", { clase: "desplegable" },
          el("summary", { texto: "Ver desglose" }),
          listaDatos(c.desglose.map((l) => ({ etiqueta: `${l.concepto}: ${l.detalle}`, valor: l.incluido ? "Incluido" : mxn(l.importe) })), "datos datos--compacto")),
        accionesCompartir(c, prenda),
        el("div", { clase: "fila-botones" },
          el("button", { clase: "boton boton--secundario", texto: "Duplicar como borrador", attrs: { type: "button" }, on: { click: () => this.#duplicar(c) } }),
          el("button", { clase: "boton boton--secundario", texto: "Solicitar cita", attrs: { type: "button" }, on: { click: () => this.gestor.navegar("salon", { cotizacionId: c.id, division: DIVISION_DE_TIPO[c.configuracion.tipo] }) } }),
          el("button", { clase: "boton boton--peligro", texto: "Eliminar", attrs: { type: "button", disabled: Boolean(bloqueado), title: bloqueado || false }, on: { click: () => this.#eliminarCotizacion(c) } }),
          bloqueado ? el("span", { clase: "nota", texto: `No se puede eliminar: ${bloqueado.toLowerCase()}.` }) : null));
    }));
  }

  async #duplicar(cotizacion) {
    if (this.estado.borrador?.sucio) {
      const ok = await Dialogo.confirmar({ titulo: "Reemplazar el borrador actual", mensaje: "Ya tienes un borrador con cambios en el Atelier. ¿Reemplazarlo por una copia de esta cotización?", aceptar: "Reemplazar" });
      if (!ok) return;
    }
    let borrador = cotizacion.duplicarComoBorrador();
    if (borrador.prendaId && !this.casa.prendaActiva(borrador.prendaId)) {
      // El diseño de origen ya no está activo: se conserva todo menos el vínculo
      borrador = new Configuracion({ ...borrador.toJSON(), id: undefined, prendaId: "" });
      this.avisos.info("El diseño de origen ya no está activo; el borrador queda como diseño desde cero.");
    }
    this.estado.fijarBorrador(borrador, { sucio: true, paso: 6 });
    this.avisos.info(`Se creó un borrador a partir de ${cotizacion.id}.`);
    this.gestor.navegar("atelier");
  }

  async #eliminarCotizacion(c) {
    const ok = await Dialogo.confirmar({ titulo: `¿Eliminar ${c.id}?`, mensaje: "La cotización se borrará de este navegador.", aceptar: "Eliminar", peligro: true });
    if (!ok) return;
    const r = this.estado.ejecutar((casa) => casa.eliminarCotizacion(c.id));
    if (!r.ok) { this.avisos.error(r.error.message); return; }
    this.avisos.exito(`${c.id} se eliminó.`);
    this.gestor.refrescar();
  }

  #citas(perfil) {
    const citas = this.casa.citas({ clienteId: perfil.id }).sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
    if (citas.length === 0) {
      return estadoVacio("No hay citas registradas para este perfil.", { texto: "Solicitar una cita", alHacer: () => this.gestor.navegar("salon") }, "sin-registros");
    }
    return el("ul", { clase: "lista-registros" }, ...citas.map((c) => {
      const prenda = c.prendaId ? this.casa.prenda(c.prendaId) : null;
      return el("li", { clase: "registro" },
        el("div", { clase: "registro__cabecera" },
          el("h3", { texto: `${c.servicio}, ${fechaLarga(c.fecha)} a las ${c.hora}` }),
          insignia(c.estado, VARIANTE_CITA[c.estado])),
        listaDatos([
          { etiqueta: "Folio", valor: c.id },
          { etiqueta: "División", valor: c.division },
          prenda ? { etiqueta: "Diseño", valor: `${prenda.nombre} (${prenda.id})` } : null,
          c.cotizacionId ? { etiqueta: "Cotización", valor: c.cotizacionId } : null,
          c.observaciones ? { etiqueta: "Observaciones", valor: c.observaciones } : null,
          { etiqueta: "Historial", valor: c.historial.map((h) => `${h.estado} (${fechaHora(h.fecha)})`).join("; ") }
        ], "datos datos--compacto"),
        c.estaActiva ? el("button", { clase: "boton boton--peligro", texto: "Cancelar cita", attrs: { type: "button" }, on: { click: () => this.#cancelarCita(c) } }) : null);
    }));
  }

  async #cancelarCita(c) {
    const ok = await Dialogo.confirmar({ titulo: "¿Cancelar la cita?", mensaje: `${c.servicio} el ${fechaLarga(c.fecha)} a las ${c.hora}. El horario quedará libre y la cita se conserva en el historial.`, aceptar: "Cancelar cita", cancelar: "Mantener", peligro: true });
    if (!ok) return;
    const r = this.estado.ejecutar((casa) => casa.cancelarCita(c.id));
    if (!r.ok) { this.avisos.error(r.error.message); return; }
    this.avisos.exito("La cita se canceló y el horario quedó disponible.");
    this.gestor.refrescar();
  }

  #encargos(perfil) {
    const encargos = this.casa.encargos({ clienteId: perfil.id });
    if (encargos.length === 0) {
      return estadoVacio("No hay encargos para este perfil. Un encargo se crea en Backstage a partir de una cotización.", { texto: "Ver mis cotizaciones", alHacer: () => this.#seleccionar("cotizaciones") }, "sin-registros");
    }
    return el("ul", { clase: "lista-registros" }, ...encargos.map((e) => {
      const cot = this.casa.cotizacion(e.cotizacionId);
      const prenda = cot?.prendaId ? this.casa.prenda(cot.prendaId) : null;
      return el("li", { clase: "registro" },
        el("div", { clase: "registro__cabecera" },
          el("h3", { texto: `Encargo ${e.id}` }),
          insignia(e.estado, e.entregado ? "exito" : "info")),
        el("p", { texto: `${prenda ? `${prenda.nombre}, ` : ""}cotización ${e.cotizacionId}. Fecha estimada de entrega: ${fechaLarga(e.fechaEstimada)}.` }),
        barraProgreso(e),
        el("ol", { clase: "etapas" }, ...ETAPAS_ENCARGO.map((etapa, i) => {
          const hecha = e.historial[i];
          return el("li", { clase: `etapa${hecha ? " etapa--hecha" : i === e.etapasCompletadas ? " etapa--actual" : ""}` },
            el("span", { clase: "etapa__nombre", texto: etapa }),
            el("span", { clase: "etapa__estado", texto: hecha ? `Completada ${fechaLarga(hecha.fecha.slice(0, 10))}` : i === e.etapasCompletadas ? "En curso" : "Pendiente" }));
        })));
    }));
  }
}

/** Barra de progreso accesible (no depende solo del color: lleva porcentaje). */
export function barraProgreso(encargo) {
  const barra = el("div", {
    clase: "progreso", attrs: {
      role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(encargo.progreso),
      "aria-label": `Progreso del encargo ${encargo.id}`
    }
  }, el("span", { clase: "progreso__relleno" }));
  barra.firstChild.style.width = `${encargo.progreso}%`;
  return el("div", { clase: "progreso-contenedor" }, barra,
    el("p", { clase: "progreso__texto", texto: `${encargo.etapasCompletadas} de ${encargo.totalEtapas} etapas, ${encargo.progreso}%` }));
}
