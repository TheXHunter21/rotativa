// Fórmulas: convierte una lista de piezas en MathML, que el navegador dibuja sin nada externo.
//
// Todo lo que sale de un texto pasa por escapar(). Con cada trozo de MathML se calcula su ancho aproximado
// en letras, para ajustar la fórmula al imprimir sin medir la pantalla.

import { ErrorRotativa, elegir, escapar, esObjeto, exigirTexto, falta } from "./datos.js";

/** Huecos de cada pieza, con true en los obligatorios. Menos en texto y matriz, cada hueco es una lista de piezas. */
export const PIEZAS = {
  texto: { texto: true },
  fraccion: { arriba: true, abajo: true },
  raiz: { dentro: true, indice: false },
  sumatorio: { desde: false, hasta: false, dentro: true },
  integral: { desde: false, hasta: false, dentro: true },
  limite: { cuando: true, dentro: false },
  matriz: { filas: true },
};

export const MAX_NIVELES = 5;
export const MAX_COLUMNAS_MATRIZ = 20;

/** Se escriben rectas, como los números. Las demás letras van en cursiva. */
const FUNCIONES = new Set([
  "sen", "sin", "cos", "tan", "tg", "cot", "cotg", "sec", "csc", "cosec", "senh", "sinh", "cosh", "tanh",
  "arcsen", "arcsin", "arccos", "arctan", "arctg", "ln", "log", "exp", "lím", "lim", "máx", "max", "mín", "min",
  "sup", "inf", "det", "mcd", "mcm",
]);

const EQUIVALENTES = { "-": "−", "*": "·", "'": "′", "<=": "≤", ">=": "≥", "!=": "≠", "->": "→" };

const SIGNOS = new Set(["−", "+", "±", "∓"]);
/** Signos delante de los que puede partirse una fórmula ancha al imprimir. */
const CORTES = new Set(["=", "≤", "≥", "≠", "→", "+", "−", "±"]);
const PAREJAS = { "(": ")", "[": "]", "{": "}" };
const CIERRES = new Set(Object.values(PAREJAS));
/** Signos que van pegados a lo que tienen al lado. */
const PEGADOS = new Set(["/", "%", "°", "!", "′", "″", "‴"]);
/** Reducción de letra de los índices y los límites. */
const MENOR = 0.7;

const ESPACIO = '<mspace width="0.25em"/>';

const juntar = (partes) => ({
  html: partes.map(({ html }) => html).join(""),
  ancho: partes.reduce((total, { ancho }) => total + ancho, 0),
});
const agrupar = ({ html, ancho }) => ({ html: `<mrow>${html}</mrow>`, ancho });
const mayor = (...partes) => Math.max(...partes.map((parte) => parte?.ancho ?? 0));

/** Divide un texto en letras, números, funciones, signos y espacios. */
function leerSignos(texto) {
  const signos = [];
  for (const [trozo] of texto.matchAll(/\s+|\d+(?:[.,]\d+)*|\p{L}[\p{L}\p{M}]*|<=|>=|!=|->|[^]\p{M}*/gu)) {
    if (/^\s/.test(trozo)) signos.push({ clase: "espacio" });
    else if (/^\d/.test(trozo)) signos.push({ clase: "numero", texto: trozo });
    else if (FUNCIONES.has(trozo)) signos.push({ clase: "funcion", texto: trozo });
    else if (/^\p{L}/u.test(trozo)) {
      for (const [letra] of trozo.matchAll(/\p{L}\p{M}*/gu)) signos.push({ clase: "letra", texto: letra });
    } else signos.push({ clase: "signo", texto: EQUIVALENTES[trozo] ?? trozo });
  }
  // Anota en cada paréntesis dónde está su pareja, si la tiene.
  const abiertos = [];
  signos.forEach((signo, i) => {
    if (signo.clase !== "signo") return;
    if (Object.hasOwn(PAREJAS, signo.texto)) abiertos.push(i);
    else if (CIERRES.has(signo.texto) && abiertos.length > 0 && PAREJAS[signos[abiertos.at(-1)].texto] === signo.texto) {
      const abre = abiertos.pop();
      signos[abre].pareja = i;
      signo.pareja = abre;
    }
  });
  return signos;
}

