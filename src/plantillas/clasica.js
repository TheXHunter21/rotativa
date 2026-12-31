// Plantilla clásica: decide dónde va cada bloque. No dibuja nada por su cuenta.

import { rejilla } from "../componentes.js";
import { TIPOS_BLOQUE } from "../formato.js";

/** Un tipo nuevo se admite en todas las zonas, salvo que se excluya aquí. */
const EN_COLUMNA = TIPOS_BLOQUE;
const EN_FILA = TIPOS_BLOQUE.filter((tipo) => !["titular", "filete"].includes(tipo));

export const ficha = {
  nombre: "clasica",
  descripcion: "Portada de periódico tradicional, con una noticia principal, columnas laterales y breves.",
  distribuciones: ["tres", "dos", "una"],
  zonas: {
    principal: EN_COLUMNA,
    izquierda: EN_COLUMNA,
    derecha: EN_COLUMNA,
    inferior: EN_FILA,
  },
  etiquetas: ["periodismo", "historia"],
};

const MAX_FILA_INFERIOR = 4;
const MAX_FILA_RESTO = 3;

/** Tipos que abren una noticia: entre ellos y el bloque siguiente no se pone separador. */
const ABREN = ["titular", "filete"];

/** Tipos que llevan un separador encima cuando van debajo de otro bloque. */
const SE_SEPARAN = ["articulo", "titular", "breve", "recuadro"];

/** Una zona desconocida pasa a la columna lateral, para no perder el bloque. */
function zonaDe(bloque) {
  return Object.keys(ficha.zonas).includes(bloque.zona) ? bloque.zona : "derecha";
}

/** Aspecto por defecto de un bloque según dónde está. Lo que diga el propio bloque tiene prioridad. */
function aspectoPorDefecto(bloque, { primerTitular, primerArticulo }, esPrincipal) {
  const aspecto = {};
  if (bloque.tipo === "articulo" || bloque.tipo === "titular") {
    const primerNivel = esPrincipal ? 1 : 2;
    aspecto.nivel = bloque === primerTitular ? primerNivel : primerNivel + 1;
  }
  if (bloque.tipo === "articulo" && esPrincipal && bloque === primerArticulo) {
    aspecto.columnas = 2;
    aspecto.capital = true;
  }
  return aspecto;
}

function llevaSeparador(bloque, anterior) {
  if (!anterior || ABREN.includes(anterior.tipo)) return false;
  const tieneMarco = bloque.tipo === "recuadro" && bloque.datos?.marco !== false;
  return SE_SEPARAN.includes(bloque.tipo) && !tieneMarco;
}

/**
 * Monta la página. El HTML sigue el orden de lectura del móvil (principal, derecha, izquierda,
 * inferior) y el CSS coloca la columna izquierda en su sitio en escritorio.
 *
 * @param {object} edicion con distribucion, titulosZona y bloques ya comprobados
 * @param {object} dibujar funciones que devuelven el HTML de cada parte
 * @returns {string} HTML
 */
export function clasica({ distribucion, titulosZona, bloques }, dibujar) {
  const enZona = (zona) => bloques.filter((bloque) => zonaDe(bloque) === zona);

  const columna = (lista, esPrincipal = false) => {
    const primeros = {
      primerTitular: lista.find(({ tipo }) => tipo === "articulo" || tipo === "titular"),
      primerArticulo: lista.find(({ tipo }) => tipo === "articulo"),
    };
    return lista
      .map((bloque, i) => {
        const aspecto = aspectoPorDefecto(bloque, primeros, esPrincipal);
        return dibujar.bloque(bloque, aspecto, llevaSeparador(bloque, lista[i - 1]));
      })
      .join("");
  };
  const fila = (lista, maximo) =>
    lista.length === 0
      ? ""
      : rejilla({
          columnas: Math.min(lista.length, maximo),
          contenido: lista.map((bloque) =>
            dibujar.bloque(bloque, ["articulo", "titular"].includes(bloque.tipo) ? { nivel: 3 } : {})
          ),
        });

  const principal = columna(enZona("principal"), true);
  const derecha = enZona("derecha");
  const izquierda = enZona("izquierda");

  // Cada columna lleva su ancho; las vacías desaparecen y las demás se reparten el sitio.
  let columnas = [];
  let debajo = "";
  if (distribucion === "tres") {
    // Se dibujan en el orden en que se leen, que es el de los titulares numerados.
    const [ladoDerecho, ladoIzquierdo] = [columna(derecha), columna(izquierda)];
    columnas = [
      { html: ladoIzquierdo, ancho: 22 },
      { html: principal, ancho: 61 },
      { html: ladoDerecho, ancho: 25 },
    ];
  } else if (distribucion === "dos") {
    columnas = [
      { html: principal, ancho: 7 },
      { html: columna([...derecha, ...izquierda]), ancho: 3 },
    ];
  } else {
    columnas = [{ html: principal, ancho: 1 }];
    debajo = fila([...derecha, ...izquierda], MAX_FILA_RESTO);
  }

  const visibles = columnas.filter(({ html }) => html);
  const izquierdaAlFinal = distribucion === "tres" && izquierda.length > 0;
  const lectura = izquierdaAlFinal ? [...visibles.slice(1), visibles[0]] : visibles;
  const portada =
    visibles.length === 0
      ? ""
      : rejilla({ columnas: visibles.map(({ ancho }) => ancho), contenido: lectura.map(({ html }) => html) });

  const inferior = fila(enZona("inferior"), MAX_FILA_INFERIOR);
  const tituloInferior = dibujar.texto(titulosZona.inferior);

  return (
    '<div class="rt-clasica">' +
    dibujar.cabecera() +
    '<main class="rt-clasica__cuerpo">' +
    (portada &&
      `<div class="rt-clasica__portada${izquierdaAlFinal ? " rt-clasica__portada--izquierda" : ""}">${portada}</div>`) +
    (debajo && `<div class="rt-clasica__resto">${debajo}</div>`) +
    (inferior &&
      '<section class="rt-clasica__inferior">' +
        (tituloInferior && `<h2 class="rt-clasica__titulo">${tituloInferior}</h2>`) +
        `${inferior}</section>`) +
    "</main></div>"
  );
}
