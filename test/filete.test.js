import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorRotativa, filete } from "../src/rotativa.js";

test("filete dibuja cada tipo con su clase", () => {
  for (const tipo of ["fino", "grueso", "doble", "corto"]) {
    assert.equal(filete({ tipo }), `<div class="rt-filete rt-filete--${tipo}" aria-hidden="true"></div>`);
  }
});

test("filete adorno incluye el dibujo", () => {
  assert.match(filete({ tipo: "adorno" }), /rt-filete--adorno" aria-hidden="true"><svg /);
});

test("filete sin tipo, o con el tipo vacío, es fino", () => {
  const fino = filete({ tipo: "fino" });
  for (const html of [filete(), filete({}), filete({ tipo: "" }), filete({ tipo: null })]) {
    assert.equal(html, fino);
  }
});

test("filete rechaza un tipo desconocido y dice cuáles existen", () => {
  assert.throws(() => filete({ tipo: "gordo" }), {
    name: "ErrorRotativa",
    message: 'filete: tipo "gordo" no existe. Usa uno de estos: fino, grueso, doble, corto, adorno.',
  });
});

test("filete no deja pasar HTML malicioso en el tipo", () => {
  assert.throws(() => filete({ tipo: '"><script>alert(1)</script>' }), ErrorRotativa);
  assert.throws(() => filete({ tipo: ["fino"] }), ErrorRotativa);
});

test("filete avisa si no recibe un objeto", () => {
  for (const datos of ["doble", null, ["doble"]]) {
    assert.throws(() => filete(datos), /filete: los datos deben ir en un objeto/);
  }
});
