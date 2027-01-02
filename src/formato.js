// Formato de la edición: qué campos tiene, de qué clase es cada uno y qué opciones admite.
//
// Es la única fuente de estas reglas. De aquí salen las comprobaciones de validar() y el archivo
// esquema/edicion.schema.json, que se genera con "npm run esquema" y no se edita a mano.
// Las clases de campo están definidas en validar.js y en herramientas/esquema.js.

import { COLORES } from "./colores.js";
import { MAX_COLUMNAS_MATRIZ, MAX_NIVELES, PIEZAS } from "./formulas.js";
import {
  ALINEACIONES,
  ALTOS_LOGO,
  ANCHOS_FOTO,
  CABECERAS_TABLA,
  CIERRES_LISTA,
  COLUMNAS_ARTICULO,
  COLUMNAS_TEXTO,
  DISPOSICIONES,
  ENCUADRE,
  FORMAS_CIFRA,
  FORMAS_CITA,
  FORMAS_FILETE,
  FORMAS_GRAFICA,
  FORMAS_LISTA,
  FORMAS_RECUADRO,
  FORMAS_TITULAR,
  GROSORES_BORDE,
  GROSORES_FILETE,
  GROSORES_LINEA,
  IDIOMAS,
  LADOS_FOTO,
  LINEAS_FILETE,
  MARCAS_LISTA,
  MAX_COLUMNAS_TABLA,
  NIVELES,
  POSICIONES_FOTO,
  RECORTES,
  TAMANOS,
  TEMAS_CODIGO,
  TIPOS_FILETE,
} from "./componentes.js";
import { falta } from "./datos.js";
import { FUENTES } from "./fuentes.js";
import { ICONOS } from "./iconos.js";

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
const color = { clase: "color" };
const numero = (limites) => ({ clase: "numero", limites });
const opcion = (opciones) => ({ clase: "opcion", opciones });
const objeto = (campos) => ({ clase: "objeto", campos });
const objetos = (campos) => ({ clase: "objetos", campos });

const obligatorio = (campo) => ({ ...campo, obligatorio: true });
/** Añade una explicación, que aparece en el esquema. */
const con = (ayuda, campo) => ({ ...campo, ayuda });

const SEGUN_ZONA = "Si falta, lo decide la plantilla según la zona";

const FOTO = {
  imagen: con("Vacía si aún no hay imagen", imagen),
  alternativo: con("Qué se ve en la imagen. Conviene ponerlo siempre", texto),
  pie: texto,
  credito: texto,
};

