import {
  formatearMinSeg, formatearDuracion, calcularStats, ordenarCanciones, ORDENES, VISTAS, FILTROS_RADIO, PAGINA,
  filtrarCanciones,
} from './state.js';

const $estadoBusqueda = document.querySelector('#estado-busqueda');
const $resultados = document.querySelector('#resultados');
const $btnBuscar = document.querySelector('#btn-buscar');
const $panelResultados = document.querySelector('#panel-resultados');
const $tituloResultados = document.querySelector('#titulo-resultados');
const $listaPlaylists = document.querySelector('#lista-playlists');
const $playlistActiva = document.querySelector('#playlist-activa');
const $avisoPlaylist = document.querySelector('#aviso-playlist');
const $avisoDatos = document.querySelector('#aviso-datos');
const $zonaPlaylists = document.querySelector('#zona-playlists');
const $pieCarrusel = document.querySelector('#pie-carrusel');
const $ambiente = document.querySelector('#ambiente-img');
const $vistaPlaylists = document.querySelector('#vista-playlists');
const $vistaRadio = document.querySelector('#vista-radio');
const $filtrosRadio = document.querySelector('#filtros-radio');
const $estadoRadio = document.querySelector('#estado-radio');
const $emisoras = document.querySelector('#emisoras');
const $reproductor = document.querySelector('#reproductor');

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

// iTunes entrega carátulas de 100×100; para el estuche se pide una de 400×400
// cambiando el tamaño en la URL ("…/100x100bb.jpg" → "…/400x400bb.jpg").
const caratulaGrande = (url) => String(url).replace(/\/\d+x\d+bb\./, '/400x400bb.');

// ===== Estuche de CD =====
function cajaHTML(portada) {
  return `
      <span class="estuche__caja" aria-hidden="true">
        <span class="estuche__bisagra"></span>
        ${portada.html}
        <span class="estuche__brillo"></span>
      </span>`;
}

// Capas: el disco (detrás, se asoma al pasar el mouse y sale girando cuando suena),
// la caja con su bisagra, la portada y el brillo del plástico encima.
function estucheHTML({ portada, sonando = false, extra = '', clase = '' }) {
  return `
    <div class="estuche ${sonando ? 'estuche--sonando' : ''} ${clase}">
      <span class="estuche__disco" aria-hidden="true"><span class="disco">${portada.disco ?? ''}</span></span>
      ${cajaHTML(portada)}
      ${extra}
    </div>`;
}

function portadaCancion(cancion) {
  const src = escapar(caratulaGrande(cancion.caratula));
  return {
    html: `<img class="estuche__portada" src="${src}" alt="" loading="lazy">`,
    disco: `<img src="${src}" alt="" loading="lazy">`,
  };
}

// Tono de color propio para cada playlist: el mismo nombre da siempre el mismo
// tono (0–359), así "Gym" y "Road trip" se distinguen aunque estén vacías.
function tonoDe(nombre) {
  let suma = 0;
  for (const letra of nombre.toLowerCase()) suma = (suma * 31 + letra.codePointAt(0)) % 360;
  return suma;
}

// Portada de una playlist: su foto si tiene; si no, un mosaico con las carátulas
// de sus primeras 4 canciones; si está vacía, una nota musical.
function portadaPlaylist(playlist, clase = 'estuche__portada') {
  if (playlist.portada) {
    return { html: `<img class="${clase}" src="${escapar(playlist.portada)}" alt="" loading="lazy">` };
  }
  const caratulas = playlist.canciones.map((c) => caratulaGrande(c.caratula)).filter(Boolean);
  if (caratulas.length >= 4) {
    return {
      html: `<span class="${clase} portada--mosaico">
        ${caratulas.slice(0, 4).map((src) => `<img src="${escapar(src)}" alt="" loading="lazy">`).join('')}
      </span>`,
    };
  }
  if (caratulas.length > 0) {
    return { html: `<img class="${clase}" src="${escapar(caratulas[0])}" alt="" loading="lazy">` };
  }
  return { html: `<span class="${clase} portada--vacia" style="--tono:${tonoDe(playlist.nombre)}">♪</span>` };
}

