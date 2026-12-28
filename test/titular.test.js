import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorRotativa, titular } from "../src/rotativa.js";

const contar = (html, trozo) => html.split(trozo).length - 1;

test("titular de nivel 1 pone los subtítulos en cascada, cada uno tras un filete corto", () => {
  const html = titular({ titulo: "Título", subtitulos: ["Uno", "Dos"] });
  assert.match(html, /^<div class="rt-titular rt-titular--1"><h2 class="rt-titular__titulo">Título<\/h2>/);
  assert.match(html, /rt-filete--corto.*>Uno<\/p>.*rt-filete--corto.*>Dos<\/p><\/div>$/);
  assert.equal(contar(html, "rt-filete--corto"), 2);
});

test("titular de nivel 2 y 3 usa h3 y h4, sin filetes", () => {
  for (const nivel of [2, 3]) {
    const html = titular({ titulo: "Título", subtitulos: ["Uno"], nivel });
    assert.match(html, new RegExp(`rt-titular--${nivel}"><h${nivel + 1} .*</h${nivel + 1}>`));
    assert.doesNotMatch(html, /rt-filete/);
  }
});

test("titular sin subtítulos, o con subtítulos vacíos, no deja huecos", () => {
  const minimo = titular({ titulo: "Título" });
  assert.equal(minimo, '<div class="rt-titular rt-titular--1"><h2 class="rt-titular__titulo">Título</h2></div>');
  for (const subtitulos of [[], null, "", ["", "  ", null]]) {
    assert.equal(titular({ titulo: "Título", subtitulos, nivel: null }), minimo);
  }
});

test("titular avisa si falta el título", () => {
  assert.throws(() => titular({ subtitulos: ["Uno"] }), { message: "titular: falta titulo, que es obligatorio." });
});

test("titular escapa el HTML malicioso", () => {
  const malo = "</h2><script>alert(1)</script>";
  const html = titular({ titulo: malo, subtitulos: [malo] });
  assert.doesNotMatch(html, /<script/);
  assert.equal(contar(html, "&lt;script&gt;"), 2);
  assert.throws(() => titular({ titulo: "A", nivel: '1"><script>' }), ErrorRotativa);
});

test("titular explica los datos mal escritos", () => {
  assert.throws(() => titular({ titulo: "A", nivel: 4 }), /nivel 4 no existe. Usa uno de estos: 1, 2, 3/);
  assert.throws(() => titular({ titulo: "A", subtitulos: "Uno" }), /subtitulos debe ser una lista de textos/);
  assert.throws(() => titular({ titulo: "A", subtitulos: ["Uno", {}] }), /subtitulos\[1\] debe ser un texto/);
});
