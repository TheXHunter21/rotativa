// "npm run revisar": dibuja todas las variantes en navegadores de verdad y busca lo que npm test no puede ver: textos
// cortados, piezas que se pisan, círculos que no salen sin que avisos() lo diga y colores que no son los que calcula hoja.js.
//
//   npm run revisar                   los tres navegadores
//   npm run revisar -- firefox        solo uno
//
// Tarda más o menos un minuto. Necesita el controlador de cada navegador: está explicado en CONTRIBUTING.md.

import { avisos, renderizar } from "../src/rotativa.js";
import { agrupar } from "./revision/colores.js";
import { abrir, NOMBRES } from "./revision/navegador.js";
import { diferencia, leerPng, reducir } from "./revision/png.js";
import { clasicaDe, DIFICILES, edicionDe, FONDOS, LARGOS, PAGINAS, variantesDe } from "./revision/variantes.js";

/** Dónde se coloca cada bloque: el ancho de la caja y las columnas de la sección. */
const SITIOS = {
  "columna ancha": { ancho: 1280, columnas: [12] },
  "columna estrecha": { ancho: 1280, columnas: [3, 3, 3, 3] },
  móvil: { ancho: 360, columnas: [12] },
};

/** Letras con las que se prueba cada sitio: la normal, una enorme y una muy ancha. */
const LETRAS = { "": {}, "letra enorme": { tamano: 60 }, "letra ancha": { fuente: "press-start" } };

/** Con estas paletas se compara lo que ve el navegador con lo que calcula hoja.js. */
const PALETAS = ["papel oscuro", "rojo y verde", "muy claros"].map((nombre) => [nombre, DIFICILES[nombre]]);

const juntar = (mapa, clave, donde) => mapa.set(clave, [...(mapa.get(clave) ?? []), donde]);

async function medirSitios(navegador, hallazgos) {
  for (const [sitio, { ancho, columnas }] of Object.entries(SITIOS)) {
    await navegador.medidas(ancho, 900);
    for (const largo of Object.keys(LARGOS)) {
      for (const [letra, fondo] of [["", ""], ["", "principal"], ["letra enorme", ""], ["letra ancha", ""]]) {
        const variantes = variantesDe(largo).map((variante) => ({ ...variante, estilo: { ...variante.estilo, ...LETRAS[letra] } }));
        const lista = fondo ? variantes.filter(({ conFondo }) => conFondo) : variantes;
        const edicion = edicionDe(lista, { colores: DIFICILES["rojo y verde"], fondo, columnas });
        const pagina = await navegador.llamar("dibujar", renderizar(edicion));
        if (Math.abs(pagina.ancho - ancho) > 20) throw new Error(`La ventana mide ${pagina.ancho} px y se pidieron ${ancho}`);
        const { bloques, desborda } = await navegador.llamar("medir");
        const avisados = new Map(avisos(edicion).filter(({ tipo }) => tipo === "forma").map(({ id, mensaje }) => [id, mensaje]));
        const donde = `${largo}, ${sitio}${fondo ? ", con fondo" : ""}${letra && `, ${letra}`}`;
        if (desborda) juntar(hallazgos, "la página se desplaza a lo ancho", donde);
        bloques.forEach(({ fallos, circulo }, i) => {
          // Con una letra exagerada, una palabra larga no cabe entera de ninguna manera.
          for (const fallo of fallos) {
            // Se juntan todas en un hallazgo: salen en casi todos los bloques.
            if (fallo.startsWith("palabra partida")) letra || juntar(hallazgos, fallo, `${lista[i].nombre}, ${donde}`);
            else juntar(hallazgos, `${lista[i].nombre} | ${fallo}`, donde);
          }
          if (circulo === false && !avisados.has(`v${i}`)) juntar(hallazgos, `${lista[i].nombre} | sale redondeado y avisos() no lo dice`, donde);
          if (circulo === true && avisados.get(`v${i}`)?.startsWith("El ")) juntar(hallazgos, `${lista[i].nombre} | sale en un círculo y avisos() dice que no`, donde);
        });
      }
    }
  }
}

