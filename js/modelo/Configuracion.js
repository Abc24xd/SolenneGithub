/**
 * Configuracion.js
 * Borrador del Atelier Privé. Es mutable mientras se diseña; al guardar una
 * cotización se guarda una COPIA independiente (toJSON) para que cambios
 * posteriores no alteren la cotización.
 */
import { ErrorValidacion, opcion, listaDeOpciones, numeroEnRango, identificador } from "./Validacion.js";
import {
  TIPOS_PRENDA, siluetasPorTipo, TEJIDOS, NOMBRES_COLOR, escotesPorTipo, MANGAS,
  CONFECCIONES, DETALLES, detallesPorTipo, RANGOS_MEDIDA
} from "./Catalogos.js";

export const PASOS_ATELIER = Object.freeze([
  "Tipo de prenda", "Silueta", "Tejido", "Color y escote", "Detalles", "Confección", "Resumen"
]);

export class Configuracion {
  #id; #prendaId; #tipo; #silueta; #tejido; #color; #escote; #mangas; #detalles; #confeccion; #medidas;

  constructor(datos = {}) {
    this.#id = datos.id ? identificador(datos.id, "id") : Configuracion.nuevoId();
    this.#prendaId = datos.prendaId ? identificador(datos.prendaId, "prendaId", "El diseño") : "";
    this.#tipo = datos.tipo ? opcion(datos.tipo, "tipo", TIPOS_PRENDA, "El tipo") : "";
    this.#silueta = datos.silueta ?? "";
    this.#tejido = datos.tejido ?? "";
    this.#color = datos.color ?? "";
    this.#escote = datos.escote ?? "";
    this.#mangas = datos.mangas ?? "";
    this.#detalles = listaDeOpciones(datos.detalles ?? [], "detalles", DETALLES, "Los detalles");
    this.#confeccion = datos.confeccion ?? "Estándar";
    this.#medidas = { busto: "", cintura: "", cadera: "", estatura: "", ...(datos.medidas ?? {}) };
  }

  static nuevoId() {
    const aleatorio = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return `CFG-${aleatorio.slice(0, 8).toUpperCase()}`;
  }

  /** Borrador que parte de una prenda del catálogo: hereda sus elecciones. */
  static desdePrenda(prenda) {
    return new Configuracion({
      prendaId: prenda.id,
      tipo: prenda.tipoConfigurable,
      silueta: prenda.silueta,
      tejido: prenda.material,
      color: prenda.color,
      escote: prenda.escote ?? escotesPorTipo(prenda.tipoConfigurable)[0],
      mangas: "Sin mangas",
      detalles: prenda.detallesIncluidos,
      confeccion: "Estándar"
    });
  }

