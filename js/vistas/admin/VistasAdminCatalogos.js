/**
 * VistasAdminCatalogos.js
 * CRUD de Backstage para prendas, colecciones, clientes y contenido editorial.
 * Cada clase solo describe su configuración; la lógica común está en VistaCrud
 * y las reglas de integridad en CasaDeModas.
 */
import { VistaCrud } from "./VistaCrud.js";
import { el, mxn, insignia, normalizar } from "../../componentes/dom.js";
import {
  DIVISIONES, NOMBRE_DIVISION, CATEGORIAS, TEJIDOS, NOMBRES_COLOR, siluetasPorTipo, DISPONIBILIDADES,
  detallesPorTipo, TEMATICAS_XV, COLAS_NOVIA, ESCOTES_VESTIDO, LARGOS_GALA, CARACTERISTICAS_XV, TEMPORADAS,
  CATEGORIAS_TECNICA, CATEGORIAS_ARTICULO
} from "../../modelo/Catalogos.js";
import { FOTOS_GENERICAS } from "../../core/Fotos.js";
import { PAISES_LOCALES } from "../../servicios/PaisesService.js";

const activoInsignia = (activo) => insignia(activo ? "Activo" : "Inactivo", activo ? "exito" : "neutra");
const divisionOpciones = DIVISIONES.map((d) => [d, NOMBRE_DIVISION[d]]);
const imagenesGenericas = (division) => [...FOTOS_GENERICAS[division]];
/** Nombre corto de una imagen para las listas: «Foto Pexels 17559253» o el nombre del archivo. */
const etiquetaImagen = (ruta) => {
  const pexels = /pexels\.com\/photos\/(\d+)/.exec(ruta);
  return pexels ? `Foto Pexels ${pexels[1]}` : ruta.split("/").pop();
};
const esGenerica = (ruta) => Object.values(FOTOS_GENERICAS).flat().includes(ruta) || (ruta ?? "").includes("generica-");
/** Tipo con el que se configura una prenda (igual que Prenda.tipoConfigurable). */
const tipoDe = (division, categoria) => (division === "Gala" ? ({ "Cóctel": "Cóctel", Traje: "Traje" }[categoria] ?? "Gala") : division);

// ======================================================================
// Prendas
// ======================================================================

