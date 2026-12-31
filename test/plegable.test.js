import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plegable } from "../src/rotativa.js";

const UNA = { titulo: "¿Qué es?", texto: "Una **cola**." };

test("plegable pone cada título en su details y el texto justo detrás", () => {
  const html = plegable({ contenido: [UNA, { ...UNA, abierto: true }] });
  assert.equal(html.split("<details").length - 1, 2);
  assert.equal(html.split(/<details[^>]* open/).length - 1, 1);
  assert.match(html, /<summary class="rt-plegable__titulo">.*?<span>¿Qué es\?<\/span><\/summary><\/details><div class="rt-plegable__contenido">/);
  assert.match(html, /<p class="rt-plegable__texto">Una <strong>cola<\/strong>\.<\/p>/);
});

test("lo cerrado solo se oculta en pantalla: en papel sale todo", () => {
  const css = readFileSync(new URL("../src/rotativa.css", import.meta.url), "utf8");
  const oculta = css.indexOf(".rt-plegable__llave:not([open]) + .rt-plegable__contenido");
  assert.ok(oculta > 0);
  assert.equal(css.lastIndexOf("@media", oculta), css.lastIndexOf("@media not print {", oculta));
  assert.equal(css.split(":not([open])").length, 2);
});

test("plegable avisa de lo que está mal", () => {
  for (const contenido of [undefined, null, []]) assert.throws(() => plegable({ contenido }), /plegable: falta contenido/);
  for (const contenido of ["T", ["T"], {}]) assert.throws(() => plegable({ contenido }), /contenido debe ser una lista/);
  assert.throws(() => plegable({ contenido: [{ titulo: "T" }] }), /falta contenido\[0\]\.texto/);
  assert.throws(() => plegable({ contenido: [UNA, { texto: "T" }] }), /falta contenido\[1\]\.titulo/);
  assert.throws(() => plegable({ contenido: [{ ...UNA, abierto: "sí" }] }), /abierto debe ser true o false/);
});

test("plegable escapa el HTML malicioso", () => {
  const malo = "</summary><script>alert(1)</script>";
  assert.doesNotMatch(plegable({ contenido: [{ titulo: malo, texto: malo }] }), /<script/);
});
