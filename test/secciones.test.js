import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FUENTES } from "../src/fuentes.js";
import { renderizar, validar } from "../src/rotativa.js";

const breve = (id) => ({ id, tipo: "breve", datos: { titulo: `Título ${id}`, texto: "Texto." } });
const seccion = (cambios) => ({ id: "s1", columnas: [12], contenido: [[breve("a")]], ...cambios });
const edicion = (secciones, cambios) => ({ version: 1, plantilla: "secciones", secciones, ...cambios });
const ids = (html) => [...html.matchAll(/data-rt-bloque="([^"]*)"/g)].map(([, id]) => id);
const clase = (html) => /<section class="([^"]*)"/.exec(html)[1];

test("cada parte, sección y bloque lleva su marca para saber qué se ha pulsado", () => {
  const html = renderizar(edicion([seccion()], { cabecera: { nombre: "N" }, pie: { texto: "P" } }));
  assert.match(html, /data-rt-parte="cabecera".*data-rt-seccion="s1".*data-rt-bloque="a".*data-rt-parte="pie"/);
});

test("la cabecera y el pie son opcionales, y la lista de secciones puede estar vacía", () => {
  const html = renderizar(edicion([]));
  assert.doesNotMatch(html, /data-rt-parte|<header|<footer|<h1|rt-aviso|undefined/);
  assert.match(html, /<main class="rt-secciones__cuerpo"><\/main>/);
});

test("las columnas se escriben con sus proporciones y el contenido va en orden", () => {
  const html = renderizar(edicion([seccion({ columnas: [8, 4], contenido: [[breve("a"), breve("b")], [breve("c")]] })]));
  assert.match(html, /--rt-columnas:minmax\(0,8fr\) minmax\(0,4fr\)/);
  assert.deepEqual(ids(html), ["a", "b", "c"]);
});

test("con tres columnas y la central más ancha, la central se lee primero", () => {
  const contenido = [[breve("a")], [breve("b")], [breve("c")]];
  const central = renderizar(edicion([seccion({ columnas: [3, 6, 3], contenido })]));
  assert.deepEqual(ids(central), ["b", "a", "c"]);
  assert.match(clase(central), /rt-seccion--central/);
  for (const columnas of [[4, 4, 4], [5, 5, 2], [2, 4, 6]]) {
    const html = renderizar(edicion([seccion({ columnas, contenido })]));
    assert.deepEqual(ids(html), ["a", "b", "c"], String(columnas));
    assert.doesNotMatch(clase(html), /--central/);
  }
});

test("ningún bloque se pierde aunque las columnas estén mal", () => {
  const contenido = [[breve("a")], [breve("b")], [breve("c")]];
  for (const columnas of [[12], [6, 6], [], null, "x", [0, 12], ["6", 6], [1, 1, 1, 1, 8]]) {
    const html = renderizar(edicion([seccion({ columnas, contenido })]));
    assert.deepEqual(ids(html).sort(), ["a", "b", "c"], String(columnas));
  }
});

test("la sección lleva sus opciones, y una desconocida usa la de por defecto", () => {
  assert.equal(clase(renderizar(edicion([seccion()]))), "rt-seccion rt-seccion--normal");
  const opciones = { espacio: "amplio", linea: true, centrado: true, fondosColumnas: ["principal"] };
  assert.equal(
    clase(renderizar(edicion([seccion(opciones)]))),
    "rt-seccion rt-seccion--amplio rt-seccion--fondos rt-seccion--linea rt-seccion--centrada"
  );
  const raras = { espacio: "x", linea: "true", centrado: 1, fondosColumnas: ["red", null], fondo: "red" };
  assert.equal(renderizar(edicion([seccion(raras)])), renderizar(edicion([seccion()])));
});

