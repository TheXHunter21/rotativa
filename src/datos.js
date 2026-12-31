// Lectura de datos: comprueba, escapa y da formato a lo que reciben los componentes.
// Nada de este archivo es público, salvo ErrorRotativa.

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const ENTIDADES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const AYUDA_FECHA = "Usa el formato AAAA-MM-DD, por ejemplo 2026-12-26.";

export const AYUDA_IMAGEN =
  "Usa una que empiece por https://, una ruta como fotos/puente.jpg o una imagen data: en PNG, JPEG, GIF, WebP o AVIF.";

/** Error por datos mal escritos. Permite distinguirlos de un fallo de la propia librería. */
export class ErrorRotativa extends Error {
  name = "ErrorRotativa";
}

/** Convierte los caracteres especiales de HTML en texto inofensivo. */
export function escapar(texto) {
  return texto.replace(/[&<>"']/g, (caracter) => ENTIDADES[caracter]);
}

/** Espacios y caracteres que no se ven, para usar dentro de los corchetes de una expresión regular. */
export const INVISIBLES =
  "\\s\\u00ad\\u034f\\u115f\\u1160\\u17b4\\u17b5\\u180b-\\u180f\\u200b-\\u200f\\u202a-\\u202e" +
  "\\u2060-\\u206f\\u2800\\u3164\\ufe00-\\ufe0f\\ufeff\\uffa0";

const EN_BLANCO = new RegExp(`^[${INVISIBLES}]*$`);

/** Un campo falta si no está, es null o es un texto en el que no se ve nada. */
export function falta(valor) {
  return valor === undefined || valor === null || (typeof valor === "string" && EN_BLANCO.test(valor));
}

/** Lo que se puede escribir tal cual: un texto o un número. */
export const esTexto = (valor) => typeof valor === "string" || typeof valor === "number";

export function esObjeto(valor) {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor);
}

const MAX_MUESTRA = 60;

/** Recorta un texto largo para mostrarlo en un mensaje de error. */
export function recortar(texto) {
  return texto.length > MAX_MUESTRA ? `${texto.slice(0, MAX_MUESTRA)}…` : texto;
}

/**
 * Escribe un valor para mostrarlo en un mensaje de error. No recorre objetos ni listas:
 * con miles de niveles anidados, JSON.stringify agota la memoria de la pila.
 */
export function mostrar(valor) {
  if (typeof valor === "string") return JSON.stringify(recortar(valor));
  if (Array.isArray(valor)) return "[…]";
  return esObjeto(valor) ? "{…}" : String(valor);
}

/** Comprueba que los datos de un componente llegan en un objeto. */
export function exigirObjeto(funcion, datos) {
  if (!esObjeto(datos)) {
    throw new ErrorRotativa(`${funcion}: los datos deben ir en un objeto, por ejemplo ${funcion}({ … }).`);
  }
}

/**
 * Devuelve una opción de una lista cerrada, o la de por defecto si falta.
 * Una opción desconocida es un error de quien programa, así que se avisa.
 */
export function elegir(funcion, campo, valor, opciones, porDefecto) {
  if (falta(valor)) return porDefecto;
  if (!opciones.includes(valor)) {
    throw new ErrorRotativa(
      `${funcion}: ${campo} ${mostrar(valor)} no existe. Usa uno de estos: ${opciones.join(", ")}.`
    );
  }
  return valor;
}

/** Devuelve un campo de texto opcional, ya escapado, o "" si falta. */
export function leerTexto(funcion, campo, valor) {
  if (falta(valor)) return "";
  if (typeof valor !== "string" && typeof valor !== "number") {
    throw new ErrorRotativa(`${funcion}: ${campo} debe ser un texto.`);
  }
  return escapar(String(valor).trim());
}

/** Igual que leerTexto, pero el campo no puede faltar. */
export function exigirTexto(funcion, campo, valor) {
  const texto = leerTexto(funcion, campo, valor);
  if (texto === "") throw new ErrorRotativa(`${funcion}: falta ${campo}, que es obligatorio.`);
  return texto;
}

/** Devuelve una lista de textos ya escapados, sin los vacíos. Si falta, devuelve una lista vacía. */
export function leerLista(funcion, campo, valor) {
  if (falta(valor)) return [];
  if (!Array.isArray(valor)) {
    throw new ErrorRotativa(`${funcion}: ${campo} debe ser una lista de textos, por ejemplo ["…", "…"].`);
  }
  return valor.map((texto, i) => leerTexto(funcion, `${campo}[${i}]`, texto)).filter(Boolean);
}

/** Devuelve true o false, o el valor por defecto si falta. */
export function leerBooleano(funcion, campo, valor, porDefecto) {
  if (falta(valor)) return porDefecto;
  if (typeof valor !== "boolean") {
    throw new ErrorRotativa(`${funcion}: ${campo} debe ser true o false, sin comillas.`);
  }
  return valor;
}

/** Devuelve un número entero mayor que cero, o el valor por defecto si falta. */
export function leerEntero(funcion, campo, valor, porDefecto) {
  if (falta(valor)) return porDefecto;
  if (!Number.isInteger(valor) || valor < 1) {
    throw new ErrorRotativa(`${funcion}: ${campo} debe ser un número entero mayor que cero.`);
  }
  return valor;
}

/** Indica si un valor es un número dentro de unos límites, ambos incluidos. */
export function enLimites(valor, { min, max }) {
  return typeof valor === "number" && valor >= min && valor <= max;
}

/** Devuelve un número dentro de unos límites, o el valor por defecto si falta. */
export function leerNumero(funcion, campo, valor, limites, porDefecto) {
  if (falta(valor)) return porDefecto;
  if (!enLimites(valor, limites)) {
    throw new ErrorRotativa(`${funcion}: ${campo} debe ser un número de ${limites.min} a ${limites.max}.`);
  }
  return valor;
}

/**
 * Una cantidad escrita a la española: coma decimal y, para los miles, puntos o espacios ("1.234,5" o "1 234,5").
 * Un punto suelto que no separa miles es decimal: "1.5" es uno y medio, y "0.125", un octavo.
 */
export const CANTIDAD = "\\d{1,15}([.,]\\d{1,15})?|[1-9]\\d{0,2}([. \\u00a0\\u2009\\u202f]\\d{3}){1,4}(,\\d{1,15})?";
export const MAX_CANTIDAD = 1e15;

const ES_CANTIDAD = new RegExp(`^(${CANTIDAD})$`);

export const AYUDA_CANTIDAD =
  'Escribe solo el número, por ejemplo "2,01". La unidad va en titulo o en nota, y no se admiten negativos.';

/** Convierte una cantidad en número, o devuelve null si no lo es. */
export function leerCantidad(valor) {
  if (typeof valor === "number") return enLimites(valor, { min: 0, max: MAX_CANTIDAD }) ? valor : null;
  if (typeof valor !== "string" || !ES_CANTIDAD.test(valor.trim())) return null;
  const texto = valor.trim();
  const conMiles = /^[1-9]\d{0,2}([.\s]\d{3})+(,|$)/.test(texto);
  return Number((conMiles ? texto.replace(/[.\s]/g, "") : texto).replace(",", "."));
}

/**
 * Escribe un atributo style que solo contiene variables, sin el prefijo --rt- en los nombres.
 * Los valores deben venir ya comprobados: escapar evita salir del atributo, no que se escriba otro CSS.
 */
export function escribirEstilo(variables) {
  const partes = Object.entries(variables).map(([nombre, valor]) => `--rt-${nombre}:${valor}`);
  return partes.length > 0 ? ` style="${escapar(partes.join(";"))}"` : "";
}

/** Indica si una dirección es https, http, una ruta relativa o una imagen data: que no sea SVG. */
export function esImagenAdmitida(url) {
  // El navegador ignora los saltos y tabuladores de una URL: "java\nscript:" sería "javascript:".
  if (/[\u0000-\u001f]/.test(url)) return false;
  const protocolo = /^([a-z][a-z0-9+.-]*):/i.exec(url)?.[1].toLowerCase();
  if (protocolo === undefined || protocolo === "http" || protocolo === "https") return true;
  return /^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(url);
}

/** Devuelve la dirección de una imagen, ya escapada, o "" si falta. */
export function leerImagen(funcion, campo, valor) {
  const url = leerTexto(funcion, campo, valor);
  if (url !== "" && !esImagenAdmitida(String(valor).trim())) {
    throw new ErrorRotativa(`${funcion}: ${campo} ${mostrar(valor)} no es una dirección admitida. ${AYUDA_IMAGEN}`);
  }
  return url;
}

/**
 * Convierte "2026-12-26" en "sábado 26 de diciembre de 2026", o devuelve null si la fecha no existe.
 * No usa Intl ni la hora local: el resultado es igual en cualquier navegador y país.
 */
export function escribirFecha(valor) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!partes) return null;
  const [anio, mes, dia] = partes.slice(1).map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  // Date convierte el 30 de febrero en 2 de marzo; si algo cambió, la fecha no existe.
  if (!fecha.toISOString().startsWith(valor)) return null;
  return `${DIAS[fecha.getUTCDay()]} ${dia} de ${MESES[mes - 1]} de ${anio}`;
}

/** Cierra un texto con un punto, salvo que ya termine en un signo de puntuación. */
export function terminar(texto) {
  return /[.:!?…]$/.test(texto) ? texto : `${texto}.`;
}
