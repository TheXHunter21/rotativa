import { test } from "node:test";
import assert from "node:assert/strict";
import { texto } from "../src/rotativa.js";

test("texto dibuja sus párrafos con marcas, columnas y letra capital", () => {
  assert.equal(
    texto({ texto: "Uno **dos**.\n\nTres.", columnas: 2, capital: true }),
    '<div class="rt-texto rt-texto--2"><p class="rt-texto__parrafo rt-texto__parrafo--capital">Uno <strong>dos</strong>.</p>' +
      '<p class="rt-texto__parrafo">Tres.</p></div>'
  );
});

test("texto con opcionales vacíos es igual que sin ellos", () => {
  const solo = '<div class="rt-texto rt-texto--1"><p class="rt-texto__parrafo">T</p></div>';
  assert.equal(texto({ texto: "T" }), solo);
  assert.equal(texto({ texto: " T\n\n", columnas: "", capital: null }), solo);
});

test("texto avisa de lo que está mal", () => {
  for (const vacio of [undefined, null, "", " \n\n "]) assert.throws(() => texto({ texto: vacio }), /texto: falta texto/);
  assert.throws(() => texto({ texto: ["T"] }), /texto debe ser un texto/);
  assert.throws(() => texto({ texto: "T", columnas: 4 }), /Usa uno de estos: 1, 2, 3/);
  assert.throws(() => texto({ texto: "T", capital: "true" }), /capital debe ser true o false/);
});

test("texto escapa el HTML malicioso, también dentro de las marcas", () => {
  const malo = '"><script>alert(1)</script>';
  const html = texto({ texto: `${malo} **${malo}** [${malo}](https://a.es/${malo}) [x](javascript:alert(1))` });
  assert.doesNotMatch(html, /<script|href="javascript/);
});

test("la letra capital no destapa un secreto", () => {
  assert.doesNotMatch(texto({ texto: "||Lima|| es la capital", capital: true }), /--capital/);
  assert.doesNotMatch(texto({ texto: "**||Lima||** es la capital", capital: true }), /--capital/);
});

test("la letra capital no destapa un secreto, aunque lleve signos o comillas", () => {
  for (const inicio of ["||Lima|| es", "||Lima||, la", "«||Lima||» es", "**||Lima||** es", "¿||Lima||?"]) {
    assert.doesNotMatch(texto({ texto: inicio, capital: true }), /--capital/, inicio);
  }
  for (const inicio of ["Lima ||es||", "«Lima» ||es||"]) assert.match(texto({ texto: inicio, capital: true }), /--capital/, inicio);
});
