import { test } from "node:test";
import assert from "node:assert/strict";
import { palabra } from "../src/rotativa.js";

const bonjour = { palabra: "bonjour", idioma: "fr", significado: "buenos días; hola" };

test("palabra dibuja todos sus datos en su idioma", () => {
  const html = palabra({ ...bonjour, pronunciacion: "bon-YUR", ejemplo: "Bonjour, Paris." });
  assert.match(html, /<p class="rt-palabra__termino" lang="fr" dir="auto">bonjour<\/p>/);
  assert.match(html, />Francés, se pronuncia «bon-YUR»<\/p>/);
  assert.match(html, />buenos días; hola<\/p>/);
  assert.match(html, /<p class="rt-palabra__ejemplo" lang="fr" dir="auto">Bonjour, Paris\.<\/p>/);
});

test("palabra sin pronunciación ni ejemplo no deja huecos", () => {
  const minima = palabra(bonjour);
  assert.match(minima, />Francés<\/p>/);
  assert.doesNotMatch(minima, /pronuncia|ejemplo|undefined/);
  assert.equal(palabra({ ...bonjour, pronunciacion: "", ejemplo: null }), minima);
});

test("palabra avisa si falta algo obligatorio", () => {
  for (const campo of Object.keys(bonjour)) {
    assert.throws(() => palabra({ ...bonjour, [campo]: "" }), {
      message: `palabra: falta ${campo}, que es obligatorio.`,
    });
  }
});

test("palabra rechaza un idioma desconocido", () => {
  for (const idioma of ["francés", "constructor", '"><script>']) {
    assert.throws(() => palabra({ ...bonjour, idioma }), /idioma .* no existe. Usa uno de estos: ar, ca, /);
  }
});

test("palabra escapa el HTML malicioso", () => {
  const malo = "<script>alert(1)</script>";
  const html = palabra({ palabra: malo, idioma: "fr", significado: malo, pronunciacion: malo, ejemplo: malo });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 4);
});
