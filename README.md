# 🎵 Mi Setlist

Busca canciones en iTunes y arma playlists que siguen ahí cuando vuelves.

**▶ Demo en vivo:** https://naaria.github.io/mi-setlist/

![Búsqueda de "Soda Stereo" con resultados y la playlist Road trip](docs/busqueda.png)

## Diseño
Home al estilo **visionOS en claro**: cápsula de vidrio arriba (Playlists · Radio · búsqueda con la lupa adentro), **carrusel 3D** de portadas, fondo ambiental con la portada activa desenfocada y **reproductor flotante** abajo.

Interfaz al estilo **iOS en modo claro** (colores de sistema, alerta y control segmentado de iOS) con la tipografía **Open Sauce Sans Light**. Cada canción es un **estuche de CD**: al pasar el mouse el disco se asoma, y cuando suena el adelanto sale del estuche girando. La playlist se puede ver en **grilla** o en **estante**: los estuches de canto y solapados, como al ojear CDs en una tienda; el que eliges se abre y muestra su ficha.

## Stack
- HTML, CSS y JavaScript vanilla con **módulos ESM** (sin librerías, sin build, sin backend)
- [API de búsqueda de iTunes](https://itunes.apple.com/search?term=soda+stereo&entity=song&limit=10)
- [Radio Browser](https://www.radio-browser.info/) para la radio en vivo (libre, sin clave, con CORS)
- `localStorage` para la persistencia
- Publicado en GitHub Pages

## Arquitectura

```
index.html          Estructura: búsqueda, panel de playlists y <dialog> de confirmación
css/styles.css      Tokens iOS en :root, estuches de CD en CSS puro, ajustes para móvil
fonts/              Open Sauce Sans 300/500/600 (licencia OFL), servida desde el sitio
data/
└── playlists-demo.json  Playlists de ejemplo (de Apple Music, datos de iTunes lookup)
js/
├── models/
│   ├── Cancion.js  Modelo de canción (rehidrata agregadaEn → Date)
│   ├── Emisora.js  Modelo de emisora de radio
│   └── Playlist.js Modelo de playlist (convierte sus canciones en Cancion)
├── api.js          fetch a iTunes + adaptarCancion() + carga de las playlists de ejemplo
├── state.js        Estado único e inmutable + funciones puras (stats, orden, formato)
├── storage.js      localStorage con try/catch + validación de estructura
├── ui.js           render() y pedirConfirmacion(); no cambia el estado
└── app.js          Eventos: cada cambio termina en guardar() → render()
```

## Historias de usuario

Detalle con criterios de aceptación en [HISTORIAS.md](HISTORIAS.md) · plan en [SPRINTS.md](SPRINTS.md) · trabajo con la IA en [PROMPTS.md](PROMPTS.md).

| HU | Historia | Sprint | Estado |
|---|---|---|---|
| HU01 | Buscar canciones | 1 | ✅ |
| HU02 | Estados de búsqueda: cargando, error, vacío, 403 | 1 | ✅ |
| HU03 | Crear y seleccionar playlists | 1 | ✅ |
| HU04 | Agregar canciones a la playlist activa | 1 | ✅ |
| HU05 | Persistencia al recargar | 1 | ✅ |
| HU06 | Quitar / eliminar con modal propio | 2 | ✅ |
| HU07 | Duración total y estadísticas | 2 | ✅ |
| HU08 | Ordenar la playlist | 2 | ✅ |
| HU09 | Datos corruptos → "Empezar de cero" | 2 | ✅ |
| **HU-P1** | **Escuchar un adelanto de 30 s** (propia) | Asíncrono | ✅ |
| **HU-P2** | **Copiar la playlist como texto** (propia) | Asíncrono | ✅ |
| **HU-P3** | **Playlists de ejemplo al entrar** (propia) | Asíncrono | ✅ |
| **HU-P4** | **Radio en vivo** (propia) | Asíncrono | ✅ |

<p>
  <img src="docs/playlist-stats.png" alt="Playlist Road trip con duración total, estadísticas y orden" width="360">
</p>

![HU propia: adelanto de 30 s sonando, con el botón en pausa en el resultado y en la playlist](docs/hu-propia-adelanto.png)

## Decisiones técnicas

**1. Validar la *estructura* de lo guardado, no solo que sea JSON.**
Mi primera versión envolvía `JSON.parse` en `try/catch` y creía que con eso bastaba. La auditoría con IA marcó que `{"playlists": 5}` es JSON válido y aun así tumba la app; lo comprobé en DevTools antes de aceptarlo. La alternativa era confiar en el `catch`, pero dejaba pasar justamente los datos que rompen la app. Ahora `storage.js` revisa cada playlist y cada canción (incluida la fecha) y, si algo falla, la app muestra **Empezar de cero** en vez de una pantalla en blanco.

**2. Buscar solo con botón, nunca al tipear.**
Cuando la IA me preguntó si la búsqueda se disparaba al tipear o con botón, elegí botón (y Enter) por el rate limit de ~20 solicitudes/min: buscar en cada tecla me bloquearía en segundos. Además el botón se deshabilita mientras carga para no gastar solicitudes dobles. Al probarlo descubrí que, cuando iTunes corta por límite, a veces responde **sin cabeceras CORS** y el navegador lo ve como error de red, no como 403; por eso el mensaje de error de red también sugiere esperar un minuto.

**Otras decisiones:** una canción no se repite en la misma playlist (por `trackId`); la duración se guarda en milisegundos y se formatea solo al mostrar; las estadísticas se calculan en cada render con `reduce` (nunca se guardan); `[...canciones].sort()` para no mutar el estado; un solo `Audio` para toda la app, así nunca suenan dos adelantos a la vez.

## Cómo correrlo localmente
Los módulos ESM no funcionan abriendo el archivo con doble clic (`file://`).

1. Clona el repo: `git clone https://github.com/naaria/mi-setlist.git`
2. Ábrelo en VS Code: `code mi-setlist`
3. Clic derecho en `index.html` → **Open with Live Server**

**Al publicar un cambio:** sube la versión `?v=…` en `index.html` (en el `<link>` del CSS, el import map y el `<script>`). GitHub Pages deja que el navegador guarde CSS y JS 10 minutos; con otra versión los pide de nuevo al instante.

Para probar la robustez: DevTools → Application → Local Storage → cambia el valor de `mi-setlist` a `{malformado}` y recarga.