/** Una columna sin bloques guarda su sitio en escritorio: las demás no se mueven. */
async function medirColumnasVacias(navegador, hallazgos) {
  const bloque = (id) => ({ id, tipo: "texto", datos: { texto: "Hola" } });
  const caja = async (columnas, llenas) => {
    const contenido = columnas.map((_, i) => (llenas.includes(i) ? [bloque(`c${i}`)] : []));
    const edicion = { version: 1, plantilla: "secciones", colores: DIFICILES["rojo y verde"], secciones: [{ id: "s", columnas, contenido }] };
    await navegador.llamar("dibujar", renderizar(edicion));
    return Object.fromEntries((await navegador.llamar("cajas")).map(({ id, x, width }) => [id, `${Math.round(x)} + ${Math.round(width)}`]));
  };
  await navegador.medidas(1280, 900);
  for (const columnas of [[8, 4], [4, 4, 4], [3, 6, 3], [3, 3, 3, 3]]) {
    const todas = await caja(columnas, columnas.map((_, i) => i));
    for (let vacia = 0; vacia < columnas.length; vacia++) {
      const resto = await caja(columnas, columnas.map((_, i) => i).filter((i) => i !== vacia));
      if (Object.entries(resto).some(([id, sitio]) => todas[id] !== sitio)) juntar(hallazgos, "una columna vacía mueve las demás", `[${columnas}] sin la ${vacia + 1}`);
    }
  }
}

async function medirClasica(navegador, hallazgos) {
  for (const largo of Object.keys(LARGOS)) {
    const variantes = variantesDe(largo);
    for (const ancho of [1280, 360]) {
      await navegador.medidas(ancho, 900);
      await navegador.llamar("dibujar", renderizar(clasicaDe(variantes)));
      const { bloques, desborda } = await navegador.llamar("medir");
      const donde = `${largo}, clásica a ${ancho}`;
      if (desborda) juntar(hallazgos, "la página se desplaza a lo ancho", donde);
      bloques.forEach(({ fallos }, i) => fallos.forEach((fallo) => juntar(hallazgos, fallo.startsWith("palabra partida") ? fallo : `${variantes[i].nombre} | ${fallo}`, `${variantes[i].nombre}, ${donde}`)));
    }
  }
}

/** Los colores que calcula hoja.js tienen que dar los mismos fallos que los del navegador. */
async function compararColores(navegador, hallazgos) {
  await navegador.medidas(1280, 900);
  const variantes = variantesDe("normal");
  const esperados = new Map();
  for (const { clave, casos } of agrupar({ paletas: PALETAS, variantes, clasica: false }).grupos) {
    const [nombre, clase, pieza] = clave.split(" | ");
    for (const { paleta, pagina, fondo } of casos) juntar(esperados, [nombre, paleta, pagina, fondo].join("|"), `${clase} ${pieza}`);
  }
  for (const [paleta, colores] of PALETAS) {
    for (const pagina of PAGINAS) {
      for (const fondo of FONDOS) {
        const lista = fondo ? variantes.filter(({ conFondo }) => conFondo) : variantes;
        await navegador.llamar("dibujar", renderizar(edicionDe(lista, { colores, fondo, pagina })));
        const vistos = await navegador.llamar("fallosDeColor", colores[pagina]);
        vistos.forEach((fallos, i) => {
          const calculados = esperados.get([lista[i].nombre, paleta, pagina, fondo].join("|")) ?? [];
          const [a, b] = [fallos, calculados].map((uno) => [...new Set(uno)].sort().join(" + ") || "nada");
          if (a !== b) juntar(hallazgos, `${lista[i].nombre} | el navegador ve ${a} y hoja.js ${b}`, `${paleta}, ${pagina}, ${fondo || "sin fondo"}`);
        });
      }
    }
  }
}

/**
 * Formas distintas que se ven igual. Se compara el dibujo sin las letras, para que no importe dónde se parte un renglón,
 * salvo en los tipos en los que la forma está en las letras, como una lista con números.
 */
