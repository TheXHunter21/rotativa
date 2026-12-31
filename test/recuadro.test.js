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

const NOTA = { titulo: "Idea clave", contenido: [{ texto: "Una pila devuelve lo último que entró." }] };
const LARGA = { titulo: "Idea clave", contenido: [{ texto: "Una pila guarda datos y devuelve primero el último que entró. ".repeat(3) }] };

test("recuadro sin forma, o con la doble, se dibuja como siempre", () => {
  assert.equal(recuadro({ ...NOTA, forma: "doble" }), recuadro(NOTA));
  assert.equal(recuadro({ ...NOTA, forma: "" }), recuadro(NOTA));
  assert.doesNotMatch(recuadro(NOTA), /rt-recuadro--/);
});

test("recuadro cambia de forma, y sin marco conserva su silueta", () => {
  for (const forma of ["fino", "redondeado", "discontinuo", "sombra", "titulo", "esquinas", "cuaderno", "doblada", "circular", "parche", "recortable"]) {
    const html = recuadro({ ...NOTA, forma });
    assert.match(html, new RegExp(`rt-recuadro--forma rt-recuadro--${forma}[ "]`));
    assert.doesNotMatch(html, /sin-marco/);
    assert.match(recuadro({ ...NOTA, forma, marco: false }), new RegExp(`rt-recuadro--${forma}[ "].*rt-recuadro--sin-marco|rt-recuadro--sin-marco.*rt-recuadro--${forma}`));
  }
  assert.throws(() => recuadro({ ...NOTA, forma: "nube" }), /forma/);
});

test("el recuadro con el título en el borde usa fieldset y legend, y solo el recortable lleva tijeras", () => {
  assert.match(recuadro({ ...NOTA, forma: "titulo" }), /^<fieldset .*<legend .*Idea clave.*<\/legend>.*<\/fieldset>$/);
  assert.match(recuadro({ ...NOTA, forma: "recortable" }), /<svg/);
  assert.doesNotMatch(recuadro({ ...NOTA, forma: "recortable", marco: false }), /<svg/);
  assert.doesNotMatch(recuadro({ ...NOTA, forma: "discontinuo" }), /<svg/);
});

test("un círculo crece con su texto y, si no cabe, no lleva tamaño: sale como un recuadro redondeado", () => {
  const circulo = (datos, forma = "circular") => recuadro({ ...datos, forma }).match(/rt-recuadro--circulo-(\d)/)?.[1];
  assert.equal(circulo({ titulo: "Tres", contenido: [{ texto: "Palabras justas" }] }), "1");
  assert.equal(circulo(NOTA), "2");
  assert.equal(circulo(NOTA, "parche"), "3");
  assert.equal(circulo(LARGA), undefined);
  assert.equal(circulo(LARGA, "parche"), undefined);
  assert.equal(circulo({ titulo: "Electroencefalografista", contenido: [{ texto: "Una" }] }), undefined);
  assert.equal(circulo(NOTA, "redondeado"), undefined);
});
