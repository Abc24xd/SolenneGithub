/**
 * Tarifario.js
 * Tarifario académico ficticio (sección 16 de la especificación).
 * Total = base + suplemento de tejido + suma de extras únicos + confección.
 * Desde una prenda: se usa su precio base y no se cobra de nuevo el tejido
 * ni los detalles que ya incluye. Retirar algo incluido no descuenta nada.
 */

export const TARIFAS = Object.freeze({
  base: Object.freeze({ Gala: 18000, Novia: 35000, XV: 18000, "Cóctel": 12000, Traje: 16000 }),
  tejido: Object.freeze({ "Satén": 2500, Organza: 3500, Seda: 4500, "Tul bordado": 4500, Encaje: 6500 }),
  detalle: Object.freeze({ Bordado: 8500, Cristales: 4500, Capa: 2800, Sobrefalda: 5000, Tiara: 1800, Velo: 2000 }),
  confeccion: Object.freeze({ "Estándar": 0, "A medida": 5000 })
});

const redondear = (valor) => Math.round(valor * 100) / 100;

export class Tarifario {
  /**
   * @param {object} config  Configuracion o su JSON.
   * @param {object|null} prenda  Prenda de origen (si se partió de una).
   * @returns {{lineas: Array<{concepto:string, detalle:string, importe:number, incluido:boolean}>, total:number}}
   */
  static calcular(config, prenda = null) {
    const lineas = [];
    if (prenda) {
      lineas.push({ concepto: "Precio base", detalle: `${prenda.nombre} (${prenda.id})`, importe: prenda.precioBase, incluido: false });
    } else if (config.tipo) {
      lineas.push({ concepto: "Precio base", detalle: `${config.tipo} desde cero`, importe: TARIFAS.base[config.tipo], incluido: false });
    }

    if (config.tejido) {
      const incluido = Boolean(prenda) && prenda.material === config.tejido;
      lineas.push({
        concepto: "Tejido",
        detalle: incluido ? `${config.tejido} (incluido en el diseño)` : config.tejido,
        importe: incluido ? 0 : TARIFAS.tejido[config.tejido],
        incluido
      });
    }

    [...new Set(config.detalles ?? [])].forEach((detalle) => {
      const incluido = Boolean(prenda) && prenda.detallesIncluidos.includes(detalle);
      lineas.push({
        concepto: "Detalle",
        detalle: incluido ? `${detalle} (incluido en el diseño)` : detalle,
        importe: incluido ? 0 : TARIFAS.detalle[detalle],
        incluido
      });
    });

    if (config.confeccion) {
      lineas.push({ concepto: "Confección", detalle: config.confeccion, importe: TARIFAS.confeccion[config.confeccion], incluido: false });
    }

    const total = redondear(lineas.reduce((suma, linea) => suma + linea.importe, 0));
    return { lineas, total };
  }
}
