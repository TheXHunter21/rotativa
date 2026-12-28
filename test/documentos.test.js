import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as rotativa from "../src/rotativa.js";
import { IDIOMAS } from "../src/componentes.js";
import { BLOQUES, CABECERA, ESTILOS } from "../src/formato.js";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const guia = leer("../GUIA-IA.md");
const referencia = leer("../docs/REFERENCIA.md");

const campos = [CABECERA, ...Object.values(BLOQUES)].flatMap(Object.keys);
const opciones = [...Object.values(ESTILOS).flat(), ...Object.keys(IDIOMAS), ...rotativa.fichas[0].distribuciones];

test("el ejemplo de la guía para la IA se importa sin errores", () => {
  const ejemplo = guia.slice(guia.indexOf("## Ejemplo completo"));
  const { edicion, errores } = rotativa.importar(ejemplo);
  assert.deepEqual(errores, []);
  assert.doesNotMatch(rotativa.renderizar(edicion), /rt-aviso|undefined/);
});

test("la guía para la IA explica todos los bloques, campos y opciones", () => {
  for (const tipo of Object.keys(BLOQUES)) assert.ok(guia.includes(`### ${tipo}: `), `Falta la sección "### ${tipo}: …" en GUIA-IA.md`);
  for (const campo of campos) assert.ok(guia.includes(`\`${campo}\``), `Falta el campo ${campo} en GUIA-IA.md`);
  for (const opcion of opciones) assert.ok(guia.includes(`\`"${opcion}"\``), `Falta la opción ${opcion} en GUIA-IA.md`);
});

test("la referencia explica todas las funciones, campos y opciones", () => {
  for (const nombre of Object.keys(rotativa)) assert.match(referencia, new RegExp(`\`${nombre}[\`(]`), `Falta ${nombre} en docs/REFERENCIA.md`);
  for (const campo of [...campos, ...opciones]) assert.ok(referencia.includes(`\`${campo}\``), `Falta ${campo} en docs/REFERENCIA.md`);
});
