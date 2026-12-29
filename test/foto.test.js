import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("foto sin descripción se dibuja con alt vacío y, sin imagen, solo dice que está pendiente", () => {
  const sinDescripcion = '<figure class="rt-foto"><img class="rt-foto__imagen" src="a.jpg" alt=""></figure>';
  const pendiente =
    '<figure class="rt-foto"><div class="rt-foto__hueco"><span class="rt-foto__aviso">Imagen pendiente</span></div></figure>';
  for (const alternativo of [undefined, null, "", " "]) {
    assert.equal(foto({ imagen: "a.jpg", alternativo }), sinDescripcion);
    assert.equal(foto({ alternativo }), pendiente);
  }
  assert.throws(() => foto({ alternativo: ["A"] }), /foto: alternativo debe ser un texto/);
});

test("foto se coloca a un lado solo si tiene ancho y no va rodeada", () => {
  const con = (datos) => foto({ alternativo: "A", ...datos });
  assert.match(con({ ancho: 60, posicion: "izquierda" }), /^<figure class="rt-foto rt-foto--ancho rt-foto--pegada-izquierda" style="--rt-ancho:60%">/);
  assert.match(con({ ancho: 60, posicion: "derecha" }), /rt-foto--pegada-derecha"/);
  for (const posicion of ["centro", "", null, undefined]) assert.equal(con({ ancho: 60, posicion }), con({ ancho: 60 }));
  assert.equal(con({ posicion: "derecha" }), con({}));
  const rodeada = { ancho: 60, rodeada: "izquierda" };
  assert.equal(con({ ...rodeada, posicion: "derecha" }), con(rodeada));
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

test("foto admite ancho, recorte, encuadre y lado", () => {
  const medidas = { ancho: 42, recorte: "16:9", encuadre: [50, 12.5], rodeada: "izquierda" };
  assert.match(
    foto({ alternativo: "A", ...medidas }),
    /^<figure class="rt-foto rt-foto--ancho rt-foto--recorte rt-foto--izquierda" style="--rt-ancho:42%;--rt-recorte:16 \/ 9;--rt-encuadre:50% 12.5%">/
  );
  const vacias = { ancho: "", recorte: null, encuadre: "", rodeada: undefined };
  assert.equal(foto({ alternativo: "A", ...vacias }), foto({ alternativo: "A" }));
});

test("foto rechaza unas medidas que no valen", () => {
  const malo = '50%"><script>alert(1)</script>';
  const casos = [
    [{ ancho: 10 }, /ancho debe ser un número de 20 a 100/], [{ ancho: malo }, /ancho/], [{ recorte: "2:1" }, /recorte "2:1" no existe/],
    [{ recorte: malo }, /recorte/], [{ rodeada: malo }, /rodeada/], [{ rodeada: "centro" }, /Usa uno de estos: izquierda, derecha/],
    [{ posicion: "justificado" }, /posicion "justificado" no existe\. Usa uno de estos: izquierda, centro, derecha/], [{ posicion: malo }, /posicion/],
    ...[[50], [50, 101], [malo, malo], [NaN, 0], "50 50", { 0: 1, 1: 2, length: 2 }].map((encuadre) => [{ encuadre }, /encuadre debe ser/]),
  ];
  for (const [medidas, mensaje] of casos) assert.throws(() => foto({ alternativo: "A", ...medidas }), mensaje);
});

test("una foto rodeada ocupa toda la columna en móvil y su ancho en escritorio y al imprimir", () => {
  const css = readFileSync(new URL("../src/rotativa.css", import.meta.url), "utf8");
  const selector = "\\.rt-foto--izquierda,\\s+\\.rt-foto--derecha \\{[^}]*";
  const enMovil = css.search(new RegExp(`^${selector}\\bwidth: auto;`, "m"));
  const conSitio = css.search(new RegExp(`@media print, \\(min-width: 901px\\) \\{\\s+${selector}\\bwidth: var\\(--rt-ancho, 50%\\);`));
  // Las tres reglas pesan lo mismo, así que manda la última que se aplique.
  const conAncho = css.indexOf(".rt-foto--ancho {");
  assert.ok(conAncho !== -1 && conAncho < enMovil && enMovil < conSitio);
});
