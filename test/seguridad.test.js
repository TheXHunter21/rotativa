// Ataca todos los campos de la edición. Los recorre a partir de src/formato.js y demo/edicion.json,
// así que un componente nuevo queda cubierto sin tocar este archivo.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLOQUES, CABECERA, TITULOS_ZONA } from "../src/formato.js";
import { importar, renderizar, validar } from "../src/rotativa.js";

const ATAQUES = [
  "<script>alert(1)</script>",
  "<img src=x onerror=alert(1)>",
  "<svg/onload=alert(1)>",
  "</p></article></main></div><iframe src=javascript:alert(1)>",
  '" onmouseover="alert(1)',
  "' onfocus='alert(1)' autofocus='",
  "--><style>*{display:none}</style><!--",
  "&lt;script&gt;alert(1)&lt;/script&gt;",
  "&#60;script&#62;",
  "</title></textarea></noscript><script>alert(1)</script>",
  "${alert(1)}{{constructor.constructor('alert(1)')()}}",
  "\u0000<\u0000script>\u202e",
];

const hondo = JSON.parse("[".repeat(50000) + "]".repeat(50000));
const RAROS = [
  null, "", 0, -1, 1.5, 1e999, true, false, "constructor", "__proto__", "toString", [], {}, [[]], [null], [{}],
  { toString: 1, valueOf: 1 }, { length: 5 }, JSON.parse('{"__proto__": {"contaminado": 1}}'), hondo, "a".repeat(100000),
];

const ESPECIALES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapado = (texto) => texto.replace(/[&<>"']/g, (c) => ESPECIALES[c]);

/** Datos con todos los campos rellenos; cada campo de texto lleva el texto dado. */
const EJEMPLOS = {
  texto: (_campo, texto) => texto,
  textos: (_campo, texto) => [texto, texto],
  booleano: () => true,
  entero: () => 1,
  opcion: ({ opciones }) => opciones[0],
  fecha: () => "2026-12-26",
  imagen: (_campo, texto) => `fotos/${texto}.png`,
  objeto: ({ campos }, texto) => rellenar(campos, texto),
  objetos: ({ campos }, texto) => [rellenar(campos, texto)],
};

function rellenar(campos, texto) {
  return Object.fromEntries(
    Object.entries(campos).map(([nombre, campo]) => [nombre, EJEMPLOS[campo.clase](campo, texto)])
  );
}

const edicionCon = (texto) => ({
  version: 1,
  cabecera: rellenar(CABECERA, texto),
  titulosZona: rellenar(TITULOS_ZONA, texto),
  bloques: Object.entries(BLOQUES).map(([tipo, campos]) => ({
    id: `${texto}-${tipo}`,
    tipo,
    zona: "principal",
    datos: rellenar(campos, texto),
  })).concat({ id: "abajo", tipo: "breve", zona: "inferior", datos: rellenar(BLOQUES.breve, texto) }),
});

/** Rutas de todos los valores de un objeto, incluidos los intermedios. */
function rutas(valor, ruta = []) {
  if (valor === null || typeof valor !== "object") return [ruta];
  return [...(ruta.length > 0 ? [ruta] : []), ...Object.keys(valor).flatMap((clave) => rutas(valor[clave], [...ruta, clave]))];
}

function cambiar(objeto, ruta, valor) {
  const copia = structuredClone(objeto);
  const padre = ruta.slice(0, -1).reduce((actual, clave) => actual[clave], copia);
  padre[ruta.at(-1)] = valor;
  return copia;
}

test("un ataque en todos los campos a la vez solo produce texto", () => {
  const inofensivo = renderizar(edicionCon("MARCA"));
  assert.ok(!inofensivo.includes("rt-aviso"));
  for (const ataque of ATAQUES) {
    // Con letras a los lados, los recortes y la puntuación automática no cambian el resultado.
    const texto = `a${ataque}b`;
    const edicion = edicionCon(texto);
    // La imagen no admite caracteres de control: ese campo se comprueba en test/foto.test.js.
    const html = renderizar(JSON.parse(JSON.stringify(edicion).replaceAll("\\u0000", "")));
    const limpio = escapado(texto.replaceAll("\u0000", ""));
    assert.equal(html.replaceAll(limpio, "MARCA"), inofensivo, ataque);
  }
});

test("ningún valor inesperado detiene la librería ni entra en el HTML, esté donde esté", () => {
  const demo = JSON.parse(readFileSync(new URL("../demo/edicion.json", import.meta.url)));
  const malos = [...RAROS, ...ATAQUES];
  for (const edicion of [edicionCon("texto"), demo]) {
    for (const ruta of rutas(edicion)) {
      for (const [i, valor] of malos.entries()) {
        const rota = cambiar(edicion, ruta, null);
        ruta.slice(0, -1).reduce((actual, clave) => actual[clave], rota)[ruta.at(-1)] = valor;
        const donde = `${ruta.join(".")} con el valor ${i}`;
        let html;
        assert.doesNotThrow(() => { html = renderizar(rota); }, donde);
        assert.doesNotThrow(() => validar(rota), donde);
        assert.doesNotMatch(html, /<(script|iframe|style|img src=x|svg\/)|undefined|\[object/, donde);
      }
    }
  }
  assert.equal({}.contaminado, undefined);
});

test("un bloque con la zona mal escrita no desaparece", () => {
  for (const zona of [["principal"], { toString: 1 }, hondo, "x", null]) {
    const html = renderizar({ bloques: [{ id: "a", tipo: "breve", zona, datos: { titulo: "Sigo aquí", texto: "x" } }] });
    assert.match(html, /Sigo aquí/);
  }
});

test("los mensajes de error recortan los nombres de campo larguísimos", () => {
  const errores = validar({ ...edicionCon("x"), ["z".repeat(100000)]: 1 });
  assert.ok(errores.some((error) => error.includes("este campo no existe") && error.length < 300));
});

test("un texto o una edición enormes no bloquean la página", { timeout: 20000 }, () => {
  const inicio = performance.now();
  importar("\r```".repeat(300000));
  importar("```\n".repeat(300000));
  importar("{".repeat(1000000));
  importar("{ ".repeat(500000));
  importar(`{"version":${"[".repeat(300000)}${"]".repeat(300000)}}`);
  const bloques = Array.from({ length: 50000 }, (_, id) => ({
    id, tipo: id < 25000 ? "titular" : "articulo", zona: "principal", datos: { titulo: "T", parrafos: ["x"] },
  }));
  renderizar({ bloques });
  validar({ bloques });
  assert.ok(performance.now() - inicio < 10000);
});
