// Estado único de la app. Nunca se muta: cada cambio crea un objeto nuevo.
let state = {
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
