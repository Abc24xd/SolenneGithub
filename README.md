# Solenne 2.0: casa de alta costura (proyecto integrador)

Aplicación Front-End de una sola página (SPA) para una casa de modas **ficticia** especializada en gala, novia y XV años. Proyecto integrador de **Introducción al Desarrollo Web Interactivo (AAD-2501)**, Instituto Tecnológico de Zitácuaro.

**Equipo:**

- Carlos Daniel Guzmán Morales, matrícula 22650324
- Bryan Sánchez Domínguez, matrícula 22650281

> Prototipo académico. Solenne es una marca inventada; las personas, precios, eventos y citas son ficticios. Backstage es una simulación accesible, no un panel protegido. `localStorage` no comparte datos entre dispositivos.

## Novedades de la versión 2.0 (web moderna)

Todo sigue hecho con HTML, CSS y JavaScript sin frameworks ni bibliotecas.

| Función | Cómo se usa | Tecnología | Archivos |
| --- | --- | --- | --- |
| Aplicación instalable y sin internet (PWA) | Botón «Instalar app» del encabezado (Chrome o Edge). Después de la primera visita abre sin conexión | Web App Manifest y Service Worker con Cache API | `manifest.webmanifest`, `sw.js`, `herramientas/generar-sw.mjs` |
| Modo oscuro | Botón ☾ / ☀ del encabezado. Se recuerda; la primera vez sigue al sistema | Variables CSS, `prefers-color-scheme`, `localStorage` | `js/core/Tema.js`, `css/estilos.css` |
| Transiciones entre vistas | Automáticas al cambiar de pestaña; se apagan con «reducir movimiento» | View Transitions API | `js/core/GestorVistas.js`, `css/layout.css` |
| Buscador global | **Ctrl + K** (⌘ + K en Mac), **/** o el botón «Buscar». Flechas y Enter | `<dialog>`, rol `combobox`, búsqueda sin acentos | `js/componentes/BuscadorGlobal.js` |
| Comparador de diseños | Botón «Comparar» en las tarjetas y fichas (hasta 3) y la barra flotante | Patrón observador, `sessionStorage` | `js/core/Comparador.js`, `js/componentes/BarraComparar.js` |
| Visor con zoom | Clic en la foto de una ficha o evento; flechas, tecla Z para acercar | `<dialog>`, `transform: scale` que sigue al cursor | `js/componentes/Visor.js` |
| Compartir cotización | En Mi Maison → Cotizaciones: WhatsApp, menú «Compartir» del sistema o «Descargar PDF» | Enlace `wa.me`, Web Share API, `window.print()` con hoja de impresión | `js/componentes/CompartirCotizacion.js`, `css/moderno.css` |

**Sobre el modo sin conexión.** El service worker solo funciona servido por `http://` (Live Server sí; abrir el archivo con doble clic no). Usa «primero la red»: con internet siempre se ve la versión más nueva, y sin internet se usa la copia guardada. Si se agregan o renombran archivos, se vuelve a generar la lista con `node herramientas/generar-sw.mjs`. Sin conexión no hay tipo de cambio ni lista de países (la app ya avisa), y el video no se guarda por su tamaño.

## Cómo ejecutarlo

La aplicación usa módulos ES y carga sus datos con `fetch`, así que **necesita un servidor HTTP**. Abrir `index.html` con doble clic (protocolo `file://`) mostrará un aviso.

1. Abre la carpeta `solenne-atelier` en Visual Studio Code.
2. Clic derecho sobre `index.html` y elige **Open with Live Server**.
3. También funciona con Python: `python -m http.server 8000` dentro de la carpeta, y abre `http://localhost:8000`.

Para publicarla en HTTPS estático (por ejemplo GitHub Pages): sube la carpeta a un repositorio, activa *Settings → Pages* con la rama `main` y la carpeta raíz. Todas las rutas son relativas.

## Identidad (M03)

| Elemento | Valor |
|---|---|
| Nombre | Solenne |
| Lema | «Cada puntada cuenta una historia.» |
| Historia | Taller de bordado familiar fundado en 2012 en Zitácuaro, Michoacán (ficticio) |
| Directora creativa | Renata Albarrán (personaje ficticio) |
| Paleta | Marfil `#F8F5ED`, negro `#141414`, dorado `#B69A60` (acento) |
| Tipografía | Bodoni Moda (títulos, serif editorial) y Jost (texto y controles) |
| Logotipo | Monograma «S» propio en SVG |

**Decisiones de diseño:**

- El dorado `#B69A60` solo se usa en líneas y adornos, porque sobre marfil no alcanza contraste AA para texto. Para texto dorado se usa `#7A6128`, con contraste 5:1.
- El menú lateral agrupa las 11 opciones en el orden obligatorio: La casa, Universo Couture, Arte y creación y Experiencia privada.
- Backstage tiene su propio menú oscuro, para que se note que es otro entorno.
- Las imágenes de los diseños, colecciones, técnicas, eventos y artículos se generaron con **Leonardo AI** a partir del texto de cada uno (color, silueta, tela y detalles), y están en `recursos/fotos/ia/` con el nombre de su id (`HC-001.jpg`). Cada diseño muestra la imagen completa y un acercamiento (`HC-001-detalle.jpg`); cada evento muestra su imagen y la de la colección que presenta. La portada de La Maison muestra el video de la pasarela (`recursos/video/pasarela.mp4`), generado también con Leonardo AI.
- Todas las fotos se definen en un solo archivo, `js/core/Fotos.js`. Para cambiar una foto, se cambia ahí el número de Pexels o se escribe la ruta de un archivo propio en `recursos/fotos/` (por ejemplo, una imagen generada con Leonardo AI), y luego se ejecuta `node herramientas/generar-semillas.mjs`.
- Para trabajar sin internet o entregar con imágenes locales: `node herramientas/descargar-fotos.mjs` descarga todas las fotos a `recursos/fotos/` y cambia el proyecto a rutas locales. Después, en Backstage, *Restablecer datos de demostración*.
- El boceto del Atelier sigue siendo un dibujo SVG generado en vivo, porque cambia con cada elección (silueta, color, detalles).

## Estructura

```
solenne-atelier/
├── index.html                 Único documento (encabezado, menú, área principal, barra de estado)
├── css/
│   ├── estilos.css            Identidad visual y componentes
│   ├── layout.css             Estructura de escritorio (alto de ventana, paneles)
│   └── responsive.css         1440×900, 1024×768 y 390×844
├── data/semillas.json         Datos iniciales (se cargan con fetch)
├── js/
│   ├── app.js                 Arranque, rutas, menús y barra de estado
│   ├── core/                  GestorVistas, EstadoAplicacion, Marca
│   ├── modelo/                Clases de dominio y reglas (sin DOM)
│   ├── servicios/             StorageService, DatosService, MonedaService, PaisesService, ClienteHttp
│   ├── componentes/           dom, TarjetaPrenda, Filtros, Formulario, Dialogo, Galeria, Avisos, Boceto
│   └── vistas/                Una clase por módulo y ficha; admin/ para Backstage
├── recursos/
│   ├── imagenes/marca/        Logotipo y favicon (SVG)
│   ├── fotos/                 Copias locales de las fotos (las crea descargar-fotos.mjs)
│   └── fuentes/               Bodoni Moda y Jost (OFL)
├── herramientas/              Generador de semillas (valida con el mismo modelo) y descarga de fotos
└── docs/                      Matriz de cumplimiento, pruebas, APIs, innovación y evidencias
```

## Modelo de clases

```
CasaDeModas ─┬─ Map<Prenda> ◄──── PrendaGala, PrendaNovia, PrendaXV   (herencia «es un»)
             ├─ Map<Coleccion>
             ├─ Map<Cliente>
             ├─ Map<Cita>
             ├─ Map<Cotizacion> ── copia de Configuracion + desglose del Tarifario
             ├─ Map<Encargo> ───── cotizacionId, clienteId
             └─ Map<Tecnica | Evento | Articulo> ◄── ContenidoEditorial   (herencia «es un»)
AsesorVirtual (innovación) usa Prenda[] y favoritos
```

- **Encapsulamiento:** todos los atributos son privados (`#campo`) y se exponen con getters. Los cambios pasan por setters o métodos que validan (`set precioBase`, `confirmar()`, `avanzar()`). Las consultas devuelven arreglos nuevos, nunca los `Map` internos.
- **Herencia justificada:**
  - Un vestido de novia *es una* prenda con cola y escote. Un vestido de XV *es una* prenda con temática y características propias.
  - Una técnica, un evento y un artículo *son* contenido editorial: comparten id, título e imagen.
  - Las subclases llaman a `super(datos)` y validan sus propios campos.
- **Polimorfismo observable:**
  - `prenda.detallesEspecificos()` llena la misma ficha con datos distintos según la división.
  - `prenda.tipoConfigurable` hace que un cóctel o un traje usen otras reglas en el Atelier.
  - `contenido.metaTarjeta()`, `tipo` y `prendasRelacionadas()` permiten listar los tres tipos editoriales con el mismo código.
  - En la interfaz, `VistaCatalogo` y sus tres subclases sobrescriben `definirFiltros()` y `coincideFiltros()`.
- **Colaboración:** `CasaDeModas` relaciona prendas con colecciones, citas con clientes, cotizaciones con prendas y encargos con cotizaciones. Las reglas viven en el modelo, nunca en el DOM.
- **Reconstrucción:**
  - `CasaDeModas.desdeJSON()` y `Prenda.desdeJSON()` (fábrica) reconstruyen instancias.
  - Cada clase tiene `toJSON()` explícito.

## Reglas propias del negocio

| Regla | Valor |
|---|---|
| Horario de citas | Lunes a sábado, inicios de 10:00 a 17:00, citas de 60 minutos |
| Citas | No se aceptan fechas pasadas ni dos citas activas (pendiente o confirmada) en el mismo horario. Cancelar libera el horario. Solo se confirma una cita pendiente futura y solo se marca realizada una confirmada cuya hora ya pasó. |
| Clientes | Correo único sin distinguir mayúsculas. Al registrar una cita se reutiliza el cliente por correo y se pide confirmación antes de cambiar sus datos. No se borra un cliente con historial. |
| Encargos | Ocho etapas: consulta, aprobación, medidas, confección, primera prueba, acabados, prueba final y entrega. Se avanza una a la vez y la entrega es terminal. Progreso = etapas completadas / 8 × 100. Máximo un encargo por cotización. |
| Tarifario | El de la especificación (sección 16). Ejemplo verificado: XV + tul bordado + cristales + tiara + a medida = $33,800.00; sin tiara, $32,000.00. |
| Desde una prenda | Se usa su precio base. No se cobra de nuevo el tejido ni los detalles que incluye; un tejido nuevo cobra su suplemento completo; quitar un detalle incluido no descuenta. |
| Integridad | Una prenda con historial se desactiva en lugar de borrarse. No se desactiva una colección con prendas activas, no se elimina una colección con prendas y no se cambia su división si ya tiene prendas. Toda operación valida antes de modificar. |

## APIs REST

| Servicio | Uso en la aplicación | Endpoint |
|---|---|---|
| Frankfurter (BCE) | En el Atelier, al elegir USD o EUR y pulsar **Convertir**, todo el desglose y el total de la cotización se muestran en esa moneda (con MXN se ven en pesos). La conversión se guarda con la cotización. | `https://api.frankfurter.dev/v1/latest?base=MXN&symbols=USD` |
| CountriesNow | Llena la lista de países del Salón Privado y propone la lada del teléfono. Nombres en español con `Intl.DisplayNames`. | `https://countriesnow.space/api/v0.1/countries/codes` |

Ambas usan `fetch` con `async/await`, tiempo límite de 15 s (`AbortController`) y validación de `respuesta.ok` y de la estructura. Distinguen errores de red, HTTP, JSON y datos, y ofrecen **Reintentar**. Las respuestas obsoletas se ignoran.

Cada una guarda su caché en una clave separada de los datos de negocio (`solenne-cache-tasas`, `solenne-cache-paises`). Si una API falla, la aplicación ofrece un respaldo identificado con su fecha. Detalle completo en `docs/apis.md`.

## Persistencia

- **Dónde se guarda:** todo el estado de negocio está en `localStorage`, bajo la clave `solenne-atelier-v5`, como `{ version, guardadoEn, datos, preferencias }`.
- **Primera carga:** las semillas se cargan solo si no hay datos guardados. Un arreglo vacío válido no se repuebla.
- **Datos dañados:** si el JSON está dañado, se aparta una copia en `solenne-atelier-v5-danado`, se restauran las semillas y se avisa.
- **Sin espacio:** si el almacenamiento está lleno, la barra de estado indica «Solo en memoria».
- **Respaldo:** desde Backstage, en *Gestión de datos*, se puede exportar un respaldo JSON, importarlo (se valida todo antes de reemplazar) y restablecer los datos de demostración.

## Innovación: Asesor Solenne

Recomienda tres diseños según evento, presupuesto, fecha, colores, silueta y estilo, y explica cada punto. Está en el menú, en *Experiencia privada*, y su ficha técnica está en `docs/innovacion.md`.

## Licencias y créditos

- **Código, logotipo y boceto SVG:** elaboración propia del equipo.
- **Fotografías:** Pexels (https://www.pexels.com/license/), autores acreditados en cada foto en su página de Pexels; números de foto en `js/core/Fotos.js`.
- **Fuentes:** Bodoni Moda y Jost, con licencia SIL Open Font License 1.1 (archivos en `recursos/fuentes/`).
- **Datos de tipos de cambio:** Frankfurter, datos públicos del Banco Central Europeo.
- **Catálogo de países:** CountriesNow, API gratuita sin clave. Sustituye a CountriesNow, que desde 2026 bloquea las peticiones del navegador sin una clave privada.
- **Artículos de Fashion Journal:** contenido original. Los de historia y diseñadores enlazan su fuente en Wikipedia.
- **Herramientas de asistencia:** el desarrollo se apoyó en un asistente de IA. El equipo revisó, probó y puede explicar y modificar el código entregado.

## Documentación adicional

- `docs/matriz-cumplimiento.md`: requisitos M01–M20, T01–T10, RF y RT con su ubicación.
- `docs/pruebas.md`: pruebas P01–P12 e innovación, con resultados y evidencias.
- `docs/apis.md`: proveedores, parámetros, respuestas, errores y fechas de prueba.
- `docs/innovacion.md`: ficha de innovación.
