// Plantilla secciones: secciones una debajo de otra, cada una con sus columnas. No dibuja nada por su cuenta.

import { esObjeto } from "../datos.js";
import { ESPACIOS, MAX_COLUMNAS_SECCION } from "../formato.js";
import { CIRCULARES } from "../medidas.js";

export const ficha = {
  nombre: "secciones",
  descripcion: "Secciones apiladas con columnas libres, para revistas, informes, debates, apuntes o periódicos.",
  distribuciones: [],
  zonas: {},
  etiquetas: ["revista", "informe", "debate", "apuntes", "periodismo"],
};

/** Los títulos cuelgan del nombre de la publicación y los artículos, de ellos. */
const NIVELES = new Map([["titular", 1], ["articulo", 2]]);

const lista = (valor) => (Array.isArray(valor) ? valor : []);

/** Anchos de las columnas. Si no valen, se reparte el sitio a partes iguales entre las listas de contenido. */
function leerAnchos(columnas, contenido) {
  const valen =
    Array.isArray(columnas) &&
    columnas.length > 0 &&
    columnas.length <= MAX_COLUMNAS_SECCION &&
    columnas.every((ancho) => Number.isFinite(ancho) && ancho > 0);
  return valen ? columnas : Array(Math.min(Math.max(contenido.length, 1), MAX_COLUMNAS_SECCION)).fill(1);
}

/**
 * Renglones que caben, más o menos, en media hoja A4, y letras en un renglón a todo el ancho. Una sección que pasa de ellos es
 * larga. Solo importa en Safari, que no sabe repetir el aire de una sección en cada hoja y solo parte las largas, y en las
 * secciones de Firefox que no puede partir mejor. Chrome no lo mira: decide el CSS.
 */
const RENGLONES = 28;
const LETRAS = 105;
const LETRAS_CODIGO = 90;

/** Renglones que ocupan las piezas que no son texto. */
const ALTOS = { foto: 14, grafica: 13, formula: 4, circulo: 6 };

/** Campos que no se ven, o que ocupan lo mismo digan lo que digan. */
const SIN_ALTO = ["imagen", "alternativo", "enlace", "piezas", "filas", "codigo", "posicion", "icono", "cierre", "marca", "cabeceras", "archivo"];

/** Renglones que ocupa un bloque en papel, a ojo, en una columna con esa parte del ancho. */
function contarRenglones({ tipo, datos }, parte) {
  if (!esObjeto(datos) || typeof tipo !== "string") return 1;
  let total = Object.hasOwn(ALTOS, tipo) ? ALTOS[tipo] : 1;
  if (tipo === "tabla") total += 1.8 * lista(datos.filas).length;
  if (tipo === "codigo" && typeof datos.codigo === "string") {
    // Una línea que no cabe sigue en las de abajo.
    for (const linea of datos.codigo.split("\n")) total += Math.max(1, Math.ceil(linea.length / (LETRAS_CODIGO * parte)));
  }
  if (tipo === "recuadro" && CIRCULARES.includes(datos.forma)) total += ALTOS.circulo;
  if (esObjeto(datos.foto)) total += ALTOS.foto;
  const contar = (valor) => {
    if (typeof valor === "string") total += Math.max(1, valor.length / (LETRAS * parte));
  };
  for (const [campo, valor] of Object.entries(datos)) {
    if (campo === "forma" && ["titular", "filete", "cita", "cifra", "recuadro"].includes(tipo)) continue;
    if (SIN_ALTO.includes(campo) || (tipo === "grafica" && campo === "datos")) continue;
    contar(valor);
    for (const elemento of lista(valor)) {
      contar(elemento);
      if (esObjeto(elemento)) contar(Object.values(elemento).filter((texto) => typeof texto === "string").join(" "));
    }
  }
  return total;
}

/**
 * Monta la página. El HTML sigue el orden de lectura del móvil: con tres columnas y la central más ancha,
 * esa va primero y el CSS la devuelve al centro en escritorio.
 *
 * @param {object} edicion con secciones, una lista de objetos
 * @param {object} dibujar funciones que devuelven el HTML de cada parte o sus atributos
 * @returns {string} HTML
 */
export function secciones({ secciones }, dibujar) {
  const cuerpo = secciones.map((seccion) => {
    const contenido = lista(seccion.contenido);
    const anchos = leerAnchos(seccion.columnas, contenido);
    const ultima = anchos.length - 1;
    const ancho = anchos.reduce((suma, uno) => suma + uno, 0);
    let larga = false;
    const fondos = anchos.map((_, i) => dibujar.fondo(lista(seccion.fondosColumnas)[i]));

    // En el orden en que se leen, que es el de los titulares numerados.
    const centralPrimero = anchos.length === 3 && anchos[1] > Math.max(anchos[0], anchos[2]);
    const orden = centralPrimero ? [1, 0, 2] : anchos.map((_, i) => i);
    const columnas = orden.map((i) => {
      // Si hay más listas que columnas, las que sobran van a la última: ningún bloque se pierde.
      const bloques = (i === ultima ? contenido.slice(i).flatMap(lista) : lista(contenido[i])).filter(esObjeto);
      const renglones = bloques.reduce((suma, bloque) => suma + contarRenglones(bloque, anchos[i] / ancho), 0);
      if (renglones > RENGLONES) larga = true;
      const html = bloques
        .map((bloque) =>
          dibujar.bloque(bloque, NIVELES.has(bloque.tipo) ? { nivel: NIVELES.get(bloque.tipo) } : {}, [
            lista(seccion.fondosColumnas)[i],
            seccion.fondo,
          ])
        )
        .join("");
      return `<div class="rt-seccion__columna"${fondos[i]}>${html}</div>`;
    });

    const clases = [
      "rt-seccion",
      `rt-seccion--${ESPACIOS.includes(seccion.espacio) ? seccion.espacio : "normal"}`,
      fondos.some(Boolean) && "rt-seccion--fondos",
      seccion.linea === true && "rt-seccion--linea",
      seccion.centrado === true && "rt-seccion--centrada",
      centralPrimero && "rt-seccion--central",
      larga && "rt-seccion--larga",
    ];
    return (
      `<section class="${clases.filter(Boolean).join(" ")}"${dibujar.seccion(seccion, anchos)}>` +
      `${columnas.join("")}</section>`
    );
  });

  return (
    `<div class="rt-secciones">${dibujar.cabecera()}` +
    `<main class="rt-secciones__cuerpo">${cuerpo.join("")}</main>${dibujar.pie()}</div>`
  );
}
