# Registro de prompts — Mi Setlist

Herramienta: Claude Code (Claude) dentro de VS Code. Cada entrada dice para qué usé el prompt, qué envié y qué hice con el resultado.

## 2026-11-30 — Clase 17 · Descomposición del MVP en HUs
**Para qué:** derivar mis historias de usuario a partir del MVP.
**Prompt:**
```
[CONTEXTO] Proyecto "Mi Setlist". Contrato técnico: HTML + CSS + JavaScript
vanilla con módulos ESM, sin librerías ni backend. Arquitectura: js/api.js
(fetch a iTunes + adaptación del JSON), js/models/ (clases), js/state.js,
js/storage.js (localStorage con try/catch), js/ui.js (render), js/app.js
(eventos). Prohibido: confirm()/alert(), mutar el estado, buscar en cada tecla.
API: https://itunes.apple.com/search?term=PALABRAS&entity=song&limit=10
MVP: buscar canciones; estados carga/error/vacío; crear playlists; agregar
canciones; persistencia; quitar con confirmación; duración total;
estadísticas; ordenar; robustez ante datos corruptos.
[TAREA] Descompón el MVP en historias de usuario para UNA persona que
desarrolla en 2 sprints de una sesión cada uno.
[FORMATO] "Como... quiero... para..." + 3-5 criterios de aceptación.
[RESTRICCIÓN] Los criterios describen resultados observables en pantalla,
no implementación. Nada fuera del MVP.
```
**Resultado:** base de mis 9 HUs. Ajustes a mano tras la auditoría:
- Uní "duración total" y "estadísticas" en HU07: por separado cada una era demasiado chica y se prueban juntas.
- Reescribí criterios que hablaban de implementación ("usa fetch con async/await", "guarda en localStorage") como cosas que veo en pantalla ("Buscando…", "recargo y siguen ahí").
- Añadí el caso "zzzzz" y el 403 a HU02, y el `{malformado}` a HU09, para que cada criterio sea una prueba concreta.

## 2026-11-30 — Clase 17 · Distribución en sprints
**Para qué:** decidir qué va en cada sprint y detectar dependencias.
**Prompt:**
```
Estas son mis 9 historias finales: [HISTORIAS.md]
Propón cómo distribuirlas en Sprint 1 y Sprint 2 (una clase cada uno).
Justifica cada asignación, señala las dependencias (qué necesito tener
antes de qué) y dime cuál historia es la más difícil técnicamente.
```
**Resultado:** 5 HUs en el Sprint 1 (flujo buscar → crear → agregar → recargar) y 4 en el Sprint 2. Lo audité con las tres preguntas del lab (detalle en SPRINTS.md). Mantuve la búsqueda con sus estados en el Sprint 1 porque es mi reto técnico y no quiero que reviente en la Clase 19.

## 2026-11-30 — Clase 17 · Wireframe y semillas de HUs propias
**Para qué:** logros 🟢 y 🔴.
**Prompt:**
```
Con mis HUs, dibújame un wireframe ASCII de la app (búsqueda y playlist en
la misma pantalla) y dame 3 ideas de features "de producción" pequeñas,
factibles sin backend ni librerías.
```
**Resultado:** wireframe de dos columnas y 3 semillas, guardados al final de HISTORIAS.md. Cambié el orden en móvil: búsqueda primero.

## 2026-11-30 — Clase 18 · Prompt de implementación (plantilla usada en cada HU)
**Para qué:** implementar cada HU del Sprint 1 en porciones, decidiendo yo antes de que la IA codee.
**Prompt:**
```
CONTEXTO: [contrato técnico] Mi proyecto ya tiene: [qué hay en cada archivo de js/].
TAREA: Implementemos JUNTOS esta historia: [HU con sus criterios].
MODO: Antes de escribir código, hazme 2 o 3 preguntas estratégicas sobre
decisiones que me corresponden a mí (experiencia de usuario, casos borde,
estructura de datos). Espera mis respuestas. Después dame el código en
porciones pequeñas, explicando qué hace cada una y en qué archivo va.
RESTRICCIONES: Respeta el contrato. No reescribas archivos que no te pedí.
Si el contrato te impide algo, dímelo en vez de saltártelo.
```

