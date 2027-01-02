// Cada bloque con cada una de sus formas y de las opciones que cambian su dibujo. Sale de src/formato.js: una forma nueva
// entra sola, y un tipo nuevo sin datos aquí lanza un error. Lo usan npm test, "npm run revisar" y "npm run laminas".

import { leerPaleta } from "../../src/colores.js";
import { BLOQUES, estiloDe, ESTILOS } from "../../src/formato.js";

/** Textos de tres largos. El largo lleva palabras que no caben en una columna estrecha. */
export const LARGOS = {
  corto: { titulo: "Nota", palabra: "Ion", frase: "Sí.", lineas: "Sí." },
  normal: { titulo: "Horario de la sala", palabra: "Ósmosis", frase: "La sala abre a las ocho durante los exámenes.", lineas: "Lunes: lectura\nMartes: ajedrez" },
  largo: {
    titulo: "Recomendaciones de la electroencefalografista para quien estudia de noche y madruga",
    palabra: "Electroencefalografista",
    frase:
      "La biblioteca abre a las ocho durante los exámenes y cierra a medianoche, aunque los sábados solo funciona la planta baja. " +
      "Otorrinolaringología y electroencefalografía comparten la sala grande con quienes preparan la oposición, así que conviene reservar.",
    lineas: "Lunes: club de lectura\nMiércoles: segunda ronda de ajedrez\nJueves: cine fórum con coloquio\nViernes: concierto en el patio\nSábado: visita guiada al observatorio",
  },
};

const IMAGEN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/** Lo mínimo de cada bloque para que se vean todas sus partes. */
const DATOS = {
  articulo: ({ titulo, frase }) => ({ titulo, subtitulos: [frase], parrafos: [frase, frase], firma: "Ana Ruiz", fuentes: ["Agencia"], capital: false }),
  titular: ({ titulo, frase }) => ({ titulo, antetitulo: "Vida diaria", subtitulos: [frase] }),
  foto: ({ frase }) => ({ alternativo: frase, pie: frase, credito: "Foto: Ana Ruiz" }),
  cita: ({ frase }) => ({ texto: frase, autor: "Ana Ruiz" }),
  breve: ({ titulo, frase }) => ({ titulo, texto: frase, fuente: "Agencia" }),
  recuadro: ({ titulo, frase }) => ({ titulo, contenido: [{ titulo: "Uno", texto: frase }, { texto: "Otra parte." }] }),
  destacado: ({ frase }) => ({ texto: `**Nota.** ${frase} Con \`código\` y [enlace](https://ejemplo.es).` }),
  plegable: ({ titulo, frase }) => ({ contenido: [{ titulo, texto: frase, abierto: true }, { titulo, texto: frase }] }),
  definicion: ({ palabra, frase }) => ({ termino: palabra, detalle: "nombre, Física", texto: frase }),
  palabra: ({ palabra, frase }) => ({ palabra, idioma: "en", pronunciacion: "os-MO-sis", significado: frase, ejemplo: frase }),
  filete: ({ titulo }) => ({ texto: titulo }),
  texto: ({ frase }) => ({ texto: `${frase} Con **negrita**, \`código\`, [enlace](https://ejemplo.es) y ||secreto||.` }),
  lista: ({ frase }) => ({ puntos: [frase, "Otro punto"] }),
  tabla: ({ palabra, frase }) => ({ titulo: "Salas", nota: frase, filas: [[palabra, "Mesas", "Horario"], ["Norte", "24", "8.00"], ["Sur", "18", palabra], ["Patio", "30", "9.00"]] }),
  grafica: ({ titulo, palabra }) => ({ titulo, nota: "En horas", datos: [{ nombre: palabra, valor: "3" }, { nombre: "Junio", valor: "7" }, { nombre: "Julio", valor: "5" }] }),
  formula: ({ frase }) => ({ texto: frase, piezas: [{ pieza: "texto", texto: "x = " }, { pieza: "raiz", dentro: [{ pieza: "texto", texto: "a + b" }] }] }),
  codigo: ({ frase }) => ({
    lenguaje: "Java", archivo: "Pila.java", texto: frase, notas: [{ linea: 2, texto: frase }],
    codigo: 'public class Pila {\n  int total = 0; // cuenta\n  String n = "uno";\n  void poner(int n) { datos[total++] = n; }\n}',
  }),
  referencias: ({ titulo }) => ({ lista: [{ autor: "Alba, M.", anio: "2021", titulo, editorial: "Revista", icono: "libro" }, { titulo: "Sin icono" }] }),
  cifra: ({ palabra, frase }) => ({ valor: "42 %", segundo: "67 %", variacion: "+12 %", texto: frase, margen: palabra === "Ion" ? undefined : "±2" }),
};

