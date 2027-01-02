// Las piezas de un bloque que tienen que distinguirse y lo que contrastan con lo que tienen al lado, por dentro y por fuera.
// No sabe de dónde salen los estilos: sirve igual en un navegador que con hoja.js.

/** Convierte un color de CSS en [r, g, b, opacidad], de 0 a 255 y de 0 a 1. actual es el color del texto. */
export function leerColor(texto, actual) {
  const clave = /currentcolor/i.test(texto) ? `${texto}|${actual}` : texto;
  if (!leidos.has(clave)) leidos.set(clave, interpretar(texto, actual));
  return leidos.get(clave);
}

const leidos = new Map();

function interpretar(texto, actual) {
  const valor = texto.trim();
  if (/^currentcolor$/i.test(valor)) return leerColor(actual, "#000000");
  if (valor === "transparent" || valor === "none") return [0, 0, 0, 0];
  if (valor === "white") return [255, 255, 255, 1];
  const codigo = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(valor);
  if (codigo) return [...[0, 2, 4].map((i) => parseInt(codigo[1].slice(i, i + 2), 16)), codigo[2] ? parseInt(codigo[2], 16) / 255 : 1];
  const funcion = /^(rgba?|color)\((.*)\)$/.exec(valor);
  if (funcion) {
    const numeros = funcion[2].replace("srgb", "").split(/[\s,/]+/).filter(Boolean).map(Number);
    const escala = funcion[1] === "color" ? 255 : 1;
    return [...numeros.slice(0, 3).map((uno) => uno * escala), numeros[3] ?? 1];
  }
  const mezcla = /^color-mix\(in srgb, (.*)\)$/.exec(valor);
  if (mezcla) {
    const partes = separar(mezcla[1]).map((parte) => {
      const [, antes, despues] = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(parte);
      return { color: leerColor(antes, actual), parte: despues === undefined ? null : Number(despues) / 100 };
    });
    const segunda = partes[1].parte ?? 1 - (partes[0].parte ?? 0.5);
    const primera = partes[0].parte ?? 1 - segunda;
    const [uno, otro] = partes.map(({ color }) => color);
    const opacidad = uno[3] * primera + otro[3] * segunda;
    return [...[0, 1, 2].map((i) => (opacidad === 0 ? 0 : (uno[i] * uno[3] * primera + otro[i] * otro[3] * segunda) / opacidad)), opacidad];
  }
  throw new Error(`piezas.js no entiende el color "${texto}"`);
}

/** Parte por las comas de fuera de los paréntesis. */
function separar(texto) {
  const partes = [""];
  let hondo = 0;
  for (const letra of texto) {
    hondo += letra === "(" ? 1 : letra === ")" ? -1 : 0;
    if (letra === "," && hondo === 0) partes.push("");
    else partes[partes.length - 1] += letra;
  }
  return partes.map((parte) => parte.trim());
}

/** Un color con transparencia, puesto encima de otro opaco. */
const sobre = (color, detras) => [0, 1, 2].map((i) => color[i] * color[3] + detras[i] * (1 - color[3])).concat(1);

const aLineal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

const luminancia = (color) =>
  color.slice(0, 3).map((c) => aLineal(c / 255)).reduce((suma, c, i) => suma + c * [0.2126, 0.7152, 0.0722][i], 0);

export function contrasteDe(uno, otro) {
  const [clara, oscura] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
  return (clara + 0.05) / (oscura + 0.05);
}

