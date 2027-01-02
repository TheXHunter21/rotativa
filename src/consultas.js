// Preguntas sobre una edición que la página puede querer hacer: qué conviene revisar y qué fuentes necesita.
// Ninguna lanza errores: lo que está mal escrito se ignora, porque de eso avisa validar().

import { CONTRASTE_DIBUJO, contraste, leerPaleta, resolverColor, textoSobre } from "./colores.js";
import { TAMANOS } from "./componentes.js";
import { enLimites, esObjeto, falta, mostrar } from "./datos.js";
import { aspectoDeCirculo, fondoDeForma, fondoPropio } from "./estilo.js";
import { CON_MARCAS, plantillaDe } from "./formato.js";
import { buscarFuente, DIRECCION_CODIGO, DIRECCION_FORMULAS, direccionesClasica, leerFuentes } from "./fuentes.js";
import { CODIGO, esEnlaceAdmitido } from "./marcas.js";
import { circuloDe, TAMANO_RECUADRO } from "./medidas.js";

const objetos = (valor) => (Array.isArray(valor) ? valor.filter(esObjeto) : []);
const id = (valor) => (typeof valor === "string" || typeof valor === "number" ? valor : null);

/** Secciones de una edición, cada una con sus bloques, el fondo de cada uno y la columna en la que está. */
function leerSecciones(edicion, paleta) {
  return objetos(edicion.secciones).map((seccion) => {
    const columnas = Array.isArray(seccion.contenido) ? seccion.contenido : [];
    const ultima = Math.max(0, (Array.isArray(seccion.columnas) ? seccion.columnas.length : columnas.length) - 1);
    const fondos = Array.isArray(seccion.fondosColumnas) ? seccion.fondosColumnas : [];
    const conFondos = fondos.some((color) => resolverColor(color, paleta));
    const esAncho = (columna) => Number.isFinite(columna) && columna > 0;
    const valen = Array.isArray(seccion.columnas) && seccion.columnas.length > 0 && seccion.columnas.every(esAncho);
    const bloques = columnas.flatMap((columna, i) => {
      const fondo = resolverColor(fondos[Math.min(i, ultima)], paleta) ?? resolverColor(seccion.fondo, paleta) ?? paleta.papel;
      const sitio = valen ? { columnas: seccion.columnas, i: Math.min(i, ultima), conFondos } : null;
      return objetos(columna).map((bloque) => ({ bloque, fondo, sitio }));
    });
    return { seccion, bloques };
  });
}

/** Contraste mínimo de las pautas WCAG: la letra grande necesita menos. */
const CONTRASTE = 4.5;
const CONTRASTE_GRANDE = 3;
const LETRA_GRANDE = 24;

/** El de las barras o la línea de una gráfica, que hay que distinguir para entenderla. */
const CONTRASTE_DATOS = 3;

/** El de una línea suelta, que es un adorno y puede ser suave: solo se avisa si casi no se ve. */
const CONTRASTE_FILETE = 1.5;

const conComa = (numero) => String(numero).replace(".", ",");

/**
 * Cómo es el contraste de un color si no llega al mínimo; si llega, null.
 * Solo hay que mirar los colores elegidos: los automáticos ya se leen bien.
 */
function medirContraste(color, fondo, paleta, minimo) {
  const elegido = resolverColor(color, paleta);
  if (!elegido) return null;
  const valor = contraste(elegido, fondo);
  // Se redondea hacia abajo: 4,49 no debe leerse como 4,5.
  const escrito = conComa((Math.floor(valor * 10) / 10).toFixed(1));
  return valor < minimo ? `un contraste de ${escrito}:1` : null;
}

/** Un aviso con la medida, si no llega. frase dice qué pasa, y verbos, cómo sigue: "tiene" y "necesita". */
function avisoDeColor(frase, color, fondo, paleta, minimo, verbos = ["tiene", "necesita"]) {
  const medida = medirContraste(color, fondo, paleta, minimo);
  return medida && `${frase}: ${verbos[0]} ${medida} y ${verbos[1]} ${conComa(minimo)}:1.`;
}

function avisoDeTexto({ color, tamano }, fondo, paleta) {
  const minimo = enLimites(tamano, { min: LETRA_GRANDE, max: Infinity }) ? CONTRASTE_GRANDE : CONTRASTE;
  return avisoDeColor("El texto se lee mal sobre su fondo", color, fondo, paleta, minimo);
}

