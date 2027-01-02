// Componentes: funciones puras que reciben un objeto de datos y devuelven un string de HTML.

import { COLORES, esCodigoColor } from "./colores.js";
import {
  AYUDA_CANTIDAD,
  AYUDA_FECHA,
  ErrorRotativa,
  elegir,
  escapar,
  enLimites,
  escribirEstilo,
  esObjeto,
  escribirFecha,
  exigirObjeto,
  exigirTexto,
  falta,
  leerBooleano,
  leerCantidad,
  leerEntero,
  leerImagen,
  leerLista,
  leerNumero,
  leerTexto,
  mostrar,
  terminar,
} from "./datos.js";
import { escribirTramos } from "./formulas.js";
import { dibujarIcono, ICONOS } from "./iconos.js";
import { colorear, lenguajeDe, separarLineas } from "./lexico.js";
import { AYUDA_ENLACE, aplicarMarcas, esEnlaceAdmitido, separarParrafos, sinMarcas } from "./marcas.js";
import { CIRCULARES, CIRCULOS, elegirCirculo, loQueSeVe, mayor, medirLetras, palabraMasLarga, unirEntrada } from "./medidas.js";

/** Las formas de la 0.1, que también se pueden escribir en "tipo". */
export const TIPOS_FILETE = ["fino", "grueso", "doble", "corto", "adorno"];
export const FORMAS_FILETE = [
  ...TIPOS_FILETE, "puntos", "guiones", "onda", "zigzag", "triple", "suave", "asteriscos", "recortable", "texto", "icono",
];
export const LINEAS_FILETE = ["sencilla", "doble", "puntos", "suave"];
export const FORMAS_TITULAR = ["normal", "marcador", "banda", "numerado", "linea"];
/** Dónde queda el texto de un titular con la forma linea. La línea ocupa el resto. */
export const LADOS_TITULAR = ["izquierda", "centro", "derecha"];
export const NIVELES = [1, 2, 3];
export const COLUMNAS_ARTICULO = [1, 2, 3];
export const COLUMNAS_TEXTO = [1, 2, 3];
export const FORMAS_LISTA = ["puntos", "numeros", "casillas", "romanos", "letras", "circulos", "check", "equis", "estrellas"];
export const CIERRES_LISTA = ["punto", "parentesis"];
export const MARCAS_LISTA = ["check", "equis"];
export const FORMAS_CITA = ["normal", "comillas-grandes", "globo", "globo-borde", "lineas", "color"];
export const FORMAS_CIFRA = ["normal", "decimales", "proporcion", "rango", "cambio"];
/** Las dos últimas antes de recortable son círculos. */
export const FORMAS_RECUADRO = [
  "doble", "fino", "redondeado", "discontinuo", "sombra", "titulo", "esquinas", "cuaderno", "doblada", "circular", "parche", "recortable",
];
export const CABECERAS_TABLA = ["ambas", "fila", "columna", "ninguna"];
export const FORMAS_GRAFICA = ["barras", "linea"];
export const RECORTES = ["16:9", "4:3", "1:1", "3:4", "21:9"];
export const LADOS_FOTO = ["izquierda", "derecha"];
export const POSICIONES_FOTO = ["izquierda", "centro", "derecha"];
export const TEMAS_CODIGO = ["claro", "oscuro"];
const MAX_COLUMNAS = 12;
export const MAX_COLUMNAS_TABLA = 20;

/** Límites de las medidas que elige quien escribe la edición. Los tamaños van en --rt-unidad. */
export const TAMANOS = { min: 12, max: 120 };
export const GROSORES_LINEA = { min: 0, max: 12 };
export const GROSORES_FILETE = { min: 1, max: 12 };
export const GROSORES_BORDE = { min: 1, max: 12 };
export const ANCHOS_FOTO = { min: 20, max: 100 };
export const ENCUADRE = { min: 0, max: 100 };
export const ALTOS_LOGO = { min: 20, max: 160 };

export const DISPOSICIONES = ["linea", "izquierda", "centro"];

/** Alineaciones, con su valor en CSS. */
export const ALINEACIONES = { izquierda: "left", centro: "center", derecha: "right", justificado: "justify" };

/** Idiomas de la palabra del día: código para el navegador y nombre para el lector. */
export const IDIOMAS = {
  ar: "Árabe", ca: "Catalán", de: "Alemán", el: "Griego", en: "Inglés", es: "Español",
  eu: "Euskera", fr: "Francés", gl: "Gallego", it: "Italiano", ja: "Japonés", ko: "Coreano",
  la: "Latín", nl: "Neerlandés", pl: "Polaco", pt: "Portugués", qu: "Quechua", ro: "Rumano",
  ru: "Ruso", zh: "Chino",
};

const ADORNO =
  '<svg class="rt-filete__adorno" viewBox="0 0 58 14">' +
  '<path d="M29 0l7 7-7 7-7-7zM11 3l4 4-4 4-4-4zM47 3l4 4-4 4-4-4z"/></svg>';

/** Caja que se desplaza en horizontal. Con tabindex también se puede mover con el teclado. */
function escribirCaja(nombre, contenido, seDesplaza) {
  const teclado = seDesplaza ? ` tabindex="0" role="region" aria-label="${nombre}"` : "";
  return `<div class="rt-caja"${teclado}>${contenido}</div>`;
}

/** Línea de fuentes, común a varios componentes. Recibe los nombres ya escapados. */
function escribirFuentes(nombres) {
  if (nombres.length === 0) return "";
  const rotulo = nombres.length === 1 ? "Fuente" : "Fuentes";
  return `<p class="rt-fuentes">${rotulo}: ${nombres.join(", ")}</p>`;
}

/** Lugar y fecha, común a cabecera y encabezado. Recibe los textos ya escapados. */
function escribirLugarYFecha(funcion, lugar, fecha, original) {
  if (!fecha) return lugar;
  const escrita = escribirFecha(fecha);
  if (escrita === null) {
    throw new ErrorRotativa(`${funcion}: fecha ${mostrar(original)} no es una fecha válida. ${AYUDA_FECHA}`);
  }
  const visible = lugar ? escrita : escrita[0].toUpperCase() + escrita.slice(1);
  const cuando = `<time datetime="${fecha}">${visible}</time>`;
  return lugar ? `${lugar}, ${cuando}` : cuando;
}

/** Lo que añade cada forma al ancho de la palabra más larga, en letras. */
const LETRAS_DE_FORMA = { banda: 1.4, numerado: 0.7 };

/**
 * Medidas de un título, en letras: la de lo más largo que no se puede partir, para encoger la letra hasta que quepa,
 * y la del título entero, para saber si puede ir en un renglón entre dos líneas.
 */
function medirTitulo(titulo, forma, numero, lado) {
  const texto = loQueSeVe(titulo);
  const palabra = mayor(texto.split(/\s+|(?<=-)/).map(medirLetras));
  return {
    letras: Number((palabra + numero.length + (LETRAS_DE_FORMA[forma] ?? 0)).toFixed(1)),
    ...(forma === "linea" && lado !== "izquierda" ? { largo: Number(medirLetras(texto).toFixed(1)) } : {}),
  };
}

/** Título y subtítulos, común a titular y articulo. Recibe los textos ya escapados. */
function escribirTitular(titulo, subtitulos, nivel, { antetitulo = "", forma = "normal", numero = "", lado } = {}) {
  if (!titulo && subtitulos.length === 0) return "";
  const etiqueta = `h${nivel + 1}`;
  const partes = subtitulos.map((texto) => `<p class="rt-titular__subtitulo">${texto}</p>`);
  if (titulo) {
    // El número es texto de verdad: lo reciben un lector de pantalla y quien copie el título.
    const delante = numero && `<span class="rt-titular__numero">${numero}</span> `;
    const letras = forma === "banda" ? `<span class="rt-titular__letras">${titulo}</span>` : titulo;
    const dentro = forma === "normal" ? titulo : `${delante}<span class="rt-titular__texto">${letras}</span>`;
    partes.unshift(
      (antetitulo && `<div class="rt-titular__antetitulo">${antetitulo}</div>`) +
        `<${etiqueta} class="rt-titular__titulo">${dentro}</${etiqueta}>`
    );
  }
  const separador = nivel === 1 ? filete({ tipo: "corto" }) : "";
  const clases = [`rt-titular--${nivel}`];
  if (forma !== "normal") clases.push("rt-titular--forma", `rt-titular--${forma}`);
  if (forma === "linea") clases.push(`rt-titular--${lado}`);
  const estilo = forma === "normal" ? "" : escribirEstilo(medirTitulo(titulo, forma, numero, lado));
  return `<div class="rt-titular ${clases.join(" ")}"${estilo}>${partes.join(separador)}</div>`;
}

/** Tramos de una onda o de un zigzag: bastan para una línea de 1500 píxeles. */
const TRAMOS = 48;

/**
 * Dibujos de los filetes que son una línea continua, según su grosor: [alto, contenido del SVG].
 * No llevan viewBox, así que sus medidas son píxeles y no se deforman; lo que sobra a los lados se recorta.
 */
const TRAZOS = {
  puntos: (grosor = 5) => {
    const mitad = grosor / 2;
    return [grosor, `<line x1="${mitad}" x2="100%" y1="${mitad}" y2="${mitad}" stroke-width="${grosor}" stroke-linecap="round" stroke-dasharray="0 ${grosor + 8}"/>`];
  },
  guiones: (grosor = 3) =>
    [grosor, `<line x2="100%" y1="${grosor / 2}" y2="${grosor / 2}" stroke-width="${grosor}" stroke-dasharray="${grosor + 13} ${grosor + 5}"/>`],
  onda: (grosor = 2) => escribirOnda(grosor, `M-768 ${grosor / 2 + 5}${"q8-10 16 0t16 0".repeat(TRAMOS)}`, 10),
  zigzag: (grosor = 2) => escribirOnda(grosor, `M-768 ${grosor / 2 + 9}${"l8-8 8 8".repeat(TRAMOS * 2)}`, 10),
  triple: (grosor = 5) => {
    const centro = grosor / 2 + 4;
    return [grosor + 8, `<path d="M0 .5h9999M0 ${grosor + 7.5}h9999"/><line x2="100%" y1="${centro}" y2="${centro}" stroke-width="${grosor}"/>`];
  },
  asteriscos: (grosor = 2) => {
    const uno = (x) => `<path d="M${x} 1.5v15M${x - 6.5} 5.2l13 7.6M${x - 6.5} 12.8l13-7.6"/>`;
    return [18, `<g stroke-width="${grosor}" stroke-linecap="round">${[-32, 0, 32].map(uno).join("")}</g>`];
  },
};

