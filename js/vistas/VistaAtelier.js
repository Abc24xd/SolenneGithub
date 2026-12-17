/**
 * VistaAtelier.js
 * Atelier Privé: configurador de 7 pasos con boceto SVG que cambia en vivo,
 * desglose y total calculados por el Tarifario, conversión MXN → USD/EUR con
 * Frankfurter y guardado de cotizaciones.
 * El borrador vive en EstadoAplicacion: sobrevive al cambiar de vista.
 */
import { Vista } from "./Vista.js";
import { el, reemplazar, mxn, divisa, encabezadoVista, listaDatos, fechaLarga, fechaHora, insignia } from "../componentes/dom.js";
import { Dialogo } from "../componentes/Dialogo.js";
import { bocetoComoNodo } from "../componentes/Boceto.js";
import { Configuracion, PASOS_ATELIER } from "../modelo/Configuracion.js";
import { Tarifario, TARIFAS } from "../modelo/Tarifario.js";
import { ErrorValidacion } from "../modelo/Validacion.js";
import {
  TIPOS_PRENDA, siluetasPorTipo, TEJIDOS, COLORES, NOMBRES_COLOR, escotesPorTipo, MANGAS,
  CONFECCIONES, DETALLES, DETALLE_PERMITIDO_EN, RANGOS_MEDIDA
} from "../modelo/Catalogos.js";
import { MonedaService, MONEDAS } from "../servicios/MonedaService.js";

const CAMPO_A_PASO = {
  tipo: 0, silueta: 1, tejido: 2, color: 3, escote: 3, mangas: 3, detalles: 4,
  confeccion: 5, busto: 5, cintura: 5, cadera: 5, estatura: 5, prendaId: 0, clienteId: 6
};
const DIVISION_DE_TIPO = { Gala: "Gala", "Cóctel": "Gala", Traje: "Gala", Novia: "Novia", XV: "XV" };
const RAZON_NO_PERMITIDO = { Sobrefalda: "solo XV", Tiara: "solo XV", Velo: "solo novia", Capa: "solo vestidos", Cristales: "solo vestidos" };

export class VistaAtelier extends Vista {
  #nodos = {};
  #conversion = null;      // última conversión válida (se recalcula si cambia el total)
  #moneda = "MXN";        // moneda elegida en el selector (MXN = sin convertir)
  #solicitud = 0;          // número de la última consulta (para ignorar respuestas viejas)
  #controlador = null;     // AbortController de la consulta en curso
  #guardada = null;        // cotización recién guardada (mensaje de éxito)

  constructor(ctx, params) {
    super(ctx, params);
    if (!this.estado.borrador) this.estado.fijarBorrador(new Configuracion());
  }

  get #borrador() { return this.estado.borrador; }
  get #config() { return this.#borrador.configuracion; }
  get #prenda() { return this.#config.prendaId ? this.casa.prendaActiva(this.#config.prendaId) : null; }

