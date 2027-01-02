// renderizar: convierte una edición completa en HTML.

import { leerPaleta, resolverColor } from "./colores.js";
import * as componentes from "./componentes.js";
import { ErrorRotativa, esObjeto, esTexto, escapar, escribirEstilo, falta, mostrar } from "./datos.js";
import { ajustesDeTabla, aspectoDeCirculo, temaDeCodigo, variablesBloque, variablesCabecera, variablesColor, variablesPagina } from "./estilo.js";
import { CON_MARCAS, ESTILOS, plantillaDe, SECRETOS, TEMAS, TIPOS_BLOQUE } from "./formato.js";
import { clasica, ficha as fichaClasica } from "./plantillas/clasica.js";
import { ficha as fichaSecciones, secciones } from "./plantillas/secciones.js";

const PLANTILLAS = {
  clasica: { dibujar: dibujarClasica, ficha: fichaClasica },
  secciones: { dibujar: dibujarSecciones, ficha: fichaSecciones },
};

/** Fichas de las plantillas disponibles, con sus distribuciones y zonas. */
export const fichas = Object.values(PLANTILLAS).map(({ ficha }) => ficha);

const conocida = (valor, opciones) => (opciones.includes(valor) ? valor : opciones[0]);

/**
 * Ejecuta un componente. Si sus datos están mal escritos, devuelve un aviso en su lugar,
 * para que un bloque a medio rellenar no impida ver el resto de la página.
 */
function intentar(dibujar) {
  try {
    return dibujar();
  } catch (error) {
    if (!(error instanceof ErrorRotativa)) throw error;
    return `<p class="rt-aviso">${escapar(error.message)}</p>`;
  }
}

/** Atributo data- con el id de un bloque o de una sección, para saber qué se ha pulsado. */
const marcar = (atributo, id) => (!falta(id) && esTexto(id) ? ` ${atributo}="${escapar(String(id))}"` : "");

/**
 * Lleva la cuenta de los titulares numerados de una edición. Un componente es puro y no conoce a los demás, así
 * que el número lo calcula renderizar() y se lo pasa.
 *
 * Cuenta lo que hay, no lo que falta: el primero es siempre 1 y un salto de nivel no deja ceros. Los niveles
 * 2, 2, 3, 1 dan 1, 2, 2.1 y 3; los niveles 1, 3, 2 dan 1, 1.1 y 1.2.
 *
 * @returns {(nivel: number) => string}
 */
function crearNumeracion() {
  const abiertos = [];
  return (nivel) => {
    let anterior = 0;
    while (abiertos.length > 0 && abiertos.at(-1).nivel >= nivel) anterior = abiertos.pop().cuenta;
    abiertos.push({ nivel, cuenta: anterior + 1 });
    return abiertos.map(({ cuenta }) => cuenta).join(".");
  };
}

/** Lado de un titular con línea en la plantilla secciones: el de la alineación del bloque. */
const ladoDe = ({ estilo }) => (componentes.LADOS_TITULAR.includes(estilo?.alineacion) ? estilo.alineacion : "izquierda");

/** Lo que el estilo de un código cambia en su HTML. Con un fondo propio, el tema no se usa. */
function aspectoDeCodigo(estilo, paleta) {
  const si = (campo) => (typeof estilo?.[campo] === "boolean" ? { [campo]: estilo[campo] } : {});
  return { tema: temaDeCodigo(estilo, paleta) ?? "", ...si("numeros"), ...si("cabecera") };
}

/** Datos de una bibliografía con el color de cada icono ya convertido en su código: un componente no conoce la paleta. */
function conColores(datos, paleta) {
  if (!Array.isArray(datos?.lista)) return datos;
  const lista = datos.lista.map((obra) => (obra?.colorIcono ? { ...obra, colorIcono: resolverColor(obra.colorIcono, paleta) ?? obra.colorIcono } : obra));
  return { ...datos, lista };
}

/** Clases de un bloque según su estilo: cómo se ven sus secretos y los ajustes de una tabla. */
function clasesDeEstilo(bloque, variables) {
  const { tipo, estilo } = bloque;
  const conSecreto = CON_MARCAS.includes(tipo) && SECRETOS.indexOf(estilo?.secreto) > 0;
  return [...(conSecreto ? [estilo.secreto] : []), ...ajustesDeTabla(bloque, variables)].map((nombre) => ` rt-bloque--${nombre}`).join("");
}

/**
 * @param {(nivel: number) => string} numerar la cuenta de los titulares de esta edición
 * @param {object|null} [variables] las del estilo del bloque, o null en una plantilla que no lo admite
 */