function escribirSigno(signo, anterior, siguiente) {
  const { clase } = signo;
  const texto = escapar(signo.texto);
  const ancho = signo.texto.length;
  if (clase === "numero") return { html: `<mn>${texto}</mn>`, ancho };
  if (clase === "funcion") return { html: `<mi>${texto}</mi>`, ancho };
  if (clase === "letra") return { html: `<mi>${texto}</mi>`, ancho };
  if (signo.texto === "∞") return { html: "<mi>∞</mi>", ancho };
  // Con su pareja en el mismo texto, un paréntesis no crece. Si la pareja está en otra pieza, la abraza.
  if (Object.hasOwn(PAREJAS, signo.texto) || CIERRES.has(signo.texto)) {
    const forma = CIERRES.has(signo.texto) ? "postfix" : "prefix";
    return { html: `<mo form="${forma}"${signo.pareja === undefined ? "" : ' stretchy="false"'}>${texto}</mo>`, ancho };
  }
  if (PEGADOS.has(signo.texto) || (signo.texto === "|" && !(anterior?.clase === "espacio" && siguiente?.clase === "espacio"))) {
    return { html: `<mo lspace="0" rspace="0" stretchy="false">${texto}</mo>`, ancho: 0.5 };
  }
  return { html: `<mo stretchy="false">${texto}</mo>`, ancho: ancho + 1 };
}

const esValor = (signo) => ["letra", "numero", "funcion"].includes(signo?.clase);

/** Une una base con su subíndice y su exponente. */
function cerrar({ base, abajo, arriba }) {
  if (!abajo && !arriba) return base;
  const etiqueta = abajo && arriba ? "msubsup" : abajo ? "msub" : "msup";
  return {
    html: `<${etiqueta}>${base.html}${abajo?.html ?? ""}${arriba?.html ?? ""}</${etiqueta}>`,
    ancho: base.ancho + MENOR * mayor(abajo, arriba),
  };
}

const escribirTramo = (...tramo) => juntar(leerPartes(...tramo).map(cerrar));

/**
 * Reúne en un grupo lo que hay entre dos paréntesis de piezas distintas. Así crecen solo lo que mide su contenido
 * y un exponente detrás del cierre se aplica a todo.
 */
function agruparParejas(partes) {
  const salida = [];
  const abiertos = [];
  for (const parte of partes) {
    if (parte.abre) abiertos.push(salida.length);
    if (parte.cierra && abiertos.length > 0 && PAREJAS[salida[abiertos.at(-1)].abre] === parte.cierra) {
      const dentro = salida.splice(abiertos.pop());
      const base = agrupar(juntar([...dentro.map(cerrar), parte.base]));
      salida.push({ base, abajo: parte.abajo, arriba: parte.arriba });
    } else salida.push(parte);
  }
  return salida;
}

/**
 * Divide una fórmula ancha en tramos que empiezan por =, + o −, para que al imprimir pueda seguir en otra línea.
 *
 * @param {object[]} piezas
 * @returns {{tramos: string[], ancho: number}} MathML de cada tramo y ancho total
 */
export function escribirTramos(piezas) {
  const tramos = [];
  let ancho = 0;
  for (const parte of partesDe(piezas, "piezas", 1)) {
    const { html, ancho: suyo } = cerrar(parte);
    if (parte.corta && tramos.length > 0) tramos.push("");
    if (tramos.length === 0) tramos.push("");
    // Al principio de un tramo hay que decir que el signo va entre dos cosas, para conservar sus espacios.
    tramos[tramos.length - 1] += parte.corta ? html.replace("<mo ", '<mo form="infix" ') : html;
    ancho += suyo;
  }
  return { tramos, ancho };
}

