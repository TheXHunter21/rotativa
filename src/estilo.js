// Aspecto de la plantilla secciones: convierte los colores, fuentes y estilos de una edición en variables.
//
// Cada fondo redefine las variables de color del tema, así que los componentes se adaptan sin saberlo.
// Todo es tolerante: un valor mal escrito se ignora. De avisar se encarga validar().

import {
  bandaSobre,
  bordeSobre,
  cajaSobre,
  CODIGO,
  codigoSobre,
  DESTACADOS,
  destacadoSobre,
  filasSobre,
  grisSobre,
  iconoSobre,
  marcadorSobre,
  pideHueco,
  resolverColor,
  seLee,
  signoSobre,
  sombraSobre,
  temaPara,
  textoSobre,
} from "./colores.js";
import { ALINEACIONES, GROSORES_BORDE, TAMANOS, TEMAS_CODIGO } from "./componentes.js";
import { enLimites, esObjeto, falta } from "./datos.js";
import { CON_MARCAS, estiloDe, tieneFondo } from "./formato.js";
import { buscarFuente, familiaDeTexto, leerFuentes } from "./fuentes.js";
import { CIRCULARES, LETRA, TAMANO_RECUADRO } from "./medidas.js";

/** Valor de una tabla para una clave que viene de la edición, y por tanto puede ser cualquier cosa. */
const buscarEn = (tabla, clave) => (typeof clave === "string" && Object.hasOwn(tabla, clave) ? tabla[clave] : undefined);

const pintar = (color) => ({ tinta: color, "tinta-suave": color, hilo: color, acento: color });

/** Variables para un color de fondo, con el color de texto que se lee bien sobre él. */
function sobreFondo(codigo, paleta) {
  return {
    papel: codigo,
    "papel-fondo": codigo,
    ...pintar(textoSobre(codigo, paleta)),
    acento: destacadoSobre(codigo, paleta),
  };
}

/** Variables de una parte con fondo y color opcionales. El color elegido se respeta aunque no se lea bien. */
export function variablesColor({ fondo, color }, paleta) {
  const [codigoFondo, codigoColor] = [resolverColor(fondo, paleta), resolverColor(color, paleta)];
  return {
    ...(codigoFondo ? sobreFondo(codigoFondo, paleta) : {}),
    ...(codigoColor ? pintar(codigoColor) : {}),
  };
}

/** Variables de toda la página. */
export function variablesPagina(fuentes, paleta) {
  const { titulos, textos } = leerFuentes(fuentes);
  return {
    ...sobreFondo(paleta.papel, paleta),
    "fuente-cabecera": titulos.familia,
    "peso-cabecera": titulos.peso,
    "fuente-titular": titulos.familia,
    "peso-titular": titulos.peso,
    "fuente-texto": familiaDeTexto(textos),
    "fuente-datos": familiaDeTexto(textos),
    ...(titulos.unGrosor || textos.unGrosor ? { sintesis: "none" } : {}),
    ...(titulos.ancho ? { "ancho-letra": titulos.ancho } : {}),
    ...(titulos.interlineado ? { interlineado: titulos.interlineado } : {}),
    ...(titulos.soloTitulos ? { "fuente-antetitulo": familiaDeTexto(textos) } : {}),
  };
}

/** Lo que ocupa una letra normal, en partes de su tamaño. */
const ANCHO_LETRA = 0.62;

/** Variables de la fuente propia de un bloque. Las tres últimas solo hacen falta si cambian las de la página. */
function variablesFuente(fuente, { titulos, textos }) {
  return {
    "fuente-titular": fuente.familia,
    "peso-titular": fuente.peso,
    "fuente-texto": familiaDeTexto(fuente),
    "fuente-datos": familiaDeTexto(fuente),
    ...(fuente.unGrosor || titulos.unGrosor || textos.unGrosor ? { sintesis: fuente.unGrosor ? "none" : "auto" } : {}),
    ...(fuente.ancho || titulos.ancho ? { "ancho-letra": fuente.ancho ?? ANCHO_LETRA } : {}),
    ...(fuente.interlineado || titulos.interlineado ? { interlineado: fuente.interlineado ?? 0 } : {}),
  };
}

