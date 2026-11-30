import { buscarCanciones } from './api.js';
import {
  getState, setBusqueda, normalizarTexto, crearPlaylist, seleccionarPlaylist, agregarCancion,
  datosParaGuardar, cargarEstado, marcarDatosCorruptos, reiniciar,
  getPlaylistActiva, quitarCancion, eliminarPlaylist, setOrden,
} from './state.js';
import { guardar, cargar, borrar } from './storage.js';
import { render, mostrarAvisoPlaylist, pedirConfirmacion } from './ui.js';

const $formBusqueda = document.querySelector('#form-busqueda');
const $inputBusqueda = document.querySelector('#input-busqueda');
const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');
const $formPlaylist = document.querySelector('#form-playlist');
const $inputPlaylist = document.querySelector('#input-playlist');
const $listaPlaylists = document.querySelector('#lista-playlists');

// Regla del contrato: cada cambio de estado persistente termina en guardar() → render().
function guardarYRenderizar() {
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

// El selector se vuelve a pintar en cada render: se escucha en el contenedor.
document.querySelector('#playlist-activa').addEventListener('change', (evento) => {
  if (evento.target.id !== 'select-orden') return;
  setOrden(evento.target.value);
  guardarYRenderizar();
  document.querySelector('#select-orden')?.focus();
});

// ===== Datos dañados =====

document.querySelector('#aviso-datos').addEventListener('click', (evento) => {
  if (!evento.target.closest('[data-accion="empezar-de-cero"]')) return;
  borrar();
  reiniciar();
  guardarYRenderizar();
});

// ===== Inicio =====
const lectura = cargar();
if (lectura.estado === 'ok') cargarEstado(lectura.datos);
if (lectura.estado === 'corrupto') marcarDatosCorruptos();
render(getState());