export class VistaAdminPrendas extends VistaCrud {
  config() {
    const casa = this.casa;
    return {
      titulo: "Diseños", singular: "diseño", clave: "admin-prendas",
      entradilla: "Alta, edición y desactivación de diseños.",
      registros: () => casa.prendas().sort((a, b) => a.id.localeCompare(b.id)),
      buscar: (p, t) => p.coincideCon(t),
      filtros: [
        { nombre: "division", etiqueta: "División", tipo: "select", opciones: [["", "Todas"], ...divisionOpciones] },
        { nombre: "estado", etiqueta: "Estado", tipo: "select", opciones: [["", "Todos"], ["activo", "Activos"], ["inactivo", "Inactivos"]] }
      ],
      cumple: (p, v) => (!v.division || p.division === v.division) && (!v.estado || (v.estado === "activo") === p.activo),
      columnas: [
        { etiqueta: "Código", valor: (p) => p.id },
        { etiqueta: "Nombre", valor: (p) => p.nombre },
        { etiqueta: "División", valor: (p) => p.nombreDivision },
        { etiqueta: "Colección", valor: (p) => casa.coleccion(p.coleccionId)?.nombre ?? p.coleccionId },
        { etiqueta: "Precio", valor: (p) => mxn(p.precioBase) },
        { etiqueta: "Estado", valor: (p) => activoInsignia(p.activo) }
      ],
      dependencias: ["division", "categoria"],
      alCambiarDependencia: (campo, v) => {
        const ajuste = { ...v };
        if (campo === "division") {
          ajuste.categoria = CATEGORIAS[v.division][0];
          ajuste.coleccionId = "";
          if (esGenerica(v.imagen1)) [ajuste.imagen1, ajuste.imagen2] = imagenesGenericas(v.division);
        }
        const tipo = tipoDe(ajuste.division, ajuste.categoria);
        if (!siluetasPorTipo(tipo).includes(ajuste.silueta)) ajuste.silueta = siluetasPorTipo(tipo)[0];
        const permitidos = detallesPorTipo(tipo);
        ajuste.complementosAdmitidos = (ajuste.complementosAdmitidos ?? []).filter((d) => permitidos.includes(d));
        ajuste.detallesIncluidos = (ajuste.detallesIncluidos ?? []).filter((d) => ajuste.complementosAdmitidos.includes(d));
        return ajuste;
      },
      valoresIniciales: (p) => {
        if (!p) {
          const [imagen1, imagen2] = imagenesGenericas("Gala");
          return {
            id: "", nombre: "", division: "Gala", categoria: "Gala", coleccionId: "", descripcion: "", inspiracion: "",
            material: "Satén", color: "Negro", silueta: "Línea A", precioBase: "", disponibilidad: "Sobre pedido", activo: true,
            complementosAdmitidos: detallesPorTipo("Gala"), detallesIncluidos: [], imagen1, imagen2,
            largo: "Largo", cola: "Sin cola", escote: "Corazón", tematica: TEMATICAS_XV[0], caracteristicas: []
          };
        }
        const j = p.toJSON();
        return { largo: "Largo", cola: "Sin cola", escote: "Corazón", tematica: TEMATICAS_XV[0], caracteristicas: [], ...j, imagen1: j.imagenes[0], imagen2: j.imagenes[1] };
      },
      campos: (v, esNuevo) => {
        const tipo = tipoDe(v.division, v.categoria);
        const colecciones = casa.colecciones({ division: v.division });
        const especificos = {
          Gala: [{ nombre: "largo", etiqueta: "Largo", tipo: "select", opciones: LARGOS_GALA }],
          Novia: [
            { nombre: "cola", etiqueta: "Tipo de cola", tipo: "select", opciones: COLAS_NOVIA },
            { nombre: "escote", etiqueta: "Escote", tipo: "select", opciones: ESCOTES_VESTIDO }
          ],
          XV: [
            { nombre: "tematica", etiqueta: "Temática", tipo: "select", opciones: TEMATICAS_XV },
            { nombre: "caracteristicas", etiqueta: "Características", tipo: "casillas", opciones: CARACTERISTICAS_XV }
          ]
        }[v.division];
        return [
          { nombre: "id", etiqueta: "Código", tipo: "texto", requerido: true, max: 20, soloLectura: !esNuevo, ayuda: esNuevo ? "Único e inmutable. Ej. HC-009, BR-009, XV-013." : "El código no se puede cambiar." },
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, max: 100 },
          { nombre: "division", etiqueta: "División", tipo: "select", opciones: divisionOpciones },
          { nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: CATEGORIAS[v.division] },
          { nombre: "coleccionId", etiqueta: "Colección", tipo: "select", requerido: true, vacio: "Elige una colección", opciones: colecciones.map((c) => [c.id, `${c.nombre}${c.activo ? "" : " (inactiva)"}`]), ayuda: "Solo aparecen colecciones de la misma división." },
          { nombre: "precioBase", etiqueta: "Precio base (MXN)", tipo: "numero", requerido: true, min: 1, paso: 100 },
          { nombre: "material", etiqueta: "Material", tipo: "select", opciones: TEJIDOS },
          { nombre: "color", etiqueta: "Color", tipo: "select", opciones: NOMBRES_COLOR },
          { nombre: "silueta", etiqueta: "Silueta", tipo: "select", opciones: siluetasPorTipo(tipo) },
          { nombre: "disponibilidad", etiqueta: "Disponibilidad", tipo: "select", opciones: DISPONIBILIDADES },
          ...especificos,
          { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", requerido: true, max: 1500, ancho: "completo" },
          { nombre: "inspiracion", etiqueta: "Inspiración", tipo: "area", requerido: true, max: 500, filas: 2, ancho: "completo" },
          { nombre: "complementosAdmitidos", etiqueta: "Complementos que admite", tipo: "casillas", opciones: detallesPorTipo(tipo) },
          { nombre: "detallesIncluidos", etiqueta: "Detalles incluidos en el precio", tipo: "casillas", opciones: detallesPorTipo(tipo), ayuda: "Deben estar también entre los complementos que admite." },
          { nombre: "imagen1", etiqueta: "Imagen 1 (ruta local o URL https)", tipo: "texto", requerido: true, max: 300, ancho: "completo" },
          { nombre: "imagen2", etiqueta: "Imagen 2 (ruta local o URL https)", tipo: "texto", requerido: true, max: 300, ancho: "completo" },
          { nombre: "activo", etiqueta: "Activo (visible en el catálogo)", tipo: "casilla" }
        ];
      },
      guardar: (c, d, esNuevo) => {
        const { imagen1, imagen2, ...resto } = d;
        const datos = { ...resto, precioBase: d.precioBase, imagenes: [imagen1, imagen2] };
        if (d.division !== "Gala") delete datos.largo;
        if (d.division !== "Novia") { delete datos.cola; delete datos.escote; }
        if (d.division !== "XV") { delete datos.tematica; delete datos.caracteristicas; }
        return c.guardarPrenda(datos, { esNueva: esNuevo });
      },
      eliminar: (c, p) => c.eliminarPrenda(p.id),
      estaActivo: (p) => p.activo,
      cambiarActivo: (c, p, activo) => c.cambiarActivoPrenda(p.id, activo),
      acciones: (p) => (p.activo ? [el("button", { clase: "boton boton--chico boton--texto", texto: "Ver ficha", attrs: { type: "button", "aria-label": `Ver ficha pública de ${p.nombre}` }, on: { click: () => this.ctx.irAPublico("prenda", { id: p.id }) } })] : [])
    };
  }
}

