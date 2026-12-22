# Plan técnico del objetivo semanal

## Alcance y estado

Plan de implementación para la spec aprobada. No implementa ni modifica código. La app seguirá siendo HTML, CSS y JavaScript puros, usable mediante `file://`, sin módulos ES, build ni dependencias. Las sesiones conservan su almacenamiento y contrato existentes. Metas se guardan aparte y sí sincronizan entre pestañas.

## Archivos y responsabilidades

| Archivo | Acción prevista | Responsabilidad | RF |
| --- | --- | --- | --- |
| `index.html` | Modificar | Sección de objetivo, navegación semanal, controles de edición/eliminación, estado accesible y progreso textual/visual. Preservar script clásico deferido y secciones existentes. | RF-1 a RF-7 |
| `styles.css` | Modificar | Presentación de periodo, formulario/acciones, barra con alternativa textual, foco, estados y adaptación móvil; estilos acotados para no alterar controles existentes. | RF-1 a RF-7 |
| `app.js` | Modificar | Lógica pura de calendario, validación, agregación y progreso; carga/persistencia independiente de metas; eventos, render, sincronización cross-tab y actualización temporal. | RF-1 a RF-7 |
| `tests/objetivo-semanal.test.cjs` | Crear al implementar | Pruebas puras de modelo con fechas locales explícitas, validación, datos corruptos y precisión decimal. | RF-1, RF-2, RF-4, RF-5, RF-7 |
| `tests/integracion.test.cjs` | Modificar al implementar | Ampliar contexto aislado existente para almacenamiento de metas, escritura fallida, controles UI, reloj, eventos de almacenamiento y conflictos entre pestañas; mantener pruebas de sesiones. | RF-1 a RF-7 |
| `specs/002-objetivo-semanal/plan.md` | Crear ahora | Decisiones, contratos, pseudocódigo, trazabilidad y estrategia de verificación. | RF-1 a RF-7 |
| `specs/002-objetivo-semanal/tasks.md` | Crear ahora | Secuencia de tareas implementables, pequeñas, verificables y trazadas a RF. | RF-1 a RF-7 |

No cambiar `MEMORY.md` en esta fase de planificación. Durante implementación, actualizarla al concluir según las reglas del proyecto. No modificar `docs/constitution.md`, specs aprobadas, formato/clave de sesiones ni crear otros archivos de aplicación.

## Modelo puro y contratos previstos

Las funciones de calendario reciben `hoy` explícitamente y no leen reloj, DOM ni almacenamiento, ni mutan argumentos. Reutilizar `fechaLocal` y `convertirFecha`; calcular semanas locales de lunes a domingo con `setDate` y fechas a mediodía, nunca UTC ni milisegundos fijos.

| Función propuesta | Contrato y algoritmo | RF |
| --- | --- | --- |
| `obtenerLunesSemana(hoy)` | Copiar `hoy` a mediodía local, retroceder con `setDate` al lunes y devolver fecha local. | RF-1, RF-6 |
| `desplazarSemana(lunes, cantidad)` | Validar/convertir el lunes identificable; avanzar o retroceder semanas con calendario local y devolver clave lunes. | RF-1, RF-6 |
| `obtenerPeriodoObjetivo(lunes, hoy)` | Devolver lunes, domingo y clasificación pasada/actual/futura comparando fechas locales; preservar la semana seleccionada aunque cambie hoy. | RF-1, RF-6 |
| `validarMetas(valor)` | Distinguir estructura global ilegible de semanas individuales inválidas/duplicadas; exigir claves `YYYY-MM-DD` válidas que sean lunes y metas enteras positivas seguras. No reparar ni seleccionar duplicados. | RF-1, RF-2, RF-7 |
| `calcularMinutosObjetivo(sesiones, lunes, hoy)` | Validar primero el conjunto entero de sesiones. Sumar exactamente minutos de la semana; para la semana actual excluir fechas posteriores a hoy; para pasada/futura incluir lunes-domingo. Devolver estado error sin parcial si sesiones inválidas o el total no es finito. | RF-4, RF-7 |
| `compararObjetivo(totalExacto, meta)` | Comparar total decimal exacto con meta entera, producir pendiente/alcanzada y diferencia exacta no truncada; cero se representa como `0 min`; conservar total por encima de meta. | RF-4, RF-5 |
| `formatearDecimalCompleto(valorExacto)` | Renderizar coeficiente/escala decimal, coma decimal, sin ceros fraccionarios finales, truncamiento ni redondeo; resultado cero como `0`. Una magnitud inválida/no finita se informa únicamente para ese cálculo. | RF-4, RF-7 |
| `porcentajeObjetivo(totalExacto, meta)` | Derivar barra proporcional con tope visual 100%; no acotar el total textual. Sin meta o datos inválidos no produce barra. | RF-5 |
| `resolverConflictoMeta(estado, evento)` | Función pura de transición: editar, cambio externo, confirmar, cancelar, relectura fallida y conflicto nuevo. Mantiene borrador y asocia autorización a una instantánea externa concreta de esa semana. | RF-2, RF-3, RF-6, RF-7 |

