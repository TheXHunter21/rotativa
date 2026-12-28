import { test } from "node:test";
import assert from "node:assert/strict";
import { foto } from "../src/rotativa.js";

test("foto dibuja la imagen con su texto alternativo, pie y crédito", () => {
  assert.equal(
    foto({ imagen: "fotos/puente.jpg", alternativo: "Un puente", pie: "El río, crecido", credito: "Foto: Ana Ruiz" }),
    '<figure class="rt-foto"><img class="rt-foto__imagen" src="fotos/puente.jpg" alt="Un puente">' +
      '<figcaption class="rt-foto__pie">El río, crecido. Foto: Ana Ruiz</figcaption></figure>'
  );
});

test("foto no duplica el punto entre el pie y el crédito", () => {
  assert.match(foto({ alternativo: "A", pie: "¿Un río?", credito: "Ana" }), />¿Un río\? Ana</);
  assert.match(foto({ alternativo: "A", pie: "Un río.", credito: "Ana" }), />Un río\. Ana</);
});

test("foto sin imagen dibuja un hueco con la descripción", () => {
  const hueco = foto({ alternativo: "Un puente" });
  assert.match(hueco, /rt-foto__hueco.*Imagen pendiente.*Un puente/);
  assert.doesNotMatch(hueco, /<img|figcaption|undefined/);
  assert.equal(foto({ imagen: "", alternativo: "Un puente", pie: "", credito: null }), hueco);
});

test("foto exige el texto alternativo", () => {
  assert.throws(() => foto({ imagen: "a.jpg" }), { message: "foto: falta alternativo, que es obligatorio." });
});

test("foto admite direcciones web, rutas e imágenes incrustadas", () => {
  const validas = [
    "https://ejemplo.es/a.jpg",
    "http://ejemplo.es/a.jpg",
    "/fotos/a.jpg",
    "../fotos/mi foto.svg",
    "data:image/png;base64,iVBORw0KGgo=",
  ];
  for (const imagen of validas) {
    assert.ok(foto({ imagen, alternativo: "A" }).includes(`src="${imagen}"`), imagen);
  }
  assert.match(foto({ imagen: "https://ejemplo.es/a?x=1&y=2", alternativo: "A" }), /src="[^"]*\?x=1&amp;y=2"/);
});

test("foto rechaza direcciones peligrosas", () => {
  const malas = [
    "javascript:alert(1)",
    "  JavaScript:alert(1)",
    "java\nscript:alert(1)",
    "java\tscript:alert(1)",
    "\u0001javascript:alert(1)",
    "vbscript:x",
    "file:///C:/foto.jpg",
    "data:text/html;base64,PHNjcmlwdD4=",
    "data:image/svg+xml;base64,PHN2Zz4=",
    'data:image/png;base64,AAAA" onerror="alert(1)',
  ];
  for (const imagen of malas) {
    assert.throws(() => foto({ imagen, alternativo: "A" }), /imagen ".*no es una dirección admitida/s, imagen);
  }
});

test("foto escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  for (const imagen of ["", `a.jpg${malo}`]) {
    const html = foto({ imagen, alternativo: malo, pie: malo, credito: malo });
    assert.doesNotMatch(html, /<script|=""/);
  }
});
