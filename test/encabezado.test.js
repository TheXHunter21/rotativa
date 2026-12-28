import { test } from "node:test";
import assert from "node:assert/strict";
import { encabezado } from "../src/rotativa.js";

test("encabezado dibuja el nombre, los logotipos y los datos", () => {
  assert.equal(
    encabezado({
      nombre: "Cuaderno de Ciencias",
      lema: "Física I",
      autor: "Ana Ruiz",
      edicion: "Curso 2026-27",
      lugar: "Madrid",
      fecha: "2026-12-28",
      logos: [{ imagen: "img/escudo.svg", alternativo: "Escudo de la universidad" }],
      aspecto: { disposicion: "centro", tamano: 40, linea: 0, altoLogos: 60 },
    }),
    '<header class="rt-encabezado rt-encabezado--centro" style="--rt-tamano:40;--rt-linea:0;--rt-alto-logos:60">' +
      '<div class="rt-encabezado__marca"><div class="rt-encabezado__logos">' +
      '<img class="rt-encabezado__logo" src="img/escudo.svg" alt="Escudo de la universidad"></div>' +
      '<div class="rt-encabezado__rotulo"><h1 class="rt-encabezado__nombre">Cuaderno de Ciencias</h1>' +
      '<p class="rt-encabezado__lema">Física I</p></div></div>' +
      '<p class="rt-encabezado__datos">Por Ana Ruiz · Curso 2026-27 · Madrid, ' +
      '<time datetime="2026-12-28">lunes 28 de diciembre de 2026</time></p></header>'
  );
});

test("encabezado con opcionales vacíos es igual que sin ellos", () => {
  const solo = encabezado({ nombre: "Marea" });
  assert.match(solo, /^<header class="rt-encabezado rt-encabezado--linea">/);
  assert.doesNotMatch(solo, /undefined|__datos|__logos|__lema|style/);
  const vacios = { lema: "", autor: null, edicion: " ", lugar: undefined, fecha: "", logos: [], aspecto: null };
  assert.equal(encabezado({ nombre: "Marea", ...vacios }), solo);
  const aspecto = { disposicion: "", tamano: null, linea: "", altoLogos: undefined };
  assert.equal(encabezado({ nombre: "Marea", logos: [{ imagen: "", alternativo: "A" }], aspecto }), solo);
});

test("encabezado avisa de lo que está mal", () => {
  assert.throws(() => encabezado({}), /encabezado: falta nombre/);
  assert.throws(() => encabezado("Marea"), /deben ir en un objeto/);
  assert.throws(() => encabezado({ nombre: "N", fecha: "2026-02-30" }), /encabezado: fecha "2026-02-30" no es una fecha válida/);
  assert.throws(() => encabezado({ nombre: "N", logos: ["a.png"] }), /logos debe ser una lista/);
  assert.throws(() => encabezado({ nombre: "N", logos: [{ imagen: "javascript:alert(1)" }] }), /no es una dirección admitida/);
  assert.throws(() => encabezado({ nombre: "N", aspecto: { disposicion: "x" } }), /Usa uno de estos: linea, izquierda, centro/);
  assert.throws(() => encabezado({ nombre: "N", aspecto: { tamano: 200 } }), /aspecto\.tamano debe ser un número de 12 a 120/);
  assert.throws(() => encabezado({ nombre: "N", aspecto: "centro" }), /aspecto debe ser un objeto/);
});

test("encabezado escapa todos los textos", () => {
  const malo = '"><script>alert(1)</script>';
  const html = encabezado({
    nombre: malo, lema: malo, autor: malo, edicion: malo, lugar: malo, logos: [{ imagen: `a${malo}`, alternativo: malo }],
  });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 7);
});
