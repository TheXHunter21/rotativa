import { test } from "node:test";
import assert from "node:assert/strict";
import { escapar } from "../src/datos.js";
import { aplicarMarcas, separarParrafos, sinMarcas } from "../src/marcas.js";

const marcar = (texto) => aplicarMarcas(escapar(texto));
const secreto = (html) =>
  '<label class="rt-secreto"><input class="rt-secreto__llave" type="checkbox" aria-label="Texto oculto">' +
  `<span class="rt-secreto__tapa"><span class="rt-secreto__texto">${html}</span></span></label>`;
/** El signo que sigue a un secreto va con él. */
const junto = (html, signo) => `<span class="rt-secreto-y-signo">${secreto(html)}${signo}</span>`;
const codigo = (html) => `<code class="rt-codigo-en-linea">${html}</code>`;
const enlace = (url, rotulo) => `<a class="rt-enlace" href="${url}">${rotulo}</a>`;

test("negrita, cursiva y las dos a la vez", () => {
  const casos = {
    "**a**": "<strong>a</strong>",
    "*a*": "<em>a</em>",
    "uno **dos tres** cuatro": "uno <strong>dos tres</strong> cuatro",
    "***a***": "<strong><em>a</em></strong>",
    "**a *b* c**": "<strong>a <em>b</em> c</strong>",
    "*a **b***": "<em>a <strong>b</strong></em>",
    "**a** y **b**": "<strong>a</strong> y <strong>b</strong>",
  };
  for (const [texto, html] of Object.entries(casos)) assert.equal(marcar(texto), html, texto);
});

test("una marca sin cerrar o suelta se queda como texto", () => {
  for (const texto of ["**a", "a**", "*a", "*", "**", "****", "2 * 3 * 4", "a * b*", "** a **", "*****a*****", "[a]", "[a](", "[](https://a.es)", "[a] (https://a.es)"]) {
    assert.equal(marcar(texto), texto, texto);
  }
  assert.equal(marcar("**a *b**"), "<strong>a *b</strong>");
  assert.equal(marcar("*a **b*"), "<em>a **b</em>");
});

test("los enlaces admiten http, https y mailto", () => {
  for (const url of ["https://a.es/b_*c*?x=1", "http://a.es", "HTTPS://A.ES", "mailto:ana@ejemplo.es", "https://a.es/Luna_(satélite)"]) {
    assert.equal(marcar(`ver [esto](${url}).`), `ver ${enlace(url, "esto")}.`);
  }
  assert.equal(marcar("[a](https://a.es?x=1&y=2)"), enlace("https://a.es?x=1&amp;y=2", "a"));
  assert.equal(marcar("**[a *b*](https://a.es)**"), `<strong>${enlace("https://a.es", "a <em>b</em>")}</strong>`);
});

test("un enlace con otra dirección se queda como texto", () => {
  const malas = [
    "javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "vbscript:x", "//a.es", "/ruta", "a.es", "file:///c:/x",
    "java\u0001script:alert(1)", "https://a.es\u0001", "&#106;avascript:alert(1)", "https:a.es",
  ];
  for (const url of malas) {
    assert.doesNotMatch(marcar(`[a](${url})`), /<a/, url);
    assert.equal(marcar(`[a](${url})`), escapar(`[a](${url})`));
  }
});

