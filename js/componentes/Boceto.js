/**
 * Boceto.js
 * Dibuja un figurín SVG de la prenda a partir de su configuración:
 * silueta, color, tejido, escote, mangas y complementos.
 *
 * Lo usa el Atelier para el boceto en vivo.
 * Solo usa valores de listas cerradas (colores, siluetas...), nunca texto
 * escrito por el usuario, por eso es seguro convertir la cadena en SVG.
 */
import { COLORES } from "../modelo/Catalogos.js";

const ANCHO = 240;
const ALTO = 320;

/** Aclara (>0) u oscurece (<0) un color hexadecimal. */
export function ajustarColor(hex, cantidad) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (valor) => {
    const resultado = cantidad >= 0 ? valor + (255 - valor) * cantidad : valor * (1 + cantidad);
    return Math.max(0, Math.min(255, Math.round(resultado)));
  };
  const r = canal((n >> 16) & 255);
  const g = canal((n >> 8) & 255);
  const b = canal(n & 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const esOscuro = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const luz = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return luz < 110;
};

/** Contorno de la falda según la silueta (la cintura está en y=140). */
function falda(silueta, cola) {
  const extraCola = { Barrida: 18, Capilla: 34, Catedral: 52 }[cola] ?? 0;
  switch (silueta) {
    case "Princesa":
      return `M100 138 C 82 170, 40 230, 22 ${300 + extraCola * 0.2} Q 120 ${316 + extraCola * 0.3}, ${218 + extraCola} ${300 + extraCola * 0.2} C 200 230, 158 170, 140 138 Z`;
    case "Sirena":
      return `M101 138 C 96 180, 98 220, 104 244 C 92 270, 66 292, 52 ${302 + extraCola * 0.2} Q 120 ${314 + extraCola * 0.3}, ${188 + extraCola} ${302 + extraCola * 0.2} C 174 292, 148 270, 136 244 C 142 220, 144 180, 139 138 Z`;
    default: // Línea A
      return `M101 138 C 92 180, 66 250, 50 ${302 + extraCola * 0.2} Q 120 ${312 + extraCola * 0.3}, ${190 + extraCola} ${302 + extraCola * 0.2} C 174 250, 148 180, 139 138 Z`;
  }
}

/** Borde superior del corpiño según el escote (vista frontal). */
function corpino(escote, vista) {
  if (vista === "espalda") {
    return "M92 84 Q 120 90, 148 84 L 141 140 L 99 140 Z";
  }
  switch (escote) {
    case "V":
      return "M90 80 L 120 112 L 150 80 L 141 140 L 99 140 Z";
    case "Redondo":
      return "M90 80 Q 120 98, 150 80 L 141 140 L 99 140 Z";
    default: // Corazón
      return "M92 88 Q 104 76, 120 92 Q 136 76, 148 88 L 141 140 L 99 140 Z";
  }
}

function mangas(tipo, color, sombra) {
  if (tipo === "Corta") {
    return `<path d="M90 80 L 74 108 L 88 114 L 98 92 Z" fill="${color}"/><path d="M150 80 L 166 108 L 152 114 L 142 92 Z" fill="${sombra}"/>`;
  }
  if (tipo === "Larga") {
    return `<path d="M90 80 L 72 120 L 64 196 L 76 198 L 88 128 L 98 92 Z" fill="${color}"/><path d="M150 80 L 168 120 L 176 196 L 164 198 L 152 128 L 142 92 Z" fill="${sombra}"/>`;
  }
  return "";
}

function textura(tejido, uid, base) {
  const claro = ajustarColor(base, 0.45);
  switch (tejido) {
    case "Tul bordado":
      return `<pattern id="tx-${uid}" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="${claro}" opacity="0.9"/><circle cx="6.5" cy="6.5" r="0.7" fill="${claro}" opacity="0.7"/></pattern>`;
    case "Encaje":
      return `<pattern id="tx-${uid}" width="14" height="12" patternUnits="userSpaceOnUse"><path d="M0 6 Q 3.5 0, 7 6 T 14 6" fill="none" stroke="${claro}" stroke-width="0.8" opacity="0.8"/><circle cx="7" cy="9" r="1.2" fill="none" stroke="${claro}" stroke-width="0.6" opacity="0.7"/></pattern>`;
    default:
      return "";
  }
}

