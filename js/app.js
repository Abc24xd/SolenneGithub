/**
 * app.js
 * Punto de entrada. Crea servicios, estado y gestor de vistas; arma el
 * menú público (11 opciones en el orden de la especificación + el Asesor)
 * y el menú separado de Backstage; mantiene encabezado y barra de estado.
 * Versión 2.0: tema claro/oscuro, buscador global (Ctrl + K), comparador de
 * diseños y aplicación instalable que funciona sin internet (PWA).
 */
import { EstadoAplicacion } from "./core/EstadoAplicacion.js";
import { GestorVistas } from "./core/GestorVistas.js";
import { MARCA } from "./core/Marca.js";
import { StorageService } from "./servicios/StorageService.js";
import { DatosService } from "./servicios/DatosService.js";
import { MonedaService } from "./servicios/MonedaService.js";
import { PaisesService } from "./servicios/PaisesService.js";
import { simulacionApi } from "./servicios/ClienteHttp.js";
import { Avisos } from "./componentes/Avisos.js";
import { el, fechaHora } from "./componentes/dom.js";
import { Tema } from "./core/Tema.js";
import { BuscadorGlobal } from "./componentes/BuscadorGlobal.js";
import { BarraComparar } from "./componentes/BarraComparar.js";
import { VistaMaison } from "./vistas/VistaMaison.js";
import { VistaColecciones, VistaColeccion } from "./vistas/VistaColecciones.js";
import { VistaHauteCouture, VistaBridal, VistaQuinceanera } from "./vistas/VistaCatalogo.js";
import { VistaFichaPrenda } from "./vistas/VistaFichaPrenda.js";
import { VistaAtelier } from "./vistas/VistaAtelier.js";
import { VistaSavoirFaire, VistaTecnica, VistaRunway, VistaEvento, VistaJournal, VistaArticulo } from "./vistas/VistasEditoriales.js";
import { VistaSalon } from "./vistas/VistaSalon.js";
import { VistaMiMaison } from "./vistas/VistaMiMaison.js";
import { VistaAsesor } from "./vistas/VistaAsesor.js";
import { VistaAdminPrendas, VistaAdminColecciones, VistaAdminClientes, VistaAdminTecnicas, VistaAdminEventos, VistaAdminArticulos } from "./vistas/admin/VistasAdminCatalogos.js";
import { VistaAdminPanel, VistaAdminCitas, VistaAdminEncargos, VistaAdminDatos } from "./vistas/admin/VistasAdminOperacion.js";

const crear = (Clase) => (ctx, params) => new Clase(ctx, params);
const PADRE_DIVISION = { Gala: "haute-couture", Novia: "bridal", XV: "quinceanera" };

/** Rutas públicas en el orden obligatorio, agrupadas para el menú. */
const MENU_PUBLICO = [
  { grupo: "La casa", rutas: ["maison"] },
  { grupo: "Universo Couture", rutas: ["colecciones", "haute-couture", "bridal", "quinceanera"] },
  { grupo: "Arte y creación", rutas: ["atelier", "savoir-faire", "runway", "journal"] },
  { grupo: "Experiencia privada", rutas: ["salon", "mi-maison", "asesor"] }
];
const MENU_ADMIN = [
  { grupo: "Resumen", rutas: ["admin-panel"] },
  { grupo: "Catálogo", rutas: ["admin-prendas", "admin-colecciones", "admin-clientes"] },
  { grupo: "Atención", rutas: ["admin-citas", "admin-encargos"] },
  { grupo: "Contenido editorial", rutas: ["admin-tecnicas", "admin-eventos", "admin-articulos"] },
  { grupo: "Datos", rutas: ["admin-datos"] }
];

