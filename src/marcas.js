// Marcas dentro de un texto: **negrita**, *cursiva*, [enlace](https://…), `código` y ||secreto||.
//
// Todas las funciones reciben el texto ya escapado y solo le añaden etiquetas propias, así que las marcas
// no pueden colar HTML. Recorren el texto una vez: uno enorme no bloquea la página.

/** [texto](dirección). La dirección admite un nivel de paréntesis, como en …/Luna_(satélite). */
const ENLACE = /\[([^[\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/;

/** `código`: pegado a lo que encierra y sin letras por fuera, para no confundirlo con un apóstrofo. */
export const CODIGO = /(?<![\p{L}\p{N}`])`(?![\s`])([^`\n]+)(?<!\s)`(?![\p{L}\p{N}`])/u;

const CODIGO_O_ENLACE = new RegExp(`${CODIGO.source}|${ENLACE.source}`, "gu");
const SOLO_CODIGO = new RegExp(CODIGO.source, "gu");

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

/** Signos que cierran o siguen a una palabra, y no deben quedarse solos en el renglón de abajo. */
const SIGNOS_PEGADOS = /^[.,;:!?…)\]»”]+/;

/**
 * Tapa lo que va entre dos barras dobles. Unas abren si por dentro les sigue una letra o un signo y cierran si lo llevan
 * delante. Por fuera no pueden ir pegadas a una letra: "a || b || c" y "a||b||c" no cambian.
 *
 * Es una casilla con su etiqueta, para que responda al ratón, al dedo y al teclado sin JavaScript. Mientras está cerrado,
 * el CSS oculta el texto también a los lectores de pantalla, que solo dicen que ahí hay algo. En papel es
 * un hueco de una pieza, y la coma o el punto que lo siguen van con él.
 */
function ponerSecretos(trozos) {
  const partes = trozos
    .flatMap((trozo) => (typeof trozo === "string" ? trozo.split(/(\|+)/) : [trozo]))
    .filter((parte) => parte !== "");
  const salida = [];
  let abierta = -1;
  const letra = (parte, posicion) => (typeof parte === "string" ? [...parte.slice(posicion < 0 ? -2 : 0)].at(posicion) : parte && "<");
  const dentro = (parte, posicion) => /\S/.test(letra(parte, posicion) ?? "");
  const fuera = (parte, posicion) => !/[\p{L}\p{N}]/u.test(letra(parte, posicion) ?? "");

  partes.forEach((parte, i) => {
    const [antes, despues] = [partes[i - 1], partes[i + 1]];
    if (parte === "||" && abierta !== -1 && dentro(antes, -1) && fuera(despues, 0)) {
      const oculto = ponerEnfasis(salida.splice(abierta).slice(1));
      const signos = typeof despues === "string" ? (despues.match(SIGNOS_PEGADOS)?.[0] ?? "") : "";
      if (signos) partes[i + 1] = despues.slice(signos.length);
      const [abre, cierra] = signos ? ['<span class="rt-secreto-y-signo">', `${signos}</span>`] : ["", ""];
      salida.push({
        html:
          `${abre}<label class="rt-secreto"><input class="rt-secreto__llave" type="checkbox" aria-label="Texto oculto">` +
          `<span class="rt-secreto__tapa"><span class="rt-secreto__texto">${oculto}</span></span></label>${cierra}`,
      });
      abierta = -1;
      return;
    }
    if (parte === "||" && abierta === -1 && dentro(despues, 0) && fuera(antes, -1)) abierta = salida.length;
    salida.push(parte);
  });
  return salida;
}

/** Aparta lo que coincide con una expresión, ya convertido en HTML. Lo que convertir() rechaza se queda como texto. */
function apartar(texto, expresion, convertir) {
  const trozos = [];
  let hasta = 0;
  for (const encontrado of texto.matchAll(expresion)) {
    const html = convertir(encontrado);
    if (html === null) continue;
    trozos.push(texto.slice(hasta, encontrado.index), { html });
    hasta = encontrado.index + encontrado[0].length;
  }
  trozos.push(texto.slice(hasta));
  return trozos;
}

const escribirCodigo = ([, codigo]) => `<code class="rt-codigo-en-linea">${codigo}</code>`;

/**
 * Aplica las marcas a un texto de un solo párrafo, ya escapado. Un salto de línea suelto se conserva.
 * Dentro de un código no hay más marcas, y el rótulo de un enlace no puede llevar un secreto.
 */
export function aplicarMarcas(texto) {
  const trozos = apartar(texto, CODIGO_O_ENLACE, (encontrado) => {
    const [, codigo, rotulo, url] = encontrado;
    if (codigo !== undefined) return escribirCodigo(encontrado);
    if (!esEnlaceAdmitido(url)) return null;
    return `<a class="rt-enlace" href="${url}">${ponerEnfasis(apartar(rotulo, SOLO_CODIGO, escribirCodigo))}</a>`;
  });
  return ponerEnfasis(ponerSecretos(trozos)).replace(/\r?\n/g, "<br>");
}

/** Lo que dice un HTML hecho por aplicarMarcas, sin etiquetas y sin desvelar los secretos. Sigue escapado. */
export function sinMarcas(html) {
  return html
    .replace(/<label[^]*?<\/label>/g, "(texto oculto)")
    .replace(/<br>/g, " ")
    .replace(/<[^>]*>/g, "");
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