## 2026-11-30 — Clase 18 · HU01 + HU02 Búsqueda con estados
**Preguntas de la IA y mis decisiones:**
- *¿La búsqueda se dispara con botón o al tipear?* → **Botón o Enter.** La API acepta ~20 solicitudes/min; buscar en cada tecla me bloquearía en segundos.
- *¿Qué pasa si el campo está vacío o solo tiene espacios?* → No se llama a la API; muestro "Escribe un artista o una canción". El texto se normaliza (`trim` + espacios repetidos → uno).
- *¿Dónde se traduce el JSON de iTunes?* → Solo en `api.js` (`adaptarCancion`). El resto de la app usa `titulo`, `artista`, `duracionMs`… Si iTunes cambia, toco un solo archivo.
- *¿Cómo distingo los errores?* → `ErrorBusqueda` con un `tipo`: sin conexión (`navigator.onLine`), red, límite (403) y otros HTTP. Cada uno con un mensaje para humanos y botón **Reintentar**.
**Hallazgos al probar:**
- El criterio "buscar *zzzzz* da vacío" **no se cumple con la API real**: iTunes tiene canciones llamadas "Zzzzz". Cambié el criterio a "qzxqzxqzx" (0 resultados).
- Cuando iTunes corta por rate limit a veces responde **sin cabeceras CORS**, y el navegador lo ve como error de red, no como 403. Por eso el mensaje de error de red también dice "si buscaste muchas veces seguidas, espera un minuto".
- Mientras busca, el botón queda deshabilitado: evita búsquedas dobles que gastan el límite.

## 2026-11-30 — Clase 18 · HU03 + HU04 Playlists y agregar
**Preguntas de la IA y mis decisiones:**
- *¿Puede haber dos playlists con el mismo nombre?* → No. "Road trip" y " road  TRIP " cuentan como iguales.
- *¿Una canción puede repetirse en la playlist?* → No (se compara por `trackId`). En los resultados el botón cambia a "✓ En la playlist".
- *¿Qué pasa si busco sin tener playlist?* → El botón "+ Agregar" aparece deshabilitado con la pista "Crea una playlist primero", en vez de ocultarlo.
- *¿Qué se guarda de cada canción?* → Una copia con `id` propio (`crypto.randomUUID()`) y `agregadaEn` (Date). La duración se guarda en **milisegundos** y se formatea solo al mostrar.

## 2026-11-30 — Clase 18 · HU05 Persistencia
**Preguntas de la IA y mis decisiones:**
- *¿Qué se guarda?* → Playlists y playlist activa. La búsqueda **no**: es temporal.
- *¿Cómo vuelve la fecha a ser Date?* → Los constructores de `Playlist` y `Cancion` hacen `new Date(texto)`; así cualquier carga pasa por ahí.
**Prompt de depuración usado:**
```
Error completo: "Uncaught ReferenceError: cargarEstado is not defined" (y
"guardar is not defined" al crear una playlist). Código: [import de app.js].
Explícame la causa antes de darme la solución.
```
**Causa:** usé las funciones en `app.js` pero no las agregué al `import`. Con ESM nada es global: lo que no importas no existe.

## 2026-11-30 — Clase 19 · Code review
**Para qué:** auditar el Sprint 1 contra el contrato antes de seguir construyendo.
**Prompt:**
```
Haz un code review de mi proyecto. Busca específicamente: mutaciones directas
del estado, faltas de try/catch en storage.js, render olvidado tras cambios de
estado, funciones exportadas que nadie importa, ids que no usan randomUUID,
fechas sin rehidratar al cargar y demás errores posibles.
FORMATO: Lista de hallazgos con archivo y línea, cada uno con severidad
(crítico / mayor / menor) y por qué.
RESTRICCIONES: NO edites ningún archivo ni me des código corregido todavía.
Solo hallazgos.
```
**Resultado:** 2 críticos, 2 mayores, 3 menores (tabla en SPRINTS.md). **Antes de aceptar cada uno lo reproduje en el navegador.** El hallazgo más valioso fue uno que yo no había visto: `try/catch` alrededor de `JSON.parse` **no basta**, porque `{"playlists": 5}` es JSON válido y aun así tumba la app. Los críticos se arreglaron adelantando HU09.