/**
 * Devuelve el dibujo como cadena SVG completa.
 * @param {object} o opciones: tipo, silueta, color, tejido, escote, mangas, detalles[], cola, vista, uid,
 *   fondo (color o "transparente" para insertarlo dentro de otra escena)
 */
export function crearBocetoSVG(o = {}) {
  const uid = o.uid ?? Math.random().toString(36).slice(2, 8);
  const base = COLORES[o.color] ?? "#cfc6b6";
  const luz = ajustarColor(base, esOscuro(base) ? 0.28 : 0.35);
  const sombra = ajustarColor(base, -0.22);
  const detalles = new Set(o.detalles ?? []);
  const vista = o.vista ?? "frente";
  const tipo = o.tipo ?? "Gala";
  const esTraje = tipo === "Traje";
  const fondo = o.fondo && o.fondo !== "transparente" ? o.fondo : "#f3eee2";
  const oro = "#b69a60";

  const defs = [
    `<linearGradient id="tela-${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${sombra}"/><stop offset="0.45" stop-color="${base}"/><stop offset="0.62" stop-color="${luz}"/><stop offset="1" stop-color="${sombra}"/></linearGradient>`,
    `<linearGradient id="fondo-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ajustarColor(fondo, 0.4)}"/><stop offset="1" stop-color="${fondo}"/></linearGradient>`,
    textura(o.tejido, uid, base)
  ];

  const capas = [];
  if (o.fondo !== "transparente") {
    capas.push(`<rect width="${ANCHO}" height="${ALTO}" fill="url(#fondo-${uid})"/>`);
  }
  capas.push(`<ellipse cx="120" cy="306" rx="96" ry="9" fill="#141414" opacity="0.08"/>`);

  // Velo y capa van detrás del cuerpo
  if (detalles.has("Velo")) {
    capas.push(`<path d="M108 30 Q 70 120, 44 292 Q 120 306, 196 292 Q 170 120, 132 30 Z" fill="#ffffff" opacity="0.45" stroke="#ffffff" stroke-opacity="0.7"/>`);
  }
  if (detalles.has("Capa")) {
    capas.push(`<path d="M88 80 Q 60 180, 34 300 L 206 300 Q 180 180, 152 80 Z" fill="${sombra}" opacity="0.55"/>`);
  }

  // Maniquí: cabeza, cuello y hombros neutros
  capas.push(`<ellipse cx="120" cy="40" rx="13" ry="16" fill="#d9cdbb"/>`);
  capas.push(`<rect x="114" y="54" width="12" height="20" rx="4" fill="#d9cdbb"/>`);
  capas.push(`<path d="M88 82 Q 120 66, 152 82 L 148 96 L 92 96 Z" fill="#d9cdbb"/>`);

  if (esTraje) {
    const entallado = o.silueta === "Entallada";
    const cintura = entallado ? 8 : 0;
    capas.push(`<path d="M104 176 L ${entallado ? 102 : 98} 300 L 118 300 L 120 196 L 122 300 L 138 300 L ${entallado ? 138 : 142} 176 Z" fill="${sombra}"/>`);
    capas.push(`<path d="M88 80 L 152 80 L ${150 - cintura} 140 L 150 184 L 90 184 L ${90 + cintura} 140 Z" fill="url(#tela-${uid})"/>`);
    if (vista === "frente") {
      const solapa = o.escote === "Pico"
        ? `<path d="M108 80 L 120 126 L 132 80 L 126 80 L 120 104 L 114 80 Z" fill="${luz}"/>`
        : `<path d="M106 80 Q 112 104, 120 128 Q 128 104, 134 80 L 128 80 L 120 110 L 112 80 Z" fill="${luz}"/>`;
      capas.push(solapa);
      capas.push(`<path d="M114 82 L 120 96 L 126 82 Z" fill="#f6f1e6"/>`);
      capas.push(`<circle cx="120" cy="150" r="2.4" fill="${oro}"/><circle cx="120" cy="164" r="2.4" fill="${oro}"/>`);
    } else {
      capas.push(`<path d="M120 84 L 120 184" stroke="${sombra}" stroke-width="1.5"/>`);
    }
    capas.push(mangas("Larga", base, sombra));
  } else {
    // Falda, corpiño y mangas
    capas.push(`<path d="${falda(o.silueta, o.cola)}" fill="url(#tela-${uid})"/>`);
    if (o.tejido === "Tul bordado" || o.tejido === "Encaje") {
      capas.push(`<path d="${falda(o.silueta, o.cola)}" fill="url(#tx-${uid})"/>`);
    }
    if (o.tejido === "Organza") {
      capas.push(`<path d="${falda(o.silueta, o.cola)}" fill="#ffffff" opacity="0.22" transform="translate(-6 4) scale(1.05 1)" />`);
    }
    if (o.tejido === "Satén" || o.tejido === "Seda") {
      capas.push(`<path d="M118 146 C 112 200, 104 250, 96 296" stroke="#ffffff" stroke-width="${o.tejido === "Satén" ? 7 : 12}" opacity="${o.tejido === "Satén" ? 0.28 : 0.14}" fill="none" stroke-linecap="round"/>`);
    }
    if (detalles.has("Sobrefalda")) {
      capas.push(`<path d="M100 140 C 70 190, 34 250, 18 296 L 92 300 C 100 240, 104 190, 112 142 Z" fill="${luz}" opacity="0.5"/>`);
      capas.push(`<path d="M140 140 C 170 190, 206 250, 222 296 L 148 300 C 140 240, 136 190, 128 142 Z" fill="${luz}" opacity="0.5"/>`);
    }
    capas.push(`<path d="${corpino(o.escote, vista)}" fill="url(#tela-${uid})"/>`);
    capas.push(`<path d="M99 138 L 141 138" stroke="${sombra}" stroke-width="3" opacity="0.6"/>`);
    capas.push(mangas(o.mangas, base, sombra));
    if (vista === "espalda") {
      const botones = [96, 106, 116, 126].map((y) => `<circle cx="120" cy="${y}" r="1.6" fill="${oro}"/>`).join("");
      capas.push(`<path d="M120 90 L 120 138" stroke="${sombra}" stroke-width="1.2"/>${botones}`);
    }
  }

  if (detalles.has("Bordado")) {
    const flores = [[108, 112], [130, 118], [118, 128], [86, 230], [150, 250], [118, 270], [70, 280], [168, 286]]
      .map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="3.2" fill="${oro}"/><path d="M0 -3 Q 6 -9, 9 -2 Q 4 -1, 0 -3 Z" fill="${oro}" opacity="0.8"/></g>`).join("");
    capas.push(flores);
  }
  if (detalles.has("Cristales")) {
    const brillos = [[104, 100], [136, 104], [114, 122], [128, 132], [96, 170], [146, 182], [120, 210], [84, 246], [160, 230], [108, 288], [140, 268]]
      .map(([x, y]) => `<path d="M${x} ${y - 4} L ${x + 1.2} ${y - 1.2} L ${x + 4} ${y} L ${x + 1.2} ${y + 1.2} L ${x} ${y + 4} L ${x - 1.2} ${y + 1.2} L ${x - 4} ${y} L ${x - 1.2} ${y - 1.2} Z" fill="#ffffff" opacity="0.92"/>`).join("");
    capas.push(brillos);
  }
  if (detalles.has("Tiara")) {
    capas.push(`<path d="M106 28 L 110 18 L 115 25 L 120 14 L 125 25 L 130 18 L 134 28 Z" fill="${oro}" stroke="#8a7240" stroke-width="0.6"/><circle cx="120" cy="17" r="1.6" fill="#ffffff"/>`);
  }
  if (detalles.has("Velo")) {
    capas.push(`<path d="M106 30 Q 120 22, 134 30" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.9"/>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}" width="${ANCHO}" height="${ALTO}"><defs>${defs.join("")}</defs>${capas.join("")}</svg>`;
}

/**
 * Convierte la cadena en un nodo SVG del documento (solo en el navegador).
 * Se usa DOMParser con tipo image/svg+xml: no ejecuta scripts ni interpreta HTML.
 */
export function bocetoComoNodo(opciones, etiqueta) {
  const doc = new DOMParser().parseFromString(crearBocetoSVG(opciones), "image/svg+xml");
  const svg = document.importNode(doc.documentElement, true);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", etiqueta);
  return svg;
}
