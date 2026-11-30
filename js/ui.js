import { formatearMinSeg, calcularStats, ordenarCanciones, ORDENES } from './state.js';

const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');
const $btnBuscar = document.querySelector('#btn-buscar');
const $listaPlaylists = document.querySelector('#lista-playlists');
const $playlistActiva = document.querySelector('#playlist-activa');
const $avisoPlaylist = document.querySelector('#aviso-playlist');
const $avisoDatos = document.querySelector('#aviso-datos');
const $zonaPlaylists = document.querySelector('#zona-playlists');

const formatoFecha = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

// Los textos vienen de una API externa: se escapan antes de meterlos en innerHTML.
export function escapar(texto) {
  return String(texto)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// HU-P1: ▶ / ⏸ según si esa canción es la que suena. Sin adelanto no hay botón.
function botonAdelantoHTML(cancion, sonandoTrackId) {
  if (!cancion.previewUrl) return '';
  const sonando = cancion.trackId === sonandoTrackId;
  return `<button type="button" class="btn btn--icono ${sonando ? 'btn--sonando' : ''}" data-accion="adelanto"
            data-track="${cancion.trackId}" aria-pressed="${sonando}"
            aria-label="${sonando ? 'Detener' : 'Escuchar'} adelanto de ${escapar(cancion.titulo)}">${sonando ? '⏸' : '▶'}</button>`;
}

// El botón de cada resultado depende de la playlist activa.
function botonAgregarHTML(cancion, activa) {
  if (!activa) {
    return `<button type="button" class="btn btn--chico" disabled title="Crea una playlist primero">+ Agregar</button>`;
  }
  if (activa.canciones.some((c) => c.trackId === cancion.trackId)) {
    return `<button type="button" class="btn btn--chico btn--ok" disabled>✓ En la playlist</button>`;
  }
  return `<button type="button" class="btn btn--chico" data-accion="agregar" data-track="${cancion.trackId}"
            aria-label="Agregar ${escapar(cancion.titulo)} a ${escapar(activa.nombre)}">+ Agregar</button>`;
}

function resultadoHTML(cancion, activa, sonandoTrackId) {
  return `
    <li class="cancion">
      <img class="cancion__caratula" src="${escapar(cancion.caratula)}" alt="" width="56" height="56" loading="lazy">
      <div class="cancion__info">
        <p class="cancion__titulo">${escapar(cancion.titulo)}</p>
        <p class="cancion__meta">${escapar(cancion.artista)} · ${formatearMinSeg(cancion.duracionMs)}</p>
      </div>
      <div class="cancion__acciones">
        ${botonAdelantoHTML(cancion, sonandoTrackId)}
        ${botonAgregarHTML(cancion, activa)}
      </div>
    </li>`;
}

function cancionPlaylistHTML(cancion, indice, sonandoTrackId) {
  return `
    <li class="cancion">
      <span class="cancion__num">${indice + 1}</span>
      <img class="cancion__caratula" src="${escapar(cancion.caratula)}" alt="" width="56" height="56" loading="lazy">
      <div class="cancion__info">
        <p class="cancion__titulo">${escapar(cancion.titulo)}</p>
        <p class="cancion__meta">${escapar(cancion.artista)} · ${formatearMinSeg(cancion.duracionMs)}</p>
        <p class="cancion__fecha">agregada el ${formatoFecha.format(cancion.agregadaEn)}</p>
      </div>
      <div class="cancion__acciones">
        ${botonAdelantoHTML(cancion, sonandoTrackId)}
        <button type="button" class="btn btn--chico btn--fantasma btn--peligro" data-accion="quitar"
                data-id="${cancion.id}" aria-label="Quitar ${escapar(cancion.titulo)}">Quitar</button>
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

function renderBusqueda(busqueda, activa, sonandoTrackId) {
  const { clase, html } = estadoBusquedaHTML(busqueda);
  $estadoBusqueda.className = clase;
  $estadoBusqueda.innerHTML = html;
  $btnBuscar.disabled = busqueda.estado === 'cargando';
  $resultados.innerHTML = busqueda.resultados.map((c) => resultadoHTML(c, activa, sonandoTrackId)).join('');
}

// Portada de una playlist: su foto si tiene; si no, un mosaico con las carátulas
// de sus primeras 4 canciones; si está vacía, una nota musical.
function portadaHTML(playlist, clase) {
  if (playlist.portada) {
    return `<img class="portada ${clase}" src="${escapar(playlist.portada)}" alt="" loading="lazy">`;
  }
  const caratulas = playlist.canciones.map((c) => c.caratula).filter(Boolean);
  if (caratulas.length >= 4) {
    return `<span class="portada portada--mosaico ${clase}" aria-hidden="true">
      ${caratulas.slice(0, 4).map((src) => `<img src="${escapar(src)}" alt="" loading="lazy">`).join('')}
    </span>`;
  }
  if (caratulas.length > 0) {
    return `<img class="portada ${clase}" src="${escapar(caratulas[0])}" alt="" loading="lazy">`;
  }
  return `<span class="portada portada--vacia ${clase}" aria-hidden="true">♪</span>`;
}

function renderPlaylists(playlists, activaId) {
  $listaPlaylists.innerHTML = playlists
    .map((p) => `
      <li>
        <button type="button" class="chip" data-accion="seleccionar" data-id="${p.id}"
                aria-pressed="${p.id === activaId}">
          ${portadaHTML(p, 'portada--chip')}
          <span>${escapar(p.nombre)}</span><span class="chip__num">${p.canciones.length}</span>
        </button>
      </li>`)
    .join('');
}

function statsHTML(stats) {
  const plural = stats.cantidad === 1 ? 'canción' : 'canciones';
  if (stats.cantidad === 0) {
    return `<dl class="stats">
        <div class="stat stat--destacado"><dt>Duración total</dt><dd>${stats.duracion}</dd></div>
        <div class="stat"><dt>Canciones</dt><dd>0</dd></div>
      </dl>`;
  }
  return `<dl class="stats">
      <div class="stat stat--destacado"><dt>Duración total</dt><dd>${stats.duracion}</dd></div>
      <div class="stat"><dt>Canciones</dt><dd>${stats.cantidad} ${plural}</dd></div>
      <div class="stat"><dt>Artista más repetido</dt><dd title="${escapar(stats.topArtista)}">${escapar(stats.topArtista)}</dd></div>
      <div class="stat"><dt>Género más repetido</dt><dd title="${escapar(stats.topGenero)}">${escapar(stats.topGenero)}</dd></div>
    </dl>`;
}

function selectorOrdenHTML(orden) {
  const opciones = Object.entries(ORDENES)
    .map(([valor, { etiqueta }]) => `<option value="${valor}" ${valor === orden ? 'selected' : ''}>${etiqueta}</option>`)
    .join('');
  return `<label class="orden">Ordenar por <select id="select-orden">${opciones}</select></label>`;
}

function renderPlaylistActiva(activa, orden, sonandoTrackId) {
  if (!activa) {
    $playlistActiva.innerHTML = '<p class="vacio">Crea tu primera playlist para empezar a agregar canciones.</p>';
    return;
  }
  $playlistActiva.innerHTML = `
    <div class="activa">
      <div class="activa__cabecera">
        ${portadaHTML(activa, 'portada--grande')}
        <div class="activa__titulo">
          <p class="activa__etiqueta">Playlist</p>
          <h3 class="activa__nombre">${escapar(activa.nombre)}</h3>
          <button type="button" class="btn btn--chico btn--fantasma btn--peligro" data-accion="eliminar-playlist">
            Eliminar playlist
          </button>
        </div>
      </div>
      ${statsHTML(calcularStats(activa))}
      ${activa.canciones.length
        ? `${selectorOrdenHTML(orden)}
           <ol class="lista-canciones">${ordenarCanciones(activa.canciones, orden).map((c, i) => cancionPlaylistHTML(c, i, sonandoTrackId)).join('')}</ol>`
        : '<p class="vacio">Agrega canciones desde la búsqueda.</p>'}
    </div>`;
}

export function mostrarAvisoPlaylist(mensaje = '') {
  $avisoPlaylist.textContent = mensaje;
}

// Si los datos guardados están dañados se reemplaza el panel por el aviso;
// la búsqueda sigue funcionando.
function renderAvisoDatos(datosCorruptos) {
  $zonaPlaylists.hidden = datosCorruptos;
  $avisoDatos.innerHTML = datosCorruptos
    ? `<div class="aviso-datos" role="alert">
         <p><strong>No pudimos leer tus playlists guardadas.</strong><br>
         Los datos de este navegador están dañados.</p>
         <button type="button" class="btn btn--primario" data-accion="empezar-de-cero">Empezar de cero</button>
       </div>`
    : '';
}

export function render(state) {
  const activa = state.playlists.find((p) => p.id === state.activaId) ?? null;
  renderAvisoDatos(state.datosCorruptos);
  renderBusqueda(state.busqueda, activa, state.sonandoTrackId);
  renderPlaylists(state.playlists, state.activaId);
  renderPlaylistActiva(activa, state.orden, state.sonandoTrackId);
}

// ===== Modal de confirmación propio (nada de confirm()) =====
// Devuelve una promesa: true si la persona confirma, false si cancela,
// pulsa Escape o hace clic fuera del cuadro.
const $modal = document.querySelector('#modal');
const $modalTitulo = document.querySelector('#modal-titulo');
const $modalMensaje = document.querySelector('#modal-mensaje');
const $modalConfirmar = $modal.querySelector('[data-respuesta="si"]');

export function pedirConfirmacion({ titulo, mensaje, textoConfirmar = 'Confirmar' }) {
  $modalTitulo.textContent = titulo;
  $modalMensaje.textContent = mensaje;
  $modalConfirmar.textContent = textoConfirmar;
  const foco = document.activeElement;

  return new Promise((resolver) => {
    function cerrar(respuesta) {
      $modal.removeEventListener('click', alHacerClic);
      $modal.removeEventListener('cancel', alCancelar);
      $modal.close();
      foco?.focus?.();
      resolver(respuesta);
    }
    function alHacerClic(evento) {
      const boton = evento.target.closest('[data-respuesta]');
      if (boton) cerrar(boton.dataset.respuesta === 'si');
      else if (evento.target === $modal) cerrar(false); // clic en el fondo
    }
    function alCancelar(evento) {
      evento.preventDefault(); // Escape
      cerrar(false);
    }
    $modal.addEventListener('click', alHacerClic);
    $modal.addEventListener('cancel', alCancelar);
    $modal.showModal();
    $modal.querySelector('[data-respuesta="no"]').focus();
  });
}
