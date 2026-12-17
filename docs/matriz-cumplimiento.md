# Matriz de cumplimiento

Ubicación de la evidencia de cada requisito. Las pruebas citadas están en `docs/pruebas.md` y sus capturas en `docs/evidencias/`.

## Proyecto integrador v4.0: requisitos M (mínimos obligatorios)

| ID | Requisito | Dónde se cumple | Prueba |
|---|---|---|---|
| M01 | SPA con un documento y navegación dinámica; vista activa marcada; volver desde fichas conservando contexto | `index.html` (único documento), `js/core/GestorVistas.js` (`replaceChildren`, pila para Volver), `EstadoAplicacion.filtros()` | P01, P03, P11 |
| M02 | Experiencia pública separada de la administración simulada, con regreso al área pública | Botón «Backstage» y «Volver a la Maison» en `app.js`, menú propio de Backstage, aviso de entorno sin autenticación | P04, P08 |
| M03 | Identidad propia: nombre, lema, historia, filosofía, imagen principal, accesos a 3 divisiones, destacados y conteos derivados | `js/core/Marca.js`, `js/vistas/VistaMaison.js` (destacados y contadores salen de `CasaDeModas`) | P00, P04 (el conteo cambia) |
| M04 | Responsive, teclado, foco visible, etiquetas, alt, contraste y mensajes de estado | `css/responsive.css`, enlace «Saltar al contenido», `:focus-visible`, `Formulario` con `<label>` y `aria-describedby`, `aria-live` | P12 |
| M05 | 6 colecciones (2 por división) y 28 prendas: 8 gala, 8 novia, 12 XV | `data/semillas.json` (validado por `herramientas/generar-semillas.mjs`) | P02 |
| M06 | Catálogo desde datos con todos los campos; búsqueda por nombre o código; 3 o más filtros combinados; orden por precio o nombre; resultados y estado vacío | `js/vistas/VistaCatalogo.js`, `componentes/Filtros.js`, `componentes/TarjetaPrenda.js` | P02 |
| M07 | Ficha con descripción, 2 imágenes, favorito, personalización y cita con contexto; atributos de novia y XV; complementos compatibles | `js/vistas/VistaFichaPrenda.js`, `Prenda.detallesEspecificos()`, `componentes/Galeria.js` | P03 |
| M08 | 6 técnicas, 4 eventos (2 pasados, 2 futuros), 6 artículos; búsqueda o filtros, detalle y vínculos al catálogo | `js/vistas/VistasEditoriales.js`, `modelo/ContenidoEditorial.js` | P11 |
| M09 | Configurar desde cero o desde prenda; 7 elecciones; borrador conservado; validar antes de guardar | `js/vistas/VistaAtelier.js`, `modelo/Configuracion.js` (`validarPaso`) | P06 |
| M10 | Representación visual que cambia con color, silueta y complementos; desglose y total dinámicos | `componentes/Boceto.js` (SVG en vivo), `modelo/Tarifario.js` | P06 |
| M11 | Cotización con ID, fecha, cliente, copia de configuración, desglose y total; reiniciar con confirmación, duplicar como borrador y solicitar cita | `CasaDeModas.guardarCotizacion()`, `Cotizacion.duplicarComoBorrador()`, `VistaMiMaison.js` | P06b |
| M12 | 3 perfiles adultos; perfil activo persistido; solo sus registros | `EstadoAplicacion.cambiarPerfil()`, selector en Mi Maison, botón de perfil del encabezado | P08 (cambio de perfil), P10 |
| M13 | Cita con cliente, servicio, fecha, hora, división y referencia; valida correo, campos, horario y duplicidad; estado inicial pendiente | `VistaSalon.js`, `CasaDeModas.registrarCita()`, `Cita.validarHorario()` | P07 |
| M14 | Cliente cancela pendientes o confirmadas; administrador confirma, cancela o marca realizada; historial conservado | `VistaMiMaison.js` (Citas), `VistasAdminOperacion.js` (`VistaAdminCitas`), `Cita.historial` | P07 |
| M15 | Encargo desde cotización (uno por cotización); fecha estimada, estado, historial y progreso; sin saltos; entrega terminal | `modelo/Encargo.js`, `CasaDeModas.crearEncargo()`, `VistaAdminEncargos` | P08 |
| M16 | Favoritos sin duplicados; cotizaciones y encargos; borrar cotización solo si no está referenciada; estados vacíos útiles | `CasaDeModas.alternarFavorito()` y `eliminarCotizacion()`, `VistaMiMaison.js` | P03, P06b |
| M17 | CRUD de prendas, colecciones, clientes, técnicas, eventos y artículos; eliminación segura o desactivación | `js/vistas/admin/VistaCrud.js` y `VistasAdminCatalogos.js` | P04, P05 |
| M18 | Administrar citas, cotizaciones y encargos según su estado; indicadores calculados | `VistasAdminOperacion.js` (Panel, Citas, Encargos), `CasaDeModas.indicadores()` | P04, P08 |
| M19 | Validar antes de mutar: códigos únicos, correo único, precio, colección compatible, referencias; confirmar operaciones destructivas | `CasaDeModas` (`guardarPrenda`, `guardarCliente`...), `Dialogo.confirmar()` | P04, P05 |
| M20 | Conteos, estado de guardado, exportar JSON, importar con validación y confirmación, restablecer semillas | `VistaAdminDatos`, barra de estado | P10 |