/** Una línea que se repite, centrada para que se corte igual por los dos lados. */
function escribirOnda(grosor, trazo, alto) {
  return [alto + grosor, `<svg x="50%" overflow="visible"><path stroke-width="${grosor}" d="${trazo}"/></svg>`];
}

/**
 * Línea de separación. Es decorativa: los lectores de pantalla la ignoran, salvo que lleve un texto dentro.
 *
 * @param {object} [datos]
 * @param {string} [datos.forma="fino"] una de FORMAS_FILETE
 * @param {string} [datos.tipo] nombre antiguo de forma, solo con las cinco de la 0.1. Si están los dos, vale forma
 * @param {number} [datos.grosor] de 1 a 12. Si falta, el de su forma
 * @param {string} [datos.texto] el que va dentro, con la forma "texto". Sin él, es una línea
 * @param {string} [datos.icono="estrella"] uno de ICONOS, con la forma "icono"
 * @param {"sencilla"|"doble"|"puntos"|"suave"} [datos.linea="sencilla"] la que va a los lados, con la forma "icono"
 * @returns {string} HTML
 */
export function filete(datos = {}) {
  exigirObjeto("filete", datos);
  const tipo = elegir("filete", "tipo", datos.tipo, TIPOS_FILETE, "fino");
  const forma = elegir("filete", "forma", datos.forma, FORMAS_FILETE, tipo);
  const grosor = leerNumero("filete", "grosor", datos.grosor, GROSORES_FILETE);
  const texto = leerTexto("filete", "texto", datos.texto);
  const icono = elegir("filete", "icono", datos.icono, ICONOS, "estrella");
  const linea = elegir("filete", "linea", datos.linea, LINEAS_FILETE, "sencilla");

  if (Object.hasOwn(TRAZOS, forma)) {
    const [alto, trazo] = TRAZOS[forma](grosor);
    const dentro = forma === "asteriscos" ? `<svg x="50%" overflow="visible">${trazo}</svg>` : trazo;
    return (
      `<div class="rt-filete rt-filete--${forma}"${grosor === undefined ? "" : escribirEstilo({ grosor })} aria-hidden="true">` +
      `<svg class="rt-filete__trazo" height="${alto}" fill="none" stroke="currentColor">${dentro}</svg></div>`
    );
  }
  const contenido = {
    adorno: ADORNO,
    recortable: dibujarIcono("tijeras"),
    texto: texto && `<span class="rt-filete__texto">${texto}</span>`,
    icono: dibujarIcono(icono),
  };
  const clases = [
    `rt-filete--${forma === "texto" && !texto ? "fino" : forma}`,
    ...(forma === "icono" ? [`rt-filete--linea-${linea}`] : []),
    ...(grosor === undefined ? [] : ["rt-filete--grosor"]),
  ];
  const oculto = forma === "texto" && texto ? "" : ' aria-hidden="true"';
  return (
    `<div class="rt-filete ${clases.join(" ")}"${grosor === undefined ? "" : escribirEstilo({ grosor })}${oculto}>` +
    `${contenido[forma] ?? ""}</div>`
  );
}

/**
 * Nombre del periódico con sus datos de edición. Va una vez por página, porque genera el <h1>.
 *
 * @param {object} datos
 * @param {string} datos.nombre
 * @param {string} [datos.lema] recuadro izquierdo; solo se ve en pantallas anchas
 * @param {string} [datos.aviso] recuadro derecho; solo se ve en pantallas anchas
 * @param {string} [datos.edicion] por ejemplo "Año I, número 0"
 * @param {string} [datos.lugar]
 * @param {string} [datos.fecha] en formato AAAA-MM-DD
 * @param {string} [datos.resumen] por ejemplo "17 noticias, 9 minutos"
 * @returns {string} HTML
 */
export function cabecera(datos) {
  exigirObjeto("cabecera", datos);
  const nombre = exigirTexto("cabecera", "nombre", datos.nombre);
  const [lema, aviso, edicion, lugar, fecha, resumen] =
    ["lema", "aviso", "edicion", "lugar", "fecha", "resumen"].map((campo) =>
      leerTexto("cabecera", campo, datos[campo])
    );

  const oreja = (texto) => (texto ? `<p class="rt-cabecera__oreja">${texto}</p>` : "");
  const orejas = lema || aviso ? " rt-cabecera__rotulo--orejas" : "";

  const tira = [edicion, escribirLugarYFecha("cabecera", lugar, fecha, datos.fecha), resumen]
    .filter(Boolean)
    .map((dato) => `<span>${dato}</span>`)
    .join("");

  return (
    '<header class="rt-cabecera">' +
    `<div class="rt-cabecera__rotulo${orejas}">` +
    `${oreja(lema)}<h1 class="rt-cabecera__nombre">${nombre}</h1>${oreja(aviso)}</div>` +
    filete({ tipo: "doble" }) +
    (tira ? `<div class="rt-cabecera__datos">${tira}</div>` : "") +
    "</header>"
  );
}

/**
 * Cabecera de la plantilla secciones: nombre, logotipos y datos sobre una línea. Genera el <h1>.
 *
 * Los campos fuente, color y fondo de aspecto los aplica renderizar(), que conoce los colores de la edición.
 *
 * @param {object} datos
 * @param {string} datos.nombre
 * @param {string} [datos.lema] texto bajo el nombre
 * @param {string} [datos.autor] solo el nombre; la palabra "Por" la pone la librería
 * @param {string} [datos.edicion]
 * @param {string} [datos.lugar]
 * @param {string} [datos.fecha] en formato AAAA-MM-DD
 * @param {{imagen?: string, alternativo?: string}[]} [datos.logos] los que no tienen imagen no se dibujan
 * @param {object} [datos.aspecto] disposicion ("linea", "izquierda" o "centro"), tamano del nombre,
 *   linea (grosor; 0 la quita) y altoLogos
 * @returns {string} HTML
 */
export function encabezado(datos) {
  exigirObjeto("encabezado", datos);
  const nombre = exigirTexto("encabezado", "nombre", datos.nombre);
  const [lema, autor, edicion, lugar, fecha] = ["lema", "autor", "edicion", "lugar", "fecha"].map((campo) =>
    leerTexto("encabezado", campo, datos[campo])
  );
  const aspecto = falta(datos.aspecto) ? {} : datos.aspecto;
  if (!esObjeto(aspecto)) throw new ErrorRotativa("encabezado: aspecto debe ser un objeto.");
  const disposicion = elegir("encabezado", "aspecto.disposicion", aspecto.disposicion, DISPOSICIONES, "linea");
  const medidas = {
    tamano: leerNumero("encabezado", "aspecto.tamano", aspecto.tamano, TAMANOS),
    linea: leerNumero("encabezado", "aspecto.linea", aspecto.linea, GROSORES_LINEA),
    "alto-logos": leerNumero("encabezado", "aspecto.altoLogos", aspecto.altoLogos, ALTOS_LOGO),
  };
  const puestas = Object.fromEntries(Object.entries(medidas).filter(([, valor]) => valor !== undefined));

  const lista = falta(datos.logos) ? [] : datos.logos;
  if (!Array.isArray(lista) || !lista.every(esObjeto)) {
    throw new ErrorRotativa('encabezado: logos debe ser una lista, por ejemplo [{ imagen: "…", alternativo: "…" }].');
  }
  const logos = lista
    .map((logo, i) => {
      const imagen = leerImagen("encabezado", `logos[${i}].imagen`, logo.imagen);
      const alternativo = leerTexto("encabezado", `logos[${i}].alternativo`, logo.alternativo);
      return imagen && `<img class="rt-encabezado__logo" src="${imagen}" alt="${alternativo}">`;
    })
    .join("");
  const credito = [autor && `Por ${autor}`, edicion, escribirLugarYFecha("encabezado", lugar, fecha, datos.fecha)]
    .filter(Boolean)
    .join(" · ");

  return (
    `<header class="rt-encabezado rt-encabezado--${disposicion}"${escribirEstilo(puestas)}>` +
    '<div class="rt-encabezado__marca">' +
    (logos && `<div class="rt-encabezado__logos">${logos}</div>`) +
    `<div class="rt-encabezado__rotulo"><h1 class="rt-encabezado__nombre">${nombre}</h1>` +
    (lema && `<p class="rt-encabezado__lema">${lema}</p>`) +
    "</div></div>" +
    (credito && `<p class="rt-encabezado__datos">${credito}</p>`) +
    "</header>"
  );
}

/**
 * Pie de la plantilla secciones: una nota al final, por ejemplo la universidad y el curso.
 *
 * @param {object} datos
 * @param {string} datos.texto
 * @param {"izquierda"|"centro"|"derecha"|"justificado"} [datos.alineacion="centro"]
 * @returns {string} HTML
 */
export function pie(datos) {
  exigirObjeto("pie", datos);
  const texto = exigirTexto("pie", "texto", datos.texto);
  const alineacion = elegir("pie", "alineacion", datos.alineacion, Object.keys(ALINEACIONES), "centro");
  return (
    `<footer class="rt-pie"${escribirEstilo({ alineacion: ALINEACIONES[alineacion] })}>` +
    `<p class="rt-pie__texto">${texto}</p></footer>`
  );
}

/**
 * Título de una noticia con sus subtítulos.
 *
 * El <h1> es el nombre del periódico, así que los niveles 1, 2 y 3 generan <h2>, <h3> y <h4>.
 *
 * @param {object} datos
 * @param {string} datos.titulo
 * @param {string[]} [datos.subtitulos]
 * @param {1|2|3} [datos.nivel=1] 1 para la noticia principal; 2 y 3 para las demás
 * @param {string} [datos.antetitulo] texto corto encima del título
 * @param {"normal"|"marcador"|"banda"|"numerado"|"linea"} [datos.forma="normal"]
 * @param {string} [datos.numero] el de la forma "numerado", por ejemplo "2.1". En una edición no se escribe:
 *   lo calcula renderizar(), que es quien conoce los demás titulares
 * @param {"izquierda"|"centro"|"derecha"} [datos.lado] dónde va el texto en la forma "linea". En una edición lo decide la
 *   alineacion
 * @returns {string} HTML
 */
