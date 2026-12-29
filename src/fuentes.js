// Fuentes que puede elegir una edición. Es una lista cerrada, para que un dato no escriba CSS libre.
// La librería no las carga: la página enlaza las direcciones que necesite.

const google = (familia) => `https://fonts.googleapis.com/css2?family=${familia}&display=swap`;

/**
 * familia incluye las alternativas del sistema; peso es el de los títulos. deTexto es la versión para texto
 * corrido, negrita y cursiva de las familias que solo tienen un dibujo fino para títulos: sin ella, el
 * navegador inventaría la negrita engordando la letra.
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
    direccion: google("Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700"),
  },
  caslon: {
    familia: '"Libre Caslon Display", "Big Caslon", Georgia, serif',
    deTexto: '"Libre Caslon Text", "Big Caslon", Georgia, serif',
    peso: 400,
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
};

const POR_DEFECTO = { titulos: "old-standard", textos: "source-serif" };

/** Devuelve una fuente de la lista, o null si falta o no existe. */
export function buscarFuente(nombre) {
  return typeof nombre === "string" && Object.hasOwn(FUENTES, nombre) ? FUENTES[nombre] : null;
}

/** Fuente de las fórmulas: sin una fuente matemática, el navegador no dibuja las raíces. */
export const DIRECCION_FORMULAS = google("STIX+Two+Math");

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