/**
 * Fuente del antetítulo de un titular con fuente propia. Va en pequeño y una letra de adorno no se leería: toma la de los
 * textos. Con las demás es la del título, que initial recupera si la página la había cambiado.
 */
function variablesAntetitulo(fuente, { titulos, textos }) {
  if (fuente.soloTitulos) return { "fuente-antetitulo": familiaDeTexto(textos) };
  return titulos.soloTitulos ? { "fuente-antetitulo": "initial" } : {};
}

/** Variables de la cabecera: solo su nombre cambia de fuente. */
export function variablesCabecera(aspecto, paleta) {
  if (!esObjeto(aspecto)) return {};
  const fuente = buscarFuente(aspecto.fuente);
  return {
    ...variablesColor(aspecto, paleta),
    ...(fuente ? { "fuente-cabecera": fuente.familia, "peso-cabecera": fuente.peso } : {}),
    ...(fuente?.unGrosor ? { sintesis: "none" } : {}),
    ...(fuente ? { interlineado: fuente.interlineado ?? 0 } : {}),
  };
}

/** Campos con letra grande, donde una palabra larga podría no caber en su columna. */
const GRANDES = { titular: "titulo", articulo: "titulo", grafica: "titulo", palabra: "palabra", cifra: "valor", cita: "texto", definicion: "termino" };

/** Letras de la palabra más larga del texto grande de un bloque, para ajustarla al imprimir. */
function letrasDe({ tipo, datos }) {
  if (!esObjeto(datos)) return {};
  const textos = [datos[buscarEn(GRANDES, tipo)], tipo === "cifra" ? datos.segundo : null].filter((texto) => typeof texto === "string");
  const letras = textos.join(" ").split(/\s+/).reduce((maximo, palabra) => Math.max(maximo, palabra.length), 0);
  // Una comilla puede ir pegada a la palabra más larga.
  return letras === 0 ? {} : { letras: tipo === "cita" ? letras + 1 : letras };
}

/** Formas que llevan un color detrás del texto, y cómo se elige si no lo dice el estilo. */
const FONDOS_DE_FORMA = {
  titular: { banda: bandaSobre, marcador: rotularSobre },
  cita: { color: bandaSobre, globo: rotularSobre, "globo-borde": (fondo) => fondo },
};

function rotularSobre(fondo, paleta, color) {
  return marcadorSobre(fondo, color ?? textoSobre(fondo, paleta), paleta);
}

/**
 * Tema de un código: el que pide o, si solo elige el color de la letra, el que la deja leerse. Con un fondo propio, null:
 * los colores se calculan para él.
 */
export function temaDeCodigo(estilo, paleta) {
  if (resolverColor(estilo?.fondo, paleta)) return null;
  if (TEMAS_CODIGO.includes(estilo?.tema)) return estilo.tema;
  const color = resolverColor(estilo?.color, paleta);
  return color ? temaPara(color) : TEMAS_CODIGO[0];
}

/** Variables de un código. Su explicación va fuera del marco: solo toma el color elegido si ahí se lee. */
function variablesCodigo(estilo, fondo, paleta) {
  const [propio, color] = [resolverColor(estilo.fondo, paleta), resolverColor(estilo.color, paleta)];
  const colores = propio ? codigoSobre(propio, paleta) : {};
  return {
    ...(color && seLee(color, fondo) ? pintar(color) : {}),
    ...Object.fromEntries(Object.entries(colores).map(([nombre, valor]) => [`codigo-${nombre}`, valor])),
    ...(color ? { "codigo-letra": color } : {}),
  };
}

/** Color que un titular, una cita o un código ponen detrás de su texto, sin llenar toda su caja, o null si no lo ponen. */
export function fondoDeForma({ tipo, datos, estilo }, fondo, paleta) {
  if (tipo === "codigo") return resolverColor(estilo?.fondo, paleta) ?? CODIGO[temaDeCodigo(estilo, paleta)].fondo;
  const elegir = buscarEn(buscarEn(FONDOS_DE_FORMA, tipo) ?? {}, datos?.forma);
  if (!elegir) return null;
  return resolverColor(estilo?.fondo, paleta) ?? elegir(fondo, paleta, resolverColor(estilo?.color, paleta));
}