const CITA = {
  texto: con("Sin comillas: se ponen solas", obligatorio(texto)),
  autor: texto,
  forma: con("globo y globo-borde admiten la imagen de quien habla", opcion(FORMAS_CITA)),
  comillas: con("false las quita", booleano),
  imagen: con("La de quien habla. Solo en los globos", imagen),
  alternativo: con("Qué se ve en la imagen", texto),
};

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
  titular: {
    titulo: obligatorio(texto),
    antetitulo: con("Texto corto encima del título", texto),
    subtitulos: textos,
    nivel: con("Con la forma numerado decide el número: 1 es un capítulo, 2 un apartado y 3 un subapartado", opcion(NIVELES)),
    forma: con("numerado escribe solo su número: 1, 1.1, 1.2, 2…", opcion(FORMAS_TITULAR)),
  },
  // Estos cinco son solo del bloque: la foto de un artículo ocupa siempre su ancho.
  foto: {
    ...FOTO,
    ancho: con("Tanto por ciento de la columna", numero(ANCHOS_FOTO)),
    recorte: con("Proporción a la que se recorta", opcion(RECORTES)),
    encuadre: con("Punto [x, y] que no debe perderse al recortar", { clase: "punto", limites: ENCUADRE }),
    rodeada: con("Lado en el que se coloca para que el texto que sigue la rodee", opcion(LADOS_FOTO)),
    posicion: con("Sitio en la columna, centro si falta. Necesita ancho y no actúa si va rodeada", opcion(POSICIONES_FOTO)),
  },
  cita: CITA,
  breve: {
    titulo: obligatorio(texto),
    texto: obligatorio(texto),
    fuente: con("Solo el nombre, sin la palabra Fuente", texto),
  },
  recuadro: {
    titulo: obligatorio(texto),
    contenido: obligatorio(objetos({ titulo: texto, texto: obligatorio(texto) })),
    forma: con("circular y parche son para unas 15 palabras en una columna estrecha y 30 en una ancha: si no caben, salen como redondeado", opcion(FORMAS_RECUADRO)),
    marco: con("false quita la línea, pero conserva la silueta de la forma", booleano),
  },
  destacado: {
    icono: con("informacion si falta. bombilla, aviso, informacion y chincheta traen su propio color", opcion(ICONOS)),
    texto: con("Admite las mismas marcas que texto", obligatorio(texto)),
  },
  plegable: {
    contenido: obligatorio(
      objetos({
        titulo: con("Lo que se pulsa, por ejemplo una pregunta", obligatorio(texto)),
        texto: con("Admite las mismas marcas que texto", obligatorio(texto)),
        abierto: con("true si sale ya abierto. En papel lo están todos", booleano),
      })
    ),
  },
  definicion: {
    termino: obligatorio(texto),
    detalle: con("Por ejemplo: nombre, Física", texto),
    texto: con("Admite las mismas marcas que texto", obligatorio(texto)),
  },
  palabra: {
    palabra: obligatorio(texto),
    idioma: con("Código de dos letras", obligatorio(opcion(Object.keys(IDIOMAS)))),
    pronunciacion: con("Sin comillas, por ejemplo bon-YUR", texto),
    significado: obligatorio(texto),
    ejemplo: texto,
  },
  filete: {
    forma: opcion(FORMAS_FILETE),
    tipo: con("Nombre antiguo de forma. Si están los dos, vale forma", opcion(TIPOS_FILETE)),
    grosor: numero(GROSORES_FILETE),
    texto: con("El que va dentro. Solo con la forma texto", texto),
    icono: con("Solo con la forma icono; estrella si falta", opcion(ICONOS)),
    linea: con("La que va a los lados. Solo con la forma icono", opcion(LINEAS_FILETE)),
  },
  texto: {
    texto: con("Admite **negrita**, *cursiva*, [enlaces](https://…), `código` y ||secreto||. Una línea en blanco separa párrafos", obligatorio(texto)),
    columnas: opcion(COLUMNAS_TEXTO),
    capital: con("Primera letra grande", booleano),
  },
  lista: {
    puntos: con("Textos, con las mismas marcas que texto, u objetos", {
      clase: "textos",
      obligatorio: true,
      campos: {
        texto: obligatorio(texto),
        marca: con("La de este punto, con las formas check, equis y casillas", opcion(MARCAS_LISTA)),
        marcada: con("Solo con la forma casillas: true si sale ya marcada", booleano),
      },
    }),
    forma: opcion(FORMAS_LISTA),
    cierre: con("Lo que va tras el número o la letra. No se usa en circulos", opcion(CIERRES_LISTA)),
    marca: con("Solo con la forma casillas: permite pulsarlas y dice con qué se marcan", opcion(MARCAS_LISTA)),
  },
  tabla: {
    filas: con("Lista de filas; la primera es la cabecera, salvo que cabeceras diga otra cosa. Cada celda admite las mismas marcas que texto", {
      clase: "filas",
      maxColumnas: MAX_COLUMNAS_TABLA,
      obligatorio: true,
    }),
    cabeceras: con("Qué celdas son cabecera: la primera fila, la primera columna, ambas o ninguna", opcion(CABECERAS_TABLA)),
    titulo: texto,
    nota: texto,
  },
  grafica: {
    datos: obligatorio(
      objetos({
        nombre: obligatorio(texto),
        valor: con("Solo el número, con coma decimal; por ejemplo 2,01. Sin negativos", { clase: "cantidad", obligatorio: true }),
      })
    ),
    forma: opcion(FORMAS_GRAFICA),
    titulo: texto,
    nota: con("Aquí se dice la unidad", texto),
  },
  formula: {
    piezas: con(`Partes de la fórmula, con ${MAX_NIVELES} niveles como máximo`, { clase: "piezas", nivel: 1, obligatorio: true }),
    texto: con("Explicación", texto),
  },
  codigo: {
    codigo: con("Se respetan los espacios y los saltos de línea", obligatorio(texto)),
    lenguaje: con("Rótulo. Con Java, C, C++, Python, JavaScript, SQL, HTML o CSS, el código sale en colores", texto),
    archivo: con("Nombre del archivo, por ejemplo Pila.java. Sale arriba, y la explicación pasa dentro del marco", texto),
    texto: con("Explicación. Admite las mismas marcas que texto", texto),
    notas: con(
      "Cada una señala una línea y sale debajo con su número",
      objetos({
        linea: con("Número de la línea, contando desde 1 la primera que no está en blanco", obligatorio(entero)),
        texto: con("Admite las mismas marcas que texto", obligatorio(texto)),
      })
    ),
  },
  referencias: {
    lista: obligatorio(
      objetos({
        autor: con("Apellido, Inicial", texto),
        anio: texto,
        titulo: obligatorio(texto),
        editorial: con("Editorial, revista o web", texto),
        enlace: con("https://, http:// o mailto:", { clase: "enlace" }),
        icono: con("El de su tipo: libro, documento, prensa, mundo, video, birrete, balanza o datos, por ejemplo", opcion(ICONOS)),
        colorIcono: con("Gris si falta", color),
      })
    ),
    titulo: texto,
  },
  cifra: {
    valor: con("Tal como debe verse, por ejemplo 2,01 s", obligatorio(texto)),
    texto,
    forma: opcion(FORMAS_CIFRA),
    segundo: con("El otro número. Solo con las formas proporcion, rango y cambio", texto),
    entre: con("Lo que va entre los dos números. Si falta, de cada en proporcion y a en rango", texto),
    variacion: con("Cuánto cambia, con su signo: +12 %. Sale con una flecha", texto),
    margen: con("Margen de error, sin el signo ±: 0,02 s", texto),
  },
};

