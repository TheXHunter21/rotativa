import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TIPOS_BLOQUE } from "../src/formato.js";
import { importar, renderizar, validar } from "../src/rotativa.js";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const esquema = JSON.parse(leer("../esquema/edicion.schema.json"));
const demo = JSON.parse(leer("../demo/edicion.json"));

/**
 * Evaluador de JSON Schema con las palabras clave que usa nuestro esquema, para no instalar nada.
 * Una palabra desconocida lanza un error: así no se ignora en silencio una regla nueva.
 */
function cumple(valor, regla) {
  if (typeof regla === "boolean") return regla;
  const esObjeto = valor !== null && typeof valor === "object" && !Array.isArray(valor);
  const tipos = {
    string: typeof valor === "string",
    number: typeof valor === "number",
    integer: Number.isInteger(valor),
    null: valor === null,
    array: Array.isArray(valor),
    object: esObjeto,
  };
  const esFecha = (texto) => {
    const fecha = new Date(`${texto}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
  };
  const palabras = {
    $schema: () => true,
    $defs: () => true,
    title: () => true,
    description: () => true,
    then: () => true,
    $ref: (ruta) => cumple(valor, esquema.$defs[ruta.replace("#/$defs/", "")]),
    type: (tipo) => [tipo].flat().some((nombre) => tipos[nombre]),
    enum: (opciones) => opciones.includes(valor),
    const: (unico) => valor === unico,
    pattern: (patron) => !tipos.string || new RegExp(patron, "u").test(valor),
    format: (formato) => {
      assert.equal(formato, "date");
      return !tipos.string || esFecha(valor);
    },
    minimum: (minimo) => !tipos.number || valor >= minimo,
    minItems: (minimo) => !tipos.array || valor.length >= minimo,
    items: (hija) => !tipos.array || valor.every((parte) => cumple(parte, hija)),
    contains: (hija) => !tipos.array || valor.some((parte) => cumple(parte, hija)),
    required: (nombres) => !esObjeto || nombres.every((nombre) => Object.hasOwn(valor, nombre)),
    properties: (hijas) =>
      !esObjeto || Object.entries(hijas).every(([n, hija]) => !Object.hasOwn(valor, n) || cumple(valor[n], hija)),
    additionalProperties: (hija) =>
      !esObjeto || Object.keys(valor).every((n) => Object.hasOwn(regla.properties, n) || cumple(valor[n], hija)),
    anyOf: (hijas) => hijas.some((hija) => cumple(valor, hija)),
    allOf: (hijas) => hijas.every((hija) => cumple(valor, hija)),
    if: (condicion) => !cumple(valor, condicion) || cumple(valor, regla.then),
  };
  return Object.entries(regla).every(([palabra, argumento]) => {
    assert.ok(Object.hasOwn(palabras, palabra), `El evaluador no conoce "${palabra}"`);
    return palabras[palabra](argumento);
  });
}

const DATOS = {
  articulo: { parrafos: ["P"] },
  titular: { titulo: "T" },
  foto: { alternativo: "A" },
  cita: { texto: "T" },
  breve: { titulo: "T", texto: "T" },
  recuadro: { titulo: "T", contenido: [{ texto: "T" }] },
  palabra: { palabra: "moon", idioma: "en", significado: "luna" },
  filete: {},
};
const base = (cambios) => ({ version: 1, cabecera: { nombre: "N" }, bloques: [], ...cambios });
const bloque = (tipo, datos, cambios) =>
  base({ bloques: [{ id: "a", tipo, zona: "principal", datos: { ...DATOS[tipo], ...datos }, ...cambios }] });

const VALIDAS = {
  "imagen jpg incrustada": bloque("foto", { imagen: "data:image/jpg;base64,AAAA" }),
  demo,
  "mínima": base(),
  ...Object.fromEntries(Object.keys(DATOS).map((tipo) => [`${tipo} mínimo`, bloque(tipo)])),
  "opcionales vacíos": base({ plantilla: "", tema: null, distribucion: "", estilo: null, titulosZona: {} }),
  "estilo parcial": base({ estilo: { color: "rojo", papel: "" } }),
  "fecha vacía": base({ cabecera: { nombre: "N", fecha: "" } }),
  "número como texto": base({ cabecera: { nombre: 1984 } }),
  "filete sin datos": base({ bloques: [{ id: "a", tipo: "filete", zona: "principal" }] }),
  "artículo con partes vacías": bloque("articulo", { foto: null, cita: "", fuentes: [], capital: null, nivel: "" }),
  "artículo completo": bloque("articulo", {
    titulo: "T", subtitulos: ["S"], nivel: 2, foto: { alternativo: "A" }, columnas: 3, capital: true,
    cita: { texto: "C", despuesDe: 1 }, firma: "F", fuentes: ["F"],
  }),
  "imagen https": bloque("foto", { imagen: "https://ejemplo.es/a.jpg?x=1" }),
  "imagen relativa": bloque("foto", { imagen: "fotos/mi foto.svg" }),
  "imagen incrustada": bloque("foto", { imagen: "data:image/png;base64,iVBORw0KGgo=" }),
};

const INVALIDAS = {
  "nombre invisible": base({ cabecera: { nombre: "\u200b\u2060" } }),
  "párrafos invisibles": bloque("articulo", { parrafos: ["\u200b"] }),
  "no es un objeto": [],
  "nula": null,
  "vacía": {},
  "versión desconocida": base({ version: 2 }),
  "campo raíz desconocido": base({ autor: "A" }),
  "distribución desconocida": base({ distribucion: "cuatro" }),
  "plantilla desconocida": base({ plantilla: "moderna" }),
  "color desconocido": base({ estilo: { color: "rosa" } }),
  "estilo que no es objeto": base({ estilo: "azul" }),
  "título de zona desconocida": base({ titulosZona: { lateral: "T" } }),
  "sin nombre": base({ cabecera: {} }),
  "nombre en blanco": base({ cabecera: { nombre: "  " } }),
  "fecha imposible": base({ cabecera: { nombre: "N", fecha: "2026-02-30" } }),
  "fecha con otro formato": base({ cabecera: { nombre: "N", fecha: "26/12/2026" } }),
  "bloques que no es lista": base({ bloques: {} }),
  "bloque que no es objeto": base({ bloques: ["a"] }),
  "bloque sin id": bloque("breve", {}, { id: "" }),
  "tipo desconocido": bloque("breve", {}, { tipo: "noticias" }),
  "zona desconocida": bloque("breve", {}, { zona: "lateral" }),
  "tipo no admitido en la zona": bloque("titular", {}, { zona: "inferior" }),
  "bloque sin datos": base({ bloques: [{ id: "a", tipo: "breve", zona: "principal" }] }),
  "datos que no es objeto": bloque("breve", {}, { datos: "texto" }),
  "campo desconocido": bloque("breve", { cuerpo: "C" }),
  "breve sin texto": bloque("breve", { texto: null }),
  "párrafos sin lista": bloque("articulo", { parrafos: "P" }),
  "párrafos vacíos": bloque("articulo", { parrafos: ["", null] }),
  "párrafo que no es texto": bloque("articulo", { parrafos: ["P", {}] }),
  "nivel entre comillas": bloque("articulo", { nivel: "1" }),
  "columnas de más": bloque("articulo", { columnas: 4 }),
  "capital entre comillas": bloque("articulo", { capital: "true" }),
  "posición de cita imposible": bloque("articulo", { cita: { texto: "C", despuesDe: 0 } }),
  "foto interior sin descripción": bloque("articulo", { foto: { pie: "P" } }),
  "recuadro vacío": bloque("recuadro", { contenido: [] }),
  "recuadro con textos sueltos": bloque("recuadro", { contenido: ["T"] }),
  "recuadro con parte sin texto": bloque("recuadro", { contenido: [{ titulo: "T" }] }),
  "idioma con su nombre": bloque("palabra", { idioma: "francés" }),
  "filete desconocido": bloque("filete", { tipo: "gordo" }),
  "imagen javascript": bloque("foto", { imagen: "javascript:alert(1)" }),
  "imagen javascript con espacio": bloque("foto", { imagen: " javascript:alert(1)" }),
  "imagen con tabulador": bloque("foto", { imagen: "java\tscript:alert(1)" }),
  "imagen svg incrustada": bloque("foto", { imagen: "data:image/svg+xml;base64,PHN2Zz4=" }),
};

test("hay un ejemplo mínimo de cada tipo de bloque", () => {
  assert.deepEqual(Object.keys(DATOS).sort(), [...TIPOS_BLOQUE].sort(), "Añade el tipo nuevo a DATOS, en este archivo");
});

test("validar y el esquema aceptan las mismas ediciones", () => {
  for (const [nombre, edicion] of Object.entries(VALIDAS)) {
    assert.deepEqual(validar(edicion), [], `validar: ${nombre}`);
    assert.ok(cumple(edicion, esquema), `esquema: ${nombre}`);
  }
});

test("validar y el esquema rechazan las mismas ediciones", () => {
  for (const [nombre, edicion] of Object.entries(INVALIDAS)) {
    assert.notEqual(validar(edicion).length, 0, `validar: ${nombre}`);
    assert.ok(!cumple(edicion, esquema), `esquema: ${nombre}`);
  }
});

test("si validar no encuentra errores, renderizar no muestra avisos", () => {
  for (const [nombre, edicion] of Object.entries(VALIDAS)) {
    assert.doesNotMatch(renderizar(edicion), /rt-aviso|undefined/, nombre);
  }
});

test("cada error dice dónde está, qué pasa y qué se admite", () => {
  const casos = [
    [bloque("breve", {}, { tipo: "noticias" }), /^bloques\[0\]\.tipo: "noticias" no existe\. Usa uno de estos: articulo, titular, /],
    [bloque("breve", { texto: "" }), /^bloques\[0\]\.datos\.texto: falta y es obligatorio\./],
    [bloque("breve", { cuerpo: "C" }), /^bloques\[0\]\.datos\.cuerpo: este campo no existe\. Usa uno de estos: titulo, texto, fuente\./],
    [bloque("articulo", { cita: { texto: "C", despuesDe: "2" } }), /^bloques\[0\]\.datos\.cita\.despuesDe: debe ser un número entero/],
    [base({ cabecera: { nombre: "N", fecha: "hoy" } }), /^cabecera\.fecha: "hoy" no es una fecha válida\. Usa el formato AAAA-MM-DD/],
  ];
  for (const [edicion, esperado] of casos) {
    const errores = validar(edicion);
    assert.equal(errores.length, 1, errores.join("\n"));
    assert.match(errores[0], esperado);
  }
});

test("validar detecta los id repetidos", () => {
  const { bloques } = bloque("cita");
  assert.deepEqual(validar(base({ bloques: [...bloques, ...bloques] })), [
    'bloques[1].id: "a" está repetido. Cada bloque necesita un id distinto.',
  ]);
});

test("importar lee el JSON con o sin marcas de código y texto alrededor", () => {
  const json = JSON.stringify(demo, null, 2);
  const variantes = [
    json,
    `\uFEFF  ${json}\n`,
    `\`\`\`json\n${json}\n\`\`\``,
    `\`\`\`\n${json}\n\`\`\``,
    `Aquí tienes tu {periódico}:\r\n\r\n\`\`\`json\r\n${json}\r\n\`\`\`\r\n¡Espero que te guste!`,
    `Aquí tienes: ${json} ¡Listo!`,
  ];
  for (const texto of variantes) {
    assert.deepEqual(importar(texto), { edicion: demo, errores: [] });
  }
});

