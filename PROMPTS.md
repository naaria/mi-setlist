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