const RUTAS = {
  maison: { titulo: "La Maison", crear: crear(VistaMaison) },
  colecciones: { titulo: "Colecciones", crear: crear(VistaColecciones) },
  "haute-couture": { titulo: "Haute Couture", crear: crear(VistaHauteCouture) },
  bridal: { titulo: "Bridal Couture", crear: crear(VistaBridal) },
  quinceanera: { titulo: "Quinceañera Couture", crear: crear(VistaQuinceanera) },
  atelier: { titulo: "Atelier Privé", crear: crear(VistaAtelier) },
  "savoir-faire": { titulo: "Savoir-Faire", crear: crear(VistaSavoirFaire) },
  runway: { titulo: "Runway Experience", crear: crear(VistaRunway) },
  journal: { titulo: "Fashion Journal", crear: crear(VistaJournal) },
  salon: { titulo: "Salón Privado", crear: crear(VistaSalon) },
  "mi-maison": { titulo: "Mi Maison", crear: crear(VistaMiMaison) },
  asesor: { titulo: "Asesor Solenne", etiqueta: "Asesor Solenne (nuevo)", crear: crear(VistaAsesor) },
  // Fichas (no aparecen en el menú; marcan a su sección)
  prenda: {
    titulo: (p, vista) => vista?.prenda?.nombre ?? "Ficha de diseño",
    padre: (p, ctx) => PADRE_DIVISION[ctx.estado.casa.prenda(p.id)?.division] ?? "colecciones",
    crear: crear(VistaFichaPrenda)
  },
  coleccion: { titulo: "Colección", padre: "colecciones", crear: crear(VistaColeccion) },
  tecnica: { titulo: "Técnica", padre: "savoir-faire", crear: crear(VistaTecnica) },
  evento: { titulo: "Evento", padre: "runway", crear: crear(VistaEvento) },
  articulo: { titulo: "Artículo", padre: "journal", crear: crear(VistaArticulo) },
  // Backstage
  "admin-panel": { titulo: "Panel", area: "admin", crear: crear(VistaAdminPanel) },
  "admin-prendas": { titulo: "Diseños", area: "admin", crear: crear(VistaAdminPrendas) },
  "admin-colecciones": { titulo: "Colecciones", area: "admin", crear: crear(VistaAdminColecciones) },
  "admin-clientes": { titulo: "Clientes", area: "admin", crear: crear(VistaAdminClientes) },
  "admin-citas": { titulo: "Citas", area: "admin", crear: crear(VistaAdminCitas) },
  "admin-encargos": { titulo: "Encargos", area: "admin", crear: crear(VistaAdminEncargos) },
  "admin-tecnicas": { titulo: "Técnicas", area: "admin", crear: crear(VistaAdminTecnicas) },
  "admin-eventos": { titulo: "Eventos", area: "admin", crear: crear(VistaAdminEventos) },
  "admin-articulos": { titulo: "Artículos", area: "admin", crear: crear(VistaAdminArticulos) },
  "admin-datos": { titulo: "Gestión de datos", area: "admin", crear: crear(VistaAdminDatos) }
};

// ---------- Referencias del documento (se crean una sola vez) ----------
const $ = (id) => document.getElementById(id);
const nodos = {
  contenido: $("contenido"),
  menu: $("menu"),
  botonMenu: $("boton-menu"),
  titulo: $("titulo-contextual"),
  botonArea: $("boton-area"),
  avisoArea: $("aviso-area"),
  perfil: $("perfil-encabezado"),
  barra: {
    vista: $("estado-vista"), perfil: $("estado-perfil"), favoritos: $("estado-favoritos"),
    guardado: $("estado-guardado"), api: $("estado-api")
  }
};

const storage = new StorageService();
const estado = new EstadoAplicacion(storage, new DatosService());
const avisos = new Avisos($("avisos"));
const servicios = { moneda: new MonedaService(), paises: new PaisesService() };
let areaActual = "publica";
let infoActual = null;

const contexto = {
  estado, avisos, servicios,
  irAPublico: (clave, params) => { gestor.reiniciarPila(); gestor.navegar(clave, params); }
};
const gestor = new GestorVistas(nodos.contenido, RUTAS, contexto, (info) => {
  infoActual = info;
  actualizarCromo(info);
});

