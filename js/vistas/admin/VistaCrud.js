/**
 * VistaCrud.js
 * Base de las pantallas CRUD de Backstage: tabla con búsqueda y filtros,
 * formulario con modo «Nuevo» o «Editando», botones Guardar, Cancelar y
 * Limpiar, errores junto al campo y confirmación antes de borrar.
 * Cada entidad (subclase) solo describe su configuración en config().
 */
import { Vista } from "../Vista.js";
import { el, encabezadoVista, estadoVacio, insignia } from "../../componentes/dom.js";
import { Filtros, barraResultados } from "../../componentes/Filtros.js";
import { Formulario } from "../../componentes/Formulario.js";
import { Dialogo } from "../../componentes/Dialogo.js";

export class VistaCrud extends Vista {
  #cfg;
  #filtros;
  #tabla;
  #resultados;
  #zonaFormulario;
  #formulario = null;
  #edicion = null; // { esNuevo, id, original }

  /**
   * Cada subclase devuelve:
   * { titulo, entradilla, singular, clave, registros(), columnas: [{etiqueta, valor(r)}], buscar(r, termino),
   *   filtros?, cumple?(r, v), campos(valores, esNuevo), valoresIniciales(r|null), dependencias?: string[],
   *   alCambiarDependencia?(campo, valores), guardar(casa, datos, esNuevo), eliminar?(casa, r),
   *   estaActivo?(r), cambiarActivo?(casa, r, activo), acciones?(r) }
   */
  config() { throw new Error("Cada CRUD define su configuración."); }