/** Formas de recuadro que son una mancha de color: sin un fondo no se verían. */
const RECUADROS_LLENOS = ["doblada", "parche"];

/** Color de toda la caja de un bloque: el que elige o, si su pieza necesita uno, el que le toca. Si no, null. */
export function fondoPropio({ tipo, datos, estilo }, fondo, paleta) {
  if (!tieneFondo(tipo)) return null;
  const elegido = resolverColor(estilo?.fondo, paleta);
  if (elegido) return elegido;
  if (tipo === "recuadro" && RECUADROS_LLENOS.includes(datos?.forma)) return cajaSobre(fondo, paleta);
  if (tipo === "destacado") return buscarEn(DESTACADOS, iconoDe(datos))?.fondo ?? cajaSobre(fondo, paleta);
  return null;
}

const iconoDe = (datos) => (typeof datos?.icono === "string" && !falta(datos.icono) ? datos.icono : "informacion");

/** Lo que se ensancha una letra en negrita. */
const NEGRITA = 1.08;

/** Lo que necesita elegirCirculo() del estilo de un recuadro, o null si su forma no es un círculo. */
export function aspectoDeCirculo({ tipo, datos, estilo }, fuentes) {
  if (tipo !== "recuadro" || !CIRCULARES.includes(datos?.forma)) return null;
  const fuente = buscarFuente(estilo?.fuente) ?? leerFuentes(fuentes).textos;
  const conNegrita = estilo?.negrita === true && !fuente.unGrosor;
  return {
    letra: (fuente.letra ?? LETRA) * (conNegrita ? NEGRITA : 1),
    tamano: enLimites(estilo?.tamano, TAMANOS) ? estilo.tamano : TAMANO_RECUADRO,
    ...(enLimites(estilo?.grosor, GROSORES_BORDE) ? { grosor: estilo.grosor } : {}),
  };
}

/** Variables de la sombra de un recuadro. Si se confunde con él, se separan con un hueco del color de fuera. */
function variablesSombra(elegida, dentro, fuera, paleta) {
  const color = elegida ?? sombraSobre(dentro, fuera, paleta);
  return { "color-sombra": color, ...(pideHueco(color, dentro) ? { "hueco-sombra": fuera } : {}) };
}

/** Variables del borde de un recuadro o de una definición. El doble de siempre no las necesita. */
function variablesBorde({ tipo, datos, estilo }, dentro, fuera, paleta) {
  if (!["recuadro", "definicion"].includes(tipo)) return {};
  const forma = tipo === "recuadro" ? datos?.forma || "doble" : "";
  const elegido = resolverColor(estilo.colorBorde, paleta);
  const preferido = ["redondeado", "circular"].includes(forma) ? paleta.principal : paleta.tinta;
  // Estas tres sacan su línea de los colores del bloque: solo cambian si se pide.
  // El pespunte de un parche va por dentro: lo de fuera no lo toca.
  const alLado = forma === "parche" ? dentro : fuera;
  const automatico = ["doble", "cuaderno", "doblada"].includes(forma) ? null : bordeSobre(dentro, alLado, preferido, paleta);
  const color = elegido ?? automatico;
  return {
    ...(color ? { "color-borde": color } : {}),
    ...(enLimites(estilo.grosor, GROSORES_BORDE) ? { "grosor-borde": `${estilo.grosor}px` } : {}),
    ...(forma === "sombra" ? variablesSombra(resolverColor(estilo.colorSombra, paleta), dentro, fuera, paleta) : {}),
  };
}

/** Qué celdas de una tabla son cabecera, por si se les pone un color. */
const conCabecera = (datos, cual) => ["ambas", cual].includes(datos?.cabeceras || "ambas");

