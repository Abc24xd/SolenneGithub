/**
 * GestorVistas.js
 * Navegación de la SPA sin recargar: crea la vista, llama render() y
 * reemplaza los hijos del contenedor con replaceChildren(). Antes de salir
 * llama puedeSalir() y unmount() para liberar escuchas, temporizadores y
 * solicitudes. Guarda una pila para el botón Volver. El cambio de vista usa
 * la View Transitions API cuando el navegador la ofrece.
 */

export class GestorVistas {
  #contenedor;
  #rutas;
  #contexto;
  #actual = null; // { clave, params, vista }
  #pila = [];
  #alCambiar;
  #navegando = false;

  /**
   * @param {HTMLElement} contenedor  área principal
   * @param {Record<string, {titulo: string|Function, grupo?: string, padre?: Function|string, crear: Function}>} rutas
   * @param {object} contexto  se pasa a cada vista (estado, servicios, avisos...)
   * @param {(info) => void} alCambiar  actualiza menú, título y barra de estado
   */
  constructor(contenedor, rutas, contexto, alCambiar) {
    this.#contenedor = contenedor;
    this.#rutas = rutas;
    this.#contexto = { ...contexto, gestor: this };
    this.#alCambiar = alCambiar;
  }

  get actual() { return this.#actual ? { clave: this.#actual.clave, params: { ...this.#actual.params } } : null; }
  get puedeVolver() { return this.#pila.length > 0; }

  async navegar(clave, params = {}, { apilar = true, comprobar = true, enfocar = true } = {}) {
    const ruta = this.#rutas[clave];
    if (!ruta || this.#navegando) return false;
    // Elegir otra vez la vista en la que ya se está no hace nada
    if (this.#actual && this.#actual.clave === clave && JSON.stringify(this.#actual.params) === JSON.stringify(params)) return true;
    this.#navegando = true;
    try {
      if (this.#actual && comprobar && typeof this.#actual.vista.puedeSalir === "function") {
        const permitido = await this.#actual.vista.puedeSalir(clave);
        if (!permitido) return false;
      }
      const anterior = this.#actual;
      anterior?.vista.unmount?.();
      if (anterior && apilar) {
        this.#pila.push({ clave: anterior.clave, params: anterior.params });
        if (this.#pila.length > 30) this.#pila.shift();
      }
      const vista = ruta.crear(this.#contexto, params);
      this.#actual = { clave, params, vista };
      const contenido = vista.render();
      const cambiar = () => {
        this.#contenedor.replaceChildren(contenido);
        this.#contenedor.scrollTop = 0;
        vista.mount?.();
        this.#alCambiar(this.#info());
      };
      // Transición suave entre vistas (View Transitions API). Si el navegador no la
      // tiene, o la persona pidió reducir el movimiento, el cambio es inmediato.
      const sinMovimiento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (anterior && typeof document.startViewTransition === "function" && !sinMovimiento) {
        const transicion = document.startViewTransition(cambiar);
        await transicion.updateCallbackDone;
      } else {
        cambiar();
      }
      // Foco accesible en el encabezado de la nueva vista (no en la carga inicial,
      // para que el primer Tab llegue al enlace «Saltar al contenido»)
      if (enfocar) this.#contenedor.querySelector("h1")?.focus({ preventScroll: true });
      return true;
    } finally {
      this.#navegando = false;
    }
  }

  /** Regresa a la vista anterior conservando sus parámetros (y sus filtros). */
  volver(porDefecto = "maison") {
    const previa = this.#pila.pop();
    if (previa) return this.navegar(previa.clave, previa.params, { apilar: false });
    return this.navegar(porDefecto, {}, { apilar: false });
  }

  /** Vuelve a dibujar la vista actual con los datos más recientes. */
  refrescar() {
    if (!this.#actual) return;
    const { clave, params, vista } = this.#actual;
    vista.unmount?.();
    const nueva = this.#rutas[clave].crear(this.#contexto, params);
    this.#actual = { clave, params, vista: nueva };
    const desplazamiento = this.#contenedor.scrollTop;
    this.#contenedor.replaceChildren(nueva.render());
    this.#contenedor.scrollTop = desplazamiento;
    nueva.mount?.();
    this.#alCambiar(this.#info());
  }

  /** Vacía la pila (al cambiar entre área pública y Backstage). */
  reiniciarPila() { this.#pila = []; }

  #info() {
    const { clave, params, vista } = this.#actual;
    const ruta = this.#rutas[clave];
    const titulo = typeof ruta.titulo === "function" ? ruta.titulo(params, vista) : ruta.titulo;
    const padre = typeof ruta.padre === "function" ? ruta.padre(params, this.#contexto) : (ruta.padre ?? clave);
    return { clave, padre, titulo, area: ruta.area ?? "publica" };
  }
}
