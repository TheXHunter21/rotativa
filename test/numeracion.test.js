// Los titulares numerados: renderizar() lleva la cuenta y le pasa a cada uno su número.

import { test } from "node:test";
import assert from "node:assert/strict";
import { renderizar, validar } from "../src/rotativa.js";

let ultimo = 0;
const titular = (nivel, titulo = "T") => ({ id: `t${ultimo++}`, tipo: "titular", datos: { titulo, forma: "numerado", ...(nivel ? { nivel } : {}) } });
const numeros = (edicion) => [...renderizar(edicion).matchAll(/rt-titular__numero">([\d.]+)</g)].map(([, numero]) => numero);
const secciones = (...contenidos) => ({
  version: 1,
  plantilla: "secciones",
  secciones: contenidos.map(({ columnas = [12], contenido }, i) => ({ id: `s${i}`, columnas, contenido })),
});
const seguidos = (...niveles) => numeros(secciones({ contenido: [niveles.map((nivel) => titular(nivel))] }));

test("la numeración sigue los niveles", () => {
  assert.deepEqual(seguidos(1, 2, 2, 3, 1, 2), ["1", "1.1", "1.2", "1.2.1", "2", "2.1"]);
  assert.deepEqual(seguidos(undefined, undefined), ["1", "2"]);
});

test("empezar en un nivel 2 o saltarse uno no deja ceros ni números repetidos", () => {
  assert.deepEqual(seguidos(2, 2, 3, 1, 2), ["1", "2", "2.1", "3", "3.1"]);
  assert.deepEqual(seguidos(1, 3, 3, 2, 3), ["1", "1.1", "1.2", "1.3", "1.3.1"]);
  assert.deepEqual(seguidos(3, 2, 1), ["1", "2", "3"]);
});

test("la cuenta sigue de una sección a otra, en el orden de lectura, y vuelve a empezar en cada edición", () => {
  const edicion = secciones(
    { contenido: [[titular(1)]] },
    { columnas: [3, 6, 3], contenido: [[titular(1, "izquierda")], [titular(1, "central")], [titular(1, "derecha")]] }
  );
  assert.deepEqual(validar(edicion), []);
  assert.deepEqual(numeros(edicion), ["1", "2", "3", "4"]);
  assert.match(renderizar(edicion), />2<\/span> <span class="rt-titular__texto">central</);
  assert.equal(renderizar(edicion), renderizar(edicion));
});

test("en la plantilla clasica también sigue el orden de lectura", () => {
  const bloques = ["izquierda", "principal", "derecha"].map((zona) => ({ ...titular(1, zona), zona }));
  for (const distribucion of ["tres", "dos", "una"]) {
    const html = renderizar({ version: 1, distribucion, cabecera: { nombre: "N" }, bloques });
    const orden = [...html.matchAll(/numero">(\d)<\/span> <span class="rt-titular__texto">(\w+)</g)].map(([, n, zona]) => n + zona);
    if (distribucion !== "una") assert.deepEqual(orden, ["1principal", "2derecha", "3izquierda"], distribucion);
    else assert.equal(orden[0], "1principal");
  }
});

test("solo cuentan los numerados, y el número no se puede escribir a mano", () => {
  const suelto = { id: "x", tipo: "titular", datos: { titulo: "Sin número" } };
  const escrito = titular(1);
  escrito.datos.numero = "99";
  const edicion = secciones({ contenido: [[titular(1), suelto, escrito]] });
  assert.deepEqual(numeros(edicion), ["1", "2"]);
  assert.match(validar(edicion).join(), /datos\.numero: este campo no existe/);
  const raro = titular("dos");
  assert.deepEqual(numeros(secciones({ contenido: [[titular(1), raro, titular(1)]] })), ["1", "2"]);
});
