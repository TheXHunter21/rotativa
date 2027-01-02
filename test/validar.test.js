import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TIPOS_BLOQUE } from "../src/formato.js";
import { importar, renderizar, validar } from "../src/rotativa.js";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const esquema = JSON.parse(leer("../esquema/edicion.schema.json"));
const demo = JSON.parse(leer("../demo/edicion.json"));

/**
 * Evaluador de JSON Schema con las palabras clave que usa nuestro esquema, para no instalar nada.
 * Una palabra desconocida lanza un error: así no se ignora en silencio una regla nueva.
 */
function cumple(valor, regla) {
  if (typeof regla === "boolean") return regla;
  const esObjeto = valor !== null && typeof valor === "object" && !Array.isArray(valor);
  const tipos = {
    string: typeof valor === "string",
    number: typeof valor === "number",
    integer: Number.isInteger(valor),
    null: valor === null,
    array: Array.isArray(valor),
    object: esObjeto,
  };
  const esFecha = (texto) => {
    const fecha = new Date(`${texto}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
  };
  const palabras = {
    $schema: () => true,
    $defs: () => true,
    title: () => true,
    description: () => true,
    then: () => true,
    else: () => true,
    $ref: (ruta) => cumple(valor, esquema.$defs[ruta.replace("#/$defs/", "")]),
    type: (tipo) => [tipo].flat().some((nombre) => tipos[nombre]),
    enum: (opciones) => opciones.includes(valor),
    const: (unico) => valor === unico,
    pattern: (patron) => !tipos.string || new RegExp(patron, "u").test(valor),
    format: (formato) => {
      assert.equal(formato, "date");
      return !tipos.string || esFecha(valor);
    },
    minimum: (minimo) => !tipos.number || valor >= minimo,
    maximum: (maximo) => !tipos.number || valor <= maximo,
    exclusiveMinimum: (minimo) => !tipos.number || valor > minimo,
    maxItems: (maximo) => !tipos.array || valor.length <= maximo,
    minItems: (minimo) => !tipos.array || valor.length >= minimo,
    items: (hija) => !tipos.array || valor.every((parte) => cumple(parte, hija)),
    contains: (hija) => !tipos.array || valor.some((parte) => cumple(parte, hija)),
    required: (nombres) => !esObjeto || nombres.every((nombre) => Object.hasOwn(valor, nombre)),
    properties: (hijas) =>
      !esObjeto || Object.entries(hijas).every(([n, hija]) => !Object.hasOwn(valor, n) || cumple(valor[n], hija)),
    additionalProperties: (hija) =>
      !esObjeto || Object.keys(valor).every((n) => Object.hasOwn(regla.properties, n) || cumple(valor[n], hija)),
    anyOf: (hijas) => hijas.some((hija) => cumple(valor, hija)),
    allOf: (hijas) => hijas.every((hija) => cumple(valor, hija)),
    if: (condicion) => cumple(valor, (cumple(valor, condicion) ? regla.then : regla.else) ?? true),
  };
  return Object.entries(regla).every(([palabra, argumento]) => {
    assert.ok(Object.hasOwn(palabras, palabra), `El evaluador no conoce "${palabra}"`);
    return palabras[palabra](argumento);
  });
}

const DATOS = {
  articulo: { parrafos: ["P"] },
  titular: { titulo: "T" },
  foto: {},
  cita: { texto: "T" },
  breve: { titulo: "T", texto: "T" },
  recuadro: { titulo: "T", contenido: [{ texto: "T" }] },
  destacado: { texto: "T" },
  plegable: { contenido: [{ titulo: "T", texto: "T" }] },
  definicion: { termino: "T", texto: "T" },
  palabra: { palabra: "moon", idioma: "en", significado: "luna" },
  filete: {},
  texto: { texto: "T" },
  lista: { puntos: ["P"] },
  cifra: { valor: "3" },
  tabla: { filas: [["A", "B"], ["1"]] },
  grafica: { datos: [{ nombre: "N", valor: "1,5" }] },
  formula: { piezas: [{ pieza: "texto", texto: "x^2" }] },
  codigo: { codigo: "a = 1;" },
  referencias: { lista: [{ titulo: "T" }] },
};

const X = [{ pieza: "texto", texto: "x" }];
const raices = (niveles) => (niveles === 1 ? X : [{ pieza: "raiz", dentro: raices(niveles - 1) }]);
const conPiezas = (...piezas) => bloque("formula", { piezas });
const base = (cambios) => ({ version: 1, cabecera: { nombre: "N" }, bloques: [], ...cambios });
const bloque = (tipo, datos, cambios) =>
  base({ bloques: [{ id: "a", tipo, zona: "principal", datos: { ...DATOS[tipo], ...datos }, ...cambios }] });

const seccion = (cambios) => ({ id: "s1", columnas: [12], contenido: [[]], ...cambios });
const conSecciones = (secciones, cambios) => ({ version: 1, plantilla: "secciones", secciones, ...cambios });
/** Un bloque dentro de la única columna de una sección. */
const suelto = (tipo, cambios) =>
  conSecciones([seccion({ contenido: [[{ id: "a", tipo, datos: DATOS[tipo], ...cambios }]] })]);
const conCabecera = (cambios) => conSecciones([], { cabecera: { nombre: "N", ...cambios } });

const VALIDAS = {
  "secciones sin nada": conSecciones([]),
  "sección vacía": conSecciones([seccion()]),
  "secciones con opcionales vacíos": conSecciones(
    [seccion({ fondo: "", fondosColumnas: null, espacio: "", linea: null, centrado: "" })],
    { tema: "", colores: null, fuentes: "", cabecera: null, pie: "" }
  ),
  "colores y fuentes": conSecciones([], {
    colores: { principal: "#1746C7", papel: "" }, fuentes: { titulos: "schibsted", textos: null },
  }),
  "columnas con decimales": conSecciones([seccion({ columnas: [3.33, 5.33, 3.33], contenido: [[], [], []] })]),
  "sección completa": conSecciones([
    seccion({
      columnas: [8, 4], fondo: "principal", fondosColumnas: [null, "#ffe9a8"], espacio: "amplio", linea: true,
      centrado: true, contenido: [[], []],
    }),
  ]),
  "cabecera de secciones completa": conCabecera({
    lema: "L", autor: "A", edicion: "E", lugar: "Madrid", fecha: "2026-12-28",
    logos: [{ imagen: "img/a.svg", alternativo: "Escudo" }, { imagen: "" }],
    aspecto: { disposicion: "centro", tamano: 68.5, fuente: "gotica", color: "tinta", fondo: "#ffffff", linea: 0, altoLogos: 40 },
  }),
  "cabecera de secciones con partes vacías": conCabecera({ logos: [], aspecto: { fuente: "", linea: null } }),
  "pie completo": conSecciones([], { pie: { texto: "P", alineacion: "derecha", color: "papel", fondo: "tinta" } }),
  ...Object.fromEntries(Object.keys(DATOS).map((tipo) => [`${tipo} en una sección`, suelto(tipo)])),
  "estilo completo": suelto("recuadro", {
    estilo: { fuente: "stix", tamano: 16.5, color: "tinta", fondo: "secundario", alineacion: "centro", negrita: true, cursiva: false },
  }),
  "estilo vacío": suelto("titular", { estilo: { fuente: "", tamano: null, color: "", alineacion: "", negrita: null } }),
  "imagen jpg incrustada": bloque("foto", { imagen: "data:image/jpg;base64,AAAA" }),
  "titular completo": suelto("titular", { datos: { titulo: "T", antetitulo: "A", forma: "banda" }, estilo: { fondo: "tinta" } }),
  "titular con partes vacías": bloque("titular", { titulo: "T", antetitulo: "", forma: null }),
  "filete con icono": suelto("filete", { datos: { forma: "icono", icono: "atomo", linea: "doble" }, estilo: { colorIcono: "principal" } }),
  "filete con texto": bloque("filete", { forma: "texto", texto: "Parte II", grosor: 2 }),
  "filete de texto sin texto": bloque("filete", { forma: "texto" }),
  "filete con los dos nombres": bloque("filete", { forma: "onda", tipo: "doble" }),
  "fuentes nuevas": conSecciones([], { fuentes: { titulos: "bungee-shade", textos: "patrick-hand" } }),
  demo,
  "mínima": base(),
  ...Object.fromEntries(Object.keys(DATOS).map((tipo) => [`${tipo} mínimo`, bloque(tipo)])),
  "opcionales vacíos": base({ plantilla: "", tema: null, distribucion: "", estilo: null, titulosZona: {} }),
  "estilo parcial": base({ estilo: { color: "rojo", papel: "" } }),
  "fecha vacía": base({ cabecera: { nombre: "N", fecha: "" } }),
  "número como texto": base({ cabecera: { nombre: 1984 } }),
  "filete sin datos": base({ bloques: [{ id: "a", tipo: "filete", zona: "principal" }] }),
  "artículo con partes vacías": bloque("articulo", { foto: null, cita: "", fuentes: [], capital: null, nivel: "" }),
  "artículo completo": bloque("articulo", {
    titulo: "T", subtitulos: ["S"], nivel: 2, foto: { alternativo: "A" }, columnas: 3, capital: true,
    cita: { texto: "C", despuesDe: 1 }, firma: "F", fuentes: ["F"],
  }),
  "foto con todas sus medidas": bloque("foto", { ancho: 42.5, recorte: "21:9", encuadre: [0, 100], rodeada: "derecha", posicion: "centro" }),
  "foto con medidas vacías": bloque("foto", { ancho: "", recorte: null, encuadre: "", rodeada: "", posicion: "" }),
  "foto sin descripción": bloque("foto", { imagen: "a.png" }),
  "foto sin datos": base({ bloques: [{ id: "a", tipo: "foto", zona: "principal" }] }),
  "foto interior sin descripción": bloque("articulo", { foto: { pie: "P" } }),
  "gráfica con color en los datos": suelto("grafica", { estilo: { color: "tinta", colorDatos: "#C2410C" } }),
  "gráfica con el color de los datos vacío": suelto("grafica", { estilo: { colorDatos: "" } }),
  "tabla con celdas y filas vacías": bloque("tabla", { filas: [["", "A"], [], [null, 3, ""]], titulo: "", nota: null }),
  "tabla de veinte columnas": bloque("tabla", { filas: [Array(20).fill("A")] }),
  ...Object.fromEntries(
    ["0", 0, 2.5, " 1,5 ", "1.5", "1.234,5", "1 234", "1.000.000", "007"].map((valor) =>
      [`cantidad ${JSON.stringify(valor)}`, bloque("grafica", { datos: [{ nombre: "N", valor }], forma: "linea" })])
  ),
  "todas las piezas": conPiezas(
    ...X, { pieza: "fraccion", arriba: X, abajo: X }, { pieza: "raiz", dentro: X, indice: X }, { pieza: "sumatorio", desde: X, hasta: X, dentro: X },
    { pieza: "integral", dentro: X, desde: "", hasta: [] }, { pieza: "limite", cuando: X }, { pieza: "matriz", filas: [[X, X], [X], [null, []]] }
  ),
  "cinco niveles": bloque("formula", { piezas: raices(5) }),
  "cinco niveles y huecos opcionales vacíos": conPiezas({ pieza: "raiz", dentro: raices(4), indice: [] }),
  "código completo": bloque("codigo", { codigo: "  if (a < b) {\n\t}", lenguaje: "Java", texto: "" }),
  "código con todo": suelto("codigo", {
    datos: { codigo: "\n\nint a;\nint b;", archivo: "a.c", notas: [{ linea: 2, texto: "**N**" }, { linea: 2, texto: "O" }] },
    estilo: { tema: "oscuro", numeros: true, cabecera: false },
  }),
  "referencia con icono": bloque("referencias", { lista: [{ titulo: "T", icono: "libro", colorIcono: "principal" }, { titulo: "U", icono: "", colorIcono: "" }] }),
  "referencia completa": bloque("referencias", {
    titulo: "", lista: [{ autor: "A", anio: 1999, titulo: "T", editorial: "E", enlace: " https://a.es/x?y=1 " }, { titulo: 1984, enlace: "" }],
  }),
  "referencia con correo": bloque("referencias", { lista: [{ titulo: "T", enlace: "mailto:a@b.es" }] }),
  "filete con grosor": bloque("filete", { tipo: "doble", grosor: 12 }),
  "texto completo": bloque("texto", { columnas: 3, capital: true }),
  "lista con objetos": bloque("lista", { puntos: ["a", { texto: 3, marca: "equis" }, { texto: "c", marcada: true, marca: "" }], forma: "casillas", marca: "check" }),
  "lista con cierre": bloque("lista", { forma: "romanos", cierre: "parentesis" }),
  "lista con vacíos": bloque("lista", { puntos: [null, { texto: "a", marcada: null }], cierre: "", marca: null }),
  "cita completa": suelto("cita", {
    datos: { texto: "T", autor: "A", forma: "globo", comillas: false, imagen: "img/a.svg", alternativo: "R" }, estilo: { fondo: "secundario", cursiva: false },
  }),
  "cita con vacíos": bloque("cita", { forma: "", comillas: null, imagen: "", alternativo: null }),
  "cita con forma en un artículo": bloque("articulo", { cita: { texto: "T", forma: "color", despuesDe: 1 } }),
  "cifra completa": suelto("cifra", {
    datos: { valor: 9, segundo: 10, entre: "de", forma: "proporcion", variacion: "+2", margen: "1" }, estilo: { colorVariacion: "principal" },
  }),
  "secretos": suelto("tabla", { estilo: { secreto: "hueco" } }),
  "recuadro completo": suelto("recuadro", {
    datos: { ...DATOS.recuadro, forma: "circular", marco: false }, estilo: { colorBorde: "principal", grosor: 12, fondo: "tinta" },
  }),
  "recuadro con sombra de color": suelto("recuadro", { datos: { ...DATOS.recuadro, forma: "sombra" }, estilo: { colorSombra: "#b42318" } }),
  "recuadro con vacíos": suelto("recuadro", { datos: { ...DATOS.recuadro, forma: "" }, estilo: { colorBorde: "", grosor: null } }),
  "destacado completo": suelto("destacado", { datos: { texto: "T", icono: "atomo" }, estilo: { fondo: "tinta", colorIcono: "papel", secreto: "hueco" } }),
  "plegable completo": bloque("plegable", { contenido: [{ titulo: "T", texto: "T", abierto: true }, { titulo: 3, texto: 4, abierto: null }] }),
  "definición completa": suelto("definicion", { datos: { termino: "T", detalle: "D", texto: "T" }, estilo: { fondo: "tinta", colorBorde: "#b42318", grosor: 3 } }),
  "tabla con todos sus ajustes": suelto("tabla", {
    datos: { ...DATOS.tabla, cabeceras: "columna" },
    estilo: {
      resaltarFila: true, lineasFilas: false, lineasColumnas: true, borde: true, colorCabecera: "principal", colorColumna: "", filasAlternas: null, fondo: "tinta",
    },
  }),
  "tabla sin cabeceras": bloque("tabla", { cabeceras: "ninguna" }),
  "lista de números": bloque("lista", { puntos: [1984, "", null], forma: "casillas" }),
  "cifra que es un número": bloque("cifra", { valor: 0, texto: "" }),
  "imagen https": bloque("foto", { imagen: "https://ejemplo.es/a.jpg?x=1" }),
  "imagen relativa": bloque("foto", { imagen: "fotos/mi foto.svg" }),
  "imagen incrustada": bloque("foto", { imagen: "data:image/png;base64,iVBORw0KGgo=" }),
};

const INVALIDAS = {
  "secciones sin plantilla": { version: 1, secciones: [] },
  "secciones en clasica": base({ secciones: [] }),
  "colores en clasica": base({ colores: {} }),
  "estilo de bloque en clasica": bloque("breve", {}, { estilo: {} }),
  "bloques en secciones": conSecciones([], { bloques: [] }),
  "distribución en secciones": conSecciones([], { distribucion: "tres" }),
  "aviso en la cabecera de secciones": conCabecera({ aviso: "A" }),
  "zona en una sección": suelto("breve", { zona: "principal" }),
  "sin secciones": { version: 1, plantilla: "secciones" },
  "secciones que no es lista": conSecciones({}),
  "sección que no es objeto": conSecciones(["a"]),
  "sección sin id": conSecciones([seccion({ id: "" })]),
  "sin columnas": conSecciones([seccion({ columnas: [], contenido: [] })]),
  "cinco columnas": conSecciones([seccion({ columnas: [2, 2, 2, 2, 4], contenido: [[], [], [], [], []] })]),
  "columna de ancho cero": conSecciones([seccion({ columnas: [12, 0], contenido: [[], []] })]),
  "columnas entre comillas": conSecciones([seccion({ columnas: ["12"] })]),
  "menos contenido que columnas": conSecciones([seccion({ columnas: [6, 6] })]),
  "más contenido que columnas": conSecciones([seccion({ contenido: [[], []] })]),
  "contenido sin listas": conSecciones([seccion({ contenido: [{ id: "a", tipo: "filete" }] })]),
  "más fondos que columnas": conSecciones([seccion({ fondosColumnas: ["papel", "tinta"] })]),
  "espacio desconocido": conSecciones([seccion({ espacio: "enorme" })]),
  "nombre de color de CSS": conSecciones([seccion({ fondo: "red" })]),
  "color rgb": conSecciones([seccion({ fondo: "rgb(0,0,0)" })]),
  "color corto": conSecciones([seccion({ fondo: "#fff" })]),
  "color con otra regla": conSecciones([seccion({ fondo: "#ffffff;background:url(//x)" })]),
  "color con salto de línea": conSecciones([seccion({ fondo: "#ffffff\n" })]),
  "color de la edición con nombre": conSecciones([], { colores: { papel: "tinta" } }),
  "fuente desconocida": conSecciones([], { fuentes: { titulos: "Arial" } }),
  "fuente heredada": conSecciones([], { fuentes: { titulos: "constructor" } }),
  "fondo en una foto": suelto("foto", { estilo: { fondo: "principal" } }),
  "color del icono en un titular": suelto("titular", { estilo: { colorIcono: "principal" } }),
  "forma de titular desconocida": bloque("titular", { titulo: "T", forma: "subrayado" }),
  "número escrito a mano": bloque("titular", { titulo: "T", forma: "numerado", numero: "1" }),
  "forma de filete desconocida": bloque("filete", { forma: "curva" }),
  "forma nueva en tipo": bloque("filete", { tipo: "onda" }),
  "icono desconocido": bloque("filete", { forma: "icono", icono: "cohete" }),
  "línea de filete desconocida": bloque("filete", { forma: "icono", linea: "fina" }),
  "tamaño de más": suelto("titular", { estilo: { tamano: 121 } }),
  "tamaño entre comillas": suelto("titular", { estilo: { tamano: "20" } }),
  "negrita entre comillas": suelto("titular", { estilo: { negrita: "true" } }),
  "alineación desconocida": suelto("titular", { estilo: { alineacion: "center" } }),
  "línea de más en la cabecera": conCabecera({ aspecto: { linea: 13 } }),
  "logotipo svg incrustado": conCabecera({ logos: [{ imagen: "data:image/svg+xml;base64,PHN2Zz4=" }] }),
  "cabecera de secciones sin nombre": conSecciones([], { cabecera: { autor: "A" } }),
  "pie sin texto": conSecciones([], { pie: { alineacion: "centro" } }),
  "nombre invisible": base({ cabecera: { nombre: "\u200b\u2060" } }),
  "párrafos invisibles": bloque("articulo", { parrafos: ["\u200b"] }),
  "no es un objeto": [],
  "nula": null,
  "vacía": {},
  "versión desconocida": base({ version: 2 }),
  "campo raíz desconocido": base({ autor: "A" }),
  "distribución desconocida": base({ distribucion: "cuatro" }),
  "plantilla desconocida": base({ plantilla: "moderna" }),
  "color desconocido": base({ estilo: { color: "rosa" } }),
  "estilo que no es objeto": base({ estilo: "azul" }),
  "título de zona desconocida": base({ titulosZona: { lateral: "T" } }),
  "sin nombre": base({ cabecera: {} }),
  "nombre en blanco": base({ cabecera: { nombre: "  " } }),
  "fecha imposible": base({ cabecera: { nombre: "N", fecha: "2026-02-30" } }),
  "fecha con otro formato": base({ cabecera: { nombre: "N", fecha: "26/12/2026" } }),
  "bloques que no es lista": base({ bloques: {} }),
  "bloque que no es objeto": base({ bloques: ["a"] }),
  "bloque sin id": bloque("breve", {}, { id: "" }),
  "tipo desconocido": bloque("breve", {}, { tipo: "noticias" }),
  "zona desconocida": bloque("breve", {}, { zona: "lateral" }),
  "tipo no admitido en la zona": bloque("titular", {}, { zona: "inferior" }),
  "bloque sin datos": base({ bloques: [{ id: "a", tipo: "breve", zona: "principal" }] }),
  "datos que no es objeto": bloque("breve", {}, { datos: "texto" }),
  "campo desconocido": bloque("breve", { cuerpo: "C" }),
  "breve sin texto": bloque("breve", { texto: null }),
  "párrafos sin lista": bloque("articulo", { parrafos: "P" }),
  "párrafos vacíos": bloque("articulo", { parrafos: ["", null] }),
  "párrafo que no es texto": bloque("articulo", { parrafos: ["P", {}] }),
  "nivel entre comillas": bloque("articulo", { nivel: "1" }),
  "columnas de más": bloque("articulo", { columnas: 4 }),
  "capital entre comillas": bloque("articulo", { capital: "true" }),
  "posición de cita imposible": bloque("articulo", { cita: { texto: "C", despuesDe: 0 } }),
  "foto con posición desconocida": bloque("foto", { ancho: 50, posicion: "justificado" }),
  "foto con posición dentro de un artículo": bloque("articulo", { foto: { posicion: "derecha" } }),
  "descripción en lista": bloque("foto", { alternativo: ["A"] }),
  "color de los datos mal escrito": suelto("grafica", { estilo: { colorDatos: "red" } }),
  "color de los datos en otro bloque": suelto("breve", { estilo: { colorDatos: "principal" } }),
  "color de los datos fuera del estilo": suelto("grafica", { datos: { ...DATOS.grafica, colorDatos: "principal" } }),
  "gráfica con fondo": suelto("grafica", { estilo: { fondo: "principal" } }),
  "recuadro con forma desconocida": bloque("recuadro", { forma: "nube" }),
  "borde sin grosor": suelto("recuadro", { estilo: { grosor: 0 } }),
  "sombra en otro bloque": suelto("definicion", { estilo: { colorSombra: "principal" } }),
  "sombra con un color mal escrito": suelto("recuadro", { estilo: { colorSombra: "red" } }),
  "borde en otro bloque": suelto("cita", { estilo: { colorBorde: "principal" } }),
  "destacado sin texto": bloque("destacado", { texto: "" }),
  "destacado con icono desconocido": bloque("destacado", { icono: "nube" }),
  "plegable vacío": bloque("plegable", { contenido: [] }),
  "plegable sin texto": bloque("plegable", { contenido: [{ titulo: "T" }] }),
  "plegable sin título": bloque("plegable", { contenido: [{ texto: "T" }] }),
  "plegable abierto con un texto": bloque("plegable", { contenido: [{ titulo: "T", texto: "T", abierto: "sí" }] }),
  "definición sin término": bloque("definicion", { termino: null }),
  "cabeceras desconocidas": bloque("tabla", { cabeceras: "todas" }),
  "ajuste de tabla con un texto": suelto("tabla", { estilo: { borde: "sí" } }),
  "ajuste de tabla en otro bloque": suelto("lista", { estilo: { filasAlternas: true } }),
  "resaltar en los datos": bloque("tabla", { resaltable: true }),
  "recuadro vacío": bloque("recuadro", { contenido: [] }),
  "recuadro con textos sueltos": bloque("recuadro", { contenido: ["T"] }),
  "recuadro con parte sin texto": bloque("recuadro", { contenido: [{ titulo: "T" }] }),
  "idioma con su nombre": bloque("palabra", { idioma: "francés" }),
  "filete desconocido": bloque("filete", { tipo: "gordo" }),
  "foto demasiado estrecha": bloque("foto", { ancho: 19 }),
  "ancho con unidad": bloque("foto", { ancho: "50%" }),
  "recorte desconocido": bloque("foto", { recorte: "2:1" }),
  "encuadre con un número": bloque("foto", { encuadre: [50] }),
  "encuadre fuera de la foto": bloque("foto", { encuadre: [50, 101] }),
  "encuadre con nombre": bloque("foto", { encuadre: "centro" }),
  "foto rodeada por el centro": bloque("foto", { rodeada: "centro" }),
  "foto rodeada dentro de un artículo": bloque("articulo", { foto: { alternativo: "A", rodeada: "derecha" } }),
  "tabla sin filas": bloque("tabla", { filas: [] }),
  "tabla sin texto": bloque("tabla", { filas: [["", null], []] }),
  "tabla con una fila que no es lista": bloque("tabla", { filas: [["A"], "B"] }),
  "tabla con una celda que es lista": bloque("tabla", { filas: [["A", ["B"]]] }),
  "tabla de veintiuna columnas": bloque("tabla", { filas: [Array(21).fill("A")] }),
  "gráfica sin datos": bloque("grafica", { datos: [] }),
  "gráfica con un dato sin nombre": bloque("grafica", { datos: [{ valor: 1 }] }),
  "gráfica con un dato sin valor": bloque("grafica", { datos: [{ nombre: "N", valor: "" }] }),
  "gráfica circular": bloque("grafica", { forma: "tarta" }),
  ...Object.fromEntries(
    [-1, "-1", "−1", "2 s", "5 %", "1,5,3", "1.00.000", "1e3", "Infinity", "mucho", "9".repeat(16), 1e16, true].map((valor) =>
      [`cantidad ${JSON.stringify(valor)}`, bloque("grafica", { datos: [{ nombre: "N", valor }] })])
  ),
  "fórmula sin piezas": bloque("formula", { piezas: [] }),
  "fórmula en LaTeX": bloque("formula", { piezas: "\\frac{1}{2}" }),
  "pieza que es un texto": conPiezas("x"),
  "pieza sin tipo": conPiezas({ texto: "x" }),
  "pieza desconocida": conPiezas({ pieza: "producto", dentro: X }),
  "pieza con un campo de más": conPiezas({ pieza: "texto", texto: "x", dentro: X }),
  "texto vacío en una pieza": conPiezas({ pieza: "texto", texto: " " }),
  "fracción sin denominador": conPiezas({ pieza: "fraccion", arriba: X }),
  "hueco obligatorio vacío": conPiezas({ pieza: "raiz", dentro: [] }),
  "hueco que es un texto": conPiezas({ pieza: "raiz", dentro: "x" }),
  "error en un hueco": conPiezas({ pieza: "raiz", dentro: [{ pieza: "raiz", dentro: [{ pieza: "x" }] }] }),
  "seis niveles": bloque("formula", { piezas: raices(6) }),
  "matriz sin filas": conPiezas({ pieza: "matriz", filas: [] }),
  "matriz con una fila vacía": conPiezas({ pieza: "matriz", filas: [[X], []] }),
  "matriz con textos sueltos": conPiezas({ pieza: "matriz", filas: [["1", "0"]] }),
  "matriz de veintiuna columnas": conPiezas({ pieza: "matriz", filas: [Array(21).fill(X)] }),
  "código vacío": bloque("codigo", { codigo: " \n " }),
  "nota de código en la línea cero": bloque("codigo", { codigo: "a", notas: [{ linea: 0, texto: "N" }] }),
  "nota de código sin texto": bloque("codigo", { codigo: "a", notas: [{ linea: 1 }] }),
  "tema de código que no existe": suelto("codigo", { estilo: { tema: "azul" } }),
  "tema en otro bloque": suelto("breve", { estilo: { tema: "oscuro" } }),
  "icono de una obra que no existe": bloque("referencias", { lista: [{ titulo: "T", icono: "cohete" }] }),
  "color de icono mal escrito": bloque("referencias", { lista: [{ titulo: "T", icono: "libro", colorIcono: "rojo" }] }),
  "código en lista": bloque("codigo", { codigo: ["a"] }),
  "referencias sin obras": bloque("referencias", { lista: [] }),
  "referencia sin título": bloque("referencias", { lista: [{ autor: "A" }] }),
  ...Object.fromEntries(
    ["javascript:alert(1)", "www.a.es", "//a.es", "https://a.es/con espacio", "ftp://a.es", 5].map((enlace) =>
      [`enlace ${enlace}`, bloque("referencias", { lista: [{ titulo: "T", enlace }] })])
  ),
  "filete sin grosor": bloque("filete", { grosor: 0 }),
  "texto vacío": bloque("texto", { texto: " \n " }),
  "texto en lista": bloque("texto", { texto: ["P"] }),
  "texto en cuatro columnas": bloque("texto", { columnas: 4 }),
  "lista sin puntos": bloque("lista", { puntos: [] }),
  "lista con forma desconocida": bloque("lista", { forma: "griegas" }),
  "lista con cierre desconocido": bloque("lista", { cierre: "coma" }),
  "punto de lista sin texto": bloque("lista", { puntos: ["a", { marca: "check" }] }),
  "punto de lista con un campo de más": bloque("lista", { puntos: [{ texto: "a", icono: "check" }] }),
  "punto de lista con marcada en texto": bloque("lista", { puntos: [{ texto: "a", marcada: "true" }] }),
  "punto de lista que es lista": bloque("lista", { puntos: [["a"]] }),
  "cita con forma desconocida": bloque("cita", { forma: "comillas" }),
  "cita con comillas en texto": bloque("cita", { comillas: "false" }),
  "cita con mala imagen": bloque("cita", { imagen: "javascript:alert(1)" }),
  "cifra con forma desconocida": bloque("cifra", { forma: "entero" }),
  "secreto desconocido": suelto("texto", { estilo: { secreto: "borroso" } }),
  "secreto en un titular": suelto("titular", { estilo: { secreto: "hueco" } }),
  "colorVariacion en una lista": suelto("lista", { estilo: { colorVariacion: "tinta" } }),
  "cifra sin valor": bloque("cifra", { valor: "" }),
  "imagen javascript": bloque("foto", { imagen: "javascript:alert(1)" }),
  "imagen javascript con espacio": bloque("foto", { imagen: " javascript:alert(1)" }),
  "imagen con tabulador": bloque("foto", { imagen: "java\tscript:alert(1)" }),
  "imagen svg incrustada": bloque("foto", { imagen: "data:image/svg+xml;base64,PHN2Zz4=" }),
};

test("hay un ejemplo mínimo de cada tipo de bloque", () => {
  assert.deepEqual(Object.keys(DATOS).sort(), [...TIPOS_BLOQUE].sort(), "Añade el tipo nuevo a DATOS, en este archivo");
});

test("validar y el esquema aceptan las mismas ediciones", () => {
  for (const [nombre, edicion] of Object.entries(VALIDAS)) {
    assert.deepEqual(validar(edicion), [], `validar: ${nombre}`);
    assert.ok(cumple(edicion, esquema), `esquema: ${nombre}`);
  }
});

test("validar y el esquema rechazan las mismas ediciones", () => {
  for (const [nombre, edicion] of Object.entries(INVALIDAS)) {
    assert.notEqual(validar(edicion).length, 0, `validar: ${nombre}`);
    assert.ok(!cumple(edicion, esquema), `esquema: ${nombre}`);
  }
});

test("si validar no encuentra errores, renderizar no muestra avisos", () => {
  for (const [nombre, edicion] of Object.entries(VALIDAS)) {
    assert.doesNotMatch(renderizar(edicion), /rt-aviso|undefined/, nombre);
  }
});

test("cada error dice dónde está, qué pasa y qué se admite", () => {
  const casos = [
    [bloque("breve", {}, { tipo: "noticias" }), /^bloques\[0\]\.tipo: "noticias" no existe\. Usa uno de estos: articulo, titular, /],
    [bloque("breve", { texto: "" }), /^bloques\[0\]\.datos\.texto: falta y es obligatorio\./],
    [bloque("breve", { cuerpo: "C" }), /^bloques\[0\]\.datos\.cuerpo: este campo no existe\. Usa uno de estos: titulo, texto, fuente\./],
    [bloque("articulo", { cita: { texto: "C", despuesDe: "2" } }), /^bloques\[0\]\.datos\.cita\.despuesDe: debe ser un número entero/],
    [base({ cabecera: { nombre: "N", fecha: "hoy" } }), /^cabecera\.fecha: "hoy" no es una fecha válida\. Usa el formato AAAA-MM-DD/],
  ];
  for (const [edicion, esperado] of casos) {
    const errores = validar(edicion);
    assert.equal(errores.length, 1, errores.join("\n"));
    assert.match(errores[0], esperado);
  }
});

test("una nota no puede señalar una línea que no existe, y el error dice cuántas hay", () => {
  const nota = (codigo, linea) => validar(bloque("codigo", { codigo, notas: [{ linea, texto: "N" }] }));
  assert.deepEqual(nota("\n\na\nb\n\n", 2), []);
  assert.deepEqual(nota("\n\na\nb\n\n", 3), ["bloques[0].datos.notas[0].linea: no hay una línea 3. El código tiene 2 líneas."]);
  assert.deepEqual(nota("a", 2), ["bloques[0].datos.notas[0].linea: no hay una línea 2. El código tiene 1 línea."]);
});

test("los errores de una sección dicen dónde están y qué se esperaba", () => {
  const casos = [
    [base({ secciones: [] }), /^secciones: este campo solo existe en la plantilla "secciones"\. Usa uno de estos: version, plantilla/],
    [conSecciones([], { bloques: [] }), /^bloques: este campo solo existe en la plantilla "clasica"\./],
    [suelto("breve", { zona: "principal" }), /^secciones\[0\]\.contenido\[0\]\[0\]\.zona: este campo solo existe en la plantilla "clasica"\./],
    [{ version: 1, secciones: [] }, /^plantilla: falta\. Una edición con secciones necesita "plantilla": "secciones"\./],
    [conSecciones([seccion({ columnas: [8, 3], contenido: [[], []] })]), /^secciones\[0\]\.columnas: los anchos suman 11\. Usa de 1 a 4 números que sumen 12/],
    [conSecciones([seccion({ columnas: [6, 6] })]), /^secciones\[0\]\.contenido: .* Hay 2 en columnas y 1 en contenido\./],
    [conSecciones([seccion({ fondo: "rojo" })]), /^secciones\[0\]\.fondo: "rojo" no es un color admitido\. Usa principal, secundario, papel, tinta o un código/],
  ];
  for (const [edicion, esperado] of casos) {
    const errores = validar(edicion);
    assert.equal(errores.length, 1, errores.join("\n"));
    assert.match(errores[0], esperado);
  }
});

test("los id no se repiten entre secciones y bloques, ni entre secciones distintas", () => {
  const con = (id, idBloque) => seccion({ id, contenido: [[{ id: idBloque, tipo: "filete" }]] });
  assert.deepEqual(validar(conSecciones([con("s1", "a"), con("s2", "b")])), []);
  for (const secciones of [[con("s1", "s1")], [con("s1", "a"), con("s1", "b")], [con("s1", "a"), con("s2", "a")]]) {
    const errores = validar(conSecciones(secciones));
    assert.equal(errores.length, 1);
    assert.match(errores[0], /está repetido\. Cada sección y cada bloque necesitan un id distinto\./);
  }
});

test("validar detecta los id repetidos", () => {
  const { bloques } = bloque("cita");
  assert.deepEqual(validar(base({ bloques: [...bloques, ...bloques] })), [
    'bloques[1].id: "a" está repetido. Cada bloque necesita un id distinto.',
  ]);
});

test("importar lee el JSON con o sin marcas de código y texto alrededor", () => {
  const json = JSON.stringify(demo, null, 2);
  const variantes = [
    json,
    `\uFEFF  ${json}\n`,
    `\`\`\`json\n${json}\n\`\`\``,
    `\`\`\`\n${json}\n\`\`\``,
    `Aquí tienes tu {periódico}:\r\n\r\n\`\`\`json\r\n${json}\r\n\`\`\`\r\n¡Espero que te guste!`,
    `Aquí tienes: ${json} ¡Listo!`,
  ];
  for (const texto of variantes) {
    assert.deepEqual(importar(texto), { edicion: demo, errores: [] });
  }
});

