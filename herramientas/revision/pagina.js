// Lo que se hace dentro del navegador: dibujar, medir y leer colores. Se llama desde navegador.js.

import { fallosDe, leerColor, piezasDe } from "./piezas.js";

const hoja = document.querySelector("#hoja");

/** Dibuja un HTML en una caja de ese ancho y espera a que estén las fuentes y las imágenes. */
export async function dibujar(html, ancho) {
  hoja.style.width = ancho ? `${ancho}px` : "";
  hoja.innerHTML = html;
  hoja.getBoundingClientRect();
  await document.fonts.ready;
  await Promise.all([...hoja.querySelectorAll("img")].map((imagen) => imagen.decode().catch(() => {})));
  return { ancho: innerWidth, alto: innerHeight, total: Math.ceil(hoja.getBoundingClientRect().height) };
}

const bloques = () => [...hoja.querySelectorAll("[data-rt-bloque]")];

const lector = {
  estilo(nodo, pseudo) {
    const estilo = getComputedStyle(nodo, pseudo || null);
    return new Proxy({}, { get: (_, nombre) => estilo.getPropertyValue(nombre) });
  },
  hijos: (nodo) => [...nodo.children],
  texto: (nodo) => [...nodo.childNodes].filter((hijo) => hijo.nodeType === 3).map((hijo) => hijo.data).join(""),
  clases: (nodo) => [...nodo.classList],
  etiqueta: (nodo) => nodo.localName,
  marcado: (nodo) => nodo.checked === true,
};

/** Las piezas que no se distinguen en cada bloque, como las da hoja.js. */
export const fallosDeColor = (fuera) => bloques().map((bloque) => fallosDe(piezasDe(bloque, leerColor(fuera, fuera), lector)).map(({ clase, pieza }) => `${clase} ${pieza}`));

/** Renglones de texto de un nodo: su caja, encogida a lo que ocupan las letras. */
function renglonesDe(raiz) {
  const renglones = [];
  const paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (paseo.nextNode()) {
    const nodo = paseo.currentNode;
    const padre = nodo.parentElement;
    const estilo = getComputedStyle(padre);
    if (!nodo.data.trim() || estilo.visibility === "hidden" || padre.closest("math, svg")) continue;
    const letra = parseFloat(estilo.fontSize);
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    for (const caja of rango.getClientRects()) {
      if (caja.width < 1 || caja.height < 1) continue;
      const medio = (caja.top + caja.bottom) / 2;
      renglones.push({ nodo, padre, letra, izquierda: caja.left, derecha: caja.right, arriba: medio - letra * 0.36, abajo: medio + letra * 0.36 });
    }
  }
  return renglones;
}

const sePisan = (a, b, margen = 1) => Math.min(a.derecha, b.derecha) - Math.max(a.izquierda, b.izquierda) > margen && Math.min(a.abajo, b.abajo) - Math.max(a.arriba, b.arriba) > margen;
const cajaDe = (elemento) => {
  const { left, right, top, bottom } = elemento.getBoundingClientRect();
  return { izquierda: left, derecha: right, arriba: top, abajo: bottom };
};
const muestra = ({ nodo }) => nodo.data.trim().slice(0, 24);

/** Distancia de un punto al borde interior de una caja con las esquinas redondeadas. */
function holgura(x, y, caja, radio, linea) {
  const [X, Y] = [Math.min(x - caja.left, caja.right - x), Math.min(y - caja.top, caja.bottom - y)];
  return X < radio && Y < radio ? radio - linea - Math.hypot(radio - X, radio - Y) : Math.min(X, Y) - linea;
}

