import { test } from "node:test";
import assert from "node:assert/strict";
import { formula } from "../src/rotativa.js";

const t = (texto) => [{ pieza: "texto", texto }];
const math = (piezas) => /<math [^>]*>(.*)<\/math>/s.exec(formula({ piezas }))[1];
/** MathML de un texto, sin los atributos de los signos. */
const escrita = (texto) => math(t(texto)).replace(/<mo [^>]*>/g, "<mo>");

test("formula dibuja MathML con su explicación", () => {
  assert.equal(
    formula({ piezas: t("x2"), texto: "Doble" }),
    '<div class="rt-formula" style="--rt-total:2"><div class="rt-caja"><math class="rt-formula__math" displaystyle="true">' +
      '<mi>x</mi><mn>2</mn></math></div><p class="rt-formula__texto">Doble</p></div>'
  );
  assert.equal(formula({ piezas: t("x"), texto: "" }), formula({ piezas: t("x") }));
});

test("las letras van una a una, y los números y las funciones, enteros", () => {
  assert.equal(escrita("uv"), "<mi>u</mi><mi>v</mi>");
  assert.equal(escrita("9,81"), "<mn>9,81</mn>");
  assert.equal(escrita("sen(x)"), "<mi>sen</mi><mo>(</mo><mi>x</mi><mo>)</mo>");
  assert.equal(escrita("a-b"), "<mi>a</mi><mo>−</mo><mi>b</mi>");
  assert.equal(escrita("a <= b"), "<mi>a</mi><mo>≤</mo><mi>b</mi>");
});

test("^ eleva y _ pone subíndice a lo que tienen delante", () => {
  const casos = {
    "x^2": "<msup><mi>x</mi><mn>2</mn></msup>",
    "C_0": "<msub><mi>C</mi><mn>0</mn></msub>",
    "x^10y": "<msup><mi>x</mi><mn>10</mn></msup><mi>y</mi>",
    "x^ab": "<msup><mi>x</mi><mi>a</mi></msup><mi>b</mi>",
    "x_1^2": "<msubsup><mi>x</mi><mn>1</mn><mn>2</mn></msubsup>",
    "x^2_1": "<msubsup><mi>x</mi><mn>1</mn><mn>2</mn></msubsup>",
    "x^-1": "<msup><mi>x</mi><mrow><mo>−</mo><mn>1</mn></mrow></msup>",
    "x^(n − 1)": "<msup><mi>x</mi><mrow><mi>n</mi><mo>−</mo><mn>1</mn></mrow></msup>",
    "e^(x^(2a))": "<msup><mi>e</mi><mrow><msup><mi>x</mi><mrow><mn>2</mn><mi>a</mi></mrow></msup></mrow></msup>",
  };
  for (const [texto, html] of Object.entries(casos)) assert.equal(escrita(texto), html, texto);
});

test("un ^ sin nada que elevar se queda como signo", () => {
  assert.equal(escrita("^2"), "<mo>^</mo><mn>2</mn>");
  assert.equal(escrita("x^"), "<mi>x</mi><mo>^</mo>");
  assert.equal(escrita("x ^ 2"), "<mi>x</mi><mo>^</mo><mn>2</mn>");
  assert.equal(escrita("x^("), "<msup><mi>x</mi><mo>(</mo></msup>");
});

test("cada pieza tiene su etiqueta", () => {
  const casos = [
    [{ pieza: "fraccion", arriba: t("a"), abajo: t("b") }, "<mfrac><mrow><mi>a</mi></mrow><mrow><mi>b</mi></mrow></mfrac>"],
    [{ pieza: "raiz", dentro: t("a") }, "<msqrt><mi>a</mi></msqrt>"],
    [{ pieza: "raiz", dentro: t("a"), indice: t("3") }, "<mroot><mrow><mi>a</mi></mrow><mrow><mn>3</mn></mrow></mroot>"],
    [{ pieza: "sumatorio", desde: t("i"), hasta: t("n"), dentro: t("a") }, "<munderover><mo>∑</mo><mrow><mi>i</mi></mrow><mrow><mi>n</mi></mrow></munderover><mi>a</mi>"],
    [{ pieza: "integral", desde: t("0"), hasta: t("1"), dentro: t("a") }, "<msubsup><mo>∫</mo><mrow><mn>0</mn></mrow><mrow><mn>1</mn></mrow></msubsup><mi>a</mi>"],
    [{ pieza: "integral", desde: "", hasta: [], dentro: t("a") }, "<mo>∫</mo><mi>a</mi>"],
    [{ pieza: "limite", cuando: t("x") }, '<munder><mi>lím</mi><mrow><mi>x</mi></mrow></munder><mspace width="0.25em"/>'],
  ];
  for (const [pieza, html] of casos) assert.equal(math([pieza]), html);
});

