import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ErrorRotativa, fichas, montar, renderizar } from "../src/rotativa.js";

const demo = JSON.parse(readFileSync(new URL("../demo/edicion.json", import.meta.url), "utf8"));

const breve = (id, zona) => ({ id, tipo: "breve", zona, datos: { titulo: `Título ${id}`, texto: "Texto." } });
const edicion = (cambios) => ({ version: 1, cabecera: { nombre: "La Gaceta" }, bloques: [], ...cambios });
const ids = (html) => [...html.matchAll(/data-rt-bloque="([^"]*)"/g)].map(([, id]) => id);

test("renderizar dibuja la edición de la demo con todos sus bloques", () => {
  const html = renderizar(demo);
  assert.deepEqual(ids(html).sort(), demo.bloques.map(({ id }) => id).sort());
  assert.doesNotMatch(html, /rt-aviso|undefined|\[object/);
  for (const clase of ["cabecera", "titular", "foto", "cita", "breve", "recuadro", "articulo", "palabra", "rejilla", "filete"]) {
    assert.match(html, new RegExp(`class="rt-${clase}[ "]`), clase);
  }
});

test("una edición guardada como JSON y vuelta a cargar produce el mismo HTML", () => {
  assert.equal(renderizar(JSON.parse(JSON.stringify(demo))), renderizar(demo));
});

test("renderizar no modifica la edición que recibe", () => {
  const antes = JSON.stringify(demo);
  renderizar(demo);
  assert.equal(JSON.stringify(demo), antes);
});

test("cambiar de distribución no pierde bloques, y al volver queda igual", () => {
  const original = renderizar(demo);
  for (const distribucion of ["dos", "una"]) {
    const html = renderizar({ ...demo, distribucion });
    assert.deepEqual(ids(html).sort(), ids(original).sort(), distribucion);
    assert.notEqual(html, original);
  }
  assert.equal(renderizar({ ...demo, distribucion: "tres" }), original);
});

test("el HTML sigue el orden de lectura del móvil: principal, derecha, izquierda, inferior", () => {
  const bloques = [breve("inf", "inferior"), breve("izq", "izquierda"), breve("der", "derecha"), breve("pri", "principal")];
  for (const distribucion of ["tres", "dos", "una"]) {
    assert.deepEqual(ids(renderizar(edicion({ distribucion, bloques }))), ["pri", "der", "izq", "inf"], distribucion);
  }
});

test("mover un bloque es cambiar su zona o su posición en la lista", () => {
  const bloques = [breve("a", "derecha"), breve("b", "derecha")];
  assert.deepEqual(ids(renderizar(edicion({ bloques }))), ["a", "b"]);
  assert.deepEqual(ids(renderizar(edicion({ bloques: [...bloques].reverse() }))), ["b", "a"]);
  assert.deepEqual(ids(renderizar(edicion({ bloques: [bloques[0], { ...bloques[1], zona: "principal" }] }))), ["b", "a"]);
});

test("una zona desconocida no pierde el bloque", () => {
  for (const zona of ["lateral", undefined, "constructor"]) {
    assert.deepEqual(ids(renderizar(edicion({ bloques: [breve("a", zona)] }))), ["a"]);
  }
});

test("la primera noticia principal va a dos columnas y con letra capital, salvo que diga otra cosa", () => {
  const articulo = (datos) => ({ id: "a", tipo: "articulo", zona: "principal", datos: { titulo: "T", parrafos: ["P"], ...datos } });
  const porDefecto = renderizar(edicion({ bloques: [articulo({ capital: null })] }));
  assert.match(porDefecto, /rt-articulo--1.*cuerpo--2.*parrafo--capital/);
  const propio = renderizar(edicion({ bloques: [articulo({ nivel: 2, columnas: 1, capital: false })] }));
  assert.match(propio, /rt-articulo--2.*cuerpo--1/);
  assert.doesNotMatch(propio, /parrafo--capital/);
});

test("una opción desconocida usa la de por defecto", () => {
  const raro = { distribucion: "x", plantilla: "constructor", tema: "x", estilo: { color: '"><script>', papel: 3, separador: null } };
  assert.equal(renderizar(edicion(raro)), renderizar(edicion()));
  assert.match(renderizar(edicion({ estilo: { color: "rojo" } })), /data-rt-color="rojo" data-rt-papel="prensa"/);
});

test("un bloque con errores muestra un aviso y no impide dibujar el resto", () => {
  const html = renderizar(
    edicion({
      cabecera: {},
      bloques: [
        { id: "vacio", tipo: "articulo", zona: "principal" },
        { id: "raro", tipo: "<script>", zona: "principal", datos: {} },
        breve("bien", "principal"),
        null,
      ],
    })
  );
  assert.deepEqual(ids(html), ["vacio", "raro", "bien"]);
  assert.equal(html.split('class="rt-aviso"').length - 1, 3);
  assert.match(html, /falta parrafos, que es obligatorio/);
  assert.match(html, /cabecera: falta nombre/);
  assert.doesNotMatch(html, /<script/);
});

test("renderizar escapa los id y los títulos de zona", () => {
  const malo = '"><script>alert(1)</script>';
  const html = renderizar(edicion({ titulosZona: { inferior: malo }, bloques: [breve(malo, "inferior")] }));
  assert.doesNotMatch(html, /<script/);
});

test("una edición sin bloques dibuja solo la cabecera", () => {
  for (const bloques of [[], undefined, "x"]) {
    const html = renderizar(edicion({ bloques }));
    assert.match(html, /La Gaceta/);
    assert.doesNotMatch(html, /rt-rejilla|undefined/);
  }
});

test("renderizar explica que necesita un objeto", () => {
  for (const valor of [undefined, null, "{}", []]) {
    assert.throws(() => renderizar(valor), ErrorRotativa);
  }
});

test("cada ficha declara sus distribuciones y zonas", () => {
  for (const ficha of fichas) {
    assert.deepEqual(Object.keys(ficha), ["nombre", "descripcion", "distribuciones", "zonas", "etiquetas"]);
  }
});

test("montar coloca el HTML en el elemento y avisa si no existe", () => {
  const elemento = { innerHTML: "" };
  globalThis.document = { querySelector: (selector) => (selector === "#si" ? elemento : null) };
  try {
    assert.equal(montar("#si", "<p>A</p>"), elemento);
    assert.equal(elemento.innerHTML, "<p>A</p>");
    assert.equal(montar(elemento, "<p>B</p>").innerHTML, "<p>B</p>");
    assert.throws(() => montar("#no", "<p>A</p>"), { message: 'montar: no hay ningún elemento "#no" en la página.' });
  } finally {
    delete globalThis.document;
  }
});

test("montar guarda en la raíz el color del papel de la plantilla secciones, para la hoja impresa", () => {
  const raiz = new Map();
  const conPapel = (papel) => ({
    querySelector: () => papel && { parentElement: { style: { getPropertyValue: () => papel } } },
    ownerDocument: { documentElement: { style: { setProperty: (nombre, valor) => raiz.set(nombre, valor) } } },
  });
  montar(conPapel(null), "<p>A</p>");
  assert.equal(raiz.size, 0);
  montar(conPapel("#ffffff"), "<p>A</p>");
  assert.deepEqual([...raiz], [["--rt-hoja", "#ffffff"]]);
});

test("los separadores van entre noticias, pero no tras un titular ni antes de un marco", () => {
  const bloques = [
    { id: "t", tipo: "titular", zona: "derecha", datos: { titulo: "T" } },
    breve("tras-titular", "derecha"),
    breve("tras-breve", "derecha"),
    { id: "marco", tipo: "recuadro", zona: "derecha", datos: { titulo: "T", contenido: [{ texto: "T" }] } },
    { id: "foto", tipo: "foto", zona: "derecha", datos: { alternativo: "A" } },
    breve("tras-foto", "derecha"),
  ];
  const html = renderizar(edicion({ bloques }));
  const separados = [...html.matchAll(/rt-bloque--separado" data-rt-bloque="([^"]*)"/g)].map(([, id]) => id);
  assert.deepEqual(separados, ["tras-breve", "tras-foto"]);
});

test("el título de zona puede ser un número", () => {
  const bloques = [{ id: "a", tipo: "breve", zona: "inferior", datos: { titulo: "T", texto: "x" } }];
  assert.match(renderizar({ titulosZona: { inferior: 2026 }, bloques }), /<h2 class="rt-clasica__titulo">2026<\/h2>/);
});
