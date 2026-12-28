// Marcas dentro de un texto: **negrita**, *cursiva* y [enlace](https://…).
//
// Todas las funciones reciben el texto ya escapado y solo le añaden etiquetas propias, así que las marcas
// no pueden colar HTML. Recorren el texto una vez: uno enorme no bloquea la página.

/** [texto](dirección). La dirección admite un nivel de paréntesis, como en …/Luna_(satélite). */
const ENLACE = /\[([^[\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;

/** Protocolos admitidos en un enlace. Sin protocolo no se admite: la página puede estar en cualquier sitio. */
export function esEnlaceAdmitido(url) {
  return /^(https?:\/\/|mailto:)[^\u0000-\u0020]+$/i.test(url);
}

export const AYUDA_ENLACE = "Usa una que empiece por https://, http:// o mailto:.";

const ETIQUETAS = { 1: "em", 2: "strong" };

/**
 * Empareja los asteriscos. Uno abre si le sigue una letra y cierra si la lleva delante: "2 * 3" no cambia.
 * Los que se quedan sin pareja siguen siendo texto.
 *
 * @param {(string|{html: string})[]} trozos texto escapado, o HTML propio que no se vuelve a mirar
 */
function ponerEnfasis(trozos) {
  const partes = trozos.flatMap((trozo) => (typeof trozo === "string" ? trozo.split(/(\*+)/) : [trozo]));
  const salida = [];
  // Marcas abiertas, de fuera adentro. Como mucho una de cada clase.
  const abiertas = [];
  const pegada = (parte, posicion) =>
    parte !== undefined && (typeof parte !== "string" || /\S/.test(parte.at(posicion) ?? ""));

  const visibles = partes.filter((parte) => parte !== "");
  visibles.forEach((parte, i) => {
    if (typeof parte !== "string" || !/^\*+$/.test(parte)) {
      salida.push(typeof parte === "string" ? parte : parte.html);
      return;
    }
    const puedeCerrar = pegada(visibles[i - 1], -1);
    const puedeAbrir = parte.length <= 3 && pegada(visibles[i + 1], 0);
    let quedan = parte.length;
    while (quedan > 0) {
      const buscada = quedan >= 3 ? abiertas.at(-1)?.largo : quedan;
      const cual = puedeCerrar ? abiertas.findIndex(({ largo }) => largo === buscada) : -1;
      if (cual !== -1) {
        // Lo que se abrió dentro y no se ha cerrado se queda como texto.
        const [{ largo, sitio }] = abiertas.splice(cual);
        salida[sitio] = `<${ETIQUETAS[largo]}>`;
        salida.push(`</${ETIQUETAS[largo]}>`);
        quedan -= largo;
        continue;
      }
      const largo = Math.min(quedan, 2);
      if (!puedeAbrir || abiertas.some((abierta) => abierta.largo === largo)) break;
      abiertas.push({ largo, sitio: salida.length });
      salida.push("*".repeat(largo));
      quedan -= largo;
    }
    if (quedan > 0) salida.push("*".repeat(quedan));
  });
  return salida.join("");
}

/** Aplica las marcas a un texto de un solo párrafo, ya escapado. Un salto de línea suelto se conserva. */
export function aplicarMarcas(texto) {
  const trozos = [];
  let hasta = 0;
  for (const enlace of texto.matchAll(ENLACE)) {
    const [entero, rotulo, url] = enlace;
    if (!esEnlaceAdmitido(url)) continue;
    trozos.push(texto.slice(hasta, enlace.index));
    trozos.push({ html: `<a class="rt-enlace" href="${url}">${ponerEnfasis([rotulo])}</a>` });
    hasta = enlace.index + entero.length;
  }
  trozos.push(texto.slice(hasta));
  return ponerEnfasis(trozos).replace(/\r?\n/g, "<br>");
}

/** Separa los párrafos de un texto, que van divididos por una o más líneas en blanco. */
export function separarParrafos(texto) {
  const parrafos = [[]];
  for (const linea of texto.split(/\r?\n/)) {
    if (linea.trim() !== "") parrafos.at(-1).push(linea);
    else if (parrafos.at(-1).length > 0) parrafos.push([]);
  }
  return parrafos.filter((lineas) => lineas.length > 0).map((lineas) => lineas.join("\n"));
}
