/**
 * AsesorVirtual.js  (aportación de innovación)
 * Recomienda hasta tres diseños activos según evento, presupuesto, fecha,
 * colores, silueta y estilo. Es un algoritmo de puntaje ponderado y
 * explicable: cada punto lleva su razón, para que la clienta entienda por
 * qué se le sugiere cada vestido.
 *
 *  1. Filtrar: misma división y precio dentro del presupuesto (+10 % de tolerancia).
 *  2. Puntuar (máximo 100):
 *       presupuesto 30 · color 25 · silueta 20 · estilo 15 · tiempo de confección 10
 *     + 5 de afinidad si se parece a los favoritos del perfil (desempate).
 *  3. Ordenar por puntaje, luego por precio, y devolver los tres primeros.
 *  4. Si no hay candidatos, sugerir cómo relajar la búsqueda.
 */
import { ErrorValidacion, numeroPositivo, opcion, listaDeOpciones, fechaISO, hoyISO, aFechaLocal } from "./Validacion.js";
import { DIVISIONES, NOMBRES_COLOR, SILUETAS_VESTIDO } from "./Catalogos.js";

export const ESTILOS = Object.freeze({
  "Clásico": ["royal", "princesa", "reina", "corona", "clasic", "tradicion", "gala"],
  "Romántico": ["romantic", "rosa", "amor", "vals", "flor", "jardin", "encaje", "brisa"],
  "Moderno": ["modern", "linea pura", "minimal", "arquitectura", "sastre", "traje", "coctel"],
  "Tradicional mexicano": ["herencia", "mexican", "talavera", "rebozo", "bordado", "raices"],
  "Glamuroso": ["cristal", "brillo", "alfombra", "obsidiana", "luna", "lactea", "estrella", "noche"]
});

export const DIAS_CONFECCION = 60;

