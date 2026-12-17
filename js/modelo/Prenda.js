/**
 * Prenda.js
 * Jerarquía de prendas. Relación «es un»: un vestido de novia ES UNA prenda,
 * con datos propios (cola, escote). Las subclases sobrescriben
 * detallesEspecificos() y tipoConfigurable, validan sus campos en su propio
 * constructor (usando super), y el resto
 * de la aplicación las usa sin preguntar de qué división son (polimorfismo).
 */
import {
  ErrorValidacion, texto, numeroPositivo, opcion, listaDeOpciones,
  booleano, identificador, rutaImagen
} from "./Validacion.js";
import {
  DIVISIONES, DISPONIBILIDADES, CATEGORIAS, TEJIDOS, NOMBRES_COLOR, SILUETAS,
  DETALLES, siluetasPorTipo, detallesPorTipo, TEMATICAS_XV, COLAS_NOVIA,
  ESCOTES_VESTIDO, LARGOS_GALA, CARACTERISTICAS_XV, NOMBRE_DIVISION
} from "./Catalogos.js";

export class Prenda {
  #id; #nombre; #division; #categoria; #coleccionId; #descripcion; #inspiracion;
  #material; #color; #silueta; #precioBase; #imagenes; #disponibilidad; #activo;
  #complementosAdmitidos; #detallesIncluidos;

  constructor(datos) {
    if (new.target === Prenda) {
      throw new TypeError("Prenda es abstracta: usa Prenda.desdeJSON() o una subclase.");
    }
    this.#id = identificador(datos.id, "id", "El código");
    this.#division = opcion(datos.division, "division", DIVISIONES, "La división");
    this.#categoria = opcion(datos.categoria, "categoria", CATEGORIAS[this.#division], "La categoría");
    this.#coleccionId = identificador(datos.coleccionId, "coleccionId", "La colección");
    this.nombre = datos.nombre;
    this.descripcion = datos.descripcion;
    this.#inspiracion = texto(datos.inspiracion, "inspiracion", { max: 500, etiqueta: "La inspiración" });
    this.#material = opcion(datos.material, "material", TEJIDOS, "El material");
    this.#color = opcion(datos.color, "color", NOMBRES_COLOR, "El color");
    this.#silueta = opcion(datos.silueta, "silueta", siluetasPorTipo(this.tipoConfigurable), "La silueta");
    this.precioBase = datos.precioBase;
    this.#imagenes = Prenda.#validarImagenes(datos.imagenes);
    this.#disponibilidad = opcion(datos.disponibilidad, "disponibilidad", DISPONIBILIDADES, "La disponibilidad");
    this.#activo = booleano(datos.activo ?? true, "activo", "Activo");

    const permitidos = detallesPorTipo(this.tipoConfigurable);
    const admitidos = datos.complementosAdmitidos ?? this.complementosPorDefecto();
    this.#complementosAdmitidos = listaDeOpciones(admitidos, "complementosAdmitidos", DETALLES, "Los complementos");
    const fuera = this.#complementosAdmitidos.filter((d) => !permitidos.includes(d));
    if (fuera.length > 0) {
      throw new ErrorValidacion("complementosAdmitidos",
        `${fuera.join(", ")} no se puede(n) usar en una prenda de tipo ${this.tipoConfigurable}.`);
    }
    this.#detallesIncluidos = listaDeOpciones(datos.detallesIncluidos ?? [], "detallesIncluidos", DETALLES, "Los detalles incluidos");
    const noAdmitidos = this.#detallesIncluidos.filter((d) => !this.#complementosAdmitidos.includes(d));
    if (noAdmitidos.length > 0) {
      throw new ErrorValidacion("detallesIncluidos", `Los detalles incluidos deben estar entre los complementos admitidos (${noAdmitidos.join(", ")}).`);
    }
  }

