/**
 * Catalogos.js
 * Listas cerradas del negocio (divisiones, tejidos, colores, horario...).
 * Se congelan para que ningún módulo las modifique por accidente.
 */

export const DIVISIONES = Object.freeze(["Gala", "Novia", "XV"]);

export const NOMBRE_DIVISION = Object.freeze({
  Gala: "Haute Couture",
  Novia: "Bridal Couture",
  XV: "Quinceañera Couture"
});

export const DISPONIBILIDADES = Object.freeze(["Disponible", "Sobre pedido"]);

export const CATEGORIAS = Object.freeze({
  Gala: ["Gala", "Noche", "Cóctel", "Alfombra roja", "Traje"],
  Novia: ["Ceremonia", "Civil", "Recepción"],
  XV: ["Vestido de XV"]
});

export const TEMPORADAS = Object.freeze(["Primavera-Verano", "Otoño-Invierno"]);

/** Tipos de prenda del Atelier y las siluetas que admite cada uno. */
export const TIPOS_PRENDA = Object.freeze(["Gala", "Novia", "XV", "Cóctel", "Traje"]);
export const SILUETAS_VESTIDO = Object.freeze(["Princesa", "Línea A", "Sirena"]);
export const SILUETAS_TRAJE = Object.freeze(["Recta", "Entallada"]);
export const SILUETAS = Object.freeze([...SILUETAS_VESTIDO, ...SILUETAS_TRAJE]);

export function siluetasPorTipo(tipo) {
  return tipo === "Traje" ? [...SILUETAS_TRAJE] : [...SILUETAS_VESTIDO];
}

export const TEJIDOS = Object.freeze(["Satén", "Organza", "Seda", "Tul bordado", "Encaje"]);

/** Colores mínimos de la especificación con su tono para los bocetos. */
export const COLORES = Object.freeze({
  Negro: "#1d1b1c",
  Marfil: "#f1e9d6",
  Champagne: "#e3caa0",
  "Borgoña": "#6e1f33",
  Esmeralda: "#1f6b52",
  "Azul royal": "#27449b",
  Rosa: "#e6a8b8"
});
export const NOMBRES_COLOR = Object.freeze(Object.keys(COLORES));

export const ESCOTES_VESTIDO = Object.freeze(["Corazón", "V", "Redondo"]);
export const ESCOTES_TRAJE = Object.freeze(["Solapa clásica", "Pico"]);
export function escotesPorTipo(tipo) {
  return tipo === "Traje" ? [...ESCOTES_TRAJE] : [...ESCOTES_VESTIDO];
}

export const MANGAS = Object.freeze(["Sin mangas", "Corta", "Larga"]);

export const CONFECCIONES = Object.freeze(["Estándar", "A medida"]);

/** Detalles opcionales del tarifario. */
export const DETALLES = Object.freeze(["Bordado", "Cristales", "Capa", "Sobrefalda", "Tiara", "Velo"]);

/** Qué tipos admiten cada detalle (sección 16 de la especificación). */
export const DETALLE_PERMITIDO_EN = Object.freeze({
  Bordado: ["Gala", "Novia", "XV", "Cóctel", "Traje"],
  Cristales: ["Gala", "Novia", "XV", "Cóctel"],
  Capa: ["Gala", "Novia", "XV", "Cóctel"],
  Sobrefalda: ["XV"],
  Tiara: ["XV"],
  Velo: ["Novia"]
});

export function detallesPorTipo(tipo) {
  return DETALLES.filter((detalle) => DETALLE_PERMITIDO_EN[detalle].includes(tipo));
}

export const TEMATICAS_XV = Object.freeze([
  "Royal Princess",
  "Enchanted Garden",
  "Celestial Dreams",
  "Modern Elegance",
  "Herencia Mexicana",
  "Romantic Dreams"
]);

export const COLAS_NOVIA = Object.freeze(["Sin cola", "Barrida", "Capilla", "Catedral"]);
export const LARGOS_GALA = Object.freeze(["Largo", "Midi", "Corto"]);

/** Características propias de XV que no tienen costo en el tarifario. */
export const CARACTERISTICAS_XV = Object.freeze(["Mangas desmontables", "Corsé con varillas", "Falda con crinolina"]);

export const SERVICIOS = Object.freeze([
  "Asesoría",
  "Consulta de diseño",
  "Toma de medidas",
  "Prueba",
  "Presentación privada"
]);

export const ESTADOS_CITA = Object.freeze(["Pendiente", "Confirmada", "Cancelada", "Realizada"]);

/** Horario de atención: lunes a sábado, inicios de 10:00 a 17:00, citas de 60 minutos. */
export const HORARIO = Object.freeze({
  diasHabiles: [1, 2, 3, 4, 5, 6],
  horas: ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"],
  duracionMinutos: 60
});

export const ETAPAS_ENCARGO = Object.freeze([
  "Consulta",
  "Aprobación",
  "Medidas",
  "Confección",
  "Primera prueba",
  "Acabados",
  "Prueba final",
  "Entrega"
]);

export const CATEGORIAS_TECNICA = Object.freeze(["Bordado", "Patronaje", "Drapeado", "Encaje", "Aplicaciones", "Confección"]);
export const CATEGORIAS_ARTICULO = Object.freeze([
  "Tendencias",
  "Historia",
  "Diseñadores",
  "Tecnología",
  "Sostenibilidad",
  "Moda mexicana"
]);

/** Rangos didácticos para confección a medida (cm). */
export const RANGOS_MEDIDA = Object.freeze({
  busto: { etiqueta: "Busto o pecho", min: 30, max: 250 },
  cintura: { etiqueta: "Cintura", min: 30, max: 250 },
  cadera: { etiqueta: "Cadera", min: 30, max: 250 },
  estatura: { etiqueta: "Estatura", min: 80, max: 230 }
});