const avisoDeIcono = (color, fondo, paleta) =>
  avisoDeColor("El icono se ve mal sobre su fondo", color, fondo, paleta, CONTRASTE_DIBUJO);

function avisoDeBorde({ estilo, fondo, detras, paleta }) {
  const avisos = [fondo, detras].map((color) => avisoDeColor("El borde casi no se ve", estilo.colorBorde, color, paleta, CONTRASTE_FILETE));
  return [avisos.every(Boolean) && avisos[1]];
}

/** Lo que hay que mirar, además de la letra, en los tipos que tienen otros colores. Devuelven una lista de avisos. */
const OTROS_COLORES = {
  titular({ datos, estilo, fondo, detras, paleta }) {
    // El rotulador solo cubre la mitad de abajo: la letra tiene que leerse sobre él y sobre la página.
    const elegida = resolverColor(estilo.color, paleta);
    const deMarcador = () =>
      elegida
        ? !avisoDeTexto(estilo, detras, paleta) && avisoDeTexto(estilo, fondo, paleta)
        : avisoDeTexto({ ...estilo, color: textoSobre(fondo, paleta) }, detras, paleta);
    const conBanda = datos.forma === "banda" && (!falta(datos.antetitulo) || (Array.isArray(datos.subtitulos) && !datos.subtitulos.every(falta)));
    return [
      datos.forma === "marcador" && deMarcador(),
      conBanda && avisoDeColor("Lo que va fuera de la banda se lee mal", estilo.color, fondo, paleta, CONTRASTE),
    ];
  },
  cita({ datos, estilo, fondo, paleta }) {
    const fuera = ["globo", "globo-borde"].includes(datos.forma) && !falta(datos.autor) && falta(datos.imagen);
    return [fuera && avisoDeColor("El nombre, que va fuera del globo, se lee mal", estilo.color, fondo, paleta, CONTRASTE)];
  },
  // Un borde es un adorno: basta con que se note por dentro o por fuera.
  recuadro(partes) {
    const { datos, estilo, fondo, paleta } = partes;
    // La sombra, en cambio, cae fuera: ahí es donde se tiene que ver.
    const sombra = datos.forma === "sombra" && avisoDeColor("La sombra casi no se ve", estilo.colorSombra, fondo, paleta, CONTRASTE_FILETE);
    return [...avisoDeBorde(partes), sombra];
  },
  definicion: avisoDeBorde,
  destacado: ({ estilo, detras, paleta }) => [avisoDeIcono(estilo.colorIcono, detras, paleta)],
  filete: ({ datos, estilo, fondo, paleta }) => [datos.forma === "icono" && avisoDeIcono(estilo.colorIcono, fondo, paleta)],
  grafica: ({ estilo, fondo, paleta }) => [
    avisoDeColor("Las barras o la línea de la gráfica se ven mal sobre su fondo", estilo.colorDatos, fondo, paleta, CONTRASTE_DATOS, ["tienen", "necesitan"]),
  ],
  referencias: ({ datos, fondo, paleta }) =>
    objetos(datos.lista).map(
      ({ titulo, icono, colorIcono }, i) =>
        !falta(icono) && avisoDeColor(`El icono de ${falta(titulo) ? `la obra ${i + 1}` : mostrar(titulo)} se ve mal sobre su fondo`, colorIcono, fondo, paleta, CONTRASTE_DIBUJO)
    ),
  cifra: ({ datos, estilo, fondo, paleta }) => [
    !falta(datos.variacion) && avisoDeColor("La variación se lee mal sobre su fondo", estilo.colorVariacion, fondo, paleta, CONTRASTE),
  ],
};

/** Bloques que se leen de corrido. En los demás, una letra de adorno puede quedar bien. */
const CON_TEXTO_LARGO = ["articulo", "breve", "codigo", "definicion", "destacado", "lista", "plegable", "recuadro", "referencias", "tabla", "texto"];

function avisoDeFuente(nombre) {
  return buscarFuente(nombre)?.soloTitulos ? `La fuente ${nombre} es solo para títulos: en un texto largo cansa.` : null;
}

