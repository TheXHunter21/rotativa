import { test } from "node:test";
import assert from "node:assert/strict";
import { referencias } from "../src/rotativa.js";

const obras = (html) => [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, obra]) => obra);
const orden = (...autores) =>
  obras(referencias({ lista: autores.map((autor) => ({ autor, titulo: "T" })) })).map((obra) => obra.replace(/\.? <em>.*/, ""));

test("referencias escribe cada obra completa", () => {
  assert.equal(
    referencias({
      titulo: "Bibliografía",
      lista: [{ autor: "Galilei, G.", anio: 1638, titulo: "Discorsi", editorial: "Elsevier", enlace: "https://a.es/?x=1&y=2" }],
    }),
    '<section class="rt-referencias"><h3 class="rt-referencias__titulo">Bibliografía</h3><ul class="rt-referencias__lista" role="list">' +
      '<li class="rt-referencias__obra">Galilei, G. (1638). <em>Discorsi</em>. Elsevier. ' +
      '<a class="rt-enlace" href="https://a.es/?x=1&amp;y=2">https://a.es/?x=1&amp;y=2</a></li></ul></section>'
  );
});

test("referencias no deja huecos ni puntos dobles si falta algo", () => {
  const una = (obra) => obras(referencias({ lista: [obra] }))[0];
  assert.equal(una({ titulo: "T" }), "<em>T</em>.");
  assert.equal(una({ titulo: "T", anio: "1999", autor: "", editorial: null, enlace: "" }), "<em>T</em> (1999).");
  assert.equal(una({ titulo: "¿Qué es?", autor: "Ruiz, A." }), "Ruiz, A. <em>¿Qué es?</em>");
  assert.equal(una({ titulo: "T", autor: "Ruiz", editorial: "Ed. S.A." }), "Ruiz. <em>T</em>. Ed. S.A.");
});

test("referencias ordena por autor sin que estorben tildes, eñes ni mayúsculas", () => {
  assert.deepEqual(orden("Zamora", "Ñíguez", "Núñez", "Álvarez", "nadal", "Ochoa", "Alba"), ["Alba", "Álvarez", "nadal", "Núñez", "Ñíguez", "Ochoa", "Zamora"]);
  assert.deepEqual(orden("García López, B", "García, Z", "[Apellido, N.]", "Zeta"), ["García López, B", "García, Z", "Zeta", "[Apellido, N.]"]);
  assert.deepEqual(orden("n\u0303u", "nz", "o"), ["nz", "n\u0303u", "o"]);
});

test("con el mismo autor decide el año, y sin autor, el título", () => {
  const lista = [{ autor: "B", anio: 2001, titulo: "X" }, { titulo: "Carta" }, { autor: "B", anio: "1999", titulo: "Y" }, { autor: "B", anio: 1999, titulo: "A" }];
  assert.deepEqual(obras(referencias({ lista })), ["B (1999). <em>A</em>.", "B (1999). <em>Y</em>.", "B (2001). <em>X</em>.", "<em>Carta</em>."]);
});

test("referencias avisa de lo que está mal", () => {
  for (const lista of [undefined, "", []]) assert.throws(() => referencias({ lista }), /referencias: falta lista/);
  for (const lista of ["A", [null], ["A"]]) assert.throws(() => referencias({ lista }), /lista debe ser una lista/);
  assert.throws(() => referencias({ lista: [{ autor: "A" }] }), /falta lista\[0\]\.titulo/);
  for (const enlace of ["javascript:alert(1)", "www.a.es", "java\nscript:alert(1)", "data:text/html,x"]) {
    assert.throws(() => referencias({ lista: [{ titulo: "T", enlace }] }), /enlace ".*no es una dirección admitida/s, enlace);
  }
});

test("cada obra puede llevar un icono, y las que no lo llevan le dejan el hueco", () => {
  const html = referencias({ lista: [{ titulo: "A", icono: "libro" }, { titulo: "B", icono: "mundo", colorIcono: "#0b6646" }, { titulo: "C" }] });
  const [gris, verde, sin] = obras(html);
  assert.match(html, /rt-referencias__lista--iconos/);
  assert.match(gris, /^<span class="rt-referencias__icono"><svg [^>]*aria-hidden="true"/);
  assert.doesNotMatch(gris, /style=/);
  assert.match(verde, /style="--rt-color-icono:#0b6646"/);
  assert.doesNotMatch(sin, /<svg/);
  assert.doesNotMatch(referencias({ lista: [{ titulo: "A", icono: "", colorIcono: "#0b6646" }] }), /svg|iconos|style/);
  assert.throws(() => referencias({ lista: [{ titulo: "A", icono: "cohete" }] }), /lista\[0\]\.icono "cohete" no existe/);
  assert.throws(() => referencias({ lista: [{ titulo: "A", icono: "libro", colorIcono: '"><script>' }] }), /colorIcono .* no es un color admitido/);
});

test("referencias escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  const html = referencias({ titulo: malo, lista: [{ autor: malo, anio: malo, titulo: malo, editorial: malo, enlace: `https://a.es/${malo}` }] });
  assert.doesNotMatch(html, /<script|=""/);
});
