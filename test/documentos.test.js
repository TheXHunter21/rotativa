import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as rotativa from "../src/rotativa.js";
import { ALINEACIONES, DISPOSICIONES, IDIOMAS } from "../src/componentes.js";
import { BLOQUES, CABECERA, ENCABEZADO, ESPACIOS, estiloDe, ESTILOS, PIE, SECCION } from "../src/formato.js";
import { COLORES } from "../src/colores.js";
import { PIEZAS } from "../src/formulas.js";
import { FUENTES } from "../src/fuentes.js";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const guia = leer("../GUIA-IA.md");
const guiaSecciones = leer("../GUIA-IA-SECCIONES.md");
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

test("el ejemplo de la guía de secciones se importa sin errores y sin problemas de contraste", () => {
  const ejemplo = guiaSecciones.slice(guiaSecciones.indexOf("## Ejemplo completo"));
  const { edicion, errores } = rotativa.importar(ejemplo);
  assert.deepEqual(errores, []);
  assert.doesNotMatch(rotativa.renderizar(edicion), /rt-aviso|undefined/);
  assert.deepEqual([...new Set(rotativa.avisos(edicion).map(({ tipo }) => tipo))], ["hueco"]);
});

test("la guía de secciones explica todos los bloques, campos y opciones", () => {
  const nombres = [
    ...["colores", "fuentes", "cabecera", "secciones", "pie", "titulos", "textos"],
    ...COLORES,
    ...[ENCABEZADO, ENCABEZADO.aspecto.campos, PIE, SECCION, estiloDe("recuadro"), estiloDe("grafica"), ...Object.values(BLOQUES)].flatMap(Object.keys),
  ];
  const valores = [FUENTES, ALINEACIONES, IDIOMAS, PIEZAS].flatMap(Object.keys).concat(DISPOSICIONES, ESPACIOS);
  for (const tipo of Object.keys(BLOQUES)) assert.ok(guiaSecciones.includes(`### ${tipo}: `), `Falta "### ${tipo}: …"`);
  for (const nombre of nombres) assert.ok(guiaSecciones.includes(`\`${nombre}\``), `Falta el campo ${nombre}`);
  for (const valor of valores) assert.ok(guiaSecciones.includes(`\`"${valor}"\``), `Falta la opción ${valor}`);
});

test("los ejemplos sueltos de las dos guías son JSON", () => {
  for (const [nombre, texto] of [["GUIA-IA.md", guia], ["GUIA-IA-SECCIONES.md", guiaSecciones]]) {
    for (const [, json] of texto.matchAll(/```json\n([\s\S]*?)```/g)) {
      assert.doesNotThrow(() => JSON.parse(json), `${nombre}: ${json.slice(0, 60)}`);
    }
  }
});

test("las guías se publican con el paquete y la versión es la misma en todas partes", () => {
  const { files, version } = JSON.parse(leer("../package.json"));
  for (const archivo of ["GUIA-IA.md", "GUIA-IA-SECCIONES.md"]) assert.ok(files.includes(archivo), archivo);
  // Encima de la última versión puede haber cambios sin publicar, que aún no tienen número.
  assert.equal(leer("../CHANGELOG.md").match(/^## (\d.+)$/m)[1], version);
  for (const ruta of ["../README.md", "../demo/pagina.html"]) {
    const versiones = [...leer(ruta).matchAll(/rotativa[@#]v([\d.]+)/g)].map(([, numero]) => numero);
    assert.ok(versiones.length > 0 && versiones.every((numero) => numero === version), ruta);
  }
});

test("la referencia explica todas las funciones, campos y opciones", () => {
  for (const nombre of Object.keys(rotativa)) assert.match(referencia, new RegExp(`\`${nombre}[\`(]`), `Falta ${nombre} en docs/REFERENCIA.md`);
  for (const campo of [...campos, ...opciones]) assert.ok(referencia.includes(`\`${campo}\``), `Falta ${campo} en docs/REFERENCIA.md`);
});
