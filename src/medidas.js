// Medidas de un texto sin mirar la pantalla: cuánto ocupa, más o menos, y si cabe en una forma.
// Un componente es puro, así que con esto elige su aspecto y el CSS hace el ajuste fino.

import { escapar } from "./datos.js";

/** Número mayor de una lista. Math.max(...lista) agota la pila con una lista enorme. */
export const mayor = (numeros) => numeros.reduce((maximo, numero) => Math.max(maximo, numero), 0);

/** Texto que se ve de un HTML propio: sin etiquetas y con cada entidad como una sola letra. */
export const loQueSeVe = (html) => html.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/g, "x");

/** Letras de la palabra más larga. Con ellas se decide la forma de tablas y gráficas, sin medir la pantalla. */
export const palabraMasLarga = (html) => mayor(loQueSeVe(html).split(/\s+/).map((palabra) => palabra.length));

/** Ancho aproximado de un texto, en letras normales. Las mayúsculas, la m, los signos chinos o los emojis ocupan más. */
export function medirLetras(texto) {
  const anchoDe = (letra) => (/[MW\u2e80-\uffff]/.test(letra) ? 1.9 : /[mw]/.test(letra) ? 1.5 : /\p{Lu}/u.test(letra) ? 1.35 : 1);
  return [...texto].reduce((suma, letra) => suma + anchoDe(letra), 0);
}

/** Anchos de los círculos, de menor a mayor, en letras M del texto. Cada uno tiene su regla en rotativa.css. */
export const CIRCULOS = [9.5, 11.5, 13.5, 16];

/** Lado del cuadrado más grande que cabe en un círculo, en partes de su ancho. */
const CUADRADO = Math.SQRT1_2;

/** Lo que ocupan la línea del círculo y el pespunte del parche, que va por dentro, en letras M. */
const BORDES = { circular: 0.4, parche: 1.7 };

/** Formas de recuadro que son un círculo si el texto cabe. */
export const CIRCULARES = Object.keys(BORDES);

/** Letra del título y del texto: lo que ocupa una letra normal y un renglón, en letras M. */
const LETRA_TITULO = { ancho: 0.68, renglon: 1.44 };
const LETRA_TEXTO = { ancho: 0.49, renglon: 1.5 };

/** Renglones de un texto en un ancho dado, o Infinity si tiene una palabra que no cabe. */
function contarRenglones(texto, sitio) {
  let [renglones, ocupado] = [1, 0];
  for (const palabra of loQueSeVe(texto).split(/\s+/)) {
    const ancho = medirLetras(palabra);
    if (ancho > sitio) return Infinity;
    if (ocupado > 0 && ocupado + 0.6 + ancho > sitio) [renglones, ocupado] = [renglones + 1, 0];
    ocupado += (ocupado > 0 ? 0.6 : 0) + ancho;
  }
  return renglones;
}

/** Más letras no caben en el círculo grande: no hace falta contarlas. */
const MAX_LETRAS = 400;

/**
 * El círculo más pequeño de CIRCULOS en el que cabe un recuadro, o null si no cabe en ninguno.
 *
 * @param {"circular"|"parche"} forma
 * @param {string} titulo ya escapado, como los párrafos
 * @param {string[]} parrafos
 */
export function elegirCirculo(forma, titulo, parrafos) {
  if ([titulo, ...parrafos].join("").length > MAX_LETRAS) return null;
  const cabe = (ancho) => {
    const lado = (ancho - BORDES[forma]) * CUADRADO;
    const alto =
      contarRenglones(titulo, lado / LETRA_TITULO.ancho) * LETRA_TITULO.renglon +
      parrafos.reduce((suma, texto) => suma + 0.3 + contarRenglones(texto, lado / LETRA_TEXTO.ancho) * LETRA_TEXTO.renglon, 0);
    return alto <= lado;
  };
  return CIRCULOS.find(cabe) ?? null;
}

/**
 * Lo mismo para los datos de un recuadro sin comprobar: undefined si no pide un círculo o está mal escrito.
 *
 * @returns {number|null|undefined}
 */
export function circuloDe({ forma, titulo, contenido }) {
  if (typeof forma !== "string" || !Object.hasOwn(BORDES, forma) || !Array.isArray(contenido)) return undefined;
  const leer = (valor) => (typeof valor === "string" || typeof valor === "number" ? escapar(String(valor).trim()) : "");
  return elegirCirculo(forma, leer(titulo), contenido.map((parte) => `${leer(parte?.titulo)} ${leer(parte?.texto)}`.trim()));
}
