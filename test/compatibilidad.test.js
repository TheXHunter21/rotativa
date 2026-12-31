// Una edición de una versión anterior debe seguir siendo válida y producir exactamente el mismo HTML.
// Los archivos de test/fijos se generaron con la 0.1.0, la 0.2.0 y la 0.3.1, según su nombre. No se actualizan: si esta
// prueba falla, el cambio rompe ediciones ya guardadas.
//
// Hay dos excepciones, acordadas en la 0.4: las citas llevan comillas, y el código, colores. Se apartan de los dos lados antes
// de comparar, y las nuevas se comparan enteras con las de citas-0.4.json y codigos-0.4.json.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderizar, validar } from "../src/rotativa.js";

const leer = (nombre) => readFileSync(new URL(`fijos/${nombre}`, import.meta.url), "utf8");

/** Una cita, con el bloque que la contiene si es suya entera. */
const CITA = /(<div class="rt-bloque[^>]*>)?<figure class="rt-cita.*?<\/figure>/g;
const CODIGO = /(<div class="rt-bloque[^>]*>)?<figure class="rt-codigo[\s\S]*?<\/figure>/g;
const sinCambiados = (html) => html.replace(CITA, "[cita]").replace(CODIGO, "[código]");

const anteriores = [
  ...["tres", "dos", "una"].map((distribucion) => ["0.1", `0.1-${distribucion}`, { distribucion }]),
  ["0.2", "0.2", {}],
  ["0.3", "0.3", {}],
];

for (const [version, nombre, cambios] of anteriores) {
  test(`la edición ${nombre} produce el mismo HTML, salvo las citas y el código`, () => {
    const anterior = { ...JSON.parse(leer(`edicion-${version}.json`)), ...cambios };
    assert.deepEqual(validar(anterior), []);
    const html = `${renderizar(anterior)}\n`;
    assert.equal(sinCambiados(html), sinCambiados(leer(`edicion-${nombre}.html`)));
    assert.deepEqual(html.match(CITA), JSON.parse(leer("citas-0.4.json"))[nombre]);
    assert.deepEqual(html.match(CODIGO) ?? [], JSON.parse(leer("codigos-0.4.json"))[nombre]);
  });
}
