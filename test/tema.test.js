import { CODIGO, contraste, DESTACADOS, GRIS_ICONO, mezclar } from "../src/colores.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const tema = leer("../src/temas/clasico.css");
const estructura = leer("../src/rotativa.css");

/** Valores que toma una variable de color en el tema y en sus opciones de estilo. */
const valores = (variable) => [...tema.matchAll(new RegExp(`${variable}: (#[0-9a-f]{6});`, "g"))].map(([, color]) => color);

function luminancia(color) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("todas las combinaciones de texto y papel tienen un contraste de al menos 4,5:1", () => {
  const papeles = [...valores("--rt-papel"), ...valores("--rt-papel-fondo")];
  const tintas = [...valores("--rt-tinta"), ...valores("--rt-tinta-suave"), ...valores("--rt-acento")];
  assert.equal(papeles.length, 6);
  assert.equal(tintas.length, 6);
  for (const papel of papeles) {
    for (const tinta of tintas) {
      const [clara, oscura] = [luminancia(papel), luminancia(tinta)].sort((a, b) => b - a);
      const contraste = (clara + 0.05) / (oscura + 0.05);
      assert.ok(contraste >= 4.5, `${tinta} sobre ${papel}: ${contraste.toFixed(2)}`);
    }
  }
});

test("los signos se distinguen sobre todos los papeles", () => {
  const contraste = (uno, otro) => {
    const [clara, oscura] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
    return (clara + 0.05) / (oscura + 0.05);
  };
  for (const papel of [...valores("--rt-papel"), ...valores("--rt-papel-fondo")]) {
    for (const [signo, minimo] of [["bien", 4.5], ["mal", 4.5], ["estrella", 3]]) {
      const [color] = valores(`--rt-${signo}`);
      assert.ok(contraste(color, papel) >= minimo, `${signo} sobre ${papel}: ${contraste(color, papel).toFixed(2)}`);
    }
  }
});

test("la hoja de estructura solo usa variables definidas y clases que empiezan por rt-", () => {
  // Estas las escriben los componentes y renderizar() en cada caso, con un valor de reserva en la hoja si pueden faltar.
  const escritas = ["columnas", "tamano", "linea", "alineacion", "guiones", "peso", "inclinacion", "peso-titular",
    "ancho", "recorte", "encuadre", "grosor", "color-datos",
    "letras", "total", "valores", "minimo", "parte", "hoja",
    "antes", "despues", "comillas-posicion", "cita-inclinacion", "comillas-hueco", "forma-fondo", "forma-tinta", "color-icono", "rotulador", "sintesis", "ancho-letra",
    "interlineado", "largo", "relleno-banda", "fuente-antetitulo",
    "cifras", "color-variacion",
    "color-borde", "grosor-borde", "color-sombra", "hueco-sombra", "cabecera-fondo", "cabecera-tinta", "columna-fondo", "columna-tinta",
    "fila-alterna", "fila-resaltada", "codigo-letra", "marcas"];
  const definidas = new Set([...`${tema}${estructura}`.matchAll(/(--rt-[\w-]+):/g)].map(([, nombre]) => nombre));
  for (const nombre of escritas) definidas.add(`--rt-${nombre}`);
  for (const [, nombre] of estructura.matchAll(/var\((--[\w-]+)/g)) assert.ok(definidas.has(nombre), nombre);
  for (const [, clase] of estructura.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-z][\w-]*)/g)) {
    assert.match(clase, /^rt-/);
  }
  assert.doesNotMatch(estructura, /#[0-9a-f]{3,6}\b/i);
});

test("los tamaños de letra dependen del que elige el lector en su navegador", () => {
  assert.match(tema, /--rt-unidad: [\d.]+rem;/);
  for (const [linea] of tema.matchAll(/--rt-tamano-[^;]+;/g)) assert.doesNotMatch(linea, /\dpx/, linea);
});

