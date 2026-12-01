import { buscarCanciones, cargarPlaylistsDemo } from './api.js';
import {
  getState, setBusqueda, normalizarTexto, crearPlaylist, seleccionarPlaylist, agregarCancion,
  datosParaGuardar, cargarEstado, marcarDatosCorruptos, reiniciar,
  getPlaylistActiva, quitarCancion, eliminarPlaylist, setOrden,
  setSonando, buscarCancionPorTrack, agregarPlaylistsDemo, DEMO_VERSION,
  setVista, elegirEnEstante,
} from './state.js';
import { guardar, cargar, borrar, esEstructuraValida } from './storage.js';
import { render, mostrarAvisoPlaylist, pedirConfirmacion } from './ui.js';

const $formBusqueda = document.querySelector('#form-busqueda');
const $inputBusqueda = document.querySelector('#input-busqueda');
const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');
const $formPlaylist = document.querySelector('#form-playlist');
const $inputPlaylist = document.querySelector('#input-playlist');
const $listaPlaylists = document.querySelector('#lista-playlists');

// HU-P1: un solo reproductor para toda la app, así nunca suenan dos canciones a la vez.
const reproductor = new Audio();

// Si la canción que suena ya no está en pantalla (nueva búsqueda, otra playlist,
// la quité), se detiene: si no, seguiría sonando sin botón ⏸ para pararla.
function sincronizarAdelanto() {
  const { sonandoTrackId } = getState();
  if (sonandoTrackId !== null && !buscarCancionPorTrack(sonandoTrackId)) {
    reproductor.pause();
    setSonando(null);
  }
}

// Regla del contrato: cada cambio de estado persistente termina en guardar() → render().
function guardarYRenderizar() {
  sincronizarAdelanto();
  // Con datos dañados no se guarda nada hasta que la persona elija "Empezar de cero".
  const guardado = getState().datosCorruptos || guardar(datosParaGuardar());
  render(getState());
  // Hallazgo mayor #4 de la auditoría: si localStorage falla, la persona lo ve.
  if (!guardado) mostrarAvisoPlaylist('No se pudo guardar en este navegador: los cambios se perderán al recargar.');
}

// ===== Búsqueda =====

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
  sincronizarAdelanto();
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

document.querySelector('[data-accion="cerrar-busqueda"]').addEventListener('click', () => {
  setBusqueda({ estado: 'inicial', termino: '', resultados: [], mensaje: '' });
  sincronizarAdelanto();
  render(getState());
  $inputBusqueda.focus();
});

$estadoBusqueda.addEventListener('click', (evento) => {
  if (evento.target.closest('[data-accion="reintentar"]')) {
    buscar(getState().busqueda.termino);
  }
});

$resultados.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion="agregar"]');
  if (!boton) return;
  if (agregarCancion(Number(boton.dataset.track))) {
    guardarYRenderizar();
  }
});

// ===== Playlists =====

$formPlaylist.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const { ok, error } = crearPlaylist($inputPlaylist.value);
  mostrarAvisoPlaylist(ok ? '' : error);
  if (!ok) return;
  $formPlaylist.reset();
  guardarYRenderizar();
});

$inputPlaylist.addEventListener('input', () => mostrarAvisoPlaylist(''));

$listaPlaylists.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion="seleccionar"]');
  if (!boton) return;
  seleccionarPlaylist(boton.dataset.id);
  guardarYRenderizar();
});

// ===== Playlist activa: quitar y eliminar con confirmación =====

