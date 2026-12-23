import { Cancion } from './models/Cancion.js';
import { Emisora } from './models/Emisora.js';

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
  // no-cache: pregunta al servidor si cambió (con etag) en vez de usar una copia vieja.
  const respuesta = await fetch('data/playlists-demo.json', { cache: 'no-cache' });
  if (!respuesta.ok) throw new Error(`No se pudieron cargar las playlists de ejemplo (${respuesta.status})`);
  return respuesta.json();
}

// HU01 — Buscar canciones (la llama el submit en app.js)
// Devuelve { canciones, hayMas }. hayMas: iTunes llenó el límite pedido, así que puede haber más.
export async function buscarCanciones(termino, limite = 10) {
  const params = new URLSearchParams({ term: termino, entity: 'song', limit: String(limite) });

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
  const canciones = (datos.results ?? [])
    .filter((item) => item.kind === 'song' && item.trackId && item.trackName)
    .map(adaptarCancion);
  return { canciones, hayMas: (datos.resultCount ?? 0) >= limite };
}

// ===== Radio en vivo: Radio Browser (https://www.radio-browser.info) =====
// API libre, sin clave y con CORS. Tiene varios servidores espejo: si uno falla, se prueba el otro.
const SERVIDORES_RADIO = ['https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info'];

// Qué pide cada filtro (las etiquetas visibles viven en state.js).
const PARAMS_RADIO = {
  peru: { countrycode: 'PE' },
  pop: { tag: 'pop' },
  rock: { tag: 'rock' },
  lofi: { tag: 'lofi' },
  noticias: { tag: 'noticias' },
};

// Chrome en escritorio no reproduce HLS (.m3u8) sin librerías; Safari sí.
const REPRODUCE_HLS = new Audio().canPlayType('application/vnd.apple.mpegurl') !== '';

// Devuelve una URL que este navegador pueda reproducir, o null.
function streamReproducible(item) {
  const url = item.url_resolved;
  // Mediastream (Oxígeno y otras radios peruanas) ofrece la misma señal sin HLS en /icecast.audio.
  const mediastream = url.match(/^(https:\/\/mdstrm\.com\/audio\/[a-z0-9]+)\/live\.m3u8/i);
  if (mediastream) return `${mediastream[1]}/icecast.audio`;
  const esHls = item.hls === 1 || /\.m3u8(\?|$)/i.test(url);
  return esHls && !REPRODUCE_HLS ? null : url;
}

function adaptarEmisora(item) {
  return new Emisora({
    id: item.stationuuid,
    nombre: item.name.trim(),
    pais: item.country,
    etiquetas: item.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3),
    // Solo logos https: en GitHub Pages una imagen http se bloquea por contenido mixto.
    logo: item.favicon.startsWith('https://') ? item.favicon : '',
    stream: streamReproducible(item),
    codec: item.codec,
    bitrate: item.bitrate,
  });
}

// HU-P4 — Radio en vivo (pide las emisoras)
export async function buscarEmisoras(filtro) {
  const params = new URLSearchParams({
    ...PARAMS_RADIO[filtro],
    order: 'clickcount',
    reverse: 'true',
    hidebroken: 'true',
    limit: '60',
  });

  let datos = null;
  for (const servidor of SERVIDORES_RADIO) {
    try {
      const respuesta = await fetch(`${servidor}/json/stations/search?${params}`);
      if (respuesta.ok) {
        datos = await respuesta.json();
        break;
      }
    } catch {
      // se prueba el siguiente servidor
    }
  }
  if (!datos) {
    throw new ErrorBusqueda(navigator.onLine
      ? 'No pudimos conectar con el directorio de radios. Inténtalo de nuevo en un momento.'
      : 'Sin conexión a internet. Revisa tu WiFi e inténtalo de nuevo.', 'red');
  }

  // Solo señales https (un audio http se bloquea en un sitio https) y sin nombres repetidos.
  const vistos = new Set();
  return datos
    .filter((item) => item.url_resolved?.startsWith('https://') && item.name?.trim() && streamReproducible(item))
    .filter((item) => {
      const clave = item.name.trim().toLowerCase();
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    })
    .slice(0, 24)
    .map(adaptarEmisora);
}