## Proyecto integrador v4.0: competencias T

| ID | Competencia | Evidencia |
|---|---|---|
| T01 | HTML semántico, CSS responsive, JS nativo con módulos ES | `index.html` (`header`, `nav`, `main`, `footer`), `type="module"`, `import`/`export` en todos los archivos de `js/` |
| T02 | DOM dinámico, eventos, arrays (búsqueda, filtro, orden, agregación), componentes reutilizables | `componentes/dom.js` (`el`), `TarjetaPrenda`, `Filtros`, `Formulario`; `filter`, `sort`, `reduce` en catálogos e indicadores |
| T03 | Clases con constructores, campos privados, getters y métodos validados; IDs estables | Todas las clases de `js/modelo/` usan `#campos`, getters y setters con `Validacion.js`; los ids no tienen setter |
| T04 | Herencia justificada, `super`, sobrescritura y polimorfismo | `PrendaGala`, `PrendaNovia` y `PrendaXV` extienden `Prenda`; `Tecnica`, `Evento` y `Articulo` extienden `ContenidoEditorial`; sobrescriben `detallesEspecificos()`, `tipoConfigurable`, `metaTarjeta()` y `toJSON()` (con `super.toJSON()`) |
| T05 | Colaboración entre objetos y reglas fuera del DOM | `CasaDeModas` relaciona todas las entidades; las vistas solo llaman a sus métodos mediante `EstadoAplicacion.ejecutar()` |
| T06 | Promesas, `fetch`, `async/await` con `try/catch/finally`; estados de carga, éxito, error y recuperación | `servicios/ClienteHttp.js`, `MonedaService`, `PaisesService`, `DatosService`; «Consultando…», Reintentar y respaldo en Atelier y Salón |
| T07 | Semillas JSON por `fetch` desde HTTP con todas las entidades (2 o más citas y una cotización con encargo) | `data/semillas.json` (4 citas, 2 cotizaciones, COT-001 con ENC-001), `DatosService` |
| T08 | Estado versionado en `localStorage`; reconstrucción con constructores o fábricas; no repoblar arreglos vacíos | `StorageService` (`version: 1`), `CasaDeModas.desdeJSON()`, `Prenda.desdeJSON()` | 
| T09 | JSON corrupto, fallo de almacenamiento, importación validada que conserva el estado previo, exportar y restablecer | `StorageService.cargar()` y `apartarDanado()`, `EstadoAplicacion.iniciar()`, `VistaAdminDatos` (P10) |
| T10 | Dos APIs REST útiles, validación HTTP y de estructura, timeout, errores, reintento y respaldo | Frankfurter (conversión) y CountriesNow (países); `docs/apis.md` (P09) |

## Especificación: requisitos funcionales (RF) y técnicos (RT)

