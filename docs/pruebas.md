# Matriz de pruebas

Ejecutadas el 04/12/2026 con Playwright (Chromium) contra `http://localhost` (servidor HTTP local), zona horaria America/Mexico_City.
**Resultado: 17 de 17 pruebas aprobadas. Errores de consola inesperados: ninguno.**

Las APIs externas se probaron con respuestas controladas que tienen la misma forma JSON que el servicio real (éxito, HTTP 503, sin red, respuesta incompleta), porque el equipo de pruebas no tiene salida a internet. En la defensa se puede repetir con la API real y con la simulación de fallos de Backstage (ver `docs/apis.md`).

| ID | Acción y datos de entrada | Resultado esperado | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|---|
| P01 | Recorrer las 11 opciones del menú público | Solo cambia el panel central; menú, título contextual y barra de estado coherentes; sin recarga | 11 vistas sin recarga (marca en window conservada=True); opción activa marcada en todas; títulos: La Maison, Colecciones, Haute Couture, Bridal Couture, Quinceañera Couture, Atelier Privé, Savoir-Faire, Runway Experience, Fashion Journal, Salón Privado, Mi Maison | Aprobado | [captura](evidencias/P01-spa-mi-maison.png) |
| P02 | Verificar 28 prendas, 6 colecciones y combinar Temática=Celestial Dreams + Color=Azul royal | 8 gala, 8 novia, 12 XV, 6 colecciones; filtro AND con 1 resultado | {'haute-couture': '8 de 8 diseños', 'bridal': '8 de 8 diseños', 'quinceanera': '12 de 12 diseños', 'colecciones': '6 de 6 colecciones'}; combinado: 1 de 12 diseños (Vía Láctea) | Aprobado | [captura](evidencias/P02-filtros-combinados.png) |
| P02b | Buscar un texto inexistente y pulsar Limpiar filtros | Mensaje de estado vacío y recuperación del catálogo completo | «Ningún diseño coincide con la búsqueda y los filtros elegidos.»; después de limpiar: 12 de 12 diseños | Aprobado | [captura](evidencias/P02-estado-vacio.png) |
| P03 | Abrir ficha, guardar favorito dos veces y volver | Sin duplicados; Volver conserva búsqueda y filtros | Ficha Luna Champagne; tras 1er clic aparece 1 vez, tras 2º clic 0 (se quita); agregar dos veces en el modelo deja 1; al volver: temática=Celestial Dreams, 2 de 12 diseños | Aprobado | [captura](evidencias/P03-ficha-favorito.png) |
| P04 | Crear HC-009, editar su precio, desactivarla e intentar duplicar HC-001 | Catálogo e indicadores se actualizan; código duplicado rechazado junto al campo | Tras alta: 9 de 9 diseños; precio editado a $21,500.00; tras desactivar: 8 de 8 diseños; indicador «28 prendas activas»; error: «Ya existe una prenda con el código HC-001.» | Aprobado | [captura](evidencias/P04-codigo-duplicado.png) |
| P05 | Eliminar y desactivar la colección COL-G01, que tiene prendas | Operación rechazada sin cambios parciales | Eliminar: «No se puede eliminar No se puede eliminar: tiene 5 prenda(s) asociada(s). Reasígnalas o elimínalas primero. ¿Quieres desactivarlo para ocultarlo del á»; desactivar: rechazado; datos idénticos antes y después: True | Aprobado | [captura](evidencias/P05-coleccion-referenciada.png) |
| P06 | XV desde cero + tul bordado + cristales + tiara + a medida; quitar tiara; cambiar a Traje | $33,800.00; sin tiara $32,000.00; el cambio de tipo retira extras incompatibles con aviso | Total $33,800.00 MXN; sin tiara $32,000.00 MXN; aviso: «Al cambiar a Traje se retiró lo que no es compatible: silueta Princesa, escote Corazón, Cristales, Tiara.»; validación de paso: «El tipo de prenda debe ser una de estas opciones: Gala, Novia, XV, Cóctel, Traje.»; medidas: «Busto o pecho (cm) debe estar entre 30 y 250.» | Aprobado | [captura](evidencias/P06-cambio-tipo.png) |
| P06b | Guardar cotización XV (sin confección a medida) con conversión a USD | Cotización con ID, fecha, copia de configuración, desglose, total y conversión | COT-003 total $28,800 MXN; conversión 1558.66 USD con tasa 0.05412 (2026-12-03) | Aprobado | [captura](evidencias/P06b-cotizacion-guardada.png) |
| P07 | Fecha pasada; cita válida el 2026-12-07 11:00; repetir horario; cancelar y volver a reservar | Fecha pasada y horario duplicado rechazados; cancelar libera el horario | Pasada: «Elige una fecha y hora futuras.»; registrada CIT-005 (Pendiente); duplicado: «Ese horario ya está reservado. Elige otra hora.»; tras cancelar la opción vuelve a «11:00» y se registra otra cita | Aprobado | [captura](evidencias/P07-horario-duplicado.png) |
| P08 | Completar las 5 etapas restantes de ENC-001 e intentar avanzar otra vez | Progreso 100 %, estado Entregado, sin más avances; Mi Maison coincide | 5 avances; «8 de 8 etapas, 100%»; botón deshabilitado=True; avance extra: «El encargo ya fue entregado; no admite más cambios.»; Mi Maison muestra 100% | Aprobado | [captura](evidencias/P08-mi-maison-encargo.png) |
| P09 | Convertir a EUR; simular HTTP 503, sin red, JSON incompleto, sin respaldo; países con error 500 | Tasa, fecha, fuente y resultado; mensajes claros, Reintentar, respaldo identificado o conversión no disponible; países con lista local | Éxito: 1,339.20 EUR; 503: «No se pudo obtener la tasa: El servicio respondió con el código HTTP 503.»; respaldo identificado; red: «No se pudo obtener la tasa: No hay conexión con el servicio (red o CORS).»; inválida: «No se pudo obtener la tasa: La respuesta no trae una tasa válida para la moneda pedida.»; sin respaldo: conversión no disponible; países: «Lista local El servicio respondió con el código HTTP 500. Se…» y al reintentar «Servicio en línea Lista de 11 países obtenida de REST Countr» | Aprobado | [captura](evidencias/P09-error-http-respaldo.png) |
| P10 | Recargar; importar respaldo con referencia rota; corromper localStorage; dejar artículos vacíos | Datos conservados; importación rechazada sin cambios; JSON inválido recuperado con aviso; arreglo vacío no se repuebla | Tras recargar: idénticos=True (2 favoritos de Mariana, 6 citas, 3 cotizaciones); importación: «No se importó el respaldo La prenda HC-001 apunta a la colección COL-NO-EXISTE, que no existe. Los datos actuales se conservaron sin cambios. Entendido»; sin cambios=True; aviso: «Atención Los datos guardados no son JSON válido. Se restauraron los datos de demostración …»; copia apartada; artículos vacíos se conservan vacíos | Aprobado | [captura](evidencias/P10-json-corrupto.png) |
| P11 | Filtrar técnicas por Bordado y abrir el diseño relacionado; eventos próximos y galería; buscar artículo | Detalles abren en el panel central y Volver regresa con filtros; galería con contador y límites | Técnicas: 1 de 6 técnicas → Bordado a mano con hilo metálico → Brasa → volver; eventos próximos: 2 de 4 eventos; galería: Anterior deshabilitado al inicio, «Imagen 3 de 3» y Siguiente deshabilitado al final; artículo «Bordados que cuentan de dónde venimos» | Aprobado | [captura](evidencias/P11-evento-galeria.png) |
| INN-1 | Asesor: XV, $30,000, azul royal, princesa, estilo clásico | Tres sugerencias ordenadas por puntaje con razones | [('Corona de Zafiro', '95 de 100'), ('Vía Láctea', '80 de 100'), ('Primer Vals', '70 de 100')] | Aprobado | [captura](evidencias/INN-asesor-caso-normal.png) |
| INN-2 | Asesor: presupuesto de $5,000 (caso límite) | Sin resultados y sugerencia concreta | Sugerencias para ti  No encontramos diseños de Quinceañera Couture hasta $5,500.00 MXN.  El diseño más accesible de esta división cuesta 19,800 MXN (Flor de Dur | Aprobado | [captura](evidencias/INN-asesor-caso-limite.png) |
| INN-3 | Asesor: evento en 20 días (2026-12-24) | Los diseños sobre pedido pierden puntos; se priorizan los disponibles | Sugerencias: ['Primer Vals', 'Corona de Zafiro', 'Jardín Secreto']; aparece la razón «Está disponible para tu fecha» o la penalización por tiempo | Aprobado | [captura](evidencias/INN-asesor-fecha-cercana.png) |
| P12 | Recorrer 8 vistas en 1440×900, 1024×768 y 390×844; navegar con teclado | Sin desbordamiento horizontal; enlace para saltar al contenido; foco visible | Desbordes: {'1440×900': [], '1024×768': [], '390×844': []}; primer Tab: «Saltar al contenido»; Enter lleva el foco a #contenido | Aprobado | [captura](evidencias/P12-390x844-maison.png) |

## Pruebas unitarias del modelo

Además se ejecutaron 25 pruebas directas sobre las clases de `js/modelo/` con Node.js (sin navegador). Todas fueron aprobadas.

- Tarifario:
    - 33,800 y 32,000;
    - no se cobra lo incluido;
    - un tejido nuevo cobra su suplemento;
    - retirar lo incluido no descuenta.
- Cambio de tipo: retira la silueta, el escote y los detalles incompatibles.
- Citas:
    - fecha pasada, domingo y 18:00 rechazados;
    - duplicado rechazado;
    - cancelar libera el horario;
    - el correo se reutiliza sin distinguir mayúsculas.
- Encargos: entrega terminal y un solo encargo por cotización.
- Integridad:
    - colección con prendas: no se elimina ni se desactiva, y no hay cambios parciales;
    - código duplicado y colección de otra división rechazados.
- Datos:
    - correo único;
    - un cliente con historial no se borra;
    - favoritos sin duplicados.
- Persistencia:
    - la cotización es una copia independiente;
    - importar datos inválidos falla;
    - los arreglos vacíos válidos se conservan;
    - el ida y vuelta por JSON da el mismo resultado.
- Polimorfismo: la misma llamada da resultados distintos según la división y el tipo de contenido.

## Lighthouse (RNF-05)

| Categoría | Puntuación | Objetivo |
|---|---|---|
| Rendimiento | 84 | 80 |
| Accesibilidad | 100 | 90 |
| Buenas prácticas | 100 | |

Medido en local con la simulación móvil de Lighthouse. Primer contenido visible: 1.2 s; mayor contenido visible: 4.5 s; desplazamiento de diseño: 0.005.

El mayor contenido visible tarda porque los módulos ES se descargan por separado; no se usa empaquetador para no ocultar la estructura que se evalúa. El informe completo está en `docs/lighthouse/informe.report.html`. Repetirlo sobre la URL publicada en HTTPS antes de entregar.

## Tamaños probados (RNF-01)

1440×900, 1024×768 y 390×844, sin desplazamiento horizontal en La Maison, Quinceañera, Atelier, Salón, Mi Maison, Asesor, Diseños y Citas de Backstage (P12). Capturas `P12-*`.
