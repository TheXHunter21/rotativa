// Lee rotativa.css y el tema, y dice cómo queda cada elemento, sin navegador. Con esto npm test mira los colores de todas
// las variantes en segundos. Solo entiende lo que usa la hoja de la librería: si aparece algo nuevo, lanza un error en vez
// de ignorarlo. "npm run revisar" hace las mismas comprobaciones en navegadores de verdad y avisa si no coinciden.

/** Parte un texto por un separador, sin entrar en paréntesis, corchetes ni comillas. */
function partir(texto, separador) {
  const partes = [];
  let [hondo, desde, comilla] = [0, 0, ""];
  for (let i = 0; i < texto.length; i++) {
    const letra = texto[i];
    if (comilla) {
      if (letra === comilla) comilla = "";
    } else if (letra === '"' || letra === "'") comilla = letra;
    else if ("([".includes(letra)) hondo++;
    else if (")]".includes(letra)) hondo--;
    else if (hondo === 0 && separador.test(letra)) {
      partes.push(texto.slice(desde, i));
      desde = i + 1;
    }
  }
  partes.push(texto.slice(desde));
  return partes.map((parte) => parte.trim()).filter(Boolean);
}

/** Recuerda lo ya calculado para un mismo texto: los mismos valores se repiten en miles de elementos. */
function recordar(funcion) {
  const hechos = new Map();
  return (texto) => {
    if (!hechos.has(texto)) hechos.set(texto, funcion(texto));
    return hechos.get(texto);
  };
}

const COMAS = /,/;
const ESPACIOS = /\s/;

/** Si se cumple la condición de un bloque @media, @supports o @container en una pantalla ancha. */
function seCumple(regla) {
  if (/^@(page|keyframes|bottom-center)/.test(regla)) return false;
  if (regla.startsWith("@supports")) return !/\(-moz-appearance: none\) *$/.test(regla) || /not \(-moz/.test(regla);
  if (regla.startsWith("@container")) return !/width <|max-width/.test(regla);
  const casos = { "@media print": false, "@media screen": true, "@media (min-width: 901px)": true, "@media print, (min-width: 901px)": true,
    "@media not print": true, "@media not print and (max-width: 900px)": false, "@media (prefers-reduced-motion: no-preference)": true,
    "@media (forced-colors: active)": false };
  if (!Object.hasOwn(casos, regla)) throw new Error(`hoja.js no conoce "${regla}"`);
  return casos[regla];
}

/** Reglas de una hoja que valen en pantalla, en orden: [selector, declaraciones]. */
function leerReglas(css) {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const reglas = [];
  const leer = (texto) => {
    let desde = 0;
    for (let i = 0; i < texto.length; i++) {
      if (texto[i] !== "{") continue;
      const cabeza = texto.slice(desde, i).trim().replace(/\s+/g, " ");
      let [hondo, j] = [1, i + 1];
      for (; hondo > 0; j++) hondo += texto[j] === "{" ? 1 : texto[j] === "}" ? -1 : 0;
      const dentro = texto.slice(i + 1, j - 1);
      if (!cabeza.startsWith("@")) reglas.push([cabeza, leerDeclaraciones(dentro)]);
      else if (seCumple(cabeza)) leer(dentro);
      desde = j;
      i = j - 1;
    }
  };
  leer(limpio);
  return reglas;
}

const leerDeclaraciones = recordar((texto) =>
  partir(texto, /;/).map((linea) => [linea.slice(0, linea.indexOf(":")).trim(), linea.slice(linea.indexOf(":") + 1).trim().replace(/\s+/g, " ")])
);

/* Selectores */

const PIEZA = /^(?:\*|[a-z][\w-]*|\.[\w-]+|\[[^\]]+\]|::?[\w-]+)/i;