export function titular(datos) {
  exigirObjeto("titular", datos);
  const titulo = exigirTexto("titular", "titulo", datos.titulo);
  const subtitulos = leerLista("titular", "subtitulos", datos.subtitulos);
  const nivel = elegir("titular", "nivel", datos.nivel, NIVELES, 1);
  const antetitulo = leerTexto("titular", "antetitulo", datos.antetitulo);
  const forma = elegir("titular", "forma", datos.forma, FORMAS_TITULAR, "normal");
  const numero = forma === "numerado" ? leerTexto("titular", "numero", datos.numero) : "";
  const lado = elegir("titular", "lado", datos.lado, LADOS_TITULAR, nivel === 1 ? "centro" : "izquierda");
  return escribirTitular(titulo, subtitulos, nivel, { antetitulo, forma, numero, lado });
}

/** Tamaño, recorte y posición de una foto: devuelve sus clases y su atributo style, vacíos si no hay nada. */
function leerMedidasFoto({ ancho, recorte, encuadre, rodeada, posicion }) {
  const clases = [];
  const variables = {};
  if (!falta(ancho)) {
    variables.ancho = `${leerNumero("foto", "ancho", ancho, ANCHOS_FOTO)}%`;
    clases.push(" rt-foto--ancho");
  }
  if (!falta(recorte)) {
    variables.recorte = elegir("foto", "recorte", recorte, RECORTES).replace(":", " / ");
    clases.push(" rt-foto--recorte");
  }
  if (!falta(encuadre)) {
    const vale = Array.isArray(encuadre) && encuadre.length === 2 && encuadre.every((n) => enLimites(n, ENCUADRE));
    if (!vale) throw new ErrorRotativa("foto: encuadre debe ser una lista de dos números de 0 a 100, como [50, 20].");
    variables.encuadre = encuadre.map((n) => `${n}%`).join(" ");
  }
  if (!falta(rodeada)) clases.push(` rt-foto--${elegir("foto", "rodeada", rodeada, LADOS_FOTO)}`);
  const lugar = elegir("foto", "posicion", posicion, POSICIONES_FOTO, "centro");
  // Una foto rodeada ya tiene su lado, y sin ancho ocupa toda la columna.
  if (lugar !== "centro" && !falta(ancho) && falta(rodeada)) clases.push(` rt-foto--pegada-${lugar}`);
  return [clases.join(""), escribirEstilo(variables)];
}

/**
 * Imagen con su pie. Sin imagen dibuja un hueco con la descripción, para añadirla después.
 *
 * @param {object} datos
 * @param {string} [datos.alternativo] qué se ve en la imagen, para quien no puede verla. Conviene ponerlo siempre
 * @param {string} [datos.imagen] dirección https, ruta relativa o imagen data:
 * @param {string} [datos.pie]
 * @param {string} [datos.credito] por ejemplo "Foto: Ana Ruiz"
 * @param {number} [datos.ancho=100] de 20 a 100, en tanto por ciento de la columna
 * @param {"16:9"|"4:3"|"1:1"|"3:4"|"21:9"} [datos.recorte] proporción a la que se recorta
 * @param {number[]} [datos.encuadre=[50, 50]] punto [x, y], de 0 a 100, que no debe perderse al recortar
 * @param {"izquierda"|"derecha"} [datos.rodeada] lado en el que se coloca para que el texto que sigue
 *   la rodee; en móvil va sola y ocupa toda la columna, aunque tenga ancho
 * @param {"izquierda"|"centro"|"derecha"} [datos.posicion="centro"] sitio en la columna cuando tiene un ancho
 *   menor que ella y no va rodeada
 * @returns {string} HTML
 */
export function foto(datos) {
  exigirObjeto("foto", datos);
  const alternativo = leerTexto("foto", "alternativo", datos.alternativo);
  const imagen = leerImagen("foto", "imagen", datos.imagen);
  const pie = leerTexto("foto", "pie", datos.pie);
  const credito = leerTexto("foto", "credito", datos.credito);
  const [clases, estilo] = leerMedidasFoto(datos);

  const dibujo = imagen
    ? `<img class="rt-foto__imagen" src="${imagen}" alt="${alternativo}">`
    : '<div class="rt-foto__hueco"><span class="rt-foto__aviso">Imagen pendiente</span>' +
      `${alternativo && `<span>${alternativo}</span>`}</div>`;

  const leyenda = pie && credito ? `${terminar(pie)} ${credito}` : pie || credito;

  return (
    `<figure class="rt-foto${clases}"${estilo}>${dibujo}` +
    (leyenda ? `<figcaption class="rt-foto__pie">${leyenda}</figcaption>` : "") +
    "</figure>"
  );
}

/** Comillas que abren, con la que cierra cada una. */
const COMILLAS = { "«": "»", "“": "”", "„": "“", "‘": "’", "‹": "›", '"': '"', "'": "'" };

/** Si la primera comilla de un texto cierra justo al final, y no antes: «Sí» y «no» empieza y acaba con comillas sueltas. */
function abarcanTodo(texto) {
  const [abre, cierra] = [texto[0], COMILLAS[texto[0]]];
  if (!cierra || texto.length < 2 || texto.at(-1) !== cierra) return false;
  const resto = texto.slice(1, -1);
  if (abre === cierra) {
    // Con comillas rectas, la siguiente abre otra cita si lleva un espacio delante, y cierra la primera si no.
    const otra = resto.indexOf(abre);
    return otra === -1 || /\s/.test(resto[otra - 1] ?? " ");
  }
  let abiertas = 1;
  for (const letra of resto) {
    if (letra === cierra) abiertas--;
    else if (letra === abre) abiertas++;
    if (abiertas === 0) return false;
  }
  return true;
}

/** Separa las comillas que un texto ya escapado trae alrededor. Detrás puede quedar un punto: «Hola». */
function separarComillas(texto) {
  const llano = texto.replaceAll("&quot;", '"').replaceAll("&#39;", "'");
  // Desde el final y con un bucle: una expresión regular tardaría segundos con un texto enorme lleno de puntos.
  let fin = llano.length;
  while (fin > 0 && ".,;:…".includes(llano[fin - 1])) fin--;
  const final = llano.slice(fin);
  const citado = llano.slice(0, fin);
  if (!abarcanTodo(citado)) return null;
  const escaparComillas = (parte) => parte.replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  return escaparComillas(citado.slice(1, -1).trim() + final);
}

/** Rodea un texto ya escapado con las comillas que le falten. */
function ponerComillas(texto) {
  const abierta = /^[«“]/.test(texto) && !texto.includes(COMILLAS[texto[0]]);
  const cerrada = /[»”]$/.test(texto) && !texto.includes(texto.at(-1) === "»" ? "«" : "“");
  return `${abierta ? "" : "«"}${texto}${cerrada ? "" : abierta ? COMILLAS[texto[0]] : "»"}`;
}

/** Unas comillas grandes. Son un dibujo para que se vean igual con cualquier fuente. */
const COMILLAS_GRANDES =
  '<svg class="rt-cita__comillas" viewBox="0 0 40 30" fill="currentColor" aria-hidden="true">' +
  '<path d="M16 1C7 4 1 11 1 20a8 8 0 1 0 8-8q-.8 0-1.5.2C8.5 8.5 12 5.5 17 3.5zM38 1C29 4 23 11 23 20a8 8 0 1 0 8-8q-.8 0-1.5.2C30.5 8.5 34 5.5 39 3.5z"/></svg>';

/**
 * Cita destacada. Las comillas las pone la librería, salvo que el texto ya las traiga; la cursiva, el CSS.
 *
 * @param {object} datos
 * @param {string} datos.texto
 * @param {string} [datos.autor]
 * @param {string} [datos.forma="normal"] una de FORMAS_CITA
 * @param {boolean} [datos.comillas=true] con false no se añaden, tampoco las grandes
 * @param {string} [datos.imagen] la de quien habla, solo en los globos
 * @param {string} [datos.alternativo] qué se ve en la imagen
 * @returns {string} HTML
 */
export function cita(datos) {
  exigirObjeto("cita", datos);
  const texto = exigirTexto("cita", "texto", datos.texto);
  const autor = leerTexto("cita", "autor", datos.autor);
  const forma = elegir("cita", "forma", datos.forma, FORMAS_CITA, "normal");
  const conComillas = leerBooleano("cita", "comillas", datos.comillas, true);
  const imagen = leerImagen("cita", "imagen", datos.imagen);
  const alternativo = leerTexto("cita", "alternativo", datos.alternativo);

  const dentro = conComillas ? separarComillas(texto) : null;
  const grandes = conComillas && forma === "comillas-grandes";
  const escrito = grandes ? dentro ?? texto : conComillas && dentro === null ? ponerComillas(texto) : texto;
  const frase = `<blockquote class="rt-cita__texto">${escrito}</blockquote>`;
  const clases = `rt-cita${forma === "normal" ? "" : ` rt-cita--${forma}`}`;

  if (forma === "globo" || forma === "globo-borde") {
    return (
      `<figure class="${clases}"><div class="rt-cita__escena${imagen ? " rt-cita__escena--imagen" : ""}">` +
      (imagen && `<img class="rt-cita__imagen" src="${imagen}" alt="${alternativo}">`) +
      `<div class="rt-cita__globo">${frase}${autor && imagen ? `<p class="rt-cita__autor">${autor}</p>` : ""}</div></div>` +
      (autor && !imagen ? `<figcaption class="rt-cita__autor">${autor}</figcaption>` : "") +
      "</figure>"
    );
  }
  return (
    `<figure class="${clases}">${grandes ? COMILLAS_GRANDES : ""}${frase}` +
    (autor ? `<figcaption class="rt-cita__autor">${autor}</figcaption>` : "") +
    "</figure>"
  );
}

/**
 * Noticia corta: un título y un solo párrafo.
 *
 * @param {object} datos
 * @param {string} datos.titulo
 * @param {string} datos.texto
 * @param {string} [datos.fuente] solo el nombre; la palabra "Fuente" la pone la librería
 * @returns {string} HTML
 */
export function breve(datos) {
  exigirObjeto("breve", datos);
  const titulo = exigirTexto("breve", "titulo", datos.titulo);
  const texto = exigirTexto("breve", "texto", datos.texto);
  const fuente = leerTexto("breve", "fuente", datos.fuente);

  return (
    `<article class="rt-breve"><h3 class="rt-breve__titulo">${titulo}</h3>` +
    `<p class="rt-breve__texto">${texto}</p>${escribirFuentes(fuente ? [fuente] : [])}</article>`
  );
}

