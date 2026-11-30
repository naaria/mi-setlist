import { Playlist } from './models/Playlist.js';

// Estado único de la app. Nunca se muta: cada cambio crea un objeto nuevo.
let state = {
  playlists: [],
  activaId: null,
  busqueda: { estado: 'inicial', termino: '', resultados: [], mensaje: '' },
};

export const getState = () => state;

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
