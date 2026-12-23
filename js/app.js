import { buscarCanciones, cargarPlaylistsDemo, buscarEmisoras } from './api.js';
import {
  getState, setBusqueda, normalizarTexto, crearPlaylist, seleccionarPlaylist, agregarCancion,
  datosParaGuardar, cargarEstado, marcarDatosCorruptos, reiniciar,
  getPlaylistActiva, quitarCancion, eliminarPlaylist, setOrden,
  setSonando, buscarCancionPorTrack, agregarPlaylistsDemo, DEMO_VERSION,
  setVista, elegirEnEstante, setSeccion, setRadio, setSonandoRadio, getEmisora,
  ordenarCanciones, formatearMinSeg, playlistComoTexto, mostrarMas, PASO_BUSQUEDA, MAX_BUSQUEDA, setFiltro,
} from './state.js';
import { guardar, cargar, borrar, esEstructuraValida, CLAVE } from './storage.js';
import {
  render, mostrarAvisoPlaylist, pedirConfirmacion, actualizarTiempo, mostrarCopiado,
} from './ui.js';

const $formBusqueda = document.querySelector('#form-busqueda');
const $inputBusqueda = document.querySelector('#input-busqueda');
const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');
const $formPlaylist = document.querySelector('#form-playlist');
const $inputPlaylist = document.querySelector('#input-playlist');
const $listaPlaylists = document.querySelector('#lista-playlists');

// Pinta el estado y vuelve a vigilar el botón "Mostrar más" (cada render crea uno nuevo).
function pintar() {
  render(getState());
  observarBotonMas();
}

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
  pintar();
  // Hallazgo mayor #4 de la auditoría: si localStorage falla, la persona lo ve.
  if (!guardado) mostrarAvisoPlaylist('No se pudo guardar en este navegador: los cambios se perderán al recargar.');
}

// ===== Búsqueda =====

// Decisión: se busca solo con el botón o Enter (submit), nunca al tipear,
// porque la API acepta ~20 solicitudes por minuto.
// Con { mas: true } pide 10 resultados más del mismo término sin borrar los que ya se ven.
async function buscar(textoCrudo, { limite = PASO_BUSQUEDA, mas = false } = {}) {
  const termino = normalizarTexto(textoCrudo);
  if (!termino) {
    setBusqueda({ estado: 'invalido', resultados: [], mensaje: 'Escribe un artista o una canción' });
    pintar();
    return;
  }
  // Si ya hay una búsqueda en curso no se lanza otra (el botón también se deshabilita).
  if (getState().busqueda.estado === 'cargando') return;

  const yaVisibles = mas ? getState().busqueda.resultados.length : 0;
  if (mas) {
    setBusqueda({ estado: 'cargando', limite, mensaje: '' });
  } else {
    setBusqueda({ estado: 'cargando', termino, resultados: [], mensaje: '', limite, hayMas: false });
    sincronizarAdelanto();
  }
  pintar();
  if (!mas) document.querySelector('#panel-resultados').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  try {
    const { canciones, hayMas } = await buscarCanciones(termino, limite);
    setBusqueda({ estado: canciones.length ? 'ok' : 'vacio', resultados: canciones, hayMas: hayMas && limite < MAX_BUSQUEDA });
  } catch (error) {
    console.warn('Búsqueda fallida:', error);
    // Si falla "ver más", los resultados que ya estaban se quedan.
    setBusqueda({ estado: 'error', resultados: mas ? getState().busqueda.resultados : [], mensaje: error.message, hayMas: false });
  }
  pintar();
  // Teclado: el foco pasa a la primera canción nueva.
  if (mas) document.querySelectorAll('#resultados .cancion')[yaVisibles]?.querySelector('button')?.focus({ preventScroll: true });
}

// HU01 — Buscar canciones: solo con la lupa o Enter
$formBusqueda.addEventListener('submit', (evento) => {
  evento.preventDefault();
  buscar($inputBusqueda.value);
});

document.querySelector('[data-accion="cerrar-busqueda"]').addEventListener('click', () => {
  setBusqueda({ estado: 'inicial', termino: '', resultados: [], mensaje: '', limite: PASO_BUSQUEDA, hayMas: false });
  sincronizarAdelanto();
  pintar();
  $inputBusqueda.focus();
});

$estadoBusqueda.addEventListener('click', (evento) => {
  if (evento.target.closest('[data-accion="reintentar"]')) {
    const { termino, resultados, limite } = getState().busqueda;
    buscar(termino, resultados.length ? { limite, mas: true } : {});
  }
});