/** Formas en las que el título va sin la línea corta de debajo. */
const SIN_LINEA_CORTA = ["titulo", "cuaderno", ...CIRCULARES];

/**
 * Grupo de textos cortos bajo un título: efemérides, breves o una nota.
 *
 * Un círculo es para pocas palabras. Si el texto no cabe, sale como redondeado; si lo que falta es ancho en la columna,
 * lo decide el CSS.
 *
 * @param {object} datos
 * @param {string} datos.titulo
 * @param {{titulo?: string, texto: string}[]} datos.contenido
 * @param {string} [datos.forma="doble"] una de FORMAS_RECUADRO
 * @param {boolean} [datos.marco=true] con false no se dibuja la línea, pero se conserva la silueta de la forma
 * @param {object} [datos.aspecto] la letra y el grosor de un círculo, para saber si cabe el texto. Lo pone renderizar()
 * @returns {string} HTML
 */
export function recuadro(datos) {
  exigirObjeto("recuadro", datos);
  const titulo = exigirTexto("recuadro", "titulo", datos.titulo);
  const marco = leerBooleano("recuadro", "marco", datos.marco, true);
  const forma = elegir("recuadro", "forma", datos.forma, FORMAS_RECUADRO, "doble");
  const partes = falta(datos.contenido) ? [] : datos.contenido;
  if (!Array.isArray(partes) || !partes.every(esObjeto)) {
    throw new ErrorRotativa('recuadro: contenido debe ser una lista, por ejemplo [{ titulo: "1844", texto: "…" }].');
  }
  if (partes.length === 0) throw new ErrorRotativa("recuadro: falta contenido, que es obligatorio.");

  const parrafos = partes.map((parte, i) => {
    const entrada = leerTexto("recuadro", `contenido[${i}].titulo`, parte.titulo);
    const texto = exigirTexto("recuadro", `contenido[${i}].texto`, parte.texto);
    return { entrada, texto };
  });
  const cabeza = `<h3 class="rt-recuadro__titulo">${titulo}</h3>`;
  const linea = SIN_LINEA_CORTA.includes(forma) ? "" : filete({ tipo: "corto" });
  const contenido = parrafos
    .map(({ entrada, texto }) => {
      const negrita = entrada ? `<b class="rt-recuadro__entrada">${terminar(entrada)}</b> ` : "";
      return `<p class="rt-recuadro__texto">${negrita}${texto}</p>`;
    })
    .join("");
  if (forma === "doble") {
    return `<section class="rt-recuadro${marco ? " rt-marco" : ""}">${cabeza}${linea}${contenido}</section>`;
  }

  const clases = `rt-recuadro rt-recuadro--forma rt-recuadro--${forma}${marco ? "" : " rt-recuadro--sin-marco"}`;
  if (CIRCULARES.includes(forma)) {
    const ancho = elegirCirculo(forma, titulo, parrafos.map(({ entrada, texto }) => unirEntrada(entrada, texto)), datos.aspecto);
    const circulo = ancho === null ? "" : ` rt-recuadro--circulo-${CIRCULOS.indexOf(ancho) + 1}`;
    return `<section class="${clases}${circulo}"><div class="rt-recuadro__disco">${cabeza}${contenido}</div></section>`;
  }
  // Un fieldset es lo único que corta su propia línea donde va el título, tenga detrás el color que tenga.
  if (forma === "titulo") {
    return `<fieldset class="${clases}"><legend class="rt-recuadro__leyenda">${cabeza}</legend>${contenido}</fieldset>`;
  }
  const tijeras = forma === "recortable" && marco ? dibujarIcono("tijeras") : "";
  return `<section class="${clases}">${tijeras}${cabeza}${linea}${contenido}</section>`;
}

/** Párrafos con marcas, para las piezas que llevan un texto corrido dentro. Recibe el texto ya escapado. */
const escribirParrafos = (texto, clase) =>
  separarParrafos(texto).map((parrafo) => `<p class="${clase}">${aplicarMarcas(parrafo)}</p>`).join("");

/** Lo que dice un lector de pantalla de un destacado cuyo icono tiene un significado claro. */
const CLASES_DESTACADO = { bombilla: "Idea", aviso: "Aviso", informacion: "Información", chincheta: "Recordatorio" };

/**
 * Nota que resalta entre los párrafos: un icono y un texto sobre un color.
 *
 * @param {object} datos
 * @param {string} datos.texto admite las mismas marcas que texto
 * @param {string} [datos.icono="informacion"] uno de ICONOS. bombilla, aviso, informacion y chincheta traen su propio color
 * @returns {string} HTML
 */
export function destacado(datos) {
  exigirObjeto("destacado", datos);
  const texto = exigirTexto("destacado", "texto", datos.texto);
  const icono = elegir("destacado", "icono", datos.icono, ICONOS, "informacion");
  const propio = Object.hasOwn(CLASES_DESTACADO, icono);
  return (
    `<div class="rt-destacado${propio ? ` rt-destacado--${icono}` : ""}" role="note"${propio ? ` aria-label="${CLASES_DESTACADO[icono]}"` : ""}>` +
    `${dibujarIcono(icono)}<div class="rt-destacado__contenido">${escribirParrafos(texto, "rt-destacado__texto")}</div></div>`
  );
}

const FLECHA_PLEGABLE =
  '<svg class="rt-plegable__flecha" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.5 1v10L11 6z"/></svg>';

/**
 * Preguntas o apartados que se abren y se cierran al pulsar su título. En papel salen siempre abiertos.
 *
 * El texto va detrás de su <details>, no dentro: lo de dentro lo oculta el navegador, y en papel no todos dejan
 * enseñarlo. Así lo oculta el CSS, que en papel no lo hace.
 *
 * @param {object} datos
 * @param {{titulo: string, texto: string, abierto?: boolean}[]} datos.contenido texto admite las mismas marcas que texto
 * @returns {string} HTML
 */
export function plegable(datos) {
  exigirObjeto("plegable", datos);
  const partes = falta(datos.contenido) ? [] : datos.contenido;
  if (!Array.isArray(partes) || !partes.every(esObjeto)) {
    throw new ErrorRotativa('plegable: contenido debe ser una lista, por ejemplo [{ titulo: "¿…?", texto: "…" }].');
  }
  if (partes.length === 0) throw new ErrorRotativa("plegable: falta contenido, que es obligatorio.");
  const escritas = partes.map((parte, i) => {
    const titulo = exigirTexto("plegable", `contenido[${i}].titulo`, parte.titulo);
    const texto = exigirTexto("plegable", `contenido[${i}].texto`, parte.texto);
    const abierto = leerBooleano("plegable", `contenido[${i}].abierto`, parte.abierto, false);
    return (
      `<div class="rt-plegable__parte"><details class="rt-plegable__llave"${abierto ? " open" : ""}>` +
      `<summary class="rt-plegable__titulo">${FLECHA_PLEGABLE}<span>${titulo}</span></summary></details>` +
      `<div class="rt-plegable__contenido">${escribirParrafos(texto, "rt-plegable__texto")}</div></div>`
    );
  });
  return `<div class="rt-plegable">${escritas.join("")}</div>`;
}

/**
 * Definición de un término.
 *
 * @param {object} datos
 * @param {string} datos.termino
 * @param {string} datos.texto admite las mismas marcas que texto
 * @param {string} [datos.detalle] por ejemplo "nombre, Física"
 * @returns {string} HTML
 */
export function definicion(datos) {
  exigirObjeto("definicion", datos);
  const termino = exigirTexto("definicion", "termino", datos.termino);
  const texto = exigirTexto("definicion", "texto", datos.texto);
  const detalle = leerTexto("definicion", "detalle", datos.detalle);
  return (
    `<dl class="rt-definicion"><dt class="rt-definicion__termino">${termino}</dt>` +
    (detalle && `<dd class="rt-definicion__detalle">${detalle}</dd>`) +
    `<dd class="rt-definicion__contenido">${escribirParrafos(texto, "rt-definicion__texto")}</dd></dl>`
  );
}

/**
 * Palabra del día, en cualquiera de los idiomas de IDIOMAS.
 *
 * @param {object} datos
 * @param {string} datos.palabra
 * @param {string} datos.idioma código de dos letras: "fr", "en"…
 * @param {string} datos.significado
 * @param {string} [datos.pronunciacion] sin comillas, por ejemplo bon-YUR
 * @param {string} [datos.ejemplo] frase en el idioma de la palabra
 * @returns {string} HTML
 */
export function palabra(datos) {
  exigirObjeto("palabra", datos);
  const termino = exigirTexto("palabra", "palabra", datos.palabra);
  const idioma = exigirTexto("palabra", "idioma", datos.idioma);
  elegir("palabra", "idioma", datos.idioma, Object.keys(IDIOMAS));
  const significado = exigirTexto("palabra", "significado", datos.significado);
  const pronunciacion = leerTexto("palabra", "pronunciacion", datos.pronunciacion);
  const ejemplo = leerTexto("palabra", "ejemplo", datos.ejemplo);

  // lang hace que un lector de pantalla pronuncie la palabra en su idioma.
  return (
    '<section class="rt-palabra rt-marco"><h3 class="rt-palabra__rotulo">Palabra del día</h3>' +
    `<p class="rt-palabra__termino" lang="${idioma}" dir="auto">${termino}</p>` +
    `<p class="rt-palabra__idioma">${IDIOMAS[idioma]}` +
    `${pronunciacion ? `, se pronuncia «${pronunciacion}»` : ""}</p>` +
    `<p class="rt-palabra__significado">${significado}</p>` +
    (ejemplo ? `<p class="rt-palabra__ejemplo" lang="${idioma}" dir="auto">${ejemplo}</p>` : "") +
    "</section>"
  );
}

/**
 * Noticia completa. Usa foto y cita para sus partes.
 *
 * @param {object} datos
 * @param {string[]} datos.parrafos
 * @param {string} [datos.titulo]
 * @param {string[]} [datos.subtitulos]
 * @param {1|2|3} [datos.nivel=1] tamaño del titular
 * @param {object} [datos.foto] los mismos datos que foto()
 * @param {object} [datos.cita] los mismos datos que cita(), más despuesDe: número del párrafo
 *   tras el que se coloca. Si falta, va a mitad del texto; si no hay tantos párrafos, al final
 * @param {1|2|3} [datos.columnas=1] como máximo; si no caben, salen menos
 * @param {boolean} [datos.capital=false] letra capital en el primer párrafo
 * @param {string} [datos.firma]
 * @param {string[]} [datos.fuentes] solo los nombres
 * @returns {string} HTML
 */
