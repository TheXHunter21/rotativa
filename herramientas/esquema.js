// Genera esquema/edicion.schema.json a partir de src/formato.js.
// Uso: npm run esquema. Es una herramienta de desarrollo: no se publica en npm.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLORES } from "../src/colores.js";
import { CANTIDAD, INVISIBLES, MAX_CANTIDAD } from "../src/datos.js";
import { fichas } from "../src/edicion.js";
import {
  BLOQUES,
  camposDePieza,
  EDICIONES,
  estiloDe,
  MAX_COLUMNAS_SECCION,
  SECCION,
  TIPOS_BLOQUE,
  TOTAL_COLUMNAS,
} from "../src/formato.js";
import { MAX_NIVELES, PIEZAS } from "../src/formulas.js";

const VACIOS = ["", null];
const ref = (nombre) => ({ $ref: `#/$defs/${nombre}` });
const oVacio = (regla) => ({ anyOf: [ref("vacio"), regla] });
/** Una lista de piezas. Pasado el último nivel solo puede estar vacía. */
const refPiezas = (nivel) => (nivel > MAX_NIVELES ? { type: "array", maxItems: 0 } : ref(`piezas${nivel}`));
const opcional = (opciones) => ({ enum: [...opciones, ...VACIOS] });

/** Regla de JSON Schema de cada clase de campo. Deben ser las mismas clases que en validar.js. */
const CLASES = {
  texto: (campo) => ref(campo.obligatorio ? "textoObligatorio" : "textoOpcional"),
  textos: (campo) => {
    if (campo.campos) {
      const regla = reglaObjeto(campo.campos);
      const lista = { type: "array", items: { anyOf: [ref("textoOpcional"), regla] } };
      return campo.obligatorio ? { ...lista, contains: { anyOf: [ref("textoObligatorio"), regla] } } : oVacio(lista);
    }
    return campo.obligatorio ? ref("textosObligatorios") : oVacio({ type: "array", items: ref("textoOpcional") });
  },
  booleano: (campo) => (campo.obligatorio ? { type: "boolean" } : opcional([true, false])),
  entero: (campo) => {
    const regla = { type: "integer", minimum: 1 };
    return campo.obligatorio ? regla : oVacio(regla);
  },
  opcion: (campo) => (campo.obligatorio ? { enum: campo.opciones } : opcional(campo.opciones)),
  fecha: (campo) => {
    const regla = { type: "string", format: "date" };
    return campo.obligatorio ? regla : oVacio(regla);
  },
  imagen: (campo) => (campo.obligatorio ? { allOf: [ref("imagen"), ref("textoObligatorio")] } : ref("imagen")),
  numero: (campo) => {
    const regla = { type: "number", minimum: campo.limites.min, maximum: campo.limites.max };
    return campo.obligatorio ? regla : oVacio(regla);
  },
  cantidad: () => ref("cantidad"),
  filas: ({ maxColumnas }) => ({
    type: "array",
    items: { type: "array", maxItems: maxColumnas, items: ref("textoOpcional") },
    contains: { contains: ref("textoObligatorio") },
  }),
  enlace: () => oVacio(ref("enlace")),
  piezas: ({ nivel, obligatorio }) => (obligatorio ? { ...refPiezas(nivel), minItems: 1 } : oVacio(refPiezas(nivel))),
  matriz: ({ nivel, maxColumnas }) => ({
    type: "array",
    minItems: 1,
    items: { type: "array", minItems: 1, maxItems: maxColumnas, items: oVacio(refPiezas(nivel)) },
  }),
  punto: ({ limites }) =>
    oVacio({
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: { type: "number", minimum: limites.min, maximum: limites.max },
    }),
  codigoColor: () => oVacio(ref("codigoColor")),
  color: () => ref("color"),
  colores: () => oVacio({ type: "array", maxItems: MAX_COLUMNAS_SECCION, items: ref("color") }),
  columnas: () => ({
    type: "array",
    minItems: 1,
    maxItems: MAX_COLUMNAS_SECCION,
    items: { type: "number", exclusiveMinimum: 0, maximum: TOTAL_COLUMNAS },
  }),
  bloques: () => ({ type: "array", items: ref("bloque") }),
  contenido: () => ({ type: "array", items: { type: "array", items: ref("bloqueDeSeccion") } }),
  secciones: () => ({ type: "array", items: ref("seccion") }),
  objeto: (campo) => (campo.obligatorio ? reglaObjeto(campo.campos) : oVacio(reglaObjeto(campo.campos))),
  objetos: (campo) => {
    const regla = { type: "array", items: reglaObjeto(campo.campos) };
    return campo.obligatorio ? { ...regla, minItems: 1 } : oVacio(regla);
  },
};

