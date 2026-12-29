// montar: la única función que toca la página.

import { ErrorRotativa } from "./datos.js";

/**
 * Coloca el HTML dentro de un elemento de la página, sustituyendo lo que hubiera.
 * Si es una edición de la plantilla secciones, guarda su color de papel en --rt-hoja, en la raíz: es el único
 * sitio del que lo puede leer la hoja impresa para pintar también sus márgenes.
 *
 * @param {string|Element} selector selector CSS, por ejemplo "#periodico", o el propio elemento
 * @param {string} html lo que devuelven los componentes o renderizar()
 * @returns {Element} el elemento, por si quieres seguir usándolo
 */
export function montar(selector, html) {
  const elemento = typeof selector === "string" ? document.querySelector(selector) : selector;
  if (!elemento) {
    throw new ErrorRotativa(`montar: no hay ningún elemento "${selector}" en la página.`);
  }
  elemento.innerHTML = html;
  const papel = elemento.querySelector?.(".rt-secciones")?.parentElement.style.getPropertyValue("--rt-papel");
  if (papel) elemento.ownerDocument.documentElement.style.setProperty("--rt-hoja", papel);
  return elemento;
}
