# Historias de usuario — Mi Setlist

> **Mi Setlist en una línea:** una web donde busco canciones en iTunes y las organizo en playlists que siguen ahí cuando vuelvo.

Rol único: **oyente** (una persona que arma playlists para un momento: un viaje, entrenar, una fiesta).

## Cobertura del MVP

| # | Funcionalidad del MVP | HU dueña |
|---|---|---|
| 1 | Buscar canciones en la API de iTunes | HU01 |
| 2 | Estados de la búsqueda: cargando, error, sin resultados | HU02 |
| 3 | Crear playlists con nombre | HU03 |
| 4 | Agregar canciones de los resultados a una playlist | HU04 |
| 5 | Persistencia en localStorage | HU05 |
| 6 | Quitar canciones / eliminar playlists con confirmación | HU06 |
| 7 | Duración total de la playlist | HU07 |
| 8 | Estadísticas de la playlist | HU07 |
| 9 | Ordenar las canciones de una playlist | HU08 |
| 10 | Robustez ante datos corruptos | HU09 |

---

## HU01 — Buscar canciones
**Como** oyente **quiero** buscar canciones por artista o título **para** encontrar lo que quiero agregar a mis playlists.

- Al escribir "Soda Stereo" y pulsar **Buscar** (o Enter) aparecen hasta 10 canciones.
- Cada resultado muestra carátula, nombre de la canción, artista y duración en formato `m:ss`.
- Escribir en el campo **no** dispara búsquedas; solo el botón o Enter.
- Si el campo está vacío o solo tiene espacios, no se busca y aparece "Escribe un artista o una canción".
- *(Mejora posterior)* Al final de los resultados aparece **Ver más resultados**: suma 10 más cada vez, hasta 50, sin borrar los que ya veo.

## HU02 — Estados de la búsqueda
**Como** oyente **quiero** saber qué está pasando con mi búsqueda **para** no quedarme mirando una pantalla vacía.

- Mientras llega la respuesta aparece "Buscando…" y el botón Buscar queda deshabilitado.
- Sin conexión aparece un mensaje de error con un botón **Reintentar**.
- Si busco algo que no existe, como "qzxqzxqzx", aparece "No encontramos canciones para «qzxqzxqzx»". (Ojo: "zzzzz" sí devuelve resultados en iTunes: existen canciones con ese nombre.)
- Si la API responde 403 aparece "Demasiadas búsquedas seguidas. Espera un minuto e inténtalo de nuevo".

## HU03 — Crear playlists
**Como** oyente **quiero** crear playlists con un nombre **para** separar mi música por ocasión.

- Al escribir "Road trip" y pulsar **Crear** aparece en la lista de playlists y queda seleccionada.
- No puedo crear una playlist con nombre vacío o solo espacios: veo un aviso.
- No puedo crear dos playlists con el mismo nombre (sin importar mayúsculas ni espacios extra): veo "Ya tienes una playlist con ese nombre".
- Al hacer clic en una playlist de la lista, pasa a ser la activa y veo su contenido.

## HU04 — Agregar canciones a una playlist
**Como** oyente **quiero** agregar canciones desde los resultados a mi playlist activa **para** armar mi setlist.

- Cada resultado tiene un botón **+ Agregar** que la añade a la playlist activa y la veo aparecer en ella.
- Si no hay playlist activa, el botón aparece deshabilitado con la pista "Crea una playlist primero".
- Una canción que ya está en la playlist muestra **✓ En la playlist** y no se puede agregar dos veces.
- El contador de canciones de la playlist aumenta al agregar.

## HU05 — Mis playlists persisten
**Como** oyente **quiero** que mis playlists sigan ahí al recargar **para** no perder mi trabajo.

- Creo "Road trip", agrego 2 canciones, recargo la página y siguen ahí con sus canciones.
- La playlist que tenía seleccionada sigue seleccionada tras recargar.
- Cada canción muestra cuándo la agregué ("agregada el 30 nov") y la fecha se ve bien después de recargar.
- *(Mejora posterior)* Si tengo la app abierta en dos pestañas, lo que cambio en una aparece en la otra sin recargar, y una no borra lo de la otra.