// ---------- Menú ----------
function pintarMenu(area) {
  const grupos = area === "admin" ? MENU_ADMIN : MENU_PUBLICO;
  nodos.menu.setAttribute("aria-label", area === "admin" ? "Menú de Backstage" : "Menú principal");
  nodos.menu.replaceChildren(...grupos.map(({ grupo, rutas }) => el("div", { clase: "menu__grupo" },
    el("p", { clase: "menu__titulo", texto: grupo, attrs: { id: `grupo-${grupo.replace(/\s+/g, "-").toLowerCase()}` } }),
    el("ul", { attrs: { "aria-labelledby": `grupo-${grupo.replace(/\s+/g, "-").toLowerCase()}` } }, ...rutas.map((clave) => el("li", {},
      el("button", {
        clase: "menu__opcion", texto: RUTAS[clave].etiqueta ?? RUTAS[clave].titulo, attrs: { type: "button" }, dataset: { ruta: clave },
        on: { click: () => { cerrarMenuMovil(); gestor.navegar(clave); } }
      })))))));
}

function cerrarMenuMovil() {
  document.body.classList.remove("menu-abierto");
  nodos.botonMenu.setAttribute("aria-expanded", "false");
}

nodos.botonMenu.addEventListener("click", () => {
  const abierto = document.body.classList.toggle("menu-abierto");
  nodos.botonMenu.setAttribute("aria-expanded", String(abierto));
  if (abierto) nodos.menu.querySelector("button")?.focus();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("menu-abierto")) { cerrarMenuMovil(); nodos.botonMenu.focus(); }
});

// ---------- Cambio entre área pública y Backstage ----------
nodos.botonArea.addEventListener("click", () => {
  const destino = areaActual === "admin" ? "maison" : "admin-panel";
  gestor.reiniciarPila();
  gestor.navegar(destino);
});

$("logo").addEventListener("click", () => {
  if (areaActual === "admin") gestor.reiniciarPila();
  gestor.navegar("maison");
});

nodos.perfil.addEventListener("click", () => {
  if (areaActual === "admin") gestor.reiniciarPila();
  gestor.navegar("mi-maison");
});

