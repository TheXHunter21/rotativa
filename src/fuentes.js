// Fuentes que puede elegir una edición. Es una lista cerrada, para que un dato no escriba CSS libre.
// La librería no las carga: la página enlaza las direcciones que necesite.

const google = (familia) => `https://fonts.googleapis.com/css2?family=${familia}&display=swap`;

/**
 * familia incluye las alternativas del sistema; peso es el de los títulos. deTexto es la versión para texto
 * corrido, negrita y cursiva de las familias que solo tienen un dibujo fino para títulos: sin ella, el
 * navegador inventaría la negrita engordando la letra.
 *
 * Las de adorno llevan además:
 * - soloTitulos: cansan en un párrafo. Usarlas ahí no es un error, pero avisos() lo señala.
 * - unGrosor: no tienen negrita, y la página no deja que el navegador la invente.
 * - ancho: lo que ocupa una letra, en partes de su tamaño, si se aparta de lo normal. Sirve para que una palabra
 *   larga quepa en su columna.
 * - interlineado: la separación mínima de sus renglones, en partes de su tamaño. Es el alto de una Ñ más lo que
 *   baja una g, para que no choquen. Las primeras once no lo llevan: usan el de cada componente.
 * - letra: lo que ocupa de media una letra en un texto corrido, si es ancha. Sirve para saber si cabe en un círculo.
 * - banda: el relleno por arriba y por abajo de la forma banda, si con el normal quedan rendijas entre líneas.
 *
 * Las quince añadidas en la 0.4, desde jetbrains-mono, tienen licencia libre OFL.
 */
export const FUENTES = {
  "old-standard": {
    familia: '"Old Standard TT", "Times New Roman", serif',
    peso: 700,
    direccion: google("Old+Standard+TT:ital,wght@0,400;0,700;1,400"),
  },
  bodoni: {
    familia: '"Bodoni Moda", Didot, "Bodoni MT", serif',
    peso: 600,
    letra: 0.51,
    direccion: google("Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700"),
  },
  caslon: {
    familia: '"Libre Caslon Display", "Big Caslon", Georgia, serif',
    deTexto: '"Libre Caslon Text", "Big Caslon", Georgia, serif',
    peso: 400,
    letra: 0.53,
    direccion: google("Libre+Caslon+Display&family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400"),
  },
  garamond: {
    familia: '"EB Garamond", Garamond, Georgia, serif',
    peso: 700,
    direccion: google("EB+Garamond:ital,wght@0,400..700;1,400..700"),
  },
  "source-serif": {
    familia: '"Source Serif 4", Georgia, serif',
    peso: 700,
    direccion: google("Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700"),
  },
  literata: {
    familia: "Literata, Georgia, serif",
    peso: 700,
    letra: 0.52,
    direccion: google("Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400..700"),
  },
  stix: {
    familia: '"STIX Two Text", "Times New Roman", serif',
    peso: 700,
    direccion: google("STIX+Two+Text:ital,wght@0,400..700;1,400..700"),
  },
  schibsted: {
    familia: '"Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif',
    peso: 800,
    letra: 0.53,
    direccion: google("Schibsted+Grotesk:ital,wght@0,400..800;1,400..800"),
  },
  bricolage: {
    familia: '"Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif',
    peso: 800,
    direccion: google("Bricolage+Grotesque:opsz,wght@12..96,400..800"),
  },
  atkinson: {
    familia: '"Atkinson Hyperlegible", Verdana, sans-serif',
    peso: 700,
    direccion: google("Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400;1,700"),
  },
  gotica: {
    familia: 'UnifrakturMaguntia, "Old English Text MT", serif',
    peso: 400,
    direccion: google("UnifrakturMaguntia"),
  },
  "jetbrains-mono": {
    familia: '"JetBrains Mono", ui-monospace, Consolas, monospace',
    peso: 700,
    interlineado: 1.22,
    letra: 0.64,
    direccion: google("JetBrains+Mono:ital,wght@0,400..700;1,400..700"),
  },
  "space-mono": {
    familia: '"Space Mono", ui-monospace, Consolas, monospace',
    peso: 700,
    interlineado: 1.22,
    letra: 0.65,
    direccion: google("Space+Mono:ital,wght@0,400;0,700;1,400;1,700"),
  },
  lexend: {
    familia: "Lexend, Verdana, sans-serif",
    peso: 700,
    interlineado: 1.24,
    letra: 0.56,
    direccion: google("Lexend:wght@400..700"),
  },
  "patrick-hand": {
    familia: '"Patrick Hand", "Segoe Print", "Comic Sans MS", cursive',
    peso: 400,
    interlineado: 1.25,
    ancho: 0.52,
    unGrosor: true,
    direccion: google("Patrick+Hand"),
  },
  "bungee-shade": {
    familia: '"Bungee Shade", Impact, sans-serif',
    peso: 400,
    interlineado: 1.28,
    letra: 0.78,
    unGrosor: true,
    soloTitulos: true,
    ancho: 0.86,
    direccion: google("Bungee+Shade"),
  },
  "bungee-inline": {
    familia: '"Bungee Inline", Impact, sans-serif',
    peso: 400,
    interlineado: 1.14,
    letra: 0.68,
    unGrosor: true,
    soloTitulos: true,
    ancho: 0.76,
    direccion: google("Bungee+Inline"),
  },
  rampart: {
    familia: '"Rampart One", Impact, sans-serif',
    peso: 400,
    interlineado: 1.35,
    letra: 0.59,
    unGrosor: true,
    soloTitulos: true,
    ancho: 0.7,
    direccion: google("Rampart+One"),
  },
  "press-start": {
    familia: '"Press Start 2P", ui-monospace, Consolas, monospace',
    peso: 400,
    interlineado: 1.25,
    letra: 1.07,
    banda: 0.13,
    unGrosor: true,
    soloTitulos: true,
    ancho: 1.02,
    direccion: google("Press+Start+2P"),
  },
  "cutive-mono": {
    familia: '"Cutive Mono", "Courier New", monospace',
    peso: 400,
    interlineado: 1.12,
    letra: 0.65,
    unGrosor: true,
    soloTitulos: true,
    direccion: google("Cutive+Mono"),
  },
  "cabin-sketch": {
    familia: '"Cabin Sketch", "Comic Sans MS", sans-serif',
    peso: 700,
    interlineado: 1.22,
    soloTitulos: true,
    direccion: google("Cabin+Sketch:wght@400;700"),
  },
  bebas: {
    familia: '"Bebas Neue", Impact, "Arial Narrow", sans-serif',
    peso: 400,
    interlineado: 1.1,
    ancho: 0.48,
    unGrosor: true,
    soloTitulos: true,
    direccion: google("Bebas+Neue"),
  },
  "dm-serif": {
    familia: '"DM Serif Display", Georgia, serif',
    peso: 400,
    interlineado: 1.2,
    unGrosor: true,
    soloTitulos: true,
    direccion: google("DM+Serif+Display:ital@0;1"),
  },
  bangers: {
    familia: "Bangers, Impact, sans-serif",
    peso: 400,
    interlineado: 1.32,
    banda: 0.14,
    ancho: 0.52,
    unGrosor: true,
    soloTitulos: true,
    direccion: google("Bangers"),
  },
  stardos: {
    familia: '"Stardos Stencil", Georgia, serif',
    peso: 700,
    interlineado: 1.24,
    soloTitulos: true,
    direccion: google("Stardos+Stencil:wght@400;700"),
  },
  righteous: {
    familia: 'Righteous, "Trebuchet MS", sans-serif',
    peso: 400,
    interlineado: 1.22,
    letra: 0.53,
    unGrosor: true,
    soloTitulos: true,
    direccion: google("Righteous"),
  },
};