function reglaCampo(campo) {
  if (!Object.hasOwn(CLASES, campo.clase)) {
    throw new Error(`La clase de campo "${campo.clase}" no tiene regla en herramientas/esquema.js.`);
  }
  const regla = CLASES[campo.clase](campo);
  return campo.ayuda ? { description: campo.ayuda, ...regla } : regla;
}

function reglaObjeto(campos) {
  const obligatorios = Object.keys(campos).filter((nombre) => campos[nombre].obligatorio);
  return {
    type: "object",
    ...(obligatorios.length > 0 ? { required: obligatorios } : {}),
    additionalProperties: false,
    properties: Object.fromEntries(Object.entries(campos).map(([nombre, campo]) => [nombre, reglaCampo(campo)])),
  };
}

/** Piezas de una fórmula en un nivel. Hay una regla por nivel, para limitar cuántos se encajan. */
function reglaPiezas(nivel) {
  const tipos = Object.keys(PIEZAS);
  return {
    type: "array",
    items: {
      type: "object",
      required: ["pieza"],
      properties: { pieza: { enum: tipos } },
      allOf: tipos.map((tipo) => ({ if: siEs("pieza", tipo), then: reglaObjeto(camposDePieza(tipo, nivel)) })),
    },
  };
}

const necesitaDatos = (tipo) => Object.values(BLOQUES[tipo]).some(({ obligatorio }) => obligatorio);

const siEs = (campo, valor) => ({ required: [campo], properties: { [campo]: { const: valor } } });

/** Los datos de un bloque dependen de su tipo. */
const segunTipo = TIPOS_BLOQUE.map((tipo) => ({
  if: siEs("tipo", tipo),
  then: necesitaDatos(tipo)
    ? { required: ["datos"], properties: { datos: ref(tipo) } }
    : { properties: { datos: oVacio(ref(tipo)) } },
}));

const ID = { description: "Distinto en cada bloque", ...ref("textoObligatorio") };

function reglaBloque({ zonas }) {
  const segunZona = Object.entries(zonas)
    .filter(([, admitidos]) => admitidos.length < TIPOS_BLOQUE.length)
    .map(([zona, admitidos]) => ({
      if: siEs("zona", zona),
      then: { properties: { tipo: { enum: admitidos } } },
    }));
  return {
    type: "object",
    required: ["id", "tipo", "zona"],
    additionalProperties: false,
    properties: {
      id: ID,
      tipo: { enum: TIPOS_BLOQUE },
      zona: { enum: Object.keys(zonas) },
      datos: true,
    },
    allOf: [...segunTipo, ...segunZona],
  };
}

function reglaBloqueDeSeccion() {
  // Hay una regla de estilo por cada grupo de tipos que admite los mismos campos.
  const camposDe = (tipo) => Object.keys(estiloDe(tipo)).join();
  const grupos = [...new Set(TIPOS_BLOQUE.map(camposDe))].map((campos) => TIPOS_BLOQUE.filter((tipo) => camposDe(tipo) === campos));
  return {
    type: "object",
    required: ["id", "tipo"],
    additionalProperties: false,
    properties: { id: ID, tipo: { enum: TIPOS_BLOQUE }, datos: true, estilo: true },
    allOf: [
      ...segunTipo,
      ...grupos.map((tipos) => ({
        if: { required: ["tipo"], properties: { tipo: { enum: tipos } } },
        then: { properties: { estilo: oVacio(reglaObjeto(estiloDe(tipos[0]))) } },
      })),
    ],
  };
}

