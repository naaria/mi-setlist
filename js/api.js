import { Cancion } from './models/Cancion.js';

const URL_BASE = 'https://itunes.apple.com/search';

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

export async function buscarCanciones(termino) {
  const params = new URLSearchParams({ term: termino, entity: 'song', limit: '10' });
  const respuesta = await fetch(`${URL_BASE}?${params}`);
  const datos = await respuesta.json();
  return datos.results.map(adaptarCancion);
}
