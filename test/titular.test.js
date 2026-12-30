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

test("titular pone el antetítulo encima, con cualquier forma", () => {
  assert.equal(
    titular({ titulo: "T", antetitulo: "A", nivel: 2 }),
    '<div class="rt-titular rt-titular--2"><div class="rt-titular__antetitulo">A</div><h3 class="rt-titular__titulo">T</h3></div>'
  );
  assert.match(titular({ titulo: "T", antetitulo: "A", forma: "banda" }), /antetitulo">A<\/div><h2/);
  assert.equal(titular({ titulo: "T", antetitulo: " ", forma: "" }), titular({ titulo: "T" }));
});

test("titular envuelve el texto en las formas que lo decoran", () => {
  assert.equal(
    titular({ titulo: "sol", forma: "marcador" }),
    '<div class="rt-titular rt-titular--1 rt-titular--forma rt-titular--marcador" style="--rt-letras:3">' +
      '<h2 class="rt-titular__titulo"><span class="rt-titular__texto">sol</span></h2></div>'
  );
  // En la banda, las letras van en su propia caja, encima de todos los fondos.
  assert.match(titular({ titulo: "sol", forma: "banda" }), /__texto"><span class="rt-titular__letras">sol<\/span><\/span>/);
  assert.equal(titular({ titulo: "T", forma: "normal" }), titular({ titulo: "T" }));
  assert.throws(() => titular({ titulo: "T", forma: "gorda" }), /forma "gorda" no existe/);
});

test("titular numerado lleva el número como texto dentro del título", () => {
  const texto = (html) => html.replace(/<[^>]*>/g, "");
  assert.equal(texto(titular({ titulo: "Método", forma: "numerado", numero: "2.1" })), "2.1 Método");
  assert.equal(texto(titular({ titulo: "Método", forma: "numerado" })), "Método");
  assert.equal(titular({ titulo: "Método", numero: "2.1" }), titular({ titulo: "Método" }));
  assert.doesNotMatch(titular({ titulo: "T", antetitulo: "<b>", forma: "numerado", numero: "<b>" }), /<b>/);
});

test("un titular con forma dice cuánto ocupa su palabra más larga, y uno normal no", () => {
  const letras = (datos) => Number(/--rt-letras:([\d.]+)/.exec(titular(datos))[1]);
  assert.equal(letras({ titulo: "la biblioteca abre", forma: "marcador" }), 10);
  assert.equal(letras({ titulo: "el tren-hotel", forma: "marcador" }), 5);
  assert.equal(letras({ titulo: "a & b", forma: "marcador" }), 1);
  assert.ok(letras({ titulo: "BIBLIOTECA", forma: "marcador" }) > 13);
  assert.ok(letras({ titulo: "sol", forma: "banda" }) > 3);
  assert.ok(letras({ titulo: "sol", forma: "numerado", numero: "1.2.1" }) > 8);
  assert.doesNotMatch(titular({ titulo: "la biblioteca abre" }), /style/);
});

test("la línea de un titular va al lado que toca", () => {
  const con = (datos) => /rt-titular--linea rt-titular--(\w+)"/.exec(titular({ titulo: "Al sol", forma: "linea", ...datos }))[1];
  assert.equal(con({}), "centro");
  assert.equal(con({ nivel: 2 }), "izquierda");
  assert.equal(con({ lado: "derecha" }), "derecha");
  assert.match(titular({ titulo: "al sol", forma: "linea" }), /--rt-letras:3;--rt-largo:6/);
  assert.throws(() => titular({ titulo: "T", forma: "linea", lado: "arriba" }), /lado "arriba" no existe/);
});

test("entre el número y el título hay un espacio de verdad", () => {
  const html = titular({ titulo: "Introducción", forma: "numerado", numero: "1" });
  assert.match(html, /<span class="rt-titular__numero">1<\/span> <span class="rt-titular__texto">Introducción</);
});
