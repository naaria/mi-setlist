import { Playlist } from './models/Playlist.js';
import { Cancion } from './models/Cancion.js';

// Estado único de la app. Nunca se muta: cada cambio crea un objeto nuevo.
let state = {
  playlists: [],
  activaId: null,
  orden: 'recientes',
  vista: 'grilla', // 'grilla' | 'estante' (se guarda)
  elegidaId: null, // canción abierta en la estantería (no se guarda)
  visibles: 60, // cuántas canciones de la playlist activa se pintan (no se guarda)
  filtro: '', // texto para buscar dentro de la playlist activa (no se guarda)
  datosCorruptos: false,
  demoVersion: 0, // versión de las playlists de ejemplo ya aplicada (0 = nunca)
  sonandoTrackId: null, // HU-P1: adelanto que está sonando (no se guarda)
  sonandoRadio: null, // la emisora que suena, completa: sigue disponible aunque cambie la lista (no se guarda)
  seccion: 'playlists', // 'playlists' | 'radio'
  radio: { estado: 'inicial', filtro: 'peru', emisoras: [], mensaje: '', aviso: '' },
  busqueda: { estado: 'inicial', termino: '', resultados: [], mensaje: '', limite: 10, hayMas: false },
};

export const getState = () => state;

// Lo que se persiste: la búsqueda es temporal y no se guarda.
export function datosParaGuardar() {
  const { playlists, activaId, orden, vista, demoVersion } = state;
  return { playlists, activaId, orden, vista, demoVersion };
}

// Carga lo leído de localStorage (ya validado en storage.js). Los constructores
// de Playlist y Cancion rehidratan las fechas (texto → Date).
export function cargarEstado(datos) {
  const playlists = datos.playlists.map((p) => new Playlist(p));
  const activaId = playlists.some((p) => p.id === datos.activaId)
    ? datos.activaId
    : playlists[0]?.id ?? null;
  const orden = ORDENES[datos.orden] ? datos.orden : 'recientes';
  // Compatibilidad: antes se guardaba demoCargada: true (equivale a la versión 1, sin portadas).
  const demoVersion = Number.isInteger(datos.demoVersion) ? datos.demoVersion : datos.demoCargada === true ? 1 : 0;
  const vista = VISTAS[datos.vista] ? datos.vista : 'grilla';
  state = { ...state, playlists, activaId, orden, vista, demoVersion, datosCorruptos: false };
}

// v1: las 3 playlists de Apple Music · v2: sus portadas · v3: "road to arequipa"
// v4: "working" y "taylor-morat…" completas (la web de Apple solo daba las primeras 300)
export const DEMO_VERSION = 4;

// HU-P3 — Mis playlists reales al entrar
// Playlists de ejemplo. Cada una trae la versión en que se sumó al archivo:
// - Se agregan las que son más nuevas que la versión ya aplicada y no existen (por nombre).
// - Siempre se completa la portada de las que ya existen con ese nombre y no tienen.
// Al terminar se guarda la versión: las que la persona eliminó no vuelven.
export function agregarPlaylistsDemo(playlistsDemo) {
  const mismoNombre = (a, b) => a.toLowerCase() === b.toLowerCase();
  const conPortada = state.playlists.map((p) => {
    const demo = playlistsDemo.find((d) => mismoNombre(d.nombre, p.nombre));
    if (!demo) return p;
    // Si la playlist de ejemplo creció en una versión nueva, se suman las canciones que faltan
    // (por trackId) al final, sin tocar las que la persona ya tiene.
    const faltan = (demo.version ?? 1) > state.demoVersion
      ? demo.canciones.filter((c) => !p.canciones.some((x) => x.trackId === c.trackId))
      : [];
    if (!faltan.length && (p.portada || !demo.portada)) return p;
    return new Playlist({
      ...p,
      portada: p.portada || demo.portada || '',
      canciones: [...p.canciones, ...faltan],
    });
  });
  const nuevas = playlistsDemo
    .filter((d) => (d.version ?? 1) > state.demoVersion)
    .filter((d) => !conPortada.some((p) => mismoNombre(p.nombre, d.nombre)))
    .map((d) => new Playlist(d));
  const playlists = [...nuevas, ...conPortada];
  // La primera de ejemplo queda a la vista en el home; si no se sumó ninguna, no cambia.
  const activaId = nuevas[0]?.id ?? state.activaId ?? playlists[0]?.id ?? null;
  state = { ...state, playlists, activaId, demoVersion: DEMO_VERSION };
}

export function marcarDatosCorruptos() {
  state = { ...state, datosCorruptos: true };
}

// "Empezar de cero": playlists vacías, la búsqueda actual se conserva.
export function reiniciar() {
  state = { ...state, playlists: [], activaId: null, datosCorruptos: false, demoVersion: DEMO_VERSION };
}

