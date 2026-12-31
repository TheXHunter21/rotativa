import { test } from "node:test";
import assert from "node:assert/strict";
import { dibujarIcono, ICONOS } from "../src/iconos.js";

test("cada icono tiene un nombre en español sin tildes y toma el color del texto", () => {
  assert.equal(ICONOS.length, 26);
  for (const nombre of ICONOS) {
    assert.match(nombre, /^[a-z]+$/);
    const svg = dibujarIcono(nombre);
    assert.match(svg, /^<svg class="rt-icono" viewBox="0 0 24 24" .*stroke="currentColor".* aria-hidden="true">.+<\/svg>$/);
    assert.doesNotMatch(svg, /undefined|#[0-9a-f]{3}|\bid=/, nombre);
  }
});

test("no hay dos iconos con el mismo dibujo", () => {
  assert.equal(new Set(ICONOS.map(dibujarIcono)).size, ICONOS.length);
});
