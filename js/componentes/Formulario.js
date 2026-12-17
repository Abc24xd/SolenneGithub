/**
 * Formulario.js
 * Construye campos con etiqueta, ayuda y mensaje de error asociado
 * (aria-describedby). Lee los valores con su tipo y muestra los errores
 * junto al campo que falló. Lo usan Salón Privado y Backstage.
 */
import { el } from "./dom.js";

let secuencia = 0;

export class Formulario {
  #definiciones;
  #valores;
  #controles = new Map();
  #errores = new Map();
  #prefijo;
  #alCambiar;

  /**
   * @param {Array<object>} definiciones {nombre, etiqueta, tipo, opciones, requerido, ayuda, max, soloLectura, min, paso, filas}
   * @param {object} valores
   * @param {(nombre: string, valores: object) => void} alCambiar
   */
  constructor(definiciones, valores = {}, alCambiar = null) {
    this.#definiciones = definiciones;
    this.#valores = { ...valores };
    this.#alCambiar = alCambiar;
    secuencia += 1;
    this.#prefijo = `frm${secuencia}`;
  }

  render() {
    const contenedor = el("div", { clase: "formulario__campos" });
    this.#definiciones.forEach((def) => contenedor.append(this.#campo(def)));
    return contenedor;
  }

  #campo(def) {
    const id = `${this.#prefijo}-${def.nombre}`;
    const idError = `${id}-error`;
    const idAyuda = `${id}-ayuda`;
    const valor = this.#valores[def.nombre];
    const describe = [def.ayuda ? idAyuda : "", idError].filter(Boolean).join(" ");
    let control;
    let etiquetaComoLeyenda = false;

    switch (def.tipo) {
      case "select":
        control = el("select", { attrs: { id, name: def.nombre, required: def.requerido, disabled: def.soloLectura, "aria-describedby": describe } },
          ...(def.vacio !== undefined ? [el("option", { texto: def.vacio, attrs: { value: "" } })] : []),
          ...def.opciones.map((op) => {
            const [v, t] = Array.isArray(op) ? op : [op, op];
            return el("option", { texto: t, attrs: { value: v, selected: String(valor ?? "") === String(v) } });
          }));
        break;
      case "multiple":
        control = el("select", { attrs: { id, name: def.nombre, multiple: true, size: def.filas ?? 6, "aria-describedby": describe } },
          ...def.opciones.map((op) => {
            const [v, t] = Array.isArray(op) ? op : [op, op];
            return el("option", { texto: t, attrs: { value: v, selected: (valor ?? []).includes(v) } });
          }));
        break;
      case "area":
        control = el("textarea", { texto: valor ?? "", attrs: { id, name: def.nombre, rows: def.filas ?? 4, maxlength: def.max ?? false, required: def.requerido, "aria-describedby": describe } });
        break;
      case "lista":
        control = el("textarea", { texto: (valor ?? []).join("\n"), attrs: { id, name: def.nombre, rows: def.filas ?? 4, "aria-describedby": describe } });
        break;
      case "casilla":
        control = el("input", { attrs: { id, name: def.nombre, type: "checkbox", checked: Boolean(valor), "aria-describedby": describe } });
        break;
      case "casillas":
        etiquetaComoLeyenda = true;
        control = el("div", { clase: "casillas", attrs: { id, role: "group", "aria-describedby": describe } },
          ...def.opciones.map((op) => {
            const [v, t] = Array.isArray(op) ? op : [op, op];
            return el("label", { clase: "casilla" },
              el("input", { attrs: { type: "checkbox", name: def.nombre, value: v, checked: (valor ?? []).includes(v) } }), ` ${t}`);
          }));
        break;
      default: {
        const tipos = { texto: "text", correo: "email", tel: "tel", numero: "number", fecha: "date" };
        control = el("input", {
          attrs: {
            id, name: def.nombre, type: tipos[def.tipo] ?? "text", value: valor ?? "", required: def.requerido,
            maxlength: def.max ?? false, min: def.min ?? false, max: def.maxValor ?? false, step: def.paso ?? false,
            readonly: def.soloLectura, autocomplete: def.autocompletar ?? false, inputmode: def.tipo === "numero" ? "decimal" : false,
            "aria-describedby": describe
          }
        });
      }
    }