document.querySelector('#playlist-activa').addEventListener('click', async (evento) => {
  const activa = getPlaylistActiva();
  if (!activa) return;

  const botonQuitar = evento.target.closest('[data-accion="quitar"]');
  if (botonQuitar) {
    const cancion = activa.canciones.find((c) => c.id === botonQuitar.dataset.id);
    if (!cancion) return;
    const confirmado = await pedirConfirmacion({
      titulo: '¿Quitar esta canción?',
      mensaje: `«${cancion.titulo}» de ${cancion.artista} saldrá de «${activa.nombre}».`,
      textoConfirmar: 'Quitar',
    });
    if (!confirmado) return;
    quitarCancion(cancion.id);
    guardarYRenderizar();
    return;
  }

  if (evento.target.closest('[data-accion="eliminar-playlist"]')) {
    const total = activa.canciones.length;
    const confirmado = await pedirConfirmacion({
      titulo: '¿Eliminar la playlist?',
      mensaje: `«${activa.nombre}» y sus ${total} ${total === 1 ? 'canción' : 'canciones'} se borrarán. No se puede deshacer.`,
      textoConfirmar: 'Eliminar',
    });
    if (!confirmado) return;
    eliminarPlaylist(activa.id);
    guardarYRenderizar();
  }
});

// El control segmentado se vuelve a pintar en cada render: se escucha en el contenedor.
document.querySelector('#playlist-activa').addEventListener('change', (evento) => {
  const { name, value } = evento.target;
  if (name === 'orden') setOrden(value);
  else if (name === 'vista') setVista(value);
  else return;
  guardarYRenderizar();
  document.querySelector(`input[name="${name}"]:checked`)?.focus();
});

// Estantería: elegir un estuche solo cambia qué ficha se ve (no se guarda).
document.querySelector('#playlist-activa').addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion="elegir"]');
  if (!boton) return;
  elegirEnEstante(boton.dataset.id);
  render(getState());
  document.querySelector(`[data-accion="elegir"][data-id="${boton.dataset.id}"]`)?.focus({ preventScroll: true });
});

// ===== HU-P1: adelantos de 30 s =====

function detenerAdelanto() {
  reproductor.pause();
  setSonando(null);
  render(getState());
}

function alternarAdelanto(trackId) {
  if (getState().sonandoTrackId === trackId) {
    detenerAdelanto();
    return;
  }
  const cancion = buscarCancionPorTrack(trackId);
  if (!cancion?.previewUrl) return;

  reproductor.src = cancion.previewUrl; // cambiar src detiene la anterior
  setSonando(trackId);
  render(getState());
  reproductor.play().catch((error) => {
    // AbortError = se pidió otra canción antes de que esta arrancara: es lo esperado.
    if (error.name === 'AbortError') return;
    // Sin red o el navegador bloqueó el audio: se vuelve a ▶ sin romper nada.
    console.warn('No se pudo reproducir el adelanto:', error);
    if (getState().sonandoTrackId === trackId) detenerAdelanto();
  });
}

reproductor.addEventListener('ended', detenerAdelanto);

// Los botones ▶ viven en los resultados y en la playlist: se escuchan en ambos contenedores.
for (const contenedor of [$resultados, document.querySelector('#playlist-activa')]) {
  contenedor.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-accion="adelanto"]');
    if (boton) alternarAdelanto(Number(boton.dataset.track));
  });
}

// ===== Datos dañados =====

document.querySelector('#aviso-datos').addEventListener('click', (evento) => {
  if (!evento.target.closest('[data-accion="empezar-de-cero"]')) return;
  borrar();
  reiniciar();
  guardarYRenderizar();
});

// ===== Inicio =====
async function iniciar() {
  const lectura = cargar();
  if (lectura.estado === 'ok') cargarEstado(lectura.datos);
  if (lectura.estado === 'corrupto') marcarDatosCorruptos();

  // La primera vez se suman las playlists de ejemplo. Si fallan, la app sigue igual.
  if (!getState().datosCorruptos && getState().demoVersion < DEMO_VERSION) {
    try {
      const demo = await cargarPlaylistsDemo();
      if (!esEstructuraValida(demo)) throw new Error('El archivo de ejemplo no tiene la estructura esperada');
      agregarPlaylistsDemo(demo.playlists);
      guardarYRenderizar();
      return;
    } catch (error) {
      console.warn('Sin playlists de ejemplo:', error);
    }
  }
  render(getState());
}

iniciar();
