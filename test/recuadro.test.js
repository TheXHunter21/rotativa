import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CIRCULOS } from "../src/medidas.js";
import { recuadro, renderizar } from "../src/rotativa.js";

test("recuadro dibuja su título y cada parte del contenido", () => {
  const html = recuadro({
    titulo: "Tal día como hoy",
    contenido: [{ titulo: "1844", texto: "Se estrena el Tenorio." }, { texto: "Sin título." }],
  });
  assert.match(html, /^<section class="rt-recuadro rt-marco"><h3 class="rt-recuadro__titulo">Tal día como hoy<\/h3>/);
  assert.match(html, /<b class="rt-recuadro__entrada">1844\.<\/b> Se estrena el Tenorio\.<\/p>/);
  assert.match(html, /<p class="rt-recuadro__texto">Sin título\.<\/p><\/section>$/);
});

test("recuadro puede ir sin marco", () => {
  const datos = { titulo: "Nota", contenido: [{ texto: "Texto." }] };
  assert.doesNotMatch(recuadro({ ...datos, marco: false }), /rt-marco/);
  assert.match(recuadro({ ...datos, marco: null }), /rt-marco/);
});

test("recuadro no duplica la puntuación del título de una parte", () => {
  const html = recuadro({ titulo: "Nota", contenido: [{ titulo: "¿Clima?", texto: "Sí." }] });
  assert.match(html, />¿Clima\?<\/b>/);
});

test("recuadro avisa si falta algo obligatorio o está mal escrito", () => {
  assert.throws(() => recuadro({ contenido: [{ texto: "A" }] }), /falta titulo/);
  for (const contenido of [undefined, null, []]) {
    assert.throws(() => recuadro({ titulo: "A", contenido }), /falta contenido/);
  }
  assert.throws(() => recuadro({ titulo: "A", contenido: [{ titulo: "B" }] }), /falta contenido\[0\]\.texto/);
  for (const contenido of ["texto", ["texto"], {}]) {
    assert.throws(() => recuadro({ titulo: "A", contenido }), /contenido debe ser una lista/);
  }
  assert.throws(() => recuadro({ titulo: "A", contenido: [{ texto: "B" }], marco: "no" }), /marco debe ser true o false/);
});

test("recuadro escapa el HTML malicioso", () => {
  const malo = "<script>alert(1)</script>";
  const html = recuadro({ titulo: malo, contenido: [{ titulo: malo, texto: malo }] });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 3);
});

const NOTA = { titulo: "Idea clave", contenido: [{ texto: "Una pila devuelve lo último que entró." }] };
const LARGA = { titulo: "Idea clave", contenido: [{ texto: "Una pila guarda datos y devuelve primero el último que entró. ".repeat(5) }] };

test("recuadro sin forma, o con la doble, se dibuja como siempre", () => {
  assert.equal(recuadro({ ...NOTA, forma: "doble" }), recuadro(NOTA));
  assert.equal(recuadro({ ...NOTA, forma: "" }), recuadro(NOTA));
  assert.doesNotMatch(recuadro(NOTA), /rt-recuadro--/);
});

test("recuadro cambia de forma, y sin marco conserva su silueta", () => {
  for (const forma of ["fino", "redondeado", "discontinuo", "sombra", "titulo", "esquinas", "cuaderno", "doblada", "circular", "parche", "recortable"]) {
    const html = recuadro({ ...NOTA, forma });
    assert.match(html, new RegExp(`rt-recuadro--forma rt-recuadro--${forma}[ "]`));
    assert.doesNotMatch(html, /sin-marco/);
    assert.match(recuadro({ ...NOTA, forma, marco: false }), new RegExp(`rt-recuadro--${forma}[ "].*rt-recuadro--sin-marco|rt-recuadro--sin-marco.*rt-recuadro--${forma}`));
  }
  assert.throws(() => recuadro({ ...NOTA, forma: "nube" }), /forma/);
});

test("el recuadro con el título en el borde usa fieldset y legend, y solo el recortable lleva tijeras", () => {
  assert.match(recuadro({ ...NOTA, forma: "titulo" }), /^<fieldset .*<legend .*Idea clave.*<\/legend>.*<\/fieldset>$/);
  assert.match(recuadro({ ...NOTA, forma: "recortable" }), /<svg/);
  assert.doesNotMatch(recuadro({ ...NOTA, forma: "recortable", marco: false }), /<svg/);
  assert.doesNotMatch(recuadro({ ...NOTA, forma: "discontinuo" }), /<svg/);
});