$resultados.addEventListener('click', (evento) => {
  if (evento.target.closest('[data-accion="mas-resultados"]')) {
    const { termino, limite } = getState().busqueda;
    buscar(termino, { limite: Math.min(limite + PASO_BUSQUEDA, MAX_BUSQUEDA), mas: true });
    return;
  }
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

  if (evento.target.closest('[data-accion="copiar-playlist"]')) {
    try {
      await navigator.clipboard.writeText(playlistComoTexto(activa, getState().orden));
      mostrarCopiado(true);
    } catch (error) {
      // Sin permiso de portapapeles o sitio sin https: se avisa y la app sigue.
      console.warn('No se pudo copiar:', error);
      mostrarCopiado(false);
    }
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

// ===== Buscar dentro de la playlist =====
// Filtra al escribir (no hay API de por medio). No se guarda: es algo del momento.
document.querySelector('#playlist-activa').addEventListener('input', (evento) => {
  if (evento.target.name !== 'filtro-playlist') return;
  setFiltro(evento.target.value);
  pintar();
});

// ===== Mostrar más =====
// Con el botón, o sola: cuando el botón entra en pantalla (al bajar en la grilla o al
// llegar al final de la estantería) se pinta la siguiente tanda.
function cargarMas() {
  mostrarMas();
  pintar();
}

const observador = new IntersectionObserver((entradas) => {
  if (entradas.some((e) => e.isIntersecting)) cargarMas();
}, { rootMargin: '0px 400px 400px 0px' });

function observarBotonMas() {
  observador.disconnect();
  const boton = document.querySelector('[data-accion="mostrar-mas"]');
  if (boton) observador.observe(boton);
}

document.querySelector('#playlist-activa').addEventListener('click', (evento) => {
  if (evento.target.closest('[data-accion="mostrar-mas"]')) cargarMas();
});

// Estantería: elegir un estuche solo cambia qué ficha se ve (no se guarda).
document.querySelector('#playlist-activa').addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion="elegir"]');
  if (!boton) return;
  elegirEnEstante(boton.dataset.id);
  pintar();
  document.querySelector(`[data-accion="elegir"][data-id="${boton.dataset.id}"]`)?.focus({ preventScroll: true });
});

// ===== HU-P1: adelantos de 30 s =====

// Detiene lo que esté sonando (adelanto o radio).
function detenerAdelanto() {
  reproductor.pause();
  reproductor.removeAttribute('src');
  setSonando(null);
  setSonandoRadio(null);
  pintar();
}

function alternarAdelanto(trackId) {
  if (getState().sonandoTrackId === trackId) {
    detenerAdelanto();
    return;
  }
  const cancion = buscarCancionPorTrack(trackId);
  if (!cancion?.previewUrl) return;

  reproductor.src = cancion.previewUrl; // cambiar src detiene la anterior (o la radio)
  setSonando(trackId);
  setSonandoRadio(null);
  pintar();
  reproductor.play().catch((error) => {
    // AbortError = se pidió otra canción antes de que esta arrancara: es lo esperado.
    if (error.name === 'AbortError') return;
    // Sin red o el navegador bloqueó el audio: se vuelve a ▶ sin romper nada.
    console.warn('No se pudo reproducir el adelanto:', error);
    if (getState().sonandoTrackId === trackId) detenerAdelanto();
  });
}

reproductor.addEventListener('ended', detenerAdelanto);

// Tiempo en el reproductor flotante: cuenta regresiva del adelanto, tiempo al aire en la radio.
reproductor.addEventListener('timeupdate', () => {
  const { sonandoTrackId, sonandoRadio } = getState();
  if (sonandoTrackId !== null && Number.isFinite(reproductor.duration)) {
    actualizarTiempo(`-${formatearMinSeg((reproductor.duration - reproductor.currentTime) * 1000)}`);
  } else if (sonandoRadio) {
    actualizarTiempo(formatearMinSeg(reproductor.currentTime * 1000));
  }
});

// Una emisora puede caerse después de empezar a sonar.
reproductor.addEventListener('error', () => {
  const emisora = getState().sonandoRadio;
  if (emisora) setRadio({ aviso: `«${emisora.nombre}» no respondió. Prueba otra emisora.` });
  if (getState().sonandoTrackId !== null || emisora) detenerAdelanto();
});

// ===== Reproductor flotante: anterior / detener / siguiente =====
function saltarEnPlaylist(paso) {
  const activa = getPlaylistActiva();
  const { sonandoTrackId, orden } = getState();
  if (!activa || sonandoTrackId === null) return;
  const lista = ordenarCanciones(activa.canciones, orden).filter((c) => c.previewUrl);
  const i = lista.findIndex((c) => c.trackId === sonandoTrackId);
  if (i === -1) return;
  const destino = lista[(i + paso + lista.length) % lista.length];
  alternarAdelanto(destino.trackId);
}

