// Analizador léxico: parte un código en comentarios, textos, números, palabras clave, métodos y clases, para darles color.
//
// No entiende el programa: solo reconoce cómo se escribe cada cosa. Recorre el código una vez, de principio a fin, y nunca
// vuelve atrás: lo que se mira por adelantado queda leído o apuntado. Así, un código enorme o mal cerrado no bloquea la página.
// Devuelve los trozos tal como estaban, sin escapar: de eso se encarga quien los escribe.

const palabras = (lista) => new Set(lista.split(" "));

const DE_C =
  "auto break case char const continue default do double else enum extern float for goto if inline int long register " +
  "return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false";

const COMILLAS = [{ abre: '"' }, { abre: "'" }];

/**
 * Los lenguajes que se parecen: comentarios, textos entre comillas y palabras.
 *
 * - linea y bloque: cómo empieza un comentario de una línea, y cómo empieza y acaba uno de varias.
 * - textos: cada comilla, la más larga primero. Con varias, sigue en la línea de abajo; con doble, una comilla se escribe
 *   repitiéndola y la barra invertida no significa nada.
 * - presentan: las palabras clave tras las que va el nombre de una clase o de una tabla.
 * - nombres: una palabra que empieza por mayúscula es una clase.
 */
const LENGUAJES = {
  java: {
    linea: "//",
    bloque: ["/*", "*/"],
    textos: [{ abre: '"""', varias: true }, ...COMILLAS],
    claves: palabras(
      "abstract assert boolean break byte case catch char class const continue default do double else enum extends final " +
        "finally float for goto if implements import instanceof int interface long native new package private protected public " +
        "record return sealed short static strictfp super switch synchronized this throw throws transient try var void " +
        "volatile while yield true false null"
    ),
    presentan: palabras("class interface enum record new extends implements"),
    nombres: true,
    anotaciones: true,
  },
  c: {
    linea: "//",
    bloque: ["/*", "*/"],
    textos: COMILLAS,
    claves: palabras(`${DE_C} restrict NULL`),
    presentan: palabras("struct enum union"),
    nombres: true,
    preprocesador: true,
    prefijo: /^(?:u8|[LuU])$/,
  },
  "c++": {
    linea: "//",
    bloque: ["/*", "*/"],
    textos: COMILLAS,
    claves: palabras(
      `${DE_C} alignas alignof and catch class concept consteval constexpr constinit const_cast co_await co_return co_yield ` +
        "decltype delete dynamic_cast explicit export final friend mutable namespace new noexcept not nullptr operator or " +
        "override private protected public reinterpret_cast requires static_assert static_cast template this thread_local " +
        "throw try typeid typename using virtual wchar_t NULL"
    ),
    presentan: palabras("class struct enum union new typename"),
    nombres: true,
    preprocesador: true,
    prefijo: /^(?:u8|[LuU])?R?$/,
    miles: true,
  },
  python: {
    linea: "#",
    textos: [{ abre: '"""', varias: true }, { abre: "'''", varias: true }, ...COMILLAS],
    claves: palabras(
      "False None True and as assert async await break class continue def del elif else except finally for from global if " +
        "import in is lambda nonlocal not or pass raise return try while with yield"
    ),
    presentan: palabras("class"),
    nombres: true,
    anotaciones: true,
    prefijo: /^(?:[rbfu]|[rR][bBfF]|[bBfF][rR])$/i,
  },
  javascript: {
    linea: "//",
    bloque: ["/*", "*/"],
    textos: COMILLAS,
    claves: palabras(
      "async await break case catch class const continue debugger default delete do else export extends false finally for " +
        "from function get if import in instanceof let new null of return set static super switch this throw true try typeof " +
        "undefined var void while with yield"
    ),
    presentan: palabras("class extends new"),
    nombres: true,
    plantillas: true,
    expresiones: true,
  },
  sql: {
    linea: "--",
    bloque: ["/*", "*/"],
    textos: [{ abre: "'", varias: true, doble: true }, { abre: '"', varias: true, doble: true }],
    claves: palabras(
      "ADD ALL ALTER AND ANY AS ASC AUTO_INCREMENT BEGIN BETWEEN BIGINT BLOB BOOLEAN BY CASCADE CASE CHAR CHECK COLUMN COMMIT " +
        "CONSTRAINT CREATE CROSS DATABASE DATE DATETIME DECIMAL DECLARE DEFAULT DELETE DESC DISTINCT DOUBLE DROP ELSE END EXCEPT " +
        "EXISTS FALSE FETCH FIRST FLOAT FOREIGN FROM FULL FUNCTION GRANT GROUP HAVING IF IN INDEX INNER INSERT INT INTEGER " +
        "INTERSECT INTO IS JOIN KEY LEFT LIKE LIMIT NATURAL NOT NULL NUMERIC OFFSET ON ONLY OR ORDER OUTER OVER PARTITION " +
        "PRIMARY PROCEDURE REAL REFERENCES RETURN RETURNS REVOKE RIGHT ROLLBACK ROW ROWS SELECT SERIAL SET SMALLINT TABLE TEXT " +
        "THEN TIME TIMESTAMP TO TRANSACTION TRIGGER TRUE TRUNCATE UNION UNIQUE UPDATE USE USING VALUES VARCHAR VIEW WHEN WHERE WITH"
    ),
    presentan: palabras("FROM JOIN INTO UPDATE TABLE REFERENCES VIEW"),
    sinMayusculas: true,
  },
};

