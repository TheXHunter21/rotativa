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

/** Indica si un texto normal se lee bien sobre un fondo. */
export const seLee = (color, fondo) => contraste(color, fondo) >= CONTRASTE_MINIMO;

/** Color de texto para un fondo: la tinta de la edición si se lee bien; si no, blanco o casi negro. */
export function textoSobre(fondo, { tinta }) {
  if (seLee(tinta, fondo)) return tinta;
  return contraste(BLANCO, fondo) >= contraste(CASI_NEGRO, fondo) ? BLANCO : CASI_NEGRO;
}

/** Mezcla dos códigos. parte es lo que se toma del segundo, de 0 a 1. */
export function mezclar(uno, otro, parte) {
  const canales = [1, 3, 5].map((i) => {
    const [a, b] = [uno, otro].map((codigo) => parseInt(codigo.slice(i, i + 2), 16));
    return Math.round(a + (b - a) * parte).toString(16).padStart(2, "0");
  });
  return `#${canales.join("")}`;
}

/** El mismo color con una opacidad de 0 a 1, como #rrggbbaa. Puesto sobre un fondo, da lo mismo que mezclar. */
const conAlfa = (color, opacidad) => color + Math.round(opacidad * 255).toString(16).padStart(2, "0");

/** Lo que se tiene que diferenciar una mancha de color de su fondo para que se vea. */
const SE_NOTA = 1.15;
const SE_DISTINGUE = 1.5;

/** El fondo un poco más cercano al texto, hasta la parte indicada, sin que el texto deje de leerse. */
function velar(fondo, texto, parte) {
  return [parte, parte / 2, parte / 4].map((una) => mezclar(fondo, texto, una)).find((color) => seLee(texto, color)) ?? fondo;
}

/**
 * Color de rotulador para subrayar un texto: el secundario de la edición si se nota y deja leer; si no, otro de sus
 * colores o, como último recurso, el fondo un poco más cercano al texto.
 */
