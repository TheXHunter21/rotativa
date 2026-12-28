import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorRotativa, cabecera } from "../src/rotativa.js";

test("cabecera dibuja todos sus datos", () => {
  const html = cabecera({
    nombre: "La Gaceta",
    lema: "Todo lo que cabe en un folio",
    aviso: "Soleado",
    edicion: "Año I, número 0",
    lugar: "Madrid",
    fecha: "2026-11-01",
    resumen: "17 noticias",
  });
  assert.match(html, /<h1 class="rt-cabecera__nombre">La Gaceta<\/h1>/);
  assert.match(html, /oreja">Todo lo que cabe en un folio<\/p><h1/);
  assert.match(html, /<\/h1><p class="rt-cabecera__oreja">Soleado</);
  assert.match(
    html,
    /<span>Año I, número 0<\/span><span>Madrid, <time datetime="2026-11-01">domingo 1 de noviembre de 2026<\/time><\/span><span>17 noticias<\/span>/
  );
});

test("cabecera solo con nombre no deja huecos", () => {
  const minima = cabecera({ nombre: "La Gaceta" });
  assert.doesNotMatch(minima, /oreja|datos|undefined|null/);
  const vacios = { lema: "", aviso: null, edicion: "  ", lugar: undefined, fecha: "", resumen: "" };
  assert.equal(cabecera({ nombre: "La Gaceta", ...vacios }), minima);
});

test("cabecera avisa si falta el nombre", () => {
  for (const datos of [{}, { nombre: "" }, { nombre: "   " }, { nombre: null }]) {
    assert.throws(() => cabecera(datos), { message: "cabecera: falta nombre, que es obligatorio." });
  }
  assert.throws(() => cabecera(), /los datos deben ir en un objeto/);
});

test("cabecera escapa el HTML malicioso de todos los textos", () => {
  const malo = `<img src=x onerror="alert('XSS')">&`;
  const seguro = "&lt;img src=x onerror=&quot;alert(&#39;XSS&#39;)&quot;&gt;&amp;";
  const campos = ["nombre", "lema", "aviso", "edicion", "lugar", "resumen"];
  const html = cabecera(Object.fromEntries(campos.map((campo) => [campo, malo])));
  assert.doesNotMatch(html, /<img/);
  assert.equal(html.split(seguro).length - 1, campos.length);
  assert.throws(() => cabecera({ nombre: "A", fecha: malo }), ErrorRotativa);
});

test("cabecera escribe la fecha en español, con mayúscula si va sola", () => {
  const fecha = (valor) => cabecera({ nombre: "A", fecha: valor }).match(/<time[^>]*>(.*)<\/time>/)[1];
  assert.equal(fecha("2026-12-26"), "Sábado 26 de diciembre de 2026");
  assert.equal(fecha("2024-02-29"), "Jueves 29 de febrero de 2024");
  assert.equal(fecha("1755-11-01"), "Sábado 1 de noviembre de 1755");
});

test("cabecera rechaza fechas que no existen o con otro formato", () => {
  for (const fecha of ["2026-02-30", "2026-13-01", "26/12/2026", "hoy", 2026]) {
    assert.throws(() => cabecera({ nombre: "A", fecha }), /no es una fecha válida. Usa el formato AAAA-MM-DD/);
  }
});

test("cabecera rechaza un campo que no es texto", () => {
  assert.throws(() => cabecera({ nombre: { es: "A" } }), { message: "cabecera: nombre debe ser un texto." });
});
