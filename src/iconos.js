// Los iconos de la librería: una sola lista, que comparten todas las piezas que llevan uno.
//
// Son dibujos propios, en una cuadrícula de 24 por 24 y con el color del texto (currentColor).
// Cada uno se llama como el objeto dibujado, sin tildes.

const lleno = (dibujo) => `<g fill="currentColor" stroke="none">${dibujo}</g>`;

const ELIPSE = '<ellipse cx="12" cy="12" rx="10" ry="3.9"';

const DIBUJOS = {
  estrella: '<path d="M12 3.2L14.5 9.4L21.1 9.8L16 14.1L17.6 20.6L12 17L6.4 20.6L8 14.1L2.9 9.8L9.5 9.4z"/>',
  atomo: `${ELIPSE}/>${ELIPSE} transform="rotate(60 12 12)"/>${ELIPSE} transform="rotate(120 12 12)"/>` + lleno('<circle cx="12" cy="12" r="1.8"/>'),
  circulo: '<circle cx="12" cy="12" r="6.5"/>',
  rombo: '<path d="M12 3.5L20.5 12L12 20.5L3.5 12z"/>',
  libro: '<path d="M19 17V3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21H19M5 18.5A2.5 2.5 0 0 1 7.5 17H19M9.5 7.5h5"/>',
  documento: '<path d="M13.5 3H5v18h14V8.5zM13.5 3v5.5H19M8.5 12.5h7M8.5 16.5h4"/>',
  prensa: '<path d="M3 4.5h18v15H3zM6.5 8.5h11M14 12.5h3.5M14 16h3.5"/>' + lleno('<path d="M6 11.5h5v5.5H6z"/>'),
  mundo: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  video: '<rect x="2.5" y="5" width="19" height="14" rx="3"/>' + lleno('<path d="M10 8.5v7l6-3.5z"/>'),
  birrete: '<path d="M12 4.5L22 9.5L12 14.5L2 9.5zM6 11.5v5c3 2.7 9 2.7 12 0v-5M22 9.5v6"/>',
  balanza: '<path d="M12 3v17.5M7.5 20.5h9M4.5 6.5h15M4.5 6.5L1.5 13.5h6zM19.5 6.5L16.5 13.5h6z"/>',
  datos: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 3.7 15 3.7 15 0v-13M4.5 12c0 3.7 15 3.7 15 0"/>',
  bombilla: '<path d="M9 17c0-2.6-3.2-3.9-3.2-7.8a6.2 6.2 0 0 1 12.4 0C18.2 13.1 15 14.4 15 17zM9.5 20.8h5"/>',
  aviso: '<path d="M12 3.5L22 20.5H2zM12 10v4.5M12 17.4v.1"/>',
  informacion: '<circle cx="12" cy="12" r="9"/><path d="M12 11.5v5M12 7.6v.1"/>',
  chincheta: '<path d="M8 3h8M9.5 3v6.5L6.5 14h11l-3-4.5V3M12 14v7"/>',
  matraz: '<path d="M8.5 3h7M10 3v6.5L4 19a1.4 1.4 0 0 0 1.2 2h13.6a1.4 1.4 0 0 0 1.2-2L14 9.5V3M7 15h10"/>',
  engranaje: '<path d="M10.3 5.3L10.5 2.3L13.5 2.3L13.7 5.3L15.6 6.1L17.8 4.1L19.9 6.2L17.9 8.4L18.7 10.3L21.7 10.5L21.7 13.5L18.7 13.7L17.9 15.6L19.9 17.8L17.8 19.9L15.6 17.9L13.7 18.7L13.5 21.7L10.5 21.7L10.3 18.7L8.4 17.9L6.2 19.9L4.1 17.8L6.1 15.6L5.3 13.7L2.3 13.5L2.3 10.5L5.3 10.3L6.1 8.4L4.1 6.2L6.2 4.1L8.4 6.1z"/><circle cx="12" cy="12" r="2.8"/>',
  corazon: '<path d="M12 20.5L4 12.3A5 5 0 0 1 12 6.3A5 5 0 0 1 20 12.3z"/>',
  hoja: '<path d="M5 19C2.5 9.5 9 3.5 20.5 3.5C20.5 15 14.5 21.5 5 19zM3 21L13.5 10.5"/>',
  musica: '<path d="M9 17.5V5.5L20 3v12.5"/>' + lleno('<ellipse cx="6.3" cy="17.8" rx="3.5" ry="2.9"/><ellipse cx="17.3" cy="15.8" rx="3.5" ry="2.9"/>'),
  luna: '<path d="M20.5 14.5A9 9 0 1 1 9.5 3.5A7.2 7.2 0 0 0 20.5 14.5z"/>',
  codigo: '<path d="M7.5 6.5L2 12l5.5 5.5M16.5 6.5L22 12l-5.5 5.5M13.8 4.5l-3.6 15"/>',
  check: '<path d="M4 12.8l5.2 5.2L20 6.5"/>',
  equis: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
  tijeras: '<circle cx="5.5" cy="6.5" r="2.8"/><circle cx="5.5" cy="17.5" r="2.8"/><path d="M8 8L21.5 17.5M8 16L21.5 6.5"/>',
};

export const ICONOS = Object.keys(DIBUJOS);

/** Escribe un icono de la lista. Es un adorno: los lectores de pantalla lo ignoran. */
export function dibujarIcono(nombre) {
  return (
    '<svg class="rt-icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DIBUJOS[nombre]}</svg>`
  );
}