/** Variables de los colores de una tabla. */
function variablesTabla({ datos, estilo }, dentro, paleta) {
  const variables = {};
  const pintarZona = (zona, valor) => {
    const color = resolverColor(valor, paleta);
    if (color) Object.assign(variables, { [`${zona}-fondo`]: color, [`${zona}-tinta`]: textoSobre(color, paleta) });
  };
  if (conCabecera(datos, "fila")) pintarZona("cabecera", estilo.colorCabecera);
  if (conCabecera(datos, "columna")) pintarZona("columna", estilo.colorColumna);
  const filas = filasSobre(dentro, resolverColor(estilo.color, paleta) ?? textoSobre(dentro, paleta), paleta);
  if (estilo.filasAlternas === true) variables["fila-alterna"] = filas.alterna;
  if (estilo.resaltarFila === true) variables["fila-resaltada"] = filas.resaltada;
  return variables;
}

/** Clases de una tabla según sus ajustes, sin el prefijo rt-bloque--. */
export function ajustesDeTabla({ tipo, datos, estilo }, variables) {
  if (tipo !== "tabla" || !esObjeto(estilo)) return [];
  const ajustes = [
    estilo.lineasColumnas === true && "columnas",
    estilo.borde === true && "borde",
    variables["cabecera-fondo"] && "cabecera",
    variables["columna-fondo"] && "columna",
    variables["fila-alterna"] && "alternas",
    variables["fila-resaltada"] && "resaltar",
  ].filter(Boolean);
  // Con un color o una línea al lado, el texto de cada celda necesita aire por los dos lados.
  if (ajustes.length > 0) ajustes.push("celdas");
  return estilo.lineasFilas === false ? [...ajustes, "sin-lineas"] : ajustes;
}

/** Los colores de los signos que dibuja una lista. */
function signosDe({ forma, marca, puntos }) {
  if (forma === "estrellas") return ["estrella"];
  if (!["check", "equis", "casillas"].includes(forma)) return [];
  const usadas = [forma, marca, ...(Array.isArray(puntos) ? puntos.map((punto) => punto?.marca) : [])];
  // Una casilla marcada con un check es del color de la edición.
  return [forma !== "casillas" && usadas.includes("check") && "bien", usadas.includes("equis") && "mal"].filter(Boolean);
}

/** Con el texto centrado o a la derecha, las comillas grandes van encima y no a la izquierda. */
const COMILLAS_ENCIMA = { "comillas-posicion": "static", "comillas-hueco": 0 };

/** A qué lados del texto de un filete van sus líneas: 1 si hay y 0 si no. Con el texto a un lado, solo queda la otra. */
const LINEAS = { izquierda: { antes: 0, despues: 1 }, centro: { antes: 1, despues: 1 }, derecha: { antes: 1, despues: 0 } };

