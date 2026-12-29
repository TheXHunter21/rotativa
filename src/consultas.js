// Preguntas sobre una edición que la página puede querer hacer: qué conviene revisar y qué fuentes necesita.
// Ninguna lanza errores: lo que está mal escrito se ignora, porque de eso avisa validar().

import { contraste, leerPaleta, resolverColor } from "./colores.js";
import { enLimites, esObjeto, falta } from "./datos.js";
import { estiloDe, plantillaDe } from "./formato.js";
import { buscarFuente, DIRECCION_FORMULAS, direccionesClasica, leerFuentes } from "./fuentes.js";
import { esEnlaceAdmitido } from "./marcas.js";

const objetos = (valor) => (Array.isArray(valor) ? valor.filter(esObjeto) : []);
const id = (valor) => (typeof valor === "string" || typeof valor === "number" ? valor : null);
const vacio = (valor) => falta(valor) || (typeof valor === "string" && valor.trim() === "");

/** Secciones de una edición, cada una con sus bloques y el fondo de cada uno. */
function leerSecciones(edicion, paleta) {
  return objetos(edicion.secciones).map((seccion) => {
    const columnas = Array.isArray(seccion.contenido) ? seccion.contenido : [];
    const ultima = Math.max(0, (Array.isArray(seccion.columnas) ? seccion.columnas.length : columnas.length) - 1);
    const fondos = Array.isArray(seccion.fondosColumnas) ? seccion.fondosColumnas : [];
    const bloques = columnas.flatMap((columna, i) => {
      const fondo = resolverColor(fondos[Math.min(i, ultima)], paleta) ?? resolverColor(seccion.fondo, paleta) ?? paleta.papel;
      return objetos(columna).map((bloque) => ({ bloque, fondo }));
    });
    return { seccion, bloques };
  });
}

/** Contraste mínimo de las pautas WCAG: la letra grande necesita menos. */
const CONTRASTE = 4.5;
const CONTRASTE_GRANDE = 3;
const LETRA_GRANDE = 24;

/** Solo hay que mirar los colores elegidos: los automáticos ya se leen bien. */
function avisoDeContraste({ color, tamano }, fondo, paleta) {
  const elegido = resolverColor(color, paleta);
  if (!elegido) return null;
  const minimo = enLimites(tamano, { min: LETRA_GRANDE, max: Infinity }) ? CONTRASTE_GRANDE : CONTRASTE;
  const valor = contraste(elegido, fondo);
  // Se redondea hacia abajo: 4,49 no debe leerse como 4,5.
  const escrito = (Math.floor(valor * 10) / 10).toFixed(1).replace(".", ",");
  return valor < minimo
    ? `El texto se lee mal sobre su fondo: tiene un contraste de ${escrito}:1 y necesita ${String(minimo).replace(".", ",")}:1.`
    : null;
}

/** Campos que no son texto para leer, o donde unos corchetes son normales: a[i], [0, x]. */
const SIN_HUECOS = ["codigo", "piezas", "imagen", "enlace", "id", "zona", "tipo"];
const MAX_HUECOS = 3;

/** Textos entre corchetes que parecen por completar, como [tu nombre]. Un enlace [texto](https://…) no cuenta. */
function buscarHuecos(datos) {
  const huecos = new Set();
  // Una lista propia en vez de recursión: unos datos muy anidados no agotan la memoria.
  const pendientes = [datos];
  while (pendientes.length > 0) {
    const valor = pendientes.pop();
    if (typeof valor === "string") {
      for (const [hueco, texto, direccion] of valor.matchAll(/\[([^[\]\n]+)\](?:\(([^()\s]*))?/g)) {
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
    vacio(imagen) && `${nombre} está sin poner.`,
    vacio(alternativo) && `${nombre} no tiene descripción: escribe en alternativo qué se ve.`,
  ].filter(Boolean);
}

/**
 * Lo que no es un error, pero conviene revisar antes de publicar una edición.
 *
 * @param {object} edicion
 * @returns {{id: string|number|null, tipo: "contraste"|"imagen"|"hueco"|"vacia", mensaje: string}[]} id es el del
 *   bloque o la sección, o "cabecera" o "pie"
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
      avisar(nombre, "contraste", avisoDeContraste({ color: aspecto.color }, fondo, paleta));
    }
    if (esSecciones) {
      objetos(parte.logos).forEach((logo, i) =>
        avisosDeImagen(logo, `El logotipo ${i + 1}`).forEach((mensaje) => avisar(nombre, "imagen", mensaje))
      );
    }
    avisar(nombre, "hueco", avisoDeHuecos(parte));
  };

  const revisarBloque = (bloque, fondo) => {
    const datos = esObjeto(bloque.datos) ? bloque.datos : {};
    const estilo = esObjeto(bloque.estilo) ? bloque.estilo : {};
    if (fondo) {
      const propio = Object.hasOwn(estiloDe(bloque.tipo), "fondo") ? resolverColor(estilo.fondo, paleta) : null;
      avisar(bloque.id, "contraste", avisoDeContraste(estilo, propio ?? fondo, paleta));
    }
    const imagen = bloque.tipo === "foto" ? datos : bloque.tipo === "articulo" && esObjeto(datos.foto) ? datos.foto : null;
    if (imagen) avisosDeImagen(imagen, "La imagen").forEach((mensaje) => avisar(bloque.id, "imagen", mensaje));
    avisar(bloque.id, "hueco", avisoDeHuecos(datos));
  };

  revisarParte("cabecera", edicion.cabecera, edicion.cabecera?.aspecto);
  if (esSecciones) {
    for (const { seccion, bloques } of leerSecciones(edicion, paleta)) {
      if (bloques.length === 0) avisar(seccion.id, "vacia", "Esta sección no tiene ningún bloque.");
      bloques.forEach(({ bloque, fondo }) => revisarBloque(bloque, fondo));
    }
    revisarParte("pie", edicion.pie, edicion.pie);
  } else {
    objetos(edicion.bloques).forEach((bloque) => revisarBloque(bloque, null));
  }
  return salida;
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
  return [...new Set([...elegidas, ...formulas])];
}