/** Otros nombres con los que se piden los mismos lenguajes, y las terminaciones de sus archivos. */
const OTROS_NOMBRES = {
  h: "c", cpp: "c++", cc: "c++", cxx: "c++", hpp: "c++", cplusplus: "c++",
  py: "python", js: "javascript", mjs: "javascript", cjs: "javascript", node: "javascript", "node.js": "javascript",
  mysql: "sql", postgresql: "sql", postgres: "sql", sqlite: "sql", mariadb: "sql", "pl/sql": "sql", oracle: "sql",
  htm: "html",
};

const LEE_HTML = { html: leerHtml, css: leerCss };
const conocido = (nombre) => (Object.hasOwn(LENGUAJES, nombre) || Object.hasOwn(LEE_HTML, nombre) ? nombre : null);

/** Ningún lenguaje se llama con más letras. No se mira uno más largo: un texto enorme tardaría segundos. */
const MAX_NOMBRE = 40;

/** Nombre interno de un lenguaje, o null si no se conoce. Da igual cómo se escriba y su versión: "Python 3" es python. */
function buscarLenguaje(nombre) {
  const escrito = String(nombre ?? "").trim();
  if (escrito.length > MAX_NOMBRE) return null;
  const simple = escrito.toLowerCase().replace(/[\s\d.]+$/, "");
  return conocido(Object.hasOwn(OTROS_NOMBRES, simple) ? OTROS_NOMBRES[simple] : simple);
}

/** Lenguaje de un código: el que se indica o, si no, el de la terminación de su archivo. */
export function lenguajeDe(lenguaje, archivo) {
  if (String(lenguaje ?? "").trim() !== "") return buscarLenguaje(lenguaje);
  const punto = String(archivo ?? "").lastIndexOf(".");
  return punto === -1 ? null : buscarLenguaje(String(archivo).slice(punto + 1));
}

/** Líneas de un código, sin las que están en blanco al principio y al final. El sangrado de la primera cuenta. */
export function separarLineas(codigo) {
  const lineas = String(codigo).split(/\r\n?|\n/).map((linea) => linea.trimEnd());
  const primera = lineas.findIndex((linea) => linea !== "");
  return primera === -1 ? [] : lineas.slice(primera, lineas.findLastIndex((linea) => linea !== "") + 1);
}

/**
 * Da color a un código.
 *
 * @param {string[]} lineas las de separarLineas
 * @param {string|null} lenguaje el que devuelve lenguajeDe
 * @returns {{clase: string|null, texto: string}[][]} los trozos de cada línea. Juntos son el código, letra por letra
 */
