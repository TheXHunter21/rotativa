import { test } from "node:test";
import assert from "node:assert/strict";
import { destacado } from "../src/rotativa.js";

test("destacado dibuja su icono y su texto con marcas", () => {
  const html = destacado({ icono: "aviso", texto: "**Cuidado.** No toques.\n\nEn serio." });
  assert.match(html, /^<div class="rt-destacado rt-destacado--aviso" role="note" aria-label="Aviso"><svg /);
  assert.match(html, /<p class="rt-destacado__texto"><strong>Cuidado\.<\/strong> No toques\.<\/p><p class="rt-destacado__texto">En serio\.<\/p>/);
});

test("destacado usa el icono de información si falta, y solo cuatro traen su color", () => {
  assert.equal(destacado({ texto: "T" }), destacado({ texto: "T", icono: "informacion" }));
  assert.match(destacado({ texto: "T", icono: "" }), /rt-destacado--informacion/);
  for (const icono of ["bombilla", "aviso", "informacion", "chincheta"]) {
    assert.match(destacado({ texto: "T", icono }), new RegExp(`rt-destacado--${icono}"`));
  }
  assert.match(destacado({ texto: "T", icono: "atomo" }), /^<div class="rt-destacado" role="note"/);
});

test("destacado avisa de lo que está mal", () => {
  for (const texto of [undefined, "", " "]) assert.throws(() => destacado({ texto }), /destacado: falta texto/);
  assert.throws(() => destacado({ texto: "T", icono: "nube" }), /icono/);
  assert.throws(() => destacado({ texto: ["T"] }), /texto debe ser un texto/);
});

test("destacado escapa el HTML malicioso", () => {
  assert.doesNotMatch(destacado({ texto: "<script>alert(1)</script> [x](javascript:alert(1))" }), /<script|href=/);
});