/** Lee los signos de un tramo. ^ y _ se aplican a lo que tienen justo delante. */
function leerPartes(signos, desde, hasta, nivel) {
  const partes = [];
  let profundidad = 0;

  /** Lo que sigue a ^ o _: un grupo entre paréntesis, un número con signo o un solo carácter. */
  const leerExponente = (i) => {
    const signo = signos[i];
    if (i >= hasta || signo.clase === "espacio") return null;
    if (signo.texto === "(" && signo.pareja > i + 1 && signo.pareja < hasta && nivel < MAX_NIVELES) {
      return { ...agrupar(escribirTramo(signos, i + 1, signo.pareja, nivel + 1)), sigue: signo.pareja + 1 };
    }
    if (SIGNOS.has(signo.texto) && i + 1 < hasta && signos[i + 1].clase === "numero") {
      return { ...agrupar(escribirTramo(signos, i, i + 2, nivel + 1)), sigue: i + 2 };
    }
    return { ...escribirSigno(signo), sigue: i + 1 };
  };

  for (let i = desde; i < hasta; ) {
    const signo = signos[i];
    const [anterior, siguiente] = [i > desde ? signos[i - 1] : undefined, i + 1 < hasta ? signos[i + 1] : undefined];
    if (signo.clase === "espacio") {
      // Entre signos, el navegador ya pone el espacio que toca.
      const separa =
        (esValor(anterior) || CIERRES.has(anterior?.texto) || anterior?.texto === "′") &&
        (esValor(siguiente) || Object.hasOwn(PAREJAS, siguiente?.texto ?? ""));
      if (separa) partes.push({ base: { html: ESPACIO, ancho: 0.5 }, fija: true });
      i += 1;
      continue;
    }
    const sitio = signo.texto === "^" ? "arriba" : signo.texto === "_" ? "abajo" : null;
    const exponente = sitio && anterior?.clase !== "espacio" && partes.length > 0 ? leerExponente(i + 1) : null;
    if (exponente) {
      if (partes.at(-1)[sitio] || partes.at(-1).fija) partes.push({ base: { html: "<mrow></mrow>", ancho: 0 } });
      partes.at(-1)[sitio] = exponente;
      i = exponente.sigue;
      continue;
    }
    const escrito = escribirSigno(signo, anterior, siguiente);
    // Un signo menos al principio o detrás de otro signo es parte del número, no una resta.
    const previo = anterior?.clase === "espacio" ? signos[i - 2] : anterior;
    const esPrefijo =
      SIGNOS.has(signo.texto) && (i === desde || (previo?.clase === "signo" && !CIERRES.has(previo.texto) && !PEGADOS.has(previo.texto)));
    const suelto = signo.clase === "signo" && signo.pareja === undefined;
    partes.push({
      base: esPrefijo ? { ...escrito, html: escrito.html.replace("<mo ", '<mo form="prefix" ') } : escrito,
      abre: suelto && Object.hasOwn(PAREJAS, signo.texto) ? signo.texto : undefined,
      cierra: suelto && CIERRES.has(signo.texto) ? signo.texto : undefined,
      corta: !esPrefijo && profundidad === 0 && CORTES.has(signo.texto),
    });
    if (signo.pareja !== undefined) profundidad += signo.pareja > i ? 1 : -1;
    i += 1;
  }
  return partes;
}

/** Pone los límites encima y debajo, o al lado, de un símbolo. Las etiquetas son para abajo, arriba y los dos. */
function ponerLimites(simbolo, abajo, arriba, [soloAbajo, soloArriba, ambos]) {
  if (!abajo && !arriba) return simbolo;
  const etiqueta = abajo && arriba ? ambos : abajo ? soloAbajo : soloArriba;
  return {
    html: `<${etiqueta}>${simbolo.html}${abajo ? agrupar(abajo).html : ""}${arriba ? agrupar(arriba).html : ""}</${etiqueta}>`,
    // Al lado, los límites suman ancho; encima y debajo solo lo hacen si son más anchos que el símbolo.
    ancho: ambos === "msubsup" ? simbolo.ancho + MENOR * mayor(abajo, arriba) : Math.max(simbolo.ancho, MENOR * mayor(abajo, arriba)),
  };
}

const simbolo = (html, ancho) => ({ html, ancho });

/** Cómo se dibuja cada pieza a partir de sus huecos ya escritos. */
const DIBUJOS = {
  fraccion: ({ arriba, abajo }) => ({
    html: `<mfrac>${agrupar(arriba).html}${agrupar(abajo).html}</mfrac>`,
    ancho: mayor(arriba, abajo) + 0.5,
  }),
  raiz: ({ dentro, indice }) => ({
    html: indice
      ? `<mroot>${agrupar(dentro).html}${agrupar(indice).html}</mroot>`
      : `<msqrt>${dentro.html}</msqrt>`,
    ancho: dentro.ancho + 2 + (indice?.ancho ?? 0) * MENOR,
  }),
  sumatorio: ({ desde, hasta, dentro }) =>
    juntar([ponerLimites(simbolo("<mo>∑</mo>", 2.5), desde, hasta, ["munder", "mover", "munderover"]), dentro]),
  integral: ({ desde, hasta, dentro }) =>
    juntar([ponerLimites(simbolo("<mo>∫</mo>", 2), desde, hasta, ["msub", "msup", "msubsup"]), dentro]),
  limite: ({ cuando, dentro }) =>
    juntar([
      ponerLimites(simbolo("<mi>lím</mi>", 3), cuando, null, ["munder"]),
      { html: ESPACIO, ancho: 0.5 },
      ...(dentro ? [dentro] : []),
    ]),
};