const PESOS = Object.freeze({ presupuesto: 30, color: 25, silueta: 20, estilo: 15, tiempo: 10, afinidad: 5 });
const sinAcentos = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export class AsesorVirtual {
  #preferencias;

  /**
   * @param {{division, presupuesto, fechaEvento?, colores?: string[], silueta?: string, estilo?: string}} preferencias
   */
  constructor(preferencias, hoy = hoyISO()) {
    const division = opcion(preferencias.division, "division", DIVISIONES, "El tipo de evento");
    const presupuesto = numeroPositivo(preferencias.presupuesto, "presupuesto", "El presupuesto");
    const colores = listaDeOpciones(preferencias.colores ?? [], "colores", NOMBRES_COLOR, "Los colores");
    if (colores.length > 3) throw new ErrorValidacion("colores", "Elige como máximo tres colores.");
    const silueta = preferencias.silueta ? opcion(preferencias.silueta, "silueta", SILUETAS_VESTIDO, "La silueta") : "";
    const estilo = preferencias.estilo ? opcion(preferencias.estilo, "estilo", Object.keys(ESTILOS), "El estilo") : "";
    let fechaEvento = "";
    if (preferencias.fechaEvento) {
      fechaEvento = fechaISO(preferencias.fechaEvento, "fechaEvento", "La fecha del evento");
      if (fechaEvento < hoy) throw new ErrorValidacion("fechaEvento", "La fecha del evento ya pasó.");
    }
    this.#preferencias = Object.freeze({ division, presupuesto, colores, silueta, estilo, fechaEvento, hoy });
  }

  get preferencias() { return { ...this.#preferencias, colores: [...this.#preferencias.colores] }; }

  /** Días entre hoy y el evento (null si no se indicó fecha). */
  get diasDisponibles() {
    const { fechaEvento, hoy } = this.#preferencias;
    if (!fechaEvento) return null;
    return Math.round((aFechaLocal(fechaEvento) - aFechaLocal(hoy)) / 86400000);
  }

  /**
   * @param {Prenda[]} prendas  prendas activas del catálogo
   * @param {Prenda[]} favoritos  favoritos del perfil (para afinidad)
   * @returns {{recomendaciones: Array<{prenda, puntaje, razones: Array<{texto, puntos}>}>, descartadas: number, sugerencia: string}}
   */
  recomendar(prendas, favoritos = []) {
    const p = this.#preferencias;
    const tolerancia = p.presupuesto * 1.1;
    const deDivision = prendas.filter((prenda) => prenda.activo && prenda.division === p.division);
    const candidatas = deDivision.filter((prenda) => prenda.precioBase <= tolerancia);

    const recomendaciones = candidatas
      .map((prenda) => this.#puntuar(prenda, favoritos))
      .sort((a, b) => b.puntaje - a.puntaje || a.prenda.precioBase - b.prenda.precioBase)
      .slice(0, 3);

    let sugerencia = "";
    if (recomendaciones.length === 0) {
      const masAccesible = deDivision.reduce((min, prenda) => (!min || prenda.precioBase < min.precioBase ? prenda : min), null);
      sugerencia = masAccesible
        ? `El diseño más accesible de esta división cuesta ${masAccesible.precioBase.toLocaleString("es-MX")} MXN (${masAccesible.nombre}). Sube tu presupuesto o diseña desde cero en el Atelier.`
        : "No hay diseños activos en esta división. Prueba con el Atelier desde cero.";
    }
    return { recomendaciones, descartadas: deDivision.length - candidatas.length, sugerencia };
  }

  #puntuar(prenda, favoritos) {
    const p = this.#preferencias;
    const razones = [];
    const sumar = (puntos, texto) => { razones.push({ puntos, texto }); return puntos; };
    let total = 0;

    // Presupuesto
    total += prenda.precioBase <= p.presupuesto
      ? sumar(PESOS.presupuesto, "Está dentro de tu presupuesto")
      : sumar(10, "Excede tu presupuesto en menos de 10 %");

    // Color
    if (p.colores.length === 0) total += sumar(10, "Sin preferencia de color");
    else if (p.colores.includes(prenda.color)) total += sumar(PESOS.color, `Es de color ${prenda.color.toLowerCase()}, uno de tus favoritos`);

    // Silueta
    if (!p.silueta) total += sumar(10, "Sin preferencia de silueta");
    else if (prenda.silueta === p.silueta) total += sumar(PESOS.silueta, `Tiene la silueta ${prenda.silueta.toLowerCase()} que buscas`);

    // Estilo: palabras clave en nombre, temática, categoría, inspiración y descripción
    if (p.estilo) {
      const texto = sinAcentos([prenda.nombre, prenda.tematica ?? "", prenda.categoria, prenda.inspiracion, prenda.descripcion, prenda.material].join(" "));
      const coincidencias = ESTILOS[p.estilo].filter((clave) => texto.includes(clave));
      if (coincidencias.length > 0) total += sumar(PESOS.estilo, `Encaja con un estilo ${p.estilo.toLowerCase()}`);
    }

    // Tiempo: un diseño sobre pedido necesita al menos 60 días
    const dias = this.diasDisponibles;
    if (dias !== null) {
      if (prenda.disponibilidad === "Disponible") total += sumar(PESOS.tiempo, "Está disponible para tu fecha");
      else if (dias >= DIAS_CONFECCION) total += sumar(PESOS.tiempo, `Hay tiempo para confeccionarlo (${dias} días)`);
      else total += sumar(-20, `Es sobre pedido y faltan solo ${dias} días (se necesitan ${DIAS_CONFECCION})`);
    } else {
      total += sumar(5, "Sin fecha de evento indicada");
    }

    // Afinidad con favoritos del perfil
    if (favoritos.some((f) => f.id !== prenda.id && (f.color === prenda.color || f.silueta === prenda.silueta))) {
      total += sumar(PESOS.afinidad, "Se parece a diseños que guardaste en favoritos");
    }

    return { prenda, puntaje: Math.max(0, Math.min(100, total)), razones };
  }
}
