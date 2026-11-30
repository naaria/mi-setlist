import { buscarCanciones } from './api.js';
import { getState, setBusqueda, normalizarTexto } from './state.js';
import { render } from './ui.js';

const $formBusqueda = document.querySelector('#form-busqueda');
const $inputBusqueda = document.querySelector('#input-busqueda');

// Decisión: se busca solo con el botón o Enter (submit), nunca al tipear,
// porque la API acepta ~20 solicitudes por minuto.
async function buscar(textoCrudo) {
  const termino = normalizarTexto(textoCrudo);
  if (!termino) {
    setBusqueda({ estado: 'invalido', resultados: [], mensaje: 'Escribe un artista o una canción' });
    render(getState());
    return;
  }

  const resultados = await buscarCanciones(termino);
  setBusqueda({ estado: 'ok', termino, resultados, mensaje: '' });
  render(getState());
}

$formBusqueda.addEventListener('submit', (evento) => {
  evento.preventDefault();
  buscar($inputBusqueda.value);
});

render(getState());
