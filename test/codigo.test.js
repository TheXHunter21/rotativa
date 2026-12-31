import { test } from "node:test";
import assert from "node:assert/strict";
import { codigo } from "../src/rotativa.js";

/** El código sin las etiquetas que lo colorean, tal como lo copia quien lo selecciona. */
const copiado = (html) =>
  /<code>([\s\S]*?)<\/code>/.exec(html)[1].replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

test("codigo respeta los espacios y los saltos de línea, y colorea cada trozo", () => {
  assert.equal(
    codigo({ codigo: "\n  if (a < b) {\r\n\n\treturn;  \n  }\n\n", lenguaje: "Java", texto: "Nada" }),
    '<figure class="rt-codigo"><div class="rt-codigo__marco"><p class="rt-codigo__franja">Java</p><div class="rt-caja">' +
      '<pre class="rt-codigo__lineas"><code>' +
      '<span class="rt-codigo__linea">  <span class="rt-c-clave">if</span> (a &lt; b) {\n</span>' +
      '<span class="rt-codigo__linea">\n</span>' +
      '<span class="rt-codigo__linea">\t<span class="rt-c-clave">return</span>;\n</span>' +
      '<span class="rt-codigo__linea">  }\n</span></code></pre></div></div>' +
      '<figcaption class="rt-codigo__pie"><div class="rt-codigo__texto"><p class="rt-codigo__parrafo">Nada</p></div></figcaption></figure>'
  );
});

test("codigo con opcionales vacíos es igual que sin ellos", () => {
  const solo = codigo({ codigo: "a" });
  assert.doesNotMatch(solo, /franja|figcaption|margen|tabindex|undefined/);
  assert.equal(codigo({ codigo: "a", lenguaje: "", texto: null, archivo: "", notas: [], tema: "claro", numeros: false }), solo);
});

test("sin elegir nada, codigo sale claro, con su lenguaje y sin números", () => {
  const html = codigo({ codigo: "int a;", lenguaje: "C" });
  assert.match(html, /<p class="rt-codigo__franja">C<\/p>/);
  assert.doesNotMatch(html, /oscuro|numeros|margen/);
});

test("el tema, los números, el nombre del archivo y las notas de codigo se eligen por separado", () => {
  const partes = {
    tema: ["oscuro", /rt-codigo--oscuro/],
    numeros: [true, /rt-codigo--numeros/],
    archivo: ["A.java", /rt-codigo__archivo.*<span>A\.java<\/span><\/span> <span class="rt-codigo__cuenta">1 línea</],
    notas: [[{ linea: 1, texto: "N" }], /rt-codigo__notas/],
  };
  for (const elegida of Object.keys(partes)) {
    const html = codigo({ codigo: "int a;", [elegida]: partes[elegida][0] });
    for (const [nombre, [, senal]] of Object.entries(partes)) assert.equal(senal.test(html), nombre === elegida, `${nombre} al elegir ${elegida}`);
  }
});

test("cabecera quita la franja, y un tema que no existe se dice", () => {
  assert.doesNotMatch(codigo({ codigo: "a", lenguaje: "C", archivo: "a.c", cabecera: false }), /franja/);
  assert.throws(() => codigo({ codigo: "a", tema: "azul" }), /tema "azul" no existe\. Usa uno de estos: claro, oscuro\./);
});

test("el código no interpreta marcas, la explicación sí, y una línea larga se puede desplazar", () => {
  assert.match(codigo({ codigo: "a ** b ** c" }), /a \*\* b \*\* c/);
  assert.match(codigo({ codigo: "a", texto: "Usa **la** `pila`.\n\nY ya." }), /<p[^>]*>Usa <strong>la<\/strong> <code[^>]*>pila<\/code>\.<\/p><p[^>]*>Y ya\.<\/p>/);
  assert.match(codigo({ codigo: "x".repeat(80), lenguaje: "C" }), /tabindex="0" role="region" aria-label="Código C"/);
});