// HU-P1: ▶ / ⏸ según si esa canción es la que suena. Sin adelanto no hay botón.
const ICONO_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const ICONO_PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';

function botonAdelantoHTML(cancion, sonandoTrackId) {
  if (!cancion.previewUrl) return '';
  const sonando = cancion.trackId === sonandoTrackId;
  return `<button type="button" class="estuche__play" data-accion="adelanto"
            data-track="${cancion.trackId}" aria-pressed="${sonando}"
            aria-label="${sonando ? 'Detener' : 'Escuchar'} adelanto de ${escapar(cancion.titulo)}">${sonando ? ICONO_PAUSA : ICONO_PLAY}</button>`;
}

// El botón de cada resultado depende de la playlist activa.
function botonAgregarHTML(cancion, activa) {
  if (!activa) {
    return `<button type="button" class="btn btn--chico" disabled title="Crea una playlist primero">+ Agregar</button>`;
  }
  if (activa.canciones.some((c) => c.trackId === cancion.trackId)) {
    return `<button type="button" class="btn btn--chico btn--ok" disabled>✓ En la playlist</button>`;
  }
  return `<button type="button" class="btn btn--chico btn--tinte" data-accion="agregar" data-track="${cancion.trackId}"
            aria-label="Agregar ${escapar(cancion.titulo)} a ${escapar(activa.nombre)}">+ Agregar</button>`;
}

function resultadoHTML(cancion, activa, sonandoTrackId) {
  return `
    <li class="cancion">
      ${estucheHTML({
        portada: portadaCancion(cancion),
        sonando: cancion.trackId === sonandoTrackId,
        extra: botonAdelantoHTML(cancion, sonandoTrackId),
      })}
      <div class="cancion__info">
        <p class="cancion__titulo" title="${escapar(cancion.titulo)}">${escapar(cancion.titulo)}</p>
        <p class="cancion__meta">${escapar(cancion.artista)} · ${formatearMinSeg(cancion.duracionMs)}</p>
      </div>
      <div class="cancion__acciones">${botonAgregarHTML(cancion, activa)}</div>
    </li>`;
}

function cancionPlaylistHTML(cancion, indice, sonandoTrackId) {
  return `
    <li class="cancion">
      ${estucheHTML({
        portada: portadaCancion(cancion),
        sonando: cancion.trackId === sonandoTrackId,
        extra: `<span class="estuche__num">${indice + 1}</span>${botonAdelantoHTML(cancion, sonandoTrackId)}`,
      })}
      <div class="cancion__info">
        <p class="cancion__titulo" title="${escapar(cancion.titulo)}">${escapar(cancion.titulo)}</p>
        <p class="cancion__meta">${escapar(cancion.artista)} · ${formatearMinSeg(cancion.duracionMs)}</p>
        <p class="cancion__fecha">agregada el ${formatoFecha.format(cancion.agregadaEn)}</p>
      </div>
      <div class="cancion__acciones">
        <button type="button" class="btn btn--chico btn--peligro" data-accion="quitar"
                data-id="${cancion.id}" aria-label="Quitar ${escapar(cancion.titulo)}">Quitar</button>
      </div>
    </li>`;
}

