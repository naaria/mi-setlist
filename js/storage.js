// Única puerta a localStorage. Todo va envuelto en try/catch: localStorage puede
// estar lleno, bloqueado (modo privado) o tener texto que no es JSON.
export const CLAVE = 'mi-setlist';

// HU05 — Mis playlists persisten (guardar)
export function guardar(datos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
    return true;
  } catch (error) {
    console.warn('No se pudo guardar en localStorage:', error);
    return false;
  }
}

export function borrar() {
  try {
    localStorage.removeItem(CLAVE);
  } catch (error) {
    console.warn('No se pudo borrar localStorage:', error);
  }
}

// ===== Validación de estructura =====
// Que JSON.parse funcione no basta: '{"playlists": 5}' es JSON válido y aun así
// rompería la app. Se revisa cada campo que la UI usa.

const esTextoNoVacio = (valor) => typeof valor === 'string' && valor.trim() !== '';
const esFechaValida = (valor) => valor !== null && !Number.isNaN(new Date(valor).getTime());

function esCancionValida(c) {
  return typeof c === 'object' && c !== null
    && esTextoNoVacio(c.id)
    && Number.isFinite(c.trackId)
    && esTextoNoVacio(c.titulo)
    && typeof c.artista === 'string'
    && Number.isFinite(c.duracionMs) && c.duracionMs >= 0
    && esFechaValida(c.agregadaEn);
}

function esPlaylistValida(p) {
  return typeof p === 'object' && p !== null
    && esTextoNoVacio(p.id)
    && esTextoNoVacio(p.nombre)
    && (p.portada === undefined || typeof p.portada === 'string')
    && Array.isArray(p.canciones)
    && p.canciones.every(esCancionValida);
}

// HU09 — Datos corruptos no rompen la app
export function esEstructuraValida(datos) {
  return typeof datos === 'object' && datos !== null && !Array.isArray(datos)
    && Array.isArray(datos.playlists)
    && datos.playlists.every(esPlaylistValida)
    && (datos.activaId === null || datos.activaId === undefined || typeof datos.activaId === 'string')
    && (datos.orden === undefined || typeof datos.orden === 'string')
    && (datos.vista === undefined || typeof datos.vista === 'string');
}

// HU05 — Mis playlists persisten (cargar)
// Devuelve { estado: 'vacio' } | { estado: 'ok', datos } | { estado: 'corrupto' }.
export function cargar() {
  let texto;
  try {
    texto = localStorage.getItem(CLAVE);
  } catch (error) {
    console.warn('localStorage no está disponible:', error);
    return { estado: 'vacio' };
  }
  if (texto === null) return { estado: 'vacio' };

  try {
    const datos = JSON.parse(texto);
    return esEstructuraValida(datos) ? { estado: 'ok', datos } : { estado: 'corrupto' };
  } catch {
    return { estado: 'corrupto' };
  }
}