export function colorear(lineas, lenguaje) {
  if (lenguaje === null) return lineas.map((texto) => (texto === "" ? [] : [{ clase: null, texto }]));
  const codigo = lineas.join("\n");
  const salida = [[]];
  let escrito = 0;
  let salto = codigo.indexOf("\n");

  /** Apunta un trozo, partido por líneas. Un comentario o un texto puede ocupar varias. */
  const escribir = (clase, hasta) => {
    while (escrito < hasta) {
      const fin = salto === -1 ? hasta : Math.min(hasta, salto);
      if (fin > escrito) salida.at(-1).push({ clase, texto: codigo.slice(escrito, fin) });
      escrito = fin;
      if (salto !== -1 && escrito === salto && escrito < hasta) {
        salida.push([]);
        escrito++;
        salto = codigo.indexOf("\n", escrito);
      }
    }
  };
  /** Un trozo con color. Lo que quedaba suelto delante va sin él. */
  const anotar = (clase, desde, hasta) => {
    escribir(null, desde);
    escribir(clase, hasta);
  };

  (LEE_HTML[lenguaje] ?? leerPrograma)(codigo, 0, codigo.length, anotar, LENGUAJES[lenguaje]);
  escribir(null, codigo.length);
  return salida;
}

/** Palabras clave que son un valor: detrás de ellas, una barra divide. */
const VALORES = palabras("this super null undefined true false");

const ESPACIO = /\s/;
const CIFRA = /[0-9]/;
const PALABRA = /[\p{L}_$][\p{L}\p{M}\p{N}_$]*/uy;
const NUMERO = /(?:0[xX][\da-fA-F_]+|0[bBoO][\d_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)[a-zA-Z]*/y;
const NUMERO_CON_MILES = /(?:0[xX][\da-fA-F']+|0[bB][\d']+|(?:\d[\d']*(?:\.[\d']*)?|\.\d[\d']*)(?:[eE][+-]?\d[\d']*)?)[a-zA-Z]*/y;

/** Dónde acaba lo que coincide justo en una posición, o la misma posición si no coincide nada. */
function hastaDonde(expresion, codigo, desde) {
  expresion.lastIndex = desde;
  return expresion.test(codigo) ? expresion.lastIndex : desde;
}

/** Dónde acaba lo que termina en una marca, con ella incluida. Si no se cierra, llega hasta el final. */
function hastaMarca(codigo, desde, marca, fin) {
  const sitio = codigo.indexOf(marca, desde);
  return sitio === -1 ? fin : Math.min(fin, sitio + marca.length);
}

/** Dónde acaba un texto entre comillas que empieza en desde. Si no se cierra, acaba con su línea. */
function hastaComilla(codigo, desde, fin, { abre, varias = false, doble = false }) {
  let i = desde + abre.length;
  while (i < fin) {
    if (codigo[i] === "\\" && !doble) i += 2;
    else if (codigo.startsWith(abre, i)) {
      if (!doble || codigo[i + 1] !== abre) return Math.min(fin, i + abre.length);
      i += 2;
    } else if (codigo[i] === "\n" && !varias) return i;
    else i++;
  }
  return fin;
}

/** Texto sin procesar de C++: R"marca( … )marca". Dentro no hay barras invertidas. */
function hastaTextoCrudo(codigo, comilla, fin) {
  const marca = /"([^\s()\\"]{0,16})\(/y;
  marca.lastIndex = comilla;
  const encontrada = marca.exec(codigo);
  return encontrada ? hastaMarca(codigo, marca.lastIndex, `)${encontrada[1]}"`, fin) : hastaComilla(codigo, comilla, fin, { abre: '"' });
}

