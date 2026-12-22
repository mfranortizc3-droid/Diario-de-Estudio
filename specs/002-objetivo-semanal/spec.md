# Objetivo semanal de estudio

## Contexto y objetivo
El Diario de Estudio muestra cuántos minutos se han estudiado en la semana actual, pero no permite definir una meta semanal ni comparar el avance con ella. Esta funcionalidad permitirá definir un objetivo de minutos para cada semana, consultar lo estudiado en esa semana y ver el progreso de forma textual y visual, para motivar al estudiante a cumplir su propósito.

Cada semana tendrá su propia meta. Cambiar la meta de una semana no alterará ni reiniciará las sesiones estudiadas en ella; el total se comparará con el nuevo valor.

## Usuarios
Personas que registran sesiones de estudio y quieren establecer objetivos semanales personales, revisar su avance y ajustar o retirar esos objetivos.

## Historias de usuario
- Como estudiante, quiero fijar una meta semanal de minutos para tener un propósito concreto.
- Como estudiante, quiero ver los minutos estudiados y compararlos con la meta de esa semana para saber cuánto me falta o si ya la alcancé.
- Como estudiante, quiero cambiar o eliminar la meta de una semana para mantener mis objetivos actualizados.
- Como estudiante, quiero que mis metas sigan disponibles al volver a abrir el diario.

## Requisitos funcionales y criterios de aceptación

### RF-1. Metas independientes por semana
- Cuando el usuario consulte una semana, el sistema deberá asociar como máximo una meta válida a esa semana, independiente de las metas de otras semanas; los registros duplicados identificables invalidan solo la semana duplicada.
- Cuando el usuario cree o cambie una meta, el sistema deberá identificar la semana por sus fechas locales de lunes a domingo.
- Cuando se consulte una semana pasada, actual o futura, el sistema deberá mostrar sus fechas de lunes a domingo y su estado temporal en el mismo cambio de interfaz.
- El usuario deberá poder crear, cambiar y eliminar metas con las mismas reglas para semanas pasadas, actuales y futuras.

### RF-2. Crear y cambiar una meta
- Cuando el usuario indique y confirme una cantidad de minutos que sea un entero positivo seguro, el sistema deberá crear una meta para la semana elegida o reemplazar la meta existente de esa misma semana.
- Cuando se cambie una meta, el sistema deberá conservar intactas las sesiones y recalcular la comparación utilizando el total estudiado de esa semana y la meta nueva.
- Cuando se quite y luego se vuelva a crear una meta para la misma semana, el total de sesiones de esa semana deberá seguir intacto y compararse con la meta creada nuevamente.
- Una semana solo se considerará identificable cuando su clave/fecha represente una fecha local válida que corresponda a lunes. Una fecha ausente, mal formada o que no sea lunes hará que el conjunto global se considere no identificable y no disponible.
- Cuando el usuario proporcione una cantidad vacía, decimal, cero, negativa, no numérica, no finita o superior al entero seguro máximo, el sistema deberá rechazarla, explicar el error en español y conservar la meta anterior.
- Cuando la entrada de la cantidad esté compuesta únicamente por espacios en blanco, el sistema deberá tratarla como vacía, rechazarla, explicar el error en español y conservar la meta anterior.
- Al activar «Guardar», el cambio solo se aplicará a la meta visible y al estado confirmado después de que la escritura termine correctamente. Si la escritura falla, el sistema deberá conservar la última meta guardada correctamente, mantener el borrador y actualizar y anunciar el mensaje de estado de error en la misma transacción de interfaz, identificando la semana y la causa; no presentará el valor como aplicado.

### RF-3. Eliminar una meta
- Cuando exista una meta para una semana y el usuario confirme eliminarla, el sistema deberá retirar únicamente esa meta y conservar las sesiones y las metas de las demás semanas.
- Cuando no exista una meta para la semana consultada, el sistema no deberá presentar una acción de eliminación como si hubiera una meta que quitar.

