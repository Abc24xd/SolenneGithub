/**
 * VistaCatalogo.js
 * Catálogo de una división. La clase base resuelve búsqueda, filtros
 * combinados con lógica AND, orden, conteo y estado vacío. Cada división
 * (subclase) sobrescribe definirFiltros() y coincideFiltros() con sus
 * atributos propios: polimorfismo también en la interfaz.
 */
import { Vista } from "./Vista.js";
import { el, encabezadoVista, estadoVacio } from "../componentes/dom.js";
import { Filtros, barraResultados } from "../componentes/Filtros.js";
import { TarjetaPrenda } from "../componentes/TarjetaPrenda.js";
import {
  CATEGORIAS, NOMBRES_COLOR, TEJIDOS, SILUETAS_VESTIDO, SILUETAS, TEMATICAS_XV, NOMBRE_DIVISION
} from "../modelo/Catalogos.js";

const ORDENES = [["nombre", "Nombre (A–Z)"], ["precio-asc", "Precio: menor a mayor"], ["precio-desc", "Precio: mayor a menor"]];
const conTodos = (lista, texto = "Todos") => [["", texto], ...lista.map((v) => [v, v])];

export class VistaCatalogo extends Vista {
  #lista;
  #resultados;
  #filtros;

  /** División que muestra la vista (Gala, Novia o XV). */
  get division() { throw new Error("Cada catálogo define su división."); }
  get entradilla() { return ""; }

  /** Filtros comunes; las subclases agregan los suyos. */
  definirFiltros() {
    return [{ nombre: "buscar", etiqueta: "Buscar por nombre o código", tipo: "buscar", placeholder: "Ej. Obsidiana o HC-001", ancho: "ancho" }];
  }

  filtrosDeOrden() {
    return [{ nombre: "orden", etiqueta: "Ordenar por", tipo: "select", opciones: ORDENES, porDefecto: "nombre" }];
  }

  /** ¿La prenda cumple los filtros propios de la división? (lógica AND) */
  coincideFiltros(prenda, f) {
    const precioMin = f.precioMin === "" || f.precioMin === undefined ? 0 : Number(f.precioMin);
    const precioMax = f.precioMax === "" || f.precioMax === undefined ? Infinity : Number(f.precioMax);
    return prenda.precioBase >= precioMin && prenda.precioBase <= precioMax;
  }

  #filtrar(valores) {
    const prendas = this.casa.prendas({ division: this.division, soloActivas: true });
    const visibles = prendas
      .filter((p) => p.coincideCon(valores.buscar ?? ""))
      .filter((p) => this.coincideFiltros(p, valores));
    const comparadores = {
      nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
      "precio-asc": (a, b) => a.precioBase - b.precioBase,
      "precio-desc": (a, b) => b.precioBase - a.precioBase
    };
    return { total: prendas.length, visibles: visibles.sort(comparadores[valores.orden] ?? comparadores.nombre) };
  }

  render() {
    const clave = `catalogo-${this.division}`;
    this.#filtros = new Filtros([...this.definirFiltros(), ...this.filtrosDeOrden()], this.estado.filtros(clave), (valores) => {
      this.estado.guardarFiltros(clave, valores);
      this.#pintar(valores);
    });
    this.#resultados = el("div", { clase: "resultados-contenedor" });
    this.#lista = el("div", { clase: "rejilla-prendas" });
    const raiz = el("div", { clase: "vista vista--catalogo" },
      encabezadoVista(NOMBRE_DIVISION[this.division], this.entradilla),
      this.#filtros.render(), this.#resultados, this.#lista);
    this.#pintar(this.#filtros.valores);
    return raiz;
  }

  #pintar(valores) {
    const { total, visibles } = this.#filtrar(valores);
    const limpiar = () => {
      this.estado.guardarFiltros(`catalogo-${this.division}`, this.#filtros.vacios);
      this.gestor.refrescar();
    };
    this.#resultados.replaceChildren(barraResultados(visibles.length, total, "diseños", limpiar));
    if (total === 0) {
      this.#lista.replaceChildren(estadoVacio("Esta división todavía no tiene diseños activos.", { texto: "Volver a La Maison", alHacer: () => this.gestor.navegar("maison") }, "sin-registros"));
      return;
    }
    if (visibles.length === 0) {
      this.#lista.replaceChildren(estadoVacio("Ningún diseño coincide con la búsqueda y los filtros elegidos.", { texto: "Limpiar filtros", alHacer: limpiar }));
      return;
    }
    const perfil = this.estado.perfilActivo;
    this.#lista.replaceChildren(...visibles.map((p) => new TarjetaPrenda(p, {
      coleccion: this.casa.coleccion(p.coleccionId)?.nombre,
      esFavorito: this.casa.esFavorito(perfil.id, p.id),
      alAbrir: (prenda) => this.abrirPrenda(prenda),
      alFavorito: (prenda, boton) => this.alternarFavorito(prenda, boton)
    }).render()));
  }
}