El modelo de lectura de metas debe conservar por semana los valores válidos y los errores identificables por clave. Un JSON ilegible, top-level no array o registro cuya semana no se pueda identificar bloquea el conjunto entero. Un valor ausente/inválido o duplicidad con lunes identificable invalida solo esa semana. El almacenamiento de metas será independiente del de sesiones; definir una clave nueva y documentarla en el plan de implementación, sin modificar la clave actual `diario-de-estudio-sesiones`.

## Pseudocódigo de flujo

### Calendario y progreso [RF-1, RF-4, RF-5, RF-6]
1. Capturar una sola fecha local `hoy` por actualización.
2. Abrir inicialmente la semana cuyo lunes se obtiene de `hoy`; navegación desplaza la clave lunes una semana.
3. Construir fechas lunes-domingo y estado temporal respecto de `hoy`; al cambiar fecha/zona, recalcular clasificación y datos sin cambiar una selección pasada o futura.
4. Validar las sesiones completas antes de calcular. Si fallan, ocultar total, comparación y barra, dejando utilizable la gestión de metas.
5. Filtrar por límites inclusivos de la semana seleccionada; solo para semana actual cortar en hoy. Sumar los minutos mediante la aritmética decimal exacta ya establecida en el mapa.
6. Si existe meta válida, comparar exactamente, expresar total/meta/estado/diferencia y calcular barra visual limitada a 100%. Sin meta, mostrar total pero no barra ni sugerir meta activa.

### Persistencia, edición y datos no válidos [RF-2, RF-3, RF-6, RF-7]
1. Leer el almacén propio de metas; distinguir fallo de acceso, JSON/estructura ilegibles y errores locales de meta.
2. Presentar solo metas válidas. No reparar, descartar ni sobrescribir automáticamente una entrada corrupta.
3. Validar entrada tras quitar espacios exteriores: debe ser entero positivo seguro; rechazar vacío/espacios, decimal, cero, negativos, no numérico/no finito o exceso y conservar meta anterior.
4. En guardar/eliminar, construir la nueva colección, intentar escritura completa y solo tras éxito cambiar estado confirmado/vista y anunciar. En fallo, retener estado confirmado y borrador, anunciar causa y semana.
5. La eliminación afecta solo la semana seleccionada; nunca toca sesiones ni otras metas.

### Sincronización cross-tab [RF-6; requisitos no funcionales]
1. Escuchar cambios de la clave de metas en otras pestañas y volver a interpretar el estado recibido.
2. Si la semana editada no cambió, sincronizarla normalmente; cambios de otras semanas se reflejan sin alterar el borrador.
3. Si cambia/elimina la semana editada, conservar borrador, actualizar la instantánea externa y anunciar semana, valor y conflicto en menos de 1 s.
4. Cancelar adopta el último estado externo recibido sin escribir.
5. Confirmar tras conflicto relee antes de persistir. Solo escribir si la instantánea de esa semana aún coincide con la que justificó esa confirmación. Si cambió o la lectura falla, bloquear escritura, retener borrador, actualizar aviso y requerir nueva lectura/confirmación.
6. Cada nuevo cambio externo sustituye la instantánea autorizable; confirmaciones previas no sirven para una instantánea posterior.

