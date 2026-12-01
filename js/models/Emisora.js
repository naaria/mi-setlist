// Modelo de una emisora de radio. Los datos de Radio Browser se adaptan a esta
// forma en api.js, igual que las canciones de iTunes.
export class Emisora {
  constructor({ id, nombre, pais = '', etiquetas = [], logo = '', stream, codec = '', bitrate = 0 }) {
    this.id = id;
    this.nombre = nombre;
    this.pais = pais;
    this.etiquetas = etiquetas;
    this.logo = logo;
    this.stream = stream;
    this.codec = codec;
    this.bitrate = bitrate;
  }
}