// "Ver más resultados" pide de a 10 más, hasta 50 (cada clic es una consulta a iTunes).
export const PASO_BUSQUEDA = 10;
export const MAX_BUSQUEDA = 50;

export function setBusqueda(cambios) {
  state = { ...state, busqueda: { ...state.busqueda, ...cambios } };
}

// "  soda    stereo " → "soda stereo"
export const normalizarTexto = (texto) => texto.trim().replace(/\s+/g, ' ');

// 213000 → "3:33"
export function formatearMinSeg(ms) {
  const totalSeg = Math.round(ms / 1000);
  const min = Math.floor(totalSeg / 60);
  const seg = String(totalSeg % 60).padStart(2, '0');
  return `${min}:${seg}`;
}

// 4980000 → "1 h 23 min" · 3600000 → "1 h" · 720000 → "12 min" · 0 → "0 min"
export function formatearDuracion(ms) {
  if (ms <= 0) return '0 min';
  const totalMin = Math.max(1, Math.round(ms / 60000)); // 20 s cuentan como "1 min", no "0"
  const horas = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  if (horas === 0) return `${min} min`;
  return min === 0 ? `${horas} h` : `${horas} h ${min} min`;
}

// El valor que más se repite en una lista. En empate gana el que apareció primero.
function masRepetido(valores) {
  const conteo = valores.reduce((mapa, v) => new Map(mapa).set(v, (mapa.get(v) ?? 0) + 1), new Map());
  return valores.reduce((mejor, v) => (mejor === null || conteo.get(v) > conteo.get(mejor) ? v : mejor), null);
}

// HU07 — Duración total y estadísticas
// Función pura: recibe una playlist y devuelve sus estadísticas sin tocar el estado.
// Se calcula en cada render, así nunca queda desactualizada.
export function calcularStats(playlist) {
  const { canciones } = playlist;
  const totalMs = canciones.reduce((suma, c) => suma + c.duracionMs, 0);
  return {
    cantidad: canciones.length,
    totalMs,
    duracion: formatearDuracion(totalMs),
    topArtista: masRepetido(canciones.map((c) => c.artista)),
    topGenero: masRepetido(canciones.map((c) => c.genero)),
  };
}

// ===== Orden =====

const comparar = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });

// Cada criterio es una función de comparación para sort.
export const ORDENES = {
  recientes: { corta: 'Recientes', etiqueta: 'Recién agregadas', comparar: (a, b) => b.agregadaEn - a.agregadaEn },
  titulo: { corta: 'Título', etiqueta: 'Título (A–Z)', comparar: (a, b) => comparar(a.titulo, b.titulo) },
  artista: { corta: 'Artista', etiqueta: 'Artista (A–Z)', comparar: (a, b) => comparar(a.artista, b.artista) || comparar(a.titulo, b.titulo) },
  duracion: { corta: 'Duración', etiqueta: 'Duración (más corta primero)', comparar: (a, b) => a.duracionMs - b.duracionMs },
};

// HU08 — Ordenar la playlist
// Copia antes de ordenar: sort() muta el array, y el estado no se muta nunca.
export function ordenarCanciones(canciones, orden) {
  const criterio = ORDENES[orden] ?? ORDENES.recientes;
  return [...canciones].sort(criterio.comparar);
}

export function setOrden(orden) {
  if (ORDENES[orden]) state = { ...state, orden, visibles: PAGINA };
}

// ===== "Mostrar más" =====
// Una playlist puede tener más de 1000 canciones: pintar 1000 estuches en cada clic
// pone lenta la página. Se muestran de a 60; las estadísticas usan todas.
export const PAGINA = 60;

// ===== Buscar dentro de la playlist =====
// Sin tildes ni mayúsculas: "angel" encuentra "Ángel". Cada palabra debe estar
// en el título o el artista: "morat aitana" encuentra las que tienen las dos.
const sinTildes = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function setFiltro(texto) {
  state = { ...state, filtro: texto, visibles: PAGINA };
}

export function filtrarCanciones(canciones, filtro) {
  const palabras = sinTildes(normalizarTexto(filtro)).split(' ').filter(Boolean);
  if (!palabras.length) return canciones;
  return canciones.filter((c) => {
    const texto = sinTildes(`${c.titulo} ${c.artista}`);
    return palabras.every((p) => texto.includes(p));
  });
}

export function mostrarMas() {
  state = { ...state, visibles: state.visibles + PAGINA };
}

// ===== Vista: grilla de estuches o estantería =====

export const VISTAS = {
  grilla: { corta: 'Grilla' },
  estante: { corta: 'Estante' },
};

