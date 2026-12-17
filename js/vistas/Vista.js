/**
 * Vista.js
 * Clase base de todas las vistas. Cada vista implementa render() y,
 * si lo necesita, mount() / unmount() / puedeSalir().
 * Las escuchas globales se registran con escuchar() para que unmount()
 * las libere automáticamente.
 */

export class Vista {
  #limpiezas = [];

  /**
   * @param {{estado, gestor, servicios, avisos}} ctx
   * @param {object} params
   */
  constructor(ctx, params = {}) {
    this.ctx = ctx;
    this.params = params;
  }

  get estado() { return this.ctx.estado; }
  get casa() { return this.ctx.estado.casa; }
  get gestor() { return this.ctx.gestor; }
  get avisos() { return this.ctx.avisos; }

  /** Debe devolver un nodo. */
  render() { throw new Error("Cada vista implementa render()."); }

  mount() {}

  /** Registra una escucha que se quitará al salir de la vista. */
  escuchar(objetivo, evento, fn, opciones) {
    objetivo.addEventListener(evento, fn, opciones);
    this.#limpiezas.push(() => objetivo.removeEventListener(evento, fn, opciones));
  }

  /** Registra cualquier otra limpieza (temporizadores, solicitudes). */
  alSalir(fn) { this.#limpiezas.push(fn); }

  unmount() {
    this.#limpiezas.forEach((fn) => fn());
    this.#limpiezas = [];
  }

  /** Abre la ficha de una prenda. */
  abrirPrenda(prenda) { this.gestor.navegar("prenda", { id: prenda.id }); }

  /** Alterna favorito del perfil activo y actualiza el botón. */
  alternarFavorito(prenda, boton = null) {
    const perfil = this.estado.perfilActivo;
    const r = this.estado.ejecutar((casa) => casa.alternarFavorito(perfil.id, prenda.id));
    if (!r.ok) { this.avisos.error(r.error.message); return; }
    const es = r.resultado;
    if (boton) {
      boton.setAttribute("aria-pressed", String(es));
      boton.setAttribute("aria-label", `${es ? "Quitar de" : "Guardar en"} favoritos: ${prenda.nombre}`);
      const icono = boton.querySelector(".boton-favorito__icono");
      const texto = boton.querySelector(".boton-favorito__texto");
      if (icono) icono.textContent = es ? "♥" : "♡";
      if (texto) texto.textContent = es ? "Guardado" : "Favorito";
    }
    this.avisos.exito(es ? `${prenda.nombre} se guardó en los favoritos de ${perfil.nombre}.` : `${prenda.nombre} se quitó de favoritos.`);
    if (!r.guardado) this.avisos.error(this.estado.guardado.mensaje);
  }
}
