// renderizar: convierte una edición completa en HTML.

import { leerPaleta } from "./colores.js";
import * as componentes from "./componentes.js";
import { ErrorRotativa, esObjeto, escapar, escribirEstilo, falta, mostrar } from "./datos.js";
import { variablesBloque, variablesCabecera, variablesColor, variablesPagina } from "./estilo.js";
import { ESTILOS, TEMAS, TIPOS_BLOQUE } from "./formato.js";
import { clasica, ficha as fichaClasica } from "./plantillas/clasica.js";
import { ficha as fichaSecciones, secciones } from "./plantillas/secciones.js";

const PLANTILLAS = {
  clasica: { dibujar: dibujarClasica, ficha: fichaClasica },
  secciones: { dibujar: dibujarSecciones, ficha: fichaSecciones },
};

/** Fichas de las plantillas disponibles, con sus distribuciones y zonas. */
export const fichas = Object.values(PLANTILLAS).map(({ ficha }) => ficha);

/** Nombre de la plantilla de una edición. Si no se indica o no existe, se deduce de sus campos. */
export function plantillaDe(edicion) {
  if (Object.keys(PLANTILLAS).includes(edicion?.plantilla)) return edicion.plantilla;
  return Array.isArray(edicion?.secciones) && falta(edicion.bloques) ? "secciones" : "clasica";
}

const esTexto = (valor) => typeof valor === "string" || typeof valor === "number";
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

function dibujarBloque(bloque, aspecto, separado = false, variables = {}) {
  const html = intentar(() => {
    if (falta(bloque.tipo)) throw new ErrorRotativa("A este bloque le falta el tipo.");
    if (!TIPOS_BLOQUE.includes(bloque.tipo)) {
      throw new ErrorRotativa(`El tipo de bloque ${mostrar(bloque.tipo)} no existe.`);
    }
    const datos = esObjeto(bloque.datos) ? { ...bloque.datos } : {};
    for (const [campo, valor] of Object.entries(aspecto)) {
      if (falta(datos[campo])) datos[campo] = valor;
    }
    return componentes[bloque.tipo](datos);
  });
  const id = marcar("data-rt-bloque", bloque.id);
  const clases = `rt-bloque${separado ? " rt-bloque--separado" : ""}${variables.papel ? " rt-bloque--fondo" : ""}`;
  return `<div class="${clases}"${id}${escribirEstilo(variables)}>${html}</div>`;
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
      bloque: dibujarBloque,
      texto: (valor) => (!falta(valor) && esTexto(valor) ? escapar(String(valor).trim()) : ""),
    }
  );
  return { atributos, cuerpo };
}

function dibujarSecciones(edicion) {
  const paleta = leerPaleta(edicion.colores);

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
      bloque: (bloque, aspecto) => dibujarBloque(bloque, aspecto, false, variablesBloque(bloque, paleta, edicion.fuentes)),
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