/** Medidas de la plantilla secciones en escritorio y en un folio A4, en píxeles: ancho y lo que encoge la letra. */
const PAGINA = { ancho: 980, escala: 1 };
const FOLIO = { ancho: 794, escala: 0.8 };
const LADO = 44;
const HUECO = 36;
const LETRA_MINIMA = 12;

/** Ancho útil de una columna, en letras de ese tamaño. Con fondos por columna, cada una lleva su propio aire. */
function anchoDeColumna({ columnas, i, conFondos }, { ancho, escala }, letra) {
  const parte = columnas[i] / columnas.reduce((suma, columna) => suma + columna, 0);
  const util = conFondos ? ancho * parte - 2 * LADO : (ancho - 2 * LADO - HUECO * (columnas.length - 1)) * parte;
  return util / Math.max(letra * escala, LETRA_MINIMA);
}

/**
 * Un círculo que no cabe sale como un recuadro redondeado. sitio dice en qué columna está, o null si no se sabe. fuentes
 * son las de la edición, o null en la plantilla clasica, que no deja elegir la letra de un bloque.
 */
function avisoDeCirculo(bloque, sitio, fuentes) {
  const { tipo, datos } = bloque;
  if (tipo !== "recuadro" || !esObjeto(datos)) return null;
  const aspecto = fuentes ? aspectoDeCirculo(bloque, fuentes) : null;
  const circulo = circuloDe(datos, aspecto);
  if (circulo === undefined) return null;
  if (circulo === null) {
    return "El texto no cabe en un círculo y sale en un recuadro redondeado. Acórtalo: unas 30 palabras como mucho, o 25 en un parche, y menos si tiene saltos de línea o una letra ancha.";
  }
  if (sitio === null) return null;
  const letra = aspecto?.tamano ?? TAMANO_RECUADRO;
  const cabeEn = (hoja, tamano = letra) => {
    const ancho = circuloDe(datos, { ...aspecto, tamano });
    return ancho !== null && anchoDeColumna(sitio, hoja, tamano) >= ancho;
  };
  if (cabeEn(PAGINA) && cabeEn(FOLIO)) return null;
  const donde = cabeEn(PAGINA) ? "En papel, el círculo" : "El círculo";
  // El círculo se mide en letras: con una más pequeña, en la misma columna caben más.
  let menor = Math.ceil(letra) - 1;
  while (menor >= TAMANOS.min && !(cabeEn(PAGINA, menor) && cabeEn(FOLIO, menor))) menor -= 1;
  const consejo = menor >= TAMANOS.min ? `Baja la letra a ${menor}, acorta el texto` : "Acorta el texto";
  return `${donde} no cabe en su columna y sale como un recuadro redondeado. ${consejo} o ponlo en una columna más ancha.`;
}

/** Campos que solo se dibujan con algunas formas, y cuáles son. Sin ellas no hay error, pero no se verían. */
const SOLO_CON_FORMA = {
  cifra: { segundo: ["proporcion", "rango", "cambio"] },
  filete: { texto: ["texto"], icono: ["icono"] },
  cita: { imagen: ["globo", "globo-borde"] },
};

/** Lo mismo para los campos del estilo. */
const ESTILO_SOLO_CON_FORMA = { recuadro: { colorSombra: ["sombra"] } };

const avisoDeCampo = (campo, formas) => `El campo ${campo} no se ve: solo sale con la forma ${formas.join(", ").replace(/, ([^,]*)$/, " o $1")}.`;

function avisosDeForma({ tipo, datos, estilo }) {
  if (tipo === "articulo" && esObjeto(datos?.cita)) return avisosDeForma({ tipo: "cita", datos: datos.cita });
  if (typeof tipo !== "string" || !esObjeto(datos)) return [];
  const sobran = (tabla, partes) =>
    Object.hasOwn(tabla, tipo) && esObjeto(partes)
      ? Object.entries(tabla[tipo]).filter(([campo, formas]) => !falta(partes[campo]) && !formas.includes(datos.forma))
      : [];
  return [...sobran(SOLO_CON_FORMA, datos), ...sobran(ESTILO_SOLO_CON_FORMA, estilo)].map(([campo, formas]) => avisoDeCampo(campo, formas));
}

/** Campos que no son texto para leer, o donde unos corchetes son normales: a[i], [0, x]. */
const SIN_HUECOS = ["icono", "colorIcono", "lenguaje", "archivo", "codigo", "piezas", "imagen", "enlace", "id", "zona", "tipo"];
const MAX_HUECOS = 3;
const EN_CODIGO = new RegExp(CODIGO.source, "gu");

