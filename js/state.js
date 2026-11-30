import { Playlist } from './models/Playlist.js';
import { Cancion } from './models/Cancion.js';

// Estado único de la app. Nunca se muta: cada cambio crea un objeto nuevo.
let state = {
  playlists: [],
  activaId: null,
  datosCorruptos: false,
  busqueda: { estado: 'inicial', termino: '', resultados: [], mensaje: '' },
};

export const getState = () => state;

// Lo que se persiste: la búsqueda es temporal y no se guarda.
export function datosParaGuardar() {
  const { playlists, activaId } = state;
  return { playlists, activaId };
}

// Carga lo leído de localStorage (ya validado en storage.js). Los constructores
// de Playlist y Cancion rehidratan las fechas (texto → Date).
export function cargarEstado(datos) {
  const playlists = datos.playlists.map((p) => new Playlist(p));
  const activaId = playlists.some((p) => p.id === datos.activaId)
    ? datos.activaId
    : playlists[0]?.id ?? null;
  state = { ...state, playlists, activaId };
}

export function marcarDatosCorruptos() {
  state = { ...state, datosCorruptos: true };
}

// "Empezar de cero": playlists vacías, la búsqueda actual se conserva.
export function reiniciar() {
  state = { ...state, playlists: [], activaId: null, datosCorruptos: false };
}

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

// ===== Playlists =====

export const getPlaylistActiva = () =>
  state.playlists.find((p) => p.id === state.activaId) ?? null;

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
    state = { ...state, activaId: id };
  }
}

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
  state = { ...state, playlists, activaId };
}