### Reloj local [RF-1, RF-4, RF-6]
- Extender el temporizador único existente con comprobación cada 30 segundos y actualizar al volver a visible.
- Comprobar calendario antes de navegar o ejecutar operaciones de metas; detectar cambio de fecha y zona horaria.
- No devolver automáticamente a la semana actual si se estaba consultando otra.

## Integración visual y de accesibilidad

- Colocar el bloque de objetivo de modo coherente con el resumen existente, sin reubicar ni retirar estadísticas o mapa. Identificar periodo por lunes-domingo y pasado/actual/futuro.
- Controles nativos etiquetados, navegables por teclado, con acción de eliminar solo si hay meta. Mensajes `role="status"` describen éxito/error, semana y causa; actualización del texto/estado en la misma transacción, antes de 1 s.
- La barra no será el único medio: texto accesible siempre expresa total, objetivo, estado y diferencia. Error de sesiones oculta contenido de progreso, pero mantiene gestión de meta.
- Adaptar controles y mensajes al ancho móvil y zoom; conservar estilos de registro, historial y mapa.

## Decisiones y alternativas descartadas

| Decisión y motivo | Alternativa descartada y motivo | RF |
| --- | --- | --- |
| Mantener tres archivos de aplicación y agrupar lógica en `app.js`; tests Node separados. Respeta el modelo didáctico y `file://`. | Módulos, framework o servicio externo: rompe restricciones de proyecto y ejecución directa. | RF-1 a RF-7 |
| Almacenar metas por separado de las sesiones. Permite persistencia y sincronización sin cambiar ni arriesgar el formato existente. | Añadir campo de meta a sesiones o reescribir la clave de sesiones: altera contrato y puede perder datos. | RF-1 a RF-3, RF-6, RF-7 |
| Clave de semana = fecha local del lunes; navegación calendario con `setDate`. Hace inequívoca la identidad sin UTC y funciona al cruzar DST. | Número de semana ISO/año o milisegundos fijos: más reglas de conversión y riesgo de desajustes en límites/año/zona. | RF-1, RF-6 |
| Reutilizar suma decimal exacta del mapa y mantener representación exacta en memoria. Evita que el estado/diferencia cambien por error binario o redondeo. | Suma binaria con tolerancia, `toFixed` o formato previo: puede declarar alcanzada una meta incorrectamente. | RF-4, RF-5, RF-7 |
| Invalidar localmente metas identificables inválidas/duplicadas y globalmente solo estructura que impide identificar semana; no reparar. Conserva disponibles los datos independientes sin inventar cuál prevalece. | Ignorar registros, escoger último duplicado o borrar/corregir automáticamente: oculta corrupción y puede perder intención del usuario. | RF-2, RF-7 |
| Confirmar el estado visual tras escritura exitosa; los fallos no optimizan la UI. | Actualización optimista con rollback: puede mostrar éxito temporal y complica coherencia/borrador. | RF-2, RF-3, RF-6 |
| Para conflicto cross-tab conservar borrador y comparar instantánea por semana tras releer justo antes de escribir. | Última escritura gana o bloquear todas las semanas por cualquier cambio: pérdida de edición o conflictos innecesarios entre semanas distintas. | RF-2, RF-3, RF-6 |
| Extender el temporizador actual y evento de visibilidad, usando `hoy` como entrada pura. | Otro temporizador independiente o asumir que solo cambia al recargar: duplica trabajo o deja datos obsoletos. | RF-1, RF-4, RF-6 |

## Estrategia de tests con `node --test`

