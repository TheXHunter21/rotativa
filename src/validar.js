// validar e importar: comprueban una edición y explican sus errores en frases
// que el usuario puede pegar a su IA para que los corrija.

import { esCodigoColor, esColor, COLORES } from "./colores.js";
import {
  AYUDA_CANTIDAD,
  AYUDA_FECHA,
  AYUDA_IMAGEN,
  enLimites,
  escribirFecha,
  esImagenAdmitida,
  esObjeto,
  esTexto,
  falta,
  leerCantidad,
  mostrar,
  recortar,
} from "./datos.js";
import { fichas } from "./edicion.js";
import {
  BLOQUES,
  camposDePieza,
  EDICIONES,
  estiloDe,
  MAX_COLUMNAS_SECCION,
  plantillaDe,
  SECCION,
  TIPOS_BLOQUE,
  TOTAL_COLUMNAS,
} from "./formato.js";
import { MAX_NIVELES, PIEZAS } from "./formulas.js";
import { separarLineas } from "./lexico.js";
import { AYUDA_ENLACE, esEnlaceAdmitido } from "./marcas.js";

const usa = (opciones) => `Usa uno de estos: ${opciones.join(", ")}.`;

const AYUDA_CODIGO = "Usa un código como #1746c7.";
const AYUDA_COLOR = `Usa ${COLORES.join(", ")} o un código como #1746c7.`;

/** Margen al sumar los anchos: tres columnas de 3,33, 5,33 y 3,33 suman 11,99. */
const TOLERANCIA = 0.05;

