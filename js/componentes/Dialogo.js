/**
 * Dialogo.js
 * Ventanas modales accesibles con <dialog>: foco inicial dentro, Escape
 * para cerrar, fondo inerte y devolución del foco al control que la abrió.
 * Devuelven promesas para usarlas con await.
 */
import { el } from "./dom.js";

export class Dialogo {
  /**
   * Muestra un diálogo con varias opciones.
   * @returns {Promise<string|null>} valor elegido o null si se cerró con Escape.
   */
  static elegir({ titulo, mensaje, opciones }) {
    return new Promise((resolver) => {
      const origen = document.activeElement;
      const idTitulo = `dlg-${Math.random().toString(36).slice(2, 8)}`;
      const dialogo = el("dialog", { clase: "dialogo", attrs: { "aria-labelledby": idTitulo } });
      const botones = opciones.map((op) => el("button", {
        clase: `boton ${op.estilo ?? "boton--secundario"}`,
        texto: op.texto,
        attrs: { type: "button", value: op.valor }
      }));
      dialogo.append(
        el("h2", { clase: "dialogo__titulo", texto: titulo, attrs: { id: idTitulo } }),
        ...(Array.isArray(mensaje) ? mensaje : [mensaje]).filter(Boolean).map((m) => el("p", { clase: "dialogo__mensaje", texto: m })),
        el("div", { clase: "dialogo__acciones" }, ...botones)
      );

      let elegido = null;
      botones.forEach((b) => b.addEventListener("click", () => { elegido = b.value; dialogo.close(); }));
      dialogo.addEventListener("close", () => {
        dialogo.remove();
        if (origen && typeof origen.focus === "function" && document.contains(origen)) origen.focus();
        resolver(elegido);
      });
      document.body.append(dialogo);
      dialogo.showModal();
      // Foco en la opción más segura (la última suele ser Cancelar)
      const seguro = botones.find((b, i) => opciones[i].seguro) ?? botones[botones.length - 1];
      seguro.focus();
    });
  }

  /** Confirmación sí/no. */
  static async confirmar({ titulo, mensaje, aceptar = "Aceptar", cancelar = "Cancelar", peligro = false }) {
    const valor = await Dialogo.elegir({
      titulo,
      mensaje,
      opciones: [
        { valor: "si", texto: aceptar, estilo: peligro ? "boton--peligro" : "boton--primario" },
        { valor: "no", texto: cancelar, estilo: "boton--secundario", seguro: true }
      ]
    });
    return valor === "si";
  }

  /** Aviso con un solo botón. */
  static async informar({ titulo, mensaje, aceptar = "Entendido" }) {
    await Dialogo.elegir({ titulo, mensaje, opciones: [{ valor: "ok", texto: aceptar, estilo: "boton--primario", seguro: true }] });
  }
}
