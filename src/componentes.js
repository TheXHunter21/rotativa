// Componentes: funciones puras que reciben un objeto de datos y devuelven un string de HTML.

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
import { AYUDA_ENLACE, aplicarMarcas, esEnlaceAdmitido, separarParrafos } from "./marcas.js";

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
export const FORMAS_LISTA = ["puntos", "numeros", "casillas"];
export const FORMAS_GRAFICA = ["barras", "linea"];
export const RECORTES = ["16:9", "4:3", "1:1", "3:4", "21:9"];
export const LADOS_FOTO = ["izquierda", "derecha"];
export const POSICIONES_FOTO = ["izquierda", "centro", "derecha"];
const MAX_COLUMNAS = 12;
export const MAX_COLUMNAS_TABLA = 20;

/** Límites de las medidas que elige quien escribe la edición. Los tamaños van en --rt-unidad. */
export const TAMANOS = { min: 12, max: 120 };
export const GROSORES_LINEA = { min: 0, max: 12 };
export const GROSORES_FILETE = { min: 1, max: 12 };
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

/** Número mayor de una lista. Math.max(...lista) agota la pila con una lista enorme. */
const mayor = (numeros) => numeros.reduce((maximo, numero) => Math.max(maximo, numero), 0);

/** Texto que se ve de un HTML propio: sin etiquetas y con cada entidad como una sola letra. */
const loQueSeVe = (html) => html.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/g, "x");

/** Letras de la palabra más larga. Con ellas se decide la forma de tablas y gráficas, sin medir la pantalla. */
const palabraMasLarga = (html) => mayor(loQueSeVe(html).split(/\s+/).map((palabra) => palabra.length));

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

/** Ancho aproximado de un texto, en letras normales. Las mayúsculas, la m, los signos chinos o los emojis ocupan más. */
function medirLetras(texto) {
  const anchoDe = (letra) => (/[MW\u2e80-\uffff]/.test(letra) ? 1.9 : /[mw]/.test(letra) ? 1.5 : /\p{Lu}/u.test(letra) ? 1.35 : 1);
  return [...texto].reduce((suma, letra) => suma + anchoDe(letra), 0);
}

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
      `<div class="rt-filete rt-filete--${forma}" aria-hidden="true">` +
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

/**
 * Frase destacada. No añade comillas: si las quieres, escríbelas en el texto.
 *
 * @param {object} datos
 * @param {string} datos.texto
 * @param {string} [datos.autor]
 * @returns {string} HTML
 */