test("importar encuentra el JSON entre otros bloques, llaves y textos", () => {
  const edicion = base({ cabecera: { nombre: 'Llaves } { y "comillas" \\' } });
  const json = JSON.stringify(edicion);
  for (const texto of [
    `${json}\nEspero que te guste :}`,
    `\`\`\`\nUna nota\n\`\`\`\n\`\`\`json\n${json}\n\`\`\``,
    `Tu {periódico}: ${json}`,
  ]) {
    assert.deepEqual(importar(texto), { edicion, errores: [] });
  }
});

test("importar avisa si el JSON está cortado o repetido", () => {
  const json = JSON.stringify(demo, null, 2);
  for (const parte of [0.3, 0.6, 0.99]) {
    const { edicion, errores } = importar("```json\n" + json.slice(0, json.length * parte));
    assert.equal(edicion, null);
    assert.match(errores[0], /está incompleto/);
  }
  for (const union of ["\n", "\n```\nVersión 2:\n```json\n"]) {
    const { edicion, errores } = importar(json + union + json);
    assert.equal(edicion, null);
    assert.match(errores[0], /más de una edición/);
  }
});

test("importar devuelve la edición aunque tenga errores, para poder dibujarla", () => {
  const { edicion, errores } = importar('{"version": 1, "cabecera": {"nombre": "N"}}');
  assert.equal(edicion.cabecera.nombre, "N");
  assert.deepEqual(errores, ["bloques: falta y es obligatorio."]);
});

