// Una edición de una versión anterior debe seguir siendo válida y producir exactamente el mismo HTML.
// Los archivos de test/fijos se generaron con la 0.1.0, la 0.2.0 y la 0.3.1, según su nombre. No se actualizan: si esta
// prueba falla, el cambio rompe ediciones ya guardadas.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderizar, validar } from "../src/rotativa.js";

const leer = (nombre) => readFileSync(new URL(`fijos/${nombre}`, import.meta.url), "utf8");
const edicion = JSON.parse(leer("edicion-0.1.json"));

for (const distribucion of ["tres", "dos", "una"]) {
  test(`la edición de la 0.1 en "${distribucion}" produce el mismo HTML`, () => {
    const actual = { ...edicion, distribucion };
    assert.deepEqual(validar(actual), []);
    assert.equal(`${renderizar(actual)}\n`, leer(`edicion-0.1-${distribucion}.html`));
  });
}

for (const version of ["0.2", "0.3"]) {
  test(`la edición de la ${version} produce el mismo HTML`, () => {
    const anterior = JSON.parse(leer(`edicion-${version}.json`));
    assert.deepEqual(validar(anterior), []);
    assert.equal(`${renderizar(anterior)}\n`, leer(`edicion-${version}.html`));
  });
}