test("el color de texto se elige según el fondo, y el que pone el usuario se respeta", () => {
  const colores = { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" };
  const estiloSeccion = (fondo) =>
    /<section[^>]*style="([^"]*)"/.exec(renderizar(edicion([seccion({ fondo })], { colores })))[1];
  assert.match(estiloSeccion("principal"), /--rt-papel:#1746c7.*--rt-tinta:#ffffff.*--rt-acento:#ffffff/);
  assert.match(estiloSeccion("secundario"), /--rt-papel:#ffe9a8.*--rt-tinta:#10182b.*--rt-acento:#1746c7/);
  const ilegible = { ...breve("a"), estilo: { color: "papel" } };
  assert.match(renderizar(edicion([seccion({ contenido: [[ilegible]] })], { colores })), /data-rt-bloque="a" style="--rt-tinta:#ffffff;/);
});

test("el estilo de un bloque se escribe en variables", () => {
  const conEstilo = (tipo, datos, estilo) => {
    const html = renderizar(edicion([seccion({ contenido: [[{ id: "a", tipo, datos, estilo }]] })]));
    return /<div class="([^"]*)" data-rt-bloque="a"(?: style="([^"]*)")?>/.exec(html).slice(1);
  };
  const titular = (estilo) => conEstilo("titular", { titulo: "T" }, estilo);
  assert.deepEqual(titular({ tamano: 58, alineacion: "centro", negrita: false, cursiva: true }), [
    "rt-bloque",
    "--rt-tamano:58;--rt-alineacion:center;--rt-peso:400;--rt-inclinacion:italic;--rt-letras:1",
  ]);
  assert.match(titular({ alineacion: "justificado" })[1], /^--rt-alineacion:justify;--rt-guiones:auto;--rt-letras:1$/);
  assert.match(titular({ fuente: "bodoni" })[1], /--rt-fuente-titular:&quot;Bodoni Moda&quot;.*--rt-peso-titular:600/);
  for (const estilo of [undefined, null, {}, "x", { tamano: 200, color: "red", fuente: "Arial", fondo: "principal" }]) {
    assert.deepEqual(titular(estilo), ["rt-bloque", "--rt-letras:1"]);
  }
  const recuadro = conEstilo("recuadro", { titulo: "T", contenido: [{ texto: "x" }] }, { fondo: "principal" });
  assert.equal(recuadro[0], "rt-bloque rt-bloque--fondo");
});

test("sin plantilla, se usa secciones solo si hay secciones y no hay bloques", () => {
  const { plantilla, ...sinNombre } = edicion([seccion()]);
  assert.equal(renderizar(sinNombre), renderizar({ plantilla, ...sinNombre }));

  // Con los dos campos se dibuja clasica, como en la 0.1, que ignoraba un campo desconocido.
  const clasica = { version: 1, cabecera: { nombre: "N" }, bloques: [{ ...breve("b"), zona: "principal" }] };
  for (const bloques of [clasica.bloques, []]) {
    const html = renderizar({ ...clasica, bloques, secciones: [seccion()] });
    assert.equal(html, renderizar({ ...clasica, bloques }));
    assert.match(html, /class="rt-clasica"/);
  }
  assert.match(validar({ ...clasica, secciones: [seccion()] })[0], /^secciones: este campo solo existe en la plantilla "secciones"/);
  assert.match(renderizar({ version: 1, cabecera: { nombre: "N" } }), /class="rt-clasica"/);
});

test("la negrita, la cursiva y el texto en caslon usan su versión con negrita dibujada", () => {
  const variables = (estilo, fuentes) => {
    const bloque = { id: "a", tipo: "titular", datos: { titulo: "T" }, estilo };
    return /data-rt-bloque="a" style="([^"]*)"/.exec(renderizar(edicion([seccion({ contenido: [[bloque]] })], { fuentes })))[1];
  };
  assert.match(variables({ fuente: "caslon" }), /--rt-fuente-titular:&quot;Libre Caslon Display.*--rt-fuente-texto:&quot;Libre Caslon Text/);
  for (const estilo of [{ negrita: true }, { cursiva: true }]) {
    assert.match(variables({ ...estilo, fuente: "caslon" }), /--rt-fuente-titular:&quot;Libre Caslon Text/);
    assert.match(variables(estilo, { titulos: "caslon" }), /--rt-fuente-titular:&quot;Libre Caslon Text/);
    assert.doesNotMatch(variables(estilo, { titulos: "bodoni" }), /fuente-titular/);
  }
  assert.doesNotMatch(variables({ negrita: false }, { titulos: "caslon" }), /fuente-titular/);
  assert.match(renderizar(edicion([], { fuentes: { textos: "caslon" } })), /--rt-fuente-texto:&quot;Libre Caslon Text/);
});

