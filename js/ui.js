import { formatearMinSeg } from './state.js';

const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');
const $btnBuscar = document.querySelector('#btn-buscar');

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

// Un solo lugar decide qué se ve en cada estado de la búsqueda.
function estadoBusquedaHTML(busqueda) {
  switch (busqueda.estado) {
    case 'cargando':
      return { clase: 'estado cargando', html: `Buscando «${escapar(busqueda.termino)}»…` };
    case 'vacio':
      return { clase: 'estado', html: `No encontramos canciones para «${escapar(busqueda.termino)}». Prueba con otro nombre.` };
    case 'error':
      return {
        clase: 'estado estado--error',
        html: `<span>${escapar(busqueda.mensaje)}</span>
               <button type="button" class="btn btn--chico" data-accion="reintentar">Reintentar</button>`,
      };
    case 'invalido':
      return { clase: 'estado', html: escapar(busqueda.mensaje) };
    default:
      return { clase: 'estado', html: '' };
  }
}

function renderBusqueda(busqueda) {
  const { clase, html } = estadoBusquedaHTML(busqueda);
  $estadoBusqueda.className = clase;
  $estadoBusqueda.innerHTML = html;
  $btnBuscar.disabled = busqueda.estado === 'cargando';
  $resultados.innerHTML = busqueda.resultados.map(resultadoHTML).join('');
}

export function render(state) {
  renderBusqueda(state.busqueda);
}