test("las marcas no dejan pasar HTML", () => {
  const malos = [
    '**<script>alert(1)</script>**', '[<img src=x onerror=alert(1)>](https://a.es)', '[a](https://a.es"onmouseover="alert(1))',
    "[a](https://a.es'><script>)", "||<script>alert(1)</script>||", "`<img src=x onerror=alert(1)>`", '||" onfocus="alert(1)||',
    '*"><svg/onload=alert(1)>*',
  ];
  for (const malo of malos) {
    const html = marcar(malo);
    const propias = html.replace(/<\/?(strong|em|br|code|label|span)>|<(code|label|span|input) class="rt-[\w-]+"( type="checkbox" aria-label="Texto oculto")?>|<a class="rt-enlace" href="[^"<>]*">|<\/a>/g, "");
    assert.doesNotMatch(propias, /[<>"']/, malo);
  }
});

test("los párrafos se separan con líneas en blanco y un salto suelto se conserva", () => {
  assert.deepEqual(separarParrafos("a\nb\n\nc\r\n \t\r\n\r\nd"), ["a\nb", "c", "d"]);
  assert.equal(marcar("a\nb"), "a<br>b");
});

test("un texto enorme no bloquea la página", { timeout: 20000 }, () => {
  const inicio = performance.now();
  const n = 200000;
  for (const trozo of ["*", "* a", "*a ", "**a *", "a*", "[", "[a](", "[a](b", "](", "[a](https://a", "(", "\n", "\n ", "[a](((", "***a", "||", "||a", "||a ", "||a|| ", "|", "`", "`a", "`a` ", "`a ||", "||`a`"]) {
    const texto = trozo.repeat(n);
    separarParrafos(texto).forEach(aplicarMarcas);
  }
  assert.ok(performance.now() - inicio < 10000);
});

test("lo que va entre barras dobles queda tapado y se abre con una casilla", () => {
  const casos = {
    "es ||Canberra||, no Sídney": `es ${junto("Canberra", ",")} no Sídney`,
    "||a|| y ||b c||.": `${secreto("a")} y ${junto("b c", ".")}`,
    "(||a||)": `(${junto("a", ")")}`,
    "||**a** b||": secreto("<strong>a</strong> b"),
    "**||a||**": `<strong>${secreto("a")}</strong>`,
    "||a\nb||": secreto("a<br>b"),
    "||[a](https://a.es)||": secreto(enlace("https://a.es", "a")),
    "||a||b||": secreto("a||b"),
  };
  for (const [texto, html] of Object.entries(casos)) assert.equal(marcar(texto), html, texto);
});

test("el signo que sigue a un secreto va con él, para que no se quede solo en otro renglón", () => {
  assert.equal(marcar("(es ||a||), no ||b||."), `(es ${junto("a", "),")} no ${junto("b", ".")}`);
  assert.equal(marcar("||a||, ||b||"), `${junto("a", ",")} ${secreto("b")}`);
  assert.equal(marcar("**||a||.** ||b||**"), `<strong>${junto("a", ".")}</strong> ${secreto("b")}**`);
});

test("unas barras que no van pegadas al texto, o que van entre letras, no tapan nada", () => {
  for (const texto of ["a || b || c", "a||b||c", "2||3", "|| a ||", "||a", "a||", "||", "||||", "|||a|||", "|a|", "x ||y || z"]) {
    assert.equal(marcar(texto), texto, texto);
  }
});

test("los acentos graves señalan código, y dentro no hay más marcas", () => {
  assert.equal(marcar("usa `push()`."), `usa ${codigo("push()")}.`);
  assert.equal(marcar("`a || b` y `**x**`"), `${codigo("a || b")} y ${codigo("**x**")}`);
  assert.equal(marcar("`||x||` `[a](https://a.es)`"), `${codigo("||x||")} ${codigo("[a](https://a.es)")}`);
  assert.equal(marcar("`a<b>`"), codigo("a&lt;b&gt;"));
  assert.equal(marcar("**`a`** ||`b`||"), `<strong>${codigo("a")}</strong> ${secreto(codigo("b"))}`);
  assert.equal(marcar("[ver `a`](https://a.es)"), enlace("https://a.es", `ver ${codigo("a")}`));
  for (const texto of ["` a `", "`a", "``", "``a``", "l`hivern i l`estiu", "`a\nb`".replace("\n", " \n")]) assert.doesNotMatch(marcar(texto), /<code/, texto);
});

test("el rótulo de un enlace no puede llevar un secreto: abrirlo y seguirlo sería lo mismo", () => {
  assert.equal(marcar("[||a||](https://a.es)"), enlace("https://a.es", "||a||"));
});

test("sinMarcas dice el texto sin desvelar los secretos", () => {
  assert.equal(sinMarcas(marcar('**Uno** ||dos|| "`tres`"\n[cuatro](https://a.es)')), "Uno (texto oculto) &quot;tres&quot; cuatro");
});