### RF-4. Minutos estudiados y comparación
- Cuando los datos de sesiones estén disponibles, el sistema deberá calcular para la semana consultada la suma de los minutos de sesiones cuyas fechas locales estén entre el lunes y el domingo de esa semana, incluyendo ambos límites.
- Cuando se consulte una semana actual, el sistema deberá incluir sesiones hasta hoy y excluir fechas posteriores a hoy; en semanas pasadas o futuras, el sistema deberá considerar las sesiones con fecha dentro de la semana consultada.
- Cuando exista una meta, el sistema deberá presentar en texto el total estudiado, la meta, y comunicar si está pendiente o alcanzada, así como cuánto falta cuando corresponda. El total y la diferencia se calcularán como suma/resta decimal exacta de los minutos guardados, sin pérdida de precisión ni redondeo previo. Si cada valor calculado es finito, se convertirá y mostrará como decimal completo, sin truncamiento ni redondeo; solo se declarará no disponible el valor cuyo cálculo sea inválido o no finito. Un total exacto de cero se presentará como «0 min».
- El sistema deberá determinar si la meta está pendiente o alcanzada comparando los valores decimales exactos, sin redondear; el estado y la diferencia se obtendrán de esos valores y se mostrarán sin truncar cuando sean finitos.
- Cuando no exista una meta, el sistema deberá seguir presentando el total estudiado sin sugerir que hay una meta activa.
- Cuando el total estudiado supere la meta, el sistema deberá conservar y presentar el total completo, sin limitar los minutos al valor de la meta.

### RF-5. Representación visual del progreso
- Cuando exista una meta positiva y los datos sean válidos, el sistema deberá mostrar una barra visual del avance proporcional al total estudiado respecto a la meta.
- Cuando el avance supere el 100 %, la barra deberá quedar limitada visualmente al 100 %, mientras el texto conserva el total estudiado completo y puede indicar que se superó la meta.
- Cuando no exista meta, el sistema no deberá mostrar una barra que implique progreso hacia una meta inexistente.

### RF-6. Persistencia y actualización
- Cuando una meta se cree, cambie o elimine correctamente, el sistema deberá conservar el cambio al recargar y al volver a abrir el diario.
- Cuando se registre correctamente una sesión de una semana con meta, el sistema deberá actualizar su total y comparación sin exigir recargar la página.
- Si falla la persistencia de una operación sobre una meta, el sistema deberá conservar en pantalla el último estado guardado correctamente, no anunciar éxito y explicar que el cambio no pudo guardarse.
- Cuando cambie el día local, el sistema deberá actualizar la semana actual y la inclusión de sesiones según sus fechas, sin cambiar ni trasladar metas asociadas a otras semanas.
- Cuando cambie la zona horaria del dispositivo, el sistema deberá usar la nueva fecha y zona local como fuente y actualizar la semana actual y la inclusión de sesiones, sin cambiar ni trasladar metas asociadas a otras semanas.
- Mientras el diario esté abierto, los datos dependientes de fecha y zona local deberán actualizarse con una cadencia observable inferior a 60 segundos, y también al volver a estar visible, antes de navegar de semana y antes de cualquier operación sobre una meta.

