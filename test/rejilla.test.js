import { test } from "node:test";
import assert from "node:assert/strict";
import { breve, rejilla } from "../src/rotativa.js";

test("rejilla reparte las piezas según las proporciones", () => {
  assert.equal(
    rejilla({ columnas: [2, 5], contenido: ["<p>A</p>", "<p>B</p>"] }),
    '<div class="rt-rejilla rt-rejilla--hilos" style="--rt-columnas:minmax(0,2fr) minmax(0,5fr)">' +
      '<div class="rt-rejilla__celda"><p>A</p></div><div class="rt-rejilla__celda"><p>B</p></div></div>'
  );
});

test("rejilla admite un número de columnas iguales, y por defecto una por pieza", () => {
  const contenido = ["A", "B", "C"];
  const columnas = (datos) => rejilla({ contenido, ...datos }).split("minmax").length - 1;
  assert.equal(columnas({ columnas: 2 }), 2);
  assert.equal(columnas({}), 3);
  assert.equal(columnas({ columnas: null }), 3);
});

test("rejilla puede ir sin hilos", () => {
  assert.doesNotMatch(rejilla({ contenido: ["A"], hilos: false }), /--hilos/);
});

test("rejilla avisa si falta el contenido o las columnas no valen", () => {
  for (const contenido of [undefined, null, []]) {
    assert.throws(() => rejilla({ contenido }), /falta contenido/);
  }
  assert.throws(() => rejilla({ contenido: "A" }), /contenido debe ser una lista de HTML/);
  assert.throws(() => rejilla({ contenido: [{ titulo: "A" }] }), /contenido debe ser una lista de HTML/);
  for (const columnas of [[], [0], ["2fr"], [-1], [Infinity], 0, 1.5, "tres"]) {
    assert.throws(() => rejilla({ contenido: ["A"], columnas }), /columnas debe ser/, String(columnas));
  }
});

test("rejilla no deja pasar HTML malicioso en las columnas ni en las piezas escapadas", () => {
  const malo = '"><script>alert(1)</script>';
  assert.throws(() => rejilla({ contenido: ["A"], columnas: [malo] }), /columnas debe ser/);
  assert.doesNotMatch(rejilla({ contenido: [breve({ titulo: malo, texto: malo })] }), /<script/);
});
