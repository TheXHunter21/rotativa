import { test } from "node:test";
import assert from "node:assert/strict";
import { cita } from "../src/rotativa.js";

test("cita dibuja el texto y su autor", () => {
  assert.equal(
    cita({ texto: "Un gran salto", autor: "Neil Armstrong" }),
    '<figure class="rt-cita"><blockquote class="rt-cita__texto">Un gran salto</blockquote>' +
      '<figcaption class="rt-cita__autor">Neil Armstrong</figcaption></figure>'
  );
});

test("cita sin autor no deja huecos", () => {
  const minima = cita({ texto: "Un gran salto" });
  assert.doesNotMatch(minima, /figcaption|undefined/);
  for (const autor of ["", "  ", null]) {
    assert.equal(cita({ texto: "Un gran salto", autor }), minima);
  }
});

test("cita avisa si falta el texto", () => {
  assert.throws(() => cita({ autor: "Neil Armstrong" }), { message: "cita: falta texto, que es obligatorio." });
});

test("cita escapa el HTML malicioso", () => {
  const malo = "</blockquote><script>alert(1)</script>";
  const html = cita({ texto: malo, autor: malo });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 2);
});