### RF-7. Datos inválidos o no disponibles
- Si el JSON no puede analizarse, el valor superior no es un array, la estructura de registros no puede analizarse o no se puede identificar una semana por faltar su clave requerida, el sistema deberá considerar ilegible el conjunto completo, indicar que los objetivos no están disponibles por corrupción/estructura ilegible, no presentar datos parciales como válidos ni sobrescribirlos automáticamente. Una clave de semana identificable deberá ser una fecha local válida `YYYY-MM-DD` que corresponda a lunes.
- Si existe una clave de semana válida que corresponda a lunes, pero su valor de meta está ausente o es decimal, no positivo, no finito o no un entero seguro, el sistema deberá invalidar únicamente esa semana e informar la semana y la causa; deberá conservar y seguir mostrando todas las metas válidas de otras semanas.
- Si se identifican dos o más registros para la misma semana, el sistema deberá invalidar únicamente esa semana, informar inequívocamente que su meta no está disponible por existir registros duplicados y conservar disponibles todas las metas válidas de las demás semanas; no deberá reparar, combinar ni elegir automáticamente uno de los duplicados.
- Si la lectura de sesiones no está disponible o contiene datos inválidos, el sistema no deberá presentar un total o progreso calculado parcialmente como si fuera correcto.
- Cuando la lectura de sesiones falle, el sistema deberá ocultar el total y la comparación/progreso, y mostrar el aviso aunque la semana no tenga una meta.
- Si el total y la diferencia pueden calcularse como valores finitos, el sistema deberá convertirlos a decimal completo y mostrarlos sin truncar ni redondear, aunque sean enormes. Solo deberá tratar cada cálculo inválido o no finito como no disponible; no mostrará valores parciales y la meta podrá seguir consultándose y gestionándose.
- Ante un error que impida mostrar un progreso fiable, el sistema deberá conservar disponibles las funciones que no dependan de esos datos y explicar el estado en español.

## Requisitos no funcionales
- La interfaz y los mensajes deberán estar en español y ser comprensibles para una persona sin conocimientos técnicos.
- Las fechas y semanas deberán seguir el calendario local del usuario; las semanas empiezan el lunes. No se deberán desplazar fechas por una interpretación UTC.
- Los cálculos deberán poder verificarse con una fecha local de referencia controlada y no deberán acceder directamente a la interfaz ni a la persistencia.
- La interfaz deberá separar el cálculo de datos de su presentación y funcionar abriendo `index.html` mediante `file://`, sin dependencias ni conexión.
- La barra deberá tener una alternativa textual accesible; el estado no deberá comunicarse únicamente mediante color.
- La experiencia deberá ser usable en móvil, teclado y tecnologías de asistencia, sin ocultar la información textual del progreso.
- Los cambios completados y cada error deberán actualizar el mensaje de estado y anunciarlo a tecnologías de asistencia en la misma transacción de interfaz (antes de 1 segundo). Cada mensaje indicará la semana afectada y la causa, incluidos errores de validación, lectura, escritura, corrupción/estructura, duplicidad y conflicto externo. La información de progreso deberá seguir siendo legible como contenido textual, no solo como representación visual.
- La navegación por semanas deberá abrir inicialmente la semana local actual y permitir consultar la semana anterior y la siguiente. Cada periodo deberá identificarse por sus fechas de lunes a domingo y como pasado, actual o futuro respecto a la fecha local de hoy.
- Cuando otra pestaña cambie o elimine la meta de la misma semana mientras haya una edición local sin guardar, el sistema deberá conservar el borrador local y actualizar y anunciar antes de 1 segundo el conflicto, identificando la semana y el valor del último estado externo recibido. Esa confirmación quedará asociada exclusivamente a esa instantánea externa.
- Cuando el usuario cancele esa edición después de recibir el aviso de cambio externo, el sistema deberá descartar el borrador local y mostrar el estado más reciente recibido de la otra pestaña, sin escribir datos.
- Cuando el usuario confirme guardar el borrador después de recibir el aviso de cambio externo, el sistema deberá releer el estado antes de escribir. Solo guardará si la instantánea de esa semana no cambió desde la que justificó la confirmación; si cambió o la lectura falla, no escribirá, conservará borrador y actualizará/anunciará el conflicto o bloqueo, y exigirá una lectura y confirmación nuevas. Un cambio de otra semana no constituye conflicto.
- Cuando llegue una nueva modificación externa de la misma semana mientras el usuario siga editando, el sistema deberá conservar el borrador local y actualizar y anunciar el conflicto asociado a esa nueva instantánea antes de aceptar otra confirmación.
- Un cambio externo de una meta perteneciente a otra semana deberá sincronizarse normalmente y no deberá provocar conflicto ni alterar el borrador local de la semana editada.
- Si llega otra modificación externa mientras el aviso de conflicto está visible, el sistema deberá conservar el borrador, actualizar la instantánea externa de referencia y el mensaje de estado, y requerir una confirmación nueva para esa instantánea; una confirmación anterior no autoriza a sobrescribirla.
- Si existe un conflicto local y no se puede volver a leer el estado guardado vigente antes de la confirmación, el sistema deberá bloquear la escritura, conservar el borrador local y anunciar que no se pudo comprobar el estado guardado; no deberá sobrescribirlo ni descartar el borrador.
- Antes de persistir una confirmación de conflicto, el sistema deberá volver a comprobar el estado guardado vigente de esa semana. Solo podrá persistir el borrador contra la instantánea externa que sustenta el aviso confirmado; si detecta que cambió, no escribirá, actualizará/anunciará el conflicto y solicitará una confirmación nueva.
- Al cancelar una edición en conflicto, el sistema deberá descartar el borrador y adoptar el último estado externo recibido, incluso si hubo varias modificaciones externas durante la edición o mientras el aviso estaba visible.
- Todo aviso accesible de meta inválida o duplicada deberá identificar la semana afectada y la causa; la corrupción o ilegibilidad global deberá comunicarse diferenciada de los errores de una semana concreta.
- Las sesiones existentes y su formato deberán permanecer compatibles y sin cambios.