test("las notas se numeran en su orden, y varias pueden señalar la misma línea", () => {
  const html = codigo({ codigo: "a\nb\nc", numeros: true, notas: [{ linea: 2, texto: "Una" }, { linea: 2, texto: "Dos" }, { linea: 1, texto: "**Tres**" }] });
  const lineas = html.split("</pre>")[0].split('<span class="rt-codigo__linea').slice(1);
  assert.deepEqual(lineas.map((linea) => [...linea.matchAll(/data-numero="(\d+)"/g)].map(([, numero]) => numero)), [["3"], ["1", "2"], []]);
  assert.deepEqual([...html.matchAll(/<li.*?<p[^>]*>(.*?)<\/p>/g)].map(([, texto]) => texto), ["Una", "Dos", "<strong>Tres</strong>"]);
  assert.match(html, /aria-label="Nota 3, línea 1"/);
});

test("una nota de una línea que no existe sale debajo, sin señalar ninguna", () => {
  const html = codigo({ codigo: "a", notas: [{ linea: 9, texto: "Lejos" }] });
  assert.doesNotMatch(html, /linea--nota/);
  assert.match(html, /<li.*Lejos/);
});

test("al copiar un código no van los números de línea ni los de las notas", () => {
  const texto = 'if (a < 10 && b > 2) {\n\n\tx = "a \\"b\\" & \'c\'"; /* uno\n  dos */\n}';
  const html = codigo({ codigo: texto, lenguaje: "Java", numeros: true, archivo: "A.java", notas: [{ linea: 1, texto: "N" }, { linea: 3, texto: "N" }] });
  assert.equal(copiado(html), `${texto}\n`);
});

test("codigo exige el código", () => {
  for (const vacio of [undefined, "", " \n\t"]) assert.throws(() => codigo({ codigo: vacio }), /codigo: falta codigo/);
  assert.throws(() => codigo({ codigo: ["a"] }), /codigo debe ser un texto/);
});

test("codigo escapa el HTML malicioso", () => {
  const malo = '</code></pre><script>alert("1")</script>';
  for (const cambios of [{ lenguaje: malo }, { archivo: malo }]) {
    const html = codigo({ codigo: malo, texto: malo, notas: [{ linea: 1, texto: malo }], ...cambios });
    assert.doesNotMatch(html, /<script/);
    assert.equal(html.match(/<\/pre>/g).length, 1);
    assert.ok(html.match(/&lt;script/g).length >= 4);
  }
});

test("un código malicioso no crea ninguna etiqueta en ningún lenguaje", () => {
  const ataques = [
    "</span></code></pre><script>alert(1)</script>",
    '"</span><img src=x onerror=alert(1)>"',
    "/* </style><script>alert(1)</script> */",
    "// --><svg/onload=alert(1)>\n<!-- </script><script>alert(1)</script> -->",
    "`${`</code><iframe src=javascript:alert(1)>`}`",
    "<a title=\"'\" onclick='alert(\"1\")'>&lt;script&gt;</a><style>a{content:'</style><b>'}</style>",
    '" class="x" onmouseover="alert(1)',
    "'''<b>\n<b>'''",
    'R"x(</pre><b>)x" #include <b>',
  ];
  const propias = /<\/?span(?: class="rt-[\w-]+(?: rt-[\w-]+)*")?>/g;
  for (const lenguaje of ["", "Java", "C", "C++", "Python", "JavaScript", "SQL", "HTML", "CSS", "<b>"]) {
    for (const ataque of [...ataques, ataques.join("\n"), ataques.join(" ")]) {
      const html = codigo({ codigo: ataque, lenguaje });
      const dentro = /<code>([\s\S]*)<\/code>/.exec(html)[1];
      assert.doesNotMatch(dentro.replace(propias, ""), /[<>"']/, `${lenguaje}: ${ataque}`);
      assert.equal(copiado(html), `${ataque}\n`, `${lenguaje}: ${ataque}`);
    }
  }
});
