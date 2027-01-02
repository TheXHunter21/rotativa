import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  bandaSobre,
  bordeSobre,
  cajaSobre,
  codigoSobre,
  contraste,
  DESTACADOS,
  destacadoSobre,
  esColor,
  filasSobre,
  grisSobre,
  iconoSobre,
  leerPaleta,
  mezclar,
  marcadorSobre,
  pideHueco,
  resolverColor,
  signoSobre,
  sombraSobre,
  textoSobre,
} from "../src/colores.js";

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

test("el rotulador es el secundario si se nota y deja leer; si no, busca otro color", () => {
  assert.equal(marcadorSobre("#ffffff", "#10182b", paleta), "#ffe9a8");
  assert.notEqual(marcadorSobre("#ffe9a8", "#10182b", paleta), "#ffe9a8");
  assert.notEqual(marcadorSobre("#1746c7", "#ffffff", paleta), "#ffe9a8");
});

test("la banda es la principal si se distingue de lo que tiene detrás; si no, otra", () => {
  assert.equal(bandaSobre("#ffffff", paleta), "#1746c7");
  assert.equal(bandaSobre("#1746c7", paleta), "#ffe9a8");
});

test("el rotulador y la banda automáticos dejan leer el texto sobre cualquier fondo", () => {
  const tonos = ["00", "33", "55", "77", "99", "bb", "dd", "ff"];
  const fondos = tonos.flatMap((r) => tonos.flatMap((g) => tonos.map((b) => `#${r}${g}${b}`)));
  for (const fondo of fondos) {
    for (const colores of [paleta, { principal: fondo, secundario: fondo, papel: fondo, tinta: "#808080" }]) {
      const texto = textoSobre(fondo, colores);
      const rotulador = marcadorSobre(fondo, texto, colores);
      assert.match(rotulador, /^#[0-9a-f]{6}$/);
      // En los grises medios no hay hueco para un rotulador: se queda casi igual que el fondo.
      const minimo = Math.min(4.5, contraste(texto, fondo) - 0.6);
      assert.ok(contraste(texto, rotulador) >= minimo, `${texto} sobre ${rotulador}, con ${fondo} detrás`);
      const banda = bandaSobre(fondo, colores);
      assert.ok(contraste(banda, fondo) >= 1.5, `banda ${banda} sobre ${fondo}`);
      assert.ok(contraste(textoSobre(banda, colores), banda) >= 4.5);
    }
  }
});

test("los signos de una lista se distinguen sobre cualquier fondo, y conservan su color si pueden", () => {
  assert.equal(signoSobre("bien", "#ffffff", paleta), "#0b6b55");
  for (const r of ["00", "44", "88", "cc", "ff"]) for (const g of ["00", "44", "88", "cc", "ff"]) for (const b of ["00", "88", "ff"]) {
    const fondo = `#${r}${g}${b}`;
    assert.ok(contraste(signoSobre("bien", fondo, paleta), fondo) >= 4.5, fondo);
    assert.ok(contraste(signoSobre("mal", fondo, paleta), fondo) >= 4.5, fondo);
    assert.ok(contraste(signoSobre("estrella", fondo, paleta), fondo) >= 3, fondo);
  }
});

test("los iconos de un destacado, los bordes, las cajas y las filas se distinguen sobre cualquier fondo", () => {
  assert.equal(iconoSobre("aviso", DESTACADOS.aviso.fondo, paleta), DESTACADOS.aviso.icono);
  assert.equal(cajaSobre("#ffffff", paleta), "#ffe9a8");
  assert.equal(cajaSobre("#ffe9a8", paleta), "#1746c7");
  assert.equal(bordeSobre("#ffffff", "#ffffff", "#1746c7", paleta), "#1746c7");
  for (const r of ["00", "44", "88", "cc", "ff"]) for (const g of ["00", "44", "88", "cc", "ff"]) for (const b of ["00", "88", "ff"]) {
    const fondo = `#${r}${g}${b}`;
    for (const icono of [...Object.keys(DESTACADOS), "atomo", "__proto__"]) {
      assert.ok(contraste(iconoSobre(icono, fondo, paleta), fondo) >= 3, `${icono} sobre ${fondo}`);
    }
    assert.ok(contraste(cajaSobre(fondo, paleta), fondo) >= 1.15, `caja sobre ${fondo}`);
    // Hay parejas de fondos en las que ningún color llega a 3:1 con los dos.
    const borde = bordeSobre(fondo, "#ffffff", "#1746c7", paleta);
    for (const lado of [fondo, "#ffffff"]) assert.ok(contraste(borde, lado) >= 2.5, `borde ${borde} de ${fondo} junto a ${lado}`);
    const texto = textoSobre(fondo, paleta);
    const { alterna, resaltada } = filasSobre(fondo, texto, paleta);
    for (const [fila, minimo] of [[alterna, 1.1], [resaltada, 1.25]]) {
      assert.ok(contraste(fila, fondo) >= minimo, `fila ${fila} sobre ${fondo}`);
      assert.ok(contraste(texto, fila) >= 4.5, `${texto} sobre la fila ${fila}, con ${fondo} detrás`);
    }
  }
});

test("los colores del código y el gris de un icono se leen sobre cualquier fondo", () => {
  for (const r of ["00", "33", "66", "99", "cc", "ff"]) for (const g of ["00", "33", "66", "99", "cc", "ff"]) for (const b of ["00", "55", "aa", "ff"]) {
    const fondo = `#${r}${g}${b}`;
    assert.ok(contraste(grisSobre(fondo, paleta), fondo) >= 3, `gris sobre ${fondo}`);
    const colores = codigoSobre(fondo, paleta);
    const conSombra = (detras) => mezclar(detras, colores.sombra.slice(0, 7), parseInt(colores.sombra.slice(7), 16) / 255);
    Object.assign(colores, { sombra: conSombra(colores.fondo), "resalte en sombra": conSombra(colores.resalte) });
    for (const letra of ["tinta", "suave", "marca", "comentario", "texto", "numero", "clave", "metodo", "clase"]) {
      for (const detras of ["fondo", "franja", "resalte", "sombra", "resalte en sombra"]) {
        assert.ok(contraste(colores[letra], colores[detras]) >= 4.5, `${letra} sobre ${detras}, con ${fondo}`);
      }
    }
  }
});

test("los colores automáticos dejan leer el texto con cualquier paleta en la que ya se leía", () => {
  // Un generador fijo: siempre las mismas paletas.
  let semilla = 7;
  const azar = () => `#${((semilla = (semilla * 48271) % 2147483647) % 0x1000000).toString(16).padStart(6, "0")}`;
  for (let i = 0; i < 2000; i++) {
    const [fondo, texto] = [azar(), azar()];
    if (contraste(fondo, texto) < 4.5) continue;
    const paleta = { principal: azar(), secundario: azar(), papel: azar(), tinta: azar() };
    const { alterna, resaltada } = filasSobre(fondo, texto, paleta);
    for (const color of [marcadorSobre(fondo, texto, paleta), alterna, resaltada]) assert.ok(contraste(color, texto) >= 4.5, `${fondo} ${texto} ${color}`);
  }
});

const PALETAS = readdirSync(new URL("../demo/ejemplos", import.meta.url)).map((archivo) => [
  archivo,
  leerPaleta(JSON.parse(readFileSync(new URL(`../demo/ejemplos/${archivo}`, import.meta.url))).colores),
]);

test("la sombra y el borde de un recuadro se ven con cada paleta de la demo, cada fondo y cada página", () => {
  for (const [archivo, colores] of PALETAS) {
    for (const [nombreDentro, dentro] of Object.entries(colores)) {
      for (const [nombreFuera, fuera] of Object.entries(colores)) {
        const donde = `${archivo}: ${nombreDentro} sobre ${nombreFuera}`;
        const sombra = sombraSobre(dentro, fuera, colores);
        assert.ok(contraste(sombra, fuera) >= 3, `sombra ${sombra}, ${donde}`);
        // El hueco es del color de fuera: tiene que notarse junto al recuadro.
        if (pideHueco(sombra, dentro)) assert.ok(contraste(fuera, dentro) >= 1.5, `hueco, ${donde}`);
        for (const preferido of [colores.tinta, colores.principal]) {
          const borde = bordeSobre(dentro, fuera, preferido, colores);
          assert.ok(Math.min(contraste(borde, dentro), contraste(borde, fuera)) >= 2.5, `borde ${borde}, ${donde}`);
        }
      }
    }
  }
});

test("un borde o una sombra que ya contrastaban con los dos lados usan el color preferido", () => {
  assert.equal(sombraSobre("#ffffff", "#ffffff", paleta), "#1746c7");
  assert.equal(sombraSobre("#ffe9a8", "#ffffff", paleta), "#1746c7");
  assert.equal(sombraSobre("#10182b", "#10182b", paleta), "#ffffff");
  assert.equal(bordeSobre("#ffe9a8", "#ffffff", "#10182b", paleta), "#10182b");
});
