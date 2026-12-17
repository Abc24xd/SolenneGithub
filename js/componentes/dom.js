/**
 * dom.js
 * Ayudantes para construir la interfaz con createElement y textContent.
 * Ningún texto de datos se inserta como HTML.
 */
import { FOTO_RESPALDO } from "../core/Fotos.js";

/**
 * Crea un elemento.
 * @param {string} etiqueta
 * @param {{clase?: string, texto?: string, attrs?: object, on?: object, dataset?: object}} opciones
 * @param  {...(Node|string|null|false)} hijos
 */
export function el(etiqueta, opciones = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  const { clase, texto, attrs, on, dataset } = opciones;
  if (clase) nodo.className = clase;
  if (texto !== undefined && texto !== null) nodo.textContent = String(texto);
  if (attrs) {
    Object.entries(attrs).forEach(([nombre, valor]) => {
      if (valor === false || valor === null || valor === undefined) return;
      if (nombre in nodo && typeof valor !== "string" && nombre !== "list") nodo[nombre] = valor;
      else nodo.setAttribute(nombre, valor === true ? "" : String(valor));
    });
  }
  if (dataset) Object.assign(nodo.dataset, dataset);
  if (on) Object.entries(on).forEach(([evento, fn]) => nodo.addEventListener(evento, fn));
  hijos.flat().forEach((hijo) => {
    if (hijo === null || hijo === undefined || hijo === false) return;
    nodo.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  });
  return nodo;
}

const FORMATO_MXN = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 2 });
const FORMATO_DOS_DECIMALES = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** $33,800.00 MXN */
export const mxn = (valor) => `${FORMATO_MXN.format(valor)} MXN`;
/** 1,558.66 USD */
export const divisa = (valor, moneda) => `${FORMATO_DOS_DECIMALES.format(valor)} ${moneda}`;

/** «18 de octubre de 2025» a partir de AAAA-MM-DD, sin desfase de zona horaria. */
export function fechaLarga(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
}

/** Fecha y hora local de una marca ISO completa. */
export function fechaHora(isoCompleta) {
  const fecha = new Date(isoCompleta);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleString("es-MX", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function normalizar(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Encabezado principal de cada vista: recibe el foco al navegar. */
export function encabezadoVista(titulo, entradilla = "") {
  return el("header", { clase: "vista__encabezado" },
    el("h1", { clase: "vista__titulo", texto: titulo, attrs: { tabindex: "-1" } }),
    entradilla ? el("p", { clase: "vista__entradilla", texto: entradilla }) : null
  );
}

/** Botón «Volver» común a todas las fichas. */
export function botonVolver(alVolver, texto = "Volver") {
  return el("button", { clase: "boton boton--texto volver", attrs: { type: "button" }, on: { click: alVolver } },
    el("span", { texto: "‹", attrs: { "aria-hidden": "true" } }), ` ${texto}`);
}

/** Reemplaza los hijos de un nodo ignorando los valores vacíos (null, false). */
export function reemplazar(nodo, ...hijos) {
  nodo.replaceChildren(...hijos.flat().filter((h) => h !== null && h !== undefined && h !== false));
}

/** Estado vacío con una acción útil. */
export function estadoVacio(mensaje, accion = null, tipo = "sin-resultados") {
  return el("div", { clase: `vacio vacio--${tipo}`, attrs: { role: "status" } },
    el("p", { texto: mensaje }),
    accion ? el("button", { clase: "boton boton--secundario", texto: accion.texto, attrs: { type: "button" }, on: { click: accion.alHacer } }) : null
  );
}

/** Indicador de carga accesible. */
export function indicadorCarga(texto = "Cargando…") {
  return el("div", { clase: "carga", attrs: { role: "status", "aria-live": "polite" } },
    el("span", { clase: "carga__punto", attrs: { "aria-hidden": "true" } }),
    el("span", { texto }));
}

/** Etiqueta de estado (pendiente, activo...). No depende solo del color: lleva texto. */
export function insignia(texto, variante = "neutra") {
  return el("span", { clase: `insignia insignia--${variante}`, texto });
}

/** Lista de definiciones a partir de pares etiqueta/valor. */
export function listaDatos(pares, clase = "datos") {
  return el("dl", { clase }, ...pares.filter((p) => p && p.valor !== "" && p.valor !== null && p.valor !== undefined)
    .flatMap(({ etiqueta, valor }) => [el("dt", { texto: etiqueta }), el("dd", {}, valor instanceof Node ? valor : String(valor))]));
}

/** Imagen con texto alternativo; carga inmediata con respaldo para SVG. */
export function imagen(src, alt, { clase = "" } = {}) {
  // Carga inmediata: algunos navegadores (Edge con ahorro de datos o eficiencia)
  // dejan las imágenes «lazy» como marcadores vacíos dentro de paneles con scroll.
  const img = el("img", { clase, attrs: { src, alt, loading: "eager", decoding: "async" } });
  // Live Server puede insertar su script de recarga dentro de SVG anidados y
  // reemplazar un cierre </svg>; se restaura antes de usar el SVG como respaldo.
  img.addEventListener("error", async () => {
    const origen = img.getAttribute("src") ?? "";
    // Foto remota que no cargó (sin internet o enlace roto): se cambia una sola vez
    // por la foto de respaldo y, si tampoco carga, se muestra un fondo neutro.
    if (/^https?:/i.test(origen)) {
      if (!img.dataset.respaldo) {
        img.dataset.respaldo = "1";
        img.src = FOTO_RESPALDO;
      } else {
        img.classList.add("imagen--sin-foto");
        img.removeAttribute("src");
      }
      return;
    }
    if (!origen.split(/[?#]/, 1)[0].toLowerCase().endsWith(".svg")) return;
    try {
      const respuesta = await fetch(origen, { cache: "no-store" });
      if (!respuesta.ok) return;
      const texto = await respuesta.text();
      const reparado = texto.replace(/<!-- Code injected by live-server -->[\s\S]*?<\/script>/i, "</svg>");
      const cierre = reparado.lastIndexOf("</svg>");
      const svg = cierre < 0 ? reparado : reparado.slice(0, cierre + "</svg>".length);
      if (img.getAttribute("src") === origen && svg.includes("<svg")) {
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      }
    } catch (error) {
      /* se queda el texto alternativo */
    }
  });
  return img;
}