/** Campos de una pieza de fórmula que está en un nivel. Sus huecos son del nivel siguiente. */
export function camposDePieza(tipo, nivel) {
  const claseDe = {
    texto: texto,
    matriz: { clase: "matriz", maxColumnas: MAX_COLUMNAS_MATRIZ, nivel: nivel + 1 },
  };
  return {
    pieza: obligatorio(opcion(Object.keys(PIEZAS))),
    ...Object.fromEntries(
      Object.entries(PIEZAS[tipo]).map(([hueco, necesario]) => [
        hueco,
        { ...(claseDe[tipo] ?? { clase: "piezas", nivel: nivel + 1 }), ...(necesario ? { obligatorio: true } : {}) },
      ])
    ),
  };
}

export const TIPOS_BLOQUE = Object.keys(BLOQUES);

/** Tipos de bloque que pueden llevar un color de fondo propio. */
const CON_FONDO = ["recuadro", "codigo", "titular", "cita", "destacado", "definicion", "tabla"];

/** Tipos en los que el fondo es solo el de su forma, no el de toda su caja. */
const FONDO_DE_FORMA = {
  titular: "El de la banda o el del rotulador. Solo con esas dos formas",
  cita: "Solo con las formas globo, globo-borde y color",
  codigo: "El del marco. Los colores del código se adaptan a él",
};

/** Indica si el fondo que elige un bloque es el de toda su caja. */
export const tieneFondo = (tipo) => CON_FONDO.includes(tipo) && !Object.hasOwn(FONDO_DE_FORMA, tipo);

/** Tipos cuyos textos admiten marcas, como la negrita. */
export const CON_MARCAS = ["texto", "lista", "tabla", "destacado", "plegable", "definicion", "codigo"];

/** Cómo se ve un texto secreto. La primera es la de por defecto. */
export const SECRETOS = ["tapado", "difuminado", "hueco"];

/** Tipos de bloque que llevan un icono con su propio color. */
const CON_ICONO = ["filete", "destacado"];

/** Tipos de bloque con un borde del que se eligen el color y el grosor. */
const CON_BORDE = ["recuadro", "definicion"];

/** Los ajustes de una tabla. Cada uno va por su cuenta. */
const DE_TABLA = {
  resaltarFila: con("Resalta la fila al pasar el ratón, al tocarla o al llegar con el teclado", booleano),
  lineasFilas: con("false quita las líneas entre las filas", booleano),
  lineasColumnas: con("Líneas entre las columnas", booleano),
  borde: con("Línea alrededor de la tabla", booleano),
  colorCabecera: con("Fondo de la primera fila, si es cabecera", color),
  colorColumna: con("Fondo de la primera columna, si es cabecera", color),
  filasAlternas: con("Un fondo suave en una de cada dos filas", booleano),
};

/** El aspecto de un código. */
const DE_CODIGO = {
  tema: con("claro si falta", opcion(TEMAS_CODIGO)),
  numeros: con("Números de línea. No se copian con el código", booleano),
  cabecera: con("false quita la franja de arriba, con el lenguaje o el archivo", booleano),
};

const FUENTE = opcion(Object.keys(FUENTES));
const ALINEACION = opcion(Object.keys(ALINEACIONES));