// ======================================================================
// Colecciones
// ======================================================================

export class VistaAdminColecciones extends VistaCrud {
  config() {
    const casa = this.casa;
    const imagenes = [...new Set(casa.colecciones().map((c) => c.imagen))];
    return {
      titulo: "Colecciones", singular: "colección", clave: "admin-colecciones",
      entradilla: "Alta, edición y desactivación de colecciones.",
      registros: () => casa.colecciones().sort((a, b) => a.id.localeCompare(b.id)),
      buscar: (c, t) => normalizar(`${c.nombre} ${c.id}`).includes(normalizar(t)),
      filtros: [{ nombre: "division", etiqueta: "División", tipo: "select", opciones: [["", "Todas"], ...divisionOpciones] }],
      cumple: (c, v) => !v.division || c.division === v.division,
      columnas: [
        { etiqueta: "Id", valor: (c) => c.id },
        { etiqueta: "Nombre", valor: (c) => c.nombre },
        { etiqueta: "División", valor: (c) => NOMBRE_DIVISION[c.division] },
        { etiqueta: "Temporada", valor: (c) => `${c.temporada} ${c.anio}` },
        { etiqueta: "Prendas activas", valor: (c) => String(casa.prendasDeColeccion(c.id).length) },
        { etiqueta: "Estado", valor: (c) => activoInsignia(c.activo) }
      ],
      valoresIniciales: (c) => (c ? c.toJSON() : { nombre: "", division: "Gala", temporada: TEMPORADAS[0], anio: new Date().getFullYear(), inspiracion: "", descripcion: "", imagen: imagenes[0] ?? "", activo: true }),
      campos: (v, esNuevo) => [
        ...(esNuevo ? [] : [{ nombre: "id", etiqueta: "Identificador", tipo: "texto", soloLectura: true }]),
        { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, max: 100 },
        { nombre: "division", etiqueta: "División", tipo: "select", opciones: divisionOpciones },
        { nombre: "temporada", etiqueta: "Temporada", tipo: "select", opciones: TEMPORADAS },
        { nombre: "anio", etiqueta: "Año", tipo: "numero", requerido: true, min: 1900, paso: 1 },
        { nombre: "imagen", etiqueta: "Imagen", tipo: "select", opciones: imagenes.map((i) => [i, etiquetaImagen(i)]) },
        { nombre: "inspiracion", etiqueta: "Inspiración", tipo: "area", requerido: true, max: 500, filas: 2, ancho: "completo" },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", requerido: true, max: 1500, ancho: "completo" },
        { nombre: "activo", etiqueta: "Activa", tipo: "casilla" }
      ],
      guardar: (c, d, esNuevo) => c.guardarColeccion(d, { esNueva: esNuevo }),
      eliminar: (c, col) => c.eliminarColeccion(col.id),
      estaActivo: (col) => col.activo,
      cambiarActivo: (c, col, activo) => c.cambiarActivoColeccion(col.id, activo)
    };
  }
}

// ======================================================================
// Clientes
// ======================================================================

