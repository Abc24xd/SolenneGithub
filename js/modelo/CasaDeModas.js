/**
 * CasaDeModas.js
 * Raíz del modelo. Guarda todos los registros en colecciones privadas (Map)
 * y concentra las reglas que relacionan entidades: referencias, unicidad,
 * horarios ocupados, un encargo por cotización, etc.
 *
 * Regla de oro: cada operación valida TODO antes de modificar algo. Si algo
 * falla se lanza ErrorValidacion y el estado queda exactamente igual.
 * Las consultas devuelven arreglos nuevos (copias superficiales), nunca los
 * Map internos.
 */
import { ErrorValidacion, hoyISO, aFechaLocal, fechaISO } from "./Validacion.js";
import { Prenda } from "./Prenda.js";
import { Coleccion } from "./Coleccion.js";
import { Cliente } from "./Cliente.js";
import { Cita } from "./Cita.js";
import { Cotizacion } from "./Cotizacion.js";
import { Encargo } from "./Encargo.js";
import { Configuracion } from "./Configuracion.js";
import { Tecnica, Evento, Articulo } from "./ContenidoEditorial.js";
import { Tarifario } from "./Tarifario.js";

const ENTIDADES = ["prendas", "colecciones", "clientes", "citas", "cotizaciones", "encargos", "tecnicas", "eventos", "articulos"];

const FABRICAS = {
  prendas: (d) => Prenda.desdeJSON(d),
  colecciones: (d) => new Coleccion(d),
  clientes: (d) => new Cliente(d),
  citas: (d) => new Cita(d),
  cotizaciones: (d) => new Cotizacion(d),
  encargos: (d) => new Encargo(d),
  tecnicas: (d) => new Tecnica(d),
  eventos: (d) => new Evento(d),
  articulos: (d) => new Articulo(d)
};

const NOMBRE_ENTIDAD = {
  prendas: "prenda", colecciones: "colección", clientes: "cliente", citas: "cita",
  cotizaciones: "cotización", encargos: "encargo", tecnicas: "técnica", eventos: "evento", articulos: "artículo"
};

export class CasaDeModas {
  #prendas = new Map();
  #colecciones = new Map();
  #clientes = new Map();
  #citas = new Map();
  #cotizaciones = new Map();
  #encargos = new Map();
  #tecnicas = new Map();
  #eventos = new Map();
  #articulos = new Map();
  #favoritos = new Map(); // clienteId → arreglo de prendaId sin duplicados

  // ======================================================================
  // Construcción y serialización
  // ======================================================================

