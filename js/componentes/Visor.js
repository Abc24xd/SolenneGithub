/**
 * Visor.js
 * Visor de imágenes a pantalla completa (lightbox): flechas o botones para
 * cambiar de foto, clic o tecla Z para acercar y alejar, Escape para cerrar.
 * Al acercar, la parte ampliada sigue al cursor o al dedo.
 */
import { el } from "./dom.js";

export function abrirVisor(imagenes, inicio = 0, etiqueta = "Visor de imágenes") {
  let indice = inicio;
  let acercado = false;
  const origen = document.activeElement;
  const img = el("img", { clase: "visor__imagen", attrs: { alt: "", draggable: "false" } });
  const marco = el("div", { clase: "visor__marco" }, img);
  const contador = el("p", { clase: "visor__contador", attrs: { "aria-live": "polite" } });
  const anterior = el("button", { clase: "visor__boton", attrs: { type: "button", "aria-label": "Imagen anterior" }, texto: "‹", on: { click: () => ir(-1) } });
  const siguiente = el("button", { clase: "visor__boton", attrs: { type: "button", "aria-label": "Imagen siguiente" }, texto: "›", on: { click: () => ir(1) } });
  const zoom = el("button", { clase: "boton boton--secundario", attrs: { type: "button", "aria-pressed": "false" }, texto: "Acercar", on: { click: () => alternarZoom() } });
  const cerrar = el("button", { clase: "boton boton--primario", attrs: { type: "button" }, texto: "Cerrar", on: { click: () => dialogo.close() } });
  const dialogo = el("dialog", { clase: "visor", attrs: { "aria-label": etiqueta } },
    el("div", { clase: "visor__barra" }, contador, el("div", { clase: "fila-botones" }, zoom, cerrar)),
    el("div", { clase: "visor__escena" }, anterior, marco, siguiente));

  function pintar() {
    const actual = imagenes[indice];
    img.src = actual.src;
    img.alt = actual.alt;
    contador.textContent = `Imagen ${indice + 1} de ${imagenes.length}`;
    anterior.disabled = indice === 0;
    siguiente.disabled = indice === imagenes.length - 1;
    anterior.hidden = siguiente.hidden = imagenes.length < 2;
    alternarZoom(false);
  }
  function ir(paso) {
    const nuevo = indice + paso;
    if (nuevo < 0 || nuevo >= imagenes.length) return;
    indice = nuevo;
    pintar();
  }
  function alternarZoom(valor = !acercado) {
    acercado = valor;
    marco.classList.toggle("visor__marco--acercado", acercado);
    zoom.setAttribute("aria-pressed", String(acercado));
    zoom.textContent = acercado ? "Alejar" : "Acercar";
    if (!acercado) img.style.transformOrigin = "center";
  }
  function seguir(e) {
    if (!acercado) return;
    const r = marco.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    img.style.transformOrigin = `${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`;
  }

  marco.addEventListener("click", (e) => { alternarZoom(); seguir(e); });
  marco.addEventListener("pointermove", seguir);
  dialogo.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") ir(-1);
    else if (e.key === "ArrowRight") ir(1);
    else if (e.key.toLowerCase() === "z") alternarZoom();
  });
  dialogo.addEventListener("close", () => {
    dialogo.remove();
    if (origen && document.contains(origen)) origen.focus();
  });
  document.body.append(dialogo);
  dialogo.showModal();
  pintar();
  cerrar.focus();
}