test("cada fuente tiene familia con alternativas, peso y dirección de Google Fonts", () => {
  for (const [nombre, { familia, peso, direccion }] of Object.entries(FUENTES)) {
    assert.match(familia, /, (serif|sans-serif|monospace|cursive)$/, nombre);
    assert.ok([400, 600, 700, 800].includes(peso), nombre);
    assert.match(direccion, /^https:\/\/fonts\.googleapis\.com\/css2\?family=[\w+:,;@.]+(&family=[\w+:,;@.]+)?&display=swap$/, nombre);
  }
});

test("una sección larga lleva su clase, para los navegadores que solo parten esas", () => {
  const larga = (bloque, columnas = [12]) => /rt-seccion--larga/.test(renderizar(edicion([seccion({ columnas, contenido: [[{ id: "a", ...bloque }]] })])));
  const texto = (letras) => ({ tipo: "texto", datos: { texto: "a ".repeat(letras / 2) } });
  const tabla = (filas) => ({ tipo: "tabla", datos: { filas: Array(filas).fill(["a", "b"]) } });
  assert.deepEqual([texto(600), texto(6000), tabla(4), tabla(40)].map((bloque) => larga(bloque)), [false, true, false, true]);
  assert.equal(larga(texto(1200)), false);
  assert.equal(larga(texto(1200), [3, 9]), true);
  assert.equal(larga({ tipo: "codigo", datos: { codigo: "a\n".repeat(40) } }), true);
  assert.equal(larga({ tipo: "foto", datos: { alternativo: "A", imagen: `data:image/png;base64,${"A".repeat(90000)}` } }), false);
});

/** Lo que hay dentro del primer bloque de llaves que empieza así. */
function bloqueCss(inicio) {
  const css = readFileSync(new URL("../src/rotativa.css", import.meta.url), "utf8");
  const desde = css.indexOf(inicio);
  assert.ok(desde >= 0, `Falta ${inicio}`);
  let abiertas = 0;
  for (let i = css.indexOf("{", desde); i < css.length; i++) {
    if (css[i] === "{") abiertas++;
    if (css[i] === "}" && --abiertas === 0) return css.slice(desde, i);
  }
  assert.fail(`${inicio} no se cierra`);
}

