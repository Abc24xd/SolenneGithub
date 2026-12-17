/**
 * VistasAdminOperacion.js
 * Backstage: panel de indicadores, administración de citas y encargos, y
 * gestión de datos (respaldo, importación, restablecer y simulación de APIs).
 */
import { Vista } from "../Vista.js";
import { el, encabezadoVista, estadoVacio, insignia, mxn, fechaLarga, fechaHora, listaDatos, normalizar } from "../../componentes/dom.js";
import { Filtros, barraResultados } from "../../componentes/Filtros.js";
import { Formulario } from "../../componentes/Formulario.js";
import { Dialogo } from "../../componentes/Dialogo.js";
import { barraProgreso } from "../VistaMiMaison.js";
import { ESTADOS_CITA, ETAPAS_ENCARGO, NOMBRE_DIVISION } from "../../modelo/Catalogos.js";
import { CasaDeModas } from "../../modelo/CasaDeModas.js";
import { hoyISO } from "../../modelo/Validacion.js";
import { simulacionApi } from "../../servicios/ClienteHttp.js";

const VARIANTE_CITA = { Pendiente: "advertencia", Confirmada: "exito", Cancelada: "neutra", Realizada: "info" };

// ======================================================================
// Panel
// ======================================================================

export class VistaAdminPanel extends Vista {
  render() {
    const ind = this.casa.indicadores();
    const tarjeta = (valor, etiqueta, destino) => el("button", { clase: "indicador", attrs: { type: "button" }, on: { click: () => this.gestor.navegar(destino) } },
      el("span", { clase: "indicador__valor", texto: String(valor) }), el("span", { clase: "indicador__etiqueta", texto: etiqueta }));
    const ahora = new Date();
    const proximas = this.casa.citas().filter((c) => c.estaActiva && c.inicio >= ahora).sort((a, b) => a.inicio - b.inicio).slice(0, 5);
    const vencidas = this.casa.citas().filter((c) => c.estado === "Confirmada" && c.inicio < ahora);
    return el("div", { clase: "vista vista--admin" },
      encabezadoVista("Panel de Backstage", "Indicadores calculados a partir de los registros actuales."),
      el("div", { clase: "indicadores" },
        tarjeta(ind.prendasActivas, "prendas activas", "admin-prendas"),
        tarjeta(ind.coleccionesActivas, "colecciones activas", "admin-colecciones"),
        tarjeta(ind.citasPendientes, "citas pendientes", "admin-citas"),
        tarjeta(ind.encargosEnProceso, "encargos en proceso", "admin-encargos")),
      el("div", { clase: "panel-columnas" },
        el("section", { clase: "tarjeta-panel" },
          el("h2", { clase: "titulo-chico", texto: "Prendas activas por división" }),
          listaDatos(Object.entries(ind.prendasPorDivision).map(([d, n]) => ({ etiqueta: NOMBRE_DIVISION[d], valor: String(n) })), "datos datos--compacto"),
          el("h2", { clase: "titulo-chico", texto: "Negocio" }),
          listaDatos([
            { etiqueta: "Clientes", valor: String(ind.clientes) },
            { etiqueta: "Cotizaciones", valor: String(ind.cotizaciones) },
            { etiqueta: "Valor cotizado", valor: mxn(ind.valorCotizado) },
            { etiqueta: "Encargos entregados", valor: String(ind.encargosEntregados) },
            { etiqueta: "Contenido editorial", valor: `${ind.contenido} registros` }
          ], "datos datos--compacto")),
        el("section", { clase: "tarjeta-panel" },
          el("h2", { clase: "titulo-chico", texto: "Próximas citas" }),
          proximas.length === 0 ? el("p", { clase: "nota", texto: "No hay citas próximas." })
            : el("ul", { clase: "lista-simple" }, ...proximas.map((c) => el("li", {},
              `${fechaLarga(c.fecha)} ${c.hora}, ${c.servicio}, ${this.casa.cliente(c.clienteId)?.nombre ?? c.clienteId} `, insignia(c.estado, VARIANTE_CITA[c.estado])))),
          vencidas.length ? el("p", { clase: "aviso-en-linea", texto: `${vencidas.length} cita(s) confirmada(s) ya pasaron y pueden marcarse como realizadas.` }) : null)));
  }
}

