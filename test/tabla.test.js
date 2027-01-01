import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tabla } from "../src/rotativa.js";

test("tabla dibuja su título, la cabecera y el nombre de cada fila", () => {
  assert.equal(
    tabla({ titulo: "T", filas: [["Mes", "Total"], ["Mayo", "**12**"]], nota: "N" }),
    '<div class="rt-tabla" style="--rt-total:12"><div class="rt-caja"><table class="rt-tabla__tabla">' +
      '<caption class="rt-tabla__titulo"><span>T</span></caption>' +
      '<thead><tr><th scope="col" style="--rt-letras:5.5">Mes</th><th scope="col" style="--rt-letras:6.5">Total</th></tr></thead>' +
      '<tbody><tr><th scope="row">Mayo</th><td><strong>12</strong></td></tr></tbody></table></div>' +
      '<p class="rt-tabla__nota">N</p></div>'
  );
});

test("tabla completa las filas cortas, y una celda vacía no es cabecera", () => {
  const html = tabla({ filas: [["", "A"], ["x"], [], ["", "y", 3]] });
  assert.match(html, /<thead><tr><td style="[^"]*"><\/td><th scope="col" style="[^"]*">A<\/th><td style="[^"]*"><\/td><\/tr>/);
  assert.match(html, /<tr><th scope="row">x<\/th><td><\/td><td><\/td><\/tr><tr><td><\/td><td><\/td><td><\/td><\/tr>/);
  assert.match(html, /<td>y<\/td><td>3<\/td>/);
});

test("tabla con opcionales vacíos es igual que sin ellos, y puede tener solo cabecera", () => {
  const solo = tabla({ filas: [["A"]] });
  assert.doesNotMatch(solo, /caption|tbody|nota|undefined/);
  assert.equal(tabla({ filas: [["A"]], titulo: "", nota: null }), solo);
});

test("una tabla ancha se puede desplazar con el teclado y tiene nombre", () => {
  const filas = [Array(8).fill("Frecuencia")];
  assert.match(tabla({ filas, titulo: "Datos" }), /class="rt-caja" tabindex="0" role="region" aria-label="Datos"/);
  assert.match(tabla({ filas }), /aria-label="Tabla"/);
  assert.match(tabla({ filas: [["x".repeat(200)]] }), /<th scope="col" class="rt-tabla__larga" style="--rt-letras:21.5">/);
});

test("una columna con un secreto reserva sitio para escribirlo en papel", () => {
  assert.match(tabla({ filas: [["A", "B"], ["a", "||b||"]] }), /--rt-letras:2\.5">A<.*--rt-letras:13\.5">B</);
});

test("tabla avisa de lo que está mal", () => {
  for (const filas of [undefined, "", [], [[]], [["", null]]]) assert.throws(() => tabla({ filas }), /tabla: falta filas/);
  for (const filas of ["A", ["A"], [["A"], null], {}]) assert.throws(() => tabla({ filas }), /filas debe ser una lista de listas/);
  assert.throws(() => tabla({ filas: [["A", {}]] }), /filas\[0\]\[1\] debe ser un texto/);
  assert.throws(() => tabla({ filas: [Array(21).fill("A")] }), /como mucho 20 columnas/);
});

test("tabla escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  const html = tabla({ titulo: malo, nota: malo, filas: [[malo, `**${malo}**`], [malo, `[${malo}](javascript:alert(1))`]] });
  assert.doesNotMatch(html, /<script|href=|=""/);
});

test("cabeceras decide qué celdas son th", () => {
  const con = (cabeceras) => tabla({ filas: [["A", "B"], ["1", "2"]], cabeceras }).replace(/ style="[^"]*"/g, "");
  assert.equal(con("ambas"), con(undefined));
  assert.match(con("ambas"), /<thead><tr><th scope="col">A<\/th><th scope="col">B<.*<th scope="row">1<\/th><td>2</);
  assert.match(con("fila"), /<thead><tr><th scope="col">A<\/th><th scope="col">B<.*<tbody><tr><td>1<\/td><td>2</);
  assert.match(con("columna"), /<tbody><tr><th scope="row">A<\/th><td>B<\/td><\/tr><tr><th scope="row">1<\/th><td>2</);
  assert.match(con("ninguna"), /<tbody><tr><td>A<\/td><td>B<\/td><\/tr><tr><td>1<\/td>/);
  for (const cabeceras of ["columna", "ninguna"]) assert.doesNotMatch(con(cabeceras), /<thead|scope="col"/);
  assert.throws(() => con("todas"), /cabeceras/);
});

test("sin cabecera, los anchos van en la primera fila", () => {
  assert.match(tabla({ filas: [["A", "B"], ["1", "2"]], cabeceras: "ninguna" }), /<tbody><tr><td style="--rt-letras:2\.5">A<\/td>.*<tr><td>1</);
});

test("un salto de línea dentro de una celda se respeta", () => {
  assert.match(tabla({ filas: [["A"], ["uno\ndos"]] }), /<th scope="row">uno<br>dos<\/th>/);
});

test("la sombra de una tabla que se desplaza va encima, a los dos lados, y no sale en papel", () => {
  const css = readFileSync(new URL("../src/rotativa.css", import.meta.url), "utf8");
  const inicio = css.indexOf("@supports (animation-timeline: scroll())");
  const regla = css.slice(inicio, css.indexOf("\n}\n", inicio));
  assert.match(regla, /^@supports [^{]+\{\s+@media screen \{/);
  assert.doesNotMatch(regla, /@media (?!screen)/);
  // Sin desplazamiento, la animación no actúa y queda esta opacidad.
  assert.match(regla, /opacity: 0;\s+pointer-events: none;/);
  for (const lado of ["before", "after"]) assert.match(regla, new RegExp(`::${lado} \\{\\s+(left|right): 0;[^}]+var\\(--rt-tinta\\)`));
  assert.equal(css.split(".rt-tabla > .rt-caja::after").length - 1, 2);
});