function escribirMatriz(filas, ruta, nivel) {
  const valen =
    Array.isArray(filas) && filas.length > 0 && filas.every((fila) => Array.isArray(fila) && fila.length > 0);
  if (!valen) {
    throw new ErrorRotativa(`formula: ${ruta} debe ser una lista de filas, y cada fila una lista de huecos con sus piezas.`);
  }
  const columnas = filas.reduce((maximo, fila) => Math.max(maximo, fila.length), 0);
  if (columnas > MAX_COLUMNAS_MATRIZ) {
    throw new ErrorRotativa(`formula: ${ruta} admite como mucho ${MAX_COLUMNAS_MATRIZ} columnas.`);
  }
  const huecos = filas.map((fila, i) =>
    Array.from({ length: columnas }, (_, j) =>
      falta(fila[j]) || fila[j].length === 0 ? { html: "", ancho: 0 } : escribirPiezas(fila[j], `${ruta}[${i}][${j}]`, nivel + 1)
    )
  );
  const escritas = huecos.map((fila) => `<mtr>${fila.map(({ html }) => `<mtd>${html}</mtd>`).join("")}</mtr>`);
  const anchos = Array.from({ length: columnas }, (_, j) =>
    huecos.reduce((maximo, fila) => Math.max(maximo, fila[j].ancho), 0) + 1.5
  );
  return {
    html: `<mrow><mo form="prefix">(</mo><mtable>${escritas.join("")}</mtable><mo form="postfix">)</mo></mrow>`,
    ancho: anchos.reduce((total, ancho) => total + ancho, 2),
  };
}

/**
 * Escribe una lista de piezas.
 *
 * @param {object[]} piezas
 * @param {string} ruta dónde están, para los mensajes de error
 * @returns {{html: string, ancho: number}} MathML y ancho aproximado en letras
 */
function escribirPiezas(piezas, ruta, nivel) {
  return juntar(partesDe(piezas, ruta, nivel).map(cerrar));
}

/** Partes de una lista de piezas, con sus paréntesis ya emparejados. */
function partesDe(piezas, ruta, nivel) {
  if (falta(piezas) || (Array.isArray(piezas) && piezas.length === 0)) {
    throw new ErrorRotativa(`formula: falta ${ruta}, que es obligatorio.`);
  }
  if (!Array.isArray(piezas) || !piezas.every(esObjeto)) {
    throw new ErrorRotativa(`formula: ${ruta} debe ser una lista de piezas, por ejemplo [{ pieza: "texto", texto: "x^2" }].`);
  }
  if (nivel > MAX_NIVELES) throw new ErrorRotativa(`formula: ${ruta} pasa de ${MAX_NIVELES} niveles.`);

  return agruparParejas(
    piezas.flatMap((pieza, i) => {
      const aqui = `${ruta}[${i}]`;
      const tipo = elegir("formula", `${aqui}.pieza`, pieza.pieza, Object.keys(PIEZAS));
      if (tipo === undefined) throw new ErrorRotativa(`formula: falta ${aqui}.pieza, que es obligatorio.`);
      if (tipo === "texto") {
        exigirTexto("formula", `${aqui}.texto`, pieza.texto);
        const signos = leerSignos(String(pieza.texto).trim());
        return leerPartes(signos, 0, signos.length, nivel);
      }
      if (tipo === "matriz") return { base: escribirMatriz(pieza.filas, `${aqui}.filas`, nivel) };
      const huecos = Object.fromEntries(
        Object.entries(PIEZAS[tipo])
          .filter(([hueco, obligatorio]) => obligatorio || !(falta(pieza[hueco]) || pieza[hueco].length === 0))
          .map(([hueco]) => [hueco, escribirPiezas(pieza[hueco], `${aqui}.${hueco}`, nivel + 1)])
      );
      return { base: DIBUJOS[tipo](huecos) };
    })
  );
}
