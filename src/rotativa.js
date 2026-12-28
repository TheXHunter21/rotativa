// Puerta de entrada de la librería: lo que se exporta aquí es la API pública.

export {
  articulo,
  breve,
  cabecera,
  cita,
  encabezado,
  filete,
  foto,
  palabra,
  pie,
  recuadro,
  rejilla,
  titular,
} from "./componentes.js";
export { ErrorRotativa } from "./datos.js";
export { fichas, renderizar } from "./edicion.js";
export { montar } from "./montar.js";
export { importar, validar } from "./validar.js";
