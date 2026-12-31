import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMAS_CITA } from "../src/componentes.js";
import { articulo, cita, codigo, renderizar } from "../src/rotativa.js";

test("cita dibuja el texto y su autor", () => {
  assert.equal(
    cita({ texto: "Un gran salto", autor: "Neil Armstrong" }),
    '<figure class="rt-cita"><blockquote class="rt-cita__texto">«Un gran salto»</blockquote>' +
      '<figcaption class="rt-cita__autor">Neil Armstrong</figcaption></figure>'
  );
});

test("cita sin autor no deja huecos", () => {
  const minima = cita({ texto: "Un gran salto" });
  assert.doesNotMatch(minima, /figcaption|undefined/);
  for (const autor of ["", "  ", null]) {
    assert.equal(cita({ texto: "Un gran salto", autor }), minima);
    assert.equal(cita({ texto: "Un gran salto", forma: autor, comillas: autor, imagen: autor, alternativo: autor }), minima);
  }
});

test("cita avisa si falta el texto", () => {
  assert.throws(() => cita({ autor: "Neil Armstrong" }), { message: "cita: falta texto, que es obligatorio." });
  assert.throws(() => cita({ texto: "T", forma: "comillas" }), /forma "comillas" no existe/);
  assert.throws(() => cita({ texto: "T", comillas: "false" }), /comillas debe ser true o false/);
  assert.throws(() => cita({ texto: "T", imagen: "javascript:alert(1)" }), /imagen/);
});

test("cita escapa el HTML malicioso", () => {
  const malo = "</blockquote><script>alert(1)</script>";
  for (const forma of FORMAS_CITA) {
    const html = cita({ texto: malo, autor: malo, forma, imagen: "img/a.svg", alternativo: malo });
    assert.doesNotMatch(html, /<script/, forma);
    assert.equal(html.split("&lt;script&gt;").length - 1, forma.startsWith("globo") ? 3 : 2, forma);
  }
});

const escrito = (texto, mas) => cita({ texto, ...mas }).match(/<blockquote class="rt-cita__texto">(.*?)<\/blockquote>/)[1]
  .replaceAll("&quot;", '"').replaceAll("&#39;", "'");

test("las comillas se añaden solo si el texto no las trae", () => {
  for (const texto of ["«Hola»", "“Hola”", "„Hallo“", "‘Hola’", '"Hola"', "'Hola'", "«Hola».", "«Hola…»", "«Dijo «hola» y se fue»", '"Dijo "hola" y se fue"']) {
    assert.equal(escrito(texto), texto, texto);
  }
  const casos = {
    "Hola": "«Hola»",
    "Dijo «hola» y se fue": "«Dijo «hola» y se fue»",
    "«Sí» y «no»": "««Sí» y «no»»",
    '"Sí" y "no"': '«"Sí" y "no"»',
    "«Hola": "«Hola»",
    "Hola»": "«Hola»",
    "“Hola": "“Hola”",
    "»": "«»",
  };
  for (const [texto, bien] of Object.entries(casos)) assert.equal(escrito(texto), bien, texto);
});

test("con comillas: false no se añaden, y las que trae el texto se respetan", () => {
  assert.equal(escrito("Hola", { comillas: false }), "Hola");
  assert.equal(escrito("«Hola»", { comillas: false }), "«Hola»");
  assert.doesNotMatch(cita({ texto: "Hola", forma: "comillas-grandes", comillas: false }), /<svg/);
});

test("las comillas grandes sustituyen a las del texto", () => {
  for (const texto of ["Hola", "«Hola»", '"Hola"']) {
    const html = cita({ texto, forma: "comillas-grandes" });
    assert.match(html, /^<figure class="rt-cita rt-cita--comillas-grandes"><svg class="rt-cita__comillas"[^>]*aria-hidden="true">/);
    assert.match(html, /<blockquote class="rt-cita__texto">Hola<\/blockquote>/, texto);
  }
});

test("con el texto centrado o a la derecha, las comillas grandes van encima", () => {
  const dibujar = (forma, alineacion) =>
    renderizar({
      version: 1,
      plantilla: "secciones",
      cabecera: { nombre: "Prueba" },
      secciones: [{ id: "s1", columnas: [12], contenido: [[{ id: "e1", tipo: "cita", datos: { texto: "Hola", forma }, estilo: { alineacion } }]] }],
    });
  assert.match(dibujar("comillas-grandes", "centro"), /--rt-comillas-posicion: ?static/);
  assert.match(dibujar("comillas-grandes", "derecha"), /--rt-comillas-hueco: ?0/);
  assert.doesNotMatch(dibujar("comillas-grandes", "izquierda"), /--rt-comillas/);
  assert.doesNotMatch(dibujar("lineas", "centro"), /--rt-comillas/);
  const enArticulo = renderizar({
    version: 1,
    plantilla: "secciones",
    cabecera: { nombre: "Prueba" },
    secciones: [{ id: "s1", columnas: [12], contenido: [[{ id: "e1", tipo: "articulo", datos: { parrafos: ["Hola"], cita: { texto: "Hola", forma: "comillas-grandes" } }, estilo: { alineacion: "centro", cursiva: false } }]] }],
  });
  assert.match(enArticulo, /--rt-comillas-posicion: ?static/);
  assert.match(enArticulo, /--rt-cita-inclinacion: ?normal/);
});

test("el globo lleva la imagen delante, y sin ella pone el nombre debajo", () => {
  const datos = { texto: "Hola", autor: "Una estudiante", forma: "globo" };
  assert.equal(
    cita({ ...datos, imagen: "img/a.svg", alternativo: "Retrato" }),
    '<figure class="rt-cita rt-cita--globo"><div class="rt-cita__escena rt-cita__escena--imagen">' +
      '<img class="rt-cita__imagen" src="img/a.svg" alt="Retrato"><div class="rt-cita__globo">' +
      '<blockquote class="rt-cita__texto">«Hola»</blockquote><p class="rt-cita__autor">Una estudiante</p></div></div></figure>'
  );
  assert.equal(
    cita(datos),
    '<figure class="rt-cita rt-cita--globo"><div class="rt-cita__escena"><div class="rt-cita__globo">' +
      '<blockquote class="rt-cita__texto">«Hola»</blockquote></div></div>' +
      '<figcaption class="rt-cita__autor">Una estudiante</figcaption></figure>'
  );
  assert.doesNotMatch(cita({ texto: "Hola", imagen: "img/a.svg" }), /<img/, "la imagen es solo de los globos");
});

test("la cita de un artículo admite las mismas formas", () => {
  const datos = { texto: "Hola", forma: "lineas" };
  assert.ok(articulo({ parrafos: ["P"], cita: datos }).includes(cita(datos)));
});

test("un texto enorme lleno de puntos no bloquea la página", () => {
  const inicio = performance.now();
  cita({ texto: ".".repeat(100000) + "x" });
  codigo({ codigo: "a", lenguaje: "1".repeat(100000) + "x" });
  assert.ok(performance.now() - inicio < 1000);
});