/** contenido lleva una lista por columna, y fondosColumnas no tiene más colores que columnas hay. */
function reglaSeccion() {
  const cantidades = Array.from({ length: MAX_COLUMNAS_SECCION }, (_, i) => i + 1);
  return {
    ...reglaObjeto(SECCION),
    allOf: cantidades.map((n) => ({
      if: { required: ["columnas"], properties: { columnas: { type: "array", minItems: n, maxItems: n } } },
      then: { properties: { contenido: { minItems: n, maxItems: n }, fondosColumnas: { maxItems: n } } },
    })),
  };
}

/** Los campos de cada plantilla van en una regla completa, para no admitir mezclas de dos plantillas. */
function reglaEdicion(ficha, plantilla) {
  const regla = reglaObjeto(EDICIONES[ficha.nombre](ficha));
  return { ...regla, properties: { ...regla.properties, plantilla } };
}

export function generarEsquema() {
  const [clasica, secciones] = ["clasica", "secciones"].map((nombre) => fichas.find((ficha) => ficha.nombre === nombre));
  if (fichas.length !== 2) {
    throw new Error("Hay una plantilla sin regla en herramientas/esquema.js: añádela a generarEsquema().");
  }
  const comunes = {
    edicionClasica: reglaEdicion(clasica, opcional(["clasica"])),
    edicionSecciones: reglaEdicion(secciones, { const: "secciones" }),
    vacio: { type: ["string", "null"], pattern: `^[${INVISIBLES}]*$` },
    textoOpcional: { type: ["string", "number", "null"] },
    textoObligatorio: { type: ["string", "number"], pattern: `[^${INVISIBLES}]` },
    textosObligatorios: { type: "array", items: ref("textoOpcional"), contains: ref("textoObligatorio") },
    cantidad: {
      anyOf: [
        { type: "number", minimum: 0, maximum: MAX_CANTIDAD },
        { type: "string", pattern: `^\\s*(${CANTIDAD})\\s*$` },
      ],
    },
    enlace: {
      description: "https://, http:// o mailto:",
      type: "string",
      pattern: "^\\s*([Hh][Tt][Tt][Pp][Ss]?://|[Mm][Aa][Ii][Ll][Tt][Oo]:)[^\\u0000-\\u0020]+\\s*$",
    },
    ...Object.fromEntries(Array.from({ length: MAX_NIVELES }, (_, i) => [`piezas${i + 1}`, reglaPiezas(i + 1)])),
    imagen: {
      description: "https://, http://, una ruta relativa o una imagen data: que no sea SVG",
      type: ["string", "null"],
      pattern:
        "^(?!\\s*[A-Za-z][A-Za-z0-9+.-]*:)[^\\u0000-\\u001f]*$|" +
        "^\\s*[Hh][Tt][Tt][Pp][Ss]?:[^\\u0000-\\u001f]*$|" +
        "^\\s*data:image/(png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=]+\\s*$",
    },
    codigoColor: { type: "string", pattern: "^#[0-9A-Fa-f]{6}$" },
    color: {
      description: `${COLORES.join(", ")} o un código #rrggbb`,
      anyOf: [ref("vacio"), { enum: COLORES }, ref("codigoColor")],
    },
    bloque: reglaBloque(clasica),
    bloqueDeSeccion: reglaBloqueDeSeccion(),
    seccion: reglaSeccion(),
  };
  // Un bloque con el nombre de una regla común la sustituiría en silencio.
  const repetido = TIPOS_BLOQUE.find((tipo) => Object.hasOwn(comunes, tipo));
  if (repetido) throw new Error(`El bloque "${repetido}" se llama igual que una regla común de herramientas/esquema.js.`);
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "Edición de rotativa",
    description:
      'Una publicación completa. Sus campos dependen de la plantilla. Un campo opcional vacío ("" o null) equivale ' +
      "a no ponerlo. JSON Schema no puede comprobar que los id no se repitan ni que las columnas sumen 12; validar() sí.",
    type: "object",
    if: siEs("plantilla", "secciones"),
    then: ref("edicionSecciones"),
    else: ref("edicionClasica"),
    $defs: {
      ...comunes,
      ...Object.fromEntries(TIPOS_BLOQUE.map((tipo) => [tipo, reglaObjeto(BLOQUES[tipo])])),
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const destino = new URL("../esquema/edicion.schema.json", import.meta.url);
  writeFileSync(destino, `${JSON.stringify(generarEsquema(), null, 2)}\n`);
  console.log("Esquema actualizado: esquema/edicion.schema.json");
}