## Casos límite
- Semana sin sesiones, con meta: total cero, estado pendiente y barra en cero.
- Total exacto cero: presentación textual «0 min»; el progreso, estado y barra se basan en el total exacto.
- Semana sin meta, tanto con sesiones como sin sesiones: total coherente y ausencia de comparación/barra de meta.
- Semana pasada con meta y sesiones; semana actual con sesiones solo hasta hoy; semana futura con meta y sesiones fechadas en ella.
- Sesiones en lunes y domingo incluidos; sesiones inmediatamente antes o después excluidas.
- Cambio de meta actual: las sesiones ya estudiadas no se reinician ni cambian; la comparación usa la meta nueva.
- Meta entera positiva segura y total de sesiones decimal; calcular la suma decimal exacta sin pérdida ni redondeo previo, y mostrar el decimal completo si es finito.
- Diferencias positivas inferior a 0,5 min y exactamente 0,5 min: mostrar respectivamente su valor decimal completo, no redondeado; el estado se decide con la diferencia exacta.
- Total exacto inferior, igual y superior a la meta: estado pendiente, alcanzada y alcanzada, respectivamente, sin alterar el total textual.
- Cambiar o eliminar metas de semanas pasadas, actuales y futuras: todas las operaciones deben estar disponibles por igual; ninguna modifica el total de sesiones.
- Semana futura con sesiones fechadas en ella: incluirlas en su total; semana actual: excluir las sesiones posteriores a hoy; semana pasada: contar las sesiones fechadas dentro de toda la semana consultada.
- Total exactamente igual a la meta, menor que ella y superior a ella; barra respectivamente completa al alcanzar o superar, sin limitar el total textual.
- Eliminar una meta y comprobar que las otras semanas y sesiones permanecen intactas.
- Recarga después de crear, cambiar y eliminar metas; persistencia fallida en cada tipo de operación sin anunciar éxito.
- Valor de meta vacío, decimal, cero, negativo, inválido, no finito o mayor que el entero seguro máximo; al encontrar una meta guardada decimal o por encima del entero seguro máximo, invalidar y avisar solo para esa semana, manteniendo utilizables las metas válidas de otras semanas.
- Entrada de meta compuesta solo por espacios: rechazar como vacía y conservar la meta anterior.
- Total semanal y diferencia muy grandes pero finitos: convertirlos y presentarlos completos, sin truncar ni redondear. Si el cálculo correspondiente es inválido o no finito, mostrar ese valor como no disponible.
- JSON corrupto, valor superior no array, estructura que no se puede analizar o registro sin clave requerida de semana: conjunto completo no disponible y sin sobrescritura automática. Clave de semana `YYYY-MM-DD` válida de lunes con valor de meta ausente, decimal, no positivo, no finito o no entero seguro: invalidar solo esa semana y conservar las demás metas válidas.
- Dos o más registros identificables para una misma semana: invalidar solo esa semana y comunicar inequívocamente la duplicidad; las metas válidas de otras semanas siguen disponibles. No reparar, combinar ni seleccionar automáticamente un registro duplicado.
- Error de persistencia al crear, cambiar o eliminar: no se anuncia éxito y la interfaz conserva el último estado persistido.
- Error de lectura de sesiones con y sin meta: total/progreso ocultos y aviso visible.
- Sincronización entre pestañas: cambio de otra semana se refleja sin conflicto; cambio de la semana editada conserva borrador y anuncia antes de 1 segundo la instantánea externa asociada a la confirmación. Cancelar descarta borrador y adopta el último estado externo sin escritura.
- Cambio externo repetido durante la edición o mientras el aviso está visible: conservar borrador, anunciar la última instantánea y exigir confirmación nueva. Releer antes de guardar; ante cambio o lectura fallida, no escribir y actualizar/anunciar conflicto o bloqueo.
- Navegación anterior/siguiente desde la semana actual a semanas pasadas y futuras; identificación inequívoca del estado temporal y vuelta a la semana actual.
- Lectura inválida o inaccesible de sesiones: no mostrar progreso parcial ni alterar las sesiones.
- Cambio de semana, mes, año, horario estacional y zona horaria; mantener la identidad de cada semana en fechas locales.
- Cambio de fecha local con la página abierta y retorno tras estar oculta: mostrar la semana vigente y contar sesiones conforme a sus fechas.
- Cambio de zona horaria con el diario abierto: la nueva zona local del dispositivo determina la semana y los datos mostrados; actualización observable inferior a 60 segundos y también al volver a la pestaña, antes de navegar o antes de operar sobre una meta.
- Cambio de fecha o zona local mientras se consulta una semana pasada o futura: mantener seleccionada esa semana y recalcular su clasificación temporal y sus sesiones; no volver automáticamente a la semana actual.
- JSON ilegible, valor superior no array, estructura no analizable o clave requerida de semana ausente: conjunto entero no disponible. Clave de semana local `YYYY-MM-DD` válida que sea lunes con meta ausente/inválida, o duplicados identificables de esa semana: solo esa semana no disponible; otras metas válidas siguen disponibles.
- Error de validación, lectura, escritura, corrupción/estructura, duplicidad o conflicto: actualizar y anunciar el mensaje de estado en la misma transacción de interfaz (antes de 1 segundo), indicando semana afectada y causa.
- Conflicto de edición local y fallo al volver a leer el estado guardado antes de confirmar: bloquear escritura, conservar borrador y anunciar la causa.

## Fuera de alcance
- Cambiar el formato o la clave de almacenamiento de las sesiones existentes.
- Modificar, borrar o reinterpretar sesiones como parte de una operación sobre metas.
- Añadir recordatorios, notificaciones, metas diarias, comparaciones sociales, exportación o sincronización entre dispositivos.
- Limitar el total de minutos mostrado al valor de la meta; solo la barra visual queda limitada al 100 %.

## Criterios de finalización
- Todos los requisitos RF-1 a RF-7 y los requisitos no funcionales están verificados con resultados documentados.
- Se han comprobado creación, cambio y eliminación de metas en semanas pasadas, actual y futuras, incluyendo ausencia de meta y semanas sin sesiones.
- Se han comprobado persistencia tras recarga, errores de escritura/lectura, valores inválidos y conservación íntegra de sesiones.
- Se han verificado límites de semana, fechas locales, decimales, meta alcanzada y progreso superior al 100 %.
- La información textual y visual es coherente, accesible y usable en móvil; no hay regresiones en registro, estadísticas ni mapa.
- La verificación usa datos aislados y no modifica datos reales.

## Dudas abiertas
- Ninguna.