## 2026-11-30 — Clase 19 · Plan de pruebas
**Prompt:**
```
Dame una lista de pruebas manuales que realizaré en mi app, priorizando en
caso existan los siguientes casos borde: datos corruptos en localStorage,
playlist vacía, búsqueda sin resultados, nombres duplicados o con espacios,
recarga tras eliminar, etc. Formato: paso a paso + resultado esperado.
```
**Resultado:** 10 pruebas, todas ejecutadas a mano en el navegador (pasó/falló en SPRINTS.md). La IA diseña las pruebas; el veredicto sale de mi pantalla.

## 2026-11-30 — Clase 19 · Sprint 2 (mismo ritual de la Clase 18)
**HU06 — Preguntas y decisiones:**
- *¿`<dialog>` nativo o un div propio?* → `<dialog>` con `showModal()`: es un modal propio (texto y botones míos, no `confirm()`), atrapa el foco y cierra con Escape gratis. Lo envolví en `pedirConfirmacion()` que devuelve una promesa `true/false`.
- *¿Clic fuera del cuadro cancela?* → Sí, igual que Escape y Cancelar.
- *¿Qué pasa con la playlist activa si la elimino?* → Pasa a ser activa la primera que quede.
- *¿`.filter` o `splice` para quitar?* → `.filter`: devuelve un array nuevo y no muta el estado (splice sí lo mutaría y la UI no se enteraría).

**HU07 — Preguntas y decisiones:**
- *¿Las stats se guardan o se calculan?* → Se calculan en cada render con una función pura (`calcularStats`, con `reduce`). Así nunca quedan desactualizadas.
- *¿Cómo redondeo?* → "1 h 23 min"; una hora exacta es "1 h" (no "1 h 0 min"); menos de 30 s cuentan como "1 min" para que una playlist con canciones nunca diga "0 min".
- *¿Empate en artista más repetido?* → Gana el que se agregó primero.

**HU08 — Preguntas y decisiones:**
- *¿El orden es por playlist o global?* → Global y se guarda: si me gusta ver por duración, lo quiero en todas.
- *¿Cómo comparo textos?* → `localeCompare('es', { sensitivity: 'base' })` para que "Ángel" y "angel" ordenen bien.
- Siempre `[...canciones].sort(...)`: `sort` muta el array.

## 2026-11-30 — Clase 19 · Ideas de HUs propias
**Prompt:**
```
Mi app hace: busca canciones en iTunes, arma playlists con duración total,
estadísticas y orden, confirma antes de borrar, guarda en localStorage y
sobrevive a datos corruptos. Propón 5 features pequeñas "de producción" que
aporten valor real al usuario, factibles con mi contrato (sin backend ni
librerías). Una línea cada una.
```
**Resultado:** elegí 2 (HU-P1 adelanto de 30 s, HU-P2 copiar como texto) y descarté 3 con motivo (en HISTORIAS.md).

## 2026-11-30 — Asíncrono · HU-P1 Adelanto de 30 s
**Preguntas de la IA y mis decisiones:**
- *¿Puede sonar más de un adelanto a la vez?* → No. Un solo `Audio` para toda la app: cambiar el `src` corta el anterior.
- *¿Dónde va el botón ▶?* → En los resultados (para decidir antes de agregar) y en la playlist. Si es la misma canción, ambos botones muestran ⏸.
- *¿Qué pasa si una canción no trae `previewUrl`?* → No se muestra el botón.
- *¿Y si el navegador bloquea el audio o no hay red?* → `play().catch(...)` vuelve el botón a ▶ y deja un aviso en la consola; la app no se rompe.