  render() {
    const config = this.#config;
    const prendaOrigen = config.prendaId ? this.casa.prenda(config.prendaId) : null;
    const origenInactivo = config.prendaId && !this.#prenda;

    const origen = el("div", { clase: "atelier__origen", attrs: { role: "status" } },
      el("p", {}, config.prendaId
        ? [el("span", { texto: "Partes del diseño " }), el("strong", { texto: `${prendaOrigen?.nombre ?? config.prendaId} (${config.prendaId})` }),
          origenInactivo ? el("span", { clase: "error-texto", texto: ". Ese diseño ya no está activo: empieza desde cero para guardar." }) : null]
        : [el("strong", { texto: "Diseño desde cero." }), el("span", { texto: " Elige cada parte paso a paso." })]),
      config.prendaId ? el("button", { clase: "boton boton--texto", texto: "Empezar desde cero", attrs: { type: "button" }, on: { click: () => this.#empezarDeCero() } }) : null);

    this.#nodos.pasos = el("ol", { clase: "pasos", attrs: { "aria-label": "Pasos del Atelier" } });
    this.#nodos.panel = el("section", { clase: "atelier__paso", attrs: { "aria-labelledby": "titulo-paso" } });
    this.#nodos.boceto = el("div", { clase: "boceto__lienzo" });
    this.#nodos.descripcionBoceto = el("figcaption", { clase: "boceto__pie" });
    this.#nodos.desglose = el("div", { clase: "desglose", attrs: { "aria-live": "polite" } });
    this.#nodos.conversion = el("div", { clase: "conversion" });

    const lateral = el("aside", { clase: "atelier__lateral", attrs: { "aria-label": "Boceto y cotización" } },
      el("figure", { clase: "boceto" }, this.#nodos.boceto, this.#nodos.descripcionBoceto),
      el("h2", { clase: "titulo-chico", texto: "Cotización estimada" }),
      this.#nodos.conversion,
      this.#nodos.desglose,
      el("div", { clase: "atelier__acciones" },
        el("button", { clase: "boton boton--secundario", texto: "Reiniciar", attrs: { type: "button" }, on: { click: () => this.#reiniciar() } }),
        el("button", { clase: "boton boton--secundario", texto: "Solicitar cita", attrs: { type: "button" }, on: { click: () => this.#solicitarCita() } }),
        el("button", { clase: "boton boton--primario", texto: "Guardar cotización", attrs: { type: "button" }, on: { click: () => this.#guardar() } })),
      el("p", { clase: "nota", texto: "La cotización es una estimación, no un pedido." }));

    const raiz = el("div", { clase: "vista vista--atelier" },
      encabezadoVista("Atelier Privé", "Diseña tu prenda y ve el precio al instante."),
      origen,
      el("div", { clase: "atelier" },
        el("div", { clase: "atelier__principal" }, this.#nodos.pasos, this.#nodos.panel),
        lateral));

    this.#pintarPasos();
    this.#pintarPaso();
    this.#actualizarVistaPrevia();
    this.#pintarConversion();
    return raiz;
  }

  unmount() {
    this.#controlador?.abort();
    super.unmount();
  }

  /** Al salir con cambios sin guardar: conservar, descartar o seguir editando. */
  async puedeSalir() {
    if (!this.#borrador?.sucio) return true;
    const decision = await Dialogo.elegir({
      titulo: "Tienes cambios sin guardar en el Atelier",
      mensaje: "Puedes conservar el borrador en memoria para seguir después, descartarlo o quedarte a guardarlo.",
      opciones: [
        { valor: "conservar", texto: "Conservar borrador", estilo: "boton--primario" },
        { valor: "descartar", texto: "Descartar cambios", estilo: "boton--peligro" },
        { valor: "seguir", texto: "Seguir editando", estilo: "boton--secundario", seguro: true }
      ]
    });
    if (decision === "conservar") return true;
    if (decision === "descartar") { this.estado.descartarBorrador(); return true; }
    return false;
  }

  // ======================================================================
  // Pasos
  // ======================================================================

  #pintarPasos() {
    const actual = this.#borrador.paso;
    this.#nodos.pasos.replaceChildren(...PASOS_ATELIER.map((nombre, i) => {
      const estado = i < actual ? "hecho" : i === actual ? "actual" : "pendiente";
      const boton = el("button", {
        clase: `paso paso--${estado}`, attrs: { type: "button", "aria-current": i === actual ? "step" : false, disabled: i > actual },
        on: { click: () => this.#irAPaso(i) }
      }, el("span", { clase: "paso__numero", texto: String(i + 1) }), el("span", { clase: "paso__nombre", texto: nombre }),
      el("span", { clase: "solo-lectores", texto: estado === "hecho" ? " (completado)" : estado === "actual" ? " (paso actual)" : "" }));
      return el("li", {}, boton);
    }));
  }

  #irAPaso(indice) {
    if (indice > this.#borrador.paso) return;
    this.estado.marcarBorrador({ paso: indice });
    this.#pintarPasos();
    this.#pintarPaso();
  }

  #avanzar() {
    try {
      this.#config.validarPaso(this.#borrador.paso, this.#prenda);
    } catch (error) {
      this.#mostrarError(error.message);
      return;
    }
    this.estado.marcarBorrador({ paso: Math.min(this.#borrador.paso + 1, PASOS_ATELIER.length - 1) });
    this.#pintarPasos();
    this.#pintarPaso();
  }

  #retroceder() {
    this.estado.marcarBorrador({ paso: Math.max(this.#borrador.paso - 1, 0) });
    this.#pintarPasos();
    this.#pintarPaso();
  }

  #mostrarError(mensaje) {
    this.#nodos.error.textContent = mensaje;
    this.#nodos.error.hidden = !mensaje;
  }

  #pintarPaso() {
    const paso = this.#borrador.paso;
    const config = this.#config;
    this.#nodos.error = el("p", { clase: "atelier__error", attrs: { role: "alert", hidden: true } });
    this.#nodos.aviso = el("p", { clase: "atelier__aviso", attrs: { "aria-live": "polite" } });
    const contenido = [
      () => this.#pasoTipo(config),
      () => this.#grupoRadios("silueta", "Silueta", siluetasPorTipo(config.tipo).map((v) => ({ valor: v, texto: v })), config.silueta),
      () => this.#pasoTejido(config),
      () => this.#pasoColor(config),
      () => this.#pasoDetalles(config),
      () => this.#pasoConfeccion(config),
      () => this.#pasoResumen(config)
    ][paso]();

    const navegacion = el("div", { clase: "atelier__navegacion" },
      el("button", { clase: "boton boton--secundario", texto: "Anterior", attrs: { type: "button", disabled: paso === 0 }, on: { click: () => this.#retroceder() } }),
      paso < PASOS_ATELIER.length - 1
        ? el("button", { clase: "boton boton--primario", texto: "Siguiente", attrs: { type: "button" }, on: { click: () => this.#avanzar() } })
        : null);

    this.#nodos.panel.replaceChildren(
      el("h2", { texto: `Paso ${paso + 1} de ${PASOS_ATELIER.length}: ${PASOS_ATELIER[paso]}`, attrs: { id: "titulo-paso", tabindex: "-1" } }),
      contenido, this.#nodos.aviso, this.#nodos.error, navegacion);
  }

  /** Registra un cambio: borrador sucio, boceto y total actualizados. */
  #cambio(aplicar) {
    try {
      aplicar();
      this.#mostrarError("");
    } catch (error) {
      this.#mostrarError(error instanceof ErrorValidacion ? error.message : "No se pudo aplicar el cambio.");
      return;
    }
    this.#guardada = null;
    this.estado.marcarBorrador({ sucio: true });
    this.#actualizarVistaPrevia();
  }

  #grupoRadios(nombre, leyenda, opciones, actual, alCambiar = null) {
    return el("fieldset", { clase: "opciones" },
      el("legend", { texto: leyenda }),
      ...opciones.map((op) => el("label", { clase: `opcion${op.deshabilitado ? " opcion--deshabilitada" : ""}` },
        el("input", {
          attrs: { type: "radio", name: nombre, value: op.valor, checked: op.valor === actual, disabled: op.deshabilitado },
          on: { change: () => (alCambiar ? alCambiar(op.valor) : this.#cambio(() => { this.#config[nombre] = op.valor; })) }
        }),
        op.muestra ?? null,
        el("span", { clase: "opcion__texto", texto: op.texto }),
        op.detalle ? el("span", { clase: "opcion__detalle", texto: op.detalle }) : null)));
  }

  #pasoTipo(config) {
    const desdePrenda = Boolean(config.prendaId);
    return el("div", {},
      desdePrenda ? el("p", { clase: "nota", texto: "Un diseño del catálogo conserva su tipo. Usa «Empezar desde cero» para elegir otro." }) : null,
      this.#grupoRadios("tipo", "Tipo de prenda", TIPOS_PRENDA.map((t) => ({
        valor: t, texto: t, detalle: desdePrenda ? "" : `Base ${mxn(TARIFAS.base[t])}`, deshabilitado: desdePrenda && t !== config.tipo
      })), config.tipo, (tipo) => this.#cambio(() => {
        const retirados = this.#config.cambiarTipo(tipo, this.#prenda);
        if (retirados.length > 0) {
          const mensaje = `Al cambiar a ${tipo} se retiró lo que no es compatible: ${retirados.join(", ")}.`;
          this.#nodos.aviso.textContent = mensaje;
          this.avisos.info(mensaje);
        } else {
          this.#nodos.aviso.textContent = "";
        }
      })));
  }

  #pasoTejido(config) {
    const prenda = this.#prenda;
    return this.#grupoRadios("tejido", "Tejido", TEJIDOS.map((t) => {
      const incluido = prenda && prenda.material === t;
      return { valor: t, texto: t, detalle: incluido ? "Incluido en el diseño" : `+ ${mxn(TARIFAS.tejido[t])}` };
    }), config.tejido);
  }

  #pasoColor(config) {
    const muestra = (hex) => { const s = el("span", { clase: "muestra-color", attrs: { "aria-hidden": "true" } }); s.style.backgroundColor = hex; return s; };
    return el("div", { clase: "pila" },
      this.#grupoRadios("color", "Color", NOMBRES_COLOR.map((c) => ({ valor: c, texto: c, muestra: muestra(COLORES[c]) })), config.color),
      this.#grupoRadios("escote", config.tipo === "Traje" ? "Solapa" : "Escote", escotesPorTipo(config.tipo).map((e) => ({ valor: e, texto: e })), config.escote),
      this.#grupoRadios("mangas", "Mangas", MANGAS.map((m) => ({ valor: m, texto: m })), config.mangas),
      el("p", { clase: "nota", texto: "El color, el escote y las mangas no cambian el precio." }));
  }

  #pasoDetalles(config) {
    const prenda = this.#prenda;
    const permitidos = config.detallesPermitidos(prenda);
    return el("fieldset", { clase: "opciones" },
      el("legend", { texto: "Detalles opcionales (puedes elegir varios)" }),
      ...DETALLES.map((d) => {
        const permitido = permitidos.includes(d);
        const incluido = prenda?.detallesIncluidos.includes(d);
        let razon = "";
        if (!permitido) {
          razon = !DETALLE_PERMITIDO_EN[d].includes(config.tipo) ? `No disponible: ${RAZON_NO_PERMITIDO[d] ?? "no compatible"}` : "No disponible en este diseño";
        }
        return el("label", { clase: `opcion${permitido ? "" : " opcion--deshabilitada"}` },
          el("input", {
            attrs: { type: "checkbox", name: "detalles", value: d, checked: config.detalles.includes(d), disabled: !permitido },
            on: { change: () => this.#cambio(() => this.#config.alternarDetalle(d, prenda)) }
          }),
          el("span", { clase: "opcion__texto", texto: d }),
          el("span", { clase: "opcion__detalle", texto: razon || (incluido ? "Incluido en el diseño" : `+ ${mxn(TARIFAS.detalle[d])}`) }));
      }));
  }

  #pasoConfeccion(config) {
    const medidas = el("fieldset", { clase: "medidas", attrs: { hidden: config.confeccion !== "A medida" } },
      el("legend", { texto: "Medidas ficticias en centímetros" }),
      el("p", { clase: "nota", texto: "Usa medidas de prueba." }),
      ...Object.entries(RANGOS_MEDIDA).map(([clave, rango]) => {
        const id = `medida-${clave}`;
        return el("div", { clase: "campo" },
          el("label", { texto: `${rango.etiqueta} (${rango.min} a ${rango.max} cm)`, attrs: { for: id } }),
          el("input", {
            attrs: { id, type: "number", min: rango.min, max: rango.max, step: "0.5", inputmode: "decimal", value: config.medidas[clave] },
            on: { input: (e) => this.#cambio(() => this.#config.fijarMedida(clave, e.target.value)) }
          }));
      }));
    return el("div", { clase: "pila" },
      this.#grupoRadios("confeccion", "Confección", CONFECCIONES.map((c) => ({ valor: c, texto: c, detalle: TARIFAS.confeccion[c] ? `+ ${mxn(TARIFAS.confeccion[c])}` : "Sin costo" })),
        config.confeccion, (valor) => this.#cambio(() => { this.#config.confeccion = valor; medidas.hidden = valor !== "A medida"; })),
      medidas);
  }

  #pasoResumen(config) {
    const perfil = this.estado.perfilActivo;
    let errorValidacion = "";
    try { config.validarCompleta(this.#prenda); } catch (e) { errorValidacion = e.message; }
    const partes = [
      listaDatos([
        { etiqueta: "Origen", valor: config.prendaId ? `Diseño ${config.prendaId}` : "Desde cero" },
        { etiqueta: "Tipo", valor: config.tipo },
        { etiqueta: "Silueta", valor: config.silueta },
        { etiqueta: "Tejido", valor: config.tejido },
        { etiqueta: "Color", valor: config.color },
        { etiqueta: config.tipo === "Traje" ? "Solapa" : "Escote", valor: config.escote },
        { etiqueta: "Mangas", valor: config.mangas },
        { etiqueta: "Detalles", valor: config.detalles.length ? config.detalles.join(", ") : "Ninguno" },
        { etiqueta: "Confección", valor: config.confeccion },
        config.confeccion === "A medida" ? { etiqueta: "Medidas", valor: Object.entries(config.medidas).map(([k, v]) => `${RANGOS_MEDIDA[k].etiqueta.toLowerCase()} ${v} cm`).join(", ") } : null,
        { etiqueta: "Cliente", valor: `${perfil.nombre} (perfil activo)` }
      ], "datos datos--resumen"),
      errorValidacion ? el("p", { clase: "atelier__error", texto: `Falta completar: ${errorValidacion}` }) : el("p", { clase: "nota", texto: "Todo listo. Revisa el total y guarda la cotización." })
    ];
    if (this.#guardada) {
      const cot = this.#guardada;
      partes.push(el("div", { clase: "exito", attrs: { role: "status" } },
        el("p", {}, el("strong", { texto: `Cotización ${cot.id} guardada` }), ` para ${perfil.nombre}, ${fechaHora(cot.fecha)}. Total ${mxn(cot.totalMXN)}.`),
        el("div", { clase: "fila-botones" },
          el("button", { clase: "boton boton--secundario", texto: "Ver en Mi Maison", attrs: { type: "button" }, on: { click: () => { this.estado.pestanaMiMaison = "cotizaciones"; this.gestor.navegar("mi-maison"); } } }),
          el("button", { clase: "boton boton--secundario", texto: "Solicitar cita con esta cotización", attrs: { type: "button" }, on: { click: () => this.gestor.navegar("salon", { cotizacionId: cot.id, division: DIVISION_DE_TIPO[cot.configuracion.tipo] }) } }))));
    }
    return el("div", { clase: "pila" }, ...partes);
  }

  // ======================================================================
  // Boceto y desglose
  // ======================================================================

  #actualizarVistaPrevia() {
    const config = this.#config;
    const tipo = config.tipo || "Gala";
    const silueta = config.silueta || siluetasPorTipo(tipo)[0];
    const descripcion = `Boceto: ${tipo.toLowerCase()} silueta ${silueta.toLowerCase()}, color ${(config.color || "sin elegir").toLowerCase()}, ${config.tejido ? config.tejido.toLowerCase() : "tejido sin elegir"}${config.detalles.length ? `, con ${config.detalles.join(", ").toLowerCase()}` : ""}.`;
    this.#nodos.boceto.replaceChildren(bocetoComoNodo({
      uid: "atelier", tipo, silueta, color: config.color || "Marfil", tejido: config.tejido,
      escote: config.escote || escotesPorTipo(tipo)[0], mangas: config.mangas || "Sin mangas", detalles: config.detalles
    }, descripcion));
    this.#nodos.descripcionBoceto.textContent = descripcion;

    const { lineas, total } = Tarifario.calcular(config, this.#prenda);
    this.#totalActual = total;
    this.#nodos.desglose.replaceChildren(lineas.length === 0
      ? el("p", { clase: "nota", texto: "Elige el tipo de prenda para ver el precio base." })
      : el("table", { clase: "tabla-desglose" },
        el("caption", { clase: "solo-lectores", texto: "Desglose de la cotización" }),
        el("thead", {}, el("tr", {}, el("th", { texto: "Concepto", attrs: { scope: "col" } }), el("th", { texto: "Importe", attrs: { scope: "col" } }))),
        el("tbody", {}, ...lineas.map((l) => el("tr", {},
          el("th", { attrs: { scope: "row" } }, el("span", { clase: "desglose__concepto", texto: l.concepto }), el("span", { clase: "desglose__detalle", texto: l.detalle })),
          el("td", { texto: l.incluido ? "Incluido" : this.#importe(l.importe) })))),
        el("tfoot", {}, el("tr", {}, el("th", { texto: "Total", attrs: { scope: "row" } }), el("td", { clase: "total", texto: this.#importe(total) })))));

    // Si ya había una conversión, el total nuevo se convierte con la misma tasa y fecha
    if (this.#conversion) {
      this.#conversion = { ...this.#conversion, resultado: MonedaService.convertir(total, this.#conversion.tasa), totalBase: total };
    }
    this.#pintarFuente();
  }

  /** Importe en la moneda elegida: MXN tal cual, o convertido con la tasa consultada. */
  #importe(valorMXN) {
    const c = this.#conversion;
    return c ? divisa(MonedaService.convertir(valorMXN, c.tasa), c.moneda) : mxn(valorMXN);
  }

  #totalActual = 0;

  // ======================================================================
  // Conversión de moneda (API Frankfurter)
  // ======================================================================

  #pintarConversion() {
    const idSelect = "atelier-moneda";
    const nombres = { MXN: "Peso mexicano (MXN)", USD: "Dólar estadounidense (USD)", EUR: "Euro (EUR)" };
    this.#nodos.monedaSelect = el("select", { attrs: { id: idSelect } },
      ...["MXN", ...MONEDAS].map((m) => el("option", { texto: nombres[m], attrs: { value: m, selected: m === this.#moneda } })));
    this.#nodos.monedaSelect.addEventListener("change", () => {
      this.#moneda = this.#nodos.monedaSelect.value;
      this.#controlador?.abort();   // una consulta pendiente de otra moneda ya no sirve
      this.#solicitud += 1;
      this.#conversion = null;      // vuelve a pesos hasta que se pulse Convertir
      this.#nodos.botonConvertir.disabled = this.#moneda === "MXN";
      this.#nodos.estadoConversion.replaceChildren();
      this.#actualizarVistaPrevia();
    });
    this.#nodos.botonConvertir = el("button", {
      clase: "boton boton--secundario", texto: "Convertir",
      attrs: { type: "button", disabled: this.#moneda === "MXN" }, on: { click: () => this.#convertir() }
    });
    this.#nodos.estadoConversion = el("div", { clase: "conversion__estado", attrs: { "aria-live": "polite" } });
    this.#nodos.conversion.replaceChildren(
      el("div", { clase: "conversion__controles" },
        el("label", { texto: "Moneda", attrs: { for: idSelect } }), this.#nodos.monedaSelect, this.#nodos.botonConvertir),
      this.#nodos.estadoConversion);
  }

  /** Aplica una tasa (de la API o de respaldo) y vuelve a pintar el desglose en esa moneda. */
  #aplicarTasa(tasa) {
    this.#conversion = { ...tasa, resultado: MonedaService.convertir(this.#totalActual, tasa.tasa), totalBase: this.#totalActual };
    this.#nodos.estadoConversion.replaceChildren();
    this.#actualizarVistaPrevia();
  }

  async #convertir() {
    if (this.#moneda === "MXN") return;
    if (this.#totalActual <= 0) {
      this.#nodos.estadoConversion.replaceChildren(el("p", { clase: "nota", texto: "Primero elige el tipo de prenda para tener un total." }));
      return;
    }
    this.#controlador?.abort();
    this.#controlador = new AbortController();
    const numero = ++this.#solicitud;
    const moneda = this.#moneda;
    const servicio = this.ctx.servicios.moneda;
    this.#nodos.botonConvertir.disabled = true;
    this.#nodos.estadoConversion.replaceChildren(el("p", { clase: "cargando", attrs: { role: "status" }, texto: `Consultando el tipo de cambio (${moneda})…` }));
    try {
      const tasa = await servicio.obtenerTasa(moneda, { senal: this.#controlador.signal });
      if (numero !== this.#solicitud) return; // respuesta obsoleta: se ignora
      this.#aplicarTasa(tasa);
    } catch (error) {
      if (numero !== this.#solicitud || error.tipo === "cancelado") return;
      this.#conversion = null;
      const respaldo = servicio.respaldo(moneda);
      reemplazar(this.#nodos.estadoConversion,
        el("p", { clase: "atelier__error", attrs: { role: "alert" }, texto: `No se pudo obtener el tipo de cambio: ${error.message}` }),
        el("div", { clase: "fila-botones" },
          el("button", { clase: "boton boton--secundario", texto: "Reintentar", attrs: { type: "button" }, on: { click: () => this.#convertir() } }),
          respaldo ? el("button", {
            clase: "boton boton--texto", texto: `Usar el último tipo de cambio guardado (${fechaLarga(respaldo.fechaReferencia)})`, attrs: { type: "button" },
            on: { click: () => this.#aplicarTasa(respaldo) }
          }) : null),
        respaldo ? null : el("p", { clase: "nota", texto: "Conversión no disponible. El total se mantiene en pesos mexicanos." }));
      this.#actualizarVistaPrevia();
    } finally {
      if (numero === this.#solicitud) this.#nodos.botonConvertir.disabled = this.#moneda === "MXN";
    }
  }

  /** Línea discreta con la fuente del tipo de cambio, solo cuando el desglose está convertido. */
  #pintarFuente() {
    const c = this.#conversion;
    if (!this.#nodos.desglose || !c || this.#totalActual <= 0) return;
    this.#nodos.desglose.append(
      el("p", { clase: "nota conversion__fuente", texto: `Importes en ${c.moneda}. Tipo de cambio: ${c.fuente}, ${fechaLarga(c.fechaReferencia)}.` }));
    if (c.origen === "respaldo") this.#nodos.desglose.append(insignia(`Tipo de cambio de respaldo consultado el ${fechaHora(c.consultadaEn)}`, "advertencia"));
  }

  // ======================================================================
  // Acciones
  // ======================================================================

  async #reiniciar() {
    const ok = await Dialogo.confirmar({
      titulo: "¿Reiniciar el diseño?",
      mensaje: "Se borrarán las elecciones del borrador y volverás al paso 1.",
      aceptar: "Reiniciar", cancelar: "Cancelar", peligro: true
    });
    if (!ok) return;
    const prenda = this.#prenda;
    this.estado.fijarBorrador(prenda ? Configuracion.desdePrenda(prenda) : new Configuracion());
    this.avisos.info("El borrador se reinició.");
    this.gestor.refrescar();
  }

  async #empezarDeCero() {
    if (this.#borrador.sucio) {
      const ok = await Dialogo.confirmar({ titulo: "¿Empezar desde cero?", mensaje: "Se perderán los cambios hechos sobre el diseño del catálogo.", aceptar: "Empezar desde cero", peligro: true });
      if (!ok) return;
    }
    this.estado.fijarBorrador(new Configuracion());
    this.gestor.refrescar();
  }

  #guardar() {
    const perfil = this.estado.perfilActivo;
    const conversion = this.#conversion
      ? { moneda: this.#conversion.moneda, tasa: this.#conversion.tasa, resultado: MonedaService.convertir(this.#totalActual, this.#conversion.tasa), fechaReferencia: this.#conversion.fechaReferencia, fuente: this.#conversion.fuente, consultadaEn: this.#conversion.consultadaEn, origen: this.#conversion.origen }
      : null;
    const r = this.estado.ejecutar((casa) => casa.guardarCotizacion(this.#config, perfil.id, { conversion }));
    if (!r.ok) {
      const paso = CAMPO_A_PASO[r.error.campo];
      if (paso !== undefined && paso !== this.#borrador.paso) {
        this.estado.marcarBorrador({ paso: Math.min(paso, this.#borrador.paso) });
        this.#pintarPasos();
        this.#pintarPaso();
      }
      this.#mostrarError(r.error.message);
      this.avisos.error(`No se guardó la cotización: ${r.error.message}`);
      return;
    }
    this.#guardada = r.resultado;
    this.estado.marcarBorrador({ sucio: false, paso: PASOS_ATELIER.length - 1 });
    this.#pintarPasos();
    this.#pintarPaso();
    if (r.guardado) this.avisos.exito(`Cotización ${r.resultado.id} guardada en Mi Maison.`);
    else this.avisos.error(this.estado.guardado.mensaje);
  }

  #solicitarCita() {
    const config = this.#config;
    this.gestor.navegar("salon", { prendaId: config.prendaId || "", division: DIVISION_DE_TIPO[config.tipo] ?? "" });
  }
}