export function setVista(vista) {
  if (VISTAS[vista]) state = { ...state, vista };
}

export function elegirEnEstante(cancionId) {
  state = { ...state, elegidaId: cancionId };
}

// ===== Playlists =====

export const getPlaylistActiva = () =>
  state.playlists.find((p) => p.id === state.activaId) ?? null;

// HU03 — Crear playlists
// Devuelve { ok, error } para que la UI muestre el aviso sin usar alert().
export function crearPlaylist(nombreCrudo) {
  const nombre = normalizarTexto(nombreCrudo);
  if (!nombre) {
    return { ok: false, error: 'Ponle un nombre a tu playlist' };
  }
  // Decisión: "Road trip" y " road  TRIP " son el mismo nombre.
  const repetido = state.playlists.some((p) => p.nombre.toLowerCase() === nombre.toLowerCase());
  if (repetido) {
    return { ok: false, error: 'Ya tienes una playlist con ese nombre' };
  }

  const nueva = new Playlist({ nombre });
  state = { ...state, playlists: [...state.playlists, nueva], activaId: nueva.id };
  return { ok: true };
}

export function seleccionarPlaylist(id) {
  if (state.playlists.some((p) => p.id === id)) {
    state = { ...state, activaId: id, visibles: PAGINA, filtro: '' };
  }
}

// HU04 — Agregar canciones a una playlist
// Agrega una canción de los resultados a la playlist activa.
// Decisión: una canción no se repite dentro de la misma playlist (se compara por trackId).
export function agregarCancion(trackId) {
  const activa = getPlaylistActiva();
  const cancion = state.busqueda.resultados.find((c) => c.trackId === trackId);
  if (!activa || !cancion) return false;
  if (activa.canciones.some((c) => c.trackId === trackId)) return false;

  // Copia con id propio y fecha de agregado: el resultado de búsqueda no se toca.
  const nueva = new Cancion({ ...cancion, id: crypto.randomUUID(), agregadaEn: new Date() });
  state = {
    ...state,
    playlists: state.playlists.map((p) =>
      p.id === activa.id ? new Playlist({ ...p, canciones: [...p.canciones, nueva] }) : p),
  };
  return true;
}

// HU06 — Quitar con confirmación
// Quitar con .filter: devuelve un array nuevo sin tocar el original (splice lo mutaría).
export function quitarCancion(cancionId) {
  const activa = getPlaylistActiva();
  if (!activa) return;
  state = {
    ...state,
    playlists: state.playlists.map((p) =>
      p.id === activa.id
        ? new Playlist({ ...p, canciones: p.canciones.filter((c) => c.id !== cancionId) })
        : p),
  };
}

// Al borrar la activa, pasa a ser activa la primera que quede (o ninguna).
export function eliminarPlaylist(id) {
  const playlists = state.playlists.filter((p) => p.id !== id);
  const activaId = state.activaId === id ? playlists[0]?.id ?? null : state.activaId;
  state = { ...state, playlists, activaId, visibles: PAGINA };
}

// ===== HU-P1: adelantos de 30 s =====

export function setSonando(trackId) {
  state = { ...state, sonandoTrackId: trackId };
}

// La canción puede venir de los resultados o de la playlist activa.
export function buscarCancionPorTrack(trackId) {
  return state.busqueda.resultados.find((c) => c.trackId === trackId)
    ?? getPlaylistActiva()?.canciones.find((c) => c.trackId === trackId)
    ?? null;
}

// ===== Secciones y radio =====

export function setSeccion(seccion) {
  if (seccion === 'playlists' || seccion === 'radio') state = { ...state, seccion };
}

export const FILTROS_RADIO = {
  peru: 'Perú',
  pop: 'Pop',
  rock: 'Rock',
  lofi: 'Lo-fi',
  noticias: 'Noticias',
};

export function setRadio(cambios) {
  state = { ...state, radio: { ...state.radio, ...cambios } };
}

export function setSonandoRadio(emisora) {
  state = { ...state, sonandoRadio: emisora };
}

export const getEmisora = (id) => state.radio.emisoras.find((e) => e.id === id) ?? null;

// ===== HU-P2: copiar la playlist como texto =====
// "Road trip (2 canciones · 8 min)" + una línea por canción, en el orden que se está viendo.
export function playlistComoTexto(playlist, orden) {
  const { cantidad, duracion } = calcularStats(playlist);
  const lineas = ordenarCanciones(playlist.canciones, orden)
    .map((c, i) => `${i + 1}. ${c.titulo} — ${c.artista} (${formatearMinSeg(c.duracionMs)})`);
  return [`${playlist.nombre} (${cantidad} ${cantidad === 1 ? 'canción' : 'canciones'} · ${duracion})`, ...lineas].join('\n');
}