async function buscarIguales(navegador, hallazgos) {
  const SIN_LETRAS = ["recuadro", "cita"];
  await navegador.ventana(1400, 2200);
  await navegador.medidas(1300, 2000);
  const colores = DIFICILES["rojo y verde"];
  const vistas = variantesDe("normal").flatMap((variante) => (variante.conFondo ? ["", "secundario"] : [""]).map((fondo) => ({ ...variante, fondo })));
  for (const tipo of new Set(vistas.map((vista) => vista.tipo))) {
    const suyas = vistas.filter((vista) => vista.tipo === tipo);
    const dibujos = [];
    for (let i = 0; i < suyas.length; i += 12) {
      const grupo = suyas.slice(i, i + 12);
      const html = grupo.map(({ fondo, ...variante }) => renderizar(edicionDe([variante], { colores, fondo }))).join("");
      const sinLetras = SIN_LETRAS.includes(tipo) ? "<style>.lamina * { -webkit-text-fill-color: transparent }</style>" : "";
      await navegador.llamar("dibujar", `${sinLetras}<div class="lamina" style="grid-template-columns:repeat(4,minmax(0,1fr))">${html}</div>`);
      const imagen = leerPng(await navegador.captura());
      // Un círculo no llena su columna: se recorta el disco.
      for (const caja of await navegador.llamar("cajas", ".rt-recuadro__disco")) dibujos.push(reducir(imagen, caja));
    }
    for (let i = 0; i < suyas.length; i++) {
      for (let j = i + 1; j < suyas.length; j++) {
        const [a, b] = [suyas[i], suyas[j]];
        // Sin las letras no se ve lo que cambian estas dos opciones.
        const soloLetras = [a, b].some(({ opcion }) => opcion === "sin comillas" || opcion === "con saltos");
        if (a.forma === b.forma && (a.fondo !== b.fondo || soloLetras)) continue;
        const parecidos = Math.abs(Math.log(dibujos[i].proporcion / dibujos[j].proporcion)) < 0.06;
        if (parecidos && diferencia(dibujos[i], dibujos[j]) < 0.004) {
          const [uno, otro] = [a, b].map(({ nombre, fondo }) => `${nombre}${fondo ? ` (fondo ${fondo})` : ""}`);
          juntar(hallazgos, `se ven igual | ${uno}`, otro);
        }
      }
    }
  }
}

async function revisar(nombre) {
  const hallazgos = new Map();
  const navegador = await abrir(nombre);
  try {
    await medirSitios(navegador, hallazgos);
    await medirColumnasVacias(navegador, hallazgos);
    await medirClasica(navegador, hallazgos);
    await compararColores(navegador, hallazgos);
    // Basta con mirarlo en uno.
    if (nombre === nombres[0]) await buscarIguales(navegador, hallazgos);
  } finally {
    await navegador.cerrar();
  }
  return { version: navegador.version, conFuentes: navegador.conFuentes, hallazgos };
}

const pedidos = process.argv.slice(2);
const nombres = pedidos.length > 0 ? pedidos : NOMBRES;
for (const nombre of nombres) if (!NOMBRES.includes(nombre)) throw new Error(`No conozco ${nombre}. Usa ${NOMBRES.join(", ")}.`);

const resultados = await Promise.allSettled(nombres.map(revisar));
let hayFallos = false;
resultados.forEach(({ status, value, reason }, i) => {
  if (status === "rejected") {
    hayFallos = true;
    console.log(`\n✗ ${nombres[i]}: ${reason.message}`);
    return;
  }
  const { version, conFuentes, hallazgos } = value;
  console.log(`\n${hallazgos.size === 0 ? "✓" : "✗"} ${version}: ${hallazgos.size} hallazgos${conFuentes ? "" : " (sin las fuentes de Google: no hay conexión)"}`);
  for (const [clave, donde] of [...hallazgos].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${clave}\n      ${donde.length} veces: ${[...new Set(donde)].slice(0, 6).join("; ")}`);
  if (hallazgos.size > 0) hayFallos = true;
});
process.exitCode = hayFallos ? 1 : 0;
