import { test } from "node:test";
import assert from "node:assert/strict";
import { contraste, destacadoSobre, esColor, leerPaleta, resolverColor, textoSobre } from "../src/colores.js";

const paleta = leerPaleta({ principal: "#1746c7", secundario: "#ffe9a8", papel: "#ffffff", tinta: "#10182b" });

test("contraste sigue la fórmula de WCAG", () => {
  assert.equal(contraste("#000000", "#ffffff"), 21);
  assert.equal(contraste("#ffffff", "#ffffff"), 1);
  assert.equal(contraste("#767676", "#ffffff").toFixed(2), "4.54");
});

test("el texto usa la tinta si se lee bien; si no, blanco o casi negro", () => {
  assert.equal(textoSobre("#ffe9a8", paleta), "#10182b");
  assert.equal(textoSobre("#1746c7", paleta), "#ffffff");
  assert.equal(textoSobre("#ffffff", { tinta: "#ffff00" }), "#060606");
});

test("el color destacado es el principal si se lee bien; si no, el del texto", () => {
  assert.equal(destacadoSobre("#ffe9a8", paleta), "#1746c7");
  assert.equal(destacadoSobre("#1746c7", paleta), "#ffffff");
});

test("el texto automático llega a 4,5:1 sobre cualquier fondo", () => {
  const tonos = Array.from({ length: 18 }, (_, i) => (i * 15).toString(16).padStart(2, "0"));
  // #777777 es de los más difíciles: está a medio camino entre el blanco y el negro.
  const fondos = ["#777777", ...tonos.flatMap((r) => tonos.flatMap((g) => tonos.map((b) => `#${r}${g}${b}`)))];
  for (const fondo of fondos) {
    for (const tinta of [fondo, "#808080", "#ff0000"]) {
      const texto = textoSobre(fondo, { tinta });
      assert.ok(contraste(texto, fondo) >= 4.5, `${texto} sobre ${fondo}`);
    }
  }
});

test("solo valen los cuatro nombres y los códigos #rrggbb", () => {
  for (const valor of ["principal", "tinta", "#1746c7", "#1746C7"]) assert.ok(esColor(valor), valor);
  for (const valor of ["red", "#fff", "#1746c7ff", "#1746c7;", "#1746c7\n", " #1746c7", "", null, 5, ["#1746c7"], {}, "constructor"]) {
    assert.ok(!esColor(valor), String(valor));
    assert.equal(resolverColor(valor, paleta), null);
  }
  assert.equal(resolverColor("secundario", paleta), "#ffe9a8");
});

test("un color de la edición mal escrito toma el de por defecto", () => {
  const porDefecto = leerPaleta();
  for (const colores of [null, "azul", [], { principal: "tinta", papel: "white" }]) {
    assert.deepEqual(leerPaleta(colores), porDefecto);
  }
});
