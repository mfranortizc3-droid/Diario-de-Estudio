# Tareas del objetivo semanal

Basadas en la spec aprobada y el plan técnico. Lista de implementación, no autorización para ejecutarla. Estimación de 15–30 minutos por tarea; ordenadas por dependencia. Cada cambio funcional debe ejecutar `node --test` y comprobación pertinente en Chrome DevTools mediante `file://`, consola y vista móvil, con datos aislados. No instalar dependencias ni modificar datos reales. Si una tarea supera 30 minutos, dividirla antes de continuar.

## Modelo puro

- [x] **T01. Preparar tests puros del objetivo** — 20 min · RF-1, RF-2, RF-4, RF-5, RF-7 · Depende de: ninguna.
  Crear `tests/objetivo-semanal.test.cjs` con importación aislada y fixtures de metas/sesiones, sin duplicar lógica de producción.
  Hecho cuando: `node --test` ejecuta el archivo nuevo sin efectos de navegador y los fixtures permiten fijar fecha local y verificar que inputs no se mutan.
  Evidencia: `node --test` pasa 33/33; importación aislada sin DOM/almacenamiento/temporizadores y fixtures comprobados sin mutación.

- [x] **T02. Calcular periodos semanales locales navegables** — 25 min · RF-1, RF-6 · Depende de: T01.
  Añadir funciones puras para lunes, desplazamiento semanal y periodo lunes-domingo/clasificación, recibiendo `hoy` explícito cuando corresponda.
  Hecho cuando: pruebas cubren lunes/domingo, meses/años/bisiesto y cambios de horario; selección pasada/futura mantiene identidad al cambiar la fecha de referencia.
  Evidencia: funciones puras de lunes, desplazamiento y periodo con estado temporal; `node --test` pasa 37/37, con límites de mes/año/bisiesto, horario estacional y selección estable.

- [x] **T03. Validar colección de metas y errores por alcance** — 25 min · RF-1, RF-2, RF-7 · Depende de: T01, T02.
  Modelar análisis de estructura global frente a meta inválida o duplicada de semana identificable; no reparar datos.
  Hecho cuando: tests comprueban clave lunes válida, entero positivo seguro y máximo; estructura/no-identificabilidad invalida todo, mientras valor inválido/duplicado afecta solo a esa semana y conserva otras válidas.
  Evidencia: `esClaveLunes`, `validarMetaMinutos` y `validarMetas` son funciones puras; registros de semana inválida o duplicada quedan aislados sin reparar datos. `node --test`: 40/40.

- [x] **T04. Calcular progreso semanal exacto** — 25 min · RF-4, RF-5, RF-7 · Depende de: T02, T03.
  Implementar agregado por semana usando suma decimal exacta existente y comparación/diferencia exactas; generar barra limitada a 100% sin limitar total textual.
  Hecho cuando: tests cubren límites inclusivos, semana actual hasta hoy, semanas pasadas/futuras completas, cero, diferencias sub-0,5 y 0,5, igualdad/superación y total finito/no disponible.
  Evidencia: suma semanal exacta, comparación decimal y porcentaje limitado implementados; tests cubren fechas de semana, invalididad, decimales y comparación. `node --test`: 43/43.

## Persistencia e interfaz

- [x] **T05. Integrar lectura y escritura independiente de metas** — 25 min · RF-2, RF-3, RF-6, RF-7 · Depende de: T03, T04.
  Definir una clave propia de metas y transacciones de crear/cambiar/eliminar; adaptar pruebas de integración aislada. No alterar almacenamiento de sesiones.
  Hecho cuando: `node --test` verifica persistencia y recarga, rechazo de entradas inválidas, escritura fallida que conserva estado/borrador y que las sesiones permanecen idénticas.
  Evidencia: clave independiente `diario-de-estudio-metas-semanales`; adaptadores de lectura y transacciones de guardar/eliminar con protección de estado ante fallo. Tests de recarga, validación, estructura/duplicados, borrador y clave de sesiones: `node --test` 45/45.

- [x] **T06. Añadir navegación y presentación accesible** — 30 min · RF-1, RF-2, RF-3, RF-4, RF-5, RF-7 · Depende de: T04, T05.
  Incorporar estructura HTML, estilos acotados y render de fechas, estado temporal, acciones, total/meta/diferencia y barra con texto alternativo; no quitar función de eliminación cuando no hay meta (ocultarla).
  Hecho cuando: semana actual inicia seleccionada, anterior/siguiente funcionan, todos los periodos se identifican lunes-domingo y pasado/actual/futuro; teclado y mensajes son comprensibles y móvil no tiene desbordamiento horizontal.
  Evidencia: navegación, rango/estado, total/comparación y barra con alternativa textual implementados; test DOM simulado cubre render y navegación. `node --test`: 46/46. Chrome `file://` a 375 px: semana actual visible, controles etiquetados, sin desbordamiento horizontal ni errores de consola. T06 no integra refresco por sesiones ni reloj/cambios entre pestañas.