    const evento = ["select", "casilla", "casillas", "fecha", "multiple"].includes(def.tipo) ? "change" : "input";
    control.addEventListener(evento, () => {
      this.#valores[def.nombre] = this.#leer(def);
      this.#limpiarError(def.nombre);
      this.#alCambiar?.(def.nombre, this.valores());
    });
    this.#controles.set(def.nombre, control);

    const error = el("p", { clase: "campo__error", attrs: { id: idError, "aria-live": "polite" } });
    this.#errores.set(def.nombre, error);
    const ayuda = def.ayuda ? el("p", { clase: "campo__ayuda", texto: def.ayuda, attrs: { id: idAyuda } }) : null;
    const obligatorio = def.requerido ? el("span", { clase: "campo__obligatorio", texto: " (obligatorio)" }) : null;

    if (def.tipo === "casilla") {
      return el("div", { clase: "campo campo--casilla", dataset: { campo: def.nombre } },
        el("label", { attrs: { for: id } }, control, ` ${def.etiqueta}`), ayuda, error);
    }
    const etiqueta = etiquetaComoLeyenda
      ? el("p", { clase: "campo__etiqueta", texto: def.etiqueta, attrs: { id: `${id}-leyenda` } })
      : el("label", { attrs: { for: id } }, def.etiqueta, obligatorio);
    if (etiquetaComoLeyenda) control.setAttribute("aria-labelledby", `${id}-leyenda`);
    return el("div", { clase: `campo${def.ancho ? ` campo--${def.ancho}` : ""}`, dataset: { campo: def.nombre } }, etiqueta, control, ayuda, error);
  }

  #leer(def) {
    const control = this.#controles.get(def.nombre);
    switch (def.tipo) {
      case "numero": return control.value === "" ? "" : Number(control.value);
      case "casilla": return control.checked;
      case "casillas": return [...control.querySelectorAll("input:checked")].map((i) => i.value);
      case "multiple": return [...control.selectedOptions].map((o) => o.value);
      case "lista": return control.value.split("\n").map((l) => l.trim()).filter(Boolean);
      default: return control.value;
    }
  }

  /** Valores actuales con su tipo. */
  valores() {
    const resultado = { ...this.#valores };
    this.#definiciones.forEach((def) => {
      if (this.#controles.has(def.nombre)) resultado[def.nombre] = this.#leer(def);
    });
    return resultado;
  }

  control(nombre) { return this.#controles.get(nombre) ?? null; }

  #limpiarError(nombre) {
    const error = this.#errores.get(nombre);
    if (error) error.textContent = "";
    this.#controles.get(nombre)?.removeAttribute("aria-invalid");
  }

  limpiarErrores() { [...this.#errores.keys()].forEach((n) => this.#limpiarError(n)); }

  /** Muestra el error junto al campo; si no existe ese campo, devuelve false. */
  mostrarError(nombre, mensaje) {
    const error = this.#errores.get(nombre);
    const control = this.#controles.get(nombre);
    if (!error || !control) return false;
    error.textContent = mensaje;
    control.setAttribute("aria-invalid", "true");
    (control.matches("div") ? control.querySelector("input") : control)?.focus();
    return true;
  }

  /** Revisa los campos obligatorios vacíos antes de llamar al modelo. */
  validarObligatorios() {
    this.limpiarErrores();
    const faltante = this.#definiciones.find((def) => {
      if (!def.requerido) return false;
      const v = this.#leer(def);
      return v === "" || v === null || (Array.isArray(v) && v.length === 0);
    });
    if (faltante) {
      this.mostrarError(faltante.nombre, `${faltante.etiqueta} es obligatorio.`);
      return false;
    }
    return true;
  }
}
