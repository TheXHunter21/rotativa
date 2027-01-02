// Mira, sin navegador, si se distinguen las piezas de cada variante con cada paleta, cada fondo y cada página.

import { readdirSync, readFileSync } from "node:fs";
import { renderizar } from "../../src/rotativa.js";
import { cambiarEstilos, crearHoja, leerHtml } from "./hoja.js";
import { fallosDe, leerColor, piezasDe } from "./piezas.js";
import { clasicaDe, edicionDe, ESTILOS_CLASICA, FONDOS, PAGINAS, paletasDe, variantesDe } from "./variantes.js";

const url = (ruta) => new URL(`../../${ruta}`, import.meta.url);
const leer = (ruta) => readFileSync(url(ruta), "utf8");

/** Las publicaciones de la demo, por su nombre. */
export const publicaciones = () =>
  Object.fromEntries(readdirSync(url("demo/ejemplos")).map((archivo) => [archivo.replace(".json", ""), JSON.parse(leer(`demo/ejemplos/${archivo}`))]));

const conBloques = (nodo) => (nodo.atributos?.["data-rt-bloque"] ? [nodo] : (nodo.hijos ?? []).flatMap(conBloques));

/** Recorre todas las combinaciones y llama a mirar({ variante, paleta, pagina, fondo, piezas }) con cada una. */
export function recorrer(mirar, { paletas = paletasDe(publicaciones()), variantes = variantesDe("normal"), clasica = true } = {}) {
  const hoja = crearHoja(leer("src/temas/clasico.css"), leer("src/rotativa.css"));
  const lector = {
    estilo: hoja.estilo,
    hijos: (nodo) => nodo.hijos.filter((hijo) => hijo.etiqueta),
    texto: (nodo) => nodo.hijos.map((hijo) => hijo.texto ?? "").join(""),
    clases: (nodo) => [...nodo.clases],
    etiqueta: (nodo) => nodo.etiqueta,
    marcado: (nodo) => "checked" in nodo.atributos,
  };
  // El HTML es el mismo con cada paleta, salvo los atributos style: se lee una sola vez.
  const arboles = new Map();
  const mirarTodos = (edicion, lista, colorDeFuera, donde) => {
    const estilos = [];
    const clave = renderizar(edicion).replace(/ style="([^"]*)"/g, (_, estilo) => (estilos.push(estilo), ' style=""'));
    if (!arboles.has(clave)) arboles.set(clave, leerHtml(clave));
    const arbol = arboles.get(clave);
    cambiarEstilos(arbol, estilos);
    const bloques = conBloques(arbol.raiz);
    if (bloques.length !== lista.length) throw new Error(`Salen ${bloques.length} bloques de ${lista.length}`);
    const fuera = leerColor(colorDeFuera ?? hoja.estilo(bloques[0]).variables["--rt-papel"], "#000000");
    bloques.forEach((nodo, i) => mirar({ variante: lista[i], ...donde, piezas: piezasDe(nodo, fuera, lector) }));
  };
  for (const [paleta, colores] of paletas) {
    for (const pagina of PAGINAS) {
      for (const fondo of FONDOS) {
        const lista = fondo ? variantes.filter(({ conFondo }) => conFondo) : variantes;
        mirarTodos(edicionDe(lista, { colores, fondo, pagina }), lista, colores[pagina], { paleta, pagina, fondo });
      }
    }
  }
  for (const estilo of clasica ? ESTILOS_CLASICA : []) mirarTodos(clasicaDe(variantes, estilo), variantes, null, { paleta: `clasica, ${estilo.color}`, pagina: estilo.papel, fondo: "" });
}

/** Fallos agrupados por variante y pieza, del que más se repite al que menos. */
export function agrupar(opciones) {
  const grupos = new Map();
  let miradas = 0;
  recorrer(({ variante, paleta, pagina, fondo, piezas }) => {
    miradas += piezas.length;
    for (const fallo of fallosDe(piezas)) {
      const clave = `${variante.nombre} | ${fallo.clase} | ${fallo.pieza}`;
      if (!grupos.has(clave)) grupos.set(clave, { clave, casos: [], peor: Infinity });
      const grupo = grupos.get(clave);
      grupo.casos.push({ paleta, pagina, fondo, ...fallo });
      grupo.peor = Math.min(grupo.peor, fallo.contraste);
    }
  }, opciones);
  return { miradas, grupos: [...grupos.values()].sort((a, b) => b.casos.length - a.casos.length) };
}
