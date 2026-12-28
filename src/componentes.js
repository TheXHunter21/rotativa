// Componentes: funciones puras que reciben un objeto de datos y devuelven un string de HTML.

import {
  AYUDA_FECHA,
  ErrorRotativa,
  elegir,
  esObjeto,
  escribirFecha,
  exigirObjeto,
  exigirTexto,
  falta,
  leerBooleano,
  leerEntero,
  leerImagen,
  leerLista,
  leerTexto,
  mostrar,
  terminar,
} from "./datos.js";

export const TIPOS_FILETE = ["fino", "grueso", "doble", "corto", "adorno"];
export const NIVELES = [1, 2, 3];
export const COLUMNAS_ARTICULO = [1, 2, 3];
const MAX_COLUMNAS = 12;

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

/** Línea de fuentes, común a varios componentes. Recibe los nombres ya escapados. */
function escribirFuentes(nombres) {
  if (nombres.length === 0) return "";
  const rotulo = nombres.length === 1 ? "Fuente" : "Fuentes";
  return `<p class="rt-fuentes">${rotulo}: ${nombres.join(", ")}</p>`;
}

/** Título y subtítulos, común a titular y articulo. Recibe los textos ya escapados. */
function escribirTitular(titulo, subtitulos, nivel) {
  if (!titulo && subtitulos.length === 0) return "";
  const etiqueta = `h${nivel + 1}`;
  const partes = subtitulos.map((texto) => `<p class="rt-titular__subtitulo">${texto}</p>`);
  if (titulo) partes.unshift(`<${etiqueta} class="rt-titular__titulo">${titulo}</${etiqueta}>`);
  const separador = nivel === 1 ? filete({ tipo: "corto" }) : "";
  return `<div class="rt-titular rt-titular--${nivel}">${partes.join(separador)}</div>`;
}

/**
 * Línea de separación. Es decorativa: los lectores de pantalla la ignoran.
 *
 * @param {object} [datos]
 * @param {"fino"|"grueso"|"doble"|"corto"|"adorno"} [datos.tipo="fino"]
 * @returns {string} HTML
 */
export function filete(datos = {}) {
  exigirObjeto("filete", datos);
  const tipo = elegir("filete", "tipo", datos.tipo, TIPOS_FILETE, "fino");
  const contenido = tipo === "adorno" ? ADORNO : "";
  return `<div class="rt-filete rt-filete--${tipo}" aria-hidden="true">${contenido}</div>`;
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

  let cuando = "";
  if (fecha) {
    const escrita = escribirFecha(fecha);
    if (escrita === null) {
      throw new ErrorRotativa(`cabecera: fecha ${mostrar(datos.fecha)} no es una fecha válida. ${AYUDA_FECHA}`);
    }
    const visible = lugar ? escrita : escrita[0].toUpperCase() + escrita.slice(1);
    cuando = `<time datetime="${fecha}">${visible}</time>`;
  }
  const dondeYCuando = [lugar, cuando].filter(Boolean).join(", ");
  const tira = [edicion, dondeYCuando, resumen]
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
 * Título de una noticia con sus subtítulos.
 *
 * El <h1> es el nombre del periódico, así que los niveles 1, 2 y 3 generan <h2>, <h3> y <h4>.
 *
 * @param {object} datos
 * @param {string} datos.titulo
 * @param {string[]} [datos.subtitulos]
 * @param {1|2|3} [datos.nivel=1] 1 para la noticia principal; 2 y 3 para las demás
 * @returns {string} HTML
 */
export function titular(datos) {
  exigirObjeto("titular", datos);
  const titulo = exigirTexto("titular", "titulo", datos.titulo);
  const subtitulos = leerLista("titular", "subtitulos", datos.subtitulos);
  const nivel = elegir("titular", "nivel", datos.nivel, NIVELES, 1);
  return escribirTitular(titulo, subtitulos, nivel);
}

/**
 * Imagen con su pie. Sin imagen dibuja un hueco con la descripción, para añadirla después.
 *
 * @param {object} datos
 * @param {string} datos.alternativo qué se ve en la imagen, para quien no puede verla
 * @param {string} [datos.imagen] dirección https, ruta relativa o imagen data:
 * @param {string} [datos.pie]
 * @param {string} [datos.credito] por ejemplo "Foto: Ana Ruiz"
 * @returns {string} HTML
 */
export function foto(datos) {
  exigirObjeto("foto", datos);
  const alternativo = exigirTexto("foto", "alternativo", datos.alternativo);
  const imagen = leerImagen("foto", "imagen", datos.imagen);
  const pie = leerTexto("foto", "pie", datos.pie);
  const credito = leerTexto("foto", "credito", datos.credito);

  const dibujo = imagen
    ? `<img class="rt-foto__imagen" src="${imagen}" alt="${alternativo}">`
    : '<div class="rt-foto__hueco"><span class="rt-foto__aviso">Imagen pendiente</span>' +
      `<span>${alternativo}</span></div>`;

  const leyenda = pie && credito ? `${terminar(pie)} ${credito}` : pie || credito;

  return (
    `<figure class="rt-foto">${dibujo}` +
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