export class VistaAdminClientes extends VistaCrud {
  config() {
    const casa = this.casa;
    return {
      titulo: "Clientes", singular: "cliente", clave: "admin-clientes",
      entradilla: "Clientes ficticios, mayores de edad.",
      registros: () => casa.clientes(),
      buscar: (c, t) => normalizar(`${c.nombre} ${c.correo} ${c.id}`).includes(normalizar(t)),
      columnas: [
        { etiqueta: "Id", valor: (c) => c.id },
        { etiqueta: "Nombre", valor: (c) => c.nombre },
        { etiqueta: "Correo", valor: (c) => c.correo },
        { etiqueta: "Teléfono", valor: (c) => c.telefono || "Sin teléfono" },
        { etiqueta: "Historial", valor: (c) => `${casa.citas({ clienteId: c.id }).length} citas, ${casa.cotizaciones({ clienteId: c.id }).length} cotizaciones, ${casa.encargos({ clienteId: c.id }).length} encargos` }
      ],
      valoresIniciales: (c) => (c ? c.toJSON() : { nombre: "", correo: "", telefono: "", pais: "MX" }),
      campos: (v, esNuevo) => [
        ...(esNuevo ? [] : [{ nombre: "id", etiqueta: "Identificador", tipo: "texto", soloLectura: true }]),
        { nombre: "nombre", etiqueta: "Nombre completo", tipo: "texto", requerido: true, max: 100 },
        { nombre: "correo", etiqueta: "Correo", tipo: "correo", requerido: true, max: 120 },
        { nombre: "telefono", etiqueta: "Teléfono (opcional)", tipo: "tel", max: 20 },
        { nombre: "pais", etiqueta: "País", tipo: "select", opciones: [["", "Sin indicar"], ...PAISES_LOCALES.map((p) => [p.codigo, p.nombre]), ...(v.pais && !PAISES_LOCALES.some((p) => p.codigo === v.pais) ? [[v.pais, v.pais]] : [])] }
      ],
      guardar: (c, d, esNuevo) => c.guardarCliente(d, { esNuevo }),
      eliminar: (c, cli) => c.eliminarCliente(cli.id)
    };
  }
}

// ======================================================================
// Contenido editorial
// ======================================================================

const opcionesPrendas = (casa) => casa.prendas().sort((a, b) => a.id.localeCompare(b.id)).map((p) => [p.id, `${p.id} ${p.nombre}${p.activo ? "" : " (inactiva)"}`]);

export class VistaAdminTecnicas extends VistaCrud {
  config() {
    const casa = this.casa;
    const imagenes = [...new Set(casa.tecnicas().map((t) => t.imagen))];
    return {
      titulo: "Técnicas (Savoir-Faire)", singular: "técnica", clave: "admin-tecnicas",
      entradilla: "Técnicas relacionadas con los diseños.",
      registros: () => casa.tecnicas(),
      buscar: (t, termino) => t.coincideCon(termino),
      columnas: [
        { etiqueta: "Id", valor: (t) => t.id },
        { etiqueta: "Título", valor: (t) => t.titulo },
        { etiqueta: "Categoría", valor: (t) => t.categoria },
        { etiqueta: "Diseños", valor: (t) => t.prendasRelacionadas().join(", ") }
      ],
      valoresIniciales: (t) => (t ? t.toJSON() : { titulo: "", categoria: CATEGORIAS_TECNICA[0], descripcion: "", imagen: imagenes[0] ?? "", etapas: [], prendas: [] }),
      campos: (v, esNuevo) => [
        ...(esNuevo ? [] : [{ nombre: "id", etiqueta: "Identificador", tipo: "texto", soloLectura: true }]),
        { nombre: "titulo", etiqueta: "Título", tipo: "texto", requerido: true, max: 100 },
        { nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: CATEGORIAS_TECNICA },
        { nombre: "imagen", etiqueta: "Imagen", tipo: "select", opciones: imagenes.map((i) => [i, etiquetaImagen(i)]) },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", requerido: true, max: 1500, ancho: "completo" },
        { nombre: "etapas", etiqueta: "Etapas del proceso (una por línea, mínimo dos)", tipo: "lista", requerido: true, ancho: "completo" },
        { nombre: "prendas", etiqueta: "Diseños relacionados", tipo: "multiple", requerido: true, opciones: opcionesPrendas(casa), ayuda: "Mantén presionada Ctrl (o Cmd) para elegir varios." }
      ],
      guardar: (c, d, esNuevo) => c.guardarTecnica(d, { esNuevo }),
      eliminar: (c, t) => c.eliminarContenido("tecnica", t.id)
    };
  }
}