## 2026-11-30 — Asíncrono · Segunda pasada de auditoría
**Prompt:** el mismo del code review de la Clase 19, limitado a los archivos del Sprint 2 y HU-P1.
**Resultado:** 1 crítico que yo no había visto: si la canción que suena desaparece de la pantalla (nueva búsqueda, otra playlist, la quito), el audio sigue y no queda ningún ⏸ para pararlo. Lo reproduje con un espía sobre `HTMLMediaElement.play` antes de arreglarlo con `sincronizarAdelanto()`. Los 2 menores se descartaron (tabla en SPRINTS.md).

## 2026-11-30 — Demo Day · README y ajustes de móvil
**Prompt:**
```
Revisa mi app en 390 px de ancho y dime qué se rompe visualmente. Solo
hallazgos, no reescribas el CSS entero.
```
**Resultado:** en móvil los títulos de la playlist se cortaban en "Tren …" por el número + carátula de 56 px. Oculté el número y bajé la carátula a 44 px solo bajo 520 px.

## 2026-11-30 — Asíncrono · HU-P3 Playlists de ejemplo en el home
**Para qué:** que al abrir la app ya se vean playlists reales (las mías de Apple Music), sin tener que cargarlas por consola.
**Preguntas de la IA y mis decisiones:**
- *¿Cómo llevo una playlist de Apple Music a la app sin backend?* → Apple Music no deja leer sus páginas desde el navegador (CORS). Las convertí **una vez** fuera de la app: los ids de Apple Music son los mismos `trackId` de iTunes, y la API `lookup` devuelve carátula, género, duración y adelanto. El resultado vive en `data/playlists-demo.json`, que es un archivo del propio sitio.
- *¿Si la persona ya tiene playlists?* → Se suman las que falten (por nombre), sin borrar nada, y la primera de ejemplo queda seleccionada.
- *¿Vuelven si las borro?* → No. Se guarda `demoCargada: true` y no se cargan otra vez. "Empezar de cero" también la deja en `true`.
- *¿Y si el JSON falla?* → Se valida con la misma `esEstructuraValida()` de `storage.js`; si falla, aviso en consola y la app sigue sin ellas.
**Resultado:** 31 + 288 + 292 canciones. Apple Music repetía algunas canciones dentro de la misma playlist y la app no admite duplicados, por eso quedan 288 y 292 de 300.

## 2026-11-30 — Asíncrono · Portadas de playlist
**Para qué:** que cada playlist se vea con su foto de portada, como en Apple Music.
**Decisiones:**
- Las 3 portadas son collages míos subidos a Apple Music. Las guardé en `img/portadas/` (400×400, ~80 KB) en vez de enlazar al CDN de Apple: si Apple cambia la URL, la app no se queda sin fotos.
- Playlist sin foto → mosaico 2×2 con las carátulas de sus canciones (como hacen Spotify y Apple Music); con 1–3 canciones, la primera carátula; vacía, una ♪.
- *¿Qué pasa con quien ya tenía las playlists de ejemplo sin portada?* → `demoCargada: true/false` pasó a `demoVersion` (0, 1, 2). Con versión 1 solo se completan las portadas de las que siguen existiendo; las que la persona borró no vuelven.