document.querySelector('#reproductor').addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  if (boton.dataset.accion === 'rep-detener') detenerAdelanto();
  if (boton.dataset.accion === 'rep-anterior') saltarEnPlaylist(-1);
  if (boton.dataset.accion === 'rep-siguiente') saltarEnPlaylist(1);
});

// ===== Secciones: Playlists / Radio =====
document.querySelector('.capsula').addEventListener('click', (evento) => {
  const tab = evento.target.closest('[data-seccion]');
  if (!tab) return;
  setSeccion(tab.dataset.seccion);
  pintar();
  if (getState().seccion === 'radio' && getState().radio.estado === 'inicial') cargarRadio(getState().radio.filtro);
});

// ===== Radio =====
async function cargarRadio(filtro) {
  setRadio({ estado: 'cargando', filtro, emisoras: [], mensaje: '', aviso: '' });
  pintar();
  try {
    const emisoras = await buscarEmisoras(filtro);
    // Si mientras cargaba se eligió otro filtro, esta respuesta ya no sirve.
    if (getState().radio.filtro !== filtro) return;
    setRadio({ estado: emisoras.length ? 'ok' : 'vacio', emisoras });
  } catch (error) {
    console.warn('Radio no disponible:', error);
    setRadio({ estado: 'error', mensaje: error.message });
  }
  pintar();
}

// HU-P4 — Radio en vivo (prende y apaga la emisora)
function alternarRadio(id) {
  if (getState().sonandoRadio?.id === id) {
    detenerAdelanto();
    return;
  }
  const emisora = getEmisora(id);
  if (!emisora) return;
  reproductor.src = emisora.stream;
  setSonandoRadio(emisora);
  setSonando(null);
  setRadio({ aviso: '' });
  pintar();
  reproductor.play().catch((error) => {
    if (error.name === 'AbortError') return;
    console.warn('La emisora no se pudo reproducir:', error);
    if (getState().sonandoRadio?.id !== id) return;
    setRadio({ aviso: `«${emisora.nombre}» no respondió. Prueba otra emisora.` });
    detenerAdelanto();
  });
}

const $vistaRadio = document.querySelector('#vista-radio');
$vistaRadio.addEventListener('change', (evento) => {
  if (evento.target.name === 'filtro-radio') cargarRadio(evento.target.value);
});
$vistaRadio.addEventListener('click', (evento) => {
  const disco = evento.target.closest('[data-accion="radio"]');
  if (disco) alternarRadio(disco.dataset.id);
  if (evento.target.closest('[data-accion="reintentar-radio"]')) cargarRadio(getState().radio.filtro);
});

// Logos de emisoras que no cargan: se quitan y quedan las iniciales.
$vistaRadio.addEventListener('error', (evento) => {
  if (evento.target.matches?.('.vinilo__logo')) evento.target.remove();
}, true);

// ===== Carrusel: flechas y teclado =====
function moverCarrusel(paso) {
  const { playlists, activaId } = getState();
  const i = playlists.findIndex((p) => p.id === activaId);
  const destino = playlists[i + paso];
  if (!destino) return;
  seleccionarPlaylist(destino.id);
  guardarYRenderizar();
}

document.querySelector('.carrusel-marco').addEventListener('click', (evento) => {
  const flecha = evento.target.closest('[data-accion^="carrusel-"]');
  if (!flecha) return;
  moverCarrusel(flecha.dataset.accion === 'carrusel-siguiente' ? 1 : -1);
});

$listaPlaylists.addEventListener('keydown', (evento) => {
  if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
  evento.preventDefault();
  moverCarrusel(evento.key === 'ArrowRight' ? 1 : -1);
  document.querySelector('.chip[aria-pressed="true"]')?.focus();
});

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

// ===== Varias pestañas =====
// Si otra pestaña guarda cambios, el navegador avisa aquí (solo a las demás pestañas).
// Se vuelve a leer lo guardado y se pinta. No se guarda: así una pestaña no pisa a la otra.
window.addEventListener('storage', (evento) => {
  if (evento.key !== null && evento.key !== CLAVE) return; // null = se borró todo el almacenamiento
  const lectura = cargar();
  if (lectura.estado === 'ok') cargarEstado(lectura.datos);
  else if (lectura.estado === 'corrupto') marcarDatosCorruptos();
  else reiniciar();
  sincronizarAdelanto();
  pintar();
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
  pintar();
}

iniciar();