// HU02 — Estados de la búsqueda (buscando, sin resultados, error)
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
               <button type="button" class="btn btn--chico btn--tinte" data-accion="reintentar">Reintentar</button>`,
      };
    case 'invalido':
      return { clase: 'estado', html: escapar(busqueda.mensaje) };
    default:
      return { clase: 'estado', html: '' };
  }
}

function renderBusqueda(busqueda, activa, sonandoTrackId) {
  // Sin búsqueda, la tira de resultados no ocupa espacio.
  $panelResultados.hidden = busqueda.estado === 'inicial';
  $tituloResultados.textContent = busqueda.resultados.length > 0
    ? `${busqueda.resultados.length} resultados para «${busqueda.termino}»`
    : 'Buscar';
  const { clase, html } = estadoBusquedaHTML(busqueda);
  $estadoBusqueda.className = clase;
  $estadoBusqueda.innerHTML = html;
  $btnBuscar.disabled = busqueda.estado === 'cargando';
  const cargandoMas = busqueda.estado === 'cargando' && busqueda.resultados.length > 0;
  const botonMas = busqueda.hayMas || cargandoMas
    ? `<li class="resultados__mas">
         <button type="button" class="btn btn--tinte" data-accion="mas-resultados" ${cargandoMas ? 'disabled' : ''}>
           ${cargandoMas ? 'Buscando…' : 'Ver más resultados'}
         </button>
       </li>`
    : '';
  $resultados.innerHTML = busqueda.resultados.map((c) => resultadoHTML(c, activa, sonandoTrackId)).join('') + botonMas;
}

// ===== Carrusel de playlists (como el "Browse" de visionOS) =====
// Cada portada recibe su posición respecto de la activa: al centro de frente,
// a los lados giradas y más atrás. El CSS solo aplica esos números.
function posicionCarrusel(d) {
  if (d === 0) return { x: 0, r: 0, s: 1, z: 0, o: 1 };
  const lado = Math.sign(d);
  const paso = Math.abs(d);
  return {
    x: lado * (205 + (paso - 1) * 78),
    r: -lado * 40,
    s: Math.max(0.62, 0.84 - (paso - 1) * 0.07),
    z: -90 * paso,
    o: paso > 3 ? 0 : 1,
  };
}

function renderPlaylists(playlists, activaId) {
  const iActiva = Math.max(0, playlists.findIndex((p) => p.id === activaId));
  $listaPlaylists.innerHTML = playlists
    .map((p, i) => {
      const d = i - iActiva;
      const { x, r, s, z, o } = posicionCarrusel(d);
      return `
      <li class="carrusel__item" style="--x:${x}; --r:${r}; --s:${s}; --z:${z}; --o:${o}; z-index:${50 - Math.abs(d)}"
          ${o === 0 ? 'aria-hidden="true"' : ''}>
        <button type="button" class="chip" data-accion="seleccionar" data-id="${p.id}"
                aria-pressed="${p.id === activaId}" ${o === 0 ? 'tabindex="-1"' : ''}>
          ${portadaPlaylist(p, 'chip__portada').html}
          <span class="chip__nombre sr-only">${escapar(p.nombre)}</span>
          <span class="chip__num sr-only">${p.canciones.length} ${p.canciones.length === 1 ? 'canción' : 'canciones'}</span>
        </button>
      </li>`;
    })
    .join('');

  const activa = playlists[iActiva];
  $pieCarrusel.innerHTML = activa
    ? `<p class="pildora">
         <span class="pildora__titulo">${escapar(activa.nombre)}</span>
         <span class="pildora__sub">${activa.canciones.length} ${activa.canciones.length === 1 ? 'canción' : 'canciones'} · ${formatearDuracion(activa.canciones.reduce((t, c) => t + c.duracionMs, 0))}</span>
       </p>`
    : '';
  document.querySelector('[data-accion="carrusel-anterior"]').disabled = iActiva <= 0;
  document.querySelector('[data-accion="carrusel-siguiente"]').disabled = iActiva >= playlists.length - 1;
}

// Fondo ambiental: la portada de la playlist activa, muy desenfocada.
function renderAmbiente(activa) {
  const src = activa
    ? activa.portada || caratulaGrande(activa.canciones[0]?.caratula ?? '')
    : '';
  if ($ambiente.getAttribute('src') !== src) {
    if (src) $ambiente.setAttribute('src', src);
    else $ambiente.removeAttribute('src');
  }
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

// Control segmentado al estilo iOS: radios nativos, accesibles con teclado.
function selectorOrdenHTML(orden) {
  const opciones = Object.entries(ORDENES)
    .map(([valor, { corta, etiqueta }]) => `
      <label class="segmentado__opcion" title="${etiqueta}">
        <input type="radio" name="orden" value="${valor}" ${valor === orden ? 'checked' : ''}>
        <span>${corta}</span>
      </label>`)
    .join('');
  return `<div class="orden">
      <span class="orden__etiqueta" id="orden-etiqueta">Ordenar por</span>
      <div class="segmentado" role="radiogroup" aria-labelledby="orden-etiqueta">${opciones}</div>
    </div>`;
}

const ICONOS_VISTA = {
  grilla: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
  estante: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18v1.5H3zM4 6l3-1.5V19H4zM8.5 5l3-1.5V19h-3zM13 4l3-1.5V19h-3zM17.5 3l3-1.5V19h-3z"/></svg>',
};

function selectorVistaHTML(vista) {
  const opciones = Object.entries(VISTAS)
    .map(([valor, { corta }]) => `
      <label class="segmentado__opcion">
        <input type="radio" name="vista" value="${valor}" ${valor === vista ? 'checked' : ''}>
        <span>${ICONOS_VISTA[valor]}${corta}</span>
      </label>`)
    .join('');
  return `<div class="segmentado segmentado--vista" role="radiogroup" aria-label="Vista">${opciones}</div>`;
}

// ===== Estantería =====
// Los estuches quedan de canto y solapados, como al ojear CDs en una tienda.
// El elegido se abre y debajo aparece su ficha con ▶ y Quitar.
function botonMasHTML(restantes, clase) {
  const tanda = Math.min(restantes, PAGINA);
  return `<button type="button" class="btn btn--tinte ${clase}" data-accion="mostrar-mas">
      Mostrar ${tanda} más <span class="mas__quedan">· quedan ${restantes}</span>
    </button>`;
}

function estanteHTML(ordenadas, visibles, elegida, sonandoTrackId) {
  const restantes = ordenadas.length - visibles.length;
  const items = visibles.map((c, i) => {
    const esElegida = c.id === elegida.id;
    const suena = c.trackId === sonandoTrackId;
    return `
      <li class="estante__item ${esElegida ? 'estante__item--elegido' : ''} ${suena ? 'estante__item--sonando' : ''}">
        <button type="button" class="estante__estuche" data-accion="elegir" data-id="${c.id}"
                aria-pressed="${esElegida}" aria-label="${i + 1}. ${escapar(c.titulo)}, de ${escapar(c.artista)}">
          ${cajaHTML(portadaCancion(c))}
        </button>
      </li>`;
  }).join('') + (restantes > 0
    ? `<li class="estante__item estante__item--mas">${botonMasHTML(restantes, 'estante__mas')}</li>`
    : '');

  const posicion = ordenadas.indexOf(elegida) + 1;
  return `
    <div class="estante" data-estante>
      <ol class="estante__fila">${items}</ol>
    </div>
    <div class="estante__detalle" aria-live="polite">
      ${estucheHTML({
        portada: portadaCancion(elegida),
        sonando: elegida.trackId === sonandoTrackId,
        extra: botonAdelantoHTML(elegida, sonandoTrackId),
        clase: 'estuche--detalle',
      })}
      <div class="estante__info">
        <p class="activa__etiqueta">${posicion} de ${ordenadas.length}</p>
        <p class="estante__titulo">${escapar(elegida.titulo)}</p>
        <p class="cancion__meta">${escapar(elegida.artista)} · ${formatearMinSeg(elegida.duracionMs)} · ${escapar(elegida.genero)}</p>
        <p class="cancion__fecha">agregada el ${formatoFecha.format(elegida.agregadaEn)}</p>
        <button type="button" class="btn btn--chico btn--peligro" data-accion="quitar"
                data-id="${elegida.id}" aria-label="Quitar ${escapar(elegida.titulo)}">Quitar</button>
      </div>
    </div>`;
}

// Buscador dentro de la playlist. Es un div (no un form): filtra al escribir,
// porque no consulta ninguna API.
function filtroHTML(filtro) {
  return `<div class="fila-form fila-form--busqueda filtro" role="search">
      <label class="sr-only" for="filtro-playlist">Buscar en esta playlist</label>
      <input id="filtro-playlist" name="filtro-playlist" type="search" placeholder="Buscar en esta playlist"
             value="${escapar(filtro)}" autocomplete="off">
    </div>`;
}

function cancionesHTML(activa, { orden, vista, elegidaId, visibles: limite, filtro }, sonandoTrackId) {
  const ordenadas = filtrarCanciones(ordenarCanciones(activa.canciones, orden), filtro);
  const total = activa.canciones.length;
  const conteo = filtro.trim()
    ? `<p class="filtro__conteo" role="status">${ordenadas.length} de ${total} ${total === 1 ? 'canción' : 'canciones'}</p>`
    : '';
  if (!ordenadas.length) {
    return `${conteo || ''}<p class="vacio" role="status">Ninguna canción coincide con «${escapar(filtro.trim())}».</p>`;
  }
  return conteo + cancionesVisiblesHTML(ordenadas, { vista, elegidaId, limite }, sonandoTrackId);
}

function cancionesVisiblesHTML(ordenadas, { vista, elegidaId, limite }, sonandoTrackId) {
  const visibles = ordenadas.slice(0, limite);
  const restantes = ordenadas.length - visibles.length;
  if (vista === 'estante') {
    // Si la elegida ya no está a la vista (la quitaron, cambió de playlist) se abre la primera.
    const elegida = visibles.find((c) => c.id === elegidaId) ?? visibles[0];
    return estanteHTML(ordenadas, visibles, elegida, sonandoTrackId);
  }
  return `<ol class="lista-canciones">${visibles.map((c, i) => cancionPlaylistHTML(c, i, sonandoTrackId)).join('')}</ol>
    ${restantes > 0 ? `<div class="mas">${botonMasHTML(restantes, 'mas__boton')}</div>` : ''}`;
}

function renderPlaylistActiva(activa, state, sonandoTrackId) {
  const { orden, vista } = state;
  // Al volver a pintar, la estantería conserva su desplazamiento horizontal.
  const estanteAnterior = $playlistActiva.querySelector('[data-estante]');
  const scrollAnterior = estanteAnterior?.scrollLeft ?? 0;
  const mismaPlaylist = $playlistActiva.dataset.id === activa?.id;
  // Si se está escribiendo en el buscador, el foco y el cursor vuelven a su lugar tras pintar.
  const filtroActivo = document.activeElement?.id === 'filtro-playlist' ? document.activeElement : null;
  const cursor = filtroActivo?.selectionStart ?? null;
  $playlistActiva.dataset.id = activa?.id ?? '';

  if (!activa) {
    $playlistActiva.innerHTML = '<p class="vacio">Crea tu primera playlist para empezar a agregar canciones.</p>';
    return;
  }
  $playlistActiva.innerHTML = `
    <div class="activa">
      <div class="detalle__cabecera">
        <div>
          <p class="activa__etiqueta">Playlist</p>
          <h3 class="activa__nombre">${escapar(activa.nombre)}</h3>
        </div>
        <div class="detalle__acciones">
          ${activa.canciones.length ? '<button type="button" class="btn btn--chico btn--tinte" data-accion="copiar-playlist">Copiar como texto</button>' : ''}
          <button type="button" class="btn btn--chico btn--peligro" data-accion="eliminar-playlist">
            Eliminar playlist
          </button>
        </div>
      </div>
      ${statsHTML(calcularStats(activa))}
      ${activa.canciones.length
        ? `<div class="controles">${selectorOrdenHTML(orden)}${selectorVistaHTML(vista)}</div>
           ${activa.canciones.length > 1 ? filtroHTML(state.filtro) : ''}
           ${cancionesHTML(activa, state, sonandoTrackId)}`
        : '<p class="vacio">Agrega canciones desde la búsqueda.</p>'}
    </div>`;

  const estante = $playlistActiva.querySelector('[data-estante]');
  if (estante && estanteAnterior && mismaPlaylist) estante.scrollLeft = scrollAnterior;
  if (filtroActivo && mismaPlaylist) {
    const $filtro = document.querySelector('#filtro-playlist');
    $filtro?.focus({ preventScroll: true });
    $filtro?.setSelectionRange(cursor, cursor);
  }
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

// ===== Secciones =====
function renderSeccion(seccion) {
  $vistaPlaylists.hidden = seccion !== 'playlists';
  $vistaRadio.hidden = seccion !== 'radio';
  for (const tab of document.querySelectorAll('[data-seccion]')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.seccion === seccion));
  }
}

// ===== Radio =====
const ICONO_STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>';

function emisoraHTML(emisora, sonando) {
  const iniciales = emisora.nombre.replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return `
    <li class="emisora ${sonando ? 'emisora--sonando' : ''}">
      <button type="button" class="emisora__disco" data-accion="radio" data-id="${escapar(emisora.id)}"
              aria-pressed="${sonando}" aria-label="${sonando ? 'Detener' : 'Escuchar'} ${escapar(emisora.nombre)}">
        <span class="vinilo" aria-hidden="true">
          <span class="vinilo__etiqueta">
            <span class="vinilo__iniciales">${escapar(iniciales || '♪')}</span>
            ${emisora.logo ? `<img class="vinilo__logo" src="${escapar(emisora.logo)}" alt="" loading="lazy">` : ''}
          </span>
        </span>
        <span class="emisora__play" aria-hidden="true">${sonando ? ICONO_STOP : ICONO_PLAY}</span>
      </button>
      <p class="emisora__nombre" title="${escapar(emisora.nombre)}">${escapar(emisora.nombre)}</p>
      <p class="emisora__meta">${sonando ? '<span class="en-vivo">En vivo</span>' : ''}${escapar([emisora.pais, ...emisora.etiquetas.slice(0, 2)].filter(Boolean).join(' · '))}</p>
    </li>`;
}

function renderRadio(radio, sonandoRadio) {
  $filtrosRadio.innerHTML = `<div class="segmentado" role="radiogroup" aria-label="Filtrar emisoras">${
    Object.entries(FILTROS_RADIO).map(([valor, etiqueta]) => `
      <label class="segmentado__opcion">
        <input type="radio" name="filtro-radio" value="${valor}" ${valor === radio.filtro ? 'checked' : ''}>
        <span>${etiqueta}</span>
      </label>`).join('')}</div>`;

  const mensajes = {
    cargando: { clase: 'estado cargando', html: 'Sintonizando emisoras…' },
    vacio: { clase: 'estado', html: 'No hay emisoras con señal segura para este filtro.' },
    error: {
      clase: 'estado estado--error',
      html: `<span>${escapar(radio.mensaje)}</span>
             <button type="button" class="btn btn--chico btn--tinte" data-accion="reintentar-radio">Reintentar</button>`,
    },
  };
  const { clase, html } = mensajes[radio.estado]
    ?? (radio.aviso ? { clase: 'estado estado--error', html: escapar(radio.aviso) } : { clase: 'estado', html: '' });
  $estadoRadio.className = clase;
  $estadoRadio.innerHTML = html;
  $emisoras.innerHTML = radio.emisoras.map((e) => emisoraHTML(e, e.id === sonandoRadio?.id)).join('');
}

// ===== Reproductor flotante =====
const ICONO_ANTERIOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5v14l-10-7z"/></svg>';
const ICONO_SIGUIENTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5v14l10-7z"/></svg>';

function renderReproductor(state) {
  const { sonandoTrackId, sonandoRadio } = state;
  const activa = state.playlists.find((p) => p.id === state.activaId);
  const cancion = sonandoTrackId === null ? null
    : state.busqueda.resultados.find((c) => c.trackId === sonandoTrackId)
      ?? activa?.canciones.find((c) => c.trackId === sonandoTrackId) ?? null;
  const emisora = sonandoRadio;

  $reproductor.hidden = !cancion && !emisora;
  // Si sigue sonando lo mismo, se conserva el tiempo ya mostrado (lo actualiza "timeupdate").
  const clave = cancion ? `c${cancion.trackId}` : emisora ? `r${emisora.id}` : '';
  const tiempoPrevio = $reproductor.dataset.clave === clave
    ? document.querySelector('#reproductor-tiempo')?.textContent
    : null;
  $reproductor.dataset.clave = clave;
  if (cancion) {
    const enPlaylist = activa?.canciones.some((c) => c.trackId === cancion.trackId);
    $reproductor.innerHTML = `
      <div class="reproductor__controles">
        <button type="button" class="reproductor__boton" data-accion="rep-anterior" aria-label="Anterior" ${enPlaylist ? '' : 'disabled'}>${ICONO_ANTERIOR}</button>
        <button type="button" class="reproductor__boton reproductor__boton--principal" data-accion="rep-detener" aria-label="Detener">${ICONO_PAUSA}</button>
        <button type="button" class="reproductor__boton" data-accion="rep-siguiente" aria-label="Siguiente" ${enPlaylist ? '' : 'disabled'}>${ICONO_SIGUIENTE}</button>
      </div>
      <div class="reproductor__ahora">
        <img class="reproductor__img" src="${escapar(caratulaGrande(cancion.caratula))}" alt="">
        <div class="reproductor__texto">
          <p class="reproductor__titulo">${escapar(cancion.titulo)}</p>
          <p class="reproductor__sub">${escapar(cancion.artista)} · Adelanto de 30 s</p>
        </div>
        <span id="reproductor-tiempo" class="reproductor__tiempo">0:30</span>
      </div>`;
  } else if (emisora) {
    $reproductor.innerHTML = `
      <div class="reproductor__controles">
        <button type="button" class="reproductor__boton reproductor__boton--principal" data-accion="rep-detener" aria-label="Detener radio">${ICONO_STOP}</button>
      </div>
      <div class="reproductor__ahora">
        ${emisora.logo
          ? `<img class="reproductor__img" src="${escapar(emisora.logo)}" alt="">`
          : '<span class="reproductor__img reproductor__img--radio" aria-hidden="true">📻</span>'}
        <div class="reproductor__texto">
          <p class="reproductor__titulo">${escapar(emisora.nombre)}</p>
          <p class="reproductor__sub"><span class="en-vivo">En vivo</span>${escapar(emisora.pais)}</p>
        </div>
        <span id="reproductor-tiempo" class="reproductor__tiempo">0:00</span>
      </div>`;
  } else {
    $reproductor.innerHTML = '';
  }
  if (tiempoPrevio) actualizarTiempo(tiempoPrevio);
}

// Se llama en cada "timeupdate" del audio: solo cambia el texto, sin re-pintar todo.
export function actualizarTiempo(texto) {
  const $tiempo = document.querySelector('#reproductor-tiempo');
  if ($tiempo) $tiempo.textContent = texto;
}

export function render(state) {
  const activa = state.playlists.find((p) => p.id === state.activaId) ?? null;
  renderSeccion(state.seccion);
  renderAmbiente(activa);
  renderRadio(state.radio, state.sonandoRadio);
  renderReproductor(state);
  renderAvisoDatos(state.datosCorruptos);
  renderBusqueda(state.busqueda, activa, state.sonandoTrackId);
  renderPlaylists(state.playlists, state.activaId);
  renderPlaylistActiva(activa, state, state.sonandoTrackId);
}

// ===== Modal de confirmación propio (nada de confirm()) =====
// Devuelve una promesa: true si la persona confirma, false si cancela,
// pulsa Escape o hace clic fuera del cuadro.
const $modal = document.querySelector('#modal');
const $modalTitulo = document.querySelector('#modal-titulo');
const $modalMensaje = document.querySelector('#modal-mensaje');
const $modalConfirmar = $modal.querySelector('[data-respuesta="si"]');

// HU06 — Quitar con confirmación (aviso propio, sin confirm())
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

// HU-P2: confirmación breve en el mismo botón ("¡Copiada!" / "No se pudo copiar").
export function mostrarCopiado(ok) {
  const $boton = document.querySelector('[data-accion="copiar-playlist"]');
  if (!$boton) return;
  $boton.textContent = ok ? '¡Copiada!' : 'No se pudo copiar';
  $boton.classList.toggle('btn--ok', ok);
  setTimeout(() => {
    if (!$boton.isConnected) return;
    $boton.textContent = 'Copiar como texto';
    $boton.classList.remove('btn--ok');
  }, 2000);
}