  render() {
    this.#cfg = this.config();
    const cfg = this.#cfg;
    this.#filtros = new Filtros([
      { nombre: "buscar", etiqueta: `Buscar ${cfg.singular}`, tipo: "buscar", ancho: "ancho" },
      ...(cfg.filtros ?? [])
    ], this.estado.filtros(cfg.clave), (v) => { this.estado.guardarFiltros(cfg.clave, v); this.#pintarTabla(); });
    this.#resultados = el("div");
    this.#tabla = el("div", { clase: "tabla-contenedor" });
    this.#zonaFormulario = el("section", { clase: "admin-formulario", attrs: { "aria-live": "polite" } });

    const raiz = el("div", { clase: "vista vista--admin" },
      encabezadoVista(cfg.titulo, cfg.entradilla),
      el("div", { clase: "admin-barra" },
        this.#filtros.render(),
        cfg.guardar ? el("button", { clase: "boton boton--primario", texto: `Nuevo ${cfg.singular}`, attrs: { type: "button" }, on: { click: () => this.#abrirFormulario(null) } }) : null),
      this.#zonaFormulario,
      this.#resultados,
      this.#tabla);
    this.#pintarTabla();
    return raiz;
  }

  #pintarTabla() {
    const cfg = this.#cfg;
    const v = this.#filtros.valores;
    const todos = cfg.registros();
    const termino = (v.buscar ?? "").trim();
    const visibles = todos.filter((r) => (!termino || cfg.buscar(r, termino)) && (!cfg.cumple || cfg.cumple(r, v)));
    const limpiar = () => { this.estado.guardarFiltros(cfg.clave, this.#filtros.vacios); this.gestor.refrescar(); };
    this.#resultados.replaceChildren(barraResultados(visibles.length, todos.length, "registros", limpiar));
    if (todos.length === 0) {
      this.#tabla.replaceChildren(estadoVacio(`No hay registros. Usa «Nuevo ${cfg.singular}» para crear el primero.`, null, "sin-registros"));
      return;
    }
    if (visibles.length === 0) {
      this.#tabla.replaceChildren(estadoVacio("Ningún registro coincide con la búsqueda.", { texto: "Limpiar filtros", alHacer: limpiar }));
      return;
    }
    const tabla = el("table", { clase: "tabla" },
      el("caption", { clase: "solo-lectores", texto: `${cfg.titulo}: ${visibles.length} registros` }),
      el("thead", {}, el("tr", {}, ...cfg.columnas.map((c) => el("th", { texto: c.etiqueta, attrs: { scope: "col" } })), el("th", { texto: "Acciones", attrs: { scope: "col" } }))),
      el("tbody", {}, ...visibles.map((r) => el("tr", { clase: cfg.estaActivo && !cfg.estaActivo(r) ? "fila--inactiva" : "" },
        ...cfg.columnas.map((c, i) => {
          const valor = c.valor(r);
          const contenido = valor instanceof Node ? valor : String(valor ?? "");
          return i === 0 ? el("th", { attrs: { scope: "row" } }, contenido) : el("td", { attrs: { "data-columna": c.etiqueta } }, contenido);
        }),
        el("td", { clase: "tabla__acciones" }, ...this.#acciones(r))))));
    this.#tabla.replaceChildren(tabla);
  }

  #acciones(r) {
    const cfg = this.#cfg;
    const nombre = r.nombre ?? r.titulo ?? r.id;
    const botones = [];
    if (cfg.guardar) botones.push(el("button", { clase: "boton boton--chico", texto: "Editar", attrs: { type: "button", "aria-label": `Editar ${nombre}` }, on: { click: () => this.#abrirFormulario(r) } }));
    if (cfg.cambiarActivo) {
      const activo = cfg.estaActivo(r);
      botones.push(el("button", { clase: "boton boton--chico", texto: activo ? "Desactivar" : "Activar", attrs: { type: "button", "aria-label": `${activo ? "Desactivar" : "Activar"} ${nombre}` }, on: { click: () => this.#cambiarActivo(r, !activo) } }));
    }
    if (cfg.eliminar) botones.push(el("button", { clase: "boton boton--chico boton--peligro", texto: "Eliminar", attrs: { type: "button", "aria-label": `Eliminar ${nombre}` }, on: { click: () => this.#eliminar(r) } }));
    if (cfg.acciones) botones.push(...cfg.acciones(r));
    return botones;
  }

  // ---------- Formulario ----------

  #abrirFormulario(registro) {
    const cfg = this.#cfg;
    this.#edicion = { esNuevo: !registro, id: registro?.id ?? null, original: cfg.valoresIniciales(registro) };
    this.#pintarFormulario({ ...this.#edicion.original });
    this.#zonaFormulario.querySelector("h2")?.focus();
  }

  #pintarFormulario(valores) {
    const cfg = this.#cfg;
    const { esNuevo, id } = this.#edicion;
    this.#formulario = new Formulario(cfg.campos(valores, esNuevo), valores, (campo, v) => {
      if ((cfg.dependencias ?? []).includes(campo)) {
        const ajustados = cfg.alCambiarDependencia ? cfg.alCambiarDependencia(campo, v) : v;
        this.#pintarFormulario(ajustados);
        document.querySelector(`[name="${campo}"]`)?.focus();
      }
    });
    const formulario = el("form", { clase: "formulario", attrs: { novalidate: true }, on: { submit: (e) => { e.preventDefault(); this.#guardar(); } } },
      el("div", { clase: "admin-formulario__cabecera" },
        el("h2", { texto: esNuevo ? `Nuevo ${cfg.singular}` : `Editando ${id}`, attrs: { tabindex: "-1" } }),
        insignia(esNuevo ? "Modo alta" : "Modo edición", esNuevo ? "info" : "advertencia")),
      this.#formulario.render(),
      el("div", { clase: "formulario__acciones" },
        el("button", { clase: "boton boton--primario", texto: "Guardar", attrs: { type: "submit" } }),
        el("button", { clase: "boton boton--secundario", texto: "Cancelar", attrs: { type: "button" }, on: { click: () => this.#cerrarFormulario() } }),
        el("button", { clase: "boton boton--texto", texto: "Limpiar", attrs: { type: "button" }, on: { click: () => this.#pintarFormulario({ ...this.#edicion.original }) } })));
    this.#zonaFormulario.replaceChildren(formulario);
  }

  #cerrarFormulario() {
    this.#edicion = null;
    this.#formulario = null;
    this.#zonaFormulario.replaceChildren();
  }

  #guardar() {
    const cfg = this.#cfg;
    const f = this.#formulario;
    if (!f.validarObligatorios()) return;
    const { esNuevo } = this.#edicion;
    const datos = f.valores();
    const r = this.estado.ejecutar((casa) => cfg.guardar(casa, datos, esNuevo));
    if (!r.ok) {
      if (!f.mostrarError(r.error.campo, r.error.message)) this.avisos.error(r.error.message);
      return;
    }
    const nombre = r.resultado?.nombre ?? r.resultado?.titulo ?? r.resultado?.id ?? cfg.singular;
    this.avisos.exito(`${esNuevo ? "Se creó" : "Se guardaron los cambios de"} ${nombre}.`);
    if (!r.guardado) this.avisos.error(this.estado.guardado.mensaje);
    this.#cerrarFormulario();
    this.#pintarTabla();
  }

  async #eliminar(registro) {
    const cfg = this.#cfg;
    const nombre = registro.nombre ?? registro.titulo ?? registro.id;
    const ok = await Dialogo.confirmar({ titulo: `¿Eliminar ${nombre}?`, mensaje: "Esta acción no se puede deshacer.", aceptar: "Eliminar", peligro: true });
    if (!ok) return;
    const r = this.estado.ejecutar((casa) => cfg.eliminar(casa, registro));
    if (r.ok) {
      this.avisos.exito(`${nombre} se eliminó.`);
      if (this.#edicion?.id === registro.id) this.#cerrarFormulario();
      this.#pintarTabla();
      return;
    }
    if (cfg.cambiarActivo && cfg.estaActivo(registro)) {
      const desactivar = await Dialogo.confirmar({ titulo: "No se puede eliminar", mensaje: [r.error.message, "¿Quieres desactivarlo para ocultarlo del área pública sin romper el historial?"], aceptar: "Desactivar", cancelar: "Cancelar" });
      if (desactivar) this.#cambiarActivo(registro, false, false);
      return;
    }
    await Dialogo.informar({ titulo: "No se puede eliminar", mensaje: r.error.message });
  }

  async #cambiarActivo(registro, activo, confirmar = true) {
    const cfg = this.#cfg;
    const nombre = registro.nombre ?? registro.titulo ?? registro.id;
    if (!activo && confirmar) {
      const ok = await Dialogo.confirmar({ titulo: `¿Desactivar ${nombre}?`, mensaje: "Dejará de mostrarse en el área pública. El historial se conserva.", aceptar: "Desactivar", peligro: true });
      if (!ok) return;
    }
    const r = this.estado.ejecutar((casa) => cfg.cambiarActivo(casa, registro, activo));
    if (!r.ok) { await Dialogo.informar({ titulo: "No se pudo cambiar el estado", mensaje: r.error.message }); return; }
    this.avisos.exito(`${nombre} quedó ${activo ? "activo" : "inactivo"}.`);
    this.#pintarTabla();
  }
}
