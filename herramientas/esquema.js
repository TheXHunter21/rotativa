// Genera esquema/edicion.schema.json a partir de src/formato.js.
// Uso: npm run esquema. Es una herramienta de desarrollo: no se publica en npm.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { INVISIBLES } from "../src/datos.js";
import { fichas } from "../src/edicion.js";
import { BLOQUES, CABECERA, ESTILOS, TEMAS, TIPOS_BLOQUE, TITULOS_ZONA, VERSION } from "../src/formato.js";

const VACIOS = ["", null];
const ref = (nombre) => ({ $ref: `#/$defs/${nombre}` });
const oVacio = (regla) => ({ anyOf: [ref("vacio"), regla] });
const opcional = (opciones) => ({ enum: [...opciones, ...VACIOS] });

/** Regla de JSON Schema de cada clase de campo. Deben ser las mismas clases que en validar.js. */
const CLASES = {
  texto: (campo) => ref(campo.obligatorio ? "textoObligatorio" : "texto"),
  textos: (campo) =>
    campo.obligatorio ? ref("textosObligatorios") : oVacio({ type: "array", items: ref("texto") }),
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
  objeto: (campo) => (campo.obligatorio ? reglaObjeto(campo.campos) : oVacio(reglaObjeto(campo.campos))),
  objetos: (campo) => {
    const regla = { type: "array", minItems: 1, items: reglaObjeto(campo.campos) };
    return campo.obligatorio ? regla : oVacio(regla);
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

const necesitaDatos = (tipo) => Object.values(BLOQUES[tipo]).some(({ obligatorio }) => obligatorio);

function reglaBloque({ zonas }) {
  const segunTipo = TIPOS_BLOQUE.map((tipo) => ({
    if: { required: ["tipo"], properties: { tipo: { const: tipo } } },
    then: necesitaDatos(tipo)
      ? { required: ["datos"], properties: { datos: ref(tipo) } }
      : { properties: { datos: oVacio(ref(tipo)) } },
  }));
  const segunZona = Object.entries(zonas)
    .filter(([, admitidos]) => admitidos.length < TIPOS_BLOQUE.length)
    .map(([zona, admitidos]) => ({
      if: { required: ["zona"], properties: { zona: { const: zona } } },
      then: { properties: { tipo: { enum: admitidos } } },
    }));
  return {
    type: "object",
    required: ["id", "tipo", "zona"],
    additionalProperties: false,
    properties: {
      id: { description: "Distinto en cada bloque", ...ref("textoObligatorio") },
      tipo: { enum: TIPOS_BLOQUE },
      zona: { enum: Object.keys(zonas) },
      datos: true,
    },
    allOf: [...segunTipo, ...segunZona],
  };
}

export function generarEsquema() {
  if (fichas.length !== 1) {
    throw new Error(
      "El esquema supone una sola plantilla: distribuciones, zonas y tipos admitidos salen de fichas[0]. " +
        "Con más plantillas, esas reglas deben depender del campo plantilla (if/then). Adapta herramientas/esquema.js."
    );
  }
  const [ficha] = fichas;
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "Edición de rotativa",
    description:
      'Un periódico completo. Un campo opcional vacío ("" o null) equivale a no ponerlo. Los id de los bloques ' +
      "no pueden repetirse; JSON Schema no puede comprobarlo, validar() sí.",
    type: "object",
    required: ["version", "cabecera", "bloques"],
    additionalProperties: false,
    properties: {
      version: { description: "Versión del formato, no de la librería", enum: [VERSION] },
      plantilla: opcional([ficha.nombre]),
      tema: opcional(TEMAS),
      distribucion: opcional(ficha.distribuciones),
      estilo: oVacio({
        type: "object",
        additionalProperties: false,
        properties: Object.fromEntries(
          Object.entries(ESTILOS).map(([nombre, opciones]) => [nombre, opcional(opciones)])
        ),
      }),
      cabecera: reglaObjeto(CABECERA),
      titulosZona: oVacio(reglaObjeto(TITULOS_ZONA)),
      bloques: { type: "array", items: ref("bloque") },
    },
    $defs: {
      vacio: { type: ["string", "null"], pattern: `^[${INVISIBLES}]*$` },
      texto: { type: ["string", "number", "null"] },
      textoObligatorio: { type: ["string", "number"], pattern: `[^${INVISIBLES}]` },
      textosObligatorios: { type: "array", items: ref("texto"), contains: ref("textoObligatorio") },
      imagen: {
        description: "https://, http://, una ruta relativa o una imagen data: que no sea SVG",
        type: ["string", "null"],
        pattern:
          "^(?!\\s*[A-Za-z][A-Za-z0-9+.-]*:)[^\\u0000-\\u001f]*$|" +
          "^\\s*[Hh][Tt][Tt][Pp][Ss]?:[^\\u0000-\\u001f]*$|" +
          "^\\s*data:image/(png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=]+\\s*$",
      },
      bloque: reglaBloque(ficha),
      ...Object.fromEntries(TIPOS_BLOQUE.map((tipo) => [tipo, reglaObjeto(BLOQUES[tipo])])),
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const destino = new URL("../esquema/edicion.schema.json", import.meta.url);
  writeFileSync(destino, `${JSON.stringify(generarEsquema(), null, 2)}\n`);
  console.log("Esquema actualizado: esquema/edicion.schema.json");
}