export function articulo(datos) {
  exigirObjeto("articulo", datos);
  const parrafos = leerLista("articulo", "parrafos", datos.parrafos);
  if (parrafos.length === 0) throw new ErrorRotativa("articulo: falta parrafos, que es obligatorio.");
  const titulo = leerTexto("articulo", "titulo", datos.titulo);
  const subtitulos = leerLista("articulo", "subtitulos", datos.subtitulos);
  const nivel = elegir("articulo", "nivel", datos.nivel, NIVELES, 1);
  const columnas = elegir("articulo", "columnas", datos.columnas, COLUMNAS_ARTICULO, 1);
  const capital = leerBooleano("articulo", "capital", datos.capital, false);
  const firma = leerTexto("articulo", "firma", datos.firma);
  const fuentes = leerLista("articulo", "fuentes", datos.fuentes);

  const cuerpo = parrafos.map((texto, i) => {
    const clase = capital && i === 0 ? " rt-articulo__parrafo--capital" : "";
    return `<p class="rt-articulo__parrafo${clase}">${texto}</p>`;
  });
  if (!falta(datos.cita)) {
    const destacada = cita(datos.cita);
    const mitad = Math.ceil(parrafos.length / 2);
    cuerpo.splice(leerEntero("articulo", "cita.despuesDe", datos.cita.despuesDe, mitad), 0, destacada);
  }
  if (firma) cuerpo.push(`<p class="rt-articulo__firma">${firma}</p>`);

  return (
    `<article class="rt-articulo rt-articulo--${nivel}">` +
    escribirTitular(titulo, subtitulos, nivel) +
    (falta(datos.foto) ? "" : foto(datos.foto)) +
    `<div class="rt-articulo__cuerpo rt-articulo__cuerpo--${columnas}">${cuerpo.join("")}</div>` +
    `${escribirFuentes(fuentes)}</article>`
  );
}