  /**
   * Reconstruye la casa desde JSON (semillas, localStorage o respaldo
   * importado). Valida estructura, cada registro y las referencias.
   */
  static desdeJSON(json) {
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      throw new ErrorValidacion("datos", "El archivo no contiene un objeto de datos.");
    }
    const casa = new CasaDeModas();
    const mapas = casa.#mapas();
    ENTIDADES.forEach((entidad) => {
      const lista = json[entidad];
      if (!Array.isArray(lista)) {
        throw new ErrorValidacion(entidad, `Falta la lista «${entidad}» o no es un arreglo.`);
      }
      lista.forEach((registro, indice) => {
        let instancia;
        try {
          instancia = FABRICAS[entidad](registro);
        } catch (error) {
          const id = registro?.id ?? `posición ${indice + 1}`;
          throw new ErrorValidacion(entidad, `${NOMBRE_ENTIDAD[entidad]} ${id}: ${error.message}`);
        }
        if (mapas[entidad].has(instancia.id)) {
          throw new ErrorValidacion(entidad, `El identificador ${instancia.id} está repetido en ${entidad}.`);
        }
        mapas[entidad].set(instancia.id, instancia);
      });
    });
    const favoritos = json.favoritos ?? {};
    if (typeof favoritos !== "object" || Array.isArray(favoritos)) {
      throw new ErrorValidacion("favoritos", "Los favoritos deben ser un objeto por cliente.");
    }
    Object.entries(favoritos).forEach(([clienteId, ids]) => {
      if (!Array.isArray(ids)) throw new ErrorValidacion("favoritos", "Cada lista de favoritos debe ser un arreglo.");
      casa.#favoritos.set(clienteId, [...new Set(ids)]);
    });
    casa.#validarIntegridad();
    return casa;
  }

  #mapas() {
    return {
      prendas: this.#prendas, colecciones: this.#colecciones, clientes: this.#clientes,
      citas: this.#citas, cotizaciones: this.#cotizaciones, encargos: this.#encargos,
      tecnicas: this.#tecnicas, eventos: this.#eventos, articulos: this.#articulos
    };
  }

  /** Comprueba todas las relaciones. Se usa al cargar e importar. */
  #validarIntegridad() {
    const falla = (mensaje) => { throw new ErrorValidacion("integridad", mensaje); };

    this.#prendas.forEach((p) => {
      const col = this.#colecciones.get(p.coleccionId);
      if (!col) falla(`La prenda ${p.id} apunta a la colección ${p.coleccionId}, que no existe.`);
      if (col.division !== p.division) falla(`La prenda ${p.id} es de ${p.division} pero su colección es de ${col.division}.`);
      if (p.activo && !col.activo) falla(`La prenda ${p.id} está activa dentro de una colección inactiva (${col.id}).`);
    });

    const correos = new Set();
    this.#clientes.forEach((c) => {
      if (correos.has(c.correo)) falla(`El correo ${c.correo} está repetido.`);
      correos.add(c.correo);
    });

    const ocupados = new Set();
    this.#citas.forEach((c) => {
      if (!this.#clientes.has(c.clienteId)) falla(`La cita ${c.id} apunta a un cliente inexistente.`);
      if (c.prendaId && !this.#prendas.has(c.prendaId)) falla(`La cita ${c.id} apunta a una prenda inexistente.`);
      if (c.cotizacionId && !this.#cotizaciones.has(c.cotizacionId)) falla(`La cita ${c.id} apunta a una cotización inexistente.`);
      if (c.estaActiva) {
        const clave = `${c.fecha} ${c.hora}`;
        if (ocupados.has(clave)) falla(`Hay dos citas activas el ${c.fecha} a las ${c.hora}.`);
        ocupados.add(clave);
      }
    });

    this.#cotizaciones.forEach((c) => {
      if (!this.#clientes.has(c.clienteId)) falla(`La cotización ${c.id} apunta a un cliente inexistente.`);
      if (c.prendaId && !this.#prendas.has(c.prendaId)) falla(`La cotización ${c.id} apunta a una prenda inexistente.`);
    });

    const cotizacionesUsadas = new Set();
    this.#encargos.forEach((e) => {
      const cot = this.#cotizaciones.get(e.cotizacionId);
      if (!cot) falla(`El encargo ${e.id} apunta a una cotización inexistente.`);
      if (cot.clienteId !== e.clienteId) falla(`El encargo ${e.id} no pertenece al cliente de su cotización.`);
      if (cotizacionesUsadas.has(e.cotizacionId)) falla(`La cotización ${e.cotizacionId} tiene más de un encargo.`);
      cotizacionesUsadas.add(e.cotizacionId);
    });

    [...this.#tecnicas.values(), ...this.#eventos.values(), ...this.#articulos.values()].forEach((contenido) => {
      contenido.prendasRelacionadas().forEach((id) => {
        if (!this.#prendas.has(id)) falla(`${contenido.tipo} ${contenido.id} apunta a la prenda ${id}, que no existe.`);
      });
    });
    this.#eventos.forEach((e) => {
      if (!this.#colecciones.has(e.coleccionId)) falla(`El evento ${e.id} apunta a una colección inexistente.`);
    });

    this.#favoritos.forEach((ids, clienteId) => {
      if (!this.#clientes.has(clienteId)) falla(`Hay favoritos de un cliente inexistente (${clienteId}).`);
      ids.forEach((id) => { if (!this.#prendas.has(id)) falla(`Un favorito apunta a la prenda ${id}, que no existe.`); });
    });
  }

  toJSON() {
    const datos = {};
    Object.entries(this.#mapas()).forEach(([entidad, mapa]) => {
      datos[entidad] = [...mapa.values()].map((r) => r.toJSON());
    });
    datos.favoritos = Object.fromEntries([...this.#favoritos].map(([id, lista]) => [id, [...lista]]));
    return datos;
  }

  // ======================================================================
  // Consultas (siempre devuelven arreglos nuevos)
  // ======================================================================

  prendas({ division = null, soloActivas = false } = {}) {
    return [...this.#prendas.values()].filter((p) => (!division || p.division === division) && (!soloActivas || p.activo));
  }
  prenda(id) { return this.#prendas.get(id) ?? null; }
  prendaActiva(id) { const p = this.#prendas.get(id); return p && p.activo ? p : null; }

  colecciones({ division = null, soloActivas = false } = {}) {
    return [...this.#colecciones.values()].filter((c) => (!division || c.division === division) && (!soloActivas || c.activo));
  }
  coleccion(id) { return this.#colecciones.get(id) ?? null; }
  prendasDeColeccion(id, { soloActivas = true } = {}) {
    return this.prendas({ soloActivas }).filter((p) => p.coleccionId === id);
  }

  clientes() { return [...this.#clientes.values()]; }
  cliente(id) { return this.#clientes.get(id) ?? null; }
  clientePorCorreo(correo) {
    const buscado = String(correo ?? "").trim().toLowerCase();
    return this.clientes().find((c) => c.correo === buscado) ?? null;
  }

  citas({ clienteId = null } = {}) {
    return [...this.#citas.values()].filter((c) => !clienteId || c.clienteId === clienteId);
  }
  cita(id) { return this.#citas.get(id) ?? null; }

  cotizaciones({ clienteId = null } = {}) {
    return [...this.#cotizaciones.values()].filter((c) => !clienteId || c.clienteId === clienteId);
  }
  cotizacion(id) { return this.#cotizaciones.get(id) ?? null; }

  encargos({ clienteId = null } = {}) {
    return [...this.#encargos.values()].filter((e) => !clienteId || e.clienteId === clienteId);
  }
  encargo(id) { return this.#encargos.get(id) ?? null; }
  encargoDeCotizacion(cotizacionId) {
    return [...this.#encargos.values()].find((e) => e.cotizacionId === cotizacionId) ?? null;
  }

  tecnicas() { return [...this.#tecnicas.values()]; }
  tecnica(id) { return this.#tecnicas.get(id) ?? null; }
  eventos() { return [...this.#eventos.values()]; }
  evento(id) { return this.#eventos.get(id) ?? null; }
  articulos() { return [...this.#articulos.values()]; }
  articulo(id) { return this.#articulos.get(id) ?? null; }

  /** Favoritos visibles: solo prendas que siguen activas. */
  favoritos(clienteId) {
    return (this.#favoritos.get(clienteId) ?? []).map((id) => this.prendaActiva(id)).filter(Boolean);
  }
  esFavorito(clienteId, prendaId) { return (this.#favoritos.get(clienteId) ?? []).includes(prendaId); }

  /** ¿Hay una cita activa en ese horario? (opcionalmente ignorando una) */
  horarioOcupado(fecha, hora, ignorarId = null) {
    return this.citas().some((c) => c.estaActiva && c.fecha === fecha && c.hora === hora && c.id !== ignorarId);
  }

  /** Indicadores calculados a partir de los registros. */
  indicadores() {
    const prendasActivas = this.prendas({ soloActivas: true });
    const cotizaciones = this.cotizaciones();
    return {
      prendasActivas: prendasActivas.length,
      prendasPorDivision: {
        Gala: prendasActivas.filter((p) => p.division === "Gala").length,
        Novia: prendasActivas.filter((p) => p.division === "Novia").length,
        XV: prendasActivas.filter((p) => p.division === "XV").length
      },
      coleccionesActivas: this.colecciones({ soloActivas: true }).length,
      clientes: this.#clientes.size,
      citasPendientes: this.citas().filter((c) => c.estado === "Pendiente").length,
      citasConfirmadas: this.citas().filter((c) => c.estado === "Confirmada").length,
      encargosEnProceso: this.encargos().filter((e) => !e.entregado).length,
      encargosEntregados: this.encargos().filter((e) => e.entregado).length,
      cotizaciones: cotizaciones.length,
      valorCotizado: cotizaciones.reduce((suma, c) => suma + c.totalMXN, 0),
      contenido: this.#tecnicas.size + this.#eventos.size + this.#articulos.size
    };
  }

  /** Conteo de registros por entidad (para la gestión de datos). */
  conteos() {
    return Object.fromEntries(Object.entries(this.#mapas()).map(([nombre, mapa]) => [nombre, mapa.size]));
  }

  // ======================================================================
  // Identificadores
  // ======================================================================

  /** Siguiente identificador libre con prefijo: CIT-004, COT-003... */
  #siguienteId(prefijo, mapa) {
    const numeros = [...mapa.keys()]
      .filter((id) => id.startsWith(`${prefijo}-`))
      .map((id) => Number(id.slice(prefijo.length + 1)))
      .filter(Number.isInteger);
    const siguiente = (numeros.length ? Math.max(...numeros) : 0) + 1;
    return `${prefijo}-${String(siguiente).padStart(3, "0")}`;
  }

  // ======================================================================
  // Prendas
  // ======================================================================

  guardarPrenda(datos, { esNueva }) {
    const candidata = Prenda.desdeJSON(datos);
    if (esNueva && this.#prendas.has(candidata.id)) {
      throw new ErrorValidacion("id", `Ya existe una prenda con el código ${candidata.id}.`);
    }
    if (!esNueva && !this.#prendas.has(candidata.id)) {
      throw new ErrorValidacion("id", "La prenda que intentas editar no existe.");
    }
    const coleccion = this.#colecciones.get(candidata.coleccionId);
    if (!coleccion) throw new ErrorValidacion("coleccionId", "La colección elegida no existe.");
    if (coleccion.division !== candidata.division) {
      throw new ErrorValidacion("coleccionId", `La colección ${coleccion.nombre} es de ${coleccion.division}; elige una de ${candidata.division}.`);
    }
    if (candidata.activo && !coleccion.activo) {
      throw new ErrorValidacion("coleccionId", "No puedes tener una prenda activa en una colección inactiva.");
    }
    if (!esNueva) {
      const anterior = this.#prendas.get(candidata.id);
      if (anterior.division !== candidata.division && this.#referenciasPrenda(candidata.id).length > 0) {
        throw new ErrorValidacion("division", "No se puede cambiar la división de una prenda que ya tiene citas, cotizaciones o contenido vinculado.");
      }
    }
    this.#prendas.set(candidata.id, candidata);
    return candidata;
  }

  #referenciasPrenda(id) {
    const refs = [];
    this.#citas.forEach((c) => { if (c.prendaId === id) refs.push(`cita ${c.id}`); });
    this.#cotizaciones.forEach((c) => { if (c.prendaId === id) refs.push(`cotización ${c.id}`); });
    [...this.#tecnicas.values(), ...this.#eventos.values(), ...this.#articulos.values()].forEach((contenido) => {
      if (contenido.prendasRelacionadas().includes(id)) refs.push(`${contenido.tipo.toLowerCase()} ${contenido.id}`);
    });
    this.#favoritos.forEach((ids, clienteId) => { if (ids.includes(id)) refs.push(`favoritos de ${clienteId}`); });
    return refs;
  }

  cambiarActivoPrenda(id, activo) {
    const prenda = this.#prendas.get(id);
    if (!prenda) throw new ErrorValidacion("id", "La prenda no existe.");
    if (activo && !this.#colecciones.get(prenda.coleccionId).activo) {
      throw new ErrorValidacion("activo", "Activa primero su colección.");
    }
    if (activo) prenda.activar(); else prenda.desactivar();
    return prenda;
  }

  /** Borra físicamente solo si nada la referencia; si no, pide desactivarla. */
  eliminarPrenda(id) {
    if (!this.#prendas.has(id)) throw new ErrorValidacion("id", "La prenda no existe.");
    const refs = this.#referenciasPrenda(id);
    if (refs.length > 0) {
      throw new ErrorValidacion("id", `No se puede eliminar: la usan ${refs.slice(0, 3).join(", ")}${refs.length > 3 ? "…" : ""}. Desactívala en su lugar.`);
    }
    this.#prendas.delete(id);
  }

  // ======================================================================
  // Colecciones
  // ======================================================================

  guardarColeccion(datos, { esNueva }) {
    const id = esNueva ? this.#siguienteId("COL", this.#colecciones) : datos.id;
    const candidata = new Coleccion({ ...datos, id });
    if (!esNueva) {
      const anterior = this.#colecciones.get(id);
      if (!anterior) throw new ErrorValidacion("id", "La colección que intentas editar no existe.");
      const asociadas = this.prendasDeColeccion(id, { soloActivas: false });
      if (anterior.division !== candidata.division && asociadas.length > 0) {
        throw new ErrorValidacion("division", "No se puede cambiar la división: la colección tiene prendas asociadas.");
      }
      if (!candidata.activo && asociadas.some((p) => p.activo)) {
        throw new ErrorValidacion("activo", "No se puede desactivar: tiene prendas activas. Desactívalas o reasígnalas primero.");
      }
    }
    this.#colecciones.set(id, candidata);
    return candidata;
  }

  cambiarActivoColeccion(id, activo) {
    const coleccion = this.#colecciones.get(id);
    if (!coleccion) throw new ErrorValidacion("id", "La colección no existe.");
    if (!activo && this.prendasDeColeccion(id).length > 0) {
      throw new ErrorValidacion("activo", "No se puede desactivar: tiene prendas activas. Desactívalas o reasígnalas primero.");
    }
    if (activo) coleccion.activar(); else coleccion.desactivar();
    return coleccion;
  }

  eliminarColeccion(id) {
    if (!this.#colecciones.has(id)) throw new ErrorValidacion("id", "La colección no existe.");
    const prendas = this.prendasDeColeccion(id, { soloActivas: false });
    if (prendas.length > 0) {
      throw new ErrorValidacion("id", `No se puede eliminar: tiene ${prendas.length} prenda(s) asociada(s). Reasígnalas o elimínalas primero.`);
    }
    const eventos = this.eventos().filter((e) => e.coleccionId === id);
    if (eventos.length > 0) {
      throw new ErrorValidacion("id", `No se puede eliminar: la usa el evento ${eventos[0].titulo}.`);
    }
    this.#colecciones.delete(id);
  }

  // ======================================================================
  // Clientes
  // ======================================================================

  guardarCliente(datos, { esNuevo }) {
    const id = esNuevo ? this.#siguienteId("CLI", this.#clientes) : datos.id;
    if (!esNuevo && !this.#clientes.has(id)) throw new ErrorValidacion("id", "El cliente no existe.");
    const candidato = new Cliente({ ...datos, id });
    const duplicado = this.clientePorCorreo(candidato.correo);
    if (duplicado && duplicado.id !== id) {
      throw new ErrorValidacion("correo", `El correo ya pertenece a ${duplicado.nombre}.`);
    }
    this.#clientes.set(id, candidato);
    return candidato;
  }

  tieneHistorial(clienteId) {
    return this.citas({ clienteId }).length > 0 || this.cotizaciones({ clienteId }).length > 0 || this.encargos({ clienteId }).length > 0;
  }

  eliminarCliente(id) {
    if (!this.#clientes.has(id)) throw new ErrorValidacion("id", "El cliente no existe.");
    if (this.tieneHistorial(id)) {
      throw new ErrorValidacion("id", "No se puede eliminar: el cliente tiene citas, cotizaciones o encargos.");
    }
    if (this.#clientes.size <= 1) {
      throw new ErrorValidacion("id", "Debe quedar al menos un perfil de cliente.");
    }
    this.#clientes.delete(id);
    this.#favoritos.delete(id);
  }

  // ======================================================================
  // Citas
  // ======================================================================

  /**
   * Registra una cita. Si el correo ya existe se reutiliza ese cliente; sus
   * datos solo se actualizan si sobrescribirCliente es verdadero.
   */
  registrarCita(datos, { ahora = new Date(), sobrescribirCliente = false } = {}) {
    // 1. Cliente: reutilizar por correo o preparar uno nuevo (sin guardarlo aún)
    const existente = this.clientePorCorreo(datos.correo);
    let cliente;
    if (existente) {
      cliente = new Cliente({
        id: existente.id,
        nombre: sobrescribirCliente ? datos.nombre : existente.nombre,
        correo: existente.correo,
        telefono: sobrescribirCliente ? datos.telefono : existente.telefono,
        pais: sobrescribirCliente ? datos.pais : existente.pais
      });
    } else {
      cliente = new Cliente({
        id: this.#siguienteId("CLI", this.#clientes),
        nombre: datos.nombre, correo: datos.correo, telefono: datos.telefono, pais: datos.pais
      });
    }

    // 2. Cita: valida campos, horario de atención y estado inicial
    fechaISO(datos.fecha, "fecha", "La fecha");
    const cita = new Cita({
      id: this.#siguienteId("CIT", this.#citas),
      clienteId: cliente.id, servicio: datos.servicio, fecha: datos.fecha, hora: datos.hora,
      division: datos.division, prendaId: datos.prendaId, cotizacionId: datos.cotizacionId,
      observaciones: datos.observaciones, estado: "Pendiente", fechaRegistro: ahora.toISOString()
    });

    // 3. Reglas que dependen de los demás registros
    if (cita.inicio <= ahora) {
      throw new ErrorValidacion(datos.fecha < hoyISO(ahora) ? "fecha" : "hora", "Elige una fecha y hora futuras.");
    }
    if (this.horarioOcupado(cita.fecha, cita.hora)) {
      throw new ErrorValidacion("hora", "Ese horario ya está reservado. Elige otra hora.");
    }
    if (cita.prendaId) {
      const prenda = this.prendaActiva(cita.prendaId);
      if (!prenda) throw new ErrorValidacion("prendaId", "El diseño elegido no existe o ya no está disponible.");
    }
    if (cita.cotizacionId) {
      const cot = this.#cotizaciones.get(cita.cotizacionId);
      if (!cot) throw new ErrorValidacion("cotizacionId", "La cotización elegida no existe.");
      if (existente && cot.clienteId !== existente.id) {
        throw new ErrorValidacion("cotizacionId", "La cotización pertenece a otro cliente.");
      }
      if (!existente) throw new ErrorValidacion("cotizacionId", "La cotización pertenece a otro cliente.");
    }

    // 4. Todo es válido: ahora sí se modifica el estado
    this.#clientes.set(cliente.id, cliente);
    this.#citas.set(cita.id, cita);
    return { cita, cliente, clienteNuevo: !existente };
  }

  #citaExistente(id) {
    const cita = this.#citas.get(id);
    if (!cita) throw new ErrorValidacion("id", "La cita no existe.");
    return cita;
  }

  cancelarCita(id, ahora = new Date()) { const c = this.#citaExistente(id); c.cancelar(ahora); return c; }

  confirmarCita(id, ahora = new Date()) {
    const c = this.#citaExistente(id);
    c.confirmar(ahora);
    return c;
  }

  realizarCita(id, ahora = new Date()) { const c = this.#citaExistente(id); c.marcarRealizada(ahora); return c; }

  // ======================================================================
  // Cotizaciones
  // ======================================================================

  /** Calcula el desglose de un borrador (sin guardar nada). */
  calcularCotizacion(config) {
    const prenda = config.prendaId ? this.prenda(config.prendaId) : null;
    return Tarifario.calcular(config, prenda);
  }

  guardarCotizacion(configuracion, clienteId, { conversion = null, ahora = new Date() } = {}) {
    if (!this.#clientes.has(clienteId)) throw new ErrorValidacion("clienteId", "Elige un perfil de cliente válido.");
    const prenda = configuracion.prendaId ? this.prendaActiva(configuracion.prendaId) : null;
    if (configuracion.prendaId && !prenda) {
      throw new ErrorValidacion("prendaId", "El diseño de origen ya no está disponible. Empieza desde cero.");
    }
    configuracion.validarCompleta(prenda);
    const { lineas, total } = Tarifario.calcular(configuracion, prenda);
    const copia = configuracion.clonar({ nuevoId: true }).toJSON();
    const cotizacion = new Cotizacion({
      id: this.#siguienteId("COT", this.#cotizaciones),
      clienteId, fecha: ahora.toISOString(), configuracion: copia, desglose: lineas, totalMXN: total, conversion
    });
    this.#cotizaciones.set(cotizacion.id, cotizacion);
    return cotizacion;
  }

  /** Guarda en una cotización existente la conversión consultada. */
  registrarConversion(cotizacionId, conversion) {
    const actual = this.#cotizaciones.get(cotizacionId);
    if (!actual) throw new ErrorValidacion("id", "La cotización no existe.");
    const nueva = new Cotizacion({ ...actual.toJSON(), conversion });
    this.#cotizaciones.set(cotizacionId, nueva);
    return nueva;
  }

  eliminarCotizacion(id) {
    if (!this.#cotizaciones.has(id)) throw new ErrorValidacion("id", "La cotización no existe.");
    if (this.encargoDeCotizacion(id)) {
      throw new ErrorValidacion("id", "No se puede eliminar: la cotización ya tiene un encargo.");
    }
    if (this.citas().some((c) => c.cotizacionId === id)) {
      throw new ErrorValidacion("id", "No se puede eliminar: una cita hace referencia a esta cotización.");
    }
    this.#cotizaciones.delete(id);
  }

  // ======================================================================
  // Encargos
  // ======================================================================

  crearEncargo(cotizacionId, fechaEstimada, { ahora = new Date() } = {}) {
    const cot = this.#cotizaciones.get(cotizacionId);
    if (!cot) throw new ErrorValidacion("cotizacionId", "Elige una cotización guardada.");
    if (this.encargoDeCotizacion(cotizacionId)) {
      throw new ErrorValidacion("cotizacionId", "Esa cotización ya tiene un encargo (máximo uno por cotización).");
    }
    fechaISO(fechaEstimada, "fechaEstimada", "La fecha estimada");
    if (fechaEstimada < hoyISO(ahora)) {
      throw new ErrorValidacion("fechaEstimada", "La fecha estimada no puede estar en el pasado.");
    }
    const encargo = new Encargo({
      id: this.#siguienteId("ENC", this.#encargos), clienteId: cot.clienteId, cotizacionId,
      fechaCreacion: hoyISO(ahora), fechaEstimada, etapasCompletadas: 0, historial: []
    });
    this.#encargos.set(encargo.id, encargo);
    return encargo;
  }

  avanzarEncargo(id, ahora = new Date()) {
    const encargo = this.#encargos.get(id);
    if (!encargo) throw new ErrorValidacion("id", "El encargo no existe.");
    encargo.avanzar(ahora);
    return encargo;
  }

  // ======================================================================
  // Favoritos
  // ======================================================================

  /** Agrega o quita. Nunca guarda duplicados. Devuelve si quedó como favorito. */
  alternarFavorito(clienteId, prendaId) {
    if (!this.#clientes.has(clienteId)) throw new ErrorValidacion("clienteId", "Elige un perfil de cliente.");
    if (!this.prendaActiva(prendaId)) throw new ErrorValidacion("prendaId", "El diseño no está disponible.");
    const lista = this.#favoritos.get(clienteId) ?? [];
    const ahoraEs = !lista.includes(prendaId);
    this.#favoritos.set(clienteId, ahoraEs ? [...lista, prendaId] : lista.filter((id) => id !== prendaId));
    return ahoraEs;
  }

  /** Agrega sin alternar (un segundo intento no duplica). */
  agregarFavorito(clienteId, prendaId) {
    if (this.esFavorito(clienteId, prendaId)) return false;
    this.alternarFavorito(clienteId, prendaId);
    return true;
  }

  // ======================================================================
  // Contenido editorial
  // ======================================================================

  #guardarContenido(Clase, mapa, prefijo, datos, esNuevo) {
    const id = esNuevo ? this.#siguienteId(prefijo, mapa) : datos.id;
    if (!esNuevo && !mapa.has(id)) throw new ErrorValidacion("id", "El registro no existe.");
    const candidato = new Clase({ ...datos, id });
    candidato.prendasRelacionadas().forEach((prendaId) => {
      if (!this.#prendas.has(prendaId)) throw new ErrorValidacion("prendas", `La prenda ${prendaId} no existe.`);
    });
    if (candidato instanceof Evento && !this.#colecciones.has(candidato.coleccionId)) {
      throw new ErrorValidacion("coleccionId", "La colección del evento no existe.");
    }
    mapa.set(id, candidato);
    return candidato;
  }

  guardarTecnica(datos, { esNuevo }) { return this.#guardarContenido(Tecnica, this.#tecnicas, "TEC", datos, esNuevo); }
  guardarEvento(datos, { esNuevo }) { return this.#guardarContenido(Evento, this.#eventos, "EVT", datos, esNuevo); }
  guardarArticulo(datos, { esNuevo }) { return this.#guardarContenido(Articulo, this.#articulos, "ART", datos, esNuevo); }

  eliminarContenido(tipo, id) {
    const mapa = { tecnica: this.#tecnicas, evento: this.#eventos, articulo: this.#articulos }[tipo];
    if (!mapa || !mapa.has(id)) throw new ErrorValidacion("id", "El registro no existe.");
    mapa.delete(id);
  }

  /** Copia profunda por serialización (útil para simular cambios sin tocar la original). */
  clonar() { return CasaDeModas.desdeJSON(this.toJSON()); }
}

export { Configuracion, aFechaLocal };