/** Un selector simple como lista de condiciones, con su peso. */
function leerSimple(texto) {
  const condiciones = [];
  let [resto, pseudo] = [texto, ""];
  const peso = [0, 0];
  while (resto) {
    const [trozo] = PIEZA.exec(resto) ?? [];
    if (!trozo) throw new Error(`hoja.js no entiende el selector "${texto}"`);
    resto = resto.slice(trozo.length);
    if (trozo.startsWith("::")) {
      pseudo = trozo;
      peso[1]++;
    } else if (trozo.startsWith(":")) {
      let argumento = "";
      if (resto.startsWith("(")) {
        let [hondo, i] = [1, 1];
        for (; hondo > 0; i++) hondo += resto[i] === "(" ? 1 : resto[i] === ")" ? -1 : 0;
        argumento = resto.slice(1, i - 1);
        resto = resto.slice(i);
      }
      const conSelector = [":is", ":not", ":has"].includes(trozo);
      const dentro = conSelector ? partir(argumento, COMAS).map(leerSelector) : argumento.trim();
      condiciones.push([trozo, dentro]);
      if (conSelector) {
        const mayor = dentro.map((uno) => uno.peso).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
        peso[0] += mayor[0];
        peso[1] += mayor[1];
      } else peso[0]++;
    } else if (trozo !== "*") {
      condiciones.push([trozo[0] === "." || trozo[0] === "[" ? trozo[0] : "etiqueta", trozo.replace(/^[.[]|\]$/g, "")]);
      peso[".[".includes(trozo[0]) ? 0 : 1]++;
    }
  }
  return { condiciones, pseudo, peso };
}

function leerSelector(texto) {
  const pasos = [];
  let union = " ";
  for (const trozo of partir(texto.replace(/([>+~])(?![^(]*\))/g, " $1 "), ESPACIOS)) {
    if (/^[>+~]$/.test(trozo)) union = trozo;
    else {
      pasos.push({ union: pasos.length === 0 && union === " " ? "" : union, ...leerSimple(trozo) });
      union = " ";
    }
  }
  return { pasos, pseudo: pasos.at(-1).pseudo, peso: pasos.reduce((suma, { peso }) => [suma[0] + peso[0], suma[1] + peso[1]], [0, 0]) };
}

const hermanos = (nodo) => nodo.padre?.hijos.filter((hijo) => hijo.etiqueta) ?? [nodo];

/** Si un número de orden entra en una fórmula como "2", "even", "odd" o "n". */
const esOrden = (formula, n) => (formula === "n" ? true : formula === "even" ? n % 2 === 0 : formula === "odd" ? n % 2 === 1 : Number(formula) === n);

/** Estados que aquí no se dan: nadie pulsa ni pasa el ratón. */
const SIN_USO = [":hover", ":focus", ":focus-visible", ":focus-within"];