function leerPrograma(codigo, desde, fin, anotar, reglas) {
  let i = desde;
  // Lo último que se ha leído, sin contar espacios ni comentarios: una palabra clave, otra cosa con valor o un signo.
  let anterior = { signo: "" };
  let primeroDeLinea = true;
  // Llaves abiertas dentro de cada ${…} de una plantilla de JavaScript.
  const plantillas = [];
  // Una barra que no cierra ninguna expresión regular en su línea: hasta ahí no se vuelve a buscar.
  let sinExpresion = -1;

  const poner = (clase, hasta, leido) => {
    anotar(clase, i, hasta);
    i = hasta;
    if (leido) anterior = leido;
  };
  const leerPlantilla = (inicio) => {
    let j = inicio;
    while (j < fin) {
      if (codigo[j] === "\\") j += 2;
      else if (codigo[j] === "`") return poner("texto", j + 1, { valor: true });
      else if (codigo[j] === "$" && codigo[j + 1] === "{") {
        plantillas.push(0);
        return poner("texto", j + 2, { signo: "{" });
      } else j++;
    }
    return poner("texto", fin, { valor: true });
  };

  while (i < fin) {
    const letra = codigo[i];
    if (letra === "\n") primeroDeLinea = true;
    if (ESPACIO.test(letra)) {
      i++;
      continue;
    }
    const abreLinea = primeroDeLinea;
    primeroDeLinea = false;

    if (codigo.startsWith(reglas.linea, i)) {
      const salto = codigo.indexOf("\n", i);
      poner("comentario", salto === -1 ? fin : Math.min(fin, salto));
      continue;
    }
    if (reglas.bloque && codigo.startsWith(reglas.bloque[0], i)) {
      poner("comentario", hastaMarca(codigo, i + reglas.bloque[0].length, reglas.bloque[1], fin));
      continue;
    }
    const comilla = reglas.textos.find(({ abre }) => codigo.startsWith(abre, i));
    if (comilla) {
      poner("texto", hastaComilla(codigo, i, fin, comilla), { valor: true });
      continue;
    }
    if (reglas.plantillas && letra === "`") {
      leerPlantilla(i + 1);
      continue;
    }
    if (reglas.preprocesador && letra === "#" && abreLinea) {
      const orden = hastaDonde(/#[ \t]*[a-z]+/y, codigo, i);
      if (orden > i) {
        const incluye = codigo.slice(i, orden).endsWith("include");
        poner("clave", orden, { signo: "#" });
        const [antes, archivo] = [hastaDonde(/[ \t]*/y, codigo, i), hastaDonde(/[ \t]*<[^>\n]*>/y, codigo, i)];
        if (incluye && archivo > antes) {
          i = antes;
          poner("texto", archivo, { valor: true });
        }
        continue;
      }
    }
    if (reglas.anotaciones && letra === "@") {
      const nombre = hastaDonde(PALABRA, codigo, i + 1);
      if (nombre > i + 1) {
        poner("clase", nombre, { valor: true });
        continue;
      }
    }
    if (CIFRA.test(letra) || (letra === "." && CIFRA.test(codigo[i + 1] ?? ""))) {
      poner("numero", hastaDonde(reglas.miles ? NUMERO_CON_MILES : NUMERO, codigo, i), { valor: true });
      continue;
    }
    const final = Math.min(fin, hastaDonde(PALABRA, codigo, i));
    if (final > i) {
      const palabra = codigo.slice(i, final);
      const siguiente = codigo[final];
      if ((siguiente === '"' || siguiente === "'") && reglas.prefijo?.test(palabra)) {
        // El prefijo va con su texto: f"…", L"…".
        const crudo = siguiente === '"' && reglas.miles && palabra.endsWith("R");
        const cual = reglas.textos.find(({ abre }) => codigo.startsWith(abre, final));
        poner("texto", crudo ? hastaTextoCrudo(codigo, final, fin) : hastaComilla(codigo, final, fin, cual), { valor: true });
        continue;
      }
      const clase = clasificar(palabra, codigo, final, anterior, reglas);
      const leido = clase === "clave" && !VALORES.has(palabra) ? { clave: reglas.sinMayusculas ? palabra.toUpperCase() : palabra } : { valor: true };
      if (clase === null) {
        i = final;
        anterior = leido;
      } else poner(clase, final, leido);
      continue;
    }
    // En JavaScript, una barra divide si va detrás de un valor; si no, empieza una expresión regular.
    const trasValor = anterior.valor || [")", "]", "}"].includes(anterior.signo);
    if (trasValor && (letra === "+" || letra === "-") && codigo[i + 1] === letra && i + 1 < fin) {
      // El ++ de i++ no cambia que lo de antes es un valor.
      i += 2;
      continue;
    }
    if (reglas.expresiones && letra === "/" && i > sinExpresion && !trasValor) {
      const [cierre, seCierra] = hastaExpresion(codigo, i + 1, fin);
      if (seCierra) {
        poner("texto", cierre, { valor: true });
        continue;
      }
      sinExpresion = cierre;
    }
    if (plantillas.length > 0 && letra === "{") plantillas[plantillas.length - 1]++;
    if (plantillas.length > 0 && letra === "}" && plantillas[plantillas.length - 1]-- === 0) {
      plantillas.pop();
      leerPlantilla(i + 1);
      continue;
    }
    anterior = { signo: letra };
    i++;
  }
}

/** Clase de una palabra: por lo que es, por lo que lleva delante o por el paréntesis que la sigue. */
function clasificar(palabra, codigo, final, { clave, signo }, reglas) {
  const nombre = reglas.sinMayusculas ? palabra.toUpperCase() : palabra;
  if (reglas.claves.has(nombre) && signo !== ".") return "clave";
  if (clave && reglas.presentan.has(clave)) return "clase";
  const llamada = codigo[hastaDonde(/[ \t]*/y, codigo, final)] === "(";
  // Una constante va entera en mayúsculas; una sola letra es un tipo, como T.
  const constante = palabra.length > 1 && !/\p{Ll}/u.test(palabra);
  if (reglas.nombres && /^\p{Lu}/u.test(palabra) && !constante) return "clase";
  if (llamada) return "metodo";
  return reglas.preprocesador && palabra.endsWith("_t") ? "clase" : null;
}

/** Fin de una expresión regular de JavaScript y si se cierra en su línea. Dentro de [ ] una barra no la cierra. */
function hastaExpresion(codigo, desde, fin) {
  let enLista = false;
  for (let i = desde; i < fin && codigo[i] !== "\n"; i++) {
    if (codigo[i] === "\\") i++;
    else if (codigo[i] === "[") enLista = true;
    else if (codigo[i] === "]") enLista = false;
    else if (codigo[i] === "/" && !enLista) return [hastaDonde(/[a-z]*/y, codigo, i + 1), true];
  }
  const salto = codigo.indexOf("\n", desde);
  return [salto === -1 ? fin : salto, false];
}

/** HTML: etiquetas, atributos y sus valores. Lo que va dentro de script y style se lee como JavaScript y CSS. */
function leerHtml(codigo, desde, fin, anotar) {
  let i = desde;
  while (i < fin) {
    if (codigo[i] === "&") {
      const entidad = hastaDonde(/&(?:#x?[\da-f]+|[a-z][\da-z]*);/iy, codigo, i);
      if (entidad > i) anotar("numero", i, entidad);
      i = Math.max(entidad, i + 1);
      continue;
    }
    if (codigo[i] !== "<") {
      i++;
      continue;
    }
    if (codigo.startsWith("<!--", i)) {
      const cierre = hastaMarca(codigo, i + 4, "-->", fin);
      anotar("comentario", i, cierre);
      i = cierre;
      continue;
    }
    const nombre = i + (/[/!]/.test(codigo[i + 1] ?? "") ? 2 : 1);
    const final = hastaDonde(/[a-z][\w:-]*/iy, codigo, nombre);
    if (final === nombre) {
      i++;
      continue;
    }
    // Una etiqueta que se cierra, como </style>, no tiene nada dentro.
    const etiqueta = codigo.slice(i + 1, final).toLowerCase();
    anotar("clave", nombre, final);
    i = leerAtributos(codigo, final, fin, anotar);
    if (!["script", "style"].includes(etiqueta)) continue;
    const cierre = etiqueta === "script" ? /<\/script/gi : /<\/style/gi;
    cierre.lastIndex = i;
    const dentro = cierre.exec(codigo)?.index ?? fin;
    // Se corta por ahí para que nada de dentro se busque más allá.
    const hasta = codigo.slice(0, dentro);
    if (etiqueta === "script") leerPrograma(hasta, i, dentro, anotar, LENGUAJES.javascript);
    else leerCss(hasta, i, dentro, anotar);
    i = dentro;
  }
}

/** Lee lo que queda de una etiqueta y devuelve dónde acaba, después de su > */
function leerAtributos(codigo, desde, fin, anotar) {
  let i = desde;
  while (i < fin && codigo[i] !== ">") {
    if (codigo[i] === '"' || codigo[i] === "'") {
      const cierre = hastaMarca(codigo, i + 1, codigo[i], fin);
      anotar("texto", i, cierre);
      i = cierre;
    } else if (codigo[i] === "=") {
      const valor = hastaDonde(/=[^\s"'>]+/y, codigo, i);
      if (valor > i) anotar("texto", i + 1, valor);
      i = Math.max(valor, i + 1);
    } else {
      const atributo = hastaDonde(/[^\s"'>/=]+/y, codigo, i);
      if (atributo > i) anotar("clase", i, atributo);
      i = Math.max(atributo, i + 1);
    }
  }
  return Math.min(fin, i + 1);
}

/** CSS: selectores, propiedades y valores. Una parte es un selector si lo primero que la cierra es una llave que se abre. */
function leerCss(codigo, desde, fin, anotar) {
  const CIERRE = /[{};]/g;
  let i = desde;
  let cierre = -1;
  // En qué parte se está: "", al empezar, "selector", "propiedad" o "valor".
  let parte = "";
  const poner = (clase, hasta) => {
    anotar(clase, i, hasta);
    i = hasta;
  };
  while (i < fin) {
    const letra = codigo[i];
    if (codigo.startsWith("/*", i)) {
      poner("comentario", hastaMarca(codigo, i + 2, "*/", fin));
      continue;
    }
    if (ESPACIO.test(letra)) {
      i++;
      continue;
    }
    if ("{};".includes(letra)) {
      parte = "";
      i++;
      continue;
    }
    if (parte === "") {
      if (letra === "@") {
        parte = "valor";
        const regla = hastaDonde(/@[\w-]+/y, codigo, i);
        if (regla > i) poner("clave", regla);
        else i++;
        continue;
      }
      if (cierre < i) {
        CIERRE.lastIndex = i;
        cierre = CIERRE.exec(codigo)?.index ?? fin;
      }
      parte = codigo[cierre] === "{" ? "selector" : "propiedad";
    }
    if (letra === '"' || letra === "'") {
      poner("texto", hastaComilla(codigo, i, fin, { abre: letra }));
      continue;
    }
    if (parte === "propiedad" && letra === ":") {
      parte = "valor";
      i++;
      continue;
    }
    if (parte === "valor") {
      const numero = hastaDonde(/#[\da-f]+|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:%|[a-z]+)?/iy, codigo, i);
      if (numero > i) {
        poner("numero", numero);
        continue;
      }
      if (letra === "!") {
        poner("clave", hastaDonde(/![ \t]*[a-z]*/iy, codigo, i));
        continue;
      }
    }
    const nombre = hastaDonde(parte === "selector" ? /[.#]?[\p{L}\p{N}_-]+|::?[\p{L}-]+/uy : /[\p{L}_-][\p{L}\p{N}_-]*/uy, codigo, i);
    if (nombre === i) i++;
    else if (parte === "selector") poner("clase", nombre);
    else if (parte === "propiedad") poner("clave", nombre);
    else if (codigo[nombre] === "(") {
      const direccion = codigo.slice(i, nombre).toLowerCase() === "url";
      poner("metodo", nombre);
      if (direccion && !/["'\s]/.test(codigo[nombre + 1] ?? "'")) {
        i++;
        poner("texto", hastaDonde(/[^)\s]*/y, codigo, i));
      }
    } else i = nombre;
  }
}