Ejecutar `node --test` en la raíz, sin instalaciones. Mantener tests existentes (31 actuales) y sumar casos. Funciones puras se importan mediante la exportación CommonJS protegida de `app.js`; integración usa `node:vm` y el entorno aislado existente, extendido para localStorage de metas, `storage` event y dos contextos. Los sustitutos de DOM verifican flujo/estado, no geometría real ni equivalen a lector de pantalla. Complementar con `node --check app.js` y verificación Chrome `file://`, consola, vista móvil, teclado y anuncios.

| Grupo | Comprobaciones | RF |
| --- | --- | --- |
| Calendario | Lunes, domingo, límites de mes/año/bisiesto/DST; fechas lunes-domingo locales y semana seleccionada estable al cambiar `hoy`. Procesos aislados en zonas con/sin DST. | RF-1, RF-6 |
| Metas válidas | Crear/reemplazar/eliminar claves independientes; entero seguro máximo; rechazo de decimal, vacío/espacios, cero, negativo, no numérico/no finito y superior al máximo sin cambiar meta previa. | RF-1 a RF-3 |
| Integridad de lectura | JSON ilegible, no-array, estructura o clave no identificable bloquea todo; clave lunes válida con valor ausente/inválido o duplicada invalida solo esa semana; otras metas permanecen utilizables. Sin reparación ni escrituras accidentales. | RF-2, RF-7 |
| Suma y comparación | Sesiones lunes/domingo incluidas, adyacentes excluidas; semana actual hasta hoy, pasada/futura completa; vacía/cero; decimales exactos, diferencia menor y igual a 0,5, igual/menor/mayor que meta, valores grandes finitos/no finitos. | RF-4, RF-5, RF-7 |
| Escritura transaccional | Éxito recarga; fallo de crear/cambiar/eliminar conserva estado confirmado y borrador, no anuncia éxito; operaciones de metas no alteran bytes/forma de sesiones. | RF-2, RF-3, RF-6, RF-7 |
| Integración sesión | Registrar sesión actualiza total/progreso en vivo; lectura de sesiones fallida/inválida oculta todos los valores parciales con y sin meta, mantiene edición de metas. | RF-4, RF-6, RF-7 |
| Cross-tab | Mismo objetivo cambiado/eliminado conserva draft y anuncia; cancelar adopta última instantánea sin escribir; confirmar relee y bloquea cambios concurrentes/fallo de lectura; cambios repetidos requieren nueva confirmación; otra semana sincroniza sin conflicto ni tocar draft. | RF-2, RF-3, RF-6, RF-7 |
| Reloj | Temporizador menor de 60 s, retorno visible, antes de navegación/operación, fecha y zona cambiantes, selección pasada/futura persistente, sesiones según día local. | RF-1, RF-4, RF-6 |
| Accesibilidad/regresión | Estados y mensajes identifican semana/causa, barra alternativa textual, foco/teclado y móvil; conservar registro, rachas, estadísticas e historial y heat map. | RF-1 a RF-7 |

## Orden sugerido de implementación

1. Incorporar tests puros y funciones locales de periodo/validación/modelo de meta sin tocar sesiones. [RF-1, RF-2, RF-7]
2. Añadir agregado semanal exacto, comparación y modelo visual. [RF-4, RF-5, RF-7]
3. Definir lectura/escritura independiente y transacciones de crear/cambiar/eliminar. [RF-2, RF-3, RF-6, RF-7]
4. Integrar navegación, vista accesible y responsive. [RF-1 a RF-5]
5. Integrar actualización por sesiones y calendario local. [RF-4, RF-6, RF-7]
6. Añadir sincronización cross-tab y protocolo de conflicto, probar intercalados. [RF-2, RF-3, RF-6, RF-7]
7. Ejecutar regresiones Node y verificación manual Chrome/tecnologías de asistencia; registrar evidencia por RF sin modificar datos reales. [RF-1 a RF-7]

El plan no autoriza cambios de código por sí solo. La finalización exige cubrir todos los criterios de la spec y documentar tanto tests automatizados como verificaciones manuales.
