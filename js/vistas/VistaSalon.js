/**
 * VistaSalon.js
 * Salón Privado: solicitud simulada de cita. Usa CountriesNow para la
 * lista de países y la lada telefónica, marca los horarios ocupados del día
 * elegido y valida con las reglas del modelo antes de guardar.
 */
import { Vista } from "./Vista.js";
import { el, reemplazar, encabezadoVista, listaDatos, fechaLarga, fechaHora, insignia } from "../componentes/dom.js";
import { Formulario } from "../componentes/Formulario.js";
import { Dialogo } from "../componentes/Dialogo.js";
import { SERVICIOS, DIVISIONES, NOMBRE_DIVISION, HORARIO } from "../modelo/Catalogos.js";
import { hoyISO } from "../modelo/Validacion.js";

export class VistaSalon extends Vista {
  #formulario;
  #contenedorFormulario;
  #resultado;
  #estadoPaises;
  #paises = [];
  #controlador = null;

  render() {
    this.#resultado = el("div", { attrs: { "aria-live": "polite" } });
    this.#estadoPaises = el("p", { clase: "estado-api", attrs: { role: "status" } });
    this.#contenedorFormulario = el("div");
    this.#pintarFormulario(this.#valoresIniciales());

    const formulario = el("form", { clase: "formulario", attrs: { novalidate: true, "aria-labelledby": "titulo-salon" }, on: { submit: (e) => { e.preventDefault(); this.#enviar(); } } },
      this.#contenedorFormulario,
      this.#estadoPaises,
      el("div", { clase: "formulario__acciones" },
        el("button", { clase: "boton boton--primario", texto: "Enviar solicitud", attrs: { type: "submit" } }),
        el("button", { clase: "boton boton--secundario", texto: "Limpiar", attrs: { type: "button" }, on: { click: () => this.#pintarFormulario(this.#valoresIniciales(true)) } })));

    const encabezado = encabezadoVista("Salón Privado", "Agenda una cita privada con la casa.");
    encabezado.querySelector("h1").id = "titulo-salon";

    return el("div", { clase: "vista vista--salon" },
      encabezado,
      el("div", { clase: "salon" },
        formulario,
        el("aside", { clase: "salon__info", attrs: { "aria-label": "Horario y condiciones" } },
          el("h2", { clase: "titulo-chico", texto: "Horario de atención" }),
          el("p", { texto: "Lunes a sábado, de 10:00 a 18:00. Citas de 60 minutos; la última inicia a las 17:00." }),
          el("h2", { clase: "titulo-chico", texto: "Antes de enviar" }),
          el("ul", { clase: "lista-simple" },
            el("li", { texto: "Usa datos ficticios de una persona adulta." }),
            el("li", { texto: "Para XV años, registra a la persona adulta responsable." }),
            el("li", { texto: "La solicitud no es una cita confirmada." })),
          this.#resultado)));
  }

  mount() {
    this.#cargarPaises();
  }

  unmount() {
    this.#controlador?.abort();
    super.unmount();
  }

  #valoresIniciales(limpiar = false) {
    const perfil = this.estado.perfilActivo;
    const previos = this.#formulario && !limpiar ? this.#formulario.valores() : {};
    return {
      nombre: perfil.nombre, correo: perfil.correo, telefono: perfil.telefono, pais: perfil.pais || "MX",
      servicio: "Asesoría", division: this.params.division || "Gala", fecha: "", hora: "",
      prendaId: this.params.prendaId || "", cotizacionId: this.params.cotizacionId || "", observaciones: "",
      ...(limpiar ? {} : previos)
    };
  }

  #definiciones(v) {
    const hoy = hoyISO();
    const ocupadas = v.fecha ? HORARIO.horas.filter((h) => this.casa.horarioOcupado(v.fecha, h)) : [];
    const ahora = new Date();
    const pasadas = v.fecha === hoy ? HORARIO.horas.filter((h) => Number(h.slice(0, 2)) <= ahora.getHours()) : [];
    const prendas = this.casa.prendas({ division: v.division, soloActivas: true }).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    const cotizaciones = this.casa.cotizaciones({ clienteId: this.estado.perfilActivo.id });
    const paises = this.#paises.length ? this.#paises : [{ codigo: v.pais || "MX", nombre: "Cargando países…", lada: "" }];
    return [
      { nombre: "nombre", etiqueta: "Nombre completo (persona adulta)", tipo: "texto", requerido: true, max: 100, autocompletar: "off" },
      { nombre: "correo", etiqueta: "Correo electrónico", tipo: "correo", requerido: true, max: 120, ayuda: "Si el correo ya existe, se usa ese cliente.", autocompletar: "off" },
      { nombre: "pais", etiqueta: "País de residencia", tipo: "select", opciones: paises.map((p) => [p.codigo, `${p.nombre}${p.lada ? ` (${p.lada})` : ""}`]) },
      { nombre: "telefono", etiqueta: "Teléfono (opcional)", tipo: "tel", max: 20, ayuda: "Al elegir el país se propone su lada." },
      { nombre: "servicio", etiqueta: "Servicio", tipo: "select", requerido: true, opciones: SERVICIOS },
      { nombre: "division", etiqueta: "División", tipo: "select", requerido: true, opciones: DIVISIONES.map((d) => [d, NOMBRE_DIVISION[d]]) },
      { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true, min: hoy, ayuda: "Lunes a sábado." },
      {
        nombre: "hora", etiqueta: "Hora de inicio", tipo: "select", requerido: true, vacio: "Elige una hora",
        opciones: HORARIO.horas.map((h) => [h, ocupadas.includes(h) ? `${h} (ocupada)` : pasadas.includes(h) ? `${h} (ya pasó)` : h]),
        ayuda: v.fecha ? (ocupadas.length ? `Horarios ocupados ese día: ${ocupadas.join(", ")}.` : "Todos los horarios de ese día están libres.") : "Elige primero la fecha para ver la disponibilidad."
      },
      { nombre: "prendaId", etiqueta: "Diseño de referencia (opcional)", tipo: "select", vacio: "Ninguno", opciones: prendas.map((p) => [p.id, `${p.nombre} (${p.id})`]) },
      { nombre: "cotizacionId", etiqueta: "Cotización de referencia (opcional)", tipo: "select", vacio: cotizaciones.length ? "Ninguna" : "El perfil activo no tiene cotizaciones", ayuda: "Cotizaciones del perfil activo (Mi Maison).", opciones: cotizaciones.map((c) => [c.id, `${c.id}, ${c.descripcionCorta}`]) },
      { nombre: "observaciones", etiqueta: "Observaciones (opcional)", tipo: "area", max: 500, filas: 3, ayuda: "Máximo 500 caracteres." }
    ];
  }

  #pintarFormulario(valores) {
    this.#formulario = new Formulario(this.#definiciones(valores), valores, (campo, v) => {
      if (campo === "pais") {
        const pais = this.#paises.find((p) => p.codigo === v.pais);
        const tel = this.#formulario.control("telefono");
        if (pais?.lada && tel && !tel.value.trim()) tel.value = `${pais.lada} `;
      }
      // Cambios que modifican otras listas: se vuelve a dibujar conservando lo escrito
      if (["fecha", "division"].includes(campo)) {
        if (campo === "division") v.prendaId = "";
        const activo = document.activeElement?.id;
        this.#pintarFormulario(v);
        if (activo) document.getElementById(activo)?.focus();
      }
    });
    this.#contenedorFormulario.replaceChildren(this.#formulario.render());
  }

  async #cargarPaises() {
    this.#controlador = new AbortController();
    this.#estadoPaises.replaceChildren(el("span", { texto: "Cargando la lista de países (CountriesNow)…" }));
    try {
      const { paises, origen, aviso } = await this.ctx.servicios.paises.obtenerPaises({ senal: this.#controlador.signal });
      this.#paises = paises;
      this.#pintarFormulario(this.#formulario.valores());
      const textos = { api: `Lista de ${paises.length} países obtenida de CountriesNow.`, cache: aviso, local: aviso };
      reemplazar(this.#estadoPaises,
        insignia(origen === "api" ? "Servicio en línea" : origen === "cache" ? "Respaldo guardado" : "Lista local", origen === "api" ? "exito" : "advertencia"),
        el("span", { texto: ` ${textos[origen]}` }),
        origen !== "api" ? el("button", { clase: "boton boton--texto", texto: "Reintentar", attrs: { type: "button" }, on: { click: () => this.#cargarPaises() } }) : null);
    } catch (error) {
      if (error.tipo !== "cancelado") this.#estadoPaises.textContent = error.message;
    }
  }

  async #enviar() {
    const f = this.#formulario;
    if (!f.validarObligatorios()) return;
    const datos = f.valores();
    const existente = this.casa.clientePorCorreo(datos.correo);
    let sobrescribir = false;
    if (existente && (existente.nombre !== datos.nombre.trim() || (datos.telefono.trim() && existente.telefono !== datos.telefono.trim()))) {
      const decision = await Dialogo.elegir({
        titulo: "Ese correo ya está registrado",
        mensaje: [`El correo pertenece a ${existente.nombre}${existente.telefono ? `, teléfono ${existente.telefono}` : ""}.`, "¿Quieres conservar los datos guardados o actualizarlos con los que escribiste?"],
        opciones: [
          { valor: "conservar", texto: "Conservar datos guardados", estilo: "boton--primario" },
          { valor: "actualizar", texto: "Actualizar datos", estilo: "boton--secundario" },
          { valor: "cancelar", texto: "Cancelar", estilo: "boton--secundario", seguro: true }
        ]
      });
      if (decision !== "conservar" && decision !== "actualizar") return;
      sobrescribir = decision === "actualizar";
    }
    const r = this.estado.ejecutar((casa) => casa.registrarCita(datos, { sobrescribirCliente: sobrescribir }));
    if (!r.ok) {
      if (!f.mostrarError(r.error.campo, r.error.message)) this.avisos.error(r.error.message);
      return;
    }
    const { cita, cliente, clienteNuevo } = r.resultado;
    this.#resultado.replaceChildren(el("div", { clase: "exito", attrs: { role: "status", tabindex: "-1" } },
      el("h2", { clase: "titulo-chico", texto: `Solicitud ${cita.id} registrada` }),
      listaDatos([
        { etiqueta: "Cliente", valor: `${cliente.nombre}${clienteNuevo ? " (cliente nuevo)" : ""}` },
        { etiqueta: "Servicio", valor: cita.servicio },
        { etiqueta: "Fecha y hora", valor: `${fechaLarga(cita.fecha)}, ${cita.hora}` },
        { etiqueta: "Estado", valor: cita.estado },
        { etiqueta: "Registrada", valor: fechaHora(cita.fechaRegistro) }
      ], "datos datos--compacto"),
      el("p", { clase: "nota", texto: "Puedes consultarla o cancelarla en Mi Maison." }),
      el("button", { clase: "boton boton--secundario", texto: "Ver mis citas", attrs: { type: "button" }, on: { click: () => { if (cliente.id !== this.estado.perfilActivo.id) this.estado.cambiarPerfil(cliente.id); this.estado.pestanaMiMaison = "citas"; this.gestor.navegar("mi-maison"); } } })));
    this.#resultado.firstChild.focus();
    this.avisos.exito(`Solicitud ${cita.id} registrada como pendiente.`);
    if (!r.guardado) this.avisos.error(this.estado.guardado.mensaje);
    // Limpiar solo después de guardar correctamente
    this.#pintarFormulario(this.#valoresIniciales(true));
  }
}