export function marcadorSobre(fondo, texto, { secundario, principal, papel }) {
  const vale = (color) => contraste(color, fondo) >= SE_NOTA && seLee(texto, color);
  const mezclas = [texto, BLANCO, CASI_NEGRO].flatMap((color) => [0.25, 0.2, 0.15, 0.1].map((parte) => mezclar(fondo, color, parte)));
  return [secundario, principal, papel, ...mezclas].find(vale) ?? velar(fondo, texto, 0.05);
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

/** Color de los iconos de una bibliografía. Es el mismo que en el tema. */
export const GRIS_ICONO = "#596273";

/** Ese gris, más cercano al color del texto si hace falta para que se distinga sobre un fondo. */
export const grisSobre = (fondo, paleta) => acercar(GRIS_ICONO, fondo, paleta, CONTRASTE_DIBUJO);

/** Los dos juegos de colores de un código. Son los mismos que en el tema. suave es el de los números de línea. */
export const CODIGO = {
  claro: {
    fondo: "#ffffff", franja: "#f3f5fb", borde: "#d5dae6", resalte: "#fff0c7", tinta: "#1b2233", suave: "#596273", marca: "#1746c7",
    comentario: "#596273", texto: "#0b6646", numero: "#a8321a", clave: "#1746c7", metodo: "#7a2ba6", clase: "#8a4b00",
  },
  oscuro: {
    fondo: "#0f172a", franja: "#1c2640", borde: "#0f172a", resalte: "#3a372d", tinta: "#e6ebf5", suave: "#a3aec2", marca: "#8fb4ff",
    comentario: "#a3aec2", texto: "#8fdcae", numero: "#ff9f88", clave: "#8fb4ff", metodo: "#e3a3f2", clase: "#f2bd7d",
  },
};

/** Contraste del texto con el que aún caben otros colores que se lean. */
const HOLGADO = 7.5;

/** El tema de código en el que mejor se lee un color: claro u oscuro. */
export const temaPara = (color) =>
  contraste(color, CODIGO.claro.fondo) >= contraste(color, CODIGO.oscuro.fondo) ? "claro" : "oscuro";

/**
 * Colores de un código sobre un fondo cualquiera. Parten del tema más parecido y se acercan al del texto lo justo para
 * leerse sobre el fondo, la franja y las líneas resaltadas.
 */
export function codigoSobre(fondo, paleta) {
  const tinta = textoSobre(fondo, paleta);
  const modelo = CODIGO[temaPara(tinta)];
  const contrario = contraste(tinta, BLANCO) > contraste(tinta, CASI_NEGRO) ? BLANCO : CASI_NEGRO;
  // Si la mezcla quita demasiado contraste, los demás colores no tendrían sitio: se aleja el fondo del texto, que lo aumenta.
  const tono = (color, partes, minimo) => {
    const parte = partes.find((una) => {
      const mezcla = mezclar(fondo, color, una);
      return contraste(mezcla, fondo) >= minimo && contraste(tinta, mezcla) >= HOLGADO;
    });
    return parte ? [color, parte] : [contrario, 0.25];
  };
  const franja = mezclar(fondo, ...tono(tinta, [0.05, 0.08, 0.12], 1.05));
  const velo = tono("#ffc83d", [0.2, 0.3, 0.4], SE_NOTA);
  const resalte = mezclar(fondo, ...velo);
  // Una sombra negra quita contraste a un texto oscuro. Si apenas le queda, se aclara el borde en vez de oscurecerlo.
  const oscura = [CASI_NEGRO, contrario === CASI_NEGRO ? 0.6 : 0.08];
  const sombra = [fondo, resalte].every((detras) => seLee(tinta, mezclar(detras, ...oscura))) ? oscura : [BLANCO, 0.4];
  const fondos = [fondo, franja, resalte, mezclar(fondo, ...sombra), mezclar(resalte, ...sombra)];
  const leer = (color) => {
    const tonos = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((parte) => mezclar(color, tinta, parte));
    return tonos.find((uno) => fondos.every((detras) => seLee(uno, detras))) ?? tinta;
  };
  const deTexto = ["suave", "marca", "comentario", "texto", "numero", "clave", "metodo", "clase"];
  return { fondo, franja, borde: fondo, resalte, velo: conAlfa(...velo), sombra: conAlfa(...sombra), tinta, ...Object.fromEntries(deTexto.map((nombre) => [nombre, leer(modelo[nombre])])) };
}

/** Color del icono de un destacado: el suyo, si lo tiene, o el que destaca sobre ese fondo. */
export function iconoSobre(icono, fondo, paleta) {
  const propio = Object.hasOwn(DESTACADOS, icono) ? DESTACADOS[icono].icono : null;
  return propio ? acercar(propio, fondo, paleta, CONTRASTE_DIBUJO) : destacadoSobre(fondo, paleta);
}

/** Tonos de un fondo a otro, sin llegar a ninguno de los dos. */
const intermedios = (uno, otro) => Array.from({ length: 19 }, (_, i) => mezclar(uno, otro, (i + 1) / 20));

/**
 * Color para un borde: el preferido, u otro de la edición, que se vea sobre lo que hay dentro y sobre lo que hay fuera.
 * Si ninguno contrasta con los dos, como entre un fondo muy oscuro y un papel claro, el tono que más se distingue de
 * ambos: uno que solo contrasta con el de dentro se confundiría con el de fuera.
 */
export function bordeSobre(dentro, fuera, preferido, paleta) {
  const menor = (color) => Math.min(contraste(color, dentro), contraste(color, fuera));
  const { principal, secundario, papel, tinta } = paleta;
  const elegido = [preferido, tinta, principal, textoSobre(dentro, paleta), secundario, papel].find((color) => menor(color) >= CONTRASTE_DIBUJO);
  if (elegido) return elegido;
  return [BLANCO, CASI_NEGRO, ...intermedios(dentro, fuera)].reduce((mejor, color) => (menor(color) > menor(mejor) ? color : mejor));
}

/** Indica si la sombra de un recuadro se confunde con él y necesita un hueco entre los dos. */
export const pideHueco = (sombra, dentro) => contraste(sombra, dentro) < CONTRASTE_DIBUJO;

/**
 * Color para la sombra de un recuadro. Cae fuera, así que ahí se tiene que ver siempre. Se prefiere uno que también se
 * distinga del recuadro; si no lo hay, el que más se le acerque, y pideHueco() dice que hay que separarlos.
 */
export function sombraSobre(dentro, fuera, paleta) {
  const { principal, secundario, papel, tinta } = paleta;
  const visibles = [principal, tinta, textoSobre(fuera, paleta), secundario, papel].filter((color) => contraste(color, fuera) >= CONTRASTE_DIBUJO);
  return (
    visibles.find((color) => !pideHueco(color, dentro)) ??
    visibles.reduce((mejor, color) => (contraste(color, dentro) > contraste(mejor, dentro) ? color : mejor))
  );
}

/** Fondos suaves para las filas de una tabla: el de una de cada dos y el de la que se señala, que se nota más. */
export function filasSobre(fondo, texto, { principal, papel, tinta }) {
  const tono = (partes, minimo) =>
    [principal, texto, papel, tinta, BLANCO, CASI_NEGRO]
      .flatMap((color) => partes.map((parte) => mezclar(fondo, color, parte)))
      .find((color) => contraste(color, fondo) >= minimo && seLee(texto, color)) ?? velar(fondo, texto, partes[0] / 2);
  return { alterna: tono([0.08, 0.12, 0.18, 0.25], 1.12), resaltada: tono([0.24, 0.3, 0.4, 0.5], 1.3) };
}