export class VistaAdminEventos extends VistaCrud {
  config() {
    const casa = this.casa;
    return {
      titulo: "Eventos (Runway)", singular: "evento", clave: "admin-eventos",
      entradilla: "Desfiles y el orden de salida de sus diseños.",
      registros: () => casa.eventos().sort((a, b) => a.fecha.localeCompare(b.fecha)),
      buscar: (e, t) => e.coincideCon(t),
      columnas: [
        { etiqueta: "Id", valor: (e) => e.id },
        { etiqueta: "Título", valor: (e) => e.titulo },
        { etiqueta: "Fecha", valor: (e) => e.fecha },
        { etiqueta: "Estado", valor: (e) => insignia(e.estado(), e.estado() === "Próximo" ? "exito" : "neutra") },
        { etiqueta: "Lugar", valor: (e) => e.lugar }
      ],
      valoresIniciales: (e) => (e ? e.toJSON() : { titulo: "", fecha: "", lugar: "", coleccionId: casa.colecciones()[0]?.id ?? "", division: "Gala", descripcion: "", imagenes: [], prendas: [] }),
      campos: (v, esNuevo) => [
        ...(esNuevo ? [] : [{ nombre: "id", etiqueta: "Identificador", tipo: "texto", soloLectura: true }]),
        { nombre: "titulo", etiqueta: "Título", tipo: "texto", requerido: true, max: 100 },
        { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
        { nombre: "lugar", etiqueta: "Lugar", tipo: "texto", requerido: true, max: 120 },
        { nombre: "division", etiqueta: "División", tipo: "select", opciones: divisionOpciones },
        { nombre: "coleccionId", etiqueta: "Colección", tipo: "select", opciones: casa.colecciones().map((c) => [c.id, c.nombre]) },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", requerido: true, max: 1500, ancho: "completo" },
        { nombre: "imagenes", etiqueta: "Imágenes de la galería (una ruta por línea, mínimo dos)", tipo: "lista", requerido: true, ancho: "completo" },
        { nombre: "prendas", etiqueta: "Diseños del desfile", tipo: "multiple", requerido: true, opciones: opcionesPrendas(casa) }
      ],
      guardar: (c, d, esNuevo) => c.guardarEvento(d, { esNuevo }),
      eliminar: (c, e) => c.eliminarContenido("evento", e.id)
    };
  }
}

export class VistaAdminArticulos extends VistaCrud {
  config() {
    const casa = this.casa;
    const imagenes = [...new Set(casa.articulos().map((a) => a.imagen))];
    return {
      titulo: "Artículos (Fashion Journal)", singular: "artículo", clave: "admin-articulos",
      entradilla: "Artículos de la revista.",
      registros: () => casa.articulos().sort((a, b) => b.fecha.localeCompare(a.fecha)),
      buscar: (a, t) => a.coincideCon(t),
      filtros: [{ nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: [["", "Todas"], ...CATEGORIAS_ARTICULO.map((c) => [c, c])] }],
      cumple: (a, v) => !v.categoria || a.categoria === v.categoria,
      columnas: [
        { etiqueta: "Id", valor: (a) => a.id },
        { etiqueta: "Título", valor: (a) => a.titulo },
        { etiqueta: "Categoría", valor: (a) => a.categoria },
        { etiqueta: "Fecha", valor: (a) => a.fecha },
        { etiqueta: "Autor", valor: (a) => a.autor }
      ],
      valoresIniciales: (a) => (a ? a.toJSON() : { titulo: "", autor: "", fecha: "", categoria: CATEGORIAS_ARTICULO[0], resumen: "", cuerpo: "", imagen: imagenes[0] ?? "", fuente: "", prendas: [] }),
      campos: (v, esNuevo) => [
        ...(esNuevo ? [] : [{ nombre: "id", etiqueta: "Identificador", tipo: "texto", soloLectura: true }]),
        { nombre: "titulo", etiqueta: "Título", tipo: "texto", requerido: true, max: 100 },
        { nombre: "autor", etiqueta: "Autor", tipo: "texto", requerido: true, max: 100 },
        { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
        { nombre: "categoria", etiqueta: "Categoría", tipo: "select", opciones: CATEGORIAS_ARTICULO },
        { nombre: "imagen", etiqueta: "Imagen", tipo: "select", opciones: imagenes.map((i) => [i, etiquetaImagen(i)]) },
        { nombre: "fuente", etiqueta: "Fuente (opcional, https://…)", tipo: "texto", max: 300 },
        { nombre: "resumen", etiqueta: "Resumen", tipo: "area", requerido: true, max: 300, filas: 2, ancho: "completo" },
        { nombre: "cuerpo", etiqueta: "Cuerpo (deja una línea en blanco entre párrafos)", tipo: "area", requerido: true, max: 6000, filas: 10, ancho: "completo" },
        { nombre: "prendas", etiqueta: "Diseños relacionados (opcional)", tipo: "multiple", opciones: opcionesPrendas(casa) }
      ],
      guardar: (c, d, esNuevo) => c.guardarArticulo(d, { esNuevo }),
      eliminar: (c, a) => c.eliminarContenido("articulo", a.id)
    };
  }
}