// ======================================================================
// Citas
// ======================================================================

export class VistaAdminCitas extends Vista {
  #filtros;
  #tabla;
  #resultados;

  render() {
    this.#filtros = new Filtros([
      { nombre: "buscar", etiqueta: "Buscar folio o cliente", tipo: "buscar", ancho: "ancho" },
      { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha" },
      { nombre: "estado", etiqueta: "Estado", tipo: "select", opciones: [["", "Todos"], ...ESTADOS_CITA.map((e) => [e, e])] }
    ], this.estado.filtros("admin-citas"), (v) => { this.estado.guardarFiltros("admin-citas", v); this.#pintar(); });
    this.#resultados = el("div");
    this.#tabla = el("div", { clase: "tabla-contenedor" });
    const raiz = el("div", { clase: "vista vista--admin" },
      encabezadoVista("Citas", "Confirma, cancela o marca como realizadas las citas."),
      this.#filtros.render(), this.#resultados, this.#tabla);
    this.#pintar();
    return raiz;
  }

  #pintar() {
    const v = this.#filtros.valores;
    const todas = this.casa.citas().sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
    const visibles = todas.filter((c) => {
      const cliente = this.casa.cliente(c.clienteId);
      return (!v.buscar || normalizar(`${c.id} ${cliente?.nombre ?? ""} ${cliente?.correo ?? ""}`).includes(normalizar(v.buscar)))
        && (!v.fecha || c.fecha === v.fecha) && (!v.estado || c.estado === v.estado);
    });
    const limpiar = () => { this.estado.guardarFiltros("admin-citas", this.#filtros.vacios); this.gestor.refrescar(); };
    this.#resultados.replaceChildren(barraResultados(visibles.length, todas.length, "citas", limpiar));
    if (visibles.length === 0) {
      this.#tabla.replaceChildren(estadoVacio(todas.length ? "Ninguna cita coincide con los filtros." : "No hay citas registradas.", todas.length ? { texto: "Limpiar filtros", alHacer: limpiar } : null));
      return;
    }
    const ahora = new Date();
    this.#tabla.replaceChildren(el("table", { clase: "tabla" },
      el("caption", { clase: "solo-lectores", texto: "Citas registradas" }),
      el("thead", {}, el("tr", {}, ...["Folio", "Cliente", "Servicio", "Fecha y hora", "División", "Estado", "Acciones"].map((t) => el("th", { texto: t, attrs: { scope: "col" } })))),
      el("tbody", {}, ...visibles.map((c) => {
        const cliente = this.casa.cliente(c.clienteId);
        const puedeConfirmar = c.estado === "Pendiente" && !c.yaInicio(ahora);
        const puedeRealizar = c.estado === "Confirmada" && c.yaInicio(ahora);
        return el("tr", {},
          el("th", { texto: c.id, attrs: { scope: "row" } }),
          el("td", { texto: cliente?.nombre ?? c.clienteId, attrs: { "data-columna": "Cliente" } }),
          el("td", { texto: c.servicio, attrs: { "data-columna": "Servicio" } }),
          el("td", { texto: `${c.fecha} ${c.hora}`, attrs: { "data-columna": "Fecha y hora" } }),
          el("td", { texto: c.division, attrs: { "data-columna": "División" } }),
          el("td", { attrs: { "data-columna": "Estado" } }, insignia(c.estado, VARIANTE_CITA[c.estado])),
          el("td", { clase: "tabla__acciones" },
            el("button", { clase: "boton boton--chico", texto: "Confirmar", attrs: { type: "button", disabled: !puedeConfirmar, title: puedeConfirmar ? false : "Solo citas pendientes cuya hora no ha pasado" }, on: { click: () => this.#accion(c, "confirmar") } }),
            el("button", { clase: "boton boton--chico", texto: "Marcar realizada", attrs: { type: "button", disabled: !puedeRealizar, title: puedeRealizar ? false : "Solo citas confirmadas cuya hora ya pasó" }, on: { click: () => this.#accion(c, "realizar") } }),
            el("button", { clase: "boton boton--chico boton--peligro", texto: "Cancelar", attrs: { type: "button", disabled: !c.estaActiva }, on: { click: () => this.#accion(c, "cancelar") } }),
            el("details", { clase: "desplegable" }, el("summary", { texto: "Detalle" }),
              listaDatos([
                { etiqueta: "Correo", valor: cliente?.correo ?? "" },
                c.prendaId ? { etiqueta: "Diseño", valor: c.prendaId } : null,
                c.cotizacionId ? { etiqueta: "Cotización", valor: c.cotizacionId } : null,
                c.observaciones ? { etiqueta: "Observaciones", valor: c.observaciones } : null,
                { etiqueta: "Historial", valor: c.historial.map((h) => `${h.estado} (${fechaHora(h.fecha)})`).join("; ") }
              ], "datos datos--compacto"))));
      }))));
  }

  async #accion(cita, tipo) {
    const textos = {
      confirmar: ["¿Confirmar la cita?", "Confirmar", false],
      realizar: ["¿Marcar como realizada?", "Marcar realizada", false],
      cancelar: ["¿Cancelar la cita?", "Cancelar cita", true]
    }[tipo];
    const ok = await Dialogo.confirmar({ titulo: textos[0], mensaje: `${cita.id}: ${cita.servicio} el ${fechaLarga(cita.fecha)} a las ${cita.hora}.`, aceptar: textos[1], cancelar: "Volver", peligro: textos[2] });
    if (!ok) return;
    const operacion = { confirmar: (c) => c.confirmarCita(cita.id), realizar: (c) => c.realizarCita(cita.id), cancelar: (c) => c.cancelarCita(cita.id) }[tipo];
    const r = this.estado.ejecutar(operacion);
    if (!r.ok) { this.avisos.error(r.error.message); return; }
    this.avisos.exito(`La cita ${cita.id} quedó ${r.resultado.estado.toLowerCase()}.`);
    this.#pintar();
  }
}

// ======================================================================
// Encargos
// ======================================================================

export class VistaAdminEncargos extends Vista {
  #formulario;

  render() {
    const libres = this.casa.cotizaciones().filter((c) => !this.casa.encargoDeCotizacion(c.id));
    this.#formulario = new Formulario([
      { nombre: "cotizacionId", etiqueta: "Cotización", tipo: "select", requerido: true, vacio: libres.length ? "Elige una cotización" : "No hay cotizaciones sin encargo", opciones: libres.map((c) => [c.id, `${c.id}, ${this.casa.cliente(c.clienteId)?.nombre}, ${mxn(c.totalMXN)}`]), ayuda: "Máximo un encargo por cotización; el cliente se toma de la cotización." },
      { nombre: "fechaEstimada", etiqueta: "Fecha estimada de entrega", tipo: "fecha", requerido: true, min: hoyISO() }
    ], { cotizacionId: "", fechaEstimada: "" });

    const encargos = this.casa.encargos();
    return el("div", { clase: "vista vista--admin" },
      encabezadoVista("Encargos", "Avanza cada encargo una etapa a la vez."),
      el("section", { clase: "admin-formulario" },
        el("form", { clase: "formulario", attrs: { novalidate: true }, on: { submit: (e) => { e.preventDefault(); this.#crear(); } } },
          el("h2", { clase: "titulo-chico", texto: "Crear encargo a partir de una cotización" }),
          this.#formulario.render(),
          el("div", { clase: "formulario__acciones" },
            el("button", { clase: "boton boton--primario", texto: "Crear encargo", attrs: { type: "submit", disabled: libres.length === 0 } })))),
      encargos.length === 0 ? estadoVacio("No hay encargos todavía.", null, "sin-registros")
        : el("ul", { clase: "lista-registros" }, ...encargos.map((e) => {
          const cliente = this.casa.cliente(e.clienteId);
          return el("li", { clase: "registro" },
            el("div", { clase: "registro__cabecera" },
              el("h2", { clase: "titulo-chico", texto: `${e.id}, ${cliente?.nombre ?? e.clienteId}` }),
              insignia(e.estado, e.entregado ? "exito" : "info")),
            el("p", { texto: `Cotización ${e.cotizacionId}. Creado el ${fechaLarga(e.fechaCreacion)}; entrega estimada ${fechaLarga(e.fechaEstimada)}.` }),
            barraProgreso(e),
            el("details", { clase: "desplegable" }, el("summary", { texto: "Historial de etapas" }),
              e.historial.length ? el("ol", { clase: "lista-simple" }, ...e.historial.map((h) => el("li", { texto: `${h.etapa}: ${fechaHora(h.fecha)}` }))) : el("p", { clase: "nota", texto: "Aún no se completa ninguna etapa." })),
            el("button", {
              clase: "boton boton--secundario", texto: e.entregado ? "Entregado" : `Completar «${e.etapaActual}»`,
              attrs: { type: "button", disabled: e.entregado }, on: { click: () => this.#avanzar(e) }
            }));
        })));
  }

  #crear() {
    if (!this.#formulario.validarObligatorios()) return;
    const { cotizacionId, fechaEstimada } = this.#formulario.valores();
    const r = this.estado.ejecutar((casa) => casa.crearEncargo(cotizacionId, fechaEstimada));
    if (!r.ok) {
      if (!this.#formulario.mostrarError(r.error.campo, r.error.message)) this.avisos.error(r.error.message);
      return;
    }
    this.avisos.exito(`Encargo ${r.resultado.id} creado en etapa «${r.resultado.etapaActual}».`);
    this.gestor.refrescar();
  }

  async #avanzar(encargo) {
    const etapa = encargo.etapaActual;
    const final = encargo.etapasCompletadas === ETAPAS_ENCARGO.length - 1;
    const ok = await Dialogo.confirmar({
      titulo: `¿Completar «${etapa}»?`,
      mensaje: final ? "Es la última etapa: el encargo quedará entregado y ya no admitirá cambios." : `El encargo pasará a «${ETAPAS_ENCARGO[encargo.etapasCompletadas + 1]}». No se puede retroceder.`,
      aceptar: "Completar etapa"
    });
    if (!ok) return;
    const r = this.estado.ejecutar((casa) => casa.avanzarEncargo(encargo.id));
    if (!r.ok) { this.avisos.error(r.error.message); return; }
    this.avisos.exito(`${encargo.id}: ${r.resultado.progreso}% completado.`);
    this.gestor.refrescar();
  }
}

// ======================================================================
// Gestión de datos
// ======================================================================

export class VistaAdminDatos extends Vista {
  render() {
    const conteos = this.casa.conteos();
    const guardado = this.estado.guardado;
    const nombres = { prendas: "Prendas", colecciones: "Colecciones", clientes: "Clientes", citas: "Citas", cotizaciones: "Cotizaciones", encargos: "Encargos", tecnicas: "Técnicas", eventos: "Eventos", articulos: "Artículos" };
    const entradaArchivo = el("input", { attrs: { type: "file", accept: "application/json,.json", id: "archivo-respaldo" } });
    entradaArchivo.addEventListener("change", () => this.#importar(entradaArchivo));

    const simulacion = el("select", { attrs: { id: "simulacion-api" } },
      ...[["normal", "Normal (servicios reales)"], ["red", "Simular falta de conexión"], ["http", "Simular error HTTP 503"], ["invalida", "Simular respuesta inválida"]]
        .map(([v, t]) => el("option", { texto: t, attrs: { value: v, selected: simulacionApi.modo === v } })));
    simulacion.addEventListener("change", () => {
      simulacionApi.modo = simulacion.value;
      this.estado.notificar();
      this.avisos.info(simulacion.value === "normal" ? "Las APIs vuelven a funcionar normalmente." : "Simulación activa: prueba la conversión en el Atelier o la lista de países en Salón Privado.");
    });

    return el("div", { clase: "vista vista--admin" },
      encabezadoVista("Gestión de datos", "Respaldo, importación y datos de demostración."),
      el("div", { clase: "panel-columnas" },
        el("section", { clase: "tarjeta-panel" },
          el("h2", { clase: "titulo-chico", texto: "Registros guardados" }),
          el("table", { clase: "tabla tabla--compacta" },
            el("caption", { clase: "solo-lectores", texto: "Conteo de registros por tipo" }),
            el("thead", {}, el("tr", {}, el("th", { texto: "Tipo", attrs: { scope: "col" } }), el("th", { texto: "Registros", attrs: { scope: "col" } }))),
            el("tbody", {}, ...Object.entries(conteos).map(([k, n]) => el("tr", {}, el("th", { texto: nombres[k], attrs: { scope: "row" } }), el("td", { texto: String(n) }))))),
          el("p", { clase: guardado.ok ? "nota" : "aviso-en-linea", attrs: { role: "status" }, texto: guardado.ok ? `Último guardado: ${guardado.fecha ? fechaHora(guardado.fecha) : "sin cambios"}.` : guardado.mensaje })),
        el("section", { clase: "tarjeta-panel" },
          el("h2", { clase: "titulo-chico", texto: "Exportar respaldo" }),
          el("p", { texto: "Descarga un archivo JSON con todos los registros." }),
          el("button", { clase: "boton boton--primario", texto: "Exportar respaldo JSON", attrs: { type: "button" }, on: { click: () => this.#exportar() } }),
          el("h2", { clase: "titulo-chico", texto: "Importar respaldo" }),
          el("p", { texto: "El archivo se valida antes de reemplazar; si falla, no cambia nada." }),
          el("label", { texto: "Archivo de respaldo (.json)", attrs: { for: "archivo-respaldo" } }), entradaArchivo,
          el("h2", { clase: "titulo-chico", texto: "Datos de demostración" }),
          el("button", { clase: "boton boton--peligro", texto: "Restablecer datos de demostración", attrs: { type: "button" }, on: { click: () => this.#restablecer() } })),
        el("section", { clase: "tarjeta-panel" },
          el("h2", { clase: "titulo-chico", texto: "Prueba de APIs" }),
          el("p", { texto: "Simula una API caída para probar los mensajes de error." }),
          el("label", { texto: "Modo de las APIs", attrs: { for: "simulacion-api" } }), simulacion)));
  }

  #exportar() {
    const contenido = JSON.stringify({ version: 1, exportadoEn: new Date().toISOString(), ...this.casa.toJSON() }, null, 2);
    const blob = new Blob([contenido], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const enlace = el("a", { attrs: { href: url, download: `solenne-respaldo-${hoyISO()}.json` } });
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.avisos.exito("Respaldo exportado.");
  }

  async #importar(entrada) {
    const archivo = entrada.files?.[0];
    if (!archivo) return;
    let nueva;
    try {
      const texto = await archivo.text();
      let json;
      try { json = JSON.parse(texto); } catch (e) { throw new Error("El archivo no es JSON válido."); }
      nueva = CasaDeModas.desdeJSON(json);
    } catch (error) {
      entrada.value = "";
      await Dialogo.informar({ titulo: "No se importó el respaldo", mensaje: [error.message, "Los datos actuales se conservaron sin cambios."] });
      return;
    }
    const total = Object.values(nueva.conteos()).reduce((a, b) => a + b, 0);
    const ok = await Dialogo.confirmar({ titulo: "¿Reemplazar todos los datos?", mensaje: `El respaldo es válido y contiene ${total} registros. Los datos actuales de este navegador se reemplazarán.`, aceptar: "Importar y reemplazar", peligro: true });
    entrada.value = "";
    if (!ok) return;
    const guardado = this.estado.reemplazarCasa(nueva);
    this.avisos.exito("Respaldo importado.");
    if (!guardado) this.avisos.error(this.estado.guardado.mensaje);
    this.gestor.refrescar();
  }

  async #restablecer() {
    const ok = await Dialogo.confirmar({ titulo: "¿Restablecer los datos de demostración?", mensaje: "Se perderán todos los cambios: prendas, citas, cotizaciones y encargos volverán a su estado inicial.", aceptar: "Restablecer", peligro: true });
    if (!ok) return;
    try {
      const casa = await this.estado.semillasFrescas();
      this.estado.reemplazarCasa(casa);
      this.avisos.exito("Se restablecieron los datos de demostración.");
      this.gestor.refrescar();
    } catch (error) {
      this.avisos.error(error.message);
    }
  }
}
