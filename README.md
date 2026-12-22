# Diario de Estudio

Aplicación web para registrar sesiones de estudio y visualizar la constancia a lo largo del tiempo. El proyecto mantiene una interfaz sencilla y una implementación sin dependencias, pensada para funcionar directamente en el navegador.

## Funcionalidades

- Registro de sesiones con fecha, tema y minutos.
- Racha actual y mejor racha histórica.
- Minutos estudiados durante la semana y días estudiados en el mes.
- Mapa de calor de las últimas 12 semanas, con niveles según los minutos de cada día.
- Objetivos de minutos para semanas pasadas, actuales y futuras, con progreso y barra visual.
- Consulta de días y navegación entre semanas mediante teclado, ratón y pantalla táctil.

## Cómo usarlo

No requiere instalación, servidor ni conexión a internet. Abre `index.html` con doble clic en un navegador moderno.

## Tecnologías

- HTML para la estructura.
- CSS para los estilos responsive.
- JavaScript para cálculos, interacción y persistencia local.

No utiliza frameworks, paquetes externos ni proceso de compilación.

## Datos y privacidad

Las sesiones se guardan en el almacenamiento local del navegador, bajo la clave `diario-de-estudio-sesiones`, con los campos `fecha`, `tema` y `minutos`. Los objetivos semanales se guardan por separado en `diario-de-estudio-metas-semanales`. La aplicación no necesita enviar esos datos a un servidor.

## Pruebas

Con Node.js instalado, ejecuta las pruebas automatizadas desde la carpeta del proyecto:

```sh
node --test
```

También puedes comprobar la sintaxis del JavaScript con:

```sh
node --check app.js
```

La verificación visual se realiza abriendo `index.html` en Chrome, incluyendo la consola y el diseño móvil.

## Estructura

```text
index.html   Estructura de la aplicación
styles.css   Presentación y adaptación a móvil
app.js       Lógica, cálculos y almacenamiento
tests/       Pruebas automatizadas con las herramientas de Node.js
specs/       Especificaciones, plan y tareas del proyecto
```
