import { test } from "node:test";
import assert from "node:assert/strict";
import { colorear, lenguajeDe, separarLineas } from "../src/lexico.js";

const PIEZAS_CODIGO = ["comentario", "texto", "numero", "clave", "metodo", "clase"];

const LENGUAJES = ["java", "c", "c++", "python", "javascript", "sql", "html", "css"];
const leer = (codigo, lenguaje) => colorear(separarLineas(codigo), lenguajeDe(lenguaje));
const unir = (lineas) => lineas.map((trozos) => trozos.map(({ texto }) => texto).join("")).join("\n");
/** Los trozos con color, como "clase:texto". */
const colores = (codigo, lenguaje) => leer(codigo, lenguaje).flat().filter(({ clase }) => clase).map(({ clase, texto }) => `${clase}:${texto.trim()}`);

/** De cada lenguaje: un comentario de varias líneas, un texto con comillas escapadas, un número decimal, una clave, un método y una clase. */
const CASOS = {
  java: ['/* a\n b */ return new Pila("x \\"y\\"").sacar(2.5);', ["comentario:/* a", "comentario:b */", "clave:return", "clave:new", "clase:Pila", 'texto:"x \\"y\\""', "metodo:sacar", "numero:2.5"]],
  c: ['#include <math.h>\n/* a\n b */ return raiz("\\"", 0x1F, 1.5e-3f);', ["clave:#include", "texto:<math.h>", "comentario:/* a", "comentario:b */", "clave:return", "metodo:raiz", 'texto:"\\""', "numero:0x1F", "numero:1.5e-3f"]],
  "c++": ['class Pila { }; // a\nauto s = R"x(a "b" )" c)x"; f(\'\\\'\', 1\'000.5);', ["clave:class", "clase:Pila", "comentario:// a", "clave:auto", 'texto:R"x(a "b" )" c)x"', "metodo:f", "texto:'\\''", "numero:1'000.5"]],
  python: ['class Pila:\n    """a\n    "b" """\n    def sacar(self): # c\n        return \'d\\\'\' + 3.14', ["clave:class", "clase:Pila", 'texto:"""a', 'texto:"b" """', "clave:def", "metodo:sacar", "comentario:# c", "clave:return", "texto:'d\\''", "numero:3.14"]],
  javascript: ['/* a\n b */ const x = new Pila(`c ${sacar(1.5)} "d"`, /[/"]+/g);', ["comentario:/* a", "comentario:b */", "clave:const", "clave:new", "clase:Pila", "texto:`c ${", "metodo:sacar", "numero:1.5", 'texto:} "d"`', 'texto:/[/"]+/g']],
  sql: ["/* a\n b */ select sum(x) from notas where n = 'd''e' and x > 7.25 -- f", ["comentario:/* a", "comentario:b */", "clave:select", "metodo:sum", "clave:from", "clase:notas", "clave:where", "texto:'d''e'", "clave:and", "numero:7.25", "comentario:-- f"]],
  html: ['<!-- a\n b --><p class="c &quot;">2.5 &amp;</p>', ["comentario:<!-- a", "comentario:b -->", "clave:p", "clase:class", 'texto:"c &quot;"', "numero:&amp;", "clave:p"]],
  css: ['/* a\n b */ .media { width: calc(2.5em); content: "\\"c\\""; }', ["comentario:/* a", "comentario:b */", "clase:.media", "clave:width", "metodo:calc", "numero:2.5em", "clave:content", 'texto:"\\"c\\""']],
};

test("en cada lenguaje se reconocen comentarios, textos, números, palabras clave, métodos y clases", () => {
  assert.deepEqual(Object.keys(CASOS), LENGUAJES);
  for (const [lenguaje, [codigo, esperado]] of Object.entries(CASOS)) assert.deepEqual(colores(codigo, lenguaje), esperado, lenguaje);
});

test("una palabra clave dentro de un texto o de un comentario no se colorea aparte", () => {
  assert.deepEqual(colores('"if" // return 5', "java"), ['texto:"if"', "comentario:// return 5"]);
  assert.deepEqual(colores("ifa = xreturn;", "java"), []);
});

test("el código de dentro de un HTML se colorea en su lenguaje", () => {
  assert.deepEqual(colores("<style>a { top: 1px }</style><script>if (a) b()</script>", "html"), [
    "clave:style", "clase:a", "clave:top", "numero:1px", "clave:style", "clave:script", "clave:if", "metodo:b", "clave:script",
  ]);
});

test("el lenguaje se reconoce por sus nombres o por la extensión del archivo, y uno desconocido va sin colores", () => {
  for (const [nombre, esperado] of [["Java 21", "java"], ["JS", "javascript"], ["cpp", "c++"], ["Python 3", "python"], ["HTML5", "html"], ["MySQL", "sql"]]) {
    assert.equal(lenguajeDe(nombre), esperado, nombre);
  }
  assert.equal(lenguajeDe("", "src/Pila.java"), "java");
  assert.equal(lenguajeDe("Python", "Pila.java"), "python");
  for (const raro of ["Cobol", "constructor", "__proto__", "", null]) {
    assert.deepEqual(colores('if "a" 1', raro), [], String(raro));
    assert.equal(unir(leer('if "a" 1', raro)), 'if "a" 1');
  }
});

test("los trozos de un código, juntos, son el código, aunque esté mal cerrado", () => {
  const sueltos = ['"', "'", "`", "`${", "/*", "*/", "//", "#", "<", "<!--", "</", "<a b=", "<script>", "<style>", "&", "\\", '"""', "'''", 'R"x(', "@", "{", "}", "url(", "1.", "0x", "1e", "/[", "--", "\ud83d\ude00", "ñ"];
  for (const lenguaje of LENGUAJES) {
    for (const uno of sueltos) for (const otro of ["", "a", "\n", ...sueltos]) {
      const codigo = `x${uno}${otro} y\n${uno}z`;
      const lineas = leer(codigo, lenguaje);
      assert.equal(unir(lineas), codigo, `${lenguaje}: ${codigo}`);
      for (const { clase } of lineas.flat()) assert.ok(clase == null || PIEZAS_CODIGO.includes(clase), clase);
    }
  }
});

test("un código enorme o tramposo no bloquea", { timeout: 20000 }, () => {
  const largas = ['"', "'", "`${", "/*", "/[", "<a ", "<!--", "&a", "<script>", "'''", 'R"x', "a(", "a ", "\\", "@", "{", "url(", "1.", "#\n", '"\n', "${"];
  for (const lenguaje of LENGUAJES) {
    for (const trozo of largas) {
      const codigo = `${trozo.repeat(20000)}.`;
      const antes = performance.now();
      const lineas = leer(codigo, lenguaje);
      assert.ok(performance.now() - antes < 1000, `${lenguaje}: ${trozo}`);
      assert.equal(unir(lineas), codigo);
    }
    const linea = CASOS[lenguaje][0].replaceAll("\n", " ");
    const antes = performance.now();
    leer(Array(5000).fill(linea).join("\n"), lenguaje);
    assert.ok(performance.now() - antes < 1000, `5000 líneas en ${lenguaje}`);
  }
});

test("en JavaScript, tras i++ una barra divide", () => {
  const textos = (codigo) => colorear(separarLineas(codigo), "javascript").flat().filter(({ clase }) => clase === "texto").length;
  for (const codigo of ["i++ / 2 / n", "a[0]-- / 2 / n"]) assert.equal(textos(codigo), 0, codigo);
  assert.equal(textos("x = /2/"), 1);
});
