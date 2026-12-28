import { test } from "node:test";
import assert from "node:assert/strict";
import { pie } from "../src/rotativa.js";

test("pie dibuja el texto con su alineación", () => {
  assert.equal(
    pie({ texto: "Curso 2026-27", alineacion: "derecha" }),
    '<footer class="rt-pie" style="--rt-alineacion:right"><p class="rt-pie__texto">Curso 2026-27</p></footer>'
  );
});

test("pie va centrado si no se dice otra cosa", () => {
  for (const alineacion of [undefined, null, ""]) assert.match(pie({ texto: "T", alineacion }), /--rt-alineacion:center/);
});

test("pie avisa de lo que está mal y escapa el texto", () => {
  assert.throws(() => pie({}), /pie: falta texto/);
  assert.throws(() => pie({ texto: "T", alineacion: "center" }), /Usa uno de estos: izquierda, centro, derecha, justificado/);
  assert.throws(() => pie({ texto: "T", alineacion: "constructor" }), /no existe/);
  assert.doesNotMatch(pie({ texto: "<script>alert(1)</script>" }), /<script/);
});
