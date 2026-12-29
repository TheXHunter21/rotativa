import { test } from "node:test";
import assert from "node:assert/strict";
import { lista } from "../src/rotativa.js";

test("lista dibuja cada forma", () => {
  assert.equal(
    lista({ puntos: ["Uno", "**Dos**"], forma: "numeros" }),
    '<ol class="rt-lista rt-lista--numeros" role="list"><li class="rt-lista__punto">Uno</li>' +
      '<li class="rt-lista__punto"><strong>Dos</strong></li></ol>'
  );
  assert.match(lista({ puntos: ["a"], forma: "casillas" }), /^<ul class="rt-lista rt-lista--casillas" role="list">/);
});

test("lista con opcionales vacíos es igual que sin ellos, y los puntos vacíos no dejan hueco", () => {
  const solo = lista({ puntos: ["a", "b"] });
  assert.match(solo, /^<ul class="rt-lista rt-lista--puntos"/);
  assert.equal(lista({ puntos: ["a", "", null, "b"], forma: "" }), solo);
});

test("lista avisa de lo que está mal", () => {
  for (const puntos of [undefined, [], ["", null]]) assert.throws(() => lista({ puntos }), /lista: falta puntos/);
  assert.throws(() => lista({ puntos: "a" }), /puntos debe ser una lista de textos/);
  assert.throws(() => lista({ puntos: ["a"], forma: "letras" }), /Usa uno de estos: puntos, numeros, casillas/);
});

test("lista escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  assert.doesNotMatch(lista({ puntos: [malo, `**${malo}**`, `[${malo}](https://a.es)`] }), /<script/);
});