/** Comprobación de cada clase de campo. Reciben un valor que no falta y los id ya usados en la edición. */
const CLASES = {
  texto(valor, _campo, ruta, errores) {
    if (!esTexto(valor)) errores.push(`${ruta}: debe ser un texto entre comillas.`);
  },
  textos(valor, campo, ruta, errores) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de textos, por ejemplo ["…", "…"].`);
      return;
    }
    valor.forEach((texto, i) => {
      // Algunas listas, como los puntos de lista, admiten también objetos.
      if (campo.campos && esObjeto(texto)) revisarObjeto(texto, campo.campos, `${ruta}[${i}]`, errores);
      else if (!falta(texto) && !esTexto(texto)) errores.push(`${ruta}[${i}]: debe ser un texto entre comillas.`);
    });
    if (campo.obligatorio && valor.every(falta)) errores.push(`${ruta}: necesita al menos un texto.`);
  },
  booleano(valor, _campo, ruta, errores) {
    if (typeof valor !== "boolean") errores.push(`${ruta}: debe ser true o false, sin comillas.`);
  },
  entero(valor, _campo, ruta, errores) {
    if (!Number.isInteger(valor) || valor < 1) {
      errores.push(`${ruta}: debe ser un número entero mayor que cero, sin comillas.`);
    }
  },
  opcion(valor, campo, ruta, errores) {
    if (!campo.opciones.includes(valor)) {
      errores.push(`${ruta}: ${mostrar(valor)} no existe. ${usa(campo.opciones)}`);
    }
  },
  fecha(valor, _campo, ruta, errores) {
    if (typeof valor !== "string" || escribirFecha(valor.trim()) === null) {
      errores.push(`${ruta}: ${mostrar(valor)} no es una fecha válida. ${AYUDA_FECHA}`);
    }
  },
  imagen(valor, _campo, ruta, errores) {
    if (typeof valor !== "string" || !esImagenAdmitida(valor.trim())) {
      errores.push(`${ruta}: ${mostrar(valor)} no es una dirección admitida. ${AYUDA_IMAGEN} Si no tienes la imagen, deja "".`);
    }
  },
  numero(valor, { limites }, ruta, errores) {
    if (!enLimites(valor, limites)) {
      errores.push(`${ruta}: debe ser un número de ${limites.min} a ${limites.max}, sin comillas.`);
    }
  },
  cantidad(valor, _campo, ruta, errores) {
    if (leerCantidad(valor) === null) errores.push(`${ruta}: ${mostrar(valor)} no es un número admitido. ${AYUDA_CANTIDAD}`);
  },
  filas(valor, { maxColumnas }, ruta, errores) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de filas, por ejemplo [["Mes", "Total"], ["Mayo", "12"]].`);
      return;
    }
    valor.forEach((fila, i) => {
      if (!Array.isArray(fila)) errores.push(`${ruta}[${i}]: debe ser una lista de textos, por ejemplo ["Mayo", "12"].`);
      else if (fila.length > maxColumnas) errores.push(`${ruta}[${i}]: admite como mucho ${maxColumnas} columnas.`);
      else CLASES.textos(fila, {}, `${ruta}[${i}]`, errores);
    });
    if (valor.every((fila) => Array.isArray(fila) && fila.every(falta))) {
      errores.push(`${ruta}: necesita al menos una celda con texto.`);
    }
  },
  enlace(valor, _campo, ruta, errores) {
    if (typeof valor !== "string" || !esEnlaceAdmitido(valor.trim())) {
      errores.push(`${ruta}: ${mostrar(valor)} no es una dirección admitida. ${AYUDA_ENLACE}`);
    }
  },
  piezas(valor, { nivel, obligatorio }, ruta, errores) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de piezas, por ejemplo [{ "pieza": "texto", "texto": "x^2" }].`);
    } else if (valor.length === 0) {
      if (obligatorio) errores.push(`${ruta}: necesita al menos una pieza.`);
    } else if (nivel > MAX_NIVELES) {
      errores.push(`${ruta}: una fórmula admite como mucho ${MAX_NIVELES} niveles de piezas dentro de piezas.`);
    } else {
      valor.forEach((pieza, i) => {
        const conocida = esObjeto(pieza) && Object.keys(PIEZAS).includes(pieza.pieza);
        // Los huecos dependen de la pieza: con una desconocida no se pueden revisar.
        if (conocida || !esObjeto(pieza)) {
          revisarObjeto(pieza, conocida ? camposDePieza(pieza.pieza, nivel) : {}, `${ruta}[${i}]`, errores);
        } else if (falta(pieza.pieza)) {
          errores.push(`${ruta}[${i}].pieza: falta y es obligatorio. ${usa(Object.keys(PIEZAS))}`);
        } else {
          CLASES.opcion(pieza.pieza, { opciones: Object.keys(PIEZAS) }, `${ruta}[${i}].pieza`, errores);
        }
      });
    }
  },
  matriz(valor, { nivel, maxColumnas }, ruta, errores) {
    if (!Array.isArray(valor) || valor.length === 0 || !valor.every((fila) => Array.isArray(fila) && fila.length > 0)) {
      errores.push(`${ruta}: debe ser una lista de filas; cada fila, una lista de huecos, y cada hueco, una lista de piezas.`);
      return;
    }
    valor.forEach((fila, i) => {
      if (fila.length > maxColumnas) errores.push(`${ruta}[${i}]: admite como mucho ${maxColumnas} columnas.`);
      else fila.forEach((hueco, j) => falta(hueco) || CLASES.piezas(hueco, { nivel }, `${ruta}[${i}][${j}]`, errores));
    });
  },
  punto(valor, { limites }, ruta, errores) {
    if (!Array.isArray(valor) || valor.length !== 2 || !valor.every((n) => enLimites(n, limites))) {
      errores.push(`${ruta}: debe ser una lista de dos números de ${limites.min} a ${limites.max}, por ejemplo [50, 20].`);
    }
  },
  codigoColor(valor, _campo, ruta, errores) {
    if (!esCodigoColor(valor)) errores.push(`${ruta}: ${mostrar(valor)} no es un color admitido. ${AYUDA_CODIGO}`);
  },
  color(valor, _campo, ruta, errores) {
    if (!esColor(valor)) errores.push(`${ruta}: ${mostrar(valor)} no es un color admitido. ${AYUDA_COLOR}`);
  },
  colores(valor, campo, ruta, errores) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de colores, por ejemplo ["principal", null].`);
      return;
    }
    valor.forEach((color, i) => {
      if (!falta(color)) CLASES.color(color, campo, `${ruta}[${i}]`, errores);
    });
  },
  columnas(valor, _campo, ruta, errores) {
    const ayuda = `Usa de 1 a ${MAX_COLUMNAS_SECCION} números que sumen ${TOTAL_COLUMNAS}, por ejemplo [8, 4].`;
    const valen = Array.isArray(valor) && valor.every((ancho) => Number.isFinite(ancho) && ancho > 0);
    if (!valen || valor.length === 0 || valor.length > MAX_COLUMNAS_SECCION) {
      errores.push(`${ruta}: no es una lista de anchos válida. ${ayuda}`);
      return;
    }
    const suma = valor.reduce((total, ancho) => total + ancho, 0);
    if (Math.abs(suma - TOTAL_COLUMNAS) > TOLERANCIA) {
      errores.push(`${ruta}: los anchos suman ${Number(suma.toFixed(2))}. ${ayuda}`);
    }
  },
  objeto(valor, campo, ruta, errores) {
    revisarObjeto(valor, campo.campos, ruta, errores);
  },
  objetos(valor, campo, ruta, errores) {
    if (!Array.isArray(valor)) {
      const campos = Object.entries(campo.campos);
      const [ejemplo] = campos.find(([, { obligatorio }]) => obligatorio) ?? campos[0];
      errores.push(`${ruta}: debe ser una lista de objetos, por ejemplo [{ "${ejemplo}": "…" }].`);
    } else if (valor.length === 0 && campo.obligatorio) {
      errores.push(`${ruta}: necesita al menos un elemento.`);
    } else {
      valor.forEach((parte, i) => revisarObjeto(parte, campo.campos, `${ruta}[${i}]`, errores));
    }
  },
  bloques(valor, campo, ruta, errores, usados) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de bloques, entre corchetes [ ].`);
      return;
    }
    valor.forEach((bloque, i) => revisarBloque(bloque, `${ruta}[${i}]`, campo.zonas, usados, errores));
  },
  contenido(valor, campo, ruta, errores, usados) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe tener una lista de bloques por columna, por ejemplo [[…], […]].`);
      return;
    }
    valor.forEach((bloques, i) => CLASES.bloques(bloques, campo, `${ruta}[${i}]`, errores, usados));
  },
  secciones(valor, _campo, ruta, errores, usados) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de secciones, entre corchetes [ ].`);
      return;
    }
    valor.forEach((seccion, i) => revisarSeccion(seccion, `${ruta}[${i}]`, usados, errores));
  },
  cualquiera() {},
};

/**
 * @param {Set<string>} [usados] id que ya han salido en la edición
 * @param {object} [ajenos] campos que solo existen en otra plantilla, con el nombre de esa plantilla
 */
function revisarObjeto(objeto, campos, ruta, errores, usados, ajenos = {}) {
  if (!esObjeto(objeto)) {
    errores.push(`${ruta || "edicion"}: debe ser un objeto, entre llaves { }.`);
    return;
  }
  const rutaDe = (nombre) => (ruta ? `${ruta}.${nombre}` : nombre);
  for (const [nombre, campo] of Object.entries(campos)) {
    const valor = objeto[nombre];
    if (!falta(valor)) {
      CLASES[campo.clase](valor, campo, rutaDe(nombre), errores, usados);
    } else if (campo.obligatorio) {
      errores.push(`${rutaDe(nombre)}: falta y es obligatorio.${campo.opciones ? ` ${usa(campo.opciones)}` : ""}`);
    }
  }
  for (const nombre of Object.keys(objeto)) {
    if (!Object.hasOwn(campos, nombre)) {
      const motivo = Object.hasOwn(ajenos, nombre)
        ? `este campo solo existe en la plantilla "${ajenos[nombre]}".`
        : "este campo no existe.";
      errores.push(`${rutaDe(recortar(nombre))}: ${motivo} ${usa(Object.keys(campos))}`);
    }
  }
}

/** Los id de los bloques y de las secciones no se repiten en toda la edición. */
function revisarId(id, ruta, quien, usados, errores) {
  if (falta(id) || !esTexto(id)) return;
  const texto = String(id);
  if (usados.has(texto)) errores.push(`${ruta}.id: ${mostrar(texto)} está repetido. ${quien} un id distinto.`);
  usados.add(texto);
}

function revisarSeccion(seccion, ruta, usados, errores) {
  if (esObjeto(seccion)) {
    revisarId(seccion.id, ruta, "Cada sección y cada bloque necesitan", usados, errores);
  }
  revisarObjeto(seccion, SECCION, ruta, errores, usados);
  if (!esObjeto(seccion) || !Array.isArray(seccion.columnas)) return;

  const { columnas, contenido, fondosColumnas } = seccion;
  if (Array.isArray(contenido) && contenido.length !== columnas.length) {
    errores.push(
      `${ruta}.contenido: debe tener una lista de bloques por columna. Hay ${columnas.length} en columnas ` +
        `y ${contenido.length} en contenido.`
    );
  }
  if (Array.isArray(fondosColumnas) && fondosColumnas.length > columnas.length) {
    errores.push(`${ruta}.fondosColumnas: tiene más colores que columnas hay.`);
  }
}

/** Las notas de un código señalan una línea que existe. Se cuentan las que se ven: sin las que están en blanco al principio. */
function revisarNotas({ codigo, notas }, ruta, errores) {
  if (!esTexto(codigo) || falta(codigo) || !Array.isArray(notas)) return;
  const cuantas = separarLineas(codigo).length;
  notas.forEach((nota, i) => {
    if (!Number.isInteger(nota?.linea) || nota.linea <= cuantas) return;
    const hay = cuantas === 1 ? "tiene 1 línea" : `tiene ${cuantas} líneas`;
    errores.push(`${ruta}.notas[${i}].linea: no hay una línea ${nota.linea}. El código ${hay}.`);
  });
}

/** Sin zonas, el bloque es de la plantilla secciones: no tiene zona y admite estilo. */
function revisarBloque(bloque, ruta, zonas, usados, errores) {
  const campos = {
    id: { clase: "texto", obligatorio: true },
    tipo: { clase: "opcion", opciones: TIPOS_BLOQUE, obligatorio: true },
    ...(zonas ? { zona: { clase: "opcion", opciones: Object.keys(zonas), obligatorio: true } } : {}),
    // Los campos de datos dependen del tipo: con un tipo desconocido no se pueden revisar.
    datos: { clase: "cualquiera" },
    ...(zonas ? {} : { estilo: { clase: "objeto", campos: estiloDe(esObjeto(bloque) ? bloque.tipo : null) } }),
  };
  const tipo = esObjeto(bloque) && TIPOS_BLOQUE.includes(bloque.tipo) ? bloque.tipo : null;
  if (tipo) {
    const necesitaDatos = Object.values(BLOQUES[tipo]).some(({ obligatorio }) => obligatorio);
    campos.datos = { clase: "objeto", campos: BLOQUES[tipo], obligatorio: necesitaDatos };
  }
  revisarObjeto(bloque, campos, ruta, errores, usados, zonas ? { estilo: "secciones" } : { zona: "clasica" });
  if (!esObjeto(bloque)) return;
  if (tipo === "codigo" && esObjeto(bloque.datos)) revisarNotas(bloque.datos, `${ruta}.datos`, errores);

  if (tipo && zonas && Object.keys(zonas).includes(bloque.zona) && !zonas[bloque.zona].includes(tipo)) {
    errores.push(`${ruta}.tipo: "${tipo}" no se admite en la zona "${bloque.zona}". ${usa(zonas[bloque.zona])}`);
  }
  revisarId(bloque.id, ruta, zonas ? "Cada bloque necesita" : "Cada sección y cada bloque necesitan", usados, errores);
}

/**
 * Comprueba una edición completa.
 *
 * Los mensajes repiten partes de los datos sin escapar: muéstralos con textContent, no con innerHTML.
 *
 * @param {object} edicion
 * @returns {string[]} errores, o una lista vacía si todo está bien
 */
export function validar(edicion) {
  const errores = [];
  const nombre = plantillaDe(edicion);
  const camposDe = (ficha) => EDICIONES[ficha.nombre](ficha);
  const campos = camposDe(fichas.find((ficha) => ficha.nombre === nombre));
  const ajenos = Object.fromEntries(
    fichas
      .filter((ficha) => ficha.nombre !== nombre)
      .flatMap((ficha) => Object.keys(camposDe(ficha)).map((campo) => [campo, ficha.nombre]))
  );
  if (nombre === "secciones" && falta(edicion.plantilla)) {
    errores.push('plantilla: falta. Una edición con secciones necesita "plantilla": "secciones".');
  }
  revisarObjeto(edicion, campos, "", errores, new Set(), ajenos);
  return errores;
}

/**
 * Busca el primer objeto JSON de una respuesta, sin las marcas ``` ni lo que la IA escriba alrededor.
 * Cuenta las llaves que se abren y se cierran, sin mirar las que van dentro de un texto.
 *
 * @returns {{json: string, completo: boolean, resto: string}} resto es lo que hay después del objeto
 */