| ID | Cumplimiento |
|---|---|
| RF-01 a RF-03 | Un solo `index.html`. Encabezado, menú, área principal y barra de estado se crean una vez. Las 11 opciones van en el orden obligatorio. Backstage tiene control, menú y «Volver a la Maison» propios. |
| RF-04 | En escritorio la app ocupa el alto de la ventana y solo se desplaza el panel central. En móvil el menú es plegable, el panel usa una columna y el zoom no está bloqueado. |
| RF-05 | Marfil, negro y dorado; serif editorial (Bodoni Moda) y sans legible (Jost); imágenes en proporción 3:4; estados hover y focus; íconos con texto. |
| RF-MAI-01 a 04 | `VistaMaison`: identidad, directora creativa ficticia, 3 accesos, 3 destacados del catálogo y contadores calculados. |
| RF-COL-01 a 04 | `VistaColecciones` y `VistaColeccion`: filtros AND por división, temporada y año; orden por nombre o año; conteo, Limpiar filtros y estado vacío. |
| RF-HC, RF-BRI, RF-XV | `VistaHauteCouture`, `VistaBridal` y `VistaQuinceanera` (subclases de `VistaCatalogo`); temáticas XV ×2; citas XV con persona adulta responsable. |
| RF-ATL-01 a 05 | `VistaAtelier`: 7 pasos con Anterior y Siguiente, validación por paso, aviso al salir con cambios (conservar, descartar o seguir), boceto SVG, conversión y guardado. |
| RF-SAV, RF-RUN, RF-JOU | `VistasEditoriales.js`: filtros, detalle con Volver, galería con contador y límites, calendario cronológico, enlaces externos seguros (`rel="noopener noreferrer"`) y texto con `textContent`. |
| RF-SAL-01 a 04 | `VistaSalon`: formulario completo, horario L–S 10:00–17:00, rechazo de pasado y de duplicados, resumen con aclaración de solicitud local y limpieza del formulario solo tras guardar. |
| RF-MIM-01 a 05 | `VistaMiMaison`: pestañas accesibles (`role="tablist"`), favoritos, cotizaciones (abrir, duplicar, eliminar), citas (cancelar) y encargos con 8 etapas. |
| RF-ADM-01 a 07 | Backstage: tablas con búsqueda y filtros; formularios con Guardar, Cancelar y Limpiar; modo de edición visible; errores junto al campo; confirmaciones; refresco sin recargar. |
| RF-API-01 a 04 | `MonedaService` con URL configurable, timeout de 15 s, «Cargando», botón deshabilitado, Reintentar, respaldo por moneda y respuestas obsoletas ignoradas. |
| RT-01 | Módulos ES; `GestorVistas` con `render()`, `replaceChildren()`, `mount()`/`unmount()` y liberación de escuchas y solicitudes (`Vista.escuchar`, `AbortController`). |
| RT-02 y RT-03 | `StorageService` con clave `solenne-atelier-v5` versionada, `toJSON` y fábricas, datos corruptos y cuota agotada. |
| RT-04 | `createElement` y `textContent` (`dom.js`). El SVG del boceto solo usa valores de listas cerradas y se convierte con `DOMParser` (`image/svg+xml`). Sin frameworks. |
| RT-05 | Rutas relativas; ejecución con Live Server; publicación en HTTPS estático (instrucciones en README). |
| RNF-01 a 06 | Probado en 1440×900, 1024×768 y 390×844, sin errores de consola (P12). Fotografías de Pexels comprimidas (`auto=compress`, 900 a 1600 px de ancho); se pueden descargar a `recursos/fotos/` con `herramientas/descargar-fotos.mjs`. Lighthouse: se ejecuta sobre la versión publicada (ver `docs/pruebas.md`). |

## Lo obligatorio y lo adicional

| Adicional (no exigido) | Dónde |
|---|---|
| Asesor Solenne (innovación) | `docs/innovacion.md` |
| Catálogo de fotos centralizado, con opción de copias locales | `core/Fotos.js`, `herramientas/descargar-fotos.mjs` |
| Disponibilidad de horarios en el formulario de citas (marca los ocupados) | `VistaSalon.js` |
| Simulación controlada de fallos de API para la defensa | Backstage, *Gestión de datos* |
| Generador de semillas que valida con el mismo modelo | `herramientas/generar-semillas.mjs` |