// Las pruebas no abren un navegador: estas vigilan que no se pierdan las reglas de las que depende el corte de las hojas.
test("al imprimir, las secciones se pueden partir solo donde el navegador sabe hacerlo bien", () => {
  const css = bloqueCss("@supports (box-decoration-break: clone) and (not (-moz-appearance: none))");
  assert.match(css, /@media print \{\s+\.rt-seccion\.rt-seccion \{\s+break-inside: auto;/);
  // El aire, en las columnas: en la sección, Chrome dejaría una franja de color vacía al pie.
  assert.match(css, /\.rt-seccion:not\(\.rt-seccion--fondos\) \{\s+padding-block: 0;/);
  assert.match(css, /\.rt-seccion:not\(\.rt-seccion--fondos\) > \.rt-seccion__columna \{\s+padding-block: var\(--rt-aire\);/);
  assert.match(css, /\.rt-seccion\[style\*="--rt-papel"\] > \.rt-seccion__columna,\s+\.rt-seccion--fondos > \.rt-seccion__columna \{\s+box-decoration-break: clone;/);
  assert.match(css, /\.rt-secciones \.rt-titular \{\s+break-inside: avoid;/);
  assert.doesNotMatch(css, /@media (?!print)/);
  // Los demás conservan la regla de antes.
  assert.match(bloqueCss("  /* Sin lo que hace falta para partirla bien"), /\.rt-seccion:not\(\.rt-seccion--larga\) \{\s+break-inside: avoid;/);
});

test("una sección con color, y solo ella, lleva el atributo con el que el CSS repite su aire", () => {
  const abre = (cambios) => /<section[^>]*>/.exec(renderizar(edicion([seccion(cambios)])))[0];
  assert.match(abre({ fondo: "secundario" }), /style="[^"]*--rt-papel/);
  assert.doesNotMatch(abre({}), /--rt-papel/);
  assert.match(abre({ fondosColumnas: ["secundario"] }), /rt-seccion--fondos/);
});

test("al imprimir, un código va entero con sus notas, también en Firefox", () => {
  const regla = /\.rt-codigo:has\(\.rt-codigo__nota\):not\(:has\(\.rt-codigo__linea:nth-child\(46\)\)\) \{\s+break-inside: avoid;/;
  for (const inicio of ["@supports (box-decoration-break: clone) and", "@supports (-moz-appearance: none)"]) assert.match(bloqueCss(inicio), regla);
});

test("un bloque de letra grande dice cuántas letras tiene su palabra más larga", () => {
  const html = renderizar(edicion([seccion({ contenido: [[{ id: "a", tipo: "palabra", datos: { palabra: "bonjour à tous", significado: "hola" } }, breve("b")]] })]));
  assert.match(html, /data-rt-bloque="a" style="--rt-letras:7"/);
  assert.match(html, /data-rt-bloque="b">/);
});

test("colorDatos solo cambia las barras o la línea, y solo en una gráfica", () => {
  const estiloDe = (tipo, estilo) => {
    const datos = tipo === "grafica" ? { datos: [{ nombre: "A", valor: 1 }] } : { titulo: "T", texto: "T" };
    const html = renderizar(edicion([seccion({ contenido: [[{ id: "a", tipo, datos, estilo }]] })]));
    return html.match(/data-rt-bloque="a"(?: style="([^"]*)")?/)[1] ?? "";
  };
  assert.equal(estiloDe("grafica", { colorDatos: "#c2410c" }), "--rt-color-datos:#c2410c");
  assert.match(estiloDe("grafica", { color: "#8a3b12", colorDatos: "#c2410c" }), /--rt-acento:#8a3b12;--rt-color-datos:#c2410c$/);
  assert.match(estiloDe("grafica", { colorDatos: "principal" }), /^--rt-color-datos:#[0-9a-f]{6}$/);
  for (const colorDatos of ["", null, "red"]) assert.equal(estiloDe("grafica", { colorDatos }), "");
  assert.equal(estiloDe("breve", { colorDatos: "#c2410c" }), "");
});

/** Variables que renderizar escribe en un bloque suelto. */
function variablesDe(tipo, datos, estilo, cambios, cambiosSeccion) {
  const bloque = { id: "a", tipo, datos, ...(estilo ? { estilo } : {}) };
  const html = renderizar(edicion([seccion({ contenido: [[bloque]], ...cambiosSeccion })], cambios));
  return /data-rt-bloque="a"(?: style="([^"]*)")?>/.exec(html)[1] ?? "";
}

test("con una fuente sin negrita, la página no deja que el navegador la invente y la cambia por un rotulador", () => {
  const texto = { texto: "Hola **mundo**" };
  assert.match(variablesDe("texto", texto, { fuente: "patrick-hand" }), /--rt-sintesis:none.*--rt-rotulador:#[0-9a-f]{6}/);
  assert.doesNotMatch(variablesDe("texto", texto, { fuente: "lexend" }), /sintesis|rotulador/);
  assert.doesNotMatch(variablesDe("texto", texto), /sintesis|rotulador/);
  const aMano = { fuentes: { textos: "patrick-hand" } };
  assert.match(renderizar(edicion([], aMano)), /--rt-sintesis:none/);
  assert.match(variablesDe("texto", texto, undefined, aMano), /--rt-rotulador/);
  assert.match(variablesDe("texto", texto, { fuente: "lexend" }, aMano), /--rt-sintesis:auto/);
  assert.doesNotMatch(variablesDe("texto", texto, { fuente: "lexend" }, aMano), /rotulador/);
});

test("una fuente ancha dice cuánto ocupa, para que el título quepa en el papel", () => {
  assert.match(variablesDe("titular", { titulo: "T" }, { fuente: "press-start" }), /--rt-ancho-letra:1.02/);
  assert.doesNotMatch(variablesDe("titular", { titulo: "T" }, { fuente: "lexend" }), /ancho-letra/);
  assert.match(variablesDe("titular", { titulo: "T" }, { fuente: "lexend" }, { fuentes: { titulos: "press-start" } }), /--rt-ancho-letra:0.62/);
});

test("la banda y el rotulador toman su color del fondo que tienen detrás", () => {
  const colores = { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" };
  const con = (forma, estilo, fondo) => variablesDe("titular", { titulo: "T", forma }, estilo, { colores }, { fondo });
  assert.match(con("banda"), /--rt-forma-fondo:#1746c7;--rt-forma-tinta:#ffffff/);
  assert.match(con("banda", null, "principal"), /--rt-forma-fondo:#ffe9a8;--rt-forma-tinta:#10182b/);
  assert.match(con("banda", { fondo: "tinta", color: "secundario" }), /--rt-forma-fondo:#10182b;--rt-forma-tinta:#ffe9a8/);
  assert.match(con("marcador"), /--rt-forma-fondo:#ffe9a8/);
  // En un titular, el fondo nunca es el de toda la caja, y sin esas formas no se dibuja.
  assert.doesNotMatch(con("banda", { fondo: "tinta" }), /--rt-papel/);
  assert.doesNotMatch(con("normal", { fondo: "tinta" }), /forma-fondo|--rt-papel/);
});

test("la alineación decide a qué lados va la línea de un filete", () => {
  const con = (alineacion) => variablesDe("filete", { forma: "texto", texto: "T" }, { alineacion });
  assert.match(con("izquierda"), /--rt-antes:0;--rt-despues:1/);
  assert.match(con("centro"), /--rt-antes:1;--rt-despues:1/);
  assert.match(con("derecha"), /--rt-antes:1;--rt-despues:0/);
});

test("la alineación decide el lado de la línea de un titular, sea cual sea su nivel", () => {
  const con = (alineacion, nivel) => {
    const bloque = { id: "a", tipo: "titular", datos: { titulo: "T", forma: "linea", nivel }, estilo: { alineacion } };
    return /rt-titular--linea rt-titular--(\w+)"/.exec(renderizar(edicion([seccion({ contenido: [[bloque]] })])))[1];
  };
  for (const nivel of [1, 2, 3]) {
    for (const lado of ["izquierda", "centro", "derecha"]) assert.equal(con(lado, nivel), lado);
    for (const otra of [undefined, "justificado", 5]) assert.equal(con(otra, nivel), "izquierda");
  }
});

test("cada fuente nueva tiene su interlineado, y las de antes usan el de cada componente", () => {
  const nuevas = Object.keys(FUENTES).slice(11);
  assert.equal(nuevas.length, 15);
  for (const [nombre, { interlineado }] of Object.entries(FUENTES)) {
    if (!nuevas.includes(nombre)) assert.equal(interlineado, undefined, nombre);
    else assert.ok(interlineado >= 1.1 && interlineado <= 1.4, nombre);
  }
  const titular = (fuente, titulos) => variablesDe("titular", { titulo: "T" }, { fuente }, titulos ? { fuentes: { titulos } } : {});
  assert.match(titular("lexend"), /--rt-interlineado:1.24/);
  assert.doesNotMatch(titular("bodoni"), /interlineado/);
  // Un bloque con una fuente antigua no hereda el interlineado de la nueva de la página.
  assert.match(titular("bodoni", "lexend"), /--rt-interlineado:0/);
  assert.match(renderizar(edicion([], { fuentes: { titulos: "lexend" } })), /--rt-interlineado:1.24/);
});

test("colorIcono solo cambia el icono de un filete", () => {
  assert.match(variablesDe("filete", { forma: "icono" }, { colorIcono: "#aa2211" }), /--rt-color-icono:#aa2211/);
  assert.doesNotMatch(variablesDe("titular", { titulo: "T" }, { colorIcono: "#aa2211" }), /color-icono/);
});

test("la forma de una cita toma su color del fondo que tiene detrás, también dentro de un artículo", () => {
  const colores = { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" };
  const con = (forma, estilo, fondo) => variablesDe("cita", { texto: "T", forma }, estilo, { colores }, { fondo });
  assert.match(con("color"), /--rt-forma-fondo:#1746c7;--rt-forma-tinta:#ffffff/);
  assert.match(con("color", null, "principal"), /--rt-forma-fondo:#ffe9a8;--rt-forma-tinta:#10182b/);
  assert.match(con("globo"), /--rt-forma-fondo:#ffe9a8;--rt-forma-tinta:#10182b/);
  assert.match(con("globo-borde", null, "secundario"), /--rt-forma-fondo:#ffe9a8;--rt-forma-tinta:#10182b/);
  assert.match(con("globo", { fondo: "tinta" }), /--rt-forma-fondo:#10182b;--rt-forma-tinta:#ffffff/);
  assert.doesNotMatch(con("lineas", { fondo: "tinta" }), /forma-fondo|--rt-papel/);
  const deArticulo = variablesDe("articulo", { parrafos: ["P"], cita: { texto: "T", forma: "color" } }, null, { colores }, {});
  assert.match(deArticulo, /--rt-forma-fondo:#1746c7;--rt-forma-tinta:#ffffff/);
});

test("los colores de los signos solo se escriben en las listas que los usan", () => {
  const con = (datos) => variablesDe("lista", { puntos: ["a"], ...datos }, null, {}, {}) ?? "";
  assert.match(con({ forma: "check" }), /--rt-bien:#[0-9a-f]{6}$/);
  assert.match(con({ forma: "check", puntos: ["a", { texto: "b", marca: "equis" }] }), /--rt-bien:#\w{6};--rt-mal:#\w{6}$/);
  assert.match(con({ forma: "casillas", marca: "equis" }), /--rt-mal/);
  assert.match(con({ forma: "estrellas" }), /--rt-estrella/);
  assert.doesNotMatch(con({ forma: "romanos" }), /--rt-(bien|mal|estrella)/);
  assert.doesNotMatch(con({ marca: "check" }), /--rt-(bien|mal|estrella)/);
});

test("secreto elige cómo se ve lo tapado, solo donde hay marcas", () => {
  const clases = (tipo, datos, secreto) =>
    renderizar(edicion([seccion({ contenido: [[{ id: "b", tipo, datos, estilo: { secreto } }]] })])).match(/<div class="(rt-bloque[^"]*)"/)[1];
  assert.equal(clases("texto", { texto: "||a||" }, "hueco"), "rt-bloque rt-bloque--hueco");
  assert.equal(clases("lista", { puntos: ["||a||"] }, "difuminado"), "rt-bloque rt-bloque--difuminado");
  assert.equal(clases("tabla", { filas: [["||a||"]] }, "tapado"), "rt-bloque");
  assert.equal(clases("texto", { texto: "a" }, "borroso"), "rt-bloque");
  assert.equal(clases("titular", { titulo: "a" }, "hueco"), "rt-bloque");
});

test("colorVariacion solo cambia la variación de una cifra", () => {
  assert.match(variablesDe("cifra", { valor: 1, variacion: "+2" }, { colorVariacion: "#0b6b55" }, {}, {}), /--rt-color-variacion:#0b6b55/);
  assert.doesNotMatch(variablesDe("lista", { puntos: ["a"] }, { colorVariacion: "#0b6b55" }, {}, {}) ?? "", /variacion/);
});

test("un destacado toma el fondo y el color de su icono, salvo que el estilo diga otra cosa", () => {
  const colores = { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" };
  const con = (icono, estilo) => variablesDe("destacado", { texto: "T", icono }, estilo, { colores }, {});
  assert.match(con("aviso"), /--rt-color-icono:#b42318/);
  assert.match(con("aviso"), /--rt-papel:#fde7e3/);
  assert.match(con("atomo"), /--rt-color-icono:#1746c7.*--rt-papel:#ffe9a8|--rt-papel:#ffe9a8.*--rt-color-icono:#1746c7/);
  assert.match(con("aviso", { fondo: "tinta", colorIcono: "secundario" }), /--rt-color-icono:#ffe9a8/);
  assert.match(con("aviso", { fondo: "tinta" }), /--rt-papel:#10182b/);
});

test("el borde de un recuadro es el elegido o uno que se ve sobre lo que tiene detrás", () => {
  const colores = { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" };
  const con = (forma, estilo, seccion = {}) =>
    variablesDe("recuadro", { titulo: "T", contenido: [{ texto: "T" }], forma }, estilo, { colores }, seccion) ?? "";
  assert.match(con("redondeado"), /--rt-color-borde:#1746c7/);
  assert.match(con("fino"), /--rt-color-borde:#10182b/);
  assert.match(con("fino", null, { fondo: "tinta" }), /--rt-color-borde:#ffffff/);
  assert.match(con("fino", { colorBorde: "secundario", grosor: 4 }), /--rt-color-borde:#ffe9a8;--rt-grosor-borde:4px/);
  assert.match(con("doblada"), /--rt-papel:#ffe9a8/);
  assert.doesNotMatch(con("doble"), /borde/);
  assert.doesNotMatch(con("doble", { grosor: 99 }), /borde/);
});

test("un código respeta su color y su fondo, y adapta los demás para que se lean", () => {
  const con = (estilo, cambios) => renderizar(edicion([seccion({ contenido: [[{ id: "a", tipo: "codigo", datos: { codigo: "a", texto: "T" }, estilo }]], ...cambios })]));
  const marca = (html) => /data-rt-bloque="a"[^>]*>/.exec(html)[0];
  assert.doesNotMatch(marca(con({})), /style=/);
  assert.match(con({ tema: "oscuro" }), /rt-codigo--oscuro/);
  assert.match(con({ color: "#ffffff" }), /rt-codigo--oscuro/);
  const propio = con({ fondo: "#1746c7", tema: "claro" });
  assert.match(marca(propio), /--rt-codigo-fondo:#1746c7/);
  assert.match(marca(propio), /--rt-codigo-clave:#/);
  assert.doesNotMatch(propio, /rt-codigo--oscuro/);
  assert.match(marca(con({ color: "#8a4b00" })), /--rt-codigo-letra:#8a4b00/);
  assert.match(con({ numeros: true, cabecera: false }), /rt-codigo--numeros/);
});

test("el gris de los iconos de una bibliografía depende del fondo, y un color puede ser de la edición", () => {
  const con = (obra, cambios) => renderizar(edicion([seccion({ contenido: [[{ id: "a", tipo: "referencias", datos: { lista: [{ titulo: "T", ...obra }] } }]], ...cambios })]));
  assert.doesNotMatch(con({}, { fondo: "tinta" }), /gris-icono/);
  assert.match(con({ icono: "libro" }), /--rt-gris-icono:#596273/);
  assert.doesNotMatch(con({ icono: "libro" }, { fondo: "tinta" }), /--rt-gris-icono:#596273/);
  assert.match(con({ icono: "libro", colorIcono: "#0b6646" }), /--rt-color-icono:#0b6646/);
  assert.doesNotMatch(con({ icono: "libro", colorIcono: "principal" }), /icono:principal/);
});

test("los ajustes de una tabla son independientes, y uno mal escrito no hace nada", () => {
  const tabla = (estilo, datos = {}) =>
    renderizar(edicion([seccion({ contenido: [[{ id: "b", tipo: "tabla", datos: { filas: [["A", "B"], ["1", "2"]], ...datos }, estilo }]] })]));
  const clases = (...datos) => tabla(...datos).match(/<div class="rt-bloque([^"]*)"/)[1].replaceAll("rt-bloque--", "").trim();
  assert.equal(clases({}), "");
  assert.equal(clases({ lineasFilas: false }), "sin-lineas");
  assert.equal(clases({ lineasColumnas: true }), "columnas celdas");
  assert.equal(clases({ borde: true }), "borde celdas");
  assert.equal(clases({ colorCabecera: "principal" }), "cabecera celdas");
  assert.equal(clases({ colorColumna: "principal" }), "columna celdas");
  assert.equal(clases({ filasAlternas: true }), "alternas celdas");
  assert.equal(clases({ resaltarFila: true }), "resaltar celdas");
  assert.equal(clases({ fondo: "secundario" }), "fondo");
  assert.equal(clases({ lineasFilas: true, borde: "sí", colorCabecera: "red", resaltarFila: 1 }), "");
  // Un color de cabecera no se pone en una fila que no lo es.
  assert.equal(clases({ colorCabecera: "principal", colorColumna: "principal" }, { cabeceras: "fila" }), "cabecera celdas");
  assert.equal(clases({ colorCabecera: "principal", colorColumna: "principal" }, { cabeceras: "ninguna" }), "");
  assert.match(tabla({ resaltarFila: true }), /<thead><tr><th.*<tbody><tr tabindex="0">/);
  assert.doesNotMatch(tabla({}), /tabindex/);
  assert.equal(tabla({ lineasFilas: true }), tabla({}));
});

test("con una fuente solo para títulos, el antetítulo toma la de los textos, y con las demás no cambia", () => {
  const titular = (estilo) => ({ id: "a", tipo: "titular", datos: { antetitulo: "Ciencia", titulo: "T" }, ...(estilo ? { estilo } : {}) });
  const html = (fuentes, bloque) => renderizar(edicion([seccion({ contenido: [[bloque]] })], { fuentes }));
  const antetitulos = (texto) => [...texto.matchAll(/--rt-fuente-antetitulo:([^;"]*)/g)].map(([, familia]) => familia.replaceAll("&quot;", '"'));
  const textos = FUENTES.lexend.familia;

  for (const [nombre, { soloTitulos }] of Object.entries(FUENTES)) {
    assert.deepEqual(antetitulos(html({ titulos: nombre, textos: "lexend" }, titular())), soloTitulos ? [textos] : [], `edición con ${nombre}`);
    assert.deepEqual(antetitulos(html({ textos: "lexend" }, titular({ fuente: nombre }))), soloTitulos ? [textos] : [], `bloque con ${nombre}`);
  }
  // Un bloque con una fuente normal en una edición de adorno vuelve a la suya, y uno que no es un titular no la escribe.
  assert.deepEqual(antetitulos(html({ titulos: "bangers", textos: "lexend" }, titular({ fuente: "bodoni" }))), [textos, "initial"]);
  assert.deepEqual(antetitulos(html({ textos: "lexend" }, { ...breve("a"), estilo: { fuente: "bangers" } })), []);
});

test("la sombra de un recuadro se ve sobre la página, y un hueco la separa si se parece a él", () => {
  const con = (estilo, datos = {}) =>
    renderizar({
      version: 1, plantilla: "secciones", colores: { principal: "#1d3d6b", secundario: "#dcd8cc", papel: "#efeeea", tinta: "#161616" },
      secciones: [{ id: "s", columnas: [12], contenido: [[{ id: "b", tipo: "recuadro", datos: { titulo: "T", forma: "sombra", contenido: [{ texto: "T" }], ...datos }, estilo }]] }],
    });
  assert.match(con({ fondo: "principal" }), /--rt-color-sombra:#161616;--rt-hueco-sombra:#efeeea/);
  assert.match(con({ fondo: "papel" }), /--rt-color-sombra:#1d3d6b[;"]/);
  assert.doesNotMatch(con({ fondo: "papel" }), /hueco-sombra/);
  assert.match(con({ colorSombra: "secundario" }), /--rt-color-sombra:#dcd8cc/);
  assert.match(con({ colorSombra: "#b42318", fondo: "principal" }), /--rt-color-sombra:#b42318;--rt-hueco-sombra/);
  assert.doesNotMatch(con({ colorSombra: "principal" }, { forma: "fino" }), /sombra/);
  assert.doesNotMatch(con({ colorSombra: "red;}" }), /red/);
});