test("importar explica por qué no puede leer el texto", () => {
  for (const texto of ["", "   ", undefined, 5]) {
    assert.match(importar(texto).errores[0], /El texto está vacío/);
  }
  for (const texto of ["hola", "{version: 1}", '{"version": 1,}', "{", "}{"]) {
    const { edicion, errores } = importar(texto);
    assert.equal(edicion, null);
    assert.match(errores[0], /no es un JSON válido/);
  }
  assert.equal(importar("[1]").edicion, null);
});

test("importar nunca ejecuta el texto", () => {
  globalThis.ejecutado = false;
  importar("{ globalThis.ejecutado = true }");
  importar('{"version": (globalThis.ejecutado = true)}');
  assert.equal(globalThis.ejecutado, false);
  delete globalThis.ejecutado;
  importar('{"__proto__": {"contaminado": true}}');
  assert.equal({}.contaminado, undefined);
});

test("el ejemplo de una lista de objetos enseña un campo que existe", () => {
  const error = (tipo, datos) => validar({ version: 1, cabecera: { nombre: "P" }, bloques: [{ id: "b", tipo, zona: "principal", datos }] })[0];
  assert.match(error("referencias", { lista: "x" }), /\[\{ "titulo": "…" \}\]/);
  assert.match(error("grafica", { datos: "x" }), /\[\{ "nombre": "…" \}\]/);
});

test("un icono que no es un texto da un error y no impide dibujar la página", () => {
  const edicion = {
    version: 1, plantilla: "secciones", cabecera: { nombre: "P" },
    secciones: [{ id: "s", columnas: [12], contenido: [[{ id: "e", tipo: "destacado", datos: { texto: "Hola", icono: { toString: null } } }]] }],
  };
  assert.equal(validar(edicion).length, 1);
  assert.match(renderizar(edicion), /rt-aviso/);
});
