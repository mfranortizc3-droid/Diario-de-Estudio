const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { resolve } = require("node:path");

const rutaAplicacion = resolve(__dirname, "../app.js");

// Fixture base para ampliar con casos de modelo en las tareas siguientes.
const crearSesion = (fecha, minutos = 25, tema = "Repaso") => ({ fecha, minutos, tema });
const crearMeta = (semana, minutos = 120) => ({ semana, minutos });
const hoyDePrueba = () => new Date(2026, 9, 20, 12);

test("T01: importar el modelo puro sin navegador ni temporizadores", () => {
  const resultado = spawnSync(process.execPath, ["--eval", `
    const assert = require("node:assert/strict");
    assert.equal(typeof document, "undefined");
    for (const nombre of ["localStorage", "setInterval", "setTimeout"]) {
      Object.defineProperty(globalThis, nombre, {
        get() { throw new Error("Acceso inesperado a " + nombre); }
      });
    }
    const modelo = require(${JSON.stringify(rutaAplicacion)});
    assert.equal(typeof modelo.fechaLocal, "function");
    assert.equal(typeof modelo.convertirFecha, "function");
  `], { encoding: "utf8" });

  assert.equal(resultado.error, undefined);
  assert.equal(resultado.status, 0, resultado.stderr);
  assert.equal(resultado.stdout, "");
});

test("T01: fixtures conservan sus entradas y fijan la fecha local de referencia", () => {
  const modelo = require(rutaAplicacion);
  const sesiones = [crearSesion("2026-10-19", 29.5), crearSesion("2026-10-20", 0.5)];
  const metas = [crearMeta("2026-10-19", 90)];
  const sesionesAntes = JSON.stringify(sesiones);
  const metasAntes = JSON.stringify(metas);
  const hoy = hoyDePrueba();
  const horaAntes = hoy.getTime();

  assert.equal(modelo.fechaLocal(hoy), "2026-10-20");
  assert.equal(modelo.validarSesionesMapa(sesiones), true);
  assert.equal(JSON.stringify(sesiones), sesionesAntes);
  assert.equal(JSON.stringify(metas), metasAntes);
  assert.equal(hoy.getTime(), horaAntes);
});

test("T02: calcula el lunes local y desplaza semanas sin mutar fechas", () => {
  const modelo = require(rutaAplicacion);
  const lunes = new Date(2024, 1, 29, 12);
  const domingo = new Date(2024, 2, 3, 12);
  const horaLunes = lunes.getTime();
  assert.equal(modelo.fechaLocal(modelo.obtenerLunesSemana(lunes)), "2024-02-26");
  assert.equal(modelo.fechaLocal(modelo.obtenerLunesSemana(domingo)), "2024-02-26");
  assert.equal(modelo.desplazarSemana("2024-02-26", 1), "2024-03-04");
  assert.equal(modelo.desplazarSemana("2024-02-26", -1), "2024-02-19");
  assert.equal(lunes.getTime(), horaLunes);
});

test("T02: obtiene periodo lunes-domingo y lo clasifica respecto a hoy", () => {
  const modelo = require(rutaAplicacion);
  const hoy = new Date(2026, 9, 21, 12);
  const antes = hoy.getTime();
  assert.deepEqual(modelo.obtenerPeriodoObjetivo("2026-10-12", hoy), {
    lunes: "2026-10-12", domingo: "2026-10-18", estado: "pasada"
  });
  assert.deepEqual(modelo.obtenerPeriodoObjetivo("2026-10-19", hoy), {
    lunes: "2026-10-19", domingo: "2026-10-25", estado: "actual"
  });
  assert.deepEqual(modelo.obtenerPeriodoObjetivo("2026-10-26", hoy), {
    lunes: "2026-10-26", domingo: "2026-11-01", estado: "futura"
  });
  assert.equal(hoy.getTime(), antes);
});

test("T02: clasifica de nuevo sin cambiar la semana seleccionada al cambiar hoy", () => {
  const modelo = require(rutaAplicacion);
  const seleccion = "2026-12-28";
  assert.equal(modelo.obtenerPeriodoObjetivo(seleccion, new Date(2026, 11, 22, 12)).estado, "futura");
  assert.equal(modelo.obtenerPeriodoObjetivo(seleccion, new Date(2027, 0, 2, 12)).estado, "actual");
  assert.equal(modelo.obtenerPeriodoObjetivo(seleccion, new Date(2027, 0, 4, 12)).estado, "pasada");
  assert.equal(seleccion, "2026-12-28");
});

test("T02: las semanas atraviesan el horario estacional usando días de calendario", () => {
  const resultado = spawnSync(process.execPath, ["--eval", `
    const modelo = require(${JSON.stringify(rutaAplicacion)});
    const hoy = new Date(2026, 2, 29, 12);
    const lunes = modelo.obtenerLunesSemana(hoy);
    if (modelo.fechaLocal(lunes) !== "2026-03-23" || modelo.desplazarSemana("2026-03-23", 1) !== "2026-03-30") process.exit(1);
  `], { encoding: "utf8", env: { ...process.env, TZ: "Europe/Madrid" } });
  assert.equal(resultado.status, 0, resultado.stderr);
});

