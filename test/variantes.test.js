// Cada bloque con cada forma, cada fondo y cada fondo de sección, con las paletas de la demo y otras difíciles: lo que se
// dibuja tiene que distinguirse de lo que tiene al lado. Los colores salen del CSS de verdad, sin navegador.

import assert from "node:assert/strict";
import { test } from "node:test";
import { agrupar } from "../herramientas/revision/colores.js";
import { fallosDe } from "../herramientas/revision/piezas.js";
import { variantesDe } from "../herramientas/revision/variantes.js";
import { BLOQUES } from "../src/formato.js";

/**
 * Fallos conocidos y sin arreglar: la pieza, las variantes en las que falla y en cuántas combinaciones. La prueba falla si
 * sale uno nuevo o más veces, y también si se arregla uno: entonces se quita de aquí. Esta lista tiene que quedarse vacía.
 */
const PENDIENTES = {
  // La línea sobre la explicación y la de debajo de la cabecera de un código son del color del fondo.
  "rt-codigo__explicacion línea": { "codigo · oscuro": 280, codigo: 224, "codigo · sin cabecera": 224 },
  "rt-codigo__franja línea": { codigo: 176, "codigo · oscuro": 176 },
  // Una forma que solo es relleno desaparece si su fondo es como el de la página.
  "rt-codigo__marco línea": { "codigo · oscuro": 83, codigo: 72, "codigo · sin cabecera": 72, "codigo · suelto": 72 },
  "rt-codigo__marco mancha": { "codigo · oscuro": 69, codigo: 66, "codigo · sin cabecera": 66, "codigo · suelto": 66 },
  "rt-recuadro__disco mancha": { "recuadro · circular · sin marco": 134, "recuadro · parche": 66, "recuadro · parche · sin marco": 66 },
  "rt-recuadro--doblada mancha": { "recuadro · doblada": 66 },
  "rt-recuadro--sin-marco mancha": { "recuadro · doblada · sin marco": 66 },
  "rt-destacado--informacion mancha": { destacado: 67 },
  "rt-destacado--bombilla mancha": { "destacado · bombilla": 67 },
  "rt-destacado--chincheta mancha": { "destacado · chincheta": 67 },
  "rt-destacado--aviso mancha": { "destacado · aviso": 66 },
  "rt-destacado mancha": { "destacado · atomo": 66 },
  "rt-cita__globo mancha": { "cita · globo": 66, "cita · globo · con imagen": 66 },
  "rt-cita--color mancha": { "cita · color": 66 },
  "rt-titular__texto rotulador": { "titular · marcador": 66 },
  // La letra sobre un rotulador elegido a mano. Aquí avisos() sí lo dice.
  "rt-titular__texto texto": { "titular · marcador": 100 },
  // La raya roja del margen no cambia con el fondo.
  "rt-recuadro--cuaderno raya 1": { "recuadro · cuaderno": 40 },
  "rt-recuadro--sin-marco raya 1": { "recuadro · cuaderno · sin marco": 40 },
  // Por una centésima, en una paleta de colores casi iguales.
  "rt-c-clave texto": { codigo: 4, "codigo · oscuro": 4, "codigo · sin cabecera": 4 },
};

/** Opciones que no cambian ningún color. "npm run revisar" sí las mira. */
const MISMOS_COLORES = ["con saltos", "sin comillas", "con números", "línea gruesa"];

test("en ninguna variante se pierde una pieza, salvo las pendientes", () => {
  const { miradas, grupos } = agrupar({ variantes: variantesDe("normal").filter(({ opcion }) => !MISMOS_COLORES.includes(opcion)) });
  assert.ok(miradas > 150000, `solo se han mirado ${miradas} piezas`);

  const vistos = {};
  const ejemplos = {};
  for (const { clave, casos } of grupos) {
    const [variante, , pieza] = clave.split(" | ");
    (vistos[pieza] ??= {})[variante] = casos.length;
    const { paleta, pagina, fondo, contraste } = casos[0];
    ejemplos[`${pieza}, ${variante}`] = `paleta ${paleta}, sobre ${pagina}, ${fondo ? `fondo ${fondo}` : "sin fondo"}, contraste ${contraste.toFixed(2)}`;
  }
  const claves = (lista) => Object.entries(lista).flatMap(([pieza, suyas]) => Object.entries(suyas).map(([variante, veces]) => [`${pieza}, ${variante}`, veces]));
  const [antes, ahora] = [new Map(claves(PENDIENTES)), new Map(claves(vistos))];
  const peores = [...ahora].filter(([clave, veces]) => veces > (antes.get(clave) ?? 0)).map(([clave, veces]) => `${clave}: ${veces} veces. Por ejemplo, ${ejemplos[clave]}`);
  const mejores = [...antes].filter(([clave, veces]) => veces > (ahora.get(clave) ?? 0)).map(([clave]) => `${clave}: ${ahora.get(clave) ?? 0} veces`);
  assert.deepEqual(peores, [], "no se distinguen");
  assert.deepEqual(mejores, [], "ya fallan menos: actualiza PENDIENTES");
});

test("se miran todos los bloques con todas sus formas", () => {
  const vistas = new Set(variantesDe("normal").map(({ tipo, forma }) => `${tipo} ${forma}`));
  for (const [tipo, { forma }] of Object.entries(BLOQUES)) for (const una of forma?.opciones ?? [""]) assert.ok(vistas.has(`${tipo} ${una}`), `falta ${tipo} ${una}`);
});

test("una línea que no se ve no es un fallo si el relleno marca la forma, ni al revés", () => {
  const pieza = (datos) => ({ pieza: "x", color: [200, 200, 200], junto: [200, 200, 200], contraste: 1, ...datos });
  assert.equal(fallosDe([pieza({ clase: "linea", minimo: 1.5 })]).length, 1);
  assert.equal(fallosDe([pieza({ clase: "linea", minimo: 1.5, relleno: true })]).length, 0);
  assert.equal(fallosDe([pieza({ clase: "relleno", minimo: 1.15, linea: true })]).length, 0);
  // La misma luz y otro tono: se ve.
  assert.equal(fallosDe([pieza({ clase: "relleno", minimo: 1.15, color: [255, 243, 207], junto: [244, 244, 244], contraste: 1.01 })]).length, 0);
});
