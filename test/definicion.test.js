import { test } from "node:test";
import assert from "node:assert/strict";
import { definicion } from "../src/rotativa.js";

test("definicion es una lista de definiciones con su término, su detalle y su texto", () => {
  assert.equal(
    definicion({ termino: "Entropía", detalle: "nombre, Física", texto: "Medida del *desorden*." }),
    '<dl class="rt-definicion"><dt class="rt-definicion__termino">Entropía</dt><dd class="rt-definicion__detalle">nombre, Física</dd>' +
      '<dd class="rt-definicion__contenido"><p class="rt-definicion__texto">Medida del <em>desorden</em>.</p></dd></dl>'
  );
});

test("en definicion el detalle es opcional", () => {
  const sola = definicion({ termino: "Pila", texto: "Una lista." });
  assert.doesNotMatch(sola, /detalle|undefined/);
  assert.equal(definicion({ termino: "Pila", texto: "Una lista.", detalle: "" }), sola);
});

test("definicion avisa de lo que está mal", () => {
  assert.throws(() => definicion({ texto: "T" }), /definicion: falta termino/);
  assert.throws(() => definicion({ termino: "T" }), /definicion: falta texto/);
  assert.throws(() => definicion({ termino: {}, texto: "T" }), /termino debe ser un texto/);
});

test("definicion escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  assert.doesNotMatch(definicion({ termino: malo, detalle: malo, texto: malo }), /<script/);
});