  get id() { return this.#id; }
  get prendaId() { return this.#prendaId; }
  get tipo() { return this.#tipo; }
  get silueta() { return this.#silueta; }
  get tejido() { return this.#tejido; }
  get color() { return this.#color; }
  get escote() { return this.#escote; }
  get mangas() { return this.#mangas; }
  get detalles() { return [...this.#detalles]; }
  get confeccion() { return this.#confeccion; }
  get medidas() { return { ...this.#medidas }; }

  /**
   * Cambia el tipo y retira lo que ya no es compatible.
   * Devuelve la lista de elecciones retiradas para avisar al usuario.
   */
  cambiarTipo(tipo, prenda = null) {
    const nuevo = opcion(tipo, "tipo", TIPOS_PRENDA, "El tipo");
    if (this.#prendaId && prenda && nuevo !== prenda.tipoConfigurable) {
      throw new ErrorValidacion("tipo", "Una prenda del catálogo conserva su tipo. Empieza desde cero para cambiarlo.");
    }
    const retirados = [];
    this.#tipo = nuevo;
    if (this.#silueta && !siluetasPorTipo(nuevo).includes(this.#silueta)) {
      retirados.push(`silueta ${this.#silueta}`);
      this.#silueta = "";
    }
    if (this.#escote && !escotesPorTipo(nuevo).includes(this.#escote)) {
      retirados.push(`escote ${this.#escote}`);
      this.#escote = "";
    }
    const permitidos = this.detallesPermitidos(prenda);
    this.#detalles = this.#detalles.filter((detalle) => {
      if (permitidos.includes(detalle)) return true;
      retirados.push(detalle);
      return false;
    });
    return retirados;
  }

  /** Detalles válidos para el tipo y, si existe, limitados por la prenda. */
  detallesPermitidos(prenda = null) {
    const porTipo = this.#tipo ? detallesPorTipo(this.#tipo) : [];
    return prenda ? porTipo.filter((d) => prenda.complementosAdmitidos.includes(d)) : porTipo;
  }

  set silueta(valor) { this.#silueta = opcion(valor, "silueta", siluetasPorTipo(this.#tipo), "La silueta"); }
  set tejido(valor) { this.#tejido = opcion(valor, "tejido", TEJIDOS, "El tejido"); }
  set color(valor) { this.#color = opcion(valor, "color", NOMBRES_COLOR, "El color"); }
  set escote(valor) { this.#escote = opcion(valor, "escote", escotesPorTipo(this.#tipo), "El escote"); }
  set mangas(valor) { this.#mangas = opcion(valor, "mangas", MANGAS, "Las mangas"); }
  set confeccion(valor) { this.#confeccion = opcion(valor, "confeccion", CONFECCIONES, "La confección"); }

  alternarDetalle(detalle, prenda = null) {
    opcion(detalle, "detalles", this.detallesPermitidos(prenda), "El detalle");
    this.#detalles = this.#detalles.includes(detalle)
      ? this.#detalles.filter((d) => d !== detalle)
      : [...this.#detalles, detalle];
  }

  fijarMedida(nombre, valor) {
    if (!(nombre in RANGOS_MEDIDA)) throw new ErrorValidacion(nombre, "Medida desconocida.");
    this.#medidas[nombre] = valor === "" ? "" : Number(valor);
  }

  /** Valida un paso concreto antes de avanzar (0 a 6). */
  validarPaso(indice, prenda = null) {
    switch (indice) {
      case 0: opcion(this.#tipo, "tipo", TIPOS_PRENDA, "El tipo de prenda"); break;
      case 1: opcion(this.#silueta, "silueta", siluetasPorTipo(this.#tipo), "La silueta"); break;
      case 2: opcion(this.#tejido, "tejido", TEJIDOS, "El tejido"); break;
      case 3:
        opcion(this.#color, "color", NOMBRES_COLOR, "El color");
        opcion(this.#escote, "escote", escotesPorTipo(this.#tipo), "El escote");
        opcion(this.#mangas, "mangas", MANGAS, "Las mangas");
        break;
      case 4: {
        const permitidos = this.detallesPermitidos(prenda);
        const invalido = this.#detalles.find((d) => !permitidos.includes(d));
        if (invalido) throw new ErrorValidacion("detalles", `${invalido} no es compatible con esta prenda.`);
        break;
      }
      case 5:
        opcion(this.#confeccion, "confeccion", CONFECCIONES, "La confección");
        if (this.#confeccion === "A medida") {
          Object.entries(RANGOS_MEDIDA).forEach(([clave, rango]) => {
            numeroEnRango(this.#medidas[clave] === "" ? NaN : this.#medidas[clave], clave, rango.min, rango.max, `${rango.etiqueta} (cm)`);
          });
        }
        break;
      default: break;
    }
  }

  validarCompleta(prenda = null) {
    for (let paso = 0; paso < PASOS_ATELIER.length - 1; paso += 1) this.validarPaso(paso, prenda);
  }

  clonar({ nuevoId = false } = {}) {
    const datos = this.toJSON();
    if (nuevoId) delete datos.id;
    return new Configuracion(datos);
  }

  toJSON() {
    const medidas = this.#confeccion === "A medida" ? { ...this.#medidas } : {};
    return {
      id: this.#id, prendaId: this.#prendaId, tipo: this.#tipo, silueta: this.#silueta,
      tejido: this.#tejido, color: this.#color, escote: this.#escote, mangas: this.#mangas,
      detalles: [...this.#detalles], confeccion: this.#confeccion, medidas
    };
  }
}