## HU06 — Quitar con confirmación
**Como** oyente **quiero** quitar canciones y borrar playlists con una confirmación **para** no perder cosas por un clic accidental.

- Cada canción de la playlist tiene un botón **Quitar**; al pulsarlo aparece un modal propio de la app (no el `confirm()` del navegador) que nombra la canción.
- **Cancelar** (o Escape, o clic fuera) cierra el modal sin cambios; **Quitar** la elimina.
- La playlist activa tiene **Eliminar playlist**, con el mismo modal; al confirmar desaparece de la lista.
- Tras confirmar y recargar, lo eliminado no vuelve.

## HU07 — Duración total y estadísticas
**Como** oyente **quiero** ver cuánto dura mi playlist y de qué está hecha **para** saber si me alcanza para el viaje.

- La playlist muestra su duración total en formato "1 h 23 min" (o "12 min" si dura menos de una hora).
- Veo número de canciones, artista más repetido y género más repetido.
- Al agregar o quitar una canción, todas las cifras se actualizan solas.
- Una playlist vacía muestra "0 min" y "Agrega canciones desde la búsqueda" en lugar de estadísticas.

## HU08 — Ordenar la playlist
**Como** oyente **quiero** ordenar las canciones de mi playlist **para** encontrarlas o planificar el orden.

- Un selector permite ordenar por: Recién agregadas, Título (A–Z), Artista (A–Z), Duración (más corta primero).
- Al cambiar el selector la lista se reordena en el momento.
- El orden elegido sigue igual después de recargar.
- Ordenar no cambia las estadísticas ni la duración total.
- *(Mejora posterior)* Arriba de las canciones hay un buscador **Buscar en esta playlist**: filtra mientras escribo por título o artista, sin importar tildes ni mayúsculas, y muestra "36 de 903 canciones". Si nada coincide, lo dice. Al cambiar de playlist se limpia.

## HU09 — Datos corruptos no rompen la app
**Como** oyente **quiero** que la app siga funcionando aunque sus datos guardados se dañen **para** no quedarme con una pantalla en blanco.

- Si los datos guardados en localStorage no se pueden leer (por ejemplo `{malformado}`), aparece el aviso "No pudimos leer tus playlists guardadas" con el botón **Empezar de cero**.
- Pulsar **Empezar de cero** borra los datos dañados y deja la app vacía y usable.
- La búsqueda sigue funcionando mientras el aviso está visible.
- La consola no muestra errores sin capturar.

---

## Wireframe (logro 🟢)

```
┌──────────────────────────────────────────────────────────────┐
│ 🎵 Mi Setlist                                                 │
├───────────────────────────────┬──────────────────────────────┤
│ BUSCAR                        │ MIS PLAYLISTS                 │
│ [ Soda Stereo        ][Buscar]│ [ Nombre      ][Crear]        │
│                               │ ▸ Road trip (2)   ● activa    │
│ ┌──┐ De música ligera   3:33  │ ▸ Gym (5)                     │
│ │🖼│ Soda Stereo   [+ Agregar] │──────────────────────────────│
│ └──┘                          │ ROAD TRIP        [Eliminar]   │
│ ┌──┐ Persiana americana 4:51  │ 2 canciones · 8 min           │
│ │🖼│ Soda Stereo   [✓ En la…]  │ Top artista · Top género      │
│ └──┘                          │ Ordenar: [Recién agregadas ▾] │
│ …                             │ 1. Persiana americana [Quitar]│
└───────────────────────────────┴──────────────────────────────┘
```

Crítica: en móvil las dos columnas se apilan con **la playlist arriba de los resultados** sería incómodo (hay que bajar para agregar), así que en móvil va primero la búsqueda y después la playlist.

---

## Semillas para HUs propias (logro 🔴)

1. **Escuchar un adelanto de 30 s** de cada canción antes de agregarla (iTunes devuelve `previewUrl`).
2. **Copiar la playlist como texto** ("1. Canción — Artista (3:33)") para pegarla en WhatsApp.
3. **Marcar favoritas** dentro de una playlist y filtrar solo favoritas.