/** Textos entre corchetes que parecen por completar, como [tu nombre]. Un enlace [texto](https://…) no cuenta. */
function buscarHuecos(datos) {
  const huecos = new Set();
  // Una lista propia en vez de recursión: unos datos muy anidados no agotan la memoria.
  const pendientes = [datos];
  while (pendientes.length > 0) {
    const valor = pendientes.pop();
    if (typeof valor === "string") {
      // Lo que va entre acentos graves es código, y ahí a[i] es normal.
      for (const [hueco, texto, direccion] of valor.replace(EN_CODIGO, " ").matchAll(/\[([^[\]\n]+)\](?:\(([^()\s]*))?/g)) {
        if (/\p{L}/u.test(texto) && !(direccion && esEnlaceAdmitido(direccion))) huecos.add(hueco.slice(0, texto.length + 2));
      }
    } else if (Array.isArray(valor)) {
      for (let i = valor.length - 1; i >= 0; i--) pendientes.push(valor[i]);
    } else if (esObjeto(valor)) {
      for (const [campo, dato] of Object.entries(valor).reverse()) if (!SIN_HUECOS.includes(campo)) pendientes.push(dato);
    }
  }
  return [...huecos];
}

function avisoDeHuecos(datos) {
  const huecos = buscarHuecos(datos);
  if (huecos.length === 0) return null;
  const nombrados = huecos.slice(0, MAX_HUECOS).map((hueco) => (hueco.length > 60 ? `${hueco.slice(0, 60)}…` : hueco));
  const resto = huecos.length - nombrados.length;
  return `Falta completar ${nombrados.join(", ")}${resto > 0 ? ` y ${resto} más` : ""}.`;
}

function avisosDeImagen({ imagen, alternativo }, nombre) {
  return [
    falta(imagen) && `${nombre} está sin poner.`,
    falta(alternativo) && `${nombre} no tiene descripción: escribe en alternativo qué se ve.`,
  ].filter(Boolean);
}

/**
 * Lo que no es un error, pero conviene revisar antes de publicar una edición.
 *
 * @param {object} edicion
 * @returns {{id: string|number|null, tipo: "contraste"|"forma"|"fuente"|"imagen"|"hueco"|"vacia", mensaje: string}[]} id es el del
 *   bloque o la sección, o "cabecera", "fuentes" o "pie"
 */
export function avisos(edicion) {
  if (!esObjeto(edicion)) return [];
  const salida = [];
  const avisar = (quien, tipo, mensaje) => mensaje && salida.push({ id: id(quien), tipo, mensaje });
  const esSecciones = plantillaDe(edicion) === "secciones";
  const paleta = leerPaleta(edicion.colores);

  const revisarParte = (nombre, parte, aspecto) => {
    if (!esObjeto(parte)) return;
    if (esSecciones && esObjeto(aspecto)) {
      // El color de la cabecera afecta también a sus datos, que son de letra pequeña.
      const fondo = resolverColor(aspecto.fondo, paleta) ?? paleta.papel;
      avisar(nombre, "contraste", avisoDeTexto({ color: aspecto.color }, fondo, paleta));
    }
    if (esSecciones) {
      objetos(parte.logos).forEach((logo, i) =>
        avisosDeImagen(logo, `El logotipo ${i + 1}`).forEach((mensaje) => avisar(nombre, "imagen", mensaje))
      );
    }
    avisar(nombre, "hueco", avisoDeHuecos(parte));
  };

  const revisarBloque = (bloque, fondo, sitio) => {
    const datos = esObjeto(bloque.datos) ? bloque.datos : {};
    const estilo = esObjeto(bloque.estilo) ? bloque.estilo : {};
    if (fondo) {
      const propio = fondoPropio(bloque, fondo, paleta);
      const detras = propio ?? fondoDeForma(bloque, fondo, paleta) ?? fondo;
      const esLinea = bloque.tipo === "filete" && datos.forma !== "texto";
      avisar(
        bloque.id,
        "contraste",
        esLinea
          ? avisoDeColor("La línea casi no se ve sobre su fondo", estilo.color, detras, paleta, CONTRASTE_FILETE)
          : avisoDeTexto(estilo, detras, paleta)
      );
      const otros = typeof bloque.tipo === "string" && Object.hasOwn(OTROS_COLORES, bloque.tipo) ? OTROS_COLORES[bloque.tipo] : () => [];
      otros({ datos, estilo, fondo, detras, paleta }).forEach((mensaje) => avisar(bloque.id, "contraste", mensaje));
      avisar(bloque.id, "fuente", CON_TEXTO_LARGO.includes(bloque.tipo) && avisoDeFuente(estilo.fuente));
    }
    avisar(bloque.id, "forma", avisoDeCirculo(bloque, sitio, esSecciones ? edicion.fuentes ?? {} : null));
    avisosDeForma(bloque).forEach((mensaje) => avisar(bloque.id, "forma", mensaje));
    const imagen = bloque.tipo === "foto" ? datos : bloque.tipo === "articulo" && esObjeto(datos.foto) ? datos.foto : null;
    if (imagen) avisosDeImagen(imagen, "La imagen").forEach((mensaje) => avisar(bloque.id, "imagen", mensaje));
    // La imagen de una cita es opcional: solo se pide su descripción si está puesta.
    const conImagen = bloque.tipo === "cita" ? datos : bloque.tipo === "articulo" && esObjeto(datos.cita) ? datos.cita : {};
    if (["globo", "globo-borde"].includes(conImagen.forma) && !falta(conImagen.imagen)) {
      avisosDeImagen(conImagen, "La imagen de la cita").forEach((mensaje) => avisar(bloque.id, "imagen", mensaje));
    }
    avisar(bloque.id, "hueco", avisoDeHuecos(datos));
  };

  revisarParte("cabecera", edicion.cabecera, edicion.cabecera?.aspecto);
  if (esSecciones) {
    avisar("fuentes", "fuente", avisoDeFuente(edicion.fuentes?.textos));
    for (const { seccion, bloques } of leerSecciones(edicion, paleta)) {
      if (bloques.length === 0) avisar(seccion.id, "vacia", "Esta sección no tiene ningún bloque.");
      bloques.forEach(({ bloque, fondo, sitio }) => revisarBloque(bloque, fondo, sitio));
    }
    revisarParte("pie", edicion.pie, edicion.pie);
  } else {
    objetos(edicion.bloques).forEach((bloque) => revisarBloque(bloque, null, null));
  }
  return salida;
}

/** Indica si un bloque lleva código: el suyo o el de una frase, entre acentos graves. */
function llevaCodigo({ tipo, datos }) {
  if (tipo === "codigo") return true;
  if (!CON_MARCAS.includes(tipo)) return false;
  const pendientes = [datos];
  while (pendientes.length > 0) {
    const valor = pendientes.pop();
    if (typeof valor === "string" ? CODIGO.test(valor) : false) return true;
    if (Array.isArray(valor) || esObjeto(valor)) for (const dato of Object.values(valor)) pendientes.push(dato);
  }
  return false;
}

/**
 * Direcciones de Google Fonts que necesita una edición, sin repetir. La librería no las carga: hay que ponerlas en
 * un <link rel="stylesheet"> cada una.
 *
 * @param {object} edicion
 * @returns {string[]}
 */
export function fuentesDe(edicion) {
  if (!esObjeto(edicion)) return [];
  const esSecciones = plantillaDe(edicion) === "secciones";
  const bloques = esSecciones
    ? leerSecciones(edicion, leerPaleta(edicion.colores)).flatMap(({ bloques }) => bloques.map(({ bloque }) => bloque))
    : objetos(edicion.bloques);
  const elegidas = esSecciones
    ? [
        ...Object.values(leerFuentes(edicion.fuentes)),
        ...[edicion.cabecera?.aspecto?.fuente, ...bloques.map(({ estilo }) => estilo?.fuente)].map(buscarFuente),
      ].flatMap((fuente) => (fuente ? [fuente.direccion] : []))
    : direccionesClasica(edicion.estilo?.rotulo);
  const formulas = bloques.some(({ tipo }) => tipo === "formula") ? [DIRECCION_FORMULAS] : [];
  const codigos = bloques.some(llevaCodigo) ? [DIRECCION_CODIGO] : [];
  return [...new Set([...elegidas, ...formulas, ...codigos])];
}