/** Palabras que se parten entre dos renglones sin un guion. En un código o una dirección es lo normal. */
function palabrasPartidas(raiz) {
  const partidas = [];
  for (const nodo of new Set(renglonesDe(raiz).map((uno) => uno.nodo))) {
    if (nodo.parentElement.closest("code, pre, a") || getComputedStyle(nodo.parentElement).writingMode !== "horizontal-tb") continue;
    for (const { 0: palabra, index } of nodo.data.matchAll(/[\p{L}]{2,}/gu)) {
      const letra = (i) => {
        const rango = document.createRange();
        rango.setStart(nodo, index + i);
        rango.setEnd(nodo, index + i + 1);
        return rango.getBoundingClientRect();
      };
      const [primera, ultima] = [letra(0), letra(palabra.length - 1)];
      // Una letra capital es más alta: solo se parte si la última cae en un renglón de más abajo.
      if (ultima.top > primera.top + primera.height * 0.6 && getComputedStyle(nodo.parentElement).hyphens !== "auto") partidas.push(palabra);
    }
  }
  return partidas;
}

const CAJAS = ".rt-recuadro, .rt-recuadro__disco, .rt-cita__globo, .rt-cita--color, .rt-destacado, .rt-definicion, .rt-codigo__marco";
const SE_DESPLAZAN = ".rt-caja";

function medirBloque(bloque) {
  const fallos = [];
  const anotar = (clase, detalle) => fallos.push(`${clase}: ${detalle}`);
  const marco = cajaDe(bloque);
  const renglones = renglonesDe(bloque);
  const fijos = renglones.filter(({ padre }) => !padre.closest(SE_DESPLAZAN));

  for (const uno of fijos) {
    if (uno.izquierda < marco.izquierda - 1.5 || uno.derecha > marco.derecha + 1.5) anotar("se sale de la columna", muestra(uno));
    if (uno.abajo > marco.abajo + 1.5 || uno.arriba < marco.arriba - 1.5) anotar("se sale por arriba o por abajo", muestra(uno));
    for (let caja = uno.padre; caja !== bloque.parentElement; caja = caja.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(caja);
      const limite = cajaDe(caja);
      if (["hidden", "clip"].includes(overflowX) && uno.derecha > limite.derecha + 1) anotar("texto cortado", muestra(uno));
      if (["hidden", "clip"].includes(overflowY) && uno.abajo > limite.abajo + 1) anotar("texto cortado por abajo", muestra(uno));
    }
    const caja = uno.padre.closest(CAJAS);
    if (caja && bloque.contains(caja) && !uno.padre.closest(".rt-recuadro__leyenda")) {
      const estilo = getComputedStyle(caja);
      const parche = caja.matches(".rt-recuadro--parche > *");
      const borde = parche ? getComputedStyle(caja, "::before") : estilo;
      const rect = caja.getBoundingClientRect();
      const linea = (parseFloat(borde.borderTopWidth) || 0) + (parche ? 8 : 0);
      const radio = Math.min(parseFloat(estilo.borderTopLeftRadius) || 0, rect.width / 2, rect.height / 2);
      const libre = Math.min(...[uno.izquierda, uno.derecha].flatMap((x) => [uno.arriba, uno.abajo].map((y) => holgura(x, y, rect, radio, linea))));
      // Sin línea ni fondo no hay borde que tocar.
      const conBorde = linea > 0 || getComputedStyle(caja).borderRadius !== "0px" || bloque.matches(".rt-bloque--fondo");
      if (conBorde && libre < 1) anotar("el texto toca el borde", `${muestra(uno)} (${libre.toFixed(0)} px)`);
    }
  }
  for (const palabra of palabrasPartidas(bloque)) anotar("palabra partida sin guion", palabra);
  // Dos textos distintos, o un texto y un dibujo, no se pisan. Las letras grandes de un mismo párrafo sí se acercan.
  for (let i = 0; i < renglones.length; i++) {
    for (let j = i + 1; j < renglones.length; j++) {
      if (renglones[i].nodo !== renglones[j].nodo && sePisan(renglones[i], renglones[j])) anotar("dos textos se pisan", `${muestra(renglones[i])} / ${muestra(renglones[j])}`);
    }
  }
  const dibujos = [...bloque.querySelectorAll("svg.rt-icono, svg.rt-cita__comillas, img, input.rt-casilla__cuadro, .rt-grafica__marca")].filter((uno) => uno.getBoundingClientRect().width > 0);
  for (const dibujo of dibujos) {
    const suya = cajaDe(dibujo);
    for (const uno of renglones) if (sePisan(suya, uno, 2)) anotar("un dibujo pisa el texto", `${dibujo.getAttribute("class")} / ${muestra(uno)}`);
    if (!dibujo.closest(SE_DESPLAZAN) && (suya.izquierda < marco.izquierda - 2 || suya.derecha > marco.derecha + 2)) anotar("un dibujo se sale", dibujo.getAttribute("class"));
  }
  const esquinas = bloque.querySelector(".rt-recuadro--esquinas:not(.rt-recuadro--sin-marco)");
  if (esquinas) {
    // Las dos esquinas son una L: una tira de arriba o de abajo y otra de lado.
    const caja = cajaDe(esquinas);
    const { borderTopWidth, width } = getComputedStyle(esquinas, "::before");
    const [linea, lado] = [parseFloat(borderTopWidth), parseFloat(width)];
    const tiras = [
      { ...caja, derecha: caja.izquierda + lado, abajo: caja.arriba + linea }, { ...caja, derecha: caja.izquierda + linea, abajo: caja.arriba + lado },
      { ...caja, izquierda: caja.derecha - lado, arriba: caja.abajo - linea }, { ...caja, izquierda: caja.derecha - linea, arriba: caja.abajo - lado },
    ];
    for (const uno of renglones) if (tiras.some((tira) => sePisan(tira, uno))) anotar("la esquina pisa el texto", muestra(uno));
  }
  for (const caja of bloque.querySelectorAll(`${CAJAS}, .rt-filete, .rt-foto, .rt-caja, .rt-lista, .rt-titular`)) {
    const suya = cajaDe(caja);
    if (caja.getClientRects().length > 0 && (suya.izquierda < marco.izquierda - 1.5 || suya.derecha > marco.derecha + 1.5)) anotar("una caja se sale de la columna", caja.className);
  }
  // Un círculo que no puede serlo.
  const disco = bloque.querySelector(".rt-recuadro__disco");
  const circulo = disco ? parseFloat(getComputedStyle(disco).borderTopLeftRadius) > 20 : null;
  if (circulo) {
    const { width, height } = disco.getBoundingClientRect();
    if (height > width * 1.08) anotar("un círculo alargado", `${Math.round(width)} × ${Math.round(height)}`);
  }
  const siguiente = bloque.nextElementSibling;
  if (siguiente && renglones.some((uno) => uno.abajo > siguiente.getBoundingClientRect().top + 1)) anotar("pisa el bloque siguiente", muestra(renglones.at(-1)));
  return { fallos: [...new Set(fallos)], circulo };
}