/** Las opciones que cambian el dibujo, además de la forma: nombre → lo que cambia, según la forma. */
const OPCIONES = {
  titular: ({ forma }) => (forma === "linea" ? { centro: { estilo: { alineacion: "centro" } }, derecha: { estilo: { alineacion: "derecha" } } } : {}),
  foto: () => ({ "con imagen": { datos: { imagen: IMAGEN } } }),
  cita: ({ forma }) => ({
    "sin comillas": { datos: { comillas: false } },
    ...(forma.startsWith("globo") ? { "con imagen": { datos: { imagen: IMAGEN, alternativo: "Retrato" } } } : {}),
  }),
  recuadro: () => ({ "sin marco": { datos: { marco: false } }, "línea gruesa": { estilo: { grosor: 12 } }, "con saltos": { con: ({ lineas }) => ({ contenido: [{ texto: lineas }] }) } }),
  destacado: () => Object.fromEntries(["bombilla", "aviso", "chincheta", "atomo"].map((icono) => [icono, { datos: { icono } }])),
  definicion: () => ({ "línea gruesa": { estilo: { grosor: 12 } } }),
  filete: ({ forma }) => (forma === "icono" ? Object.fromEntries(["doble", "puntos", "suave"].map((linea) => [linea, { datos: { linea } }])) : {}),
  texto: () => ({ capital: { datos: { capital: true } }, difuminado: { estilo: { secreto: "difuminado" } }, hueco: { estilo: { secreto: "hueco" } } }),
  lista: ({ forma }) =>
    forma === "casillas"
      ? Object.fromEntries(["check", "equis"].map((marca) => [`se marca con ${marca}`, { datos: { marca, puntos: [{ texto: "Hecho", marcada: true }, "Por hacer"] } }]))
      : ["check", "equis"].includes(forma) ? { mezclada: { datos: { puntos: [{ texto: "Sí", marca: "check" }, { texto: "No", marca: "equis" }] } } } : {},
  tabla: () => ({
    "una cabecera": { datos: { cabeceras: "fila" } },
    "otra cabecera": { datos: { cabeceras: "columna" } },
    "sin cabeceras": { datos: { cabeceras: "ninguna" } },
    "con borde, columnas y filas alternas": { estilo: { borde: true, lineasColumnas: true, filasAlternas: true, resaltarFila: true } },
    "sin líneas": { estilo: { lineasFilas: false } },
    "cabeceras de color": { estilo: { colorCabecera: "principal", colorColumna: "secundario" } },
  }),
  codigo: () => ({ oscuro: { estilo: { tema: "oscuro" } }, "con números": { estilo: { numeros: true } }, "sin cabecera": { estilo: { cabecera: false } }, suelto: { datos: { archivo: "", lenguaje: "" } } }),
  plegable: () => ({}),
};

/** Campos que solo se dibujan con algunas formas: se quitan en las demás, que avisarían de ellos. */
function limpiar(tipo, datos) {
  if (tipo === "cifra" && !["proporcion", "rango", "cambio"].includes(datos.forma)) delete datos.segundo;
  if (tipo === "filete" && datos.forma !== "texto") delete datos.texto;
  return datos;
}

/** Un titular o una cita admiten fondo, pero solo se ve con algunas formas. */
const SOLO_CON_FONDO = { titular: ["banda", "marcador"], cita: ["globo", "globo-borde", "color"] };
const admiteFondo = (tipo, forma) => Object.hasOwn(estiloDe(tipo), "fondo") && (SOLO_CON_FONDO[tipo]?.includes(forma) ?? true);

