/**
 * ClienteHttp.js
 * fetch con tiempo límite, cancelación y errores clasificados.
 * Lo comparten MonedaService y PaisesService.
 */

export class ErrorServicio extends Error {
  #tipo;

  /** tipo: "red", "tiempo", "http", "json", "datos", "cancelado" */
  constructor(tipo, mensaje) {
    super(mensaje);
    this.name = "ErrorServicio";
    this.#tipo = tipo;
  }

  get tipo() { return this.#tipo; }
}

/**
 * Simulación controlada de fallos para pruebas y para la defensa técnica.
 * modo: "normal" | "red" | "http" | "invalida". Solo vive en memoria.
 */
export const simulacionApi = { modo: "normal" };

/**
 * Pide JSON a una URL. Cancela a los `limiteMs` milisegundos o cuando se
 * aborta la señal externa (por ejemplo, al salir de la vista).
 */
export async function obtenerJSON(url, { limiteMs = 15000, senal = null } = {}) {
  const controlador = new AbortController();
  let porTiempo = false;
  const temporizador = setTimeout(() => {
    porTiempo = true;
    controlador.abort();
  }, limiteMs);
  const alAbortar = () => controlador.abort();
  senal?.addEventListener("abort", alAbortar, { once: true });

  try {
    if (simulacionApi.modo === "red") throw new ErrorServicio("red", "Sin conexión (simulación de prueba activa).");
    if (simulacionApi.modo === "http") throw new ErrorServicio("http", "El servicio respondió con el código HTTP 503 (simulación de prueba activa).");
    if (simulacionApi.modo === "invalida") return { mensaje: "respuesta incompleta de prueba" };
    let respuesta;
    try {
      respuesta = await fetch(url, { signal: controlador.signal, headers: { Accept: "application/json" } });
    } catch (error) {
      if (porTiempo) throw new ErrorServicio("tiempo", "El servicio tardó más de 15 segundos en responder.");
      if (senal?.aborted) throw new ErrorServicio("cancelado", "La consulta se canceló.");
      throw new ErrorServicio("red", "No hay conexión con el servicio (red o CORS).");
    }
    if (!respuesta.ok) {
      throw new ErrorServicio("http", `El servicio respondió con el código HTTP ${respuesta.status}.`);
    }
    try {
      return await respuesta.json();
    } catch (error) {
      if (porTiempo) throw new ErrorServicio("tiempo", "El servicio tardó más de 15 segundos en responder.");
      throw new ErrorServicio("json", "La respuesta del servicio no es JSON válido.");
    }
  } finally {
    clearTimeout(temporizador);
    senal?.removeEventListener("abort", alAbortar);
  }
}
