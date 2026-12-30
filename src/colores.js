// Colores de una edición: qué valores se admiten y qué color de texto se lee bien sobre cada fondo.
// Es un cálculo puro: no consulta la página ni el tema.

import { esObjeto } from "./datos.js";

/** Colores con nombre que define cada edición. */
export const COLORES = ["principal", "secundario", "papel", "tinta"];

/** Los que se usan si la edición no los indica. */
const POR_DEFECTO = { principal: "#1d3d6b", secundario: "#dcd8cc", papel: "#efeeea", tinta: "#161616" };

const BLANCO = "#ffffff";

/** Con un negro más claro, algunos fondos medios no llegarían a 4,5:1 ni con él ni con el blanco. */
const CASI_NEGRO = "#060606";

const CONTRASTE_MINIMO = 4.5;

/** Un código #rrggbb. Es una expresión cerrada porque el valor acaba en un atributo style. */
export function esCodigoColor(valor) {
  return typeof valor === "string" && /^#[0-9a-f]{6}$/i.test(valor);
}

/** Un nombre de COLORES o un código #rrggbb. */
export function esColor(valor) {
  return COLORES.includes(valor) || esCodigoColor(valor);
}

/** Los cuatro colores de una edición. Los que faltan o están mal escritos toman el de por defecto. */
export function leerPaleta(colores) {
  const elegidos = esObjeto(colores) ? colores : {};
  return Object.fromEntries(
    COLORES.map((nombre) => [nombre, esCodigoColor(elegidos[nombre]) ? elegidos[nombre] : POR_DEFECTO[nombre]])
  );
}

/** Convierte un color en su código, o devuelve null si falta o está mal escrito. */
export function resolverColor(valor, paleta) {
  if (!esColor(valor)) return null;
  return COLORES.includes(valor) ? paleta[valor] : valor;
}

