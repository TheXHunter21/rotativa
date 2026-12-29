// Una edición de la 0.1 debe seguir siendo válida y producir exactamente el mismo HTML.
// Los archivos de test/fijos se generaron con la 0.1.0. No se actualizan: si esta prueba falla, el cambio rompe
// ediciones ya guardadas.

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