- [x] **T07. Actualizar progreso tras sesiones y cambios locales de calendario** — 25 min · RF-4, RF-6, RF-7 · Depende de: T05, T06.
  Conectar sesiones existentes y detección de fecha/zona horaria al modelo, conservando selección no actual y usando el temporizador existente.
  Hecho cuando: registrar sesión actualiza vistas sin recarga; error de sesiones oculta total/comparación/barra; pruebas y revisión confirman actualización menor a 60 s, al volver visible y antes de navegar/operar, sin alterar metas seleccionadas.
  Evidencia: `node --test` pasa 49/49. Tests integrados verifican registro en vivo, sesión inaccesible, refresco por reloj/visibilidad y conservación de semana seleccionada. Chrome aislado `file://`: sesión de 25 min actualizó progreso frente a meta de 60; visibilidad refrescada, consola limpia; móvil solicitado 375 px (Chrome aplicó viewport 500 px), scrollWidth 485 sin desbordamiento. T07 usa la comprobación de calendario en el temporizador único y antes de navegación/operaciones; no implementa cross-tab.

## Sincronización y cierre

- [x] **T08. Sincronizar cambios externos sin conflicto innecesario** — 25 min · RF-2, RF-3, RF-6, RF-7 · Depende de: T05, T06.
  Escuchar cambios de metas en otras pestañas; sincronizar cambios de semanas distintas sin reemplazar el borrador editado.
  Hecho cuando: pruebas con dos contextos muestran actualización de otra semana sin conflicto ni modificación del draft, y cambio de semana editada conserva draft y anuncia semana/valor externo antes de 1 s.
  Evidencia: listener `storage` solo procesa la clave de metas (y borrado global); sincroniza datos externos sin reemplazar edición local y registra/anuncia conflictos por cambio o retirada de la semana editada, conservando el último valor externo ante eventos repetidos. Tests de integración con dos entornos/almacenamiento compartido: `node --test` 51/51. Chrome `file://`, dos páginas del mismo contexto aislado: cambio externo de la semana editada conservó borrador 37 y anunció meta externa 80; consola limpia. Móvil solicitado 375 px (Chrome aplicó 500 px; scrollWidth 485), sin empeoramiento respecto a T07.

- [x] **T09. Proteger confirmación y cancelación de conflictos** — 30 min · RF-2, RF-3, RF-6, RF-7 · Depende de: T08.
  Implementar cancelación adoptando última instantánea y confirmación con relectura previa y comparación de la instantánea de esa semana.
  Hecho cuando: tests prueban cancelación sin escritura, cambio repetido que exige nueva confirmación, cambio durante aviso y lectura fallida que bloquea escritura conservando borrador y anunciando causa.
  Evidencia: acciones de confirmar/cancelar; cancelar adopta sin escribir; confirmar relee y compara únicamente semana seleccionada antes de persistir, reteniendo borrador ante cambio concurrente, lectura fallida o escritura fallida. Tests de intercalados, cambios repetidos y lectura fallida: `node --test` 55/55. Chrome `file://` móvil 375 px: los controles están presentes, ancho de documento 375 px sin desbordamiento y consola limpia; integración cross-tab ejercitada por los tests con almacenamiento compartido. No se empezó T10.

- [ ] **T10. Verificar RF completos y regresiones** — 25 min · RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7 · Depende de: T07, T09.
  Ejecutar `node --test`, `node --check app.js` y revisión manual aislada en Chrome `file://`: escritorio/móvil, teclado, lector de pantalla, consola, persistencia y calendario; registrar resultados por RF en la evidencia de implementación.
  Hecho cuando: tests pasan y quedan verificados todos los criterios RF-1 a RF-7, accesibilidad/móvil, ausencia de regresiones en sesiones/racha/mapa y conservación intacta del almacenamiento real.
  Evidencia parcial (T10 sigue pendiente): `node --test` 55/55; `node --check app.js` correcto. Chrome `file://` en contexto aislado: las semanas actual/pasada/futura se identifican correctamente (incluido cruce dic/ene); metas válidas guardadas y persistidas separadamente; entrada vacía rechazada; con sesión de 125 min se muestra total superior a meta 100 y barra 100%; árbol accesible refleja controles etiquetados, status y progressbar con alternativa textual; regresiones visibles de sesión, racha, días del mes y 84 celdas del mapa intactas. Móvil 375×812, ancho de documento 375 sin desbordamiento; offline, solo `styles.css`/`app.js` locales, consola limpia. Se manipuló solo almacenamiento aislado. Verificaciones manuales añadidas: en el contexto `diario-t10-final`, simulación de fecha local 2026-12-23 mediante reloj inyectado antes de cargar `file://` (campo de fecha inicial y periodo continuaron coherentes; metas aisladas se conservaron); fallo de escritura simulado reemplazando `Storage.prototype.setItem` para la clave de metas con `QuotaExceededError` (borrador 125 conservado, valor persistido 100 intacto, mensaje de error visible sin éxito). No se pudo probar cambio real de zona horaria: Chrome DevTools disponible no expone anulación de TZ en la herramienta de emulación; la fecha fue reloj simulado, no cambio del reloj del sistema. No existe/controla el entorno una tecnología de asistencia con lector de pantalla real; árbol accesible no equivale a prueba audible. Accesibilidad completa y cierre T10 permanecen pendientes.