function luminancia(codigo) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(codigo.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste entre dos códigos, de 1 a 21, según las pautas WCAG. */
export function contraste(uno, otro) {
  const [clara, oscura] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
  return (clara + 0.05) / (oscura + 0.05);
}

const seLee = (color, fondo) => contraste(color, fondo) >= CONTRASTE_MINIMO;

/** Color de texto para un fondo: la tinta de la edición si se lee bien; si no, blanco o casi negro. */
export function textoSobre(fondo, { tinta }) {
  if (seLee(tinta, fondo)) return tinta;
  return contraste(BLANCO, fondo) >= contraste(CASI_NEGRO, fondo) ? BLANCO : CASI_NEGRO;
}

/** Mezcla dos códigos. parte es lo que se toma del segundo, de 0 a 1. */
function mezclar(uno, otro, parte) {
  const canales = [1, 3, 5].map((i) => {
    const [a, b] = [uno, otro].map((codigo) => parseInt(codigo.slice(i, i + 2), 16));
    return Math.round(a + (b - a) * parte).toString(16).padStart(2, "0");
  });
  return `#${canales.join("")}`;
}

/** Lo que se tiene que diferenciar una mancha de color de su fondo para que se vea. */
const SE_NOTA = 1.15;
const SE_DISTINGUE = 1.5;

/**
 * Color de rotulador para subrayar un texto: el secundario de la edición si se nota y deja leer; si no, otro de sus
 * colores o, como último recurso, el fondo un poco más cercano al texto.
 */
export function marcadorSobre(fondo, texto, { secundario, principal, papel }) {
  const vale = (color) => contraste(color, fondo) >= SE_NOTA && seLee(texto, color);
  const mezclas = [0.25, 0.2, 0.15, 0.1].map((parte) => mezclar(fondo, texto, parte));
  return [secundario, principal, papel, ...mezclas].find(vale) ?? mezclar(fondo, texto, 0.05);
}

/** Color para una banda de fondo: el principal si se distingue de lo que hay detrás; si no, otro de la edición. */
export function bandaSobre(fondo, paleta) {
  const { principal, secundario, tinta } = paleta;
  return [principal, secundario, tinta].find((color) => contraste(color, fondo) >= SE_DISTINGUE) ?? textoSobre(fondo, paleta);
}

/** Color para una caja que se tiene que notar: el secundario o, si se confunde con lo de detrás, otro de la edición. */
export function cajaSobre(fondo, { secundario, principal, papel, tinta }) {
  return [secundario, principal, papel, tinta].find((color) => contraste(color, fondo) >= SE_NOTA) ?? mezclar(fondo, tinta, 0.1);
}

/** Color para destacar sobre un fondo: el principal si se lee bien; si no, el del texto. */
export function destacadoSobre(fondo, paleta) {
  return seLee(paleta.principal, fondo) ? paleta.principal : textoSobre(fondo, paleta);
}

/** Colores de lo que está bien, de lo que está mal y de las estrellas. Son los mismos que en el tema. */
const SIGNOS = { bien: "#0b6b55", mal: "#b42318", estrella: "#b86e00" };

/** Lo que tiene que contrastar cada uno. Una estrella es solo un adorno. */
const CONTRASTE_SIGNOS = { bien: CONTRASTE_MINIMO, mal: CONTRASTE_MINIMO, estrella: 3 };

/** Acerca un color al del texto lo justo para que se distinga sobre un fondo. */
function acercar(color, fondo, paleta, minimo) {
  const texto = textoSobre(fondo, paleta);
  const tonos = [0, 0.15, 0.3, 0.45, 0.6, 0.75].map((parte) => mezclar(color, texto, parte));
  return tonos.find((tono) => contraste(tono, fondo) >= minimo) ?? texto;
}

/** Color de un signo, más cercano al del texto si hace falta para que se distinga sobre un fondo. */
export const signoSobre = (signo, fondo, paleta) => acercar(SIGNOS[signo], fondo, paleta, CONTRASTE_SIGNOS[signo]);

/** Fondo e icono de los destacados que tienen su propio color. Son los mismos que en el tema. */
export const DESTACADOS = {
  bombilla: { fondo: "#fff3cf", icono: "#8a5a00" },
  aviso: { fondo: "#fde7e3", icono: "#b42318" },
  informacion: { fondo: "#e8edfc", icono: "#1746c7" },
  chincheta: { fondo: "#e2f3ee", icono: "#0b6b55" },
};

/** Lo que tiene que contrastar un dibujo para que se reconozca. */
export const CONTRASTE_DIBUJO = 3;

/** Color del icono de un destacado: el suyo, si lo tiene, o el que destaca sobre ese fondo. */
export function iconoSobre(icono, fondo, paleta) {
  const propio = Object.hasOwn(DESTACADOS, icono) ? DESTACADOS[icono].icono : null;
  return propio ? acercar(propio, fondo, paleta, CONTRASTE_DIBUJO) : destacadoSobre(fondo, paleta);
}

/** Color para un borde: el preferido, u otro de la edición, que se vea sobre lo que hay dentro y sobre lo que hay fuera. */
export function bordeSobre(dentro, fuera, preferido, paleta) {
  const seVe = (color) => [dentro, fuera].every((fondo) => contraste(color, fondo) >= CONTRASTE_DIBUJO);
  return [preferido, paleta.tinta, paleta.principal].find(seVe) ?? textoSobre(dentro, paleta);
}

/** Fondos suaves para las filas de una tabla: el de una de cada dos y el de la que se señala, que se nota más. */
export function filasSobre(fondo, texto, { principal, papel, tinta }) {
  const tono = (partes, minimo) =>
    [principal, texto, papel, tinta]
      .flatMap((color) => partes.map((parte) => mezclar(fondo, color, parte)))
      .find((color) => contraste(color, fondo) >= minimo && seLee(texto, color)) ?? mezclar(fondo, texto, partes[0] / 2);
  return { alterna: tono([0.08, 0.12, 0.18, 0.25], 1.12), resaltada: tono([0.24, 0.3, 0.4, 0.5], 1.3) };
}
