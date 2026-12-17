/**
 * Cliente.js
 * Persona adulta ficticia. El correo se guarda en minúsculas para
 * compararlo sin distinguir mayúsculas.
 */
import { ErrorValidacion, texto, correo, identificador } from "./Validacion.js";

export class Cliente {
  #id; #nombre; #correo; #telefono; #pais;

  constructor(datos) {
    this.#id = identificador(datos.id, "id", "El identificador");
    this.nombre = datos.nombre;
    this.correo = datos.correo;
    this.telefono = datos.telefono ?? "";
    this.pais = datos.pais ?? "";
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get correo() { return this.#correo; }
  get telefono() { return this.#telefono; }
  get pais() { return this.#pais; }

  set nombre(valor) { this.#nombre = texto(valor, "nombre", { max: 100, etiqueta: "El nombre" }); }
  set correo(valor) { this.#correo = correo(valor, "correo"); }

  /** Teléfono opcional: dígitos, espacios, guiones y un + inicial. */
  set telefono(valor) {
    const limpio = typeof valor === "string" ? valor.trim() : "";
    if (limpio !== "" && !/^\+?[\d\s-]{7,20}$/.test(limpio)) {
      throw new ErrorValidacion("telefono", "El teléfono solo admite dígitos, espacios, guiones y un + inicial (7 a 20 caracteres).");
    }
    this.#telefono = limpio;
  }

  /** Código de país ISO de dos letras (opcional). */
  set pais(valor) {
    const limpio = typeof valor === "string" ? valor.trim().toUpperCase() : "";
    if (limpio !== "" && !/^[A-Z]{2}$/.test(limpio)) {
      throw new ErrorValidacion("pais", "El país debe ser un código de dos letras.");
    }
    this.#pais = limpio;
  }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre, correo: this.#correo, telefono: this.#telefono, pais: this.#pais };
  }
}
