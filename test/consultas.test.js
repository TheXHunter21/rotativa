import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { avisos, fuentesDe, validar } from "../src/rotativa.js";

const demo = JSON.parse(readFileSync(new URL("../demo/edicion.json", import.meta.url)));
const bloque = (tipo, datos, estilo) => ({ id: "b", tipo, datos, ...(estilo ? { estilo } : {}) });
const breve = (estilo, texto = "Texto.") => bloque("breve", { titulo: "T", texto }, estilo);
const edicion = (contenido, seccion, cambios) => ({
  version: 1,
  plantilla: "secciones",
  colores: { principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" },
  secciones: [{ id: "s", columnas: [12], contenido: [contenido], ...seccion }],
  ...cambios,
});
const tipos = (...datos) => avisos(edicion(...datos)).map(({ id, tipo }) => `${id} ${tipo}`);

test("una edición bien terminada no tiene avisos", () => {
  assert.deepEqual(avisos(edicion([breve()], {}, { cabecera: { nombre: "N" }, pie: { texto: "P" } })), []);
});

test("avisa de un color que se lee mal sobre el fondo que tiene detrás", () => {
  const [aviso] = avisos(edicion([breve({ color: "secundario" })]));
  assert.deepEqual(aviso, {
    id: "b",
    tipo: "contraste",
    mensaje: "El texto se lee mal sobre su fondo: tiene un contraste de 1,2:1 y necesita 4,5:1.",
  });
  assert.deepEqual(tipos([breve({ color: "secundario" })], { fondo: "principal" }), []);
  assert.deepEqual(tipos([breve({ color: "principal" })], { fondo: "principal" }), ["b contraste"]);
  assert.deepEqual(tipos([breve({ color: "principal" })], { fondo: "secundario", fondosColumnas: ["principal"] }), ["b contraste"]);
  assert.deepEqual(tipos([breve({ color: "principal", fondo: "principal" })]), []);
  const codigo = (estilo) => tipos([bloque("codigo", { codigo: "a" }, estilo)]);
  assert.deepEqual(codigo({ color: "principal", fondo: "principal" }), ["b contraste"]);
  assert.deepEqual(codigo({ fondo: "principal" }), []);
  assert.deepEqual(codigo({ color: "papel" }), []);
  assert.deepEqual(codigo({ color: "papel", tema: "claro" }), ["b contraste"]);
});

test("la letra grande necesita menos contraste", () => {
  const con = (tamano) => tipos([bloque("titular", { titulo: "T" }, { color: "#888888", tamano })]);
  assert.deepEqual(con(24), []);
  assert.deepEqual(con(20), ["b contraste"]);
  assert.deepEqual(con(undefined), ["b contraste"]);
});

test("un filete no tiene texto: solo avisa si la línea casi no se ve", () => {
  const filete = (estilo) => avisos(edicion([bloque("filete", {}, estilo)]));
  assert.deepEqual(filete({ color: "secundario" }), [
    { id: "b", tipo: "contraste", mensaje: "La línea casi no se ve sobre su fondo: tiene un contraste de 1,2:1 y necesita 1,5:1." },
  ]);
  // Sobre blanco, #d2d2d2 da 1,51:1 y #d4d4d4, 1,48:1.
  assert.deepEqual(filete({ color: "#d2d2d2" }), []);
  assert.equal(filete({ color: "#d4d4d4", tamano: 24 }).length, 1);
  assert.deepEqual(filete(undefined), []);
});

test("avisa del color de las barras o la línea de una gráfica, aparte del de sus textos", () => {
  const datos = { datos: [{ nombre: "A", valor: 1 }] };
  const con = (estilo, seccion) => avisos(edicion([bloque("grafica", datos, estilo)], seccion)).map(({ mensaje }) => mensaje);
  const deDatos = "Las barras o la línea de la gráfica se ven mal sobre su fondo: tienen un contraste de 1,2:1 y necesitan 3:1.";
  assert.deepEqual(con({ colorDatos: "secundario" }), [deDatos]);
  assert.deepEqual(con({ colorDatos: "#888888" }), []);
  assert.deepEqual(con({ colorDatos: "secundario" }, { fondo: "principal" }), []);
  const [texto, barras] = con({ color: "secundario", colorDatos: "secundario" });
  assert.match(texto, /^El texto se lee mal/);
  assert.equal(barras, deDatos);
  assert.deepEqual(tipos([breve({ colorDatos: "secundario" })]), []);
});

test("avisa de los colores de la cabecera y del pie", () => {
  const partes = { cabecera: { nombre: "N", aspecto: { color: "papel" } }, pie: { texto: "P", fondo: "tinta", color: "tinta" } };
  assert.deepEqual(tipos([breve()], {}, partes), ["cabecera contraste", "pie contraste"]);
});

test("avisa de las imágenes sin poner o sin descripción", () => {
  assert.deepEqual(avisos(edicion([bloque("foto", { alternativo: "Un faro" })])), [
    { id: "b", tipo: "imagen", mensaje: "La imagen está sin poner." },
  ]);
  for (const datos of [{ imagen: "a.png" }, { imagen: "a.png", alternativo: " " }]) {
    assert.deepEqual(avisos(edicion([bloque("foto", datos)])), [
      { id: "b", tipo: "imagen", mensaje: "La imagen no tiene descripción: escribe en alternativo qué se ve." },
    ]);
  }
  assert.deepEqual(tipos([bloque("foto", { imagen: "a.png", alternativo: "Un faro" })]), []);
  assert.deepEqual(tipos([bloque("articulo", { titulo: "T", parrafos: ["P"], foto: {} })]), ["b imagen", "b imagen"]);
  assert.deepEqual(tipos([breve()], {}, { cabecera: { nombre: "N", logos: [{ imagen: "a.png" }] } }), ["cabecera imagen"]);
});

test("avisa de los textos entre corchetes sin completar, pero no de los enlaces", () => {
  const huecos = (texto) => avisos(edicion([breve(undefined, texto)])).map(({ mensaje }) => mensaje);
  assert.deepEqual(huecos("Por [tu nombre]."), ["Falta completar [tu nombre]."]);
  assert.deepEqual(huecos("[a] [b] [a] [c] [d]"), ["Falta completar [a], [b], [c] y 1 más."]);
  assert.deepEqual(huecos("[tu nombre](pendiente)"), ["Falta completar [tu nombre]."]);
  for (const texto of ["[web](https://a.es/x_(y))", "[yo](mailto:a@b.es)", "[1]", "[0, 1]", "[]", "[sin cerrar", "[…]"]) {
    assert.deepEqual(huecos(texto), [], texto);
  }
  assert.deepEqual(tipos([bloque("codigo", { codigo: "a[i] = b[j]" })]), []);
  assert.deepEqual(tipos([bloque("formula", { piezas: [{ pieza: "texto", texto: "[a, b]" }] })]), []);
  assert.deepEqual(tipos([bloque("tabla", { filas: [["A"], ["[dato]"]] })]), ["b hueco"]);
});

test("avisa de las secciones sin bloques", () => {
  assert.deepEqual(avisos(edicion([])), [{ id: "s", tipo: "vacia", mensaje: "Esta sección no tiene ningún bloque." }]);
  assert.deepEqual(tipos([], { columnas: [6, 6], contenido: [[], [breve()]] }), []);
});

test("avisos sirve también para la plantilla clasica y no se mezcla con validar", () => {
  const clasica = { version: 1, cabecera: { nombre: "[Nombre]" }, bloques: [{ ...bloque("foto", { alternativo: "Un faro" }), zona: "principal" }] };
  assert.deepEqual(validar(clasica), []);
  assert.deepEqual(avisos(clasica).map(({ id, tipo }) => `${id} ${tipo}`), ["cabecera hueco", "b imagen"]);
});

test("avisos y fuentesDe aguantan una edición mal escrita o enorme", { timeout: 20000 }, () => {
  for (const rara of [undefined, null, "x", 5, [], {}, { secciones: "x" }, { secciones: [null, {}, { contenido: 5 }, { contenido: [5, [6]] }] }]) {
    assert.ok(Array.isArray(avisos(rara)));
    assert.ok(Array.isArray(fuentesDe(rara)));
  }
  assert.equal(avisos({ secciones: [{ id: { a: 1 }, contenido: [] }] })[0].id, null);
  let hondo = "[hueco]";
  for (let i = 0; i < 50000; i++) hondo = [hondo];
  assert.equal(avisos(edicion([bloque("breve", { titulo: hondo })])).length, 1);
  const inicio = performance.now();
  for (const trozo of ["[", "[a", "[a](", "[a](https://a.es", "]", "[a]"]) avisos(edicion([breve(undefined, trozo.repeat(200000))]));
  assert.ok(performance.now() - inicio < 10000);
});

test("fuentesDe devuelve solo las fuentes que se usan, sin repetir", () => {
  const nombres = (datos) => fuentesDe(datos).map((direccion) => /family=([^:&]+)/.exec(direccion)[1]);
  assert.deepEqual(nombres(edicion([breve()])), ["Old+Standard+TT", "Source+Serif+4"]);
  const completa = edicion([breve({ fuente: "bodoni" }), breve({ fuente: "stix" }), bloque("formula", { piezas: [] })], {}, {
    fuentes: { titulos: "stix", textos: "stix" },
    cabecera: { nombre: "N", aspecto: { fuente: "gotica" } },
  });
  assert.deepEqual(nombres(completa), ["STIX+Two+Text", "UnifrakturMaguntia", "Bodoni+Moda", "STIX+Two+Math"]);
  for (const direccion of fuentesDe(completa)) assert.match(direccion, /^https:\/\/fonts\.googleapis\.com\/css2\?family=[\w+:,@.;&=]+&display=swap$/);
  assert.deepEqual(nombres(edicion([breve({ fuente: "https://x.es/a.css" })], {}, { fuentes: { titulos: "constructor" } })), ["Old+Standard+TT", "Source+Serif+4"]);
});

test("fuentesDe pide la letra del código si hay alguno, en un bloque o en una frase", () => {
  const pide = (...contenido) => fuentesDe(edicion(contenido)).some((direccion) => direccion.includes("JetBrains+Mono"));
  assert.equal(pide(breve()), false);
  assert.equal(pide(bloque("texto", { texto: "Un `texto`." })), true);
  assert.equal(pide(bloque("codigo", { codigo: "a" })), true);
});

test("avisa del color del icono de una obra", () => {
  const obra = (cambios) => tipos([bloque("referencias", { lista: [{ titulo: "T", ...cambios }] })]);
  assert.deepEqual(obra({ icono: "libro", colorIcono: "secundario" }), ["b contraste"]);
  assert.deepEqual(obra({ icono: "libro", colorIcono: "principal" }), []);
  assert.deepEqual(obra({ colorIcono: "secundario" }), []);
});

test("fuentesDe incluye las del tema en la plantilla clasica", () => {
  const familias = (rotulo) => fuentesDe({ ...demo, estilo: { rotulo } }).join(" ");
  assert.match(familias("gotica"), /Unifraktur.*Old\+Standard.*Source\+Serif.*Archivo\+Narrow/);
  assert.doesNotMatch(familias("moderna"), /Unifraktur/);
});

test("avisa de una fuente que es solo para títulos en un texto largo", () => {
  const mensaje = "La fuente bungee-shade es solo para títulos: en un texto largo cansa.";
  assert.deepEqual(avisos(edicion([breve({ fuente: "bungee-shade" })])), [{ id: "b", tipo: "fuente", mensaje }]);
  assert.deepEqual(avisos(edicion([breve()], {}, { fuentes: { titulos: "press-start", textos: "bungee-shade" } })), [
    { id: "fuentes", tipo: "fuente", mensaje },
  ]);
  assert.deepEqual(tipos([bloque("titular", { titulo: "T" }, { fuente: "bungee-shade" }), breve({ fuente: "patrick-hand" })]), []);
});

test("el color de un titular con banda o rotulador se compara con ese fondo", () => {
  const titular = (forma, estilo) => tipos([bloque("titular", { titulo: "T", forma }, estilo)]);
  assert.deepEqual(titular("banda", { color: "papel" }), []);
  assert.deepEqual(titular("normal", { color: "papel" }), ["b contraste"]);
  assert.deepEqual(titular("banda", { color: "principal" }), ["b contraste"]);
  assert.deepEqual(titular("marcador", { color: "papel", fondo: "secundario" }), ["b contraste"]);
  // El rotulador solo tapa media letra: tiene que leerse también sobre la página.
  assert.deepEqual(titular("marcador", { fondo: "tinta" }), ["b contraste"]);
  assert.deepEqual(titular("marcador", { fondo: "tinta", color: "#ffffff" }), ["b contraste"]);
  assert.deepEqual(titular("marcador", { fondo: "secundario" }), []);
  // Sin esas formas, el fondo no se dibuja y no cuenta.
  assert.deepEqual(titular("normal", { color: "papel", fondo: "principal" }), ["b contraste"]);
});

test("el color elegido para una banda o un globo también se mira en lo que va fuera de ellos", () => {
  const con = (tipo, datos) => avisos(edicion([bloque(tipo, datos, { color: "#ffffff", fondo: "tinta" })])).map(({ mensaje }) => mensaje.split(":")[0]);
  const banda = { titulo: "T", forma: "banda" };
  assert.deepEqual(con("titular", { ...banda, subtitulos: [""], antetitulo: "" }), []);
  assert.deepEqual(con("titular", { ...banda, subtitulos: ["S"] }), ["Lo que va fuera de la banda se lee mal"]);
  assert.deepEqual(con("titular", { ...banda, antetitulo: "A" }), ["Lo que va fuera de la banda se lee mal"]);
  const globo = { texto: "T", autor: "A", forma: "globo" };
  assert.deepEqual(con("cita", globo), ["El nombre, que va fuera del globo, se lee mal"]);
  assert.deepEqual(con("cita", { ...globo, imagen: "img/a.svg", alternativo: "R" }), []);
});

test("en un filete se miran por separado la línea, el texto y el icono", () => {
  const filete = (datos, estilo) => avisos(edicion([bloque("filete", datos, estilo)])).map(({ mensaje }) => mensaje.slice(0, 8));
  assert.deepEqual(filete({ forma: "icono" }, { colorIcono: "secundario" }), ["El icono"]);
  // Un gris a 2:1 basta para una línea suave, pero no para reconocer un dibujo.
  assert.deepEqual(filete({ forma: "icono" }, { color: "#b4b4b4", colorIcono: "#b4b4b4" }), ["El icono"]);
  // Sin icono, su color no se usa.
  assert.deepEqual(filete({ forma: "onda" }, { colorIcono: "secundario" }), []);
  assert.deepEqual(filete({ forma: "icono" }, { colorIcono: "principal" }), []);
  assert.deepEqual(filete({ forma: "texto", texto: "T" }, { color: "#bbbbbb" }), ["El texto"]);
  assert.deepEqual(filete({ forma: "onda" }, { color: "#bbbbbb" }), []);
});

test("la forma de una cita pone un fondo, y el color se compara con él", () => {
  const con = (forma, estilo) => tipos([bloque("cita", { texto: "T", forma }, estilo)]);
  assert.deepEqual(con("color", { color: "#ffffff" }), []);
  assert.deepEqual(con("normal", { color: "#ffffff" }), ["b contraste"]);
  assert.deepEqual(con("globo", { color: "tinta", fondo: "tinta" }), ["b contraste"]);
  assert.deepEqual(con("lineas", { color: "tinta", fondo: "tinta" }), []);
});

test("la imagen de una cita es opcional, pero si está necesita descripción", () => {
  const con = (datos) => tipos([bloque("cita", { texto: "T", forma: "globo", ...datos })]);
  assert.deepEqual(con({}), []);
  assert.deepEqual(con({ imagen: "" }), []);
  assert.deepEqual(con({ imagen: "img/a.svg" }), ["b imagen"]);
  assert.deepEqual(con({ imagen: "img/a.svg", alternativo: "Retrato" }), []);
});

test("avisa del color de la variación de una cifra", () => {
  const con = (colorVariacion, variacion = "+2", seccion) => tipos([bloque("cifra", { valor: 1, variacion }, { colorVariacion })], seccion);
  assert.deepEqual(con("secundario"), ["b contraste"]);
  assert.deepEqual(con("principal"), []);
  assert.deepEqual(con("#b42318", "-4 %"), []);
  assert.deepEqual(con("#b42318", "-4 %", { fondo: "#0f8a6d" }), ["b contraste"]);
  assert.deepEqual(con("secundario", ""), []);
});

test("los corchetes de un código dentro de una frase no son un hueco", () => {
  assert.deepEqual(tipos([bloque("texto", { texto: "Lee `a[i]` y sigue" })]), []);
  assert.deepEqual(tipos([bloque("texto", { texto: "Lee `a[i]`, [tu nombre]" })]), ["b hueco"]);
});

test("avisa del icono de un destacado y del borde de un recuadro o de una definición", () => {
  const destacado = (estilo, icono) => tipos([bloque("destacado", { texto: "T", icono }, estilo)]);
  assert.deepEqual(destacado(), []);
  assert.deepEqual(destacado({ fondo: "principal" }, "aviso"), []);
  assert.deepEqual(destacado({ colorIcono: "secundario" }), ["b contraste"]);
  assert.deepEqual(destacado({ colorIcono: "secundario", fondo: "tinta" }), []);
  assert.deepEqual(destacado({ color: "secundario" }, "atomo"), ["b contraste"]);
  const contenido = [{ texto: "T" }];
  for (const [tipo, datos] of [["recuadro", { titulo: "T", contenido }], ["definicion", { termino: "T", texto: "T" }]]) {
    const con = (estilo) => tipos([bloque(tipo, datos, estilo)]);
    assert.deepEqual(con({ colorBorde: "secundario" }), ["b contraste"]);
    assert.deepEqual(con({ colorBorde: "secundario", fondo: "tinta" }), []);
    assert.deepEqual(con({ colorBorde: "principal" }), []);
  }
});

test("avisa de un círculo que no cabe, por su texto o por su columna", () => {
  const circulo = (texto, estilo, forma = "circular") => bloque("recuadro", { titulo: "Idea clave", contenido: [{ texto }], forma }, estilo);
  const mensajes = (datos, seccion) => avisos(edicion([datos], seccion)).map(({ tipo, mensaje }) => [tipo, mensaje]);
  const corto = "Una pila devuelve lo último que entró.";
  const largo = "Una pila guarda datos y devuelve primero el último que entró. ".repeat(5);
  const cuatro = { columnas: [3, 3, 3, 3] };
  assert.deepEqual(mensajes(circulo(corto)), []);
  assert.deepEqual(mensajes(circulo(largo, undefined, "redondeado")), []);
  assert.match(String(mensajes(circulo(largo))), /^forma,El texto no cabe en un círculo/);
  assert.match(String(mensajes(circulo(corto), cuatro)), /^forma,En papel, el círculo no cabe en su columna/);
  assert.match(String(mensajes(circulo(corto, { tamano: 24 }), cuatro)), /^forma,El círculo no cabe en su columna/);
  assert.match(String(mensajes(circulo(corto, undefined, "parche"), cuatro)), /^forma,El círculo no cabe en su columna/);
  assert.deepEqual(avisos({ version: 1, cabecera: { nombre: "N" }, bloques: [{ ...circulo(largo), zona: "principal" }] }).map(({ tipo }) => tipo), ["forma"]);
});

test("avisos señala los campos que no se ven porque les falta su forma", () => {
  const de = (tipo, datos) =>
    avisos({ version: 1, plantilla: "secciones", cabecera: { nombre: "P" }, secciones: [{ id: "s1", columnas: [12], contenido: [[{ id: "e1", tipo, datos }]] }] })
      .filter((aviso) => aviso.tipo === "forma")
      .map(({ mensaje }) => mensaje);
  assert.deepEqual(de("cifra", { valor: "9", segundo: "10" }), ["El campo segundo no se ve: solo sale con la forma proporcion, rango o cambio."]);
  assert.deepEqual(de("filete", { texto: "Parte II" }), ["El campo texto no se ve: solo sale con la forma texto."]);
  assert.equal(de("cita", { texto: "Hola", imagen: "img/a.svg", alternativo: "Retrato" }).length, 1);
  assert.equal(de("articulo", { parrafos: ["Hola"], cita: { texto: "Hola", imagen: "img/a.svg" } }).length, 1);
  assert.deepEqual(de("cifra", { valor: "9", segundo: "10", forma: "rango" }), []);
  assert.deepEqual(de("filete", { texto: "Parte II", forma: "texto" }), []);
});

test("avisa de una sombra elegida que casi no se ve fuera del recuadro, y de la que no se dibuja", () => {
  const con = (estilo, forma = "sombra") => tipos([bloque("recuadro", { titulo: "T", contenido: [{ texto: "T" }], forma }, estilo)]);
  assert.deepEqual(con({ fondo: "principal" }), []);
  assert.deepEqual(con({ colorSombra: "principal" }), []);
  assert.deepEqual(con({ colorSombra: "secundario" }), ["b contraste"]);
  // Aunque contraste con el recuadro, lo que cuenta es lo de fuera.
  assert.deepEqual(con({ colorSombra: "papel", fondo: "principal" }), ["b contraste"]);
  // Como el recuadro: un hueco los separa.
  assert.deepEqual(con({ colorSombra: "principal", fondo: "principal" }), []);
  assert.deepEqual(con({ colorSombra: "principal" }, "fino"), ["b forma"]);
});

test("avisa de que bajar la letra ayuda solo si con ella el círculo cabe en su columna", () => {
  const texto = "Lunes: club de lectura\nMiércoles: segunda ronda de ajedrez\nJueves: cine fórum\nViernes: concierto en el patio";
  const mensaje = (forma, estilo, columnas) =>
    String(avisos(edicion([bloque("recuadro", { titulo: "Agenda de la semana", contenido: [{ texto }], forma }, estilo)], { columnas })).map((aviso) => aviso.mensaje));
  assert.match(mensaje("circular", {}, [4, 8]), /no cabe en su columna.*Baja la letra a 15, /);
  assert.equal(mensaje("circular", { tamano: 15 }, [4, 8]), "");
  assert.equal(mensaje("circular", {}, [6, 6]), "");
  assert.match(mensaje("parche", {}, [4, 8]), /no cabe en su columna.* Acorta el texto o/);
});