/** Variables que dependen de lo que lleva el bloque y del color que tiene detrás. */
function variablesContenido(bloque, fondo, paleta, fuentes) {
  // La cita de un artículo no tiene estilo propio, pero sí hereda su alineación.
  if (bloque.tipo === "articulo" && esObjeto(bloque.datos?.cita)) {
    return variablesContenido({ tipo: "cita", datos: bloque.datos.cita, estilo: { alineacion: bloque.estilo?.alineacion } }, fondo, paleta, fuentes);
  }
  const { tipo, datos } = bloque;
  const estilo = esObjeto(bloque.estilo) ? bloque.estilo : {};
  const dentro = fondoPropio(bloque, fondo, paleta) ?? fondo;
  const variables = variablesBorde({ tipo, datos, estilo }, dentro, fondo, paleta);
  if (tipo === "tabla") Object.assign(variables, variablesTabla({ datos, estilo }, dentro, paleta));
  const detras = tipo === "codigo" ? null : fondoDeForma({ tipo, datos, estilo }, fondo, paleta);
  if (detras) {
    variables["forma-fondo"] = detras;
    if (datos.forma !== "marcador") variables["forma-tinta"] = resolverColor(estilo.color, paleta) ?? textoSobre(detras, paleta);
    if (datos.forma === "banda") {
      const { banda } = buscarFuente(estilo.fuente) ?? leerFuentes(fuentes).titulos;
      if (banda) variables["relleno-banda"] = banda;
    }
  }
  const fuente = buscarFuente(estilo.fuente) ?? leerFuentes(fuentes).textos;
  if (CON_MARCAS.includes(tipo) && fuente.unGrosor) {
    const texto = resolverColor(estilo.color, paleta) ?? textoSobre(dentro, paleta);
    variables.rotulador = marcadorSobre(dentro, texto, paleta);
  }
  if (tipo === "lista" && esObjeto(datos)) {
    for (const signo of signosDe(datos)) variables[signo] = signoSobre(signo, fondo, paleta);
  }
  if (tipo === "filete") Object.assign(variables, buscarEn(LINEAS, estilo.alineacion));
  if (tipo === "cita" && datos?.forma === "comillas-grandes" && ["centro", "derecha"].includes(estilo.alineacion)) Object.assign(variables, COMILLAS_ENCIMA);
  const colorIcono = Object.hasOwn(estiloDe(tipo), "colorIcono") ? resolverColor(estilo.colorIcono, paleta) : null;
  if (colorIcono) variables["color-icono"] = colorIcono;
  else if (tipo === "destacado") variables["color-icono"] = iconoSobre(iconoDe(datos), dentro, paleta);
  if (tipo === "referencias" && Array.isArray(datos?.lista) && datos.lista.some((obra) => obra?.icono)) {
    variables["gris-icono"] = grisSobre(fondo, paleta);
  }
  const colorVariacion = tipo === "cifra" ? resolverColor(estilo.colorVariacion, paleta) : null;
  if (colorVariacion) variables["color-variacion"] = colorVariacion;
  return variables;
}

/**
 * Variables de un bloque: las de su estilo, las de su contenido y las letras de su palabra más larga.
 *
 * @param {object} bloque
 * @param {string} fondo código del color que tiene detrás
 * @param {object} paleta
 * @param {object} fuentes las de la edición, por si el bloque no elige la suya
 */
export function variablesBloque(bloque, fondo, paleta, fuentes) {
  return {
    ...variablesEstilo(bloque, fondo, paleta, fuentes),
    ...variablesContenido(bloque, fondo, paleta, fuentes),
    ...letrasDe(bloque),
  };
}

function variablesEstilo(bloque, detras, paleta, fuentes) {
  const { tipo } = bloque;
  const estilo = esObjeto(bloque.estilo) ? bloque.estilo : {};
  const variables =
    tipo === "codigo"
      ? variablesCodigo(estilo, detras, paleta)
      : variablesColor({ color: estilo.color, fondo: fondoPropio(bloque, detras, paleta) }, paleta);
  const colorDatos = Object.hasOwn(estiloDe(tipo), "colorDatos") ? resolverColor(estilo.colorDatos, paleta) : null;
  if (colorDatos) variables["color-datos"] = colorDatos;
  const fuente = buscarFuente(estilo.fuente);
  if (fuente) Object.assign(variables, variablesFuente(fuente, leerFuentes(fuentes)));
  if (fuente && tipo === "titular") Object.assign(variables, variablesAntetitulo(fuente, leerFuentes(fuentes)));
  if (estilo.negrita === true || estilo.cursiva === true) {
    const { deTexto } = fuente ?? leerFuentes(fuentes).titulos;
    if (deTexto) variables["fuente-titular"] = deTexto;
  }
  if (enLimites(estilo.tamano, TAMANOS)) variables.tamano = estilo.tamano;
  if (Object.keys(ALINEACIONES).includes(estilo.alineacion)) {
    variables.alineacion = ALINEACIONES[estilo.alineacion];
    if (estilo.alineacion === "justificado") variables.guiones = "auto";
  }
  if (typeof estilo.negrita === "boolean") variables.peso = estilo.negrita ? 700 : 400;
  if (typeof estilo.cursiva === "boolean") variables.inclinacion = estilo.cursiva ? "italic" : "normal";
  // El texto de un artículo nunca va en cursiva si no se pide: un false solo puede ser para su cita.
  if (tipo === "articulo" && estilo.cursiva === false) variables["cita-inclinacion"] = "normal";
  return variables;
}
