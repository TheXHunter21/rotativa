import { test } from "node:test";
import assert from "node:assert/strict";
import { breve } from "../src/rotativa.js";

test("breve dibuja título, texto y fuente", () => {
  assert.equal(
    breve({ titulo: "Título", texto: "Texto.", fuente: "EFE" }),
    '<article class="rt-breve"><h3 class="rt-breve__titulo">Título</h3>' +
      '<p class="rt-breve__texto">Texto.</p><p class="rt-fuentes">Fuente: EFE</p></article>'
  );
});

test("breve sin fuente no deja huecos", () => {
  const minimo = breve({ titulo: "Título", texto: "Texto." });
  assert.doesNotMatch(minimo, /Fuente|undefined/);
  for (const fuente of ["", "  ", null]) {
    assert.equal(breve({ titulo: "Título", texto: "Texto.", fuente }), minimo);
  }
});

test("breve avisa si falta el título o el texto", () => {
  assert.throws(() => breve({ texto: "Texto." }), { message: "breve: falta titulo, que es obligatorio." });
  assert.throws(() => breve({ titulo: "Título" }), { message: "breve: falta texto, que es obligatorio." });
});

test("breve escapa el HTML malicioso", () => {
  const malo = "</p><script>alert(1)</script>";
  const html = breve({ titulo: malo, texto: malo, fuente: malo });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 3);
});
