import { test } from "node:test";
import assert from "node:assert/strict";
import { recuadro } from "../src/rotativa.js";

test("recuadro dibuja su título y cada parte del contenido", () => {
  const html = recuadro({
    titulo: "Tal día como hoy",
    contenido: [{ titulo: "1844", texto: "Se estrena el Tenorio." }, { texto: "Sin título." }],
  });
  assert.match(html, /^<section class="rt-recuadro rt-marco"><h3 class="rt-recuadro__titulo">Tal día como hoy<\/h3>/);
  assert.match(html, /<b class="rt-recuadro__entrada">1844\.<\/b> Se estrena el Tenorio\.<\/p>/);
  assert.match(html, /<p class="rt-recuadro__texto">Sin título\.<\/p><\/section>$/);
});

test("recuadro puede ir sin marco", () => {
  const datos = { titulo: "Nota", contenido: [{ texto: "Texto." }] };
  assert.doesNotMatch(recuadro({ ...datos, marco: false }), /rt-marco/);
  assert.match(recuadro({ ...datos, marco: null }), /rt-marco/);
});

test("recuadro no duplica la puntuación del título de una parte", () => {
  const html = recuadro({ titulo: "Nota", contenido: [{ titulo: "¿Clima?", texto: "Sí." }] });
  assert.match(html, />¿Clima\?<\/b>/);
});

test("recuadro avisa si falta algo obligatorio o está mal escrito", () => {
  assert.throws(() => recuadro({ contenido: [{ texto: "A" }] }), /falta titulo/);
  for (const contenido of [undefined, null, []]) {
    assert.throws(() => recuadro({ titulo: "A", contenido }), /falta contenido/);
  }
  assert.throws(() => recuadro({ titulo: "A", contenido: [{ titulo: "B" }] }), /falta contenido\[0\]\.texto/);
  for (const contenido of ["texto", ["texto"], {}]) {
    assert.throws(() => recuadro({ titulo: "A", contenido }), /contenido debe ser una lista/);
  }
  assert.throws(() => recuadro({ titulo: "A", contenido: [{ texto: "B" }], marco: "no" }), /marco debe ser true o false/);
});

test("recuadro escapa el HTML malicioso", () => {
  const malo = "<script>alert(1)</script>";
  const html = recuadro({ titulo: malo, contenido: [{ titulo: malo, texto: malo }] });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 3);
});
