import { formatearMinSeg } from './state.js';

const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');

// Los textos vienen de una API externa: se escapan antes de meterlos en innerHTML.
export function escapar(texto) {
  return String(texto)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resultadoHTML(cancion) {
  return `
    <li class="cancion">
      <img class="cancion__caratula" src="${escapar(cancion.caratula)}" alt="" width="56" height="56" loading="lazy">
      <div class="cancion__info">
        <p class="cancion__titulo">${escapar(cancion.titulo)}</p>
        <p class="cancion__meta">${escapar(cancion.artista)} · ${formatearMinSeg(cancion.duracionMs)}</p>
      </div>
    </li>`;
}

function renderBusqueda(busqueda) {
  $estadoBusqueda.className = 'estado';
  $estadoBusqueda.textContent = busqueda.estado === 'invalido' ? busqueda.mensaje : '';
  $resultados.innerHTML = busqueda.resultados.map(resultadoHTML).join('');
}

export function render(state) {
  renderBusqueda(state.busqueda);
}
