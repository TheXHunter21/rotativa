// Formato de la edición: qué campos tiene, de qué clase es cada uno y qué opciones admite.
//
// Es la única fuente de estas reglas. De aquí salen las comprobaciones de validar() y el archivo
// esquema/edicion.schema.json, que se genera con "npm run esquema" y no se edita a mano.
// Las clases de campo están definidas en validar.js y en herramientas/esquema.js.

import { COLUMNAS_ARTICULO, IDIOMAS, NIVELES, TIPOS_FILETE } from "./componentes.js";

export const VERSION = 1;
export const TEMAS = ["clasico"];

/** Opciones de estilo. La primera de cada lista es la que se usa si falta o no existe. */
export const ESTILOS = {
  color: ["azul", "rojo", "verde", "negro"],
  papel: ["prensa", "blanco", "crema"],
  separador: ["grueso", "fino", "doble"],
  rotulo: ["gotica", "clasica", "moderna"],
};

const texto = { clase: "texto" };
const textos = { clase: "textos" };
const booleano = { clase: "booleano" };
const entero = { clase: "entero" };
const fecha = { clase: "fecha" };
const imagen = { clase: "imagen" };
const opcion = (opciones) => ({ clase: "opcion", opciones });
const objeto = (campos) => ({ clase: "objeto", campos });
const objetos = (campos) => ({ clase: "objetos", campos });

const obligatorio = (campo) => ({ ...campo, obligatorio: true });
/** Añade una explicación, que aparece en el esquema. */
const con = (ayuda, campo) => ({ ...campo, ayuda });

const SEGUN_ZONA = "Si falta, lo decide la plantilla según la zona";

const FOTO = {
  imagen: con("Vacía si aún no hay imagen", imagen),
  alternativo: con("Qué se ve en la imagen", obligatorio(texto)),
  pie: texto,
  credito: texto,
};

const CITA = { texto: obligatorio(texto), autor: texto };

export const CABECERA = {
  nombre: obligatorio(texto),
  lema: con("Recuadro a la izquierda del nombre", texto),
  aviso: con("Recuadro a la derecha del nombre", texto),
  edicion: texto,
  lugar: texto,
  fecha: con("AAAA-MM-DD", fecha),
  resumen: texto,
};

export const TITULOS_ZONA = { inferior: texto };

/** Datos que admite cada tipo de bloque. Cada tipo se llama igual que su función en componentes.js. */
export const BLOQUES = {
  articulo: {
    titulo: texto,
    subtitulos: textos,
    nivel: con(`Tamaño del titular. ${SEGUN_ZONA}`, opcion(NIVELES)),
    foto: objeto(FOTO),
    parrafos: obligatorio(textos),
    cita: objeto({ ...CITA, despuesDe: con("Número del párrafo tras el que se coloca la cita", entero) }),
    columnas: con(SEGUN_ZONA, opcion(COLUMNAS_ARTICULO)),
    capital: con(`Primera letra grande. ${SEGUN_ZONA}`, booleano),
    firma: texto,
    fuentes: con("Solo los nombres, sin la palabra Fuentes", textos),
  },
  titular: { titulo: obligatorio(texto), subtitulos: textos, nivel: opcion(NIVELES) },
  foto: FOTO,
  cita: CITA,
  breve: {
    titulo: obligatorio(texto),
    texto: obligatorio(texto),
    fuente: con("Solo el nombre, sin la palabra Fuente", texto),
  },
  recuadro: {
    titulo: obligatorio(texto),
    contenido: obligatorio(objetos({ titulo: texto, texto: obligatorio(texto) })),
    marco: booleano,
  },
  palabra: {
    palabra: obligatorio(texto),
    idioma: con("Código de dos letras", obligatorio(opcion(Object.keys(IDIOMAS)))),
    pronunciacion: con("Sin comillas, por ejemplo bon-YUR", texto),
    significado: obligatorio(texto),
    ejemplo: texto,
  },
  filete: { tipo: opcion(TIPOS_FILETE) },
};

export const TIPOS_BLOQUE = Object.keys(BLOQUES);
