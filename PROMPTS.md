# Registro de prompts — Mi Setlist

Herramienta: Claude Code (Claude) dentro de VS Code. Cada entrada dice para qué usé el prompt, qué envié y qué hice con el resultado.

## 2026-11-30 — Clase 17 · Descomposición del MVP en HUs
**Para qué:** derivar mis historias de usuario a partir del MVP.
**Prompt:**
```
[CONTEXTO] Proyecto "Mi Setlist". Contrato técnico: HTML + CSS + JavaScript
vanilla con módulos ESM, sin librerías ni backend. Arquitectura: js/api.js
(fetch a iTunes + adaptación del JSON), js/models/ (clases), js/state.js,
js/storage.js (localStorage con try/catch), js/ui.js (render), js/app.js
(eventos). Prohibido: confirm()/alert(), mutar el estado, buscar en cada tecla.
API: https://itunes.apple.com/search?term=PALABRAS&entity=song&limit=10
MVP: buscar canciones; estados carga/error/vacío; crear playlists; agregar
canciones; persistencia; quitar con confirmación; duración total;
estadísticas; ordenar; robustez ante datos corruptos.
[TAREA] Descompón el MVP en historias de usuario para UNA persona que
desarrolla en 2 sprints de una sesión cada uno.
[FORMATO] "Como... quiero... para..." + 3-5 criterios de aceptación.
[RESTRICCIÓN] Los criterios describen resultados observables en pantalla,
no implementación. Nada fuera del MVP.
```
**Resultado:** base de mis 9 HUs. Ajustes a mano tras la auditoría:
- Uní "duración total" y "estadísticas" en HU07: por separado cada una era demasiado chica y se prueban juntas.
- Reescribí criterios que hablaban de implementación ("usa fetch con async/await", "guarda en localStorage") como cosas que veo en pantalla ("Buscando…", "recargo y siguen ahí").
- Añadí el caso "zzzzz" y el 403 a HU02, y el `{malformado}` a HU09, para que cada criterio sea una prueba concreta.

## 2026-11-30 — Clase 17 · Distribución en sprints
**Para qué:** decidir qué va en cada sprint y detectar dependencias.
**Prompt:**
```
Estas son mis 9 historias finales: [HISTORIAS.md]
Propón cómo distribuirlas en Sprint 1 y Sprint 2 (una clase cada uno).
Justifica cada asignación, señala las dependencias (qué necesito tener
antes de qué) y dime cuál historia es la más difícil técnicamente.
```
**Resultado:** 5 HUs en el Sprint 1 (flujo buscar → crear → agregar → recargar) y 4 en el Sprint 2. Lo audité con las tres preguntas del lab (detalle en SPRINTS.md). Mantuve la búsqueda con sus estados en el Sprint 1 porque es mi reto técnico y no quiero que reviente en la Clase 19.

## 2026-11-30 — Clase 17 · Wireframe y semillas de HUs propias
**Para qué:** logros 🟢 y 🔴.
**Prompt:**
```
Con mis HUs, dibújame un wireframe ASCII de la app (búsqueda y playlist en
la misma pantalla) y dame 3 ideas de features "de producción" pequeñas,
factibles sin backend ni librerías.
```
**Resultado:** wireframe de dos columnas y 3 semillas, guardados al final de HISTORIAS.md. Cambié el orden en móvil: búsqueda primero.

## 2026-11-30 — Clase 18 · Prompt de implementación (plantilla usada en cada HU)
**Para qué:** implementar cada HU del Sprint 1 en porciones, decidiendo yo antes de que la IA codee.
**Prompt:**
```
CONTEXTO: [contrato técnico] Mi proyecto ya tiene: [qué hay en cada archivo de js/].
TAREA: Implementemos JUNTOS esta historia: [HU con sus criterios].
MODO: Antes de escribir código, hazme 2 o 3 preguntas estratégicas sobre
decisiones que me corresponden a mí (experiencia de usuario, casos borde,
estructura de datos). Espera mis respuestas. Después dame el código en
porciones pequeñas, explicando qué hace cada una y en qué archivo va.
RESTRICCIONES: Respeta el contrato. No reescribas archivos que no te pedí.
Si el contrato te impide algo, dímelo en vez de saltártelo.
```

## 2026-11-30 — Clase 18 · HU01 + HU02 Búsqueda con estados
**Preguntas de la IA y mis decisiones:**
- *¿La búsqueda se dispara con botón o al tipear?* → **Botón o Enter.** La API acepta ~20 solicitudes/min; buscar en cada tecla me bloquearía en segundos.
- *¿Qué pasa si el campo está vacío o solo tiene espacios?* → No se llama a la API; muestro "Escribe un artista o una canción". El texto se normaliza (`trim` + espacios repetidos → uno).
- *¿Dónde se traduce el JSON de iTunes?* → Solo en `api.js` (`adaptarCancion`). El resto de la app usa `titulo`, `artista`, `duracionMs`… Si iTunes cambia, toco un solo archivo.
- *¿Cómo distingo los errores?* → `ErrorBusqueda` con un `tipo`: sin conexión (`navigator.onLine`), red, límite (403) y otros HTTP. Cada uno con un mensaje para humanos y botón **Reintentar**.
**Hallazgos al probar:**
- El criterio "buscar *zzzzz* da vacío" **no se cumple con la API real**: iTunes tiene canciones llamadas "Zzzzz". Cambié el criterio a "qzxqzxqzx" (0 resultados).
- Cuando iTunes corta por rate limit a veces responde **sin cabeceras CORS**, y el navegador lo ve como error de red, no como 403. Por eso el mensaje de error de red también dice "si buscaste muchas veces seguidas, espera un minuto".
- Mientras busca, el botón queda deshabilitado: evita búsquedas dobles que gastan el límite.

## 2026-11-30 — Clase 18 · HU03 + HU04 Playlists y agregar
**Preguntas de la IA y mis decisiones:**
- *¿Puede haber dos playlists con el mismo nombre?* → No. "Road trip" y " road  TRIP " cuentan como iguales.
- *¿Una canción puede repetirse en la playlist?* → No (se compara por `trackId`). En los resultados el botón cambia a "✓ En la playlist".
- *¿Qué pasa si busco sin tener playlist?* → El botón "+ Agregar" aparece deshabilitado con la pista "Crea una playlist primero", en vez de ocultarlo.
- *¿Qué se guarda de cada canción?* → Una copia con `id` propio (`crypto.randomUUID()`) y `agregadaEn` (Date). La duración se guarda en **milisegundos** y se formatea solo al mostrar.

## 2026-11-30 — Clase 18 · HU05 Persistencia
**Preguntas de la IA y mis decisiones:**
- *¿Qué se guarda?* → Playlists y playlist activa. La búsqueda **no**: es temporal.
- *¿Cómo vuelve la fecha a ser Date?* → Los constructores de `Playlist` y `Cancion` hacen `new Date(texto)`; así cualquier carga pasa por ahí.
**Prompt de depuración usado:**
```
Error completo: "Uncaught ReferenceError: cargarEstado is not defined" (y
"guardar is not defined" al crear una playlist). Código: [import de app.js].
Explícame la causa antes de darme la solución.
```
**Causa:** usé las funciones en `app.js` pero no las agregué al `import`. Con ESM nada es global: lo que no importas no existe.
