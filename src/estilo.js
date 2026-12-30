// Aspecto de la plantilla secciones: convierte los colores, fuentes y estilos de una edición en variables.
//
// Cada fondo redefine las variables de color del tema, así que los componentes se adaptan sin saberlo.
// Todo es tolerante: un valor mal escrito se ignora. De avisar se encarga validar().

import { bandaSobre, destacadoSobre, marcadorSobre, resolverColor, textoSobre } from "./colores.js";
import { ALINEACIONES, TAMANOS } from "./componentes.js";
import { enLimites, esObjeto } from "./datos.js";
import { estiloDe } from "./formato.js";
import { buscarFuente, familiaDeTexto, leerFuentes } from "./fuentes.js";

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

/** Indica si el fondo que elige un bloque es el de toda su caja. El de un titular es solo el de su banda o su rotulador. */
export const tieneFondo = (tipo) => tipo !== "titular" && Object.hasOwn(estiloDe(tipo), "fondo");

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
const GRANDES = { titular: "titulo", articulo: "titulo", grafica: "titulo", palabra: "palabra", cifra: "valor", cita: "texto" };

/** Letras de la palabra más larga del texto grande de un bloque, para ajustarla al imprimir. */
function letrasDe({ tipo, datos }) {
  const texto = esObjeto(datos) ? datos[buscarEn(GRANDES, tipo)] : null;
  if (typeof texto !== "string") return {};
  const letras = texto.split(/\s+/).reduce((maximo, palabra) => Math.max(maximo, palabra.length), 0);
  return letras === 0 ? {} : { letras };
}

/** Color de la banda o del rotulador de un titular, o null si su forma no lleva. */
export function fondoDeForma({ tipo, datos, estilo }, fondo, paleta) {
  if (tipo !== "titular" || !["marcador", "banda"].includes(datos?.forma)) return null;
  const elegido = resolverColor(estilo?.fondo, paleta);
  if (elegido) return elegido;
  if (datos.forma === "banda") return bandaSobre(fondo, paleta);
  return marcadorSobre(fondo, resolverColor(estilo?.color, paleta) ?? textoSobre(fondo, paleta), paleta);
}

/** Tipos cuyos textos admiten marcas, como la negrita. */
const CON_MARCAS = ["texto", "lista", "tabla"];

/** A qué lados del texto de un filete van sus líneas: 1 si hay y 0 si no. Con el texto a un lado, solo queda la otra. */
const LINEAS = { izquierda: { antes: 0, despues: 1 }, centro: { antes: 1, despues: 1 }, derecha: { antes: 1, despues: 0 } };

/** Variables que dependen de lo que lleva el bloque y del color que tiene detrás. */
function variablesContenido(bloque, fondo, paleta, fuentes) {
  const { tipo, datos } = bloque;
  const estilo = esObjeto(bloque.estilo) ? bloque.estilo : {};
  const variables = {};
  const detras = fondoDeForma({ tipo, datos, estilo }, fondo, paleta);
  if (detras) {
    variables["forma-fondo"] = detras;
    if (datos.forma === "banda") {
      variables["forma-tinta"] = resolverColor(estilo.color, paleta) ?? textoSobre(detras, paleta);
      const { banda } = buscarFuente(estilo.fuente) ?? leerFuentes(fuentes).titulos;
      if (banda) variables["relleno-banda"] = banda;
    }
  }
  const fuente = buscarFuente(estilo.fuente) ?? leerFuentes(fuentes).textos;
  if (CON_MARCAS.includes(tipo) && fuente.unGrosor) {
    const texto = resolverColor(estilo.color, paleta) ?? textoSobre(fondo, paleta);
    variables.rotulador = marcadorSobre(fondo, texto, paleta);
  }
  if (tipo === "filete") Object.assign(variables, buscarEn(LINEAS, estilo.alineacion));
  const colorIcono = Object.hasOwn(estiloDe(tipo), "colorIcono") ? resolverColor(estilo.colorIcono, paleta) : null;
  if (colorIcono) variables["color-icono"] = colorIcono;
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
    ...variablesEstilo(bloque, paleta, fuentes),
    ...variablesContenido(bloque, fondo, paleta, fuentes),
    ...letrasDe(bloque),
  };
}

function variablesEstilo({ tipo, estilo }, paleta, fuentes) {
  if (!esObjeto(estilo)) return {};
  const variables = variablesColor(
    { color: estilo.color, fondo: tieneFondo(tipo) ? estilo.fondo : null },
    paleta
  );
  const colorDatos = Object.hasOwn(estiloDe(tipo), "colorDatos") ? resolverColor(estilo.colorDatos, paleta) : null;
  if (colorDatos) variables["color-datos"] = colorDatos;
  const fuente = buscarFuente(estilo.fuente);
  if (fuente) Object.assign(variables, variablesFuente(fuente, leerFuentes(fuentes)));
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
  return variables;
}