## 2026-11-30 — Rediseño: iOS claro + estuches de CD
**Para qué:** pedí una interfaz "como iOS claro", con tipografía Open Sauce Light, y que las canciones se vean como discos o estuches de CD (referencia: foto de una fila de jewel cases en perspectiva).
**Decisiones:**
- Colores de sistema de iOS (`#f2f2f7`, `systemBlue`, `systemRed`…) como tokens en `:root`; el modal pasó a ser una **alerta de iOS** y el selector de orden un **control segmentado** (radios nativos: siguen funcionando con teclado).
- Open Sauce Sans **descargada al repo** (`fonts/`, licencia OFL) en lugar de un CDN: la app no depende de otro servidor para verse bien. Light (300) es la base; 500 y 600 solo para títulos de canción y énfasis.
- El estuche es **CSS puro**, sin imágenes extra: caja con proporción real (142 × 125 mm), bisagra con ranuras (`repeating-linear-gradient`), brillo de plástico y una leve rotación 3D como en la referencia. El disco iridiscente (`conic-gradient`) se asoma en hover y sale girando cuando suena el adelanto.
- Las carátulas de iTunes vienen en 100×100; para el estuche pido 400×400 cambiando el tamaño en la URL.
**Hallazgo al probar en móvil:** los paneles medían 403 px en una pantalla de 390. Causa: un ítem de grid no se encoge por debajo de su contenido (`min-width: auto`). Arreglo: `.layout > * { min-width: 0 }`.

## 2026-11-30 — Vista de estantería
**Para qué:** que la playlist también se pueda ver como la referencia: una fila de estuches de CD de canto.
**Decisiones:**
- Segundo control segmentado **Grilla · Estante** junto a "Ordenar por". La vista **se guarda** (`vista` en localStorage, validada en `storage.js`); la grilla sigue por defecto porque con 288 canciones deja leer más títulos a la vez.
- En la estantería cada estuche está girado `rotateY(-62deg)` y solapado con margen negativo: se ve la bisagra y el borde de la portada. Al pasar el mouse se abre un poco; el **elegido** se abre del todo y debajo aparece su ficha (▶, título, artista, duración, género, Quitar).
- La canción elegida (`elegidaId`) es estado **temporal**: no se guarda. Si la quitan o cambio de playlist, se abre la primera.
- Problema encontrado: cada `render()` reemplaza el HTML y la estantería volvía al inicio al elegir un estuche. Arreglo: `renderPlaylistActiva` lee `scrollLeft` antes de pintar y lo restaura después (solo si es la misma playlist).
- El orden (Recientes, Título…) aplica igual a la estantería, y Quitar usa el mismo modal propio.

## 2026-11-30 — Playlists como protagonista + "road to arequipa"
**Para qué:** pedí que las playlists tomen protagonismo y que el buscador quede en segundo plano sin ocupar espacio; y sumar mi playlist "road to arequipa + morat 💞".
**Decisiones:**
- Buscador compacto en la cabecera, al lado del título. Los resultados son una **tira horizontal** que solo aparece al buscar y se cierra con **Cerrar**.
- Playlists a todo el ancho: portadas de 150 px y cabecera con estuche, título grande y las 4 estadísticas en fila.
- Las playlists de ejemplo ahora llevan la **versión** en que se sumaron (`version` en el JSON). La app agrega las que son más nuevas que su `demoVersion` (ahora 3): quien ya tenía las anteriores recibe "road to arequipa", y las que borró siguen sin volver.
- **Hallazgo:** con `scroll-snap` el primer estuche de la tira quedaba cortado; el imán alinea con el borde, no con el padding. Arreglo: `scroll-padding-inline`.

