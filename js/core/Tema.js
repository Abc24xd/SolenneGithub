/**
 * Tema.js
 * Tema claro u oscuro. La primera vez se respeta la preferencia del sistema
 * (prefers-color-scheme); si la persona elige uno con el botón, se guarda en
 * localStorage con una clave propia, separada de los datos de la casa.
 * El atributo data-tema se aplica en <html> desde un script en <head>, para
 * que la página no parpadee en blanco al abrirse en modo oscuro.
 */
const CLAVE = "solenne-tema";
const sistemaOscuro = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

function leerGuardado() {
  try { return localStorage.getItem(CLAVE); } catch { return null; }
}

export const Tema = {
  /** "claro" u "oscuro" */
  get actual() { return document.documentElement.dataset.tema === "oscuro" ? "oscuro" : "claro"; },

  aplicar(tema) {
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema === "oscuro" ? "#12110e" : "#f8f5ed");
  },

  /** Cambia de tema, lo guarda y devuelve el nuevo. */
  alternar() {
    const nuevo = this.actual === "oscuro" ? "claro" : "oscuro";
    this.aplicar(nuevo);
    try { localStorage.setItem(CLAVE, nuevo); } catch { /* sin almacenamiento: dura solo esta visita */ }
    return nuevo;
  },

  /** Si la persona nunca eligió, sigue los cambios del sistema. */
  seguirSistema() {
    window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
      if (!leerGuardado()) this.aplicar(sistemaOscuro() ? "oscuro" : "claro");
    });
  },

  inicial() { return leerGuardado() ?? (sistemaOscuro() ? "oscuro" : "claro"); }
};