test("importar encuentra el JSON entre otros bloques, llaves y textos", () => {
  const edicion = base({ cabecera: { nombre: 'Llaves } { y "comillas" \\' } });
  const json = JSON.stringify(edicion);
  for (const texto of [
    `${json}\nEspero que te guste :}`,
    `\`\`\`\nUna nota\n\`\`\`\n\`\`\`json\n${json}\n\`\`\``,
    `Tu {periódico}: ${json}`,
  ]) {
    assert.deepEqual(importar(texto), { edicion, errores: [] });
  }
});

test("importar avisa si el JSON está cortado o repetido", () => {
  const json = JSON.stringify(demo, null, 2);
  for (const parte of [0.3, 0.6, 0.99]) {
    const { edicion, errores } = importar("```json\n" + json.slice(0, json.length * parte));
    assert.equal(edicion, null);
    assert.match(errores[0], /está incompleto/);
  }
  for (const union of ["\n", "\n```\nVersión 2:\n```json\n"]) {
    const { edicion, errores } = importar(json + union + json);
    assert.equal(edicion, null);
    assert.match(errores[0], /más de una edición/);
  }
});

test("importar devuelve la edición aunque tenga errores, para poder dibujarla", () => {
  const { edicion, errores } = importar('{"version": 1, "cabecera": {"nombre": "N"}}');
  assert.equal(edicion.cabecera.nombre, "N");
  assert.deepEqual(errores, ["bloques: falta y es obligatorio."]);
});

test("importar explica por qué no puede leer el texto", () => {
  for (const texto of ["", "   ", undefined, 5]) {
    assert.match(importar(texto).errores[0], /El texto está vacío/);
  }
  for (const texto of ["hola", "{version: 1}", '{"version": 1,}', "{", "}{"]) {
    const { edicion, errores } = importar(texto);
    assert.equal(edicion, null);
    assert.match(errores[0], /no es un JSON válido/);
  }
  assert.equal(importar("[1]").edicion, null);
});

test("importar nunca ejecuta el texto", () => {
  globalThis.ejecutado = false;
  importar("{ globalThis.ejecutado = true }");
  importar('{"version": (globalThis.ejecutado = true)}');
  assert.equal(globalThis.ejecutado, false);
  delete globalThis.ejecutado;
  importar('{"__proto__": {"contaminado": true}}');
  assert.equal({}.contaminado, undefined);
});
