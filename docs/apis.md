# Documentación de APIs (T10, RF-API-01 a RF-API-04)

Las dos APIs se consumen con `fetch`, `async/await` y `try/catch/finally` desde `js/servicios/ClienteHttp.js`. El tiempo límite es de **15 segundos**, con `AbortController`. Ninguna usa claves privadas.

## 1. Frankfurter: conversión de moneda

| Dato | Valor |
|---|---|
| Proveedor | Frankfurter, API pública con datos del Banco Central Europeo (https://frankfurter.dev) |
| Clase | `MonedaService` (`js/servicios/MonedaService.js`); URL base configurable en el constructor |
| Endpoint | `GET https://api.frankfurter.dev/v1/latest?base=MXN&symbols=USD` (o `EUR`) |
| Parámetros | `base=MXN` (moneda de origen), `symbols=USD` o `EUR` (moneda destino) |
| Respuesta | `{ "amount": 1.0, "base": "MXN", "date": "2026-12-03", "rates": { "USD": 0.05412 } }` |
| Uso funcional | En el Atelier: el total en MXN se multiplica por la tasa y se guarda con la cotización (moneda, tasa, resultado, fecha de referencia, fuente, fecha de consulta y origen). |
| Validaciones | `respuesta.ok`; `base === "MXN"`; tasa numérica, finita y mayor que cero para la moneda pedida; `date` presente. |
| Caché | `localStorage["solenne-cache-tasas"]`, separada de los datos de negocio. Guarda la última tasa válida por moneda. |
| Respaldo | Si falla, el botón «Usar la última tasa guardada (fecha)» usa la tasa guardada y la marca como *tasa de respaldo* con su fecha de consulta. Sin respaldo, se muestra «Conversión no disponible» y se mantiene el total en MXN. |
| Concurrencia | Cada consulta lleva un número. Las respuestas de consultas anteriores se ignoran, y al cambiar de moneda o salir de la vista se aborta la solicitud. |
| Fecha de prueba | 4 de diciembre de 2026. Endpoint confirmado en la documentación oficial (la v1 sigue disponible aunque existe una v2). Las pruebas automatizadas usan respuestas controladas con la misma forma JSON. |
| Limitaciones | La tasa se publica una vez por día hábil (alrededor de las 16:00 CET). No es una tasa bancaria para pagos. |

## 2. CountriesNow: catálogo de países

| Dato | Valor |
|---|---|
| Proveedor | CountriesNow, gratuito y sin clave (https://countriesnow.space) |
| Clase | `PaisesService` (`js/servicios/PaisesService.js`); URL configurable |
| Endpoint | `GET https://countriesnow.space/api/v0.1/countries/codes` |
| Parámetros | Ninguno |
| Respuesta | `{ "error": false, "msg": "...", "data": [{ "name": "Mexico", "code": "MX", "dial_code": "+52" }, …] }` |
| Normalización | Cada país se convierte a `{ codigo, nombre, lada, bandera }`. El nombre en español se obtiene con `Intl.DisplayNames("es-MX")` a partir del código ISO; la bandera se arma con el código. Los registros incompletos o repetidos se descartan y la lista se ordena alfabéticamente. |
| Uso funcional | En Salón Privado llena la lista *País de residencia*. Al elegir un país se propone su lada en el teléfono; el país se guarda en el cliente. |
| Validaciones | `respuesta.ok`; `error` no debe ser `true` y `data` debe ser un arreglo con al menos 10 países válidos. |
| Caché | `localStorage["solenne-cache-paises"]`, separada de los datos de negocio. |
| Respaldo | Primero la lista guardada (con su fecha) y, si no existe, una lista local de 8 países. La pantalla indica cuál se usa y ofrece **Reintentar**. |
| Fecha de prueba | 6 de diciembre de 2026 (documentación y respuestas controladas). |
| Por qué no REST Countries | Era el proveedor original, pero desde 2026 REST Countries bloquea las peticiones hechas desde el navegador (error CORS) si no se envía una clave privada autorizada para el origen. La especificación prohíbe incrustar claves, así que se cambió de proveedor; el código solo cambió en `PaisesService`. |
| Limitaciones | Es un servicio comunitario y puede tener caídas. Por eso existe la lista local. |

## 3. Manejo de errores

| Tipo (`ErrorServicio.tipo`) | Cuándo ocurre | Mensaje |
|---|---|---|
| `red` | Sin conexión o bloqueo CORS | «No hay conexión con el servicio (red o CORS).» |
| `tiempo` | Más de 15 s sin respuesta | «El servicio tardó más de 15 segundos en responder.» |
| `http` | Código 4xx o 5xx | «El servicio respondió con el código HTTP 503.» |
| `json` | El cuerpo no es JSON | «La respuesta del servicio no es JSON válido.» |
| `datos` | JSON sin la tasa o lista esperada | «La respuesta no trae una tasa válida para la moneda pedida.» |
| `cancelado` | El usuario cambió de moneda o salió de la vista | Se ignora en silencio |

## 4. Cómo demostrar un fallo en la defensa

- **Opción A:** en Backstage, *Gestión de datos*, en *Prueba de APIs*, elige «Simular falta de conexión», «Simular error HTTP 503» o «Simular respuesta inválida». La barra de estado muestra «APIs: Simulación de fallo».
- **Opción B:** en las herramientas del navegador (F12), pestaña *Network*, marca *Offline* y pulsa *Convertir* en el Atelier.
- **Opción C:** en *Network*, clic derecho sobre la solicitud y elige *Block request URL*.