function extraerJson(texto) {
  const conComillas = texto.search(/\{\s*"/);
  const inicio = conComillas === -1 ? texto.indexOf("{") : conComillas;
  if (inicio === -1) return { json: texto.trim(), completo: true, resto: "" };
  let abiertas = 0;
  let enTexto = false;
  for (let i = inicio; i < texto.length; i++) {
    const caracter = texto[i];
    if (enTexto) {
      if (caracter === "\\") i++;
      else if (caracter === '"') enTexto = false;
    } else if (caracter === '"') enTexto = true;
    else if (caracter === "{") abiertas++;
    else if (caracter === "}" && --abiertas === 0) {
      return { json: texto.slice(inicio, i + 1), completo: true, resto: texto.slice(i + 1) };
    }
  }
  return { json: texto.slice(inicio), completo: false, resto: "" };
}

/**
 * Lee el texto que ha pegado el usuario. Solo lo interpreta como JSON: nunca ejecuta nada.
 *
 * @param {string} texto
 * @returns {{edicion: object|null, errores: string[]}} edicion es null si el texto no se puede leer;
 *   si se lee pero tiene errores, se devuelve igualmente para poder dibujarla
 */
export function importar(texto) {
  if (typeof texto !== "string" || texto.trim() === "") {
    return { edicion: null, errores: ["El texto está vacío. Pega el JSON completo que ha escrito tu IA."] };
  }
  const { json, completo, resto } = extraerJson(texto);
  if (!completo) {
    return {
      edicion: null,
      errores: [
        "El texto no es un JSON válido: está incompleto o tiene unas comillas sin cerrar. " +
          "Responde de nuevo con el JSON entero, desde la primera llave hasta la última.",
      ],
    };
  }
  if (/\{\s*"version"\s*:/.test(resto)) {
    return { edicion: null, errores: ["Hay más de una edición en el texto. Responde con un solo JSON, el definitivo."] };
  }
  let edicion;
  try {
    edicion = JSON.parse(json);
  } catch (error) {
    return {
      edicion: null,
      errores: [
        "El texto no es un JSON válido. Responde solo con el JSON completo, sin comentarios, con comillas dobles " +
          `rectas y sin comas sobrantes. Detalle técnico, en inglés: ${error.message}`,
      ],
    };
  }
  const errores = validar(edicion);
  return { edicion: esObjeto(edicion) ? edicion : null, errores };
}
