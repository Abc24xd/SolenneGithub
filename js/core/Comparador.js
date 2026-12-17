/**
 * Comparador.js
 * Lista de hasta tres diseños para comparar lado a lado. Es un objeto único
 * (patrón observador, igual que EstadoAplicacion): las tarjetas y la barra
 * flotante se suscriben y se actualizan cuando cambia la selección.
 * Se guarda en sessionStorage: dura mientras la pestaña esté abierta.
 */
const CLAVE = "solenne-comparar";
export const MAXIMO_COMPARAR = 3;

class ListaComparar {
  #ids = [];
  #oyentes = new Set();

  constructor() {
    try { this.#ids = JSON.parse(sessionStorage.getItem(CLAVE) ?? "[]").filter((x) => typeof x === "string").slice(0, MAXIMO_COMPARAR); }
    catch { this.#ids = []; }
  }

  get ids() { return [...this.#ids]; }
  get lleno() { return this.#ids.length >= MAXIMO_COMPARAR; }
  contiene(id) { return this.#ids.includes(id); }

  /** Agrega o quita un diseño. Devuelve false si ya hay tres y se intentó agregar otro. */
  alternar(id) {
    if (this.contiene(id)) this.#ids = this.#ids.filter((x) => x !== id);
    else if (this.lleno) return false;
    else this.#ids = [...this.#ids, id];
    this.#guardar();
    return true;
  }

  quitar(id) { this.#ids = this.#ids.filter((x) => x !== id); this.#guardar(); }
  limpiar() { this.#ids = []; this.#guardar(); }

  /** Quita los ids que ya no existen o no están activos. */
  depurar(existe) {
    const antes = this.#ids.length;
    this.#ids = this.#ids.filter(existe);
    if (this.#ids.length !== antes) this.#guardar();
  }

  suscribir(fn) { this.#oyentes.add(fn); return () => this.#oyentes.delete(fn); }

  #guardar() {
    try { sessionStorage.setItem(CLAVE, JSON.stringify(this.#ids)); } catch { /* solo en memoria */ }
    this.#oyentes.forEach((fn) => fn(this.ids));
  }
}

export const comparador = new ListaComparar();