export function cita(datos) {
  exigirObjeto("cita", datos);
  const texto = exigirTexto("cita", "texto", datos.texto);
  const autor = leerTexto("cita", "autor", datos.autor);

  return (
    `<figure class="rt-cita"><blockquote class="rt-cita__texto">${texto}</blockquote>` +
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

/**
 * Grupo de textos cortos bajo un título: efemérides, breves o una nota.
 *
 * @param {object} datos
 * @param {string} datos.titulo
 * @param {{titulo?: string, texto: string}[]} datos.contenido
 * @param {boolean} [datos.marco=true]
 * @returns {string} HTML
 */
export function recuadro(datos) {
  exigirObjeto("recuadro", datos);
  const titulo = exigirTexto("recuadro", "titulo", datos.titulo);
  const marco = leerBooleano("recuadro", "marco", datos.marco, true);
  const partes = falta(datos.contenido) ? [] : datos.contenido;
  if (!Array.isArray(partes) || !partes.every(esObjeto)) {
    throw new ErrorRotativa('recuadro: contenido debe ser una lista, por ejemplo [{ titulo: "1844", texto: "…" }].');
  }
  if (partes.length === 0) throw new ErrorRotativa("recuadro: falta contenido, que es obligatorio.");

  const contenido = partes
    .map((parte, i) => {
      const entrada = leerTexto("recuadro", `contenido[${i}].titulo`, parte.titulo);
      const texto = exigirTexto("recuadro", `contenido[${i}].texto`, parte.texto);
      const negrita = entrada ? `<b class="rt-recuadro__entrada">${terminar(entrada)}</b> ` : "";
      return `<p class="rt-recuadro__texto">${negrita}${texto}</p>`;
    })
    .join("");

  return (
    `<section class="rt-recuadro${marco ? " rt-marco" : ""}"><h3 class="rt-recuadro__titulo">${titulo}</h3>` +
    `${filete({ tipo: "corto" })}${contenido}</section>`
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
    const clase = capital && i === 0 ? " rt-texto__parrafo--capital" : "";
    return `<p class="rt-texto__parrafo${clase}">${aplicarMarcas(parrafo)}</p>`;
  });
  return `<div class="rt-texto rt-texto--${columnas}">${contenido.join("")}</div>`;
}

/**
 * Lista de puntos, numerada o de casillas para marcar a mano. Admite las mismas marcas que texto.
 *
 * @param {object} datos
 * @param {string[]} datos.puntos
 * @param {"puntos"|"numeros"|"casillas"} [datos.forma="puntos"]
 * @returns {string} HTML
 */
export function lista(datos) {
  exigirObjeto("lista", datos);
  const puntos = leerLista("lista", "puntos", datos.puntos);
  if (puntos.length === 0) throw new ErrorRotativa("lista: falta puntos, que es obligatorio.");
  const forma = elegir("lista", "forma", datos.forma, FORMAS_LISTA, "puntos");
  const etiqueta = forma === "numeros" ? "ol" : "ul";
  const contenido = puntos.map((punto) => `<li class="rt-lista__punto">${aplicarMarcas(punto)}</li>`).join("");
  // Con role, Safari sigue anunciando la lista aunque el CSS le quite los puntos.
  return `<${etiqueta} class="rt-lista rt-lista--${forma}" role="list">${contenido}</${etiqueta}>`;
}

/**
 * Un dato grande con su explicación.
 *
 * @param {object} datos
 * @param {string} datos.valor tal como debe verse, por ejemplo "2,01 s"
 * @param {string} [datos.texto]
 * @returns {string} HTML
 */
export function cifra(datos) {
  exigirObjeto("cifra", datos);
  const valor = exigirTexto("cifra", "valor", datos.valor);
  const explicacion = leerTexto("cifra", "texto", datos.texto);
  return (
    `<div class="rt-cifra"><p class="rt-cifra__valor">${valor}</p>` +
    (explicacion && `<p class="rt-cifra__texto">${explicacion}</p>`) +
    "</div>"
  );
}

/** Letras a partir de las cuales una palabra se puede partir dentro de una celda. */
const PALABRA_PARTIBLE = 20;

/** Letras de una tabla que caben, más o menos, en un móvil estrecho. */
const LETRAS_MOVIL = 30;

/**
 * Tabla. La primera fila es la cabecera y la primera celda de cada fila, su nombre.
 * Si no cabe, se desplaza dentro de su caja. Las celdas admiten las mismas marcas que texto.
 *
 * @param {object} datos
 * @param {string[][]} datos.filas las filas cortas se completan con celdas vacías
 * @param {string} [datos.titulo]
 * @param {string} [datos.nota]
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

  // Letras que necesita cada columna para no partir palabras, con una y media más por su margen.
  // Al imprimir, el CSS reparte con ellas el ancho y ajusta la letra.
  const letras = Array.from(
    { length: columnas },
    (_, j) => Math.min(PALABRA_PARTIBLE, mayor(celdas.map((fila) => palabraMasLarga(fila[j])))) + 1.5
  );
  const total = letras.reduce((suma, ancho) => suma + ancho, 0);

  const escribirCelda = (contenido, ambito, estilo = "") => {
    const clase = palabraMasLarga(contenido) > PALABRA_PARTIBLE ? ' class="rt-tabla__larga"' : "";
    return ambito && contenido
      ? `<th scope="${ambito}"${clase}${estilo}>${contenido}</th>`
      : `<td${clase}${estilo}>${contenido}</td>`;
  };
  const [primera, ...cuerpo] = celdas;
  const cabecera = primera.map((celda, j) => escribirCelda(celda, "col", escribirEstilo({ letras: letras[j] })));
  const escritas = cuerpo.map((fila) => `<tr>${fila.map((celda, j) => escribirCelda(celda, j === 0 && "row")).join("")}</tr>`);
  return (
    `<div class="rt-tabla"${escribirEstilo({ total })}>` +
    escribirCaja(
      titulo || "Tabla",
      '<table class="rt-tabla__tabla">' +
        (titulo && `<caption class="rt-tabla__titulo"><span>${titulo}</span></caption>`) +
        `<thead><tr>${cabecera.join("")}</tr></thead>` +
        (escritas.length > 0 ? `<tbody>${escritas.join("")}</tbody>` : "") +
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

/**
 * Código de programación, con sus espacios y saltos de línea, sin colorear.
 *
 * @param {object} datos
 * @param {string} datos.codigo
 * @param {string} [datos.lenguaje] rótulo encima del código, por ejemplo "Java"
 * @param {string} [datos.texto] explicación
 * @returns {string} HTML
 */
export function codigo(datos) {
  exigirObjeto("codigo", datos);
  exigirTexto("codigo", "codigo", datos.codigo);
  // Solo se quitan las líneas en blanco del principio y del final: el sangrado de la primera línea cuenta.
  const lineas = String(datos.codigo).split(/\r\n?|\n/);
  const primera = lineas.findIndex((linea) => linea.trim() !== "");
  const ultima = lineas.findLastIndex((linea) => linea.trim() !== "");
  const visibles = lineas.slice(primera, ultima + 1).map((linea) => linea.trimEnd());
  const lenguaje = leerTexto("codigo", "lenguaje", datos.lenguaje);
  const explicacion = leerTexto("codigo", "texto", datos.texto);
  return (
    '<figure class="rt-codigo"><div class="rt-codigo__marco">' +
    (lenguaje && `<p class="rt-codigo__lenguaje">${lenguaje}</p>`) +
    escribirCaja(
      lenguaje ? `Código ${lenguaje}` : "Código",
      `<pre class="rt-codigo__lineas"><code>${escapar(visibles.join("\n"))}</code></pre>`,
      visibles.some((linea) => linea.length > CODIGO_MOVIL)
    ) +
    "</div>" +
    (explicacion && `<figcaption class="rt-codigo__texto">${explicacion}</figcaption>`) +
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

/**
 * Bibliografía: Autor (año). Título. Editorial. Enlace. Se ordena por autor o, si no hay, por título.
 *
 * @param {object} datos
 * @param {{autor?: string, anio?: string|number, titulo: string, editorial?: string, enlace?: string}[]} datos.lista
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
    return { clave: clave.map((texto) => claveDeOrden(String(texto))), html: partes.join(" ") };
  });
  obras.sort(({ clave: a }, { clave: b }) => {
    const i = a.findIndex((texto, j) => texto !== b[j]);
    return i === -1 ? 0 : a[i] < b[i] ? -1 : 1;
  });
  const titulo = leerTexto("referencias", "titulo", datos.titulo);
  return (
    '<section class="rt-referencias">' +
    (titulo && `<h3 class="rt-referencias__titulo">${titulo}</h3>`) +
    `<ul class="rt-referencias__lista" role="list">${obras.map(({ html }) => `<li class="rt-referencias__obra">${html}</li>`).join("")}</ul>` +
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