  static #validarImagenes(imagenes) {
    if (!Array.isArray(imagenes) || imagenes.length < 2) {
      throw new ErrorValidacion("imagenes", "Cada prenda necesita al menos dos imágenes.");
    }
    return imagenes.map((ruta) => rutaImagen(ruta, "imagenes"));
  }

  /** Fábrica: crea la subclase correcta según la división (usada al leer JSON). */
  static desdeJSON(datos) {
    const Clase = { Gala: PrendaGala, Novia: PrendaNovia, XV: PrendaXV }[datos?.division];
    if (!Clase) {
      throw new ErrorValidacion("division", "La división debe ser Gala, Novia o XV.");
    }
    return new Clase(datos);
  }

  // ---------- Getters ----------
  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get division() { return this.#division; }
  get nombreDivision() { return NOMBRE_DIVISION[this.#division]; }
  get categoria() { return this.#categoria; }
  get coleccionId() { return this.#coleccionId; }
  get descripcion() { return this.#descripcion; }
  get inspiracion() { return this.#inspiracion; }
  get material() { return this.#material; }
  get color() { return this.#color; }
  get silueta() { return this.#silueta; }
  get precioBase() { return this.#precioBase; }
  get imagenes() { return [...this.#imagenes]; }
  get disponibilidad() { return this.#disponibilidad; }
  get activo() { return this.#activo; }
  get complementosAdmitidos() { return [...this.#complementosAdmitidos]; }
  get detallesIncluidos() { return [...this.#detallesIncluidos]; }

  // ---------- Setters con validación ----------
  set nombre(valor) { this.#nombre = texto(valor, "nombre", { max: 100, etiqueta: "El nombre" }); }
  set descripcion(valor) { this.#descripcion = texto(valor, "descripcion", { max: 1500, etiqueta: "La descripción" }); }
  set precioBase(valor) { this.#precioBase = numeroPositivo(valor, "precioBase", "El precio base"); }

  desactivar() { this.#activo = false; }
  activar() { this.#activo = true; }

  /** Tipo con el que la prenda entra al Atelier (decide siluetas y detalles válidos). */
  get tipoConfigurable() { return this.#division; }

  /** Complementos que se ofrecen si el registro no los define. */
  complementosPorDefecto() { return detallesPorTipo(this.tipoConfigurable); }

  /** Pares etiqueta/valor propios de cada división. Las subclases los amplían. */
  detallesEspecificos() { return []; }

  /** Texto para búsquedas: nombre y código sin acentos. */
  coincideCon(termino) {
    const normal = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const buscado = normal(termino.trim());
    return buscado === "" || normal(this.#nombre).includes(buscado) || normal(this.#id).includes(buscado);
  }

  toJSON() {
    return {
      id: this.#id, nombre: this.#nombre, division: this.#division, categoria: this.#categoria,
      coleccionId: this.#coleccionId, descripcion: this.#descripcion, inspiracion: this.#inspiracion,
      material: this.#material, color: this.#color, silueta: this.#silueta, precioBase: this.#precioBase,
      imagenes: [...this.#imagenes], disponibilidad: this.#disponibilidad, activo: this.#activo,
      complementosAdmitidos: [...this.#complementosAdmitidos], detallesIncluidos: [...this.#detallesIncluidos]
    };
  }
}

export class PrendaGala extends Prenda {
  #largo;

  constructor(datos) {
    super(datos);
    this.#largo = opcion(datos.largo ?? "Largo", "largo", LARGOS_GALA, "El largo");
  }

  get largo() { return this.#largo; }

  /** Un cóctel o un traje se configuran con sus propias reglas de tarifario. */
  get tipoConfigurable() {
    if (this.categoria === "Cóctel") return "Cóctel";
    if (this.categoria === "Traje") return "Traje";
    return "Gala";
  }

  detallesEspecificos() {
    return [{ etiqueta: "Largo", valor: this.#largo }, { etiqueta: "Ocasión", valor: this.categoria }];
  }

  toJSON() { return { ...super.toJSON(), largo: this.#largo }; }
}

export class PrendaNovia extends Prenda {
  #cola; #escote;

  constructor(datos) {
    super(datos);
    this.#cola = opcion(datos.cola, "cola", COLAS_NOVIA, "El tipo de cola");
    this.#escote = opcion(datos.escote, "escote", ESCOTES_VESTIDO, "El escote");
  }

  get cola() { return this.#cola; }
  get escote() { return this.#escote; }

  detallesEspecificos() {
    return [
      { etiqueta: "Celebración", valor: this.categoria },
      { etiqueta: "Cola", valor: this.#cola },
      { etiqueta: "Escote", valor: this.#escote }
    ];
  }

  toJSON() { return { ...super.toJSON(), cola: this.#cola, escote: this.#escote }; }
}

export class PrendaXV extends Prenda {
  #tematica; #caracteristicas;

  constructor(datos) {
    super(datos);
    this.#tematica = opcion(datos.tematica, "tematica", TEMATICAS_XV, "La temática");
    this.#caracteristicas = listaDeOpciones(datos.caracteristicas ?? [], "caracteristicas", CARACTERISTICAS_XV, "Las características");
  }

  get tematica() { return this.#tematica; }
  get caracteristicas() { return [...this.#caracteristicas]; }

  detallesEspecificos() {
    const admite = (detalle) => (this.complementosAdmitidos.includes(detalle) ? "Sí" : "No");
    return [
      { etiqueta: "Temática", valor: this.#tematica },
      { etiqueta: "Admite capa", valor: admite("Capa") },
      { etiqueta: "Admite sobrefalda", valor: admite("Sobrefalda") },
      { etiqueta: "Admite tiara", valor: admite("Tiara") },
      { etiqueta: "Mangas desmontables", valor: this.#caracteristicas.includes("Mangas desmontables") ? "Sí" : "No" }
    ];
  }

  toJSON() { return { ...super.toJSON(), tematica: this.#tematica, caracteristicas: [...this.#caracteristicas] }; }
}

export { SILUETAS };