/**
 * Todas las variantes de todos los bloques con un texto de LARGOS.
 *
 * @returns {{nombre: string, tipo: string, forma: string, opcion: string, datos: object, estilo: object, conFondo: boolean}[]}
 */
export function variantesDe(largo = "normal") {
  const textos = LARGOS[largo];
  return Object.entries(BLOQUES).flatMap(([tipo, { forma: campo }]) => {
    if (!Object.hasOwn(DATOS, tipo)) throw new Error(`Añade ${tipo} a DATOS, en herramientas/revision/variantes.js`);
    return (campo?.opciones ?? [""]).flatMap((forma) => {
      const opciones = { "": {}, ...OPCIONES[tipo]?.({ forma }) };
      return Object.entries(opciones).map(([opcion, { datos = {}, estilo = {}, con = () => ({}) }]) => ({
        nombre: [tipo, forma, opcion].filter(Boolean).join(" · "),
        tipo, forma, opcion, estilo, conFondo: admiteFondo(tipo, forma),
        datos: limpiar(tipo, { ...DATOS[tipo](textos), ...(forma ? { forma } : {}), ...con(textos), ...datos }),
      }));
    });
  });
}

/** Fondos de un bloque. El vacío es no ponerlo. */
export const FONDOS = ["", "principal", "secundario", "papel", "tinta"];

/** Fondos de una sección. Sin él, es el papel. */
export const PAGINAS = ["papel", "principal", "secundario", "tinta"];

/** Paletas en las que es fácil equivocarse. La tinta se lee sobre el papel en todas: si no, ya avisa avisos(). */
export const DIFICILES = {
  "papel oscuro": { principal: "#8fb4ff", secundario: "#26324d", papel: "#0f172a", tinta: "#e6ebf5" },
  "papel negro, principal oscuro": { principal: "#3a1d6e", secundario: "#1c1c1c", papel: "#000000", tinta: "#f4f4f4" },
  "casi iguales": { principal: "#f1eee6", secundario: "#f3f0e9", papel: "#f5f2ec", tinta: "#1a1a1a" },
  "casi iguales, oscuros": { principal: "#1b2430", secundario: "#1e2733", papel: "#212a36", tinta: "#f2f2f2" },
  "muy claros": { principal: "#ffe45c", secundario: "#fff7c9", papel: "#ffffff", tinta: "#4a4a4a" },
  "grises medios": { principal: "#7a7a7a", secundario: "#9a9a9a", papel: "#8a8a8a", tinta: "#000000" },
  "rojo y verde": { principal: "#b42318", secundario: "#0b6b55", papel: "#fff8f0", tinta: "#2b1a12" },
};

/** Las paletas difíciles y las de unas publicaciones: [nombre, los cuatro colores]. */
export const paletasDe = (publicaciones) => [
  ...Object.entries(publicaciones).map(([nombre, { colores }]) => [nombre, leerPaleta(colores)]),
  ...Object.entries(DIFICILES),
];

/** Una edición con esas variantes, todas en la misma columna y con el mismo fondo, si lo admiten. */
export const edicionDe = (variantes, { colores, fondo = "", pagina = "papel", columnas = [12] }) => ({
  version: 1,
  plantilla: "secciones",
  colores,
  secciones: [
    {
      id: "s", columnas, ...(pagina === "papel" ? {} : { fondo: pagina }),
      contenido: [variantes.map(({ tipo, datos, estilo, conFondo }, i) => ({ id: `v${i}`, tipo, datos, estilo: { ...estilo, ...(fondo && conFondo ? { fondo } : {}) } }))],
    },
  ],
});

/** Cada color y cada papel de la plantilla clasica, que no deja elegir los de un bloque. */
export const ESTILOS_CLASICA = ESTILOS.color.flatMap((color) => ESTILOS.papel.map((papel) => ({ color, papel })));

/** Lo mismo que edicionDe en la plantilla clasica. */
export const clasicaDe = (variantes, estilo = {}) => ({
  version: 1, estilo, distribucion: "una", cabecera: { nombre: "La Gaceta" },
  bloques: variantes.map(({ tipo, datos }, i) => ({ id: `v${i}`, tipo, datos, zona: "principal" })),
});
