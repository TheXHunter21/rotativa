import { test } from "node:test";
import assert from "node:assert/strict";
import { cifra } from "../src/rotativa.js";

test("cifra dibuja el valor tal como se escribe, con su explicación", () => {
  assert.equal(
    cifra({ valor: "2,01 s", texto: "tarda un péndulo de un metro" }),
    '<div class="rt-cifra"><p class="rt-cifra__valor">2,01 s</p>' +
      '<p class="rt-cifra__texto">tarda un péndulo de un metro</p></div>'
  );
});

test("cifra sin texto, o con el texto vacío, no deja hueco, y admite el cero", () => {
  const solo = '<div class="rt-cifra"><p class="rt-cifra__valor">0</p></div>';
  for (const texto of [undefined, null, ""]) assert.equal(cifra({ valor: 0, texto }), solo);
});

test("cifra exige el valor", () => {
  assert.throws(() => cifra({ texto: "T" }), { message: "cifra: falta valor, que es obligatorio." });
  assert.throws(() => cifra({ valor: ["3"] }), /valor debe ser un texto/);
});

test("cifra escapa el HTML malicioso y no interpreta las marcas", () => {
  assert.doesNotMatch(cifra({ valor: "<script>", texto: '"><script>' }), /<script/);
  assert.match(cifra({ valor: "*3*", texto: "**x**" }), /\*3\*.*\*\*x\*\*/);
});