/** Coordenadas de un color en OKLab, donde la distancia se parece a la diferencia que ve una persona. */
function enOklab(color) {
  const [r, g, b] = color.slice(0, 3).map((c) => aLineal(c / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Una mancha amarilla sobre gris se ve aunque las dos den la misma luz: por debajo de esto ya no. Se eligió mirando láminas. */
const MINIMO_DE_TONO = 0.018;
const cambiaDeTono = (uno, otro) => Math.hypot(...enOklab(uno).map((valor, i) => valor - enOklab(otro)[i])) >= MINIMO_DE_TONO;

/** Lo que tiene que contrastar cada clase de pieza. */
export const MINIMOS = {
  texto: 4.5,
  icono: 3,
  dato: 3,
  linea: 1.5,
  // Adornos que acompañan a algo que ya se ve: los renglones del cuaderno, el pliegue o los hilos entre filas.
  suave: 1.2,
  sombra: 1.5,
  // Una mancha de color sin línea, como una banda o un parche: si no se nota, la forma desaparece.
  relleno: 1.15,
};

const COLORES_DE_UN_DEGRADADO = /(?:color-mix\((?:[^()]|\([^()]*\))*\)|rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{6,8}|currentcolor|transparent)/gi;

/** Clases de los elementos con un trato propio. */
const SUAVES = ["rt-codigo-en-linea", "rt-codigo__marco", "rt-codigo__franja", "rt-codigo__explicacion", "rt-foto__hueco"];
const SIN_MIRAR = [
  // Las sombras que avisan de que algo sigue a un lado solo salen al desplazarlo.
  ["rt-caja", ""], ["rt-caja", "::before"], ["rt-caja", "::after"],
  // Las colas de un globo son del color de su relleno o de su borde, que ya se miran.
  ["rt-cita__globo", "::before"], ["rt-cita__globo", "::after"],
];
const DIBUJOS = ["path", "line", "rect", "circle", "ellipse", "polyline", "polygon"];

/**
 * Recorre un bloque y devuelve sus piezas: { clase, pieza, color, junto, contraste, minimo }.
 *
 * @param {object} raiz nodo del bloque
 * @param {number[]} fuera color que hay detrás
 * @param {object} leer cómo se mira un nodo: estilo(nodo, pseudo), hijos(nodo), texto(nodo), clases(nodo), etiqueta(nodo)
 *   y marcado(nodo)
 */
export function piezasDe(raiz, fuera, leer) {
  const piezas = [];
  const anotar = (clase, pieza, color, junto, extra = {}) =>
    piezas.push({ clase, pieza, color: color.slice(0, 3).map(Math.round), junto: junto.slice(0, 3).map(Math.round), contraste: contrasteDe(color, junto), minimo: MINIMOS[clase], ...extra });

  const visitar = (nodo, pseudo, detras, heredado) => {
    const estilo = leer.estilo(nodo, pseudo);
    const clases = leer.clases(nodo);
    const nombre = (clases.at(-1) ?? leer.etiqueta(nodo)) + pseudo;
    if (pseudo && (estilo.content === "none" || estilo.content === "normal")) return;
    if (estilo.display === "none") return;
    const propia = (color) => leerColor(color, estilo.color);
    const oculto = estilo.visibility === "hidden" || Number(estilo.opacity) === 0;
    const mirar = !oculto && !SIN_MIRAR.some(([clase, cual]) => clases.includes(clase) && cual === pseudo);
    // Lo que hay justo detrás del texto: el fondo y, con un rotulador, también su franja.
    const [base] = detras;
    const fondo = propia(estilo["background-color"]);
    const dentro = fondo[3] > 0 && !oculto ? [sobre(fondo, base)] : [...detras];
    let marcada = false;

    const degradado = estilo["background-image"];
    if (mirar && degradado !== "none") {
      const colores = [...degradado.matchAll(COLORES_DE_UN_DEGRADADO)].map(([uno]) => propia(uno)).filter((uno) => uno[3] > 0);
      const iguales = colores.every((uno) => uno.join() === colores[0].join());
      if (clases.some((clase) => /titular__texto/.test(clase)) || leer.etiqueta(nodo) === "strong") {
        if (colores.length > 0) {
          dentro.push(sobre(colores[0], dentro[0]));
          anotar("suave", `${nombre} rotulador`, dentro.at(-1), dentro[0]);
        }
      } else if (!clases.includes("rt-codigo__marco") && leer.etiqueta(nodo) !== "code") {
        const vistos = new Set();
        for (const uno of colores) {
          if (vistos.has(uno.join())) continue;
          vistos.add(uno.join());
          anotar(iguales && !clases.includes("rt-recuadro--cuaderno") ? "linea" : "suave", `${nombre} raya ${vistos.size}`, sobre(uno, dentro[0]), dentro[0]);
        }
      }
    }

    const relleno = contrasteDe(dentro[0], base);
    const claseLinea = clases.some((clase) => SUAVES.includes(clase)) ? "suave" : "linea";
    const lineas = [];
    for (const parte of ["border-top", "border-right", "border-bottom", "border-left", "outline"]) {
      const color = propia(estilo[`${parte}-color`]);
      if (["none", "hidden"].includes(estilo[`${parte}-style`]) || /^0(px)?$/.test(estilo[`${parte}-width`]) || color[3] === 0 || !mirar) continue;
      // Si el relleno ya marca la forma, la línea puede confundirse con un lado. Si no, los dos lados son casi iguales.
      const lados = [dentro[0], base].map((lado) => ({ lado, color: sobre(color, lado) })).sort((a, b) => contrasteDe(a.color, a.lado) - contrasteDe(b.color, b.lado));
      const hilo = claseLinea === "suave" || clases.includes("rt-recuadro--cuaderno") ? "suave" : claseLinea;
      lineas.push({ clase: hilo, ...lados[0] });
    }
    if (lineas.length > 0) {
      const [peor] = lineas.sort((a, b) => contrasteDe(a.color, a.lado) - contrasteDe(b.color, b.lado));
      marcada = contrasteDe(peor.color, peor.lado) >= MINIMOS[peor.clase];
      anotar(peor.clase, `${nombre} línea`, peor.color, peor.lado, { relleno: relleno >= MINIMOS.relleno });
    }

    if (mirar && estilo["box-shadow"] !== "none") {
      const capas = separar(estilo["box-shadow"]).map((capa) => propia(capa.match(COLORES_DE_UN_DEGRADADO)?.[0] ?? "transparent"));
      const sombra = capas.at(-1);
      const separada = capas.slice(0, -1).some((capa) => capa[3] > 0) || lineas.length > 0;
      anotar("sombra", `${nombre} sombra por fuera`, sobre(sombra, base), base);
      if (!separada) anotar("sombra", `${nombre} sombra junto al recuadro`, sobre(sombra, base), dentro[0]);
    }

    if (mirar && fondo[3] > 0) {
      const color = dentro[0];
      const esDato = clases.includes("rt-grafica__marca");
      const esLinea = pseudo && /titular|filete/.test(nombre);
      const clase = esDato ? "dato" : esLinea ? "linea" : clases.includes("rt-casilla__cuadro") && pseudo ? "icono" : "relleno";
      // Un fondo igual al de detrás sin forma propia no es una mancha: es el papel, que se repite para tapar.
      const conForma = esDato || pseudo || clases.some((uno) => FORMAS_LLENAS.includes(uno)) || (clases.includes("rt-recuadro__disco") && clases.length > 0);
      const visible = pseudo !== "::before" || !clases.includes("rt-casilla__cuadro") || leer.marcado(nodo);
      if (conForma && visible) anotar(clase, `${nombre} mancha`, color, base, { linea: marcada });
    }

    const tinta = propia(estilo.color);
    if (!oculto) {
      const escrito = pseudo ? estilo.content.replace(/["']/g, "").trim() : leer.texto(nodo);
      if (/[^\s•·]/.test(escrito)) for (const lado of dentro) anotar("texto", `${nombre} texto`, sobre(tinta, lado), lado);
    }
    if (!pseudo && DIBUJOS.includes(leer.etiqueta(nodo)) && mirar) {
      const [trazo, interior] = [propia(estilo.stroke), propia(estilo.fill)];
      const color = trazo[3] > 0 ? trazo : interior;
      const clase = heredado.filete ? "linea" : "icono";
      // Las tijeras van sobre la línea: la mitad cae dentro y la mitad, fuera.
      if (color[3] > 0) for (const lado of heredado.tijeras ?? [dentro[0]]) anotar(heredado.tijeras ? "linea" : clase, `${heredado.nombre ?? nombre} dibujo`, sobre(color, lado), lado);
    }
    if (pseudo) return;

    const siguiente = {
      filete: heredado.filete || clases.some((clase) => clase === "rt-filete__trazo" || clase === "rt-filete__adorno"),
      tijeras: clases.includes("rt-icono") && heredado.recortable ? heredado.recortable : heredado.tijeras,
      recortable: clases.includes("rt-recuadro--recortable") ? [dentro[0], base] : null,
      nombre: clases.some((clase) => clase === "rt-icono" || clase === "rt-cita__comillas") ? `${heredado.ultimo ?? ""} ${nombre}`.trim() : heredado.nombre,
      ultimo: nombre,
    };
    for (const cual of ["::before", "::after"]) visitar(nodo, cual, dentro, siguiente);
    for (const hijo of leer.hijos(nodo)) visitar(hijo, "", dentro, siguiente);
  };
  visitar(raiz, "", [fuera], {});
  return piezas;
}

/** Elementos cuyo relleno es su forma. */
const FORMAS_LLENAS = ["rt-destacado", "rt-recuadro--doblada", "rt-cita__globo", "rt-cita--color", "rt-secreto__tapa", "rt-codigo__marco"];

/**
 * Las piezas que no se distinguen. Una línea que no se ve no es un fallo si el relleno ya marca la forma, ni un relleno si
 * lo marca su línea.
 */
export const fallosDe = (piezas) =>
  piezas.filter(
    ({ clase, pieza, color, junto, contraste, minimo, relleno, linea }) =>
      contraste < minimo - 0.005 &&
      !(relleno && ["linea", "suave"].includes(clase)) &&
      !linea &&
      !((clase === "relleno" || pieza.endsWith("rotulador")) && cambiaDeTono(color, junto))
  );