## 2026-11-30 — Home al estilo visionOS + radio en vivo (HU-P4)
**Para qué:** pedí que el home se vea como una referencia de Apple Music en visionOS (cápsula de navegación, carrusel de portadas, reproductor flotante), con la lupa dentro de la cápsula, y pregunté si se podía conectar una radio.
**Decisiones:**
- **Vidrio claro** en vez del vidrio oscuro de la referencia, para no perder el "iOS claro" que había pedido antes. El fondo es la portada activa desenfocada (`blur(80px)`), como hace Apple Music.
- La lupa **es** el botón de buscar (submit): sigue la regla del contrato de buscar con botón o Enter, nunca al tipear.
- Carrusel 3D: `ui.js` calcula la posición de cada portada respecto de la activa (`--x`, `--r`, `--s`, `--z`) y el CSS solo las aplica. Se mueve con las flechas, el teclado (← →) o haciendo clic en una portada lateral.
- Radio: **Radio Browser**, API libre, sin clave y con CORS. Solo uso emisoras **https** (en GitHub Pages un audio http se bloquea por contenido mixto) y pruebo un segundo servidor espejo si el primero falla. Todo el formato de la API vive en `api.js` + `models/Emisora.js`, igual que iTunes.
- El reproductor flotante sirve para los adelantos (con anterior/siguiente dentro de la playlist activa y cuenta regresiva) y para la radio (EN VIVO + tiempo al aire). Un solo `Audio` para todo: nunca suenan dos cosas a la vez.
**Bug encontrado al probar:** al cambiar de filtro de radio, la lista de emisoras se vacía mientras carga y el reproductor perdía la emisora (se ocultaba **pero el audio seguía sonando**). Arreglo: el estado guarda la emisora completa que suena (`sonandoRadio`), no solo su id.
**Pendiente conocido:** algunos logos de emisoras apuntan a dominios que ya no existen; la app los quita y deja las iniciales, pero el navegador igual anota el fallo de red en la consola.

## 2026-11-30 — Bug en producción: "la página se ve rota"
**Qué pasó:** después de publicar, en mi Chrome la app se veía sin estilos: botones gigantes, lista con viñetas, sin carrusel.
**Causa:** GitHub Pages manda `cache-control: max-age=600`. Mi navegador tenía el CSS y el JS de la versión anterior guardados y los mezcló con el HTML nuevo (que ya usaba clases y módulos nuevos).
**Arreglo:** versión en las URLs (`styles.css?v=…`, `app.js?v=…`) y un **import map** que aplica la misma versión a cada módulo que importa `app.js` (si no, `./ui.js` seguiría saliendo de la caché). El JSON de ejemplo se pide con `cache: 'no-cache'`. Al publicar un cambio se sube el número de versión.

## 2026-11-30 — HU-P2 implementada + Radio Oxígeno no sonaba
**HU-P2 (copiar como texto):**
- El texto se arma con una **función pura** en `state.js` (`playlistComoTexto`), que reutiliza `calcularStats` y `ordenarCanciones`: copia en el orden que estoy viendo.
- `navigator.clipboard.writeText` va en `try/catch`: sin permiso, el botón dice "No se pudo copiar" y la app sigue. La confirmación "¡Copiada!" dura 2 s en el mismo botón.

**Bug: Radio Oxígeno no sonaba.**
- Causa: su señal es **HLS** (`live.m3u8`). Safari lo reproduce nativo; Chrome en escritorio no (necesitaría una librería, y el contrato las prohíbe).
- Arreglo 1: Oxígeno usa Mediastream, que ofrece la **misma señal sin HLS** cambiando `live.m3u8` por `icecast.audio` (lo comprobé con `curl`: devuelve audio AAC y permite CORS para mi sitio).
- Arreglo 2: para el resto de emisoras HLS, `api.js` pregunta al navegador `canPlayType('application/vnd.apple.mpegurl')`. Si no puede, esas emisoras no se muestran en vez de fallar al pulsarlas.

## 2026-11-30 — "Mostrar más" para playlists de 1000+ canciones
**Para qué:** "working" tiene 1023 canciones. Pintar 1000 estuches en cada clic (agregar, ▶, ordenar) pone lenta la página.
**Decisiones:**
- Se muestran **de a 60** (`visibles` en el estado, no se guarda). Al final, "Mostrar 60 más · quedan N". Las estadísticas siguen usando **todas** las canciones.
- Además del botón, un `IntersectionObserver` carga la siguiente tanda cuando el botón entra en pantalla: al bajar en la grilla o al llegar al final de la estantería. El botón se queda para quien navega con teclado.
- Cambiar de playlist o de orden vuelve a 60.
- Detalle encontrado: cada `render()` crea un botón nuevo y el observador quedaba mirando el viejo. Arreglo: todos los `render(getState())` de `app.js` pasan por `pintar()`, que vuelve a observar el botón.
**Medición (playlist sintética de 1100):** re-render con 60 visibles ≈ 58 ms; con las 1100 pintadas, más de 1,4 s.

