// Comprueba que no se ha olvidado ningún paso al añadir un componente, un tema o una plantilla.
// Los pasos están explicados en CONTRIBUTING.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { generarEsquema } from "../herramientas/esquema.js";
import * as componentes from "../src/componentes.js";
import { BLOQUES, ESTILOS, TEMAS, TIPOS_BLOQUE } from "../src/formato.js";
import { FUENTES } from "../src/fuentes.js";
import * as rotativa from "../src/rotativa.js";

const url = (ruta) => new URL(`../${ruta}`, import.meta.url);
const leer = (ruta) => readFileSync(url(ruta), "utf8");

/** Todas las funciones que exporta componentes.js; las constantes no cuentan. */
const nombres = Object.keys(componentes).filter((nombre) => typeof componentes[nombre] === "function");

/** Componentes que usa la plantilla y no son un tipo de bloque del JSON. */
const NO_SON_BLOQUES = ["cabecera", "encabezado", "pie", "rejilla"];

test("el esquema está al día con src/formato.js", () => {
  assert.deepEqual(
    JSON.parse(leer("esquema/edicion.schema.json")),
    generarEsquema(),
    "El esquema no coincide con src/formato.js. Ejecuta: npm run esquema"
  );
});

test("cada componente es público y tiene pruebas, estilos y un ejemplo en la galería", () => {
  const estilos = leer("src/rotativa.css");
  const galeria = leer("demo/componentes.html");
  for (const nombre of nombres) {
    assert.equal(rotativa[nombre], componentes[nombre], `Exporta ${nombre} en src/rotativa.js`);
    assert.ok(existsSync(url(`test/${nombre}.test.js`)), `Falta test/${nombre}.test.js`);
    assert.match(estilos, new RegExp(`\\.rt-${nombre}\\b`), `Falta .rt-${nombre} en src/rotativa.css`);
    assert.ok(galeria.includes(`mostrar("${nombre}"`), `Falta ${nombre} en demo/componentes.html`);
  }
});

test("la galería dice cómo se llama cada forma", () => {
  const galeria = leer("demo/componentes.html");
  for (const tipo of ["titular", "cita", "recuadro", "lista", "cifra", "filete"]) {
    const desde = galeria.indexOf(`mostrar("${tipo}"`);
    // Las formas de un recuadro están en una lista, justo delante.
    const ejemplos = galeria.slice(tipo === "recuadro" ? galeria.indexOf("const formas") : desde, galeria.indexOf("\n  mostrar(", desde + 1) >>> 0);
    for (const forma of BLOQUES[tipo].forma.opciones) {
      if (tipo === "titular" && forma === "normal") continue;
      assert.match(ejemplos, new RegExp(`"${forma}[",]`), `Nombra ${tipo} con la forma ${forma} en demo/componentes.html`);
    }
  }
});

test("la demo enlaza el catálogo y los componentes sueltos, y desde ellos se vuelve", () => {
  assert.match(leer("demo/index.html"), /href="#ejemplos\/catalogo".*\s+<a href="componentes\.html"/);
  assert.match(leer("demo/componentes.html"), /<a href="index\.html">/);
});

test("cada componente es un tipo de bloque, y cada tipo de bloque un componente", () => {
  assert.deepEqual(
    [...TIPOS_BLOQUE, ...NO_SON_BLOQUES].sort(),
    [...nombres].sort(),
    "Los tipos de BLOQUES en src/formato.js no coinciden con las funciones de src/componentes.js"
  );
});

const ejemplos = readdirSync(url("demo/ejemplos")).filter((archivo) => archivo.endsWith(".json"));
const leerJson = (ruta) => JSON.parse(leer(ruta));
const bloquesDe = ({ bloques, secciones }) => bloques ?? secciones.flatMap(({ contenido }) => contenido.flat());

test("cada tipo de bloque sale en alguna publicación de la demo", () => {
  const publicaciones = ["demo/edicion.json", ...ejemplos.map((archivo) => `demo/ejemplos/${archivo}`)].map(leerJson);
  const usados = new Set(publicaciones.flatMap(bloquesDe).map(({ tipo }) => tipo));
  for (const tipo of TIPOS_BLOQUE) assert.ok(usados.has(tipo), `Añade un bloque ${tipo} a una publicación de demo/ejemplos`);
});

test("cada forma y cada fuente salen en el catálogo o en otra publicación de la demo", () => {
  const publicaciones = ["demo/edicion.json", ...ejemplos.map((archivo) => `demo/ejemplos/${archivo}`)].map(leerJson);
  const bloques = publicaciones.flatMap(bloquesDe);
  for (const [tipo, { forma }] of Object.entries(BLOQUES)) {
    for (const opcion of forma?.opciones.slice(1) ?? []) {
      assert.ok(bloques.some((bloque) => bloque.tipo === tipo && bloque.datos.forma === opcion), `Añade ${tipo} con la forma ${opcion} a demo/ejemplos/catalogo.json`);
    }
  }
  const texto = JSON.stringify(publicaciones);
  for (const fuente of Object.keys(FUENTES)) assert.ok(texto.includes(`"${fuente}"`), `Añade la fuente ${fuente} a demo/ejemplos/catalogo.json`);
});

test("las publicaciones de ejemplo no tienen errores, sus imágenes existen y están en el selector", () => {
  const selector = leer("demo/index.html");
  for (const archivo of ejemplos) {
    const edicion = leerJson(`demo/ejemplos/${archivo}`);
    assert.deepEqual(rotativa.validar(edicion), [], archivo);
    assert.doesNotMatch(rotativa.renderizar(edicion), /rt-aviso|undefined/, archivo);
    assert.deepEqual(rotativa.avisos(edicion).filter(({ tipo }) => tipo !== "hueco"), [], archivo);
    for (const { datos } of bloquesDe(edicion)) {
      if (datos.imagen) assert.ok(existsSync(url(`demo/${datos.imagen}`)), `${archivo}: ${datos.imagen}`);
    }
    assert.ok(selector.includes(`value="ejemplos/${archivo.replace(".json", "")}"`), `Falta ${archivo} en demo/index.html`);
  }
});

test("cada tipo de bloque tiene sitio en alguna zona de cada plantilla", () => {
  for (const tipo of TIPOS_BLOQUE) {
    // Una plantilla sin zonas, como secciones, admite todos los tipos en cualquier columna.
    for (const { nombre, zonas } of rotativa.fichas.filter(({ zonas }) => Object.keys(zonas).length > 0)) {
      assert.ok(Object.values(zonas).flat().includes(tipo), `Ninguna zona de ${nombre} admite ${tipo}`);
    }
  }
});

test("cada tema tiene su archivo, con las mismas variables y opciones de estilo que el clásico", () => {
  const variables = (css) => [...new Set([...css.matchAll(/^\s*(--rt-[\w-]+):/gm)].map(([, nombre]) => nombre))].sort();
  for (const tema of TEMAS) {
    const css = leer(`src/temas/${tema}.css`);
    assert.deepEqual(variables(css), variables(leer("src/temas/clasico.css")), `Variables de ${tema}`);
    for (const [nombre, [, ...opciones]] of Object.entries(ESTILOS)) {
      for (const opcion of opciones) {
        assert.ok(css.includes(`[data-rt-${nombre}="${opcion}"]`), `Falta ${nombre} "${opcion}" en ${tema}.css`);
      }
    }
  }
});
