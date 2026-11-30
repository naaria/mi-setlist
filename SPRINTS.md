# Plan de sprints — Mi Setlist

## Sprint 1 (Clase 18) — Meta: busco "Soda Stereo", creo "Road trip", le agrego 2 canciones y siguen ahí al recargar
- **HU01** Buscar canciones: va primero porque sin resultados no hay nada que agregar a ninguna playlist.
- **HU02** Estados de la búsqueda: se hace junto con HU01; es la parte más frágil (red, 403) y no la quiero dejar para el final.
- **HU03** Crear playlists: es la otra mitad del flujo principal; necesito al menos una playlist donde agregar.
- **HU04** Agregar canciones: une búsqueda y playlists; con ella el Sprint 1 ya es demostrable.
- **HU05** Persistencia: cierra el criterio del checkpoint (recargar y que siga ahí) y deja listo `guardar() → render()` para el Sprint 2.

**Resultado del Sprint 1 (Clase 18):** las 5 HUs cerradas, un commit por HU. Checkpoint verificado: "Road trip" con 2 canciones sigue ahí al recargar y la consola queda limpia. Único ajuste de alcance: el criterio "zzzzz" de HU02 pasó a "qzxqzxqzx" (iTunes sí tiene canciones "Zzzzz").

## Sprint 2 (Clase 19) — Meta: la playlist se gestiona sola: quito con modal, veo duración y stats, ordeno, y los datos rotos no la tumban
- **HU06** Quitar con confirmación (modal propio)
- **HU07** Duración total y estadísticas
- **HU08** Ordenar la playlist
- **HU09** Datos corruptos no rompen la app

## Dependencias detectadas
- Para **HU04** necesito antes **HU01** y **HU03**: sin resultados no hay canción que agregar y sin playlist no hay a dónde.
- Para **HU06, HU07 y HU08** necesito antes **HU04**: no puedo quitar, sumar ni ordenar canciones que no existen.
- Para **HU09** necesito antes **HU05**: los datos corruptos solo existen si ya guardo en localStorage.
- **HU05** necesita el modelo `Cancion` con `agregadaEn` (Date) definido en HU04, porque tiene que rehidratar esa fecha.

## Mi reto técnico principal
La HU que más me intimida es **HU02 (estados de la búsqueda)** porque mezcla asincronía, errores de red, el 403 por rate limit y la UI, y se prueba en condiciones que no controlo (WiFi, la API). Por eso la puse en el Sprint 1 junto a HU01, no en el 2: si se complica, todavía tengo la Clase 19 de margen.

Auditoría del plan:
- ¿El Sprint 1 termina en algo demostrable? Sí: buscar → crear → agregar → recargar es el flujo principal completo.
- ¿Las dependencias son reales? Sí, cada una está arriba con su porqué.
- ¿Lo difícil quedó todo en el Sprint 2? No: la parte asíncrona y la persistencia van en el 1. El Sprint 2 tiene el modal y la validación de datos, que son más acotados.