test("un círculo crece con su texto y, si no cabe, no lleva tamaño: sale como un recuadro redondeado", () => {
  const circulo = (datos, forma = "circular") => recuadro({ ...datos, forma }).match(/rt-recuadro--circulo-(\d)/)?.[1];
  assert.equal(circulo({ titulo: "Tres", contenido: [{ texto: "Palabras justas" }] }), "1");
  assert.equal(circulo(NOTA), "2");
  assert.equal(circulo(NOTA, "parche"), "3");
  assert.equal(circulo(LARGA), undefined);
  assert.equal(circulo(LARGA, "parche"), undefined);
  assert.equal(circulo({ titulo: "Electroencefalografista", contenido: [{ texto: "Una" }] }), undefined);
  assert.equal(circulo(NOTA, "redondeado"), undefined);
});

const circuloDe = (datos) => recuadro(datos).match(/rt-recuadro--circulo-(\d)/)?.[1];
const AGENDA = {
  titulo: "Agenda de la semana",
  contenido: [{ texto: "Lunes: club de lectura\nMiércoles: segunda ronda de ajedrez\nJueves: cine fórum\nViernes: concierto en el patio" }],
};

test("los dos círculos mayores admiten un texto de unas 20 palabras con saltos de línea", () => {
  assert.equal(circuloDe({ ...AGENDA, forma: "circular" }), "5");
  assert.equal(circuloDe({ ...AGENDA, forma: "parche" }), "6");
});

test("cada tamaño de círculo tiene su ancho y su consulta en la hoja de estilos", () => {
  const css = readFileSync(new URL("../src/rotativa.css", import.meta.url), "utf8");
  CIRCULOS.forEach((ancho, i) => {
    assert.ok(css.includes(`.rt-recuadro--circulo-${i + 1} {\n  --rt-diametro: ${ancho}em;`), `ancho ${ancho}`);
    assert.ok(css.includes(`@container (width < ${ancho}em) {\n  .rt-recuadro.rt-recuadro--circulo-${i + 1} >`), `consulta ${ancho}`);
  });
});

test("el círculo cuenta los saltos de línea del texto, pero no los del título, que no se dibujan", () => {
  const con = (texto, titulo = "Lista") => Number(circuloDe({ titulo, forma: "circular", contenido: [{ texto }] }));
  const lineas = ["A: uno", "B: dos", "C: tres", "D: seis", "E: diez", "F: once"];
  assert.ok(con(lineas.join("\n")) > con(lineas.join(" ")));
  assert.equal(con(lineas.join("\r\n")), con(lineas.join("\n")));
  assert.ok(con("Uno\n\n\n\nDos") > con("Uno\nDos"));
  assert.equal(con("Uno", "Mi\nlista"), con("Uno", "Mi lista"));
  assert.equal(circuloDe({ titulo: "Lista", forma: "circular", contenido: [{ texto: "uno\n".repeat(20) + "dos" }] }), undefined);
});

test("una letra ancha, en negrita o con la línea gruesa necesita un círculo mayor", () => {
  const con = (estilo, forma = "circular") =>
    Number(
      renderizar({ version: 1, plantilla: "secciones", secciones: [{ id: "s", columnas: [12], contenido: [[{ id: "b", tipo: "recuadro", datos: { ...NOTA, forma }, estilo }]] }] })
        .match(/rt-recuadro--circulo-(\d)/)?.[1] ?? Infinity
    );
  assert.equal(con({}), 2);
  assert.ok(con({ fuente: "press-start" }) > con({ fuente: "jetbrains-mono" }));
  assert.ok(con({ fuente: "jetbrains-mono" }) > con({}));
  assert.ok(con({ grosor: 12 }, "parche") > con({}, "parche"));
  // Un aspecto mal escrito no cambia nada.
  for (const aspecto of [null, "x", [], { letra: "2", tamano: null, grosor: -1 }]) assert.equal(circuloDe({ ...NOTA, forma: "circular", aspecto }), "2");
});
