// Ataca todos los campos de la edición. Los recorre a partir de src/formato.js y demo/edicion.json,
// así que un componente nuevo queda cubierto sin tocar este archivo.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLOQUES, CABECERA, ENCABEZADO, estiloDe, PIE, SECCION, TITULOS_ZONA } from "../src/formato.js";
import { avisos, fuentesDe, importar, renderizar, validar } from "../src/rotativa.js";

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
  textos: ({ campos }, texto) => [texto, texto, ...(campos ? [rellenar(campos, texto)] : [])],
  booleano: () => true,
  entero: () => 1,
  opcion: ({ opciones }) => opciones[0],
  numero: ({ limites }) => limites.min,
  punto: () => [50, 20],
  enlace: (_campo, texto) => `https://ejemplo.es/${texto.replace(/\s/g, "")}`,
  // El texto de una fórmula se divide en signos: sus ataques están en test/formula.test.js.
  piezas: () => [
    { pieza: "raiz", dentro: [{ pieza: "texto", texto: "x^2" }], indice: [{ pieza: "texto", texto: "3" }] },
    { pieza: "matriz", filas: [[[{ pieza: "texto", texto: "a" }], []]] },
  ],
  cantidad: () => "1.234,5",
  filas: (_campo, texto) => [[texto, texto], [texto]],
  color: () => "principal",
  colores: () => ["secundario"],
  columnas: () => [12],
  contenido: (_campo, texto) => [bloquesCon(texto).map((bloque) => ({ ...bloque, estilo: rellenar(estiloDe(bloque.tipo), texto) }))],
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

const bloquesCon = (texto) =>
  Object.entries(BLOQUES).map(([tipo, campos]) => ({ id: `${texto}-${tipo}`, tipo, datos: rellenar(campos, texto) }));

const edicionCon = (texto) => ({
  version: 1,
  cabecera: rellenar(CABECERA, texto),
  titulosZona: rellenar(TITULOS_ZONA, texto),
  bloques: bloquesCon(texto)
    .map((bloque) => ({ ...bloque, zona: "principal" }))
    .concat({ id: "abajo", tipo: "breve", zona: "inferior", datos: rellenar(BLOQUES.breve, texto) }),
});

const seccionesCon = (texto) => ({
  version: 1,
  plantilla: "secciones",
  colores: { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" },
  fuentes: { titulos: "schibsted", textos: "stix" },
  cabecera: rellenar(ENCABEZADO, texto),
  secciones: [rellenar(SECCION, texto)],
  pie: rellenar(PIE, texto),
});

/** La forma de tablas y gráficas depende de lo largos que sean sus textos: se quita para comparar. */
const sinForma = (html) =>
  html
    .replace(/ rt-grafica--(tumbada|vertical)| class="rt-tabla__larga"/g, "")
    .replace(/;?--rt-letras:\d+(?=[";])| rt-seccion--larga/g, "")
    .replace(/ style=""/g, "")
    .replace(/ style="--rt-(letras|total|largo):[\d.]+"/g, "")
    .replace(/(class="rt-caja") tabindex="0" role="region" aria-label="[^"]*"/g, "$1");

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
  for (const crear of [edicionCon, seccionesCon]) {
    // Con un número, porque una variación de cero no lleva flecha.
    const inofensivo = renderizar(crear("MARCA1"));
    assert.deepEqual(validar(crear("MARCA1")), []);
    assert.ok(!inofensivo.includes("rt-aviso"));
    for (const ataque of ATAQUES) {
      // Con una letra delante y una cifra detrás, los recortes y la puntuación automática no cambian el resultado.
      const texto = `a${ataque}b1`;
      // La imagen no admite caracteres de control: ese campo se comprueba en test/foto.test.js.
      const html = renderizar(JSON.parse(JSON.stringify(crear(texto)).replaceAll("\\u0000", "")));
      const limpio = escapado(texto.replaceAll("\u0000", ""));
      const sinEspacios = limpio.replace(/\s/g, "");
      assert.equal(sinForma(html.replaceAll(limpio, "MARCA1").replaceAll(sinEspacios, "MARCA1")), sinForma(inofensivo), ataque);
    }
  }
});

test("ningún valor inesperado detiene la librería ni entra en el HTML, esté donde esté", () => {
  const demo = JSON.parse(readFileSync(new URL("../demo/edicion.json", import.meta.url)));
  const malos = [...RAROS, ...ATAQUES];
  for (const edicion of [edicionCon("texto"), seccionesCon("texto"), demo]) {
    for (const ruta of rutas(edicion)) {
      for (const [i, valor] of malos.entries()) {
        const rota = cambiar(edicion, ruta, null);
        ruta.slice(0, -1).reduce((actual, clave) => actual[clave], rota)[ruta.at(-1)] = valor;
        const donde = `${ruta.join(".")} con el valor ${i}`;
        let html;
        assert.doesNotThrow(() => { html = renderizar(rota); }, donde);
        assert.doesNotThrow(() => validar(rota), donde);
        assert.doesNotThrow(() => [avisos(rota), fuentesDe(rota)], donde);
        assert.doesNotMatch(html, /<(script|iframe|style|img src=x|svg\/)|undefined|\[object/, donde);
      }
    }
  }
  assert.equal({}.contaminado, undefined);
});

test("ningún color, fuente ni medida escribe CSS libre", () => {
  const ataques = [
    "red", "RED", "rgb(0,0,0)", "url(https://x.es/a)", "var(--x)", "#fff", "#ffffff;background:url(//x)", "#ffffff\n",
    " #ffffff", "#gggggg", "#ffffff\"><script>", "expression(alert(1))", "\\72 ed", ["#ffffff"], { color: "#ffffff" },
    "schibsted;color:red", "Arial", "constructor", "__proto__", "12px", "1e3", -1, 1e9, NaN, Infinity,
  ];
  // Un número, un código de color, una familia de fuente o una palabra clave, o los anchos de las columnas.
  const segura = /^--rt-[a-z-]+:(#[0-9a-f]{6}([0-9a-f]{2})?|[\w "',./%-]+|minmax\(0,[\d.]+fr\)( minmax\(0,[\d.]+fr\))*)$/i;
  const edicion = seccionesCon("texto");
  for (const ruta of rutas(edicion)) {
    for (const ataque of ataques) {
      const html = renderizar(cambiar(edicion, ruta, ataque));
      for (const [, estilo] of html.matchAll(/ style="([^"]*)"/g)) {
        for (const variable of estilo.replaceAll("&quot;", "'").split(";")) {
          assert.match(variable, segura, `${ruta.join(".")} con ${JSON.stringify(ataque)}`);
        }
      }
    }
  }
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
