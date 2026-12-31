import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMAS_CIFRA } from "../src/componentes.js";
import { cifra } from "../src/rotativa.js";

test("cifra dibuja el valor tal como se escribe, con su explicación", () => {
  assert.equal(
    cifra({ valor: "2,01 s", texto: "tarda un péndulo de un metro" }),
    '<div class="rt-cifra"><p class="rt-cifra__valor">2,01 s</p>' +
      '<p class="rt-cifra__texto">tarda un péndulo de un metro</p></div>'
  );
});

test("cifra sin texto, o con el texto vacío, no deja hueco, y admite el cero", () => {
  const solo = '<div class="rt-cifra"><p class="rt-cifra__valor">0</p></div>';
  for (const vacio of [undefined, null, ""]) {
    assert.equal(cifra({ valor: 0, texto: vacio }), solo);
    assert.equal(cifra({ valor: 0, forma: vacio, segundo: vacio, entre: vacio, variacion: vacio, margen: vacio }), solo);
  }
  // Una forma que necesita dos números, con uno solo, dibuja el que hay.
  for (const forma of FORMAS_CIFRA) assert.equal(cifra({ valor: 0, forma }), solo, forma);
});

test("cifra exige el valor", () => {
  assert.throws(() => cifra({ texto: "T" }), { message: "cifra: falta valor, que es obligatorio." });
  assert.throws(() => cifra({ valor: ["3"] }), /valor debe ser un texto/);
  assert.throws(() => cifra({ valor: "3", forma: "entero" }), /forma "entero" no existe/);
  assert.throws(() => cifra({ valor: "3", segundo: {} }), /segundo debe ser un texto/);
});

test("cifra escapa el HTML malicioso y no interpreta las marcas", () => {
  assert.doesNotMatch(cifra({ valor: "<script>", texto: '"><script>' }), /<script/);
  const malo = '"><script>alert(1)</script>';
  for (const forma of FORMAS_CIFRA) {
    for (const valor of [malo, `3,5 ${malo}`]) {
      const html = cifra({ valor, segundo: malo, entre: malo, variacion: `-1 ${malo}`, margen: malo, texto: malo, forma });
      assert.doesNotMatch(html, /<script|&(?!lt;|gt;|quot;|#39;|amp;)/, forma);
    }
  }
  assert.match(cifra({ valor: "*3*", texto: "**x**" }), /\*3\*.*\*\*x\*\*/);
});

/** Lo que se ve, con [ ] en lo que va en pequeño, { } en los decimales y el nombre de cada flecha. */
const ver = (datos) =>
  cifra(datos).match(/<p class="rt-cifra__valor">(.*?)<\/p>/)[1]
    .replace(/<svg[^>]*aria-label="([^"]+)".*?<\/svg>/g, "($1)")
    .replace(/<span class="rt-cifra__menor">(.*?)<\/span>/g, "[$1]")
    .replace(/<span class="rt-cifra__decimales">(.*?)<\/span>/g, "{$1}")
    .replace(/<\/?span[^>]*>/g, "");

test("decimales separa solo el entero, los decimales y la unidad", () => {
  const casos = {
    "9,81 m/s²": "9{,81} [m/s²]", "9.81": "9{.81}", "1.240,5 €": "1.240{,5} [€]", "1.240": "1.240", "1.240 €": "1.240 [€]",
    "-3,5%": "-3{,5}[%]", "$9.99": "$9{.99}", "12 000 km": "12 000 [km]", "5' 3": "5[&#39; 3]", "nada": "nada", "0.125": "0{.125}",
  };
  for (const [valor, bien] of Object.entries(casos)) assert.equal(ver({ valor, forma: "decimales" }), bien, valor);
});

test("proporcion, rango y cambio llevan su texto o su flecha entre los dos números, con espacios de verdad", () => {
  assert.equal(ver({ valor: 9, segundo: 10, forma: "proporcion" }), "9 [de cada] 10");
  assert.equal(ver({ valor: 9, segundo: 10, forma: "proporcion", entre: "de" }), "9 [de] 10");
  assert.equal(ver({ valor: 18, segundo: 25, forma: "rango" }), "18 [a] 25");
  assert.equal(ver({ valor: 42, segundo: 67, forma: "cambio" }), "42 (pasa a) 67");
  assert.equal(ver({ valor: 42, segundo: 67 }), "42", "sin una de esas formas, el segundo no sale");
});

test("la variación lleva una flecha según su signo, que también se dice con palabras", () => {
  const variacion = (texto) => {
    const [, nombre, numero] = cifra({ valor: 1, variacion: texto }).match(/variacion">(?:<svg[^>]*aria-label="(\w+)".*?<\/svg> )?(.*?)<\/span>/);
    return `${nombre ?? "sin flecha"}: ${numero}`;
  };
  const casos = {
    "+12 %": "Sube: 12 %", "12 %": "Sube: 12 %", "-3 %": "Baja: 3 %", "−3 %": "Baja: 3 %", "– 3": "Baja: 3",
    "0 %": "sin flecha: 0 %", "+0,0": "sin flecha: 0,0", "+0,5": "Sube: 0,5",
  };
  for (const [texto, bien] of Object.entries(casos)) assert.equal(variacion(texto), bien, texto);
  assert.match(cifra({ valor: 1, variacion: "+2", texto: "más" }), /2<\/span> más<\/p>/);
});

test("el margen de error lleva su signo una sola vez", () => {
  assert.equal(ver({ valor: "2,01", margen: "0,02 s" }), "2,01 [± 0,02 s]");
  assert.equal(ver({ valor: "2,01", margen: "± 0,02 s" }), "2,01 [± 0,02 s]");
});

test("una cifra con varias partes dice cuánto ocupa, para que quepa en un renglón", () => {
  const largo = (datos) => Number(cifra(datos).match(/--rt-largo:([\d.]+)/)?.[1]);
  assert.ok(Number.isNaN(largo({ valor: "1.240" })));
  assert.ok(largo({ valor: 9, segundo: 10, forma: "proporcion" }) < largo({ valor: 900, segundo: 1000, forma: "proporcion" }));
});
