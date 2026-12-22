const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { runInNewContext } = require("node:vm");

const clave = "diario-de-estudio-sesiones";
const script = readFileSync(resolve(__dirname, "../app.js"), "utf8");
const html = readFileSync(resolve(__dirname, "../index.html"), "utf8");
const sesion = (fecha, minutos = 25, tema = "Repaso") => ({ fecha, minutos, tema });
const { leerMetas, guardarMeta, eliminarMeta, CLAVE_METAS } = require("../app.js");

test("mapa ligero: días sin cifras visibles conservan fecha y estado accesibles", () => {
  const estilos = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
  const entorno = crearEntorno({ texto: JSON.stringify([
    sesion("2026-10-20", 30), sesion("2026-10-21", 90)
  ]) });
  const hoy = entorno.dia("2026-10-20");
  const futuro = entorno.dia("2026-10-21");
  assert.equal(hoy.textContent, "");
  assert.match(hoy.getAttribute("aria-label"), /20 de octubre de 2026.*30 minutos/);
  assert.equal(futuro.textContent, "");
  assert.match(futuro.getAttribute("aria-label"), /21 de octubre de 2026.*Día futuro/);
  assert.match(estilos, /\.mapa-muestra\s*\{[^}]*background:\s*var\(--marca-color(?:,\s*#[0-9a-f]+)?\)/i);
  for (let nivel = 0; nivel <= 4; nivel += 1) {
    assert.match(estilos, new RegExp(`\\.mapa \\.nivel-${nivel} \\{[^}]*--marca-color:`));
  }
  assert.match(estilos, /\.mapa-marco\s*\{[^}]*margin:\s*16px auto 0/);
  assert.match(estilos, /\.mapa \.mapa-dia\s*\{[^}]*min-width:\s*44px/);
  assert.match(estilos, /\.mapa \.nivel-0::before\s*\{[^}]*border:\s*1px solid/);
});

test("T05: metas se leen y escriben en clave independiente y sobreviven a recarga", () => {
  const almacen = new Map([[clave, '[{"fecha":"2026-10-20","tema":"Repaso","minutos":25}]']]);
  const storage = { getItem: llave => almacen.get(llave) ?? null, setItem: (llave, valor) => almacen.set(llave, valor) };
  const inicial = leerMetas(storage);
  assert.deepEqual(inicial.metas, {});
  const creada = guardarMeta(storage, inicial, "2026-10-19", "45");
  assert.equal(creada.estado.metas["2026-10-19"], 45);
  assert.equal(leerMetas(storage).metas["2026-10-19"], 45);
  assert.equal(almacen.has(clave), true);
  assert.equal(almacen.has(CLAVE_METAS), true);
});

test("T05: operaciones rechazan entradas y lecturas inválidas, preservan borrador y estado ante fallos", () => {
  const datos = new Map();
  let falla = false;
  const storage = { getItem: k => datos.get(k) ?? null, setItem: (k, v) => { if (falla) throw Error("sin espacio"); datos.set(k, v); } };
  let estado = leerMetas(storage);
  falla = true;
  const fallidaAlCrear = guardarMeta(storage, estado, "2026-10-19", "35");
  assert.equal(fallidaAlCrear.ok, false);
  assert.equal(fallidaAlCrear.borrador, "35");
  falla = false;
  for (const entrada of ["", "   ", "1.5", "0", "-2", "NaN", "9007199254740992"]) {
    const intento = guardarMeta(storage, estado, "2026-10-19", entrada);
    assert.equal(intento.ok, false, entrada);
  }
  estado = guardarMeta(storage, estado, "2026-10-19", "40").estado;
  falla = true;
  const borrador = guardarMeta(storage, estado, "2026-10-19", "55");
  assert.equal(borrador.ok, false);
  assert.equal(borrador.estado.metas["2026-10-19"], 40);
  assert.equal(borrador.borrador, "55");
  const borrado = eliminarMeta(storage, estado, "2026-10-19");
  assert.equal(borrado.ok, false);
  assert.equal(borrado.estado.metas["2026-10-19"], 40);
  for (const texto of ["{", "{}", '[{"semana":"2026-10-20","minutos":2}]']) {
    datos.set(CLAVE_METAS, texto);
    assert.equal(leerMetas(storage).disponible, false);
  }
  datos.set(CLAVE_METAS, '[{"semana":"2026-10-19","minutos":2},{"semana":"2026-10-19","minutos":3},{"semana":"2026-10-26","minutos":10}]');
  const duplicadas = leerMetas(storage);
  assert.equal(duplicadas.disponible, true);
  assert.equal(duplicadas.errores["2026-10-19"], "duplicada");
  assert.equal(duplicadas.metas["2026-10-26"], 10);
});

test("T06: navegacion semanal presenta periodo, progreso accesible y gestiona meta", () => {
  const entorno = crearEntorno({ texto: JSON.stringify([sesion("2026-10-20", 30)]) });
  assert.match(html, /id="objetivo-semana"/);
  assert.match(html, /id="objetivo-anterior"/);
  assert.match(html, /id="objetivo-siguiente"/);
  assert.match(entorno.obtener("objetivo-periodo").textContent, /19 de octubre.*25 de octubre.*actual/);
  assert.match(entorno.obtener("objetivo-progreso").textContent, /^30 min estudiados/);
  assert.equal(entorno.obtener("objetivo-eliminar").hidden, true);
  entorno.obtener("objetivo-meta").value = "60";
  entorno.obtener("objetivo-formulario").emitir("submit");
  assert.match(entorno.obtener("objetivo-error").textContent, /semana.*guardada/i);
  assert.match(entorno.obtener("objetivo-progreso").textContent, /30 min.*60 min.*pendiente.*30 min/i);
  assert.equal(entorno.obtener("objetivo-barra").getAttribute("aria-valuenow"), "50");
  assert.equal(entorno.obtener("objetivo-eliminar").hidden, false);
  entorno.obtener("objetivo-siguiente").emitir("click");
  assert.match(entorno.obtener("objetivo-periodo").textContent, /26 de octubre.*1 de noviembre.*futura/);
  entorno.obtener("objetivo-anterior").emitir("click");
  assert.match(entorno.obtener("objetivo-periodo").textContent, /19 de octubre.*25 de octubre.*actual/);
});

test("T07: guardar sesión actualiza total y comparación sin recargar", () => {
  const entorno = crearEntorno();
  entorno.obtener("objetivo-meta").value = "60";
  entorno.obtener("objetivo-formulario").emitir("submit");
  entorno.guardar("2026-10-20", 25, "Nuevo");
  assert.match(entorno.obtener("objetivo-progreso").textContent, /25 min estudiados.*60 min.*faltan 35 min/);
});

test("T07: reloj y visibilidad actualizan calendario sin cambiar semana seleccionada", () => {
  const entorno = crearEntorno({ texto: JSON.stringify([sesion("2026-10-20", 20)]) });
  entorno.obtener("objetivo-meta").value = "50";
  entorno.obtener("objetivo-formulario").emitir("submit");
  entorno.avanzar(new Date(2026, 9, 21, 12));
  entorno.documento.hidden = true;
  entorno.intervalos[0].manejar();
  entorno.documento.hidden = false;
  entorno.emitir("visibilitychange");
  assert.match(entorno.obtener("objetivo-progreso").textContent, /20 min estudiados/);
  entorno.obtener("objetivo-anterior").emitir("click");
  assert.match(entorno.obtener("objetivo-periodo").textContent, /12 de octubre.*18 de octubre.*pasada/);
  entorno.avanzar(new Date(2026, 10, 3, 12));
  entorno.intervalos[0].manejar();
  assert.match(entorno.obtener("objetivo-periodo").textContent, /12 de octubre.*18 de octubre.*pasada/);
  entorno.obtener("objetivo-siguiente").emitir("click");
  assert.match(entorno.obtener("objetivo-periodo").textContent, /19 de octubre.*25 de octubre.*pasada/);
});

test("T07: sesiones ilegibles ocultan todo el progreso, no la gestión de metas", () => {
  const entorno = crearEntorno({ falloLectura: true });
  assert.match(entorno.obtener("objetivo-progreso").textContent, /no se puede calcular/i);
  assert.equal(entorno.obtener("objetivo-barra").hidden, true);
  assert.equal(entorno.obtener("objetivo-formulario").hidden, false);
});

test("T08: cambio externo de otra semana refresca metas y conserva el borrador", () => {
  const datos = new Map();
  const uno = crearEntorno({ datos });
  const otro = crearEntorno({ datos });
  uno.obtener("objetivo-meta").value = "37";
  uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-siguiente").emitir("click");
  otro.obtener("objetivo-meta").value = "90";
  otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  assert.equal(uno.obtener("objetivo-meta").value, "37");
  uno.obtener("objetivo-siguiente").emitir("click");
  assert.match(uno.obtener("objetivo-progreso").textContent, /90 min/);
  assert.equal(uno.obtener("objetivo-meta").value, "37");
  assert.doesNotMatch(uno.obtener("objetivo-error").textContent, /conflicto/i);
});

test("T08: cambio externo repetido de semana editada conserva draft y anuncia última instantánea", () => {
  const datos = new Map();
  const uno = crearEntorno({ datos });
  const otro = crearEntorno({ datos });
  uno.obtener("objetivo-meta").value = "37";
  uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-meta").value = "80";
  otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  assert.equal(uno.obtener("objetivo-meta").value, "37");
  assert.match(uno.obtener("objetivo-error").textContent, /conflicto.*semana.*80 min/i);
  otro.obtener("objetivo-eliminar").emitir("click");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  assert.equal(uno.obtener("objetivo-meta").value, "37");
  assert.match(uno.obtener("objetivo-error").textContent, /conflicto.*semana.*eliminad/i);
});

test("T09: cancelar adopta última instantánea externa sin escribir", () => {
  const datos = new Map(); const uno = crearEntorno({ datos }); const otro = crearEntorno({ datos });
  uno.obtener("objetivo-meta").value = "37"; uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-meta").value = "80"; otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  assert.ok(uno.obtener("objetivo-cancelar"), "hay acción accesible de cancelar");
  const escrituras = uno.escrituras(); uno.obtener("objetivo-cancelar").emitir("click");
  assert.equal(uno.escrituras(), escrituras); assert.equal(uno.obtener("objetivo-meta").value, "80");
  assert.equal(uno.obtener("objetivo-conflicto").hidden, true);
});

test("T09: confirmar relee, solo acepta snapshot vigente, y conflicto repetido exige confirmación nueva", () => {
  const datos = new Map(); const uno = crearEntorno({ datos }); const otro = crearEntorno({ datos });
  uno.obtener("objetivo-meta").value = "37"; uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-meta").value = "80"; otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  const confirmar = uno.obtener("objetivo-confirmar"); assert.ok(confirmar);
  confirmar.emitir("click"); assert.equal(JSON.parse(datos.get("diario-de-estudio-metas-semanales"))[0].minutos, 37);
  uno.obtener("objetivo-meta").value = "45"; uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-meta").value = "90"; otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  uno.obtener("objetivo-confirmar").emitir("click");
  assert.equal(JSON.parse(datos.get("diario-de-estudio-metas-semanales"))[0].minutos, 45);
});

test("T09: cambio concurrente o lectura fallida bloquea persistencia y conserva borrador", () => {
  const datos = new Map(); const uno = crearEntorno({ datos }); const otro = crearEntorno({ datos });
  uno.obtener("objetivo-meta").value = "37"; uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-meta").value = "80"; otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  otro.obtener("objetivo-meta").value = "90"; otro.obtener("objetivo-formulario").emitir("submit");
  const masNuevo = datos.get("diario-de-estudio-metas-semanales");
  uno.obtener("objetivo-confirmar").emitir("click");
  assert.equal(datos.get("diario-de-estudio-metas-semanales"), masNuevo);
  assert.equal(uno.obtener("objetivo-meta").value, "37");
  assert.match(uno.obtener("objetivo-error").textContent, /cambió.*confirm/i);
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: masNuevo });
  uno.obtener("objetivo-confirmar").emitir("click");
  assert.equal(JSON.parse(datos.get("diario-de-estudio-metas-semanales"))[0].minutos, 37);
});

test("T09: fallo al releer bloquea confirmación y anuncia causa preservando borrador", () => {
  const datos = new Map(); const uno = crearEntorno({ datos }); const otro = crearEntorno({ datos });
  uno.obtener("objetivo-meta").value = "37"; uno.obtener("objetivo-meta").emitir("input");
  otro.obtener("objetivo-meta").value = "80"; otro.obtener("objetivo-formulario").emitir("submit");
  uno.storage({ key: "diario-de-estudio-metas-semanales", newValue: datos.get("diario-de-estudio-metas-semanales") });
  const anterior = datos.get("diario-de-estudio-metas-semanales"); uno.falloLectura(true);
  uno.obtener("objetivo-confirmar").emitir("click");
  assert.equal(datos.get("diario-de-estudio-metas-semanales"), anterior);
  assert.equal(uno.obtener("objetivo-meta").value, "37");
  assert.match(uno.obtener("objetivo-error").textContent, /semana.*leer.*acceso/i);
});

// Sustituto intencionalmente pequeño: no comprueba geometría ni accesibilidad real.
function crearEntorno({ texto = null, falloLectura = false, falloEscritura = false, datos: compartidos = null } = {}) {
  const elementos = new Map();
  const eventosDocumento = new Map();
  let reloj = new Date(2026, 9, 20, 12).getTime();
  let desplazamientoZona = 0;
  let escrituras = 0;
  const intervalos = [];
  const observacionesGuardado = [];
  const esperas = new Map();
  let siguienteEspera = 0;
  const datos = compartidos || new Map(texto === null ? [] : [[clave, texto]]);
  if (texto !== null && !datos.has(clave)) datos.set(clave, texto);
  const eventosVentana = new Map();
  let documento;

  class Elemento {
    constructor(etiqueta = "div") {
      this.tagName = etiqueta.toUpperCase();
      this.children = [];
      this.dataset = {};
      this.atributos = {};
      this.eventos = new Map();
      this.textContent = "";
      this.value = "";
      this.hidden = false;
      this.disabled = false;
      this.className = "";
    }
    addEventListener(tipo, manejar) { this.eventos.set(tipo, manejar); }
    emitir(tipo, propiedades = {}) {
      this.eventos.get(tipo)?.({ target: this, preventDefault() {}, ...propiedades });
    }
    setAttribute(nombre, valor) { this.atributos[nombre] = String(valor); }
    getAttribute(nombre) { return this.atributos[nombre] ?? null; }
    removeAttribute(nombre) { delete this.atributos[nombre]; }
    append(...hijos) {
      for (const hijo of hijos) {
        hijo.remove();
        hijo.parentElement = this;
        this.children.push(hijo);
      }
    }
    insertBefore(hijo, referencia) {
      hijo.remove();
      hijo.parentElement = this;
      this.children.splice(this.children.indexOf(referencia), 0, hijo);
    }
    replaceChildren(...hijos) {
      for (const hijo of [...this.children]) hijo.remove();
      this.append(...hijos);
    }
    remove() {
      if (this.parentElement) {
        if (this.contains(documento.activeElement)) {
          const anterior = documento.activeElement;
          documento.activeElement = null;
          eventosDocumento.get("focusout")?.({ target: anterior, relatedTarget: null });
        }
        const hermanos = this.parentElement.children;
        hermanos.splice(hermanos.indexOf(this), 1);
        this.parentElement = null;
      }
    }
    contains(elemento) { return this === elemento || this.children.some(hijo => hijo.contains(elemento)); }
    closest(selector) {
      if (selector === ".mapa-dia" && this.className.split(" ").includes("mapa-dia")) return this;
      return this.parentElement?.closest(selector) || null;
    }
    focus() {
      const anterior = documento.activeElement;
      documento.activeElement = this;
      eventosDocumento.get("focusout")?.({ target: anterior, relatedTarget: this });
      eventosDocumento.get("focusin")?.({ target: this, relatedTarget: anterior });
    }
    scrollIntoView() {}
    getBoundingClientRect() { return { left: 0, right: 44 }; }
    setCustomValidity(texto) { this.validacion = texto; }
    reportValidity() {
      return !["tema", "minutos"].some(id => elementos.get(id).validacion);
    }
    reset() {
      for (const id of ["fecha", "tema", "minutos"]) elementos.get(id).value = "";
    }
  }

  for (const coincidencia of html.matchAll(/id="([^"]+)"/g)) elementos.set(coincidencia[1], new Elemento());
  documento = {
    hidden: false, activeElement: null,
    querySelector(selector) {
      if (selector === '#formulario button[type="submit"]') return elementos.get("guardar-sesion");
      return elementos.get(selector.slice(1)) || null;
    },
    createElement: etiqueta => new Elemento(etiqueta),
    addEventListener: (tipo, manejar) => eventosDocumento.set(tipo, manejar)
  };
  // La jerarquía necesaria para comprobar día/panel y cierres exteriores.
  if (elementos.has("mapa-consulta")) elementos.get("mapa-consulta").append(elementos.get("mapa-consulta-texto"), elementos.get("mapa-cerrar"));
  const contexto = {
    document: documento,
    addEventListener: (tipo, manejar) => eventosVentana.set(tipo, manejar),
    Date: class extends Date {
      constructor(...argumentos) { super(...(argumentos.length ? argumentos : [reloj])); }
      static now() { return reloj; }
      getTimezoneOffset() { return desplazamientoZona; }
    },
    localStorage: {
      getItem(nombre) { if (falloLectura) throw new Error("Acceso denegado"); return datos.get(nombre) ?? null; },
      setItem(nombre, valor) {
        observacionesGuardado.push({ filas: elementos.get("sesiones").children.length, tema: elementos.get("tema").value });
        if (falloEscritura) throw new Error("Sin espacio");
        escrituras += 1;
        datos.set(nombre, valor);
      }
    },
    setInterval(manejar, demora) { intervalos.push({ manejar, demora }); return intervalos.length; },
    setTimeout(manejar) { esperas.set(++siguienteEspera, manejar); return siguienteEspera; },
    clearTimeout(identificador) { esperas.delete(identificador); }
  };
  runInNewContext(script, contexto);
  const obtener = id => elementos.get(id);
  return {
    obtener, documento, datos, intervalos, observacionesGuardado,
    storage: evento => eventosVentana.get("storage")?.(evento),
    terminarEsperas() { const pendientes = [...esperas.values()]; esperas.clear(); pendientes.forEach(manejar => manejar()); },
    escrituras: () => escrituras,
    falloEscritura: valor => { falloEscritura = valor; },
    falloLectura: valor => { falloLectura = valor; },
    avanzar(fecha, zona = desplazamientoZona) { reloj = fecha.getTime(); desplazamientoZona = zona; },
    emitir: (tipo, propiedades = {}) => eventosDocumento.get(tipo)?.({ preventDefault() {}, ...propiedades }),
    guardar(fecha = "2026-10-20", minutos = 25, tema = "Nuevo") {
      obtener("fecha").value = fecha;
      obtener("tema").value = tema;
      obtener("minutos").value = String(minutos);
      obtener("formulario").emitir("submit");
    },
    dia: fecha => obtener("mapa-dias").children.find(boton => boton.dataset.fecha === fecha)
  };
}

test("T04 y T05: contextos aislados y guardado por el manejador real", () => {
  const primero = crearEntorno();
  const segundo = crearEntorno();
  primero.guardar();
  assert.equal(primero.escrituras(), 1);
  assert.equal(segundo.escrituras(), 0);
  assert.equal(segundo.datos.size, 0);
  assert.equal(primero.obtener("sesiones").children.length, 1);
  assert.deepEqual(primero.observacionesGuardado, [{ filas: 0, tema: "Nuevo" }]);
  assert.equal(primero.obtener("tema").value, "");
});

for (const [nombre, opciones, motivo] of [
  ["acceso", { falloLectura: true }, /acceso/],
  ["texto vacío", { texto: "" }, /interpretar/],
  ["ilegible", { texto: "{" }, /interpretar/],
  ["no array", { texto: "{}" }, /interpretar/],
  ["sesión inválida exterior", { texto: JSON.stringify([sesion("2026-10-20"), sesion("1900-02-29")]) }, /interpretar/]
]) {
  test(`T16 y T17: ${nombre} no equivale a vacío ni permite sobrescribir`, () => {
    const entorno = crearEntorno(opciones);
    entorno.guardar();
    assert.equal(entorno.escrituras(), 0);
    assert.equal(entorno.datos.get(clave), opciones.texto);
    assert.equal(entorno.obtener("guardar-sesion").disabled, true);
    assert.equal(entorno.obtener("mapa-contenido").hidden, true);
    assert.match(entorno.obtener("mapa-error").textContent, motivo);
    assert.match(entorno.obtener("mensaje").textContent, /bloqueado/);
  });
}

test("T18 y T23: lectura correcta vacía, error de total y reapertura válida", () => {
  const vacio = crearEntorno();
  assert.equal(vacio.obtener("mapa-dias").children.length, 84);
  assert.equal(vacio.obtener("mapa-vacio").hidden, false);
  assert.equal(vacio.obtener("guardar-sesion").disabled, false);
  const texto = JSON.stringify([sesion("2026-10-20", Number.MAX_VALUE), sesion("2026-10-20", Number.MAX_VALUE)]);
  const extremo = crearEntorno({ texto });
  assert.match(extremo.obtener("mapa-error").textContent, /total/);
  assert.equal(extremo.obtener("guardar-sesion").disabled, false);
  extremo.guardar();
  assert.equal(extremo.escrituras(), 1);
  const recuperado = crearEntorno({ texto: JSON.stringify([sesion("2026-10-20")]) });
  assert.equal(recuperado.obtener("mapa-contenido").hidden, false);
  assert.equal(recuperado.obtener("guardar-sesion").disabled, false);
});

test("T20 a T23: fechas, leyenda, futuro y contenido accesible", () => {
  const entorno = crearEntorno({ texto: JSON.stringify([sesion("2026-10-20", 30), sesion("2026-10-21", 120)]) });
  assert.equal(entorno.obtener("mapa-dias").children.length, 84);
  assert.equal(entorno.obtener("mapa-leyenda").children.length, 5);
  assert.match(entorno.dia("2026-10-20").getAttribute("aria-label"), /Hoy.*30 minutos/);
  assert.match(entorno.dia("2026-10-21").getAttribute("aria-label"), /Día futuro/);
  assert.doesNotMatch(entorno.dia("2026-10-21").className, /nivel-/);
});

test("T27 a T31: consulta, foco preservado, guardado exacto y fallo transaccional", () => {
  const entorno = crearEntorno({ texto: JSON.stringify([sesion("2026-10-20", 29.9)]) });
  const boton = entorno.dia("2026-10-20");
  boton.focus();
  assert.equal(entorno.obtener("mapa-consulta").hidden, false);
  assert.match(entorno.obtener("mapa-consulta-texto").textContent, /29,9 minutos/);
  entorno.guardar("2026-10-20", 0.1);
  assert.equal(entorno.dia("2026-10-20"), boton);
  assert.equal(entorno.documento.activeElement, boton);
  assert.match(entorno.obtener("mapa-consulta-texto").textContent, /30 minutos/);
  assert.equal(entorno.obtener("mapa-vacio").hidden, true);
  const guardado = entorno.datos.get(clave);
  const consulta = entorno.obtener("mapa-consulta-texto").textContent;
  entorno.falloEscritura(true);
  entorno.guardar("2026-10-20", 10);
  assert.equal(entorno.datos.get(clave), guardado);
  assert.equal(entorno.obtener("mapa-consulta-texto").textContent, consulta);
  assert.equal(entorno.obtener("tema").value, "Nuevo");
  assert.doesNotMatch(entorno.obtener("mensaje").textContent, /Sesión guardada/);
  const datos = JSON.parse(guardado);
  assert.deepEqual(Object.keys(datos[0]).sort(), ["fecha", "minutos", "tema"]);
  assert.equal(datos[0].minutos, 0.1);
  assert.equal(entorno.obtener("sesiones").children[0].children[0].children[0].textContent, "Nuevo");
});

test("T28 y T29: cierres explícitos no reabren por foco ni toque sintetizado", () => {
  const entorno = crearEntorno();
  const boton = entorno.dia("2026-10-20");
  boton.focus();
  entorno.emitir("keydown", { key: "Enter", target: boton });
  assert.equal(entorno.documento.activeElement, entorno.obtener("mapa-cerrar"));
  entorno.obtener("mapa-cerrar").emitir("click");
  assert.equal(entorno.documento.activeElement, boton);
  assert.equal(entorno.obtener("mapa-consulta").hidden, true);
  entorno.emitir("pointerdown", { target: boton, pointerType: "mouse" });
  assert.equal(entorno.obtener("mapa-consulta").hidden, false);
  entorno.emitir("keydown", { target: boton, key: "Escape" });
  assert.equal(entorno.obtener("mapa-consulta").hidden, true);
  entorno.emitir("pointerdown", { target: boton, pointerType: "touch" });
  assert.equal(entorno.obtener("mapa-consulta").hidden, false);
  entorno.emitir("pointerover", { target: entorno.dia("2026-10-19"), pointerType: "mouse" });
  assert.match(entorno.obtener("mapa-consulta-texto").textContent, /20 de octubre/);
  entorno.emitir("pointerdown", { target: entorno.obtener("tema"), pointerType: "touch" });
  assert.equal(entorno.obtener("mapa-consulta").hidden, true);
});

test("T27: cursor compartido entre día y panel y cierre diferido cancelable", () => {
  const entorno = crearEntorno();
  const boton = entorno.dia("2026-10-20");
  entorno.emitir("pointerover", { target: boton, pointerType: "mouse" });
  assert.equal(entorno.obtener("mapa-consulta").hidden, false);
  entorno.emitir("pointerout", { target: boton, relatedTarget: null, pointerType: "mouse" });
  entorno.emitir("pointerover", { target: entorno.obtener("mapa-consulta-texto"), pointerType: "mouse" });
  entorno.terminarEsperas();
  assert.equal(entorno.obtener("mapa-consulta").hidden, false);
  entorno.emitir("pointerout", { target: entorno.obtener("mapa-consulta-texto"), relatedTarget: null, pointerType: "mouse" });
  entorno.dia("2026-10-19").focus();
  entorno.terminarEsperas();
  assert.match(entorno.obtener("mapa-consulta-texto").textContent, /19 de octubre/);
  assert.equal(entorno.obtener("mapa-consulta").hidden, false);
  entorno.emitir("keydown", { key: "Escape", target: entorno.documento.activeElement });
  assert.equal(entorno.obtener("mapa-consulta").hidden, true);
  entorno.emitir("focusout", { target: entorno.documento.activeElement, relatedTarget: null });
  entorno.emitir("pointerover", { target: boton, pointerType: "mouse" });
  entorno.emitir("pointerout", { target: boton, relatedTarget: null, pointerType: "mouse" });
  entorno.terminarEsperas();
  assert.equal(entorno.obtener("mapa-consulta").hidden, true);
});

test("T32 a T34: calendario, suspensión, futuro a hoy, vacío y expulsión del foco", () => {
  const entorno = crearEntorno({ texto: JSON.stringify([sesion("2026-10-21", 60)]) });
  assert.equal(entorno.obtener("mapa-vacio").hidden, false);
  assert.equal(entorno.intervalos.length, 1);
  assert.equal(entorno.intervalos[0].demora, 30000);
  entorno.avanzar(new Date(2026, 9, 21, 12), 60);
  entorno.documento.hidden = true;
  entorno.intervalos[0].manejar();
  entorno.documento.hidden = false;
  entorno.emitir("visibilitychange");
  assert.equal(entorno.obtener("mapa-vacio").hidden, true);
  assert.match(entorno.dia("2026-10-21").getAttribute("aria-label"), /Hoy.*60 minutos/);
  entorno.dia("2026-08-03").focus();
  entorno.avanzar(new Date(2026, 9, 26, 12));
  entorno.intervalos[0].manejar();
  assert.equal(entorno.obtener("mapa-consulta").hidden, true);
  assert.equal(entorno.documento.activeElement, entorno.obtener("titulo-mapa"));
  assert.equal(entorno.dia("2026-08-03"), undefined);
  entorno.avanzar(new Date(2026, 9, 20, 12));
  entorno.emitir("visibilitychange");
  assert.equal(entorno.obtener("mapa-vacio").hidden, false);
  assert.equal(entorno.obtener("mapa-dias").children[0].dataset.fecha, "2026-08-03");
});

test("T33: la primera consulta comprueba la fecha incluso sin evento de retorno", () => {
  const entorno = crearEntorno({ texto: JSON.stringify([sesion("2026-10-21", 60)]) });
  entorno.avanzar(new Date(2026, 9, 21, 12));
  entorno.emitir("pointerdown", { target: entorno.dia("2026-10-21"), pointerType: "touch" });
  assert.match(entorno.obtener("mapa-consulta-texto").textContent, /Hoy.*60 minutos/);
  assert.equal(entorno.obtener("mapa-vacio").hidden, true);
});

test("T18: no persistir temas vacíos ni minutos no positivos", () => {
  const entorno = crearEntorno();
  entorno.guardar("2026-10-20", 25, "   ");
  entorno.guardar("2026-10-20", 0);
  entorno.guardar("2026-10-20", -1);
  assert.equal(entorno.escrituras(), 0);
});
