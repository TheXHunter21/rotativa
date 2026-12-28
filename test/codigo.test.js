import { test } from "node:test";
import assert from "node:assert/strict";
import { codigo } from "../src/rotativa.js";

test("codigo respeta los espacios y los saltos de línea", () => {
  assert.equal(
    codigo({ codigo: "\n  if (a < b) {\r\n\n\treturn;  \n  }\n\n", lenguaje: "Java", texto: "Nada" }),
    '<figure class="rt-codigo"><div class="rt-codigo__marco"><p class="rt-codigo__lenguaje">Java</p><div class="rt-caja">' +
      '<pre class="rt-codigo__lineas"><code>  if (a &lt; b) {\n\n\treturn;\n  }</code></pre></div></div>' +
      '<figcaption class="rt-codigo__texto">Nada</figcaption></figure>'
  );
});

test("codigo con opcionales vacíos es igual que sin ellos", () => {
  const solo = codigo({ codigo: "a" });
  assert.doesNotMatch(solo, /lenguaje|figcaption|tabindex|undefined/);
  assert.equal(codigo({ codigo: "a", lenguaje: "", texto: null }), solo);
});

test("codigo no interpreta marcas, y una línea larga se puede desplazar", () => {
  assert.match(codigo({ codigo: "a ** b ** c" }), /a \*\* b \*\* c/);
  assert.match(codigo({ codigo: "x".repeat(80), lenguaje: "C" }), /tabindex="0" role="region" aria-label="Código C"/);
});

test("codigo exige el código", () => {
  for (const vacio of [undefined, "", " \n\t"]) assert.throws(() => codigo({ codigo: vacio }), /codigo: falta codigo/);
  assert.throws(() => codigo({ codigo: ["a"] }), /codigo debe ser un texto/);
});

test("codigo escapa el HTML malicioso", () => {
  const malo = '</code></pre><script>alert("1")</script>';
  const html = codigo({ codigo: malo, lenguaje: malo, texto: malo });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.match(/<\/pre>/g).length, 1);
});
