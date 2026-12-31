import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMAS_LISTA } from "../src/componentes.js";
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
  assert.equal(lista({ puntos: ["a", { texto: "b", marca: "", marcada: null }, {}, { texto: "" }], cierre: "", marca: null }), solo);
});

test("lista avisa de lo que está mal", () => {
  for (const puntos of [undefined, [], ["", null]]) assert.throws(() => lista({ puntos }), /lista: falta puntos/);
  assert.throws(() => lista({ puntos: "a" }), /puntos debe ser una lista de textos/);
  assert.throws(() => lista({ puntos: ["a"], forma: "griegas" }), /Usa uno de estos: puntos, numeros, casillas/);
  assert.throws(() => lista({ puntos: ["a"], cierre: "coma" }), /cierre "coma" no existe/);
  assert.throws(() => lista({ puntos: ["a"], marca: "si" }), /marca "si" no existe/);
  assert.throws(() => lista({ puntos: [{ texto: "a", marca: "si" }] }), /puntos\[0\]\.marca "si" no existe/);
  assert.throws(() => lista({ puntos: [{ texto: "a", marcada: "true" }] }), /puntos\[0\]\.marcada debe ser true o false/);
  assert.throws(() => lista({ puntos: [{ texto: ["a"] }] }), /puntos\[0\]\.texto debe ser un texto/);
});

test("lista escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  const puntos = [malo, `**${malo}**`, `[${malo}](https://a.es)`, `||${malo}||`, { texto: malo, marcada: true }];
  for (const forma of FORMAS_LISTA) {
    const html = lista({ puntos, forma, marca: "check" });
    assert.doesNotMatch(html, /<script/, forma);
    assert.equal(html.split("&lt;script&gt;").length - 1, forma === "casillas" ? 6 : 5, forma);
  }
});

test("en las listas numeradas, el tipo y el cierre se eligen por separado", () => {
  const clases = (datos) => lista({ puntos: ["a", "b", "c"], ...datos }).match(/^<(\w+) class="([^"]+)" role="list"( style="[^"]*")?>/).slice(1);
  assert.deepEqual(clases({ forma: "numeros" }), ["ol", "rt-lista rt-lista--numeros", undefined]);
  assert.equal(lista({ puntos: ["a"], forma: "numeros", cierre: "punto" }), lista({ puntos: ["a"], forma: "numeros" }));
  const casos = {
    romanos: ["punto", "parentesis"], letras: ["parentesis", "punto"], numeros: [null, "parentesis"],
  };
  for (const [forma, [porDefecto, otro]] of Object.entries(casos)) {
    if (porDefecto) assert.equal(clases({ forma })[1], `rt-lista rt-lista--${forma} rt-lista--contada rt-lista--${porDefecto}`);
    assert.equal(clases({ forma, cierre: otro })[1], `rt-lista rt-lista--${forma} rt-lista--contada rt-lista--${otro}`);
  }
  assert.equal(clases({ forma: "circulos", cierre: "punto" })[1], "rt-lista rt-lista--circulos rt-lista--contada");
});

test("una lista numerada reserva sitio para su número más ancho", () => {
  const ancho = (forma, n) => Number(lista({ forma, cierre: "parentesis", puntos: Array(n).fill("a") }).match(/--rt-cifras:([\d.]+)/)[1]);
  assert.deepEqual([9, 10, 100].map((n) => ancho("numeros", n)), [1, 2, 3]);
  assert.ok(ancho("romanos", 8) > ancho("romanos", 5));
  assert.equal(ancho("romanos", 9), ancho("romanos", 8), "VIII es más ancho que IX");
  assert.ok(ancho("letras", 27) > ancho("letras", 26));
});

test("cada punto elige su check o su equis, y un lector de pantalla los distingue", () => {
  const html = lista({ forma: "check", puntos: ["a", { texto: "b", marca: "equis" }] });
  assert.deepEqual(html.match(/rt-lista__marca--\w+" role="img" aria-label="[^"]+"/g), [
    'rt-lista__marca--check" role="img" aria-label="Sí"',
    'rt-lista__marca--equis" role="img" aria-label="No"',
  ]);
  assert.doesNotMatch(lista({ forma: "estrellas", puntos: ["a"] }), /role="img"/, "las estrellas son un adorno");
});

test("las casillas solo se pueden pulsar si se dice con qué se marcan", () => {
  assert.doesNotMatch(lista({ forma: "casillas", puntos: ["a"] }), /<input/);
  assert.doesNotMatch(lista({ forma: "check", marca: "check", puntos: ["a"] }), /<input/);
  assert.equal(
    lista({ forma: "casillas", marca: "equis", puntos: [{ texto: "a", marcada: true }, "b"] }),
    '<ul class="rt-lista rt-lista--casillas rt-lista--pulsable" role="list">' +
      '<li class="rt-lista__punto"><label class="rt-casilla"><input class="rt-casilla__cuadro rt-casilla__cuadro--equis" type="checkbox" checked>' +
      '<span class="rt-casilla__texto">a</span></label></li>' +
      '<li class="rt-lista__punto"><label class="rt-casilla"><input class="rt-casilla__cuadro rt-casilla__cuadro--equis" type="checkbox">' +
      '<span class="rt-casilla__texto">b</span></label></li></ul>'
  );
  assert.match(lista({ forma: "casillas", puntos: [{ texto: "a", marcada: true }] }), /cuadro--check" type="checkbox" checked/);
  assert.match(lista({ forma: "casillas", marca: "check", puntos: [{ texto: "a", marca: "equis" }] }), /cuadro--equis/);
});

test("pulsar un secreto o un enlace no marca su casilla: no hay una etiqueta dentro de otra", () => {
  const html = lista({ forma: "casillas", marca: "check", puntos: ["Es ||Lima|| \"hoy\"", "[Leer](https://a.es)"] });
  assert.doesNotMatch(html, /<label(?:(?!<\/label>).)*<(label|a) /);
  assert.match(html, /<label class="rt-casilla__zona"><input [^>]*aria-label="Es \(texto oculto\) &quot;hoy&quot;"><\/label>/);
  assert.match(html, /aria-label="Leer"><\/label>/);
});

test("un secreto con un salto raro tampoco se lee en voz alta", () => {
  assert.match(lista({ forma: "casillas", marca: "check", puntos: ["||a\u2028b|| c"] }), /aria-label="\(texto oculto\) c"/);
});
