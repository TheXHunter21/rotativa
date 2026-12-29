// Aspecto de la plantilla secciones: convierte los colores, fuentes y estilos de una edición en variables.
//
// Cada fondo redefine las variables de color del tema, así que los componentes se adaptan sin saberlo.
// Todo es tolerante: un valor mal escrito se ignora. De avisar se encarga validar().

import { destacadoSobre, resolverColor, textoSobre } from "./colores.js";
import { ALINEACIONES, TAMANOS } from "./componentes.js";
import { enLimites, esObjeto } from "./datos.js";
import { estiloDe } from "./formato.js";
import { buscarFuente, familiaDeTexto, leerFuentes } from "./fuentes.js";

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
  };
}

/** Variables de la cabecera: solo su nombre cambia de fuente. */
export function variablesCabecera(aspecto, paleta) {
  if (!esObjeto(aspecto)) return {};
  const fuente = buscarFuente(aspecto.fuente);
  return {
    ...variablesColor(aspecto, paleta),
    ...(fuente ? { "fuente-cabecera": fuente.familia, "peso-cabecera": fuente.peso } : {}),
  };
}

/** Campos con letra grande, donde una palabra larga podría no caber en su columna. */
const GRANDES = { titular: "titulo", articulo: "titulo", grafica: "titulo", palabra: "palabra", cifra: "valor", cita: "texto" };

/** Letras de la palabra más larga del texto grande de un bloque, para ajustarla al imprimir. */
export function letrasDe({ tipo, datos }) {
  const texto = typeof tipo === "string" && Object.hasOwn(GRANDES, tipo) && esObjeto(datos) ? datos[GRANDES[tipo]] : null;
  if (typeof texto !== "string") return {};
  const letras = texto.split(/\s+/).reduce((maximo, palabra) => Math.max(maximo, palabra.length), 0);
  return letras > 0 ? { letras } : {};
}

/** Variables del estilo de un bloque. Recibe las fuentes de la edición por si el bloque no elige la suya. */
export function variablesBloque({ tipo, estilo }, paleta, fuentes) {
  if (!esObjeto(estilo)) return {};
  const variables = variablesColor(
    { color: estilo.color, fondo: Object.hasOwn(estiloDe(tipo), "fondo") ? estilo.fondo : null },
    paleta
  );
  const colorDatos = Object.hasOwn(estiloDe(tipo), "colorDatos") ? resolverColor(estilo.colorDatos, paleta) : null;
  if (colorDatos) variables["color-datos"] = colorDatos;
  const fuente = buscarFuente(estilo.fuente);
  if (fuente) {
    Object.assign(variables, {
      "fuente-titular": fuente.familia,
      "peso-titular": fuente.peso,
      "fuente-texto": familiaDeTexto(fuente),
      "fuente-datos": familiaDeTexto(fuente),
    });
  }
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
