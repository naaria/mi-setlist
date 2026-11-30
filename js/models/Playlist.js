import { Cancion } from './Cancion.js';

export class Playlist {
  constructor({ id = crypto.randomUUID(), nombre, canciones = [], creadaEn = new Date(), portada = '' }) {
    this.id = id;
    this.nombre = nombre;
    this.portada = portada; // ruta o URL de la foto de portada ('' = se arma con las carátulas)
    // Cada canción vuelve a ser una instancia de Cancion (también al cargar desde localStorage).
    this.canciones = canciones.map((c) => (c instanceof Cancion ? c : new Cancion(c)));
    this.creadaEn = new Date(creadaEn);
  }
}
