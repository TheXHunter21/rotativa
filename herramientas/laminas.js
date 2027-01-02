// "npm run laminas": guarda en la carpeta laminas/ unas imágenes con todas las variantes juntas, para mirarlas antes de cada
// versión. La carpeta no se sube. Usa un navegador: chromium si no se dice otro, como en "npm run laminas -- firefox".

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { renderizar } from "../src/rotativa.js";
import { publicaciones } from "./revision/colores.js";
import { abrir } from "./revision/navegador.js";
import { clasicaDe, edicionDe, ESTILOS_CLASICA, FONDOS, PAGINAS, paletasDe, variantesDe } from "./revision/variantes.js";

const CARPETA = new URL("../laminas/", import.meta.url);
const ALTO = 2600;
const ANCHO = 1800;

const paletas = Object.fromEntries(paletasDe(publicaciones()));

/** Una celda: un rótulo y una publicación con un solo bloque. */
const celda = (rotulo, edicion) => `<div><p class="rotulo">${rotulo}</p>${renderizar(edicion)}</div>`;

/** Las láminas: nombre → [columnas, celdas]. */
function prepararLaminas() {
  const laminas = {};
  const normales = variantesDe("normal");
  for (const tipo of new Set(normales.map((variante) => variante.tipo))) {
    const suyas = normales.filter((variante) => variante.tipo === tipo);
    // Cada forma con cada fondo, y con cada página detrás, en una paleta de la demo y en dos difíciles.
    for (const paleta of ["periodico", "papel oscuro", "rojo y verde"]) {
      const colores = paletas[paleta];
      const filas = suyas.flatMap((variante) => {
        const fondos = variante.conFondo ? FONDOS : [""];
        const conFondos = fondos.map((fondo) => celda(`${variante.nombre}${fondo ? ` · fondo ${fondo}` : ""}`, edicionDe([variante], { colores, fondo })));
        const enPaginas = variante.opcion && variante.conFondo ? [] : PAGINAS.slice(1).map((pagina) => celda(`${variante.nombre} · sobre ${pagina}`, edicionDe([variante], { colores, pagina })));
        return [...conFondos, ...enPaginas];
      });
      laminas[`${tipo} - ${paleta}`] = [5, filas];
    }
    const largos = suyas.map((_, i) => ["corto", "normal", "largo"].map((largo) => celda(`${suyas[i].nombre} · ${largo}`, edicionDe([variantesDe(largo).filter((variante) => variante.tipo === tipo)[i]], { colores: paletas.periodico }))));
    laminas[`${tipo} - largos`] = [5, largos.flat()];
  }
  const recuadros = normales.filter(({ tipo }) => tipo === "recuadro" || tipo === "cita");
  laminas.clasica = [5, [ESTILOS_CLASICA[0], ESTILOS_CLASICA[4], ESTILOS_CLASICA[8]].flatMap((estilo) => recuadros.map((variante) => celda(`${variante.nombre} · ${estilo.color}, ${estilo.papel}`, clasicaDe([variante], estilo))))];
  return laminas;
}

rmSync(CARPETA, { recursive: true, force: true });
mkdirSync(CARPETA, { recursive: true });
const navegador = await abrir(process.argv[2] ?? "chromium");
try {
  await navegador.ventana(ANCHO, ALTO + 200);
  await navegador.medidas(ANCHO, ALTO);
  let cuantas = 0;
  for (const [nombre, [columnas, celdas]] of Object.entries(prepararLaminas())) {
    const hojas = await navegador.llamar("repartir", celdas, columnas, ALTO);
    for (let i = 0; i < hojas; i++) {
      await navegador.llamar("ensenar", i);
      writeFileSync(new URL(`${nombre}${hojas > 1 ? ` ${i + 1}` : ""}.png`, CARPETA), await navegador.captura());
      cuantas++;
    }
  }
  console.log(`${cuantas} láminas en ${CARPETA.pathname}`);
} finally {
  await navegador.cerrar();
}
