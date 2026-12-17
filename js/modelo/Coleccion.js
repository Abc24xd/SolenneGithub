/**
 * Coleccion.js
 * Agrupa prendas de una misma división por temporada y temática.
 */
import { texto, opcion, numeroEnRango, booleano, identificador, rutaImagen } from "./Validacion.js";
import { DIVISIONES, TEMPORADAS, NOMBRE_DIVISION } from "./Catalogos.js";

export class Coleccion {
  #id; #nombre; #division; #temporada; #anio; #inspiracion; #descripcion; #imagen; #activo;

  constructor(datos) {
    this.#id = identificador(datos.id, "id", "El identificador");
    this.nombre = datos.nombre;
    this.#division = opcion(datos.division, "division", DIVISIONES, "La división");
    this.temporada = datos.temporada;
    this.anio = datos.anio;
    this.#inspiracion = texto(datos.inspiracion, "inspiracion", { max: 500, etiqueta: "La inspiración" });
    this.descripcion = datos.descripcion;
    this.#imagen = rutaImagen(datos.imagen, "imagen");
    this.#activo = booleano(datos.activo ?? true, "activo", "Activo");
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get division() { return this.#division; }
  get nombreDivision() { return NOMBRE_DIVISION[this.#division]; }
  get temporada() { return this.#temporada; }
  get anio() { return this.#anio; }
  get inspiracion() { return this.#inspiracion; }
  get descripcion() { return this.#descripcion; }
  get imagen() { return this.#imagen; }
  get activo() { return this.#activo; }

  set nombre(valor) { this.#nombre = texto(valor, "nombre", { max: 100, etiqueta: "El nombre" }); }
  set temporada(valor) { this.#temporada = opcion(valor, "temporada", TEMPORADAS, "La temporada"); }
  set anio(valor) { this.#anio = numeroEnRango(Number(valor), "anio", 1900, 2100, "El año", true); }
  set descripcion(valor) { this.#descripcion = texto(valor, "descripcion", { max: 1500, etiqueta: "La descripción" }); }

  desactivar() { this.#activo = false; }
  activar() { this.#activo = true; }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, division: this.#division, temporada: this.#temporada,
      anio: this.#anio, inspiracion: this.#inspiracion, descripcion: this.#descripcion,
      imagen: this.#imagen, activo: this.#activo
    };
  }
}
