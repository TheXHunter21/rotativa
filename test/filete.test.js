import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorRotativa, filete } from "../src/rotativa.js";

test("filete dibuja cada tipo con su clase", () => {
  for (const tipo of ["fino", "grueso", "doble", "corto"]) {
    assert.equal(filete({ tipo }), `<div class="rt-filete rt-filete--${tipo}" aria-hidden="true"></div>`);
  }
});

test("filete adorno incluye el dibujo", () => {
  assert.match(filete({ tipo: "adorno" }), /rt-filete--adorno" aria-hidden="true"><svg /);
});

test("filete sin tipo, o con el tipo vacío, es fino", () => {
  const fino = filete({ tipo: "fino" });
  for (const html of [filete(), filete({}), filete({ tipo: "" }), filete({ tipo: null })]) {
    assert.equal(html, fino);
  }
});

test("filete rechaza un tipo desconocido y dice cuáles existen", () => {
  assert.throws(() => filete({ tipo: "gordo" }), {
    name: "ErrorRotativa",
    message: 'filete: tipo "gordo" no existe. Usa uno de estos: fino, grueso, doble, corto, adorno.',
  });
});

test("filete no deja pasar HTML malicioso en el tipo", () => {
  assert.throws(() => filete({ tipo: '"><script>alert(1)</script>' }), ErrorRotativa);
  assert.throws(() => filete({ tipo: ["fino"] }), ErrorRotativa);
});

test("filete avisa si no recibe un objeto", () => {
  for (const datos of ["doble", null, ["doble"]]) {
    assert.throws(() => filete(datos), /filete: los datos deben ir en un objeto/);
  }
});

test("filete admite un grosor de 1 a 12", () => {
  assert.equal(
    filete({ grosor: 8 }),
    '<div class="rt-filete rt-filete--fino rt-filete--grosor" style="--rt-grosor:8" aria-hidden="true"></div>'
  );
  assert.equal(filete({ grosor: "" }), filete());
  for (const grosor of [0, 13, "8", "8px;color:red", NaN]) {
    assert.throws(() => filete({ grosor }), /grosor debe ser un número de 1 a 12/, String(grosor));
  }
});

test("filete admite en forma las cinco de tipo, con el mismo HTML, y forma manda", () => {
  for (const tipo of ["fino", "grueso", "doble", "corto", "adorno"]) assert.equal(filete({ forma: tipo }), filete({ tipo }));
  assert.equal(filete({ forma: "doble", tipo: "adorno" }), filete({ tipo: "doble" }));
  assert.throws(() => filete({ tipo: "onda" }), /tipo "onda" no existe/);
});

test("filete dibuja las formas continuas con el grosor elegido", () => {
  for (const forma of ["puntos", "guiones", "onda", "zigzag", "triple", "asteriscos"]) {
    assert.match(filete({ forma }), new RegExp(`^<div class="rt-filete rt-filete--${forma}" aria-hidden="true"><svg class="rt-filete__trazo" height="[\\d.]+"`));
    assert.match(filete({ forma, grosor: 7 }), /stroke-width="7"/, forma);
    assert.doesNotMatch(filete({ forma, grosor: 1 }), /NaN|undefined/, forma);
  }
  assert.match(filete({ forma: "suave", grosor: 6 }), /rt-filete--suave rt-filete--grosor" style="--rt-grosor:6"/);
  assert.match(filete({ forma: "recortable" }), /<svg class="rt-icono"/);
});

test("filete con texto dentro no se oculta a los lectores de pantalla, y sin él es una línea", () => {
  assert.equal(
    filete({ forma: "texto", texto: "Parte II" }),
    '<div class="rt-filete rt-filete--texto"><span class="rt-filete__texto">Parte II</span></div>'
  );
  for (const texto of [undefined, null, "", "  "]) assert.equal(filete({ forma: "texto", texto }), filete());
  assert.equal(filete({ texto: "Parte II" }), filete());
});

test("filete con icono elige el icono y la línea", () => {
  const html = filete({ forma: "icono", icono: "atomo", linea: "doble" });
  assert.match(html, /^<div class="rt-filete rt-filete--icono rt-filete--linea-doble" aria-hidden="true"><svg class="rt-icono"/);
  assert.equal(filete({ forma: "icono" }), filete({ forma: "icono", icono: "estrella", linea: "sencilla" }));
  assert.throws(() => filete({ forma: "icono", icono: "átomo" }), /icono "átomo" no existe. Usa uno de estos: estrella, atomo/);
  assert.throws(() => filete({ forma: "icono", linea: "fina" }), /linea "fina" no existe/);
});

test("filete escapa el texto y no deja pasar HTML en sus opciones", () => {
  const malo = '"><script>alert(1)</script>';
  assert.doesNotMatch(filete({ forma: "texto", texto: malo }), /<script/);
  for (const campo of ["forma", "icono", "linea"]) assert.throws(() => filete({ [campo]: malo }), ErrorRotativa);
  assert.throws(() => filete({ forma: "icono", icono: "constructor" }), ErrorRotativa);
});
