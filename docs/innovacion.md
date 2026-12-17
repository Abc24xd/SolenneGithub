# Ficha de innovación: Asesor Solenne

**Ubicación:** menú *Experiencia privada*, opción *Asesor Solenne (nuevo)*. Código en `js/modelo/AsesorVirtual.js` (lógica) y `js/vistas/VistaAsesor.js` (interfaz).

## Necesidad

Con 28 diseños, tres divisiones y varios filtros, una clienta que no sabe qué buscar tiene que revisar muchas fichas. Los filtros solo responden sí o no: un vestido que cuesta un poco más del presupuesto, o que tiene otro color pero todo lo demás encaja, simplemente desaparece.

**A quién beneficia:**

- A la clienta, que obtiene tres opciones explicadas en segundos.
- A la casa, que lleva a la clienta a la ficha, al Atelier o a una cita con un diseño concreto.

## Solución

La clienta indica:

- el tipo de evento,
- su presupuesto máximo,
- la fecha del evento (opcional),
- hasta tres colores,
- una silueta,
- un estilo (clásico, romántico, moderno, tradicional mexicano o glamuroso).

El asesor devuelve los **tres** diseños activos con mayor afinidad, cada uno con su puntaje de 0 a 100 y la lista de razones con los puntos que sumó o restó. Desde cada sugerencia se puede ver la ficha o personalizarla en el Atelier. Las respuestas se guardan por perfil y se vuelven a mostrar al regresar.

## Algoritmo (puntaje ponderado explicable)

1. **Filtrar:** se toman las prendas activas de la división elegida con precio ≤ presupuesto × 1.10.
2. **Puntuar** cada candidata:

| Criterio | Puntos |
|---|---|
| Precio dentro del presupuesto | +30 (si excede menos de 10 %: +10) |
| Color entre los preferidos | +25 (sin preferencia: +10) |
| Silueta igual a la preferida | +20 (sin preferencia: +10) |
| Estilo: palabras clave en nombre, temática, categoría, inspiración, descripción y material | +15 |
| Tiempo: «Disponible», o «Sobre pedido» con ≥ 60 días | +10 |
| Tiempo: «Sobre pedido» con menos de 60 días | −20 |
| Sin fecha indicada | +5 |
| Afinidad: comparte color o silueta con algún favorito del perfil | +5 |

3. **Ordenar:** de mayor a menor puntaje, con el precio menor como desempate. Se recorta a 3 y se limita a 0–100.
4. **Caso sin resultados:** con `reduce` se busca el diseño más accesible de la división y se sugiere subir el presupuesto o diseñar desde cero.

## Competencias aplicadas

- **POO:**
  - clase `AsesorVirtual` con campo privado `#preferencias` congelado;
  - validación en el constructor con `ErrorValidacion`;
  - getter `diasDisponibles`;
  - método privado `#puntuar`.
- **Polimorfismo:** usa `prenda.tematica`, que solo existe en `PrendaXV`, sin preguntar el tipo de clase.
- **Arreglos:** `filter`, `map`, `sort`, `slice`, `reduce` y `some`.
- **DOM dinámico:** tarjetas, barra de afinidad con `role="meter"` y razones con texto (no solo color).
- **Persistencia:** las preferencias se guardan por perfil dentro del estado versionado.
- **Integración:**
  - usa el catálogo activo (si una prenda se desactiva en Backstage, deja de recomendarse);
  - usa los favoritos del perfil activo;
  - abre la ficha o el Atelier con el diseño elegido.

## Pruebas

| Caso | Entrada | Resultado esperado | Obtenido |
|---|---|---|---|
| Normal | XV, $30,000, azul royal, princesa, clásico | Tres sugerencias; la primera, Corona de Zafiro, con 95 puntos (90 de criterios + 5 por no indicar fecha) | Ver `docs/pruebas.md` (INN-1) |
| Límite | XV, $5,000 | Sin resultados y sugerencia: el más accesible cuesta $19,800 | INN-2 |
| Tiempo | Evento en 20 días | Los diseños sobre pedido pierden 20 puntos y se priorizan los disponibles | INN-3 |

## Qué es obligatorio y qué es adicional

Todo lo de esta ficha es **adicional**. Los filtros de cada catálogo (obligatorios) siguen funcionando por separado.
