/**
 * ContenidoEditorial.js
 * Técnica, Evento y Artículo SON contenido editorial: comparten identificador,
 * título e imagen, y cada uno sobrescribe tipo, metaTarjeta() y
 * prendasRelacionadas(). La revista los lista juntos sin distinguir su clase.
 */
import {
  ErrorValidacion, texto, opcion, fechaISO, identificador, rutaImagen, hoyISO
} from "./Validacion.js";
import { CATEGORIAS_TECNICA, CATEGORIAS_ARTICULO, DIVISIONES } from "./Catalogos.js";

const normal = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function listaDeIds(valores, campo, etiqueta, minimo = 0) {
  if (!Array.isArray(valores) || valores.length < minimo) {
    throw new ErrorValidacion(campo, `${etiqueta} necesita al menos ${minimo} elemento(s).`);
  }
  return [...new Set(valores.map((v) => identificador(v, campo, etiqueta)))];
}

export class ContenidoEditorial {
  #id; #titulo; #imagen;

  constructor(datos) {
    if (new.target === ContenidoEditorial) {
      throw new TypeError("ContenidoEditorial es abstracta.");
    }
    this.#id = identificador(datos.id, "id");
    this.titulo = datos.titulo;
    this.#imagen = rutaImagen(datos.imagen ?? (datos.imagenes ?? [])[0], "imagen");
  }