test("papel.css da a toda la hoja los mismos valores que la hoja de la plantilla secciones", () => {
  const reglas = (css, inicio) => {
    const desde = css.indexOf(inicio) + inicio.length;
    return css.slice(desde, css.indexOf("\n}", desde));
  };
  assert.equal(reglas(leer("../src/papel.css"), "@page {"), reglas(estructura, "@page rt-secciones {"));
  assert.ok(!/@page\s*\{/.test(estructura), "rotativa.css no debe cambiar los márgenes de la página que la usa");
});

test("los destacados con color propio son los mismos en el tema y en la plantilla secciones, y se leen", () => {
  const nombres = { bombilla: "idea", aviso: "aviso", informacion: "informacion", chincheta: "recordatorio" };
  assert.deepEqual(Object.keys(nombres), Object.keys(DESTACADOS));
  for (const [icono, nombre] of Object.entries(nombres)) {
    assert.deepEqual([valores(`--rt-${nombre}`), valores(`--rt-${nombre}-icono`)], [[DESTACADOS[icono].fondo], [DESTACADOS[icono].icono]]);
    for (const color of [...valores("--rt-tinta"), DESTACADOS[icono].icono]) {
      assert.ok((luminancia(DESTACADOS[icono].fondo) + 0.05) / (luminancia(color) + 0.05) >= 4.5, `${color} en ${icono}`);
    }
  }
});

test("los colores del código son los mismos en el tema y al calcular, y todos se leen", () => {
  assert.deepEqual(valores("--rt-gris-icono"), [GRIS_ICONO]);
  for (const [nombre, prefijo] of [["claro", "--rt-codigo-"], ["oscuro", "--rt-oscuro-"]]) {
    const colores = { ...CODIGO[nombre] };
    for (const [parte, color] of Object.entries(colores)) assert.deepEqual(valores(prefijo + parte), [color], prefijo + parte);
    // El velo de una línea señalada y la sombra son transparentes: se comprueba el color que dan encima de los demás.
    const poner = (parte, fondo) => {
      const [, color, alfa] = new RegExp(`${prefijo}${parte}: (#[0-9a-f]{6})([0-9a-f]{2});`).exec(tema);
      return mezclar(fondo, color, parseInt(alfa, 16) / 255);
    };
    assert.ok(contraste(poner("velo", colores.fondo), colores.resalte) < 1.02, `el velo no da el color de la línea señalada, en ${nombre}`);
    colores.sombra = poner("sombra", colores.fondo);
    colores["resalte en sombra"] = poner("sombra", colores.resalte);
    for (const letra of ["tinta", "suave", "marca", "comentario", "texto", "numero", "clave", "metodo", "clase"]) {
      for (const detras of ["fondo", "franja", "resalte", "sombra", "resalte en sombra"]) {
        assert.ok(contraste(colores[letra], colores[detras]) >= 4.5, `${letra} sobre ${detras}, en ${nombre}`);
      }
    }
  }
});

test("la zona para pulsar un secreto crece sin que se vea ni tape lo demás que se pulsa", () => {
  const regla = (inicio) => estructura.slice(estructura.indexOf(inicio)).split("\n}")[0];
  const secreto = regla("\n.rt-secreto {");
  assert.match(secreto, /margin-inline: -4px;\s+padding: var\(--rt-dedo\) 4px;/, "El margen compensa el relleno: el texto no se mueve");
  assert.doesNotMatch(secreto, /background|border|outline/);
  assert.match(estructura, /:is\(\.rt-secreto__tapa, \.rt-enlace\),\s+\.rt-plegable__titulo,\s+label\.rt-casilla,\s+\.rt-casilla__zona \{\s+position: relative;\s+z-index: 1;/);
});

test("el contorno del difuminado depende de :has(): sin él, se queda el de siempre", () => {
  const reglas = [...estructura.matchAll(/([^{}]*rt-bloque--difuminado[^{}]*)\{([^}]*)\}/g)];
  assert.ok(reglas.some(([, selector, valores]) => /__llave:focus-visible \+/.test(selector) && /filter: none/.test(valores)));
  const nuevas = reglas.filter(([, selector]) => selector.includes(":has("));
  assert.equal(nuevas.length, 2);
  for (const [, selector] of nuevas) assert.match(selector, /:has\(\.rt-secreto__llave:focus-visible:not\(:checked\)\)/);
});