---

## HUs propias (Clase 19)

Ideas pedidas a la IA (5, una línea cada una), auditadas igual que las del MVP:

1. Escuchar un adelanto de 30 s antes de agregar → **elegida (HU-P1)**
2. Copiar la playlist como texto para compartirla → **HU-P2**
3. Deshacer la última eliminación → descartada: el modal ya protege del clic accidental.
4. Filtrar la playlist por género → descartada: con 10–20 canciones por playlist el orden ya basta.
5. Renombrar playlist → descartada: útil, pero no es "de producción", es CRUD.

### HU-P1 — Escuchar un adelanto ⭐ (la que implemento)
**Como** oyente **quiero** escuchar 30 segundos de una canción **para** decidir si va en mi setlist antes de agregarla.

- Cada resultado y cada canción de la playlist tiene un botón ▶ que reproduce un adelanto de 30 s.
- Mientras suena, el botón cambia a ⏸ y pulsarlo lo detiene.
- Si pongo a sonar otra canción, la anterior se detiene: nunca suenan dos a la vez.
- Al terminar el adelanto el botón vuelve a ▶ solo.
- Si una canción no tiene adelanto, el botón ▶ no aparece.

*Por qué esta:* es la que yo usaría: buscando "Soda Stereo" salen versiones en vivo, remasterizadas y de 8 minutos, y la carátula no basta para saber cuál es. iTunes ya trae `previewUrl`, así que no necesita backend ni otra API.

### HU-P2 — Copiar la playlist como texto ⭐ (implementada)
**Como** oyente **quiero** copiar mi playlist como texto **para** pegarla en un chat y compartirla.

- La playlist activa tiene el botón **Copiar como texto**.
- Al pulsarlo se copia "Road trip (2 canciones · 8 min)" y debajo una línea por canción: "1. De Música Ligera — Soda Stereo (3:33)", en el orden que estoy viendo.
- Aparece "¡Copiada!" durante 2 segundos.
- Si el navegador no deja copiar, aparece "No se pudo copiar" (la app no se rompe).

### HU-P3 — Playlists de ejemplo al entrar ⭐ (implementada)
**Como** oyente que abre la app por primera vez **quiero** ver playlists ya armadas **para** entender qué hace la app sin tener que buscar nada antes.

- La primera vez que abro la app aparecen 4 playlists armadas desde mis playlists de Apple Music: "road to gringo fumon 🇵🇰🇵🇪", "road to arequipa + morat 💞", "working 🥤" y "taylor-morat-onedi-sabrina-olivia".
- Si ya tenía playlists propias, las de ejemplo se suman sin borrar las mías.
- Si elimino una playlist de ejemplo y recargo, no vuelve.
- "Empezar de cero" deja la app vacía (no vuelve a cargar las de ejemplo).
- Si el archivo de ejemplo no carga, la app funciona igual, solo que sin ellas.
- Cada playlist de ejemplo muestra su **foto de portada** de Apple Music (en el chip y grande junto al nombre).
- Una playlist mía sin foto arma su portada sola: mosaico con las carátulas de sus primeras 4 canciones, la carátula de la primera si tiene menos, o ♪ si está vacía. *(Mejora posterior)* La portada vacía tiene un color propio que sale del nombre: dos playlists vacías nunca se ven iguales, y la misma conserva su color al recargar.

### HU-P4 — Radio en vivo ⭐ (implementada)
**Como** oyente **quiero** escuchar radio en vivo dentro de la app **para** tener música aunque no sepa qué buscar.

- En la cápsula de arriba hay una sección **Radio** con emisoras de Perú y filtros Pop, Rock, Lo-fi y Noticias.
- Cada emisora se ve como un disco de vinilo con su logo; al pulsar ▶ suena en vivo y el disco gira.
- Abajo aparece el reproductor flotante con la emisora, la marca **EN VIVO** y el tiempo al aire; se detiene desde ahí.
- Si una emisora no responde, aparece "«Nombre» no respondió. Prueba otra emisora." y la app sigue funcionando.
- Puedo volver a Playlists o cambiar de filtro y la radio sigue sonando.