  get id() { return this.#id; }
  get titulo() { return this.#titulo; }
  get imagen() { return this.#imagen; }
  set titulo(valor) { this.#titulo = texto(valor, "titulo", { max: 100, etiqueta: "El título" }); }

  /** Nombre del tipo de contenido (lo define cada subclase). */
  get tipo() { throw new Error("Cada subclase define su tipo."); }

  /** Línea breve bajo el título de la tarjeta. */
  metaTarjeta() { return ""; }

  /** Ids de prendas vinculadas. */
  prendasRelacionadas() { return []; }

  /** Texto en que se busca. Cada subclase añade sus campos. */
  textoBuscable() { return this.#titulo; }

  coincideCon(termino) {
    const buscado = normal(termino.trim());
    return buscado === "" || normal(this.textoBuscable()).includes(buscado);
  }

  toJSON() { return { id: this.#id, titulo: this.#titulo, imagen: this.#imagen }; }
}

export class Tecnica extends ContenidoEditorial {
  #categoria; #descripcion; #etapas; #prendas;

  constructor(datos) {
    super(datos);
    this.#categoria = opcion(datos.categoria, "categoria", CATEGORIAS_TECNICA, "La categoría");
    this.#descripcion = texto(datos.descripcion, "descripcion", { max: 1500, etiqueta: "La descripción" });
    if (!Array.isArray(datos.etapas) || datos.etapas.length < 2) {
      throw new ErrorValidacion("etapas", "Una técnica necesita al menos dos etapas del proceso.");
    }
    this.#etapas = datos.etapas.map((e) => texto(e, "etapas", { max: 200, etiqueta: "Cada etapa" }));
    this.#prendas = listaDeIds(datos.prendas, "prendas", "La lista de diseños relacionados", 1);
  }

  get tipo() { return "Técnica"; }
  get categoria() { return this.#categoria; }
  get descripcion() { return this.#descripcion; }
  get etapas() { return [...this.#etapas]; }
  metaTarjeta() { return `${this.#categoria}, ${this.#etapas.length} etapas`; }
  prendasRelacionadas() { return [...this.#prendas]; }
  textoBuscable() { return `${this.titulo} ${this.#categoria}`; }

  toJSON() {
    return { ...super.toJSON(), categoria: this.#categoria, descripcion: this.#descripcion, etapas: this.etapas, prendas: this.prendasRelacionadas() };
  }
}

export class Evento extends ContenidoEditorial {
  #fecha; #lugar; #coleccionId; #division; #descripcion; #imagenes; #prendas;

  constructor(datos) {
    super({ ...datos, imagen: (datos.imagenes ?? [])[0] });
    this.#fecha = fechaISO(datos.fecha, "fecha", "La fecha");
    this.#lugar = texto(datos.lugar, "lugar", { max: 120, etiqueta: "El lugar" });
    this.#coleccionId = identificador(datos.coleccionId, "coleccionId", "La colección");
    this.#division = opcion(datos.division, "division", DIVISIONES, "La división");
    this.#descripcion = texto(datos.descripcion, "descripcion", { max: 1500, etiqueta: "La descripción" });
    if (!Array.isArray(datos.imagenes) || datos.imagenes.length < 2) {
      throw new ErrorValidacion("imagenes", "Un evento necesita al menos dos imágenes para su galería.");
    }
    this.#imagenes = datos.imagenes.map((r) => rutaImagen(r, "imagenes"));
    this.#prendas = listaDeIds(datos.prendas, "prendas", "La lista de diseños del desfile", 1);
  }

  get tipo() { return "Evento"; }
  get fecha() { return this.#fecha; }
  get lugar() { return this.#lugar; }
  get coleccionId() { return this.#coleccionId; }
  get division() { return this.#division; }
  get descripcion() { return this.#descripcion; }
  get imagenes() { return [...this.#imagenes]; }
  get anio() { return Number(this.#fecha.slice(0, 4)); }

  /** Próximo o Realizado según la fecha local de hoy. */
  estado(hoy = hoyISO()) { return this.#fecha >= hoy ? "Próximo" : "Realizado"; }

  metaTarjeta() { return `${this.#lugar}`; }
  prendasRelacionadas() { return [...this.#prendas]; }
  textoBuscable() { return `${this.titulo} ${this.#lugar}`; }

  toJSON() {
    const { imagen, ...base } = super.toJSON();
    return {
      ...base, fecha: this.#fecha, lugar: this.#lugar, coleccionId: this.#coleccionId, division: this.#division,
      descripcion: this.#descripcion, imagenes: this.imagenes, prendas: this.prendasRelacionadas()
    };
  }
}

export class Articulo extends ContenidoEditorial {
  #autor; #fecha; #categoria; #resumen; #cuerpo; #fuente; #prendas;

  constructor(datos) {
    super(datos);
    this.#autor = texto(datos.autor, "autor", { max: 100, etiqueta: "El autor" });
    this.#fecha = fechaISO(datos.fecha, "fecha", "La fecha");
    this.#categoria = opcion(datos.categoria, "categoria", CATEGORIAS_ARTICULO, "La categoría");
    this.#resumen = texto(datos.resumen, "resumen", { max: 300, etiqueta: "El resumen" });
    this.#cuerpo = texto(datos.cuerpo, "cuerpo", { max: 6000, etiqueta: "El cuerpo" });
    const fuente = typeof datos.fuente === "string" ? datos.fuente.trim() : "";
    if (fuente !== "" && !/^https:\/\/[^\s]+$/.test(fuente)) {
      throw new ErrorValidacion("fuente", "La fuente debe ser un enlace que empiece con https://");
    }
    this.#fuente = fuente;
    this.#prendas = listaDeIds(datos.prendas ?? [], "prendas", "La lista de diseños relacionados");
  }

  get tipo() { return "Artículo"; }
  get autor() { return this.#autor; }
  get fecha() { return this.#fecha; }
  get categoria() { return this.#categoria; }
  get resumen() { return this.#resumen; }
  get cuerpo() { return this.#cuerpo; }
  get fuente() { return this.#fuente; }
  metaTarjeta() { return `Por ${this.#autor}`; }
  prendasRelacionadas() { return [...this.#prendas]; }
  textoBuscable() { return `${this.titulo} ${this.#resumen}`; }

  toJSON() {
    return {
      ...super.toJSON(), autor: this.#autor, fecha: this.#fecha, categoria: this.#categoria,
      resumen: this.#resumen, cuerpo: this.#cuerpo, fuente: this.#fuente, prendas: this.prendasRelacionadas()
    };
  }
}