test("la matriz completa las filas cortas", () => {
  const html = math([{ pieza: "matriz", filas: [[t("a"), t("b")], [t("c")]] }]);
  assert.match(html, /<mtr><mtd><mi>c<\/mi><\/mtd><mtd><\/mtd><\/mtr><\/mtable>/);
});

test("un paréntesis solo crece si su pareja está en otra pieza", () => {
  assert.match(math(t("(a)")), /stretchy="false">\(/);
  assert.match(math([...t("("), { pieza: "fraccion", arriba: t("a"), abajo: t("b") }, ...t(")")]), /^<mrow><mo form="prefix">\(<\/mo>.*<mo form="postfix">\)<\/mo><\/mrow>$/);
});

test("un exponente detrás de un paréntesis abraza todo el grupo", () => {
  const html = math([...t("2("), { pieza: "raiz", dentro: t("a") }, ...t(")^n + 1")]);
  assert.match(html, /^<mn>2<\/mn><msup><mrow><mo form="prefix">\(.*\)<\/mo><\/mrow><mi>n<\/mi><\/msup><mo/);
});

test("una fórmula ancha se divide en tramos delante de los signos sueltos", () => {
  const html = formula({ piezas: t("f(x) = a (b + c) + d − e + g + h + i + j + k + l + m") });
  assert.match(html, /rt-formula__math--larga/);
  assert.equal(html.match(/<mrow>/g).length, 11);
  assert.match(html, /<mrow><mo form="infix" stretchy="false">=<\/mo><mi>a<\/mi>.*?<mi>b<\/mi><mo stretchy="false">\+/);
  assert.doesNotMatch(formula({ piezas: t("a = b") }), /<mrow>|larga/);
});

test("formula avisa de lo que está mal y dice dónde", () => {
  const raices = (niveles) => (niveles === 1 ? t("x") : [{ pieza: "raiz", dentro: raices(niveles - 1) }]);
  assert.match(math(raices(5)), /msqrt/);
  const casos = [
    [undefined, /falta piezas/], [[], /falta piezas/], ["x^2", /lista de piezas/], [["x"], /lista de piezas/],
    [[{ texto: "x" }], /falta piezas\[0\]\.pieza/], [[{ pieza: "tarta" }], /pieza "tarta" no existe/], [[{ pieza: "constructor" }], /no existe/],
    [[{ pieza: "texto" }], /falta piezas\[0\]\.texto/], [[{ pieza: "fraccion", arriba: t("a") }], /falta piezas\[0\]\.abajo/],
    [raices(6), /pasa de 5 niveles/], [[{ pieza: "matriz", filas: [["1"]] }], /filas\[0\]\[0\] debe ser una lista de piezas/],
    [[{ pieza: "matriz", filas: [[]] }], /lista de filas/], [[{ pieza: "matriz", filas: [Array(21).fill(t("a"))] }], /20 columnas/],
  ];
  for (const [piezas, mensaje] of casos) assert.throws(() => formula({ piezas }), mensaje);
});

test("formula escapa el HTML malicioso en todas sus piezas", () => {
  const ataques = [
    "<script>alert(1)</script>", '"><img src=x onerror=alert(1)>', "</math><svg/onload=alert(1)>", "x^<script>", "x_(<b>)",
    "x^(\"><script>alert(1)</script>)", "&lt;script&gt;", "</mi><mtext><style>", "<annotation-xml encoding=\"text/html\">",
  ];
  const propias = /<\/?(math|mi|mn|mo|mrow|msup|msub|msubsup|mfrac|msqrt|mroot|munder|mover|munderover|mtable|mtr|mtd|mspace|div|p)( (class|style|form|stretchy|lspace|rspace|width|displaystyle|tabindex|role|aria-label)="[^"<>]*")*\/?>/g;
  for (const ataque of ataques) {
    const x = t(ataque);
    const html = formula({
      texto: ataque,
      piezas: [
        ...x, { pieza: "fraccion", arriba: x, abajo: x }, { pieza: "raiz", dentro: x, indice: x }, { pieza: "sumatorio", desde: x, hasta: x, dentro: x },
        { pieza: "integral", desde: x, hasta: x, dentro: x }, { pieza: "limite", cuando: x, dentro: x }, { pieza: "matriz", filas: [[x, x]] },
      ],
    });
    assert.doesNotMatch(html.replace(propias, ""), /[<>"']/, ataque);
  }
});

test("una fórmula enorme no bloquea la página", { timeout: 20000 }, () => {
  const inicio = performance.now();
  for (const trozo of ["(", ")", "x^(", "x^", "^", "x_1^2", " ", "1,", "a\u0301", "\u0301", "|", "x^(x)", "-"]) {
    formula({ piezas: t(`a${trozo.repeat(100000)}`) });
  }
  assert.ok(performance.now() - inicio < 10000);
});
