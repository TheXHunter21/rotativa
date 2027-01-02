// Medidas de un texto sin mirar la pantalla: cuánto ocupa, más o menos, y si cabe en una forma.
// Un componente es puro, así que con esto elige su aspecto y el CSS hace el ajuste fino.

import { enLimites, escapar, esObjeto, terminar } from "./datos.js";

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
export const CIRCULOS = [9.5, 11.5, 13.5, 16, 18.5, 21];

/** Lado del cuadrado más grande que cabe en un círculo, en partes de su ancho. */
const CUADRADO = Math.SQRT1_2;

/**
 * La orla de cada círculo: el grosor de su línea si no se elige y, en píxeles, lo que se separa del filo el pespunte del
 * parche, que va por dentro. holgura es lo que se deja de más, en letras M. Son los valores de rotativa.css.
 */
const ORLAS = { circular: { grosor: 3, separacion: 0, holgura: 0.04 }, parche: { grosor: 2, separacion: 8, holgura: 0.5 } };

/** Formas de recuadro que son un círculo si el texto cabe. */
export const CIRCULARES = Object.keys(ORLAS);

/** Tamaño de la letra de un recuadro en la plantilla secciones, en píxeles, si no se elige. */
export const TAMANO_RECUADRO = 16.5;

/** Lo que ocupa una letra normal del texto y cuánto más la del título, que va en negrita y es mayor. */
export const LETRA = 0.49;
const ANCHO_TITULO = { minimo: 0.68, veces: 1.26 };

/** Lo que ocupa un renglón del título y uno del texto, en letras M. */
const RENGLON = { titulo: 1.44, texto: 1.5 };

/** Lo que se separan el título y el texto, en píxeles, y los párrafos entre sí, en letras M. */
const SEPARACION = { titulo: 6, parrafos: 0.3 };

/** Renglones de un texto sin saltos en un ancho dado, o Infinity si tiene una palabra que no cabe. */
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

/**
 * Lo mismo para un texto con saltos de línea, que se dibujan. Una línea vacía también ocupa un renglón. Cada línea que se
 * quede justa puede ocupar uno más, y son varias: se cuenta con algo menos de sitio.
 */
function contarConSaltos(texto, sitio) {
  const lineas = texto.split(/\r\n|\r|\n/);
  return lineas.reduce((suma, linea) => suma + contarRenglones(linea, lineas.length > 1 ? sitio * 0.95 : sitio), 0);
}

/** Más letras no caben en el círculo grande: no hace falta contarlas. */
const MAX_LETRAS = 400;

/** Un párrafo de un recuadro como se ve: su entrada, cerrada con un punto, y su texto. */
export const unirEntrada = (entrada, texto) => (entrada ? `${terminar(entrada)} ${texto}` : texto);

/**
 * El círculo más pequeño de CIRCULOS en el que cabe un recuadro, o null si no cabe en ninguno.
 *
 * @param {"circular"|"parche"} forma
 * @param {string} titulo ya escapado, como los párrafos
 * @param {string[]} parrafos cada uno con su entrada delante
 * @param {object} [aspecto] lo que cambia el estilo del bloque. Lo que falta o no vale toma el valor normal
 * @param {number} [aspecto.letra] ancho medio de una letra, en partes de su tamaño
 * @param {number} [aspecto.tamano] tamaño de la letra, en píxeles
 * @param {number} [aspecto.grosor] el de la línea, en píxeles
 */
export function elegirCirculo(forma, titulo, parrafos, aspecto) {
  if ([titulo, ...parrafos].join("").length > MAX_LETRAS) return null;
  const medida = (campo, limites, normal) => (esObjeto(aspecto) && enLimites(aspecto[campo], limites) ? aspecto[campo] : normal);
  const letra = medida("letra", { min: LETRA, max: 2 }, LETRA);
  const { separacion, holgura, grosor } = ORLAS[forma];
  const linea = separacion + medida("grosor", { min: 0, max: 100 }, grosor);
  const tamano = medida("tamano", { min: 1, max: 1000 }, TAMANO_RECUADRO);
  const orla = (2 * linea) / tamano + holgura;
  const letraTitulo = Math.max(ANCHO_TITULO.minimo, letra * ANCHO_TITULO.veces);
  const cabe = (ancho) => {
    const lado = (ancho - orla) * CUADRADO;
    const alto =
      contarRenglones(titulo, lado / letraTitulo) * RENGLON.titulo +
      SEPARACION.titulo / tamano +
      SEPARACION.parrafos * (parrafos.length - 1) +
      parrafos.reduce((suma, texto) => suma + contarConSaltos(texto, lado / letra) * RENGLON.texto, 0);
    return alto <= lado;
  };
  return CIRCULOS.find(cabe) ?? null;
}

/**
 * Lo mismo para los datos de un recuadro sin comprobar: undefined si no pide un círculo o está mal escrito.
 *
 * @returns {number|null|undefined}
 */
export function circuloDe({ forma, titulo, contenido }, aspecto) {
  if (typeof forma !== "string" || !Object.hasOwn(ORLAS, forma) || !Array.isArray(contenido)) return undefined;
  const leer = (valor) => (typeof valor === "string" || typeof valor === "number" ? escapar(String(valor).trim()) : "");
  return elegirCirculo(forma, leer(titulo), contenido.map((parte) => unirEntrada(leer(parte?.titulo), leer(parte?.texto))), aspecto);
}
