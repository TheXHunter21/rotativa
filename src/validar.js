// validar e importar: comprueban una edición y explican sus errores en frases
// que el usuario puede pegar a su IA para que los corrija.

import { AYUDA_FECHA, AYUDA_IMAGEN, escribirFecha, esImagenAdmitida, esObjeto, falta, mostrar, recortar } from "./datos.js";
import { fichas } from "./edicion.js";
import { BLOQUES, CABECERA, ESTILOS, TEMAS, TIPOS_BLOQUE, TITULOS_ZONA, VERSION } from "./formato.js";

const usa = (opciones) => `Usa uno de estos: ${opciones.join(", ")}.`;
const esTexto = (valor) => typeof valor === "string" || typeof valor === "number";

/** Comprobación de cada clase de campo. Reciben un valor que no falta. */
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
      if (!falta(texto) && !esTexto(texto)) errores.push(`${ruta}[${i}]: debe ser un texto entre comillas.`);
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
  objeto(valor, campo, ruta, errores) {
    revisarObjeto(valor, campo.campos, ruta, errores);
  },
  objetos(valor, campo, ruta, errores) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de objetos, por ejemplo [{ "texto": "…" }].`);
    } else if (valor.length === 0) {
      errores.push(`${ruta}: necesita al menos un elemento.`);
    } else {
      valor.forEach((parte, i) => revisarObjeto(parte, campo.campos, `${ruta}[${i}]`, errores));
    }
  },
  bloques(valor, campo, ruta, errores) {
    if (!Array.isArray(valor)) {
      errores.push(`${ruta}: debe ser una lista de bloques, entre corchetes [ ].`);
      return;
    }
    const usados = new Set();
    valor.forEach((bloque, i) => revisarBloque(bloque, `${ruta}[${i}]`, campo.zonas, usados, errores));
  },
  cualquiera() {},
};

function revisarObjeto(objeto, campos, ruta, errores) {
  if (!esObjeto(objeto)) {
    errores.push(`${ruta || "edicion"}: debe ser un objeto, entre llaves { }.`);
    return;
  }
  const rutaDe = (nombre) => (ruta ? `${ruta}.${nombre}` : nombre);
  for (const [nombre, campo] of Object.entries(campos)) {
    const valor = objeto[nombre];
    if (!falta(valor)) {
      CLASES[campo.clase](valor, campo, rutaDe(nombre), errores);
    } else if (campo.obligatorio) {
      errores.push(`${rutaDe(nombre)}: falta y es obligatorio.${campo.opciones ? ` ${usa(campo.opciones)}` : ""}`);
    }
  }
  for (const nombre of Object.keys(objeto)) {
    if (!Object.hasOwn(campos, nombre)) {
      errores.push(`${rutaDe(recortar(nombre))}: este campo no existe. ${usa(Object.keys(campos))}`);
    }
  }
}

function revisarBloque(bloque, ruta, zonas, usados, errores) {
  const campos = {
    id: { clase: "texto", obligatorio: true },
    tipo: { clase: "opcion", opciones: TIPOS_BLOQUE, obligatorio: true },
    zona: { clase: "opcion", opciones: Object.keys(zonas), obligatorio: true },
    // Los campos de datos dependen del tipo: con un tipo desconocido no se pueden revisar.
    datos: { clase: "cualquiera" },
  };
  const tipo = esObjeto(bloque) && TIPOS_BLOQUE.includes(bloque.tipo) ? bloque.tipo : null;
  if (tipo) {
    const necesitaDatos = Object.values(BLOQUES[tipo]).some(({ obligatorio }) => obligatorio);
    campos.datos = { clase: "objeto", campos: BLOQUES[tipo], obligatorio: necesitaDatos };
  }
  revisarObjeto(bloque, campos, ruta, errores);
  if (!esObjeto(bloque)) return;

  if (tipo && Object.keys(zonas).includes(bloque.zona) && !zonas[bloque.zona].includes(tipo)) {
    errores.push(`${ruta}.tipo: "${tipo}" no se admite en la zona "${bloque.zona}". ${usa(zonas[bloque.zona])}`);
  }
  if (!falta(bloque.id) && esTexto(bloque.id)) {
    const id = String(bloque.id);
    if (usados.has(id)) errores.push(`${ruta}.id: ${mostrar(id)} está repetido. Cada bloque necesita un id distinto.`);
    usados.add(id);
  }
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
  const ficha = (esObjeto(edicion) && fichas.find(({ nombre }) => nombre === edicion.plantilla)) || fichas[0];
  const opcionales = (opciones) => ({ clase: "opcion", opciones });

  revisarObjeto(
    edicion,
    {
      version: { ...opcionales([VERSION]), obligatorio: true },
      plantilla: opcionales(fichas.map(({ nombre }) => nombre)),
      tema: opcionales(TEMAS),
      distribucion: opcionales(ficha.distribuciones),
      estilo: {
        clase: "objeto",
        campos: Object.fromEntries(Object.entries(ESTILOS).map(([nombre, opciones]) => [nombre, opcionales(opciones)])),
      },
      cabecera: { clase: "objeto", campos: CABECERA, obligatorio: true },
      titulosZona: { clase: "objeto", campos: TITULOS_ZONA },
      bloques: { clase: "bloques", obligatorio: true, zonas: ficha.zonas },
    },
    "",
    errores
  );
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