## 2026-11-30 — "working" y "taylor-morat" completas (1000+ canciones)
**Problema:** la página pública de Apple Music entrega solo las primeras **300** canciones; las siguientes exigen una credencial de desarrollador de Apple, que no corresponde usar.
**Solución:**
1. Leí las playlists **desde la app Música de mi Mac** (JavaScript for Automation): nombre, artista, álbum y duración de las 1023 + 578 canciones.
2. Las que ya estaban (primeras 300) se reutilizan; el resto se busca en la **API de búsqueda de iTunes** por nombre + artista, eligiendo la coincidencia con mejor título, artista, álbum y duración. Respetando el límite (~1 consulta cada 3 s) tardó ~1 h; el script guarda avance y espera si recibe 403.
3. Segunda pasada para las que faltaban (título sin "feat.", primer artista, tiendas PE y US).
4. **Auditoría de la IA… y de mi script:** revisé las coincidencias y descarté las que eran **otra versión** (remix, acústica, en vivo, en portugués) cuando el original no lo decía. "Paparazzi" de Lady Gaga, por ejemplo, solo aparecía como remix.
**Resultado:** working 903 canciones únicas (55 h 50 min), taylor-morat 414 (25 h); 38 y 7 sin coincidencia en el catálogo público de iTunes. La diferencia restante son canciones repetidas en mis propias playlists (la app no admite duplicados).
**En la app:** `DEMO_VERSION = 4`. Quien ya tenía "working" con 288 recibe las canciones que faltan al final (por `trackId`), sin perder las suyas.

## 2026-12-22 — Mejoras después del Demo Day
**Para qué:** resolver dos preguntas que podía hacerme el instructor y dejar la documentación al día.
**Preguntas de la IA y mis decisiones:**
- *¿Qué pasa con dos pestañas abiertas?* → Antes, la última que guardaba borraba lo de la otra. Ahora `app.js` escucha el evento `storage`, que el navegador dispara en las **otras** pestañas cuando cambia localStorage: vuelve a leer lo guardado (con la misma validación) y repinta. No guarda en ese momento, para que las pestañas no se pisen entre sí.
- *¿Cómo muestro más de 10 resultados sin gastar el límite de iTunes?* → Botón **Ver más resultados** al final de la tira: cada clic es una sola consulta con 10 más, hasta 50. Los resultados que ya se ven no se borran mientras carga, y si falla se quedan. Solo aparece si iTunes llenó el límite pedido (`resultCount`), es decir, si puede haber más.
- Docs corregidos: HU-P2 figuraba como pendiente en SPRINTS.md y HU-P3 hablaba de 3 playlists (son 4).
- *¿Cómo encuentro una canción entre las 903 de "working"?* → Buscador **dentro de la playlist** (HU08 ampliada). Aquí sí filtra **al escribir**, porque no consulta ninguna API: solo recorre mis canciones. Busca por título y artista, ignora tildes y mayúsculas (`normalize('NFD')`), y si escribo dos palabras deben estar las dos. Las estadísticas siguen contando toda la playlist; el filtro no se guarda y se limpia al cambiar de playlist. Detalle encontrado al probar: como cada `render()` rehace el HTML, el campo perdía el foco al escribir; ahora `ui.js` devuelve el foco y el cursor a su lugar.
- *¿Cómo distingo playlists nuevas que todavía no tienen canciones?* → Antes todas mostraban el mismo cuadro azul con ♪. Ahora `ui.js` calcula un **tono de color a partir del nombre** (`tonoDe`: suma los códigos de sus letras y se queda con un número de 0 a 359) y el CSS arma el degradado con `hsl(var(--tono) …)`. No se guarda nada nuevo: el mismo nombre da siempre el mismo color, así que sobrevive a la recarga.
