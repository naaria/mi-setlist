# Plan de sprints — Mi Setlist

## Sprint 1 (Clase 18) — Meta: busco "Soda Stereo", creo "Road trip", le agrego 2 canciones y siguen ahí al recargar
- **HU01** Buscar canciones: va primero porque sin resultados no hay nada que agregar a ninguna playlist.
- **HU02** Estados de la búsqueda: se hace junto con HU01; es la parte más frágil (red, 403) y no la quiero dejar para el final.
- **HU03** Crear playlists: es la otra mitad del flujo principal; necesito al menos una playlist donde agregar.
- **HU04** Agregar canciones: une búsqueda y playlists; con ella el Sprint 1 ya es demostrable.
- **HU05** Persistencia: cierra el criterio del checkpoint (recargar y que siga ahí) y deja listo `guardar() → render()` para el Sprint 2.

**Resultado del Sprint 1 (Clase 18):** las 5 HUs cerradas, un commit por HU. Checkpoint verificado: "Road trip" con 2 canciones sigue ahí al recargar y la consola queda limpia. Único ajuste de alcance: el criterio "zzzzz" de HU02 pasó a "qzxqzxqzx" (iTunes sí tiene canciones "Zzzzz").

## Sprint 2 (Clase 19) — Meta: la playlist se gestiona sola: quito con modal, veo duración y stats, ordeno, y los datos rotos no la tumban
- **HU06** Quitar con confirmación (modal propio)
- **HU07** Duración total y estadísticas
- **HU08** Ordenar la playlist
- **HU09** Datos corruptos no rompen la app

## Dependencias detectadas
- Para **HU04** necesito antes **HU01** y **HU03**: sin resultados no hay canción que agregar y sin playlist no hay a dónde.
- Para **HU06, HU07 y HU08** necesito antes **HU04**: no puedo quitar, sumar ni ordenar canciones que no existen.
- Para **HU09** necesito antes **HU05**: los datos corruptos solo existen si ya guardo en localStorage.
- **HU05** necesita el modelo `Cancion` con `agregadaEn` (Date) definido en HU04, porque tiene que rehidratar esa fecha.

## Mi reto técnico principal
La HU que más me intimida es **HU02 (estados de la búsqueda)** porque mezcla asincronía, errores de red, el 403 por rate limit y la UI, y se prueba en condiciones que no controlo (WiFi, la API). Por eso la puse en el Sprint 1 junto a HU01, no en el 2: si se complica, todavía tengo la Clase 19 de margen.

Auditoría del plan:
- ¿El Sprint 1 termina en algo demostrable? Sí: buscar → crear → agregar → recargar es el flujo principal completo.
- ¿Las dependencias son reales? Sí, cada una está arriba con su porqué.
- ¿Lo difícil quedó todo en el Sprint 2? No: la parte asíncrona y la persistencia van en el 1. El Sprint 2 tiene el modal y la validación de datos, que son más acotados.

---

## Code Review del Sprint 1 (Clase 19)

Revisión de todo `js/` buscando: mutaciones del estado, try/catch en storage, render olvidado, exports sin usar, ids sin `randomUUID` y fechas sin rehidratar. **Cada hallazgo lo comprobé en el navegador antes de aceptarlo.**

| # | Severidad | Archivo:línea | Hallazgo | Comprobado | Qué hice |
|---|---|---|---|---|---|
| 1 | 🔴 Crítico | `js/state.js:23` | `cargarEstado` asume que `datos.playlists` es un array. Con `{"playlists": 5}`, `null` o `[]` (JSON válido) lanza `TypeError` al iniciar y el panel de playlists queda muerto. | Sí: `datos.playlists.map is not a function` | Arreglado en HU09: validación de estructura en `storage.js`. |
| 2 | 🔴 Crítico | `js/ui.js:54` | Una canción guardada con fecha inválida hace que `Intl.DateTimeFormat.format` lance `RangeError: Invalid time value` en **cada** render. | Sí | Arreglado en HU09: se valida `agregadaEn` de cada canción al cargar. |
| 3 | 🟠 Mayor | `js/storage.js:19` | Con `{malformado}` el `catch` devuelve `null` sin avisar: la app arranca vacía y el siguiente `guardar()` **pisa** los datos sin que la persona lo sepa. | Sí | Arreglado en HU09 (iba de la mano con los críticos): aviso + "Empezar de cero", y no se guarda nada mientras el aviso está visible. |
| 4 | 🟠 Mayor | `js/storage.js:10` | Si `localStorage` está lleno, `guardar()` falla en silencio: la persona cree que se guardó. | Sí (lógica) | Al plan v2: mostrar "No se pudo guardar" en pantalla. |
| 5 | 🟡 Menor | `js/api.js:6`, `js/ui.js:13` | `ErrorBusqueda` y `escapar` se exportan pero nadie los importa. | Sí | Descartado (no rompe nada). |
| 6 | 🟡 Menor | `js/ui.js:37` | Si un resultado viene sin carátula, `<img src="">` muestra imagen rota. | No reproducido con la API real | Descartado. |
| 7 | 🟡 Menor | `css/styles.css:129` | El aviso vacío del formulario reserva altura y deja un hueco. | Sí | Descartado (cosmético). |