const CONDICIONES = {
  etiqueta: (nodo, valor) => nodo.etiqueta === valor,
  ".": (nodo, valor) => nodo.clases.has(valor),
  "[": (nodo, valor) => {
    const [, nombre, signo, , buscado] = /^([\w-]+)(?:([*^$~]?=)(["'])(.*)\3)?$/.exec(valor);
    const propio = nodo.atributos[nombre];
    if (propio === undefined || !signo) return propio !== undefined;
    return signo === "=" ? propio === buscado : signo === "*=" ? propio.includes(buscado) : signo === "^=" ? propio.startsWith(buscado) : propio.split(" ").includes(buscado);
  },
  ":is": (nodo, opciones) => opciones.some((uno) => cumple(nodo, uno)),
  ":not": (nodo, opciones) => !opciones.some((uno) => cumple(nodo, uno)),
  ":has": (nodo, opciones) => opciones.some((uno) => tiene(nodo, uno)),
  ":root": () => false,
  ":first-child": (nodo) => hermanos(nodo)[0] === nodo,
  ":last-child": (nodo) => hermanos(nodo).at(-1) === nodo,
  ":only-child": (nodo) => hermanos(nodo).length === 1,
  ":empty": (nodo) => nodo.hijos.length === 0,
  ":nth-child": (nodo, formula) => esOrden(formula, hermanos(nodo).indexOf(nodo) + 1),
  ":nth-last-child": (nodo, formula) => esOrden(formula, hermanos(nodo).length - hermanos(nodo).indexOf(nodo)),
  ":nth-of-type": (nodo, formula) => esOrden(formula, hermanos(nodo).filter(({ etiqueta }) => etiqueta === nodo.etiqueta).indexOf(nodo) + 1),
  ":checked": (nodo) => "checked" in nodo.atributos,
};

function cumpleSimple(nodo, { condiciones }) {
  return condiciones.every(([clase, valor]) => {
    if (SIN_USO.includes(clase)) return false;
    if (!Object.hasOwn(CONDICIONES, clase)) throw new Error(`hoja.js no conoce "${clase}"`);
    return CONDICIONES[clase](nodo, valor);
  });
}

function cumple(nodo, { pasos }, i = pasos.length - 1) {
  if (!cumpleSimple(nodo, pasos[i])) return false;
  const { union } = pasos[i];
  if (i === 0) return union === "";
  if (union === ">") return Boolean(nodo.padre) && cumple(nodo.padre, { pasos }, i - 1);
  if (union === " ") {
    for (let uno = nodo.padre; uno; uno = uno.padre) if (cumple(uno, { pasos }, i - 1)) return true;
    return false;
  }
  const todos = hermanos(nodo);
  const anteriores = todos.slice(0, todos.indexOf(nodo));
  return union === "+" ? anteriores.length > 0 && cumple(anteriores.at(-1), { pasos }, i - 1) : anteriores.some((uno) => cumple(uno, { pasos }, i - 1));
}

/** :has(…), con un selector relativo de uno o varios pasos. */
function tiene(nodo, { pasos }, i = 0) {
  if (i === pasos.length) return true;
  const { union } = pasos[i];
  const todos = hermanos(nodo);
  const siguientes = todos.slice(todos.indexOf(nodo) + 1);
  const hijos = (uno) => uno.hijos.filter((hijo) => hijo.etiqueta);
  const descendientes = (uno) => hijos(uno).flatMap((hijo) => [hijo, ...descendientes(hijo)]);
  const donde = { ">": hijos(nodo), "+": siguientes.slice(0, 1), "~": siguientes }[union] ?? descendientes(nodo);
  return donde.some((uno) => cumpleSimple(uno, pasos[i]) && tiene(uno, { pasos }, i + 1));
}

/* HTML propio, que siempre está bien cerrado */

const SIN_CIERRE = ["img", "input", "br"];

/** Árbol de un HTML de la librería. Los atributos style van aparte, en orden, para poder cambiarlos sin volver a leerlo. */
export function leerHtml(html) {
  const raiz = { etiqueta: "raiz", clases: new Set(), atributos: {}, hijos: [], padre: null };
  const conEstilo = [];
  let actual = raiz;
  for (const [, cierre, etiqueta, atributos, solo, texto] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
    if (texto !== undefined) actual.hijos.push({ texto: texto.replace(/&[a-z#0-9]+;/g, "x"), padre: actual });
    else if (cierre) actual = actual.padre;
    else {
      const puestos = Object.fromEntries([...atributos.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, nombre, valor = ""]) => [nombre, valor]));
      const nodo = { etiqueta: etiqueta.toLowerCase(), clases: new Set((puestos.class ?? "").split(/\s+/).filter(Boolean)), atributos: puestos, hijos: [], padre: actual };
      if ("style" in puestos) conEstilo.push(nodo);
      actual.hijos.push(nodo);
      if (!solo && !SIN_CIERRE.includes(nodo.etiqueta)) actual = nodo;
    }
  }
  return { raiz, conEstilo };
}

/* Valores */

const HEREDADAS = ["color", "visibility", "fill", "stroke"];
const LADOS = ["top", "right", "bottom", "left"];
const ESTILOS_LINEA = ["none", "solid", "dashed", "dotted", "double"];
const ES_MEDIDA = /^(-?[\d.]|calc|min|max|clamp|medium)/;

/** Parte una línea escrita junta, como "2px solid red". Lo que falta vuelve a su valor inicial. */
function partirLinea(valor) {
  const trozos = partir(valor, ESPACIOS);
  return {
    width: trozos.find((trozo) => ES_MEDIDA.test(trozo)) ?? "medium",
    style: trozos.find((trozo) => ESTILOS_LINEA.includes(trozo)) ?? "none",
    color: trozos.find((trozo) => !ES_MEDIDA.test(trozo) && !ESTILOS_LINEA.includes(trozo)) ?? "currentColor",
  };
}

/** Reparte uno a cuatro valores entre los lados. */
const repartir = (trozos) => [trozos[0], trozos[1] ?? trozos[0], trozos[2] ?? trozos[0], trozos[3] ?? trozos[1] ?? trozos[0]];

const ABREVIADAS = Object.fromEntries(Object.entries({
  border: (valor) => LADOS.flatMap((lado) => Object.entries(partirLinea(valor)).map(([parte, uno]) => [`border-${lado}-${parte}`, uno])),
  outline: (valor) => Object.entries(partirLinea(valor)).map(([parte, uno]) => [`outline-${parte}`, uno]),
  background: (valor) => {
    const capas = partir(valor, COMAS);
    const esImagen = (texto) => /gradient\(/.test(texto);
    const color = partir(capas.at(-1), ESPACIOS).find((trozo) => trozo !== "none" && !esImagen(trozo) && /^(#|rgb|color|[a-z]+$)/i.test(trozo) && !/^(no-repeat|border-box|padding-box)$/.test(trozo));
    return [["background-color", color ?? "transparent"], ["background-image", capas.filter(esImagen).join(", ") || "none"]];
  },
  ...Object.fromEntries(LADOS.map((lado) => [`border-${lado}`, (valor) => Object.entries(partirLinea(valor)).map(([parte, uno]) => [`border-${lado}-${parte}`, uno])])),
  ...Object.fromEntries(["width", "style", "color"].map((parte) => [`border-${parte}`, (valor) => repartir(partir(valor, ESPACIOS)).map((uno, i) => [`border-${LADOS[i]}-${parte}`, uno])])),
}).map(([nombre, expandir]) => [nombre, recordar(expandir)]));

const UTILES = /^(--|color$|background(-color|-image)?$|border(-(top|right|bottom|left))?(-(width|style|color))?$|outline(-(width|style|color))?$|box-shadow$|fill$|stroke$|content$|display$|visibility$|opacity$)/;

const ESTILO_INICIAL = { "background-color": "transparent", "background-image": "none", "box-shadow": "none", display: "inline", opacity: "1" };
for (const parte of [...LADOS.map((lado) => `border-${lado}`), "outline"]) Object.assign(ESTILO_INICIAL, { [`${parte}-width`]: "medium", [`${parte}-style`]: "none", [`${parte}-color`]: "currentColor" });
const HEREDADAS_INICIAL = { color: "#000000", visibility: "visible", fill: "#000000", stroke: "none" };

/** Separa las variables de las propiedades y reparte ya las abreviadas que no dependen de una variable. */
const preparar = (declaraciones) => ({
  variables: declaraciones.filter(([nombre]) => nombre.startsWith("--")),
  propiedades: declaraciones.filter(([nombre]) => !nombre.startsWith("--")).map(([nombre, valor]) => ({ nombre, valor, partes: valor.includes("var(") ? null : expandir(nombre, valor) })),
});
const expandir = (nombre, valor) => ABREVIADAS[nombre]?.(valor) ?? [[nombre, valor]];
const prepararEstilo = recordar((texto) => preparar(leerDeclaraciones(texto)));
const SIN_ESTILO = preparar([]);

/** Lee las hojas una vez y devuelve la función que dice cómo queda un nodo. */
export function crearHoja(...hojas) {
  const textos = hojas.join("\n");
  const raiz = new Map(leerReglas(textos).filter(([selector]) => selector === ":root").flatMap(([, declaraciones]) => declaraciones));
  const reglas = leerReglas(textos).flatMap(([selectores, todas], orden) => {
    const declaraciones = todas.filter(([nombre]) => UTILES.test(nombre));
    if (declaraciones.length === 0 || selectores === ":root" || /::-webkit/.test(selectores)) return [];
    return partir(selectores, COMAS).map((selector) => ({ ...leerSelector(selector), declaraciones, orden }));
  });
  const deRaiz = Object.fromEntries(raiz);
  const ordenar = (a, b) => a.peso[0] - b.peso[0] || a.peso[1] - b.peso[1] || a.orden - b.orden;

  /** Declaraciones de un nodo, de menos a más fuerte. No dependen de los colores, así que se buscan una sola vez. */
  const declaracionesDe = (nodo, pseudo) => {
    nodo.declaraciones ??= {};
    return (nodo.declaraciones[pseudo] ??= preparar(reglas.filter((regla) => regla.pseudo === pseudo && cumple(nodo, regla)).sort(ordenar).flatMap(({ declaraciones }) => declaraciones)));
  };

  function calcular(nodo, pseudo) {
    const padre = pseudo ? estilo(nodo) : nodo.padre ? estilo(nodo.padre) : null;
    // Lo del atributo style va detrás: gana a las hojas.
    const fuentes = [declaracionesDe(nodo, pseudo), pseudo || !nodo.atributos.style ? SIN_ESTILO : prepararEstilo(nodo.atributos.style)];
    const heredadas = padre?.variables ?? deRaiz;
    const conPropias = fuentes.some((una) => una.variables.length > 0);
    const variables = conPropias ? Object.create(heredadas) : heredadas;
    for (const una of fuentes) for (const [nombre, valor] of una.variables) variables[nombre] = valor;
    const sustituir = (texto, hondo = 0) => {
      if (!texto.includes("var(")) return texto;
      let salida = texto;
      for (let i = salida.indexOf("var("); i !== -1; i = salida.indexOf("var(")) {
        if (hondo > 20) return null;
        let [abiertos, j] = [1, i + 4];
        for (; abiertos > 0; j++) abiertos += salida[j] === "(" ? 1 : salida[j] === ")" ? -1 : 0;
        const [nombre, ...reserva] = partir(salida.slice(i + 4, j - 1), COMAS);
        const propio = variables[nombre];
        const valor = propio !== undefined && propio !== "initial" ? sustituir(propio, hondo + 1) : reserva.length > 0 ? sustituir(reserva.join(", "), hondo + 1) : null;
        if (valor === null) return null;
        salida = salida.slice(0, i) + valor + salida.slice(j);
      }
      return salida;
    };
    // Las variables se heredan ya calculadas.
    if (conPropias) for (const nombre of Object.keys(variables)) variables[nombre] = sustituir(variables[nombre]) ?? "initial";
    const valores = { ...ESTILO_INICIAL, content: pseudo ? "none" : "normal" };
    for (const nombre of HEREDADAS) valores[nombre] = padre?.[nombre] ?? HEREDADAS_INICIAL[nombre];
    for (const nombre of ["fill", "stroke"]) if (nodo.atributos[nombre] && !pseudo) valores[nombre] = nodo.atributos[nombre];
    for (const una of fuentes) {
      for (const { nombre, valor, partes } of una.propiedades) {
        const escrito = partes ? valor : sustituir(valor);
        // Una variable sin valor deja la propiedad como si no estuviera.
        if (escrito === null) continue;
        for (const [parte, uno] of partes ?? expandir(nombre, escrito)) valores[parte] = uno === "inherit" ? padre?.[parte] : uno;
      }
    }
    if (valores.color === "currentColor") valores.color = padre?.color ?? "#000000";
    valores.variables = variables;
    return valores;
  }

  /** Cómo queda un nodo, o uno de sus ::before y ::after. */
  function estilo(nodo, pseudo = "") {
    nodo.calculado ??= {};
    return (nodo.calculado[pseudo] ??= calcular(nodo, pseudo));
  }

  return { estilo };
}

/** Cambia los atributos style de un árbol ya leído y olvida lo calculado. */
export function cambiarEstilos({ raiz, conEstilo }, estilos) {
  conEstilo.forEach((nodo, i) => (nodo.atributos.style = estilos[i]));
  const pendientes = [raiz];
  while (pendientes.length > 0) {
    const nodo = pendientes.pop();
    nodo.calculado = undefined;
    for (const hijo of nodo.hijos) if (hijo.etiqueta) pendientes.push(hijo);
  }
}