/** Cortes y solapes de cada bloque, y si un círculo lo es: null si no lo pide. */
export const medir = () => ({ bloques: bloques().map(medirBloque), desborda: document.documentElement.scrollWidth > innerWidth + 1 });

/** Cajas de los bloques en la página, para recortarlos de una captura. */
export const cajas = (dentro) =>
  bloques().map((bloque) => {
    const { x, y, width, height } = ((dentro && bloque.querySelector(dentro)) || bloque).getBoundingClientRect();
    return { id: bloque.dataset.rtBloque, x, y, width, height };
  });

/* Láminas: celdas en filas, repartidas en hojas que caben en una captura. */

/** Coloca las celdas y devuelve cuántas hojas hacen falta. */
export async function repartir(celdas, columnas, alto) {
  await dibujar(`<div class="lamina" style="grid-template-columns:repeat(${columnas},minmax(0,1fr))">${celdas.join("")}</div>`);
  const todas = [...hoja.firstChild.children];
  let [numero, desde] = [0, 0];
  for (const celda of todas) {
    const { top, bottom } = celda.getBoundingClientRect();
    if (bottom - desde > alto - 30 && top > desde) [numero, desde] = [numero + 1, top];
    celda.dataset.hoja = numero;
  }
  return numero + 1;
}

/** Deja a la vista solo una de las hojas. */
export async function ensenar(numero) {
  for (const celda of hoja.firstChild.children) celda.style.display = Number(celda.dataset.hoja) === numero ? "" : "none";
  await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
}