Sin hallazgos en: mutaciones directas (todo es spread / `.map` / `.filter`), ids (`crypto.randomUUID()` en `Playlist` y en cada canción agregada), render olvidado (todo cambio persistente pasa por `guardarYRenderizar()`), rehidratación (los constructores hacen `new Date`).

### Plan de pruebas manuales (ejecutado a mano)

| # | Pasos | Esperado | Resultado |
|---|---|---|---|
| 1 | DevTools → Application → Local Storage → `mi-setlist` = `{malformado}` → recargar | Aviso "No pudimos leer tus playlists guardadas" + **Empezar de cero**; sin pantalla blanca | ✅ Pasó (tras arreglo) |
| 2 | Mismo con `{"playlists": 5}`, `null`, `[]` | Igual que la prueba 1 | ✅ Pasó (tras arreglo) |
| 3 | Canción guardada con `"agregadaEn": "basura"` → recargar | Igual que la prueba 1 | ✅ Pasó (tras arreglo) |
| 4 | Con el aviso visible, buscar "Cerati" | La búsqueda funciona y los datos dañados no se tocan hasta pulsar el botón | ✅ Pasó |
| 5 | Crear playlist con nombre "   " | "Ponle un nombre a tu playlist" | ✅ Pasó |
| 6 | Crear "Road trip" y luego " road  TRIP " | "Ya tienes una playlist con ese nombre" | ✅ Pasó |
| 7 | Buscar "qzxqzxqzx" | "No encontramos canciones…" | ✅ Pasó |
| 8 | Modo avión → buscar → Reintentar con red | Mensaje de error y luego resultados | ✅ Pasó |
| 9 | Agregar la misma canción dos veces | El botón pasa a "✓ En la playlist" y no se duplica | ✅ Pasó |
| 10 | Playlist recién creada (vacía) | "Agrega canciones desde la búsqueda" | ✅ Pasó |

## Sprint 2 v2 (Clase 19) — replanificado
Sprint 1 cerrado sin HUs pendientes. La auditoría dejó 2 críticos que se resolvieron adelantando **HU09** al inicio del sprint. Orden final:
1. **HU09** Datos corruptos (cerrada primero: arregla los críticos #1 y #2 y el mayor #3)
2. **HU06** Quitar con confirmación
3. **HU07** Duración total y estadísticas
4. **HU08** Ordenar la playlist
5. Mayor #4: aviso visible cuando `guardar()` falla

**Resultado del Sprint 2:** HU09, HU06, HU07 y HU08 cerradas con un commit cada una, más el mayor #4 corregido. Checkpoint verificado: quito una canción → aparece mi modal → al confirmar la duración y las stats se recalculan solas; el orden funciona y se recuerda; `{malformado}` muestra "Empezar de cero". Consola limpia.

## Después del Sprint 2 (asíncrono, antes del Demo Day)
- [x] Implementar **HU-P1** (adelanto de 30 s)
- [ ] HU-P2 (copiar como texto): definida, queda como siguiente paso
- [x] Segunda pasada de auditoría sobre los archivos del Sprint 2

### Segunda pasada de auditoría (archivos del Sprint 2 + HU-P1)
| # | Severidad | Archivo | Hallazgo | Comprobado | Qué hice |
|---|---|---|---|---|---|
| 8 | 🔴 Crítico | `js/app.js` | Si la canción que suena desaparece de la pantalla (nueva búsqueda, cambio de playlist o la quito), el audio **sigue sonando y no queda ningún botón ⏸** para pararlo. | Sí, con un espía sobre `HTMLMediaElement.play` | Arreglado: `sincronizarAdelanto()` la detiene en cada cambio de estado. |
| 9 | 🟡 Menor | `js/storage.js` | No se valida el tipo de `previewUrl`, `genero` ni `caratula`. | Sí (lógica) | Descartado: la UI los pasa por `escapar(String(...))` y no rompen el render. |
| 10 | 🟡 Menor | `js/state.js` | `masRepetido` copia el `Map` en cada paso (O(n²)). | Sí | Descartado: con decenas de canciones no se nota. |

Sin críticos pendientes.