function dibujarBloque(numerar, bloque, aspecto, separado = false, variables = null) {
  const html = intentar(() => {
    if (falta(bloque.tipo)) throw new ErrorRotativa("A este bloque le falta el tipo.");
    if (!TIPOS_BLOQUE.includes(bloque.tipo)) {
      throw new ErrorRotativa(`El tipo de bloque ${mostrar(bloque.tipo)} no existe.`);
    }
    const datos = esObjeto(bloque.datos) ? { ...bloque.datos } : {};
    for (const [campo, valor] of Object.entries(aspecto)) {
      if (falta(datos[campo])) datos[campo] = valor;
    }
    if (bloque.tipo === "titular" && datos.forma === "numerado") {
      const nivel = datos.nivel ?? componentes.NIVELES[0];
      datos.numero = componentes.NIVELES.includes(nivel) ? numerar(nivel) : "";
    }
    return componentes[bloque.tipo](datos);
  });
  const id = marcar("data-rt-bloque", bloque.id);
  const clases = `rt-bloque${separado ? " rt-bloque--separado" : ""}${variables?.papel ? " rt-bloque--fondo" : ""}${variables ? clasesDeEstilo(bloque, variables) : ""}`;
  return `<div class="${clases}"${id}${escribirEstilo(variables ?? {})}>${html}</div>`;
}

function dibujarClasica(edicion) {
  const estilo = esObjeto(edicion.estilo) ? edicion.estilo : {};
  const atributos = Object.entries(ESTILOS)
    .map(([nombre, opciones]) => ` data-rt-${nombre}="${conocida(estilo[nombre], opciones)}"`)
    .join("");
  const cuerpo = clasica(
    {
      distribucion: conocida(edicion.distribucion, fichaClasica.distribuciones),
      titulosZona: esObjeto(edicion.titulosZona) ? edicion.titulosZona : {},
      bloques: Array.isArray(edicion.bloques) ? edicion.bloques.filter(esObjeto) : [],
    },
    {
      cabecera: () => intentar(() => componentes.cabecera(edicion.cabecera ?? {})),
      bloque: dibujarBloque.bind(null, crearNumeracion()),
      texto: (valor) => (!falta(valor) && esTexto(valor) ? escapar(String(valor).trim()) : ""),
    }
  );
  return { atributos, cuerpo };
}

function dibujarSecciones(edicion) {
  const paleta = leerPaleta(edicion.colores);
  const numerar = crearNumeracion();

  /** Cabecera y pie: opcionales, y con una caja que lleva sus colores. */
  const parte = (nombre, datos, dibujar, variables) =>
    falta(datos)
      ? ""
      : `<div class="rt-parte rt-parte--${nombre}" data-rt-parte="${nombre}"${escribirEstilo(variables)}>` +
        `${intentar(() => dibujar(datos))}</div>`;

  const { cabecera, pie } = edicion;
  const cuerpo = secciones(
    { secciones: Array.isArray(edicion.secciones) ? edicion.secciones.filter(esObjeto) : [] },
    {
      cabecera: () => parte("cabecera", cabecera, componentes.encabezado, variablesCabecera(cabecera?.aspecto, paleta)),
      pie: () => parte("pie", pie, componentes.pie, esObjeto(pie) ? variablesColor(pie, paleta) : {}),
      seccion: ({ id, fondo }, anchos) =>
        marcar("data-rt-seccion", id) +
        escribirEstilo({
          columnas: anchos.map((ancho) => `minmax(0,${ancho}fr)`).join(" "),
          ...variablesColor({ fondo }, paleta),
        }),
      fondo: (color) => escribirEstilo(variablesColor({ fondo: color }, paleta)),
      bloque: (bloque, aspecto, fondos) => {
        const detras = fondos.map((color) => resolverColor(color, paleta)).find(Boolean) ?? paleta.papel;
        const segunEstilo = {
          ...(bloque.tipo === "titular" ? { lado: ladoDe(bloque) } : {}),
          ...(bloque.tipo === "tabla" && bloque.estilo?.resaltarFila === true ? { resaltable: true } : {}),
          ...(bloque.tipo === "recuadro" ? { aspecto: aspectoDeCirculo(bloque, edicion.fuentes) } : {}),
          ...(bloque.tipo === "codigo" ? aspectoDeCodigo(bloque.estilo, paleta) : {}),
        };
        const pintado = bloque.tipo === "referencias" ? { ...bloque, datos: conColores(bloque.datos, paleta) } : bloque;
        return dibujarBloque(numerar, pintado, { ...aspecto, ...segunEstilo }, false, variablesBloque(bloque, detras, paleta, edicion.fuentes));
      },
    }
  );
  return { atributos: escribirEstilo(variablesPagina(edicion.fuentes, paleta)), cuerpo };
}

/**
 * Dibuja una edición completa. La misma edición produce siempre el mismo HTML.
 *
 * Es tolerante: una opción desconocida usa la de por defecto y un bloque con errores muestra un aviso.
 * Para conocer todos los errores, usa validar().
 *
 * @param {object} edicion
 * @returns {string} HTML para colocar dentro de una página
 */
export function renderizar(edicion) {
  if (!esObjeto(edicion)) {
    throw new ErrorRotativa("renderizar: la edición debe ser un objeto. Si tienes un texto JSON, usa importar().");
  }
  const { atributos, cuerpo } = PLANTILLAS[plantillaDe(edicion)].dibujar(edicion);
  return `<div class="rt-pagina" lang="es" data-rt-tema="${conocida(edicion.tema, TEMAS)}"${atributos}>${cuerpo}</div>`;
}
