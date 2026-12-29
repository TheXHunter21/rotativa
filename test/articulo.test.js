import { test } from "node:test";
import assert from "node:assert/strict";
import { articulo, cita, foto, titular } from "../src/rotativa.js";

test("articulo reúne titular, foto, párrafos, cita, firma y fuentes en orden", () => {
  const datosFoto = { alternativo: "Un puente" };
  const html = articulo({
    titulo: "Título",
    subtitulos: ["Subtítulo"],
    nivel: 2,
    foto: datosFoto,
    parrafos: ["Uno.", "Dos."],
    cita: { texto: "Cita", despuesDe: 1 },
    columnas: 2,
    capital: true,
    firma: "Redacción",
    fuentes: ["EFE", "RTVE"],
  });
  assert.equal(
    html,
    '<article class="rt-articulo rt-articulo--2">' +
      titular({ titulo: "Título", subtitulos: ["Subtítulo"], nivel: 2 }) +
      foto(datosFoto) +
      '<div class="rt-articulo__cuerpo rt-articulo__cuerpo--2">' +
      '<p class="rt-articulo__parrafo rt-articulo__parrafo--capital">Uno.</p>' +
      cita({ texto: "Cita" }) +
      '<p class="rt-articulo__parrafo">Dos.</p>' +
      '<p class="rt-articulo__firma">Redacción</p></div>' +
      '<p class="rt-fuentes">Fuentes: EFE, RTVE</p></article>'
  );
});

test("articulo solo con párrafos no deja huecos", () => {
  const minimo = articulo({ parrafos: ["Uno."] });
  assert.equal(
    minimo,
    '<article class="rt-articulo rt-articulo--1"><div class="rt-articulo__cuerpo rt-articulo__cuerpo--1">' +
      '<p class="rt-articulo__parrafo">Uno.</p></div></article>'
  );
  const vacios = { titulo: "", subtitulos: [], foto: null, cita: null, columnas: "", capital: null, firma: "", fuentes: [""] };
  assert.equal(articulo({ parrafos: ["", "Uno.", null], ...vacios }), minimo);
});

test("articulo coloca la cita a mitad del texto, o al final si no hay tantos párrafos", () => {
  const orden = (datosCita) =>
    articulo({ parrafos: ["P", "P", "P"], cita: { texto: "C", ...datosCita } })
      .match(/<(p|figure) /g)
      .map((etiqueta) => (etiqueta === "<p " ? "P" : "C"))
      .join("");
  assert.equal(orden({}), "PPCP");
  assert.equal(orden({ despuesDe: 1 }), "PCPP");
  assert.equal(orden({ despuesDe: 99 }), "PPPC");
});

test("articulo avisa si falta algo obligatorio o está mal escrito", () => {
  for (const parrafos of [undefined, [], ["", " "]]) {
    assert.throws(() => articulo({ titulo: "A", parrafos }), {
      message: "articulo: falta parrafos, que es obligatorio.",
    });
  }
  const parrafos = ["Uno."];
  assert.throws(() => articulo({ parrafos: "Uno." }), /parrafos debe ser una lista de textos/);
  assert.throws(() => articulo({ parrafos, columnas: 4 }), /columnas 4 no existe. Usa uno de estos: 1, 2, 3/);
  assert.throws(() => articulo({ parrafos, capital: "true" }), /capital debe ser true o false/);
  assert.throws(() => articulo({ parrafos, cita: { texto: "C", despuesDe: 0 } }), /cita\.despuesDe debe ser un número entero/);
  assert.throws(() => articulo({ parrafos, foto: { alternativo: ["A"] } }), /foto: alternativo debe ser un texto/);
  assert.throws(() => articulo({ parrafos, cita: "texto" }), /cita: los datos deben ir en un objeto/);
});

test("articulo escapa el HTML malicioso", () => {
  const malo = "<script>alert(1)</script>";
  const html = articulo({
    titulo: malo,
    subtitulos: [malo],
    foto: { alternativo: malo, pie: malo },
    parrafos: [malo],
    cita: { texto: malo, autor: malo },
    firma: malo,
    fuentes: [malo],
  });
  assert.doesNotMatch(html, /<script/);
  assert.equal(html.split("&lt;script&gt;").length - 1, 9);
});

test("los subtítulos se ven aunque falte el título", () => {
  const html = articulo({ subtitulos: ["Uno", "Dos"], parrafos: ["P"] });
  assert.match(html, /Uno.*Dos/);
  assert.doesNotMatch(html, /<h\d/);
});
