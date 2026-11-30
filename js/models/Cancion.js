// Modelo de una canción. Los datos de iTunes se adaptan a esta forma en api.js,
// así el resto de la app no depende de los nombres de campo de la API.
export class Cancion {
  constructor({
    id = crypto.randomUUID(),
    trackId,
    titulo,
    artista,
    caratula = '',
    duracionMs = 0,
    genero = 'Sin género',
    previewUrl = '',
    agregadaEn = null,
  }) {
    this.id = id;
    this.trackId = trackId;
    this.titulo = titulo;
    this.artista = artista;
    this.caratula = caratula;
    this.duracionMs = duracionMs;
    this.genero = genero;
    this.previewUrl = previewUrl;
    // Rehidratación: si viene como texto (desde localStorage) vuelve a ser Date.
    this.agregadaEn = agregadaEn ? new Date(agregadaEn) : null;
  }
}