/** Campos de estilo de un bloque de la plantilla secciones. Con un tipo desconocido, los devuelve todos. */
export function estiloDe(tipo) {
  const desconocido = !TIPOS_BLOQUE.includes(tipo);
  return {
    fuente: FUENTE,
    tamano: con("Afecta a la parte principal del bloque", numero(TAMANOS)),
    color: con("Si falta, se elige uno que se lea bien", color),
    ...(CON_FONDO.includes(tipo) || desconocido
      ? { fondo: !desconocido && Object.hasOwn(FONDO_DE_FORMA, tipo) ? con(FONDO_DE_FORMA[tipo], color) : color }
      : {}),
    ...(CON_ICONO.includes(tipo) || desconocido ? { colorIcono: con("Si falta, se elige según el icono y el fondo", color) } : {}),
    ...(CON_BORDE.includes(tipo) || desconocido
      ? { colorBorde: con("El de la línea del marco", color), grosor: con("El de la línea del marco", numero(GROSORES_BORDE)) }
      : {}),
    ...(tipo === "recuadro" || desconocido ? { colorSombra: con("Solo con la forma sombra. Si falta, se elige uno que se vea", color) } : {}),
    ...(tipo === "tabla" || desconocido ? DE_TABLA : {}),
    ...(tipo === "codigo" || desconocido ? DE_CODIGO : {}),
    ...(tipo === "grafica" || desconocido ? { colorDatos: con("Solo para las barras o la línea, no para los textos", color) } : {}),
    ...(tipo === "cifra" || desconocido ? { colorVariacion: con("El de la variación y su flecha. Si falta, el del texto", color) } : {}),
    ...(CON_MARCAS.includes(tipo) || desconocido ? { secreto: con("Cómo se ve lo que va entre barras dobles", opcion(SECRETOS)) } : {}),
    alineacion: ALINEACION,
    negrita: booleano,
    cursiva: booleano,
  };
}

/** Cabecera de la plantilla secciones. */
export const ENCABEZADO = {
  nombre: obligatorio(texto),
  lema: con("Texto bajo el nombre", texto),
  autor: con("Solo el nombre, sin la palabra Por", texto),
  edicion: texto,
  lugar: texto,
  fecha: con("AAAA-MM-DD", fecha),
  logos: objetos({ imagen: con("Vacía si aún no hay imagen", imagen), alternativo: texto }),
  aspecto: objeto({
    disposicion: opcion(DISPOSICIONES),
    tamano: con("Tamaño del nombre", numero(TAMANOS)),
    fuente: FUENTE,
    color,
    fondo: color,
    linea: con("Grosor de la línea inferior; 0 la quita", numero(GROSORES_LINEA)),
    altoLogos: numero(ALTOS_LOGO),
  }),
};

export const PIE = { texto: obligatorio(texto), alineacion: ALINEACION, color, fondo: color };

export const MAX_COLUMNAS_SECCION = 4;
export const TOTAL_COLUMNAS = 12;
export const ESPACIOS = ["justo", "normal", "amplio"];

/** Una sección. contenido lleva una lista de bloques por columna. */
export const SECCION = {
  id: con("Distinto en cada sección y en cada bloque", obligatorio(texto)),
  columnas: con("Ancho de cada columna. Deben sumar 12", obligatorio({ clase: "columnas" })),
  fondo: color,
  fondosColumnas: con("Un color por columna, o null para dejarla sin fondo", { clase: "colores" }),
  espacio: con("Aire por encima y por debajo", opcion(ESPACIOS)),
  linea: con("Línea vertical entre las columnas", booleano),
  centrado: con("Centra en vertical el contenido de las columnas", booleano),
  contenido: con("Una lista de bloques por columna", obligatorio({ clase: "contenido" })),
};

const PLANTILLAS = ["clasica", "secciones"];

const GENERALES = {
  version: con("Versión del formato, no de la librería", obligatorio(opcion([VERSION]))),
  plantilla: opcion(PLANTILLAS),
  tema: opcion(TEMAS),
};

/**
 * Campos de la edición según su plantilla. Cada función recibe la ficha de la plantilla, porque las
 * distribuciones y las zonas están en su archivo.
 */
export const EDICIONES = {
  clasica: ({ distribuciones, zonas }) => ({
    ...GENERALES,
    distribucion: opcion(distribuciones),
    estilo: objeto(Object.fromEntries(Object.entries(ESTILOS).map(([nombre, opciones]) => [nombre, opcion(opciones)]))),
    cabecera: obligatorio(objeto(CABECERA)),
    titulosZona: objeto(TITULOS_ZONA),
    bloques: obligatorio({ clase: "bloques", zonas }),
  }),
  secciones: () => ({
    ...GENERALES,
    colores: objeto(Object.fromEntries(COLORES.map((nombre) => [nombre, { clase: "codigoColor" }]))),
    fuentes: objeto({ titulos: FUENTE, textos: FUENTE }),
    cabecera: objeto(ENCABEZADO),
    secciones: obligatorio({ clase: "secciones" }),
    pie: objeto(PIE),
  }),
};

/** Nombre de la plantilla de una edición. Si no se indica o no existe, se deduce de sus campos. */
export function plantillaDe(edicion) {
  if (Object.keys(EDICIONES).includes(edicion?.plantilla)) return edicion.plantilla;
  return Array.isArray(edicion?.secciones) && falta(edicion.bloques) ? "secciones" : "clasica";
}
