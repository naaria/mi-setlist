import { Cancion } from './models/Cancion.js';

const URL_BASE = 'https://itunes.apple.com/search';

// Error con un "tipo" para que la UI decida qué mensaje mostrar.
export class ErrorBusqueda extends Error {
  constructor(mensaje, tipo) {
    super(mensaje);
    this.name = 'ErrorBusqueda';
    this.tipo = tipo; // 'sin-conexion' | 'red' | 'limite' | 'http'
  }
}

// Única función que conoce el formato de iTunes: si la API cambia, solo se toca este archivo.
function adaptarCancion(item) {
  return new Cancion({
    trackId: item.trackId,
    titulo: item.trackName,
    artista: item.artistName,
    caratula: item.artworkUrl100,
    duracionMs: item.trackTimeMillis ?? 0,
    genero: item.primaryGenreName ?? 'Sin género',
    previewUrl: item.previewUrl ?? '',
  });
}

// Playlists de ejemplo (sacadas de Apple Music con la API de lookup de iTunes).
// Es un archivo del propio sitio: misma app, sin backend.
export async function cargarPlaylistsDemo() {
  const respuesta = await fetch('data/playlists-demo.json');
  if (!respuesta.ok) throw new Error(`No se pudieron cargar las playlists de ejemplo (${respuesta.status})`);
  return respuesta.json();
}

export async function buscarCanciones(termino) {
  const params = new URLSearchParams({ term: termino, entity: 'song', limit: '10' });

  let respuesta;
  try {
    respuesta = await fetch(`${URL_BASE}?${params}`);
  } catch {
    // fetch solo falla así cuando no hubo respuesta. Ojo: cuando iTunes corta por
    // rate limit a veces responde sin cabeceras CORS y el navegador lo ve igual.
    if (!navigator.onLine) {
      throw new ErrorBusqueda('Sin conexión a internet. Revisa tu WiFi e inténtalo de nuevo.', 'sin-conexion');
    }
    throw new ErrorBusqueda('No pudimos conectar con iTunes. Si buscaste muchas veces seguidas, espera un minuto.', 'red');
  }

  if (respuesta.status === 403) {
    throw new ErrorBusqueda('Demasiadas búsquedas seguidas. Espera un minuto e inténtalo de nuevo.', 'limite');
  }
  if (!respuesta.ok) {
    throw new ErrorBusqueda(`iTunes respondió con un error (${respuesta.status}). Inténtalo de nuevo.`, 'http');
  }

  const datos = await respuesta.json();
  // Solo canciones con id y nombre: iTunes a veces mezcla otros tipos.
  return (datos.results ?? [])
    .filter((item) => item.kind === 'song' && item.trackId && item.trackName)
    .map(adaptarCancion);
}
