/**
 * Validacion.js
 * Reglas de validación compartidas por todas las clases de dominio.
 * Cada función devuelve el valor ya normalizado o lanza ErrorValidacion
 * indicando el campo que falló, para que el formulario lo muestre junto al control.
 */

export class ErrorValidacion extends Error {
  #campo;

  constructor(campo, mensaje) {
    super(mensaje);
    this.name = "ErrorValidacion";
    this.#campo = campo;
  }

  get campo() {
    return this.#campo;
  }
}

/** Texto obligatorio, sin espacios vacíos, con longitud máxima. */
export function texto(valor, campo, { max = 100, requerido = true, etiqueta = campo } = {}) {
  const limpio = typeof valor === "string" ? valor.trim() : "";
  if (requerido && limpio === "") {
    throw new ErrorValidacion(campo, `${etiqueta} es obligatorio.`);
  }
  if (limpio.length > max) {
    throw new ErrorValidacion(campo, `${etiqueta} admite como máximo ${max} caracteres.`);
  }
  return limpio;
}

/** Número finito mayor que cero (precios, tasas). */
export function numeroPositivo(valor, campo, etiqueta = campo) {
  const numero = typeof valor === "string" && valor.trim() !== "" ? Number(valor) : valor;
  if (typeof numero !== "number" || !Number.isFinite(numero) || numero <= 0) {
    throw new ErrorValidacion(campo, `${etiqueta} debe ser un número mayor que cero.`);
  }
  return Math.round(numero * 100) / 100;
}

/** Número en un rango cerrado (medidas, años). */
export function numeroEnRango(valor, campo, minimo, maximo, etiqueta = campo, entero = false) {
  const numero = typeof valor === "string" && valor.trim() !== "" ? Number(valor) : valor;
  if (typeof numero !== "number" || !Number.isFinite(numero) || numero < minimo || numero > maximo) {
    throw new ErrorValidacion(campo, `${etiqueta} debe estar entre ${minimo} y ${maximo}.`);
  }
  if (entero && !Number.isInteger(numero)) {
    throw new ErrorValidacion(campo, `${etiqueta} debe ser un número entero.`);
  }
  return numero;
}

/** Fecha ISO YYYY-MM-DD real (rechaza 2026-02-30). */
export function fechaISO(valor, campo, etiqueta = campo) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    throw new ErrorValidacion(campo, `${etiqueta} debe tener el formato AAAA-MM-DD.`);
  }
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) {
    throw new ErrorValidacion(campo, `${etiqueta} no es una fecha válida.`);
  }
  if (anio < 1900 || anio > 2100) {
    throw new ErrorValidacion(campo, `${etiqueta} debe estar entre 1900 y 2100.`);
  }
  return valor;
}

/** Hora HH:MM. */
export function horaHHMM(valor, campo, etiqueta = campo) {
  if (typeof valor !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(valor)) {
    throw new ErrorValidacion(campo, `${etiqueta} debe tener el formato HH:MM.`);
  }
  return valor;
}

/** Valor que debe pertenecer a una lista cerrada. */
export function opcion(valor, campo, permitidos, etiqueta = campo) {
  if (!permitidos.includes(valor)) {
    throw new ErrorValidacion(campo, `${etiqueta} debe ser una de estas opciones: ${permitidos.join(", ")}.`);
  }
  return valor;
}

/** Lista de valores, todos dentro de una lista cerrada y sin repetir. */
export function listaDeOpciones(valores, campo, permitidos, etiqueta = campo) {
  if (!Array.isArray(valores)) {
    throw new ErrorValidacion(campo, `${etiqueta} debe ser una lista.`);
  }
  const unicos = [...new Set(valores)];
  unicos.forEach((valor) => opcion(valor, campo, permitidos, etiqueta));
  return unicos;
}

export function booleano(valor, campo, etiqueta = campo) {
  if (typeof valor !== "boolean") {
    throw new ErrorValidacion(campo, `${etiqueta} debe ser verdadero o falso.`);
  }
  return valor;
}

/** Correo con forma usuario@dominio.ext (se guarda en minúsculas). */
export function correo(valor, campo = "correo") {
  const limpio = texto(valor, campo, { max: 120, etiqueta: "El correo" }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpio)) {
    throw new ErrorValidacion(campo, "El correo no tiene un formato válido (usuario@dominio.com).");
  }
  return limpio;
}

/** Identificador: letras, números y guiones, sin espacios. */
export function identificador(valor, campo = "id", etiqueta = "El identificador") {
  const limpio = texto(valor, campo, { max: 60, etiqueta });
  if (!/^[A-Za-z0-9-]+$/.test(limpio)) {
    throw new ErrorValidacion(campo, `${etiqueta} solo admite letras, números y guiones.`);
  }
  return limpio;
}

/** Ruta local de imagen autorizada dentro de recursos/. */
export function rutaImagen(valor, campo = "imagen") {
  const limpio = texto(valor, campo, { max: 300, etiqueta: "La imagen" });
  const local = /^recursos\/(imagenes|fotos)\/[\w\-/]+\.(svg|webp|avif|jpg|jpeg|png)$/i.test(limpio);
  const remota = /^https:\/\/[\w.-]+\.[a-z]{2,}\/[^\s"'<>]+$/i.test(limpio);
  if (!local && !remota) {
    throw new ErrorValidacion(campo, "La imagen debe ser una ruta local (recursos/fotos/...) o una dirección https.");
  }
  return limpio;
}

/** Fecha local de hoy como AAAA-MM-DD (sin desfase por zona horaria). */
export function hoyISO(ahora = new Date()) {
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/** Convierte AAAA-MM-DD y HH:MM a Date local. */
export function aFechaLocal(fecha, hora = "00:00") {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const [h, m] = hora.split(":").map(Number);
  return new Date(anio, mes - 1, dia, h, m);
}