const POR_DEFECTO = { titulos: "old-standard", textos: "source-serif" };

/** Devuelve una fuente de la lista, o null si falta o no existe. */
export function buscarFuente(nombre) {
  return typeof nombre === "string" && Object.hasOwn(FUENTES, nombre) ? FUENTES[nombre] : null;
}

/** Fuente de las fórmulas: sin una fuente matemática, el navegador no dibuja las raíces. */
export const DIRECCION_FORMULAS = google("STIX+Two+Math");

/** La letra del código, en bloque o dentro de una frase. */
export const DIRECCION_CODIGO = FUENTES["jetbrains-mono"].direccion;

/** Direcciones de las fuentes del tema en la plantilla clasica, según el rótulo que elige la edición. */
export function direccionesClasica(rotulo) {
  const { "old-standard": titulos, "source-serif": textos, gotica } = FUENTES;
  return [
    ...(["clasica", "moderna"].includes(rotulo) ? [] : [gotica.direccion]),
    titulos.direccion,
    textos.direccion,
    google("Archivo+Narrow:wght@400..700"),
  ];
}

/** Familia para texto corrido, negrita y cursiva. */
export const familiaDeTexto = ({ familia, deTexto }) => deTexto ?? familia;

/** Las fuentes de títulos y textos de una edición, con la de por defecto si falta alguna. */
export function leerFuentes(fuentes) {
  return Object.fromEntries(
    Object.entries(POR_DEFECTO).map(([uso, nombre]) => [uso, buscarFuente(fuentes?.[uso]) ?? FUENTES[nombre]])
  );
}