/** Un párrafo que empieza por un secreto, con etiquetas o signos delante, como «||así||». */
const EMPIEZA_OCULTO = /^(<(strong|em|span)\b[^>]*>|&quot;|&#39;|[^\p{L}\p{N}<&])*<label/u;

/**
 * Texto corrido, con **negrita**, *cursiva* y [enlaces](https://…). Una línea en blanco separa los párrafos.
 *
 * @param {object} datos
 * @param {string} datos.texto
 * @param {1|2|3} [datos.columnas=1] en móvil siempre es una
 * @param {boolean} [datos.capital=false] letra capital en el primer párrafo
 * @returns {string} HTML
 */
export function texto(datos) {
  exigirObjeto("texto", datos);
  const parrafos = separarParrafos(exigirTexto("texto", "texto", datos.texto));
  const columnas = elegir("texto", "columnas", datos.columnas, COLUMNAS_TEXTO, 1);
  const capital = leerBooleano("texto", "capital", datos.capital, false);
  const contenido = parrafos.map((parrafo, i) => {
    const html = aplicarMarcas(parrafo);
    // Una letra capital dentro de un secreto dejaría ver que está ahí y no se podría tapar.
    const clase = capital && i === 0 && !EMPIEZA_OCULTO.test(html) ? " rt-texto__parrafo--capital" : "";
    return `<p class="rt-texto__parrafo${clase}">${html}</p>`;
  });
  return `<div class="rt-texto rt-texto--${columnas}">${contenido.join("")}</div>`;
}

/** Los puntos de una lista, con sus marcas ya aplicadas. Cada uno es un texto o un objeto con texto, marca y marcada. */
function leerPuntos(valor) {
  if (falta(valor)) return [];
  if (!Array.isArray(valor)) {
    throw new ErrorRotativa('lista: puntos debe ser una lista de textos, por ejemplo ["…", "…"].');
  }
  return valor
    .map((punto, i) => {
      const { texto, marca, marcada } = esObjeto(punto) ? punto : { texto: punto };
      const campo = esObjeto(punto) ? `puntos[${i}].texto` : `puntos[${i}]`;
      return {
        html: aplicarMarcas(leerTexto("lista", campo, texto)),
        marca: elegir("lista", `puntos[${i}].marca`, marca, MARCAS_LISTA),
        marcada: leerBooleano("lista", `puntos[${i}].marcada`, marcada),
      };
    })
    .filter(({ html }) => html);
}

const ROMANOS = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
  [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function enRomanos(numero) {
  let [resto, letras] = [numero, ""];
  for (const [valor, romano] of ROMANOS) {
    for (; resto >= valor; resto -= valor) letras += romano;
  }
  return letras;
}

/** Ancho de lo que va delante de cada punto, en cifras. El CSS le reserva ese sitio para que los textos queden alineados. */
function medirNumeros(forma, cuantos) {
  if (forma === "letras") return cuantos > 26 ? 3.2 : 1.6;
  if (forma !== "romanos") return String(cuantos).length;
  // Por encima de 3999 no hay números romanos y el navegador escribe los normales.
  const anchos = { I: 0.7, V: 1.3, X: 1.3, L: 1.15, C: 1.25, D: 1.4, M: 1.7 };
  const medir = (letras) => [...letras].reduce((suma, letra) => suma + anchos[letra], 0);
  return mayor(Array.from({ length: Math.min(cuantos, 3999) }, (_, i) => medir(enRomanos(i + 1))));
}

/** Formas que numera el CSS, y con qué cierran si no se dice. */
const CIERRES = { romanos: "punto", letras: "parentesis", circulos: "" };

/** Lo que dice un lector de pantalla de cada marca. */
const SIGNIFICADOS = { check: "Sí", equis: "No" };

/**
 * Una casilla que se marca. La etiqueta abarca el punto entero para que sea fácil acertar, salvo que lleve dentro un
 * secreto o un enlace: entonces pulsarlos no debe marcarla, y solo responde el cuadro.
 */
function escribirCasilla({ html, marca, marcada }, marcaLista) {
  const clase = `rt-casilla__cuadro rt-casilla__cuadro--${marca ?? marcaLista ?? "check"}`;
  const cuadro = `<input class="${clase}" type="checkbox"${marcada ? " checked" : ""}`;
  const texto = `<span class="rt-casilla__texto">${html}</span>`;
  return /<(label|a) /.test(html)
    ? `<div class="rt-casilla"><label class="rt-casilla__zona">${cuadro} aria-label="${sinMarcas(html)}"></label>${texto}</div>`
    : `<label class="rt-casilla">${cuadro}>${texto}</label>`;
}

/**
 * Lista. Los puntos admiten las mismas marcas que texto.
 *
 * @param {object} datos
 * @param {(string|{texto: string, marca?: "check"|"equis", marcada?: boolean})[]} datos.puntos marca cambia la de ese
 *   punto en las formas check, equis y casillas; marcada dice qué casillas salen ya marcadas
 * @param {string} [datos.forma="puntos"] una de FORMAS_LISTA
 * @param {"punto"|"parentesis"} [datos.cierre] lo que va tras el número o la letra. En círculos no se usa
 * @param {"check"|"equis"} [datos.marca] en casillas, con qué se marcan. Sin marca, son un dibujo para el papel
 * @returns {string} HTML
 */
export function lista(datos) {
  exigirObjeto("lista", datos);
  const puntos = leerPuntos(datos.puntos);
  if (puntos.length === 0) throw new ErrorRotativa("lista: falta puntos, que es obligatorio.");
  const forma = elegir("lista", "forma", datos.forma, FORMAS_LISTA, "puntos");
  const cierre = elegir("lista", "cierre", datos.cierre, CIERRES_LISTA);
  const marca = elegir("lista", "marca", datos.marca, MARCAS_LISTA);

  const numerada = forma === "numeros" || Object.hasOwn(CIERRES, forma);
  // Los números con punto son los del navegador, como en la 0.2.
  const contada = Object.hasOwn(CIERRES, forma) || (forma === "numeros" && cierre === "parentesis");
  const seMarcan = forma === "casillas" && (marca || puntos.some((punto) => punto.marca || punto.marcada !== undefined));
  const conDibujo = ["check", "equis", "estrellas"].includes(forma);

  const contenido = puntos.map((punto) => {
    if (seMarcan) return `<li class="rt-lista__punto">${escribirCasilla(punto, marca)}</li>`;
    if (!conDibujo) return `<li class="rt-lista__punto">${punto.html}</li>`;
    const cual = forma === "estrellas" ? "estrella" : punto.marca ?? forma;
    const nombre = forma === "estrellas" ? "" : ` role="img" aria-label="${SIGNIFICADOS[cual]}"`;
    return `<li class="rt-lista__punto"><span class="rt-lista__marca rt-lista__marca--${cual}"${nombre}>${dibujarIcono(cual)}</span>${punto.html}</li>`;
  });

  const clases = ["rt-lista", `rt-lista--${forma}`];
  if (contada) clases.push("rt-lista--contada");
  const final = contada && forma !== "circulos" ? cierre ?? CIERRES[forma] : "";
  if (final) clases.push(`rt-lista--${final}`);
  if (conDibujo) clases.push("rt-lista--dibujos");
  if (seMarcan) clases.push("rt-lista--pulsable");
  const cifras = contada ? escribirEstilo({ cifras: Number(medirNumeros(forma, puntos.length).toFixed(2)) }) : "";
  const etiqueta = numerada ? "ol" : "ul";
  // Con role, Safari sigue anunciando la lista aunque el CSS le quite los puntos.
  return `<${etiqueta} class="${clases.join(" ")}" role="list"${cifras}>${contenido.join("")}</${etiqueta}>`;
}

/** Un número escrito: lo que lleva delante, sus cifras y lo que va detrás. Lo que va delante puede ser un signo o una moneda. */
const NUMERO = /^((?:&[#\w]+;|[^\d&])*)(\d+(?:[.,\u00a0\u2009\u202f ]\d+)*)([^]*)$/;

/** Escribe un valor con los decimales y la unidad en pequeño. Un punto que separa miles no es decimal: 1.240 no cambia. */
function separarDecimales(valor) {
  const partes = valor.match(NUMERO);
  if (!partes) return valor;
  const [, antes, numero, despues] = partes;
  const coma = numero.lastIndexOf(",");
  const punto = /^[1-9]\d{0,2}(\.\d{3})+$/.test(numero) ? -1 : numero.lastIndexOf(".");
  const corte = Math.max(coma, punto);
  const [entero, decimales] = corte === -1 ? [numero, ""] : [numero.slice(0, corte), numero.slice(corte)];
  const unidad = despues.trim();
  return (
    `${antes}${entero}` +
    (decimales && `<span class="rt-cifra__decimales">${decimales}</span>`) +
    (unidad && `${/^\s/.test(despues) ? " " : ""}<span class="rt-cifra__menor">${unidad}</span>`)
  );
}

/** Una flecha. Dice con palabras lo que significa, para quien no la ve. */
const escribirFlecha = (clase, nombre, trazo) =>
  `<svg class="rt-cifra__flecha rt-cifra__flecha--${clase}" viewBox="0 0 24 24" role="img" aria-label="${nombre}">${trazo}</svg>`;

const FLECHAS = {
  sube: escribirFlecha("sube", "Sube", '<path fill="currentColor" d="M12 4L22 20H2z"/>'),
  baja: escribirFlecha("baja", "Baja", '<path fill="currentColor" d="M12 20L2 4h20z"/>'),
  pasa: escribirFlecha("pasa", "pasa a", '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M2 12h19M14.5 5.5L21 12l-6.5 6.5"/>'),
};

/** Una variación, como "+12 %": una flecha según su signo y el número. Un cero no sube ni baja. */
function escribirVariacion(variacion) {
  const [, signo, numero] = variacion.match(/^([+\-−–]?)\s*([^]*)$/);
  const nula = !/[1-9]/.test(numero.replace(/&[#\w]+;/g, ""));
  const flecha = nula ? "" : `${signo === "" || signo === "+" ? FLECHAS.sube : FLECHAS.baja} `;
  return `<span class="rt-cifra__variacion">${flecha}${numero}</span>`;
}

/** Lo que ocupa en su renglón un valor con partes pequeñas, en letras grandes. Con ello el CSS encoge la letra hasta que quepa. */
function medirCifra(html) {
  const ESCALAS = { decimales: 0.55, menor: 0.4 };
  let largo = 0;
  const grande = html
    .replace(/<svg[^]*?<\/svg>/g, () => ((largo += 1.3), ""))
    .replace(/<span class="rt-cifra__(decimales|menor)">([^]*?)<\/span>/g, (_, parte, texto) => {
      largo += ESCALAS[parte] * medirLetras(loQueSeVe(texto));
      return "";
    });
  const letras = loQueSeVe(grande).replace(/\s+/g, " ").trim();
  // Un espacio ocupa la mitad que una letra, y un signo % casi el doble.
  return Number((largo + medirLetras(letras) - 0.5 * letras.split(" ").length + 0.8 * letras.split("%").length).toFixed(1));
}

/** Palabras entre los dos números de una cifra, si no se dicen otras. */
const ENTRE = { proporcion: "de cada", rango: "a" };

/**
 * Un dato grande con su explicación.
 *
 * @param {object} datos
 * @param {string} datos.valor tal como debe verse, por ejemplo "2,01 s"
 * @param {string} [datos.texto]
 * @param {string} [datos.forma="normal"] una de FORMAS_CIFRA
 * @param {string} [datos.segundo] el otro número, en las formas proporcion, rango y cambio
 * @param {string} [datos.entre] lo que va entre los dos: "de cada" en proporcion y "a" en rango si falta
 * @param {string} [datos.variacion] cuánto cambia, con su signo, por ejemplo "+12 %". Va delante de texto, con una flecha
 * @param {string} [datos.margen] el margen de error, por ejemplo "0,02 s". El signo ± lo pone la librería
 * @returns {string} HTML
 */
export function cifra(datos) {
  exigirObjeto("cifra", datos);
  const valor = exigirTexto("cifra", "valor", datos.valor);
  const forma = elegir("cifra", "forma", datos.forma, FORMAS_CIFRA, "normal");
  const [explicacion, segundo, entre, variacion, margen] = ["texto", "segundo", "entre", "variacion", "margen"].map(
    (campo) => leerTexto("cifra", campo, datos[campo])
  );

  const menor = (texto) => `<span class="rt-cifra__menor">${texto}</span>`;
  let escrito = forma === "decimales" ? separarDecimales(valor) : valor;
  if (segundo && forma === "cambio") {
    escrito = `<span class="rt-cifra__antes">${valor}</span> ${entre ? menor(entre) : FLECHAS.pasa} ${segundo}`;
  } else if (segundo && Object.hasOwn(ENTRE, forma)) {
    escrito = `${valor} ${menor(entre || ENTRE[forma])} ${segundo}`;
  }
  const error = margen.replace(/^±\s*/, "");
  if (error) escrito += ` ${menor(`± ${error}`)}`;
  const debajo = [variacion && escribirVariacion(variacion), explicacion].filter(Boolean).join(" ");
  const compuesta = escrito !== valor;
  return (
    `<div class="rt-cifra${compuesta ? " rt-cifra--compuesta" : ""}"${compuesta ? escribirEstilo({ largo: medirCifra(escrito) }) : ""}>` +
    `<p class="rt-cifra__valor">${escrito}</p>` +
    (debajo && `<p class="rt-cifra__texto">${debajo}</p>`) +
    "</div>"
  );
}

/** Letras a partir de las cuales una palabra se puede partir dentro de una celda. */
const PALABRA_PARTIBLE = 20;

/** Lo que necesita una celda con un secreto: en papel es un hueco para escribir a mano. */
const LETRAS_HUECO = 12;

/** Letras de una tabla que caben, más o menos, en un móvil estrecho. */
const LETRAS_MOVIL = 30;

/**
 * Tabla. Si no se dice otra cosa, la primera fila es la cabecera y la primera celda de cada fila, su nombre.
 * Si no cabe, se desplaza dentro de su caja. Las celdas admiten las mismas marcas que texto.
 *
 * @param {object} datos
 * @param {string[][]} datos.filas las filas cortas se completan con celdas vacías
 * @param {string} [datos.titulo]
 * @param {string} [datos.nota]
 * @param {"ambas"|"fila"|"columna"|"ninguna"} [datos.cabeceras="ambas"] qué celdas son cabecera: las de la primera fila,
 *   las de la primera columna, las dos o ninguna
 * @param {boolean} [datos.resaltable=false] permite llegar a cada fila con el teclado o el dedo. En una edición no se
 *   escribe: lo pone renderizar() si el estilo resalta las filas
 * @returns {string} HTML
 */
export function tabla(datos) {
  exigirObjeto("tabla", datos);
  const { filas } = datos;
  if (falta(filas)) throw new ErrorRotativa("tabla: falta filas, que es obligatorio.");
  if (!Array.isArray(filas) || !filas.every(Array.isArray)) {
    throw new ErrorRotativa('tabla: filas debe ser una lista de listas, por ejemplo [["Mes", "Total"], ["Mayo", "12"]].');
  }
  const columnas = mayor(filas.map((fila) => fila.length));
  if (columnas > MAX_COLUMNAS_TABLA) {
    throw new ErrorRotativa(`tabla: filas admite como mucho ${MAX_COLUMNAS_TABLA} columnas.`);
  }
  const celdas = filas.map((fila, i) =>
    Array.from({ length: columnas }, (_, j) => aplicarMarcas(leerTexto("tabla", `filas[${i}][${j}]`, fila[j])))
  );
  if (!celdas.some((fila) => fila.some(Boolean))) throw new ErrorRotativa("tabla: falta filas, que es obligatorio.");
  const titulo = leerTexto("tabla", "titulo", datos.titulo);
  const nota = leerTexto("tabla", "nota", datos.nota);
  const cabeceras = elegir("tabla", "cabeceras", datos.cabeceras, CABECERAS_TABLA, "ambas");
  const resaltable = leerBooleano("tabla", "resaltable", datos.resaltable, false);
  const [conFila, conColumna] = [["ambas", "fila"], ["ambas", "columna"]].map((cuales) => cuales.includes(cabeceras));

  // Letras que necesita cada columna para no partir palabras, con una y media más por su margen.
  // Al imprimir, el CSS reparte con ellas el ancho y ajusta la letra.
  const letrasDe = (celda) => Math.max(palabraMasLarga(celda), celda.includes("rt-secreto") ? LETRAS_HUECO : 0);
  const letras = Array.from(
    { length: columnas },
    (_, j) => Math.min(PALABRA_PARTIBLE, mayor(celdas.map((fila) => letrasDe(fila[j])))) + 1.5
  );
  const total = letras.reduce((suma, ancho) => suma + ancho, 0);

  const escribirCelda = (contenido, ambito, estilo = "") => {
    const clase = palabraMasLarga(contenido) > PALABRA_PARTIBLE ? ' class="rt-tabla__larga"' : "";
    return ambito && contenido
      ? `<th scope="${ambito}"${clase}${estilo}>${contenido}</th>`
      : `<td${clase}${estilo}>${contenido}</td>`;
  };
  // Los anchos van en la primera fila, sea o no la cabecera.
  const escribirFila = (fila, i) =>
    fila
      .map((celda, j) =>
        escribirCelda(celda, i === 0 && conFila ? "col" : j === 0 && conColumna && "row", i === 0 ? escribirEstilo({ letras: letras[j] }) : "")
      )
      .join("");
  const escritas = celdas.map(escribirFila);
  const cabecera = conFila ? `<thead><tr>${escritas.shift()}</tr></thead>` : "";
  const abrirFila = resaltable ? '<tr tabindex="0">' : "<tr>";
  return (
    `<div class="rt-tabla${conFila ? "" : " rt-tabla--sin-cabecera"}"${escribirEstilo({ total })}>` +
    escribirCaja(
      titulo || "Tabla",
      '<table class="rt-tabla__tabla">' +
        (titulo && `<caption class="rt-tabla__titulo"><span>${titulo}</span></caption>`) +
        cabecera +
        (escritas.length > 0 ? `<tbody>${escritas.map((fila) => `${abrirFila}${fila}</tr>`).join("")}</tbody>` : "") +
        "</table>",
      total > LETRAS_MOVIL
    ) +
    (nota && `<p class="rt-tabla__nota">${nota}</p>`) +
    "</div>"
  );
}

/** Letras que caben, más o menos, a lo ancho de una gráfica en un móvil. Una hoja A4 tiene sitio para girar otras tantas. */
const ANCHO_GRAFICA = 40;

/** Clase del valor de un punto de la línea, para que ningún tramo lo cruce. */
function ladoDelValor(partes, i) {
  const DESNIVEL = 0.1;
  const sube = (vecino) => vecino !== undefined && vecino - partes[i] > DESNIVEL;
  const [antes, despues] = [sube(partes[i - 1]), sube(partes[i + 1])];
  if (antes && despues) return partes[i] > 0.2 ? " rt-grafica__dato--debajo" : "";
  if (despues) return " rt-grafica__dato--izquierda";
  return antes ? " rt-grafica__dato--derecha" : "";
}

/**
 * Gráfica de barras o de línea, con el valor escrito en cada dato. Empieza siempre en cero.
 * Los datos son una lista: un lector de pantalla los lee uno a uno. Si no caben de pie, las barras se
 * tumban y los textos de la línea se giran; una línea que no cabría en una hoja se dibuja con barras tumbadas.
 *
 * @param {object} datos
 * @param {{nombre: string, valor: string|number}[]} datos.datos valor admite coma decimal y se ve como se escribió
 * @param {"barras"|"linea"} [datos.forma="barras"]
 * @param {string} [datos.titulo]
 * @param {string} [datos.nota]
 * @returns {string} HTML
 */
export function grafica(datos) {
  exigirObjeto("grafica", datos);
  if (falta(datos.datos) || (Array.isArray(datos.datos) && datos.datos.length === 0)) {
    throw new ErrorRotativa("grafica: falta datos, que es obligatorio.");
  }
  if (!Array.isArray(datos.datos) || !datos.datos.every(esObjeto)) {
    throw new ErrorRotativa('grafica: datos debe ser una lista, por ejemplo [{ nombre: "Mayo", valor: "12,5" }].');
  }
  const lista = datos.datos.map((dato, i) => {
    const cantidad = leerCantidad(dato.valor);
    const valor = exigirTexto("grafica", `datos[${i}].valor`, dato.valor);
    if (cantidad === null) {
      throw new ErrorRotativa(`grafica: datos[${i}].valor ${mostrar(dato.valor)} no es un número admitido. ${AYUDA_CANTIDAD}`);
    }
    return { nombre: exigirTexto("grafica", `datos[${i}].nombre`, dato.nombre), valor, cantidad };
  });
  const forma = elegir("grafica", "forma", datos.forma, FORMAS_GRAFICA, "barras");
  const titulo = leerTexto("grafica", "titulo", datos.titulo);
  const nota = leerTexto("grafica", "nota", datos.nota);

  const maximo = mayor(lista.map(({ cantidad }) => cantidad));
  const partes = lista.map(({ cantidad }) => (maximo > 0 ? Number((cantidad / maximo).toFixed(4)) : 0));

  const valores = mayor(lista.map(({ valor }) => loQueSeVe(valor).length));
  const nombreMayor = mayor(lista.map(({ nombre }) => loQueSeVe(nombre).length));
  const nombresNoCaben =
    nombreMayor > 24 || lista.length * mayor(lista.map(({ nombre }) => palabraMasLarga(nombre))) > ANCHO_GRAFICA;
  const valoresNoCaben = lista.length * valores > ANCHO_GRAFICA;

  // Ancho de una línea con los textos girados: un nombre ocupa un renglón por cada 24 letras.
  const minimo = lista.length * 1.4 * (nombresNoCaben ? Math.ceil(nombreMayor / 24) : 1);
  const seGira = forma === "linea" && (nombresNoCaben || valoresNoCaben);
  const seTumba = forma === "barras" ? nombresNoCaben || valoresNoCaben : seGira && minimo > ANCHO_GRAFICA;
  const esLinea = forma === "linea" && !seTumba;
  const seDesplaza = esLinea && seGira && minimo > ANCHO_GRAFICA / 2;

  const clases = [`rt-grafica--${esLinea ? "linea" : "barras"}`, `rt-grafica--${seTumba ? "tumbada" : "vertical"}`];
  if (esLinea && nombresNoCaben) clases.push("rt-grafica--nombres-girados");
  if (esLinea && valoresNoCaben) clases.push("rt-grafica--valores-girados");
  if (seDesplaza) clases.push("rt-grafica--densa");

  const puntos = partes.map(
    (parte, i) => `${(((i + 0.5) / lista.length) * 100).toFixed(2)},${(100 - parte * 100).toFixed(2)}`
  );
  const trazo = esLinea
    ? '<svg class="rt-grafica__trazo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      `<polyline points="${puntos.join(" ")}" vector-effect="non-scaling-stroke"/></svg>`
    : "";
  const escritos = lista.map(({ nombre, valor }, i) => {
    const lado = esLinea && !valoresNoCaben ? ladoDelValor(partes, i) : "";
    return (
      `<li class="rt-grafica__dato${lado}"${escribirEstilo({ parte: partes[i] })}>` +
      `<span class="rt-grafica__nombre">${nombre}</span> <span class="rt-grafica__valor">${valor}</span>` +
      '<span class="rt-grafica__marca"></span></li>'
    );
  });
  return (
    `<figure class="rt-grafica ${clases.join(" ")}">` +
    (titulo && `<figcaption class="rt-grafica__titulo">${titulo}</figcaption>`) +
    escribirCaja(
      titulo || "Gráfica",
      `<div class="rt-grafica__lienzo"${escribirEstilo({ valores, ...(seDesplaza ? { minimo: Number(minimo.toFixed(1)) } : {}) })}>${trazo}` +
        `<ul class="rt-grafica__datos" role="list">${escritos.join("")}</ul></div>`,
      seDesplaza
    ) +
    (nota && `<p class="rt-grafica__nota">${nota}</p>`) +
    "</figure>"
  );
}

/** Letras de una fórmula que caben, más o menos, en un móvil estrecho. */
const FORMULA_MOVIL = 22;

/**
 * Fórmula matemática, en MathML. Las piezas están en formulas.js; ^ eleva y _ pone subíndice.
 *
 * @param {object} datos
 * @param {object[]} datos.piezas por ejemplo [{ pieza: "raiz", dentro: [{ pieza: "texto", texto: "x^2 + 1" }] }]
 * @param {string} [datos.texto] explicación
 * @returns {string} HTML
 */
export function formula(datos) {
  exigirObjeto("formula", datos);
  const { tramos, ancho } = escribirTramos(datos.piezas);
  const larga = ancho > FORMULA_MOVIL && tramos.length > 1;
  const html = larga ? tramos.map((tramo) => `<mrow>${tramo}</mrow>`).join("") : tramos.join("");
  const explicacion = leerTexto("formula", "texto", datos.texto);
  const math = `<math class="rt-formula__math${larga ? " rt-formula__math--larga" : ""}" displaystyle="true">${html}</math>`;
  return (
    `<div class="rt-formula"${escribirEstilo({ total: Number(ancho.toFixed(1)) })}>` +
    escribirCaja("Fórmula", math, ancho > FORMULA_MOVIL) +
    (explicacion && `<p class="rt-formula__texto">${explicacion}</p>`) +
    "</div>"
  );
}

/** Letras de una línea de código que caben, más o menos, en un móvil estrecho. */
const CODIGO_MOVIL = 34;

/** Las notas de un código, en el orden en que se escriben, que es el de sus números. */
function leerNotas(valor) {
  if (falta(valor)) return [];
  if (!Array.isArray(valor) || !valor.every(esObjeto)) {
    throw new ErrorRotativa('codigo: notas debe ser una lista, por ejemplo [{ linea: 3, texto: "…" }].');
  }
  return valor.map((nota, i) => {
    const linea = leerEntero("codigo", `notas[${i}].linea`, nota.linea, null);
    if (linea === null) throw new ErrorRotativa(`codigo: falta notas[${i}].linea, que es obligatorio.`);
    return { linea, numero: i + 1, texto: exigirTexto("codigo", `notas[${i}].texto`, nota.texto) };
  });
}

/** Números de nota que caben en el margen. Si una línea tiene más, siguen debajo, para no quitarle sitio al código. */
const MARCAS_POR_RENGLON = 3;

/** El círculo con el número de una nota. El número lo escribe el CSS, para que no se copie con el código. */
const escribirMarca = (numero, nombre) =>
  `<span class="rt-codigo__marca" role="img" aria-label="${nombre}" data-numero="${numero}"></span>`;

/**
 * Código de programación, con sus espacios y saltos de línea. Lo colorea si conoce el lenguaje; si no, sale sin colores.
 *
 * Los números de línea y los de las notas los escribe el CSS: al seleccionar el código solo se copia el código.
 *
 * @param {object} datos
 * @param {string} datos.codigo
 * @param {string} [datos.lenguaje] rótulo encima del código, por ejemplo "Java"
 * @param {string} [datos.archivo] nombre del archivo. Ocupa el sitio del rótulo, y la explicación pasa dentro del marco
 * @param {string} [datos.texto] explicación, con marcas
 * @param {{linea: number, texto: string}[]} [datos.notas] cada una señala una línea. Si esa línea no existe, sale igual debajo
 * @param {"claro"|"oscuro"} [datos.tema="claro"]
 * @param {boolean} [datos.numeros=false] números de línea
 * @param {boolean} [datos.cabecera=true] la franja con el rótulo o el archivo
 * @returns {string} HTML
 */
export function codigo(datos) {
  exigirObjeto("codigo", datos);
  exigirTexto("codigo", "codigo", datos.codigo);
  const lineas = separarLineas(datos.codigo);
  const lenguaje = leerTexto("codigo", "lenguaje", datos.lenguaje);
  const archivo = leerTexto("codigo", "archivo", datos.archivo);
  const explicacion = leerTexto("codigo", "texto", datos.texto);
  const notas = leerNotas(datos.notas);
  const tema = elegir("codigo", "tema", datos.tema, TEMAS_CODIGO, TEMAS_CODIGO[0]);
  const numeros = leerBooleano("codigo", "numeros", datos.numeros, false);
  const cabecera = leerBooleano("codigo", "cabecera", datos.cabecera, true);

  const porLinea = new Map();
  for (const nota of notas) {
    if (nota.linea > lineas.length) continue;
    if (!porLinea.has(nota.linea)) porLinea.set(nota.linea, []);
    porLinea.get(nota.linea).push(nota);
  }
  const marcas = Math.min(MARCAS_POR_RENGLON, mayor([...porLinea.values()].map((lista) => lista.length)));
  const conMargen = numeros || marcas > 0;
  const margen = (suyas) =>
    conMargen
      ? `<span class="rt-codigo__margen">${suyas.map(({ numero }) => escribirMarca(numero, `Nota ${numero}`)).join("")}</span>`
      : "";
  const escritas = colorear(lineas, lenguajeDe(datos.lenguaje, datos.archivo)).map((trozos, i) => {
    const suyas = porLinea.get(i + 1) ?? [];
    const contenido = trozos.map(({ clase, texto }) => (clase ? `<span class="rt-c-${clase}">${escapar(texto)}</span>` : escapar(texto)));
    return `<span class="rt-codigo__linea${suyas.length > 0 ? " rt-codigo__linea--nota" : ""}">${margen(suyas)}${contenido.join("")}\n</span>`;
  });

  // Lo que ocupa el margen, para que lo reserve el CSS.
  const cifras = numeros ? String(lineas.length).length : 0;
  const medidas = escribirEstilo({ ...(numeros ? { cifras } : {}), ...(marcas > 0 ? { marcas } : {}) });
  const anchoDe = (linea) => linea.replace(/\t/g, "    ").length;
  const cuenta = `${lineas.length} ${lineas.length === 1 ? "línea" : "líneas"}`;
  const franja = archivo
    ? `<p class="rt-codigo__franja"><span class="rt-codigo__archivo">${dibujarIcono("documento")}<span>${archivo}</span></span> <span class="rt-codigo__cuenta">${cuenta}</span></p>`
    : lenguaje && `<p class="rt-codigo__franja">${lenguaje}</p>`;
  const parrafos = explicacion && escribirParrafos(explicacion, "rt-codigo__parrafo");
  const lista = notas.map(({ linea, numero, texto }) => {
    const nombre = linea <= lineas.length ? `Nota ${numero}, línea ${linea}` : `Nota ${numero}`;
    return `<li class="rt-codigo__nota">${escribirMarca(numero, nombre)}<div>${escribirParrafos(texto, "rt-codigo__parrafo")}</div></li>`;
  });
  const pie = [
    parrafos && !archivo && `<div class="rt-codigo__texto">${parrafos}</div>`,
    lista.length > 0 && `<ol class="rt-codigo__notas" role="list">${lista.join("")}</ol>`,
  ].filter(Boolean);
  const nombre = archivo ? `Código de ${archivo}` : lenguaje ? `Código ${lenguaje}` : "Código";
  return (
    `<figure class="rt-codigo${tema === "oscuro" ? " rt-codigo--oscuro" : ""}${numeros ? " rt-codigo--numeros" : ""}"><div class="rt-codigo__marco">` +
    (cabecera ? franja : "") +
    escribirCaja(
      nombre,
      `<pre class="rt-codigo__lineas${conMargen ? " rt-codigo__lineas--margen" : ""}"${medidas}><code>${escritas.join("")}</code></pre>`,
      mayor(lineas.map(anchoDe)) + cifras + 3 * marcas > CODIGO_MOVIL
    ) +
    (parrafos && archivo && `<div class="rt-codigo__explicacion">${dibujarIcono("informacion")}<div>${parrafos}</div></div>`) +
    "</div>" +
    (pie.length > 0 ? `<figcaption class="rt-codigo__pie">${pie.join("")}</figcaption>` : "") +
    "</figure>"
  );
}

/**
 * Clave para ordenar un texto en español sin Intl: las tildes no cuentan y la ñ va detrás de la n.
 * Un hueco por completar, como "[Apellido]", va al final.
 */
function claveDeOrden(texto) {
  const letras = texto
    .normalize("NFC")
    .toLowerCase()
    .replace(/ñ/g, "n\uffff")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}\uffff]+/gu, " ")
    .trim();
  return texto.trim().startsWith("[") ? `\uffff${letras}` : letras;
}

/** Variables del tema para los colores con nombre. La plantilla secciones, que tiene su paleta, los cambia antes por su código. */
const COLORES_TEMA = { principal: "acento", secundario: "hilo", papel: "papel", tinta: "tinta" };

/** Icono de una obra. El color acaba en un atributo style: solo pasan un nombre de la lista o un código. */
function escribirIconoDeObra({ icono, colorIcono }, i) {
  const nombre = elegir("referencias", `lista[${i}].icono`, icono, ICONOS, "");
  if (!falta(colorIcono) && !COLORES.includes(colorIcono) && !esCodigoColor(colorIcono)) {
    throw new ErrorRotativa(
      `referencias: lista[${i}].colorIcono ${mostrar(colorIcono)} no es un color admitido. Usa ${COLORES.join(", ")} o un código como #1746c7.`
    );
  }
  if (!nombre) return "";
  const color = COLORES.includes(colorIcono) ? `var(--rt-${COLORES_TEMA[colorIcono]})` : colorIcono;
  return `<span class="rt-referencias__icono"${falta(color) ? "" : escribirEstilo({ "color-icono": color })}>${dibujarIcono(nombre)}</span>`;
}

/**
 * Bibliografía: Autor (año). Título. Editorial. Enlace. Se ordena por autor o, si no hay, por título.
 * Si alguna obra lleva icono, las demás dejan su hueco para que los textos queden alineados.
 *
 * @param {object} datos
 * @param {{autor?: string, anio?: string|number, titulo: string, editorial?: string, enlace?: string, icono?: string, colorIcono?: string}[]} datos.lista
 * @param {string} [datos.titulo]
 * @returns {string} HTML
 */
export function referencias(datos) {
  exigirObjeto("referencias", datos);
  if (falta(datos.lista) || (Array.isArray(datos.lista) && datos.lista.length === 0)) {
    throw new ErrorRotativa("referencias: falta lista, que es obligatorio.");
  }
  if (!Array.isArray(datos.lista) || !datos.lista.every(esObjeto)) {
    throw new ErrorRotativa('referencias: lista debe ser una lista, por ejemplo [{ autor: "Galilei, G.", titulo: "…" }].');
  }
  const obras = datos.lista.map((obra, i) => {
    const campo = (nombre) => leerTexto("referencias", `lista[${i}].${nombre}`, obra[nombre]);
    const [autor, anio, editorial, enlace] = ["autor", "anio", "editorial", "enlace"].map(campo);
    const nombre = exigirTexto("referencias", `lista[${i}].titulo`, obra.titulo);
    if (enlace && !esEnlaceAdmitido(String(obra.enlace).trim())) {
      throw new ErrorRotativa(`referencias: lista[${i}].enlace ${mostrar(obra.enlace)} no es una dirección admitida. ${AYUDA_ENLACE}`);
    }
    const punto = terminar(nombre) === nombre ? "" : ".";
    const fecha = anio && ` (${anio})`;
    const partes = [
      ...(autor ? [anio ? `${autor}${fecha}.` : terminar(autor), `<em>${nombre}</em>${punto}`] : [`<em>${nombre}</em>${fecha}${fecha ? "." : punto}`]),
      ...(editorial ? [terminar(editorial)] : []),
      ...(enlace ? [`<a class="rt-enlace" href="${enlace}">${enlace}</a>`] : []),
    ];
    const clave = [falta(obra.autor) ? obra.titulo : obra.autor, falta(obra.anio) ? "" : obra.anio, obra.titulo];
    return { clave: clave.map((texto) => claveDeOrden(String(texto))), icono: escribirIconoDeObra(obra, i), html: partes.join(" ") };
  });
  obras.sort(({ clave: a }, { clave: b }) => {
    const i = a.findIndex((texto, j) => texto !== b[j]);
    return i === -1 ? 0 : a[i] < b[i] ? -1 : 1;
  });
  const titulo = leerTexto("referencias", "titulo", datos.titulo);
  return (
    '<section class="rt-referencias">' +
    (titulo && `<h3 class="rt-referencias__titulo">${titulo}</h3>`) +
    `<ul class="rt-referencias__lista${obras.some(({ icono }) => icono) ? " rt-referencias__lista--iconos" : ""}" role="list">` +
    obras.map(({ icono, html }) => `<li class="rt-referencias__obra">${icono}${html}</li>`).join("") +
    "</ul>" +
    "</section>"
  );
}

/**
 * Reparte piezas en columnas. En pantallas estrechas las apila en el orden de la lista.
 *
 * ATENCIÓN: contenido es HTML y no se escapa. Pasa solo lo que devuelven otros componentes,
 * nunca un texto escrito por un usuario.
 *
 * @param {object} datos
 * @param {string[]} datos.contenido HTML de cada pieza
 * @param {number|number[]} [datos.columnas] cuántas columnas iguales, o la proporción de cada una,
 *   por ejemplo [2, 5, 2]. Si falta, una por pieza
 * @param {boolean} [datos.hilos=true] líneas entre columnas
 * @returns {string} HTML
 */
export function rejilla(datos) {
  exigirObjeto("rejilla", datos);
  const contenido = falta(datos.contenido) ? [] : datos.contenido;
  if (!Array.isArray(contenido) || !contenido.every((html) => typeof html === "string")) {
    throw new ErrorRotativa("rejilla: contenido debe ser una lista de HTML, por ejemplo [breve({ … }), breve({ … })].");
  }
  if (contenido.length === 0) throw new ErrorRotativa("rejilla: falta contenido, que es obligatorio.");
  const hilos = leerBooleano("rejilla", "hilos", datos.hilos, true);

  const proporciones = Array.isArray(datos.columnas)
    ? datos.columnas
    : Array(Math.min(leerEntero("rejilla", "columnas", datos.columnas, contenido.length), MAX_COLUMNAS)).fill(1);
  const validas = proporciones.every((n) => Number.isFinite(n) && n > 0);
  if (!validas || proporciones.length === 0 || proporciones.length > MAX_COLUMNAS) {
    throw new ErrorRotativa("rejilla: columnas debe ser un número o una lista de proporciones, por ejemplo [2, 5, 2].");
  }
  const medidas = proporciones.map((n) => `minmax(0,${n}fr)`).join(" ");

  return (
    `<div class="rt-rejilla${hilos ? " rt-rejilla--hilos" : ""}" style="--rt-columnas:${medidas}">` +
    contenido.map((html) => `<div class="rt-rejilla__celda">${html}</div>`).join("") +
    "</div>"
  );
}
