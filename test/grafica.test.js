import { test } from "node:test";
import assert from "node:assert/strict";
import { grafica } from "../src/rotativa.js";

const datosDe = (...valores) => valores.map((valor, i) => ({ nombre: `D${i}`, valor }));
const partes = (html) => [...html.matchAll(/--rt-parte:([\d.]+)/g)].map(([, parte]) => Number(parte));

test("grafica dibuja una lista con el nombre y el valor de cada dato", () => {
  assert.equal(
    grafica({ titulo: "T", datos: [{ nombre: "Mayo", valor: "1,00" }, { nombre: "Junio", valor: 4 }], nota: "N" }),
    '<figure class="rt-grafica rt-grafica--barras rt-grafica--vertical"><figcaption class="rt-grafica__titulo">T</figcaption>' +
      '<div class="rt-caja"><div class="rt-grafica__lienzo" style="--rt-valores:4"><ul class="rt-grafica__datos" role="list">' +
      '<li class="rt-grafica__dato" style="--rt-parte:0.25"><span class="rt-grafica__nombre">Mayo</span> ' +
      '<span class="rt-grafica__valor">1,00</span><span class="rt-grafica__marca"></span></li>' +
      '<li class="rt-grafica__dato" style="--rt-parte:1"><span class="rt-grafica__nombre">Junio</span> ' +
      '<span class="rt-grafica__valor">4</span><span class="rt-grafica__marca"></span></li>' +
      '</ul></div></div><p class="rt-grafica__nota">N</p></figure>'
  );
});

test("grafica de línea une los puntos con un trazo que el lector de pantalla ignora", () => {
  const html = grafica({ forma: "linea", datos: datosDe("1", "2") });
  assert.match(html, /<svg [^>]*aria-hidden="true"><polyline points="25\.00,50\.00 75\.00,0\.00"/);
  assert.match(html, /<li class="rt-grafica__dato rt-grafica__dato--izquierda"/);
});

test("grafica entiende la coma decimal y los miles", () => {
  assert.deepEqual(partes(grafica({ datos: datosDe("1.000", "500", "250,0", "1 000", 0.5) })), [1, 0.5, 0.25, 1, 0.0005]);
});

test("grafica admite un solo dato y todos los valores a cero", () => {
  for (const forma of ["barras", "linea"]) {
    assert.deepEqual(partes(grafica({ forma, datos: datosDe("7") })), [1]);
    const ceros = grafica({ forma, datos: datosDe("0", 0, "0,0") });
    assert.deepEqual(partes(ceros), [0, 0, 0]);
    assert.doesNotMatch(ceros, /NaN|Infinity/);
  }
});

test("si los textos no caben, las barras se tumban y los de la línea se giran", () => {
  const largos = [{ nombre: "Extraordinariamente", valor: 1 }, { nombre: "Electroencefalograma", valor: 2 }, { nombre: "Sí", valor: 3 }];
  assert.match(grafica({ datos: largos }), /rt-grafica--tumbada/);
  assert.match(grafica({ datos: largos, forma: "linea" }), /rt-grafica--nombres-girados"/);
  assert.match(grafica({ datos: datosDe(...Array(20).fill("12,5")), forma: "linea" }), /rt-grafica--valores-girados rt-grafica--densa.*tabindex="0" role="region" aria-label="Gráfica"/);
  const enorme = grafica({ datos: datosDe(...Array(60).fill("12,5")), forma: "linea" });
  assert.match(enorme, /rt-grafica--barras rt-grafica--tumbada"/);
  assert.doesNotMatch(enorme, /<svg|tabindex/);
});

test("grafica con opcionales vacíos es igual que sin ellos", () => {
  const solo = grafica({ datos: datosDe(1) });
  assert.doesNotMatch(solo, /figcaption|nota|undefined/);
  assert.equal(grafica({ datos: datosDe(1), forma: "", titulo: null, nota: "" }), solo);
});

test("grafica avisa de lo que está mal", () => {
  for (const datos of [undefined, "", []]) assert.throws(() => grafica({ datos }), /grafica: falta datos/);
  for (const datos of [{ a: 1 }, "A", [3], [null]]) assert.throws(() => grafica({ datos }), /datos debe ser una lista/);
  assert.throws(() => grafica({ datos: [{ valor: 1 }] }), /falta datos\[0\]\.nombre/);
  assert.throws(() => grafica({ datos: [{ nombre: "A" }] }), /falta datos\[0\]\.valor/);
  for (const valor of ["-1", -1, "2 s", "mucho", NaN, "1e5"]) {
    assert.throws(() => grafica({ datos: [{ nombre: "A", valor }] }), /no es un número admitido\. .*no se admiten negativos/);
  }
  assert.throws(() => grafica({ datos: datosDe(1), forma: "tarta" }), /Usa uno de estos: barras, linea/);
});

test("grafica escapa el HTML malicioso", () => {
  const malo = '"><script>alert(1)</script>';
  for (const forma of ["barras", "linea"]) {
    const html = grafica({ forma, titulo: malo, nota: malo, datos: [{ nombre: malo, valor: 1 }] });
    assert.doesNotMatch(html, /<script|=""/);
  }
  assert.throws(() => grafica({ datos: [{ nombre: "A", valor: malo }] }), /no es un número admitido/);
});