export class VistaHauteCouture extends VistaCatalogo {
  get division() { return "Gala"; }
  get entradilla() { return "Vestidos de gala, noche, cóctel y alfombra roja, y trajes exclusivos."; }

  definirFiltros() {
    return [
      ...super.definirFiltros(),
      { nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: conTodos(CATEGORIAS.Gala, "Todas") },
      { nombre: "color", etiqueta: "Color", tipo: "select", opciones: conTodos(NOMBRES_COLOR) },
      { nombre: "material", etiqueta: "Material", tipo: "select", opciones: conTodos(TEJIDOS) },
      { nombre: "precioMin", etiqueta: "Precio mínimo (MXN)", tipo: "numero", min: 0, paso: 500 },
      { nombre: "precioMax", etiqueta: "Precio máximo (MXN)", tipo: "numero", min: 0, paso: 500 }
    ];
  }

  coincideFiltros(p, f) {
    return super.coincideFiltros(p, f)
      && (!f.categoria || p.categoria === f.categoria)
      && (!f.color || p.color === f.color)
      && (!f.material || p.material === f.material);
  }
}

export class VistaBridal extends VistaCatalogo {
  get division() { return "Novia"; }
  get entradilla() { return "Vestidos de novia para ceremonia, boda civil y recepción."; }

  definirFiltros() {
    return [
      ...super.definirFiltros(),
      { nombre: "silueta", etiqueta: "Silueta", tipo: "select", opciones: conTodos(SILUETAS_VESTIDO, "Todas") },
      { nombre: "tejido", etiqueta: "Tejido", tipo: "select", opciones: conTodos(TEJIDOS) },
      { nombre: "color", etiqueta: "Color", tipo: "select", opciones: conTodos(NOMBRES_COLOR) },
      { nombre: "categoria", etiqueta: "Celebración", tipo: "select", opciones: conTodos(CATEGORIAS.Novia, "Todas") },
      { nombre: "precioMax", etiqueta: "Precio máximo (MXN)", tipo: "numero", min: 0, paso: 500 }
    ];
  }

  coincideFiltros(p, f) {
    return super.coincideFiltros(p, f)
      && (!f.silueta || p.silueta === f.silueta)
      && (!f.tejido || p.material === f.tejido)
      && (!f.color || p.color === f.color)
      && (!f.categoria || p.categoria === f.categoria);
  }
}

export class VistaQuinceanera extends VistaCatalogo {
  get division() { return "XV"; }
  get entradilla() { return "Doce vestidos de XV años en seis temáticas."; }

  definirFiltros() {
    return [
      ...super.definirFiltros(),
      { nombre: "tematica", etiqueta: "Temática", tipo: "select", opciones: conTodos(TEMATICAS_XV, "Todas") },
      { nombre: "silueta", etiqueta: "Silueta", tipo: "select", opciones: conTodos(SILUETAS.filter((s) => SILUETAS_VESTIDO.includes(s)), "Todas") },
      { nombre: "color", etiqueta: "Color", tipo: "select", opciones: conTodos(NOMBRES_COLOR) },
      { nombre: "tejido", etiqueta: "Tejido", tipo: "select", opciones: conTodos(TEJIDOS) },
      { nombre: "precioMax", etiqueta: "Presupuesto máximo (MXN)", tipo: "numero", min: 0, paso: 500 }
    ];
  }

  coincideFiltros(p, f) {
    return super.coincideFiltros(p, f)
      && (!f.tematica || p.tematica === f.tematica)
      && (!f.silueta || p.silueta === f.silueta)
      && (!f.color || p.color === f.color)
      && (!f.tejido || p.material === f.tejido);
  }
}
