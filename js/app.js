import { buscarCanciones } from './api.js';
import { getState, setBusqueda, normalizarTexto } from './state.js';
import { render } from './ui.js';

const $formBusqueda = document.querySelector('#form-busqueda');
const $inputBusqueda = document.querySelector('#input-busqueda');
const $estadoBusqueda = document.querySelector('#estado-busqueda');

// Decisión: se busca solo con el botón o Enter (submit), nunca al tipear,
// porque la API acepta ~20 solicitudes por minuto.
async function buscar(textoCrudo) {
  const termino = normalizarTexto(textoCrudo);
  if (!termino) {
    setBusqueda({ estado: 'invalido', resultados: [], mensaje: 'Escribe un artista o una canción' });
    render(getState());
    return;
  }
  // Si ya hay una búsqueda en curso no se lanza otra (el botón también se deshabilita).
  if (getState().busqueda.estado === 'cargando') return;

  setBusqueda({ estado: 'cargando', termino, resultados: [], mensaje: '' });
  render(getState());

  try {
    const resultados = await buscarCanciones(termino);
    setBusqueda({ estado: resultados.length ? 'ok' : 'vacio', resultados });
  } catch (error) {
    console.warn('Búsqueda fallida:', error);
    setBusqueda({ estado: 'error', resultados: [], mensaje: error.message });
  }
  render(getState());
}

$formBusqueda.addEventListener('submit', (evento) => {
  evento.preventDefault();
  buscar($inputBusqueda.value);
});

$estadoBusqueda.addEventListener('click', (evento) => {
  if (evento.target.closest('[data-accion="reintentar"]')) {
    buscar(getState().busqueda.termino);
  }
});

render(getState());
