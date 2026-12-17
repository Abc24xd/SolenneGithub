/**
 * EstadoAplicacion.js
 * Estado compartido de la SPA: la casa de modas (datos de negocio), el
 * perfil activo, los filtros de cada vista, el borrador del Atelier y el
 * estado de guardado. Las vistas leen de aquí y modifican a través de
 * ejecutar(), que valida, guarda y avisa a quien esté suscrito.
 * El DOM nunca es la fuente de verdad.
 */
import { CasaDeModas } from "../modelo/CasaDeModas.js";
import { ErrorValidacion } from "../modelo/Validacion.js";

export class EstadoAplicacion {
  #casa = null;
  #storage;
  #datosService;
  #preferencias = { perfilActivoId: "", asesor: {} };
  #filtros = new Map();
  #borrador = null; // { configuracion, sucio, paso }
  #guardado = { ok: true, mensaje: "Sin cambios", fecha: null };
  #suscriptores = new Set();
  #avisosInicio = [];
  #pestanaMiMaison = "favoritos";

  constructor(storage, datosService) {
    this.#storage = storage;
    this.#datosService = datosService;
  }

  get casa() { return this.#casa; }
  get guardado() { return { ...this.#guardado }; }
  get avisosInicio() { return [...this.#avisosInicio]; }

  /** Carga desde localStorage; si no hay datos válidos, desde las semillas. */
  async iniciar() {
    const lectura = this.#storage.cargar();
    if (lectura.estado === "ok") {
      try {
        this.#casa = CasaDeModas.desdeJSON(lectura.contenido.datos);
        this.#preferencias = { ...this.#preferencias, ...(lectura.contenido.preferencias ?? {}) };
        this.#guardado = { ok: true, mensaje: "Datos recuperados", fecha: lectura.contenido.guardadoEn };
      } catch (error) {
        this.#avisosInicio.push(`Los datos guardados no son válidos (${error.message}). Se restauraron los datos de demostración y se apartó una copia del contenido dañado.`);
        this.#storage.apartarDanado();
      }
    } else if (lectura.estado === "corrupto") {
      this.#avisosInicio.push(`${lectura.error} Se restauraron los datos de demostración y se apartó una copia del contenido dañado.`);
      this.#storage.apartarDanado();
    } else if (lectura.estado === "sin-acceso") {
      this.#avisosInicio.push(`${lectura.error} Los cambios no se conservarán al recargar.`);
    }

    if (!this.#casa) {
      const semillas = await this.#datosService.cargarSemillas();
      this.#casa = CasaDeModas.desdeJSON(semillas);
      this.#asegurarPerfil();
      this.guardar();
    }
    this.#asegurarPerfil();
  }

  #asegurarPerfil() {
    const clientes = this.#casa.clientes();
    if (!clientes.some((c) => c.id === this.#preferencias.perfilActivoId)) {
      this.#preferencias.perfilActivoId = clientes[0]?.id ?? "";
    }
  }

  // ---------- Perfil activo (simulado, no es autenticación) ----------
  get perfilActivo() { return this.#casa.cliente(this.#preferencias.perfilActivoId); }

  cambiarPerfil(clienteId) {
    if (!this.#casa.cliente(clienteId)) throw new ErrorValidacion("perfil", "Ese perfil no existe.");
    this.#preferencias.perfilActivoId = clienteId;
    this.guardar();
    this.notificar();
  }

  // ---------- Preferencias del asesor (por perfil) ----------
  preferenciasAsesor(clienteId) { return { ...(this.#preferencias.asesor?.[clienteId] ?? {}) }; }
  guardarPreferenciasAsesor(clienteId, datos) {
    this.#preferencias.asesor = { ...(this.#preferencias.asesor ?? {}), [clienteId]: { ...datos } };
    this.guardar();
  }

  // ---------- Filtros por vista (se conservan al ir a una ficha y volver) ----------
  filtros(clave) { return { ...(this.#filtros.get(clave) ?? {}) }; }
  guardarFiltros(clave, valores) { this.#filtros.set(clave, { ...valores }); }

  get pestanaMiMaison() { return this.#pestanaMiMaison; }
  set pestanaMiMaison(valor) { this.#pestanaMiMaison = valor; }

  // ---------- Borrador del Atelier (vive en memoria) ----------
  get borrador() { return this.#borrador; }
  fijarBorrador(configuracion, { sucio = false, paso = 0 } = {}) {
    this.#borrador = { configuracion, sucio, paso };
  }
  marcarBorrador(cambios) { if (this.#borrador) Object.assign(this.#borrador, cambios); }
  descartarBorrador() { this.#borrador = null; }

  // ---------- Operaciones ----------
  /**
   * Ejecuta una operación del modelo. Si es válida, guarda y notifica.
   * @returns {{ok: true, resultado: any, guardado: boolean} | {ok: false, error: Error}}
   */
  ejecutar(operacion) {
    try {
      const resultado = operacion(this.#casa);
      const guardado = this.guardar();
      this.notificar();
      return { ok: true, resultado, guardado };
    } catch (error) {
      if (error instanceof ErrorValidacion) return { ok: false, error };
      console.error(error);
      return { ok: false, error: new ErrorValidacion("general", "Ocurrió un error inesperado. Intenta de nuevo.") };
    }
  }

  /** Reemplaza todos los datos (importar respaldo o restablecer semillas). */
  reemplazarCasa(nuevaCasa) {
    this.#casa = nuevaCasa;
    this.#asegurarPerfil();
    this.#borrador = null;
    this.#filtros.clear();
    const guardado = this.guardar();
    this.notificar();
    return guardado;
  }

  /** Recarga semillas desde el servidor (Restablecer datos de demostración). */
  async semillasFrescas() {
    return CasaDeModas.desdeJSON(await this.#datosService.cargarSemillas());
  }

  guardar() {
    const resultado = this.#storage.guardar(this.#casa.toJSON(), this.#preferencias);
    this.#guardado = resultado.ok
      ? { ok: true, mensaje: "Guardado", fecha: resultado.guardadoEn }
      : { ok: false, mensaje: resultado.error, fecha: new Date().toISOString() };
    return resultado.ok;
  }

  // ---------- Observadores ----------
  suscribir(fn) { this.#suscriptores.add(fn); return () => this.#suscriptores.delete(fn); }
  notificar() { this.#suscriptores.forEach((fn) => fn(this)); }
}