test("T03: valida metas válidas y conserva entero positivo seguro máximo", () => {
  const modelo = require(rutaAplicacion);
  assert.equal(modelo.esClaveLunes("2026-10-19"), true);
  assert.equal(modelo.esClaveLunes("2026-10-20"), false);
  assert.equal(modelo.esClaveLunes("2026-02-30"), false);
  assert.equal(modelo.validarMetaMinutos(Number.MAX_SAFE_INTEGER), true);
  for (const minutos of [undefined, 1.5, 0, -1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, "5"]) {
    assert.equal(modelo.validarMetaMinutos(minutos), false);
  }
});

test("T03: estructura ilegible o semana no identificable invalida el conjunto entero", () => {
  const modelo = require(rutaAplicacion);
  for (const valor of [null, {}, [null], [{ minutos: 10 }], [{ semana: "2026-10-20", minutos: 10 }]]) {
    assert.deepEqual(modelo.validarMetas(valor), { disponible: false, error: "estructura" });
  }
});

test("T03: meta inválida y duplicados afectan solo su semana sin elegir registro", () => {
  const modelo = require(rutaAplicacion);
  const entrada = [crearMeta("2026-10-19", 90), crearMeta("2026-10-26", 1.5),
    crearMeta("2026-11-02", 30), crearMeta("2026-11-02", 40)];
  const antes = JSON.stringify(entrada);
  assert.deepEqual(modelo.validarMetas(entrada), {
    disponible: true,
    metas: { "2026-10-19": 90 },
    errores: {
      "2026-10-26": "valor-invalido",
      "2026-11-02": "duplicada"
    }
  });
  assert.equal(JSON.stringify(entrada), antes);
});

test("T04: suma la semana completa salvo que sea la actual, donde corta en hoy", () => {
  const modelo = require(rutaAplicacion);
  const sesiones = [crearSesion("2026-10-18", 99), crearSesion("2026-10-19", 0.1),
    crearSesion("2026-10-20", 0.2), crearSesion("2026-10-21", 0.3),
    crearSesion("2026-10-25", 0.4), crearSesion("2026-10-26", 88)];
  const copia = JSON.stringify(sesiones);
  const hoy = new Date(2026, 9, 21, 12);
  assert.equal(modelo.calcularMinutosObjetivo(sesiones, "2026-10-19", hoy).texto, "0,6 min");
  assert.equal(modelo.calcularMinutosObjetivo(sesiones, "2026-10-12", hoy).texto, "99 min");
  assert.equal(modelo.calcularMinutosObjetivo(sesiones, "2026-10-26", hoy).texto, "88 min");
  assert.equal(JSON.stringify(sesiones), copia);
});

test("T04: compara decimal exactamente y limita solo el porcentaje visual", () => {
  const modelo = require(rutaAplicacion);
  const total = modelo.calcularMinutosObjetivo([crearSesion("2026-10-20", 29.5),
    crearSesion("2026-10-20", 0.5)], "2026-10-19", new Date(2026, 9, 20, 12));
  assert.equal(total.texto, "30 min");
  assert.deepEqual(modelo.compararObjetivo(total, 31), {
    disponible: true, total: "30 min", meta: "31 min", estado: "pendiente", diferencia: "1 min", porcentaje: 100 * 30 / 31
  });
  assert.equal(modelo.compararObjetivo(modelo.calcularMinutosObjetivo([], "2026-10-19", new Date(2026, 9, 20, 12)), 10).estado, "pendiente");
  const igual = modelo.compararObjetivo(total, 30);
  assert.equal(igual.estado, "alcanzada");
  assert.equal(igual.diferencia, "0 min");
  const supera = modelo.compararObjetivo(total, 20);
  assert.equal(supera.total, "30 min");
  assert.equal(supera.porcentaje, 100);
});

test("T04: mantiene diferencia sub-minuto decimal completo y rechaza sesiones inválidas", () => {
  const modelo = require(rutaAplicacion);
  const total = modelo.calcularMinutosObjetivo([crearSesion("2026-10-20", 9.5)], "2026-10-19", new Date(2026, 9, 20, 12));
  assert.equal(modelo.compararObjetivo(total, 10).diferencia, "0,5 min");
  assert.equal(modelo.calcularMinutosObjetivo([crearSesion("2026-10-20", 9.9)], "2026-10-19", new Date(2026, 9, 20, 12)).texto, "9,9 min");
  for (const sesiones of [null, [crearSesion("2026-02-30")], [crearSesion("2026-10-20", Infinity)]]) {
    assert.deepEqual(modelo.calcularMinutosObjetivo(sesiones, "2026-10-19", new Date(2026, 9, 20, 12)), { error: "interpretacion" });
  }
});
