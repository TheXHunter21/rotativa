// renderizar: convierte una edición completa en HTML.

import * as componentes from "./componentes.js";
import { ErrorRotativa, esObjeto, escapar, falta, mostrar } from "./datos.js";
import { ESTILOS, TEMAS, TIPOS_BLOQUE } from "./formato.js";
import { clasica, ficha as fichaClasica } from "./plantillas/clasica.js";

const PLANTILLAS = { clasica: { montar: clasica, ficha: fichaClasica } };

/** Fichas de las plantillas disponibles, con sus distribuciones y zonas. */
export const fichas = Object.values(PLANTILLAS).map(({ ficha }) => ficha);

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

function dibujarBloque(bloque, aspecto, separado) {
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
  const conId = !falta(bloque.id) && esTexto(bloque.id);
  const id = conId ? ` data-rt-bloque="${escapar(String(bloque.id))}"` : "";
  return `<div class="rt-bloque${separado ? " rt-bloque--separado" : ""}"${id}>${html}</div>`;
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
  const { montar, ficha } = PLANTILLAS[conocida(edicion.plantilla, Object.keys(PLANTILLAS))];
  const estilo = esObjeto(edicion.estilo) ? edicion.estilo : {};
  const atributos = Object.entries(ESTILOS)
    .map(([nombre, opciones]) => ` data-rt-${nombre}="${conocida(estilo[nombre], opciones)}"`)
    .join("");

  const cuerpo = montar(
    {
      distribucion: conocida(edicion.distribucion, ficha.distribuciones),
      titulosZona: esObjeto(edicion.titulosZona) ? edicion.titulosZona : {},
      bloques: Array.isArray(edicion.bloques) ? edicion.bloques.filter(esObjeto) : [],
    },
    {
      cabecera: () => intentar(() => componentes.cabecera(edicion.cabecera ?? {})),
      bloque: dibujarBloque,
      texto: (valor) => (!falta(valor) && esTexto(valor) ? escapar(String(valor).trim()) : ""),
    }
  );
  return `<div class="rt-pagina" lang="es" data-rt-tema="${conocida(edicion.tema, TEMAS)}"${atributos}>${cuerpo}</div>`;
}