// ---------- Encabezado y barra de estado ----------
function actualizarCromo(info) {
  if (info.area !== areaActual) {
    areaActual = info.area;
    pintarMenu(areaActual);
    document.body.dataset.area = areaActual;
  }
  nodos.botonArea.textContent = areaActual === "admin" ? "Volver a la Maison" : "Backstage";
  nodos.avisoArea.hidden = areaActual !== "admin";
  nodos.menu.querySelectorAll(".menu__opcion").forEach((b) => {
    const activa = b.dataset.ruta === info.padre;
    if (activa) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  const seccion = RUTAS[info.padre]?.titulo ?? info.titulo;
  nodos.titulo.textContent = areaActual === "admin" ? `Backstage: ${seccion}` : (info.titulo === seccion ? seccion : `${seccion}: ${info.titulo}`);
  document.title = `${info.titulo} | ${MARCA.nombre}${areaActual === "admin" ? " Backstage" : ""}`;
  actualizarBarra();
}

function actualizarBarra() {
  const perfil = estado.perfilActivo;
  const b = nodos.barra;
  b.vista.textContent = infoActual ? infoActual.titulo : "Cargando";
  b.perfil.textContent = perfil?.nombre ?? "Sin perfil";
  nodos.perfil.querySelector(".perfil__nombre").textContent = perfil ? perfil.nombre.split(" ")[0] : "Perfil";
  nodos.perfil.querySelector(".perfil__icono").textContent = perfil ? perfil.nombre.charAt(0) : "?";
  nodos.perfil.setAttribute("aria-label", `Perfil activo: ${perfil?.nombre ?? "ninguno"}. Abrir Mi Maison`);
  b.favoritos.textContent = perfil ? String(estado.casa.favoritos(perfil.id).length) : "0";
  const g = estado.guardado;
  b.guardado.textContent = g.ok ? `Guardado${g.fecha ? ` ${fechaHora(g.fecha)}` : ""}` : "Solo en memoria";
  b.guardado.parentElement.classList.toggle("barra__item--alerta", !g.ok);
  b.api.textContent = simulacionApi.modo === "normal" ? "Normal" : "Simulación de fallo";
  b.api.parentElement.classList.toggle("barra__item--alerta", simulacionApi.modo !== "normal");
}

estado.suscribir(actualizarBarra);

// ---------- Tema claro / oscuro ----------
const botonTema = $("boton-tema");
function pintarBotonTema() {
  const oscuro = Tema.actual === "oscuro";
  botonTema.setAttribute("aria-pressed", String(oscuro));
  botonTema.setAttribute("aria-label", oscuro ? "Activar modo claro" : "Activar modo oscuro");
  botonTema.title = oscuro ? "Modo claro" : "Modo oscuro";
  $("icono-tema").textContent = oscuro ? "☀" : "☾";
}
Tema.aplicar(Tema.inicial());
Tema.seguirSistema();
pintarBotonTema();
botonTema.addEventListener("click", () => { Tema.alternar(); pintarBotonTema(); });

// ---------- Buscador global y comparador ----------
/** Abre una vista pública; si se está en Backstage, primero sale de ahí. */
function irA(clave, params) {
  if (areaActual === "admin") gestor.reiniciarPila();
  gestor.navegar(clave, params);
}
new BuscadorGlobal({ estado, navegar: irA }).montar($("boton-buscar"));
const barraComparar = new BarraComparar({ estado, avisos, abrirPrenda: (p) => irA("prenda", { id: p.id }) });

// ---------- Aplicación instalable y sin internet (PWA) ----------
// El service worker solo funciona servido por http(s) (Live Server sí; file:// no).
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* sin modo sin conexión: la app sigue igual */ });
  });
}
let instalacionPendiente = null;
const botonInstalar = $("boton-instalar");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();          // se muestra nuestro propio botón en lugar del aviso del navegador
  instalacionPendiente = e;
  botonInstalar.hidden = false;
});
botonInstalar.addEventListener("click", async () => {
  if (!instalacionPendiente) return;
  instalacionPendiente.prompt();
  await instalacionPendiente.userChoice;
  instalacionPendiente = null;
  botonInstalar.hidden = true;
});
window.addEventListener("appinstalled", () => { botonInstalar.hidden = true; avisos.exito("Solenne se instaló como aplicación."); });
window.addEventListener("offline", () => avisos.error("Sin conexión: puedes seguir navegando; el tipo de cambio y los países no estarán disponibles."));
window.addEventListener("online", () => avisos.exito("Conexión recuperada."));

// ---------- Arranque ----------
async function iniciar() {
  pintarMenu("publica");
  try {
    await estado.iniciar();
  } catch (error) {
    nodos.contenido.replaceChildren(el("div", { clase: "vista error-inicio", attrs: { role: "alert" } },
      el("h1", { texto: "No se pudo iniciar la aplicación", attrs: { tabindex: "-1" } }),
      el("p", { texto: error.message }),
      el("p", { texto: "Ejecuta el proyecto desde un servidor HTTP (por ejemplo, Live Server en Visual Studio Code) y vuelve a cargar la página." }),
      el("button", { clase: "boton boton--primario", texto: "Reintentar", attrs: { type: "button" }, on: { click: () => location.reload() } })));
    nodos.contenido.querySelector("h1").focus();
    return;
  }
  estado.avisosInicio.forEach((mensaje) => avisos.error(mensaje));
  barraComparar.montar();
  estado.suscribir(() => barraComparar.refrescar());
  await gestor.navegar("maison", {}, { apilar: false, enfocar: false });
}

iniciar();
