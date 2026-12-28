// Puerta de entrada de la librería: lo que se exporta aquí es la API pública.

export {
  articulo,
  breve,
  cabecera,
  cifra,
  cita,
  encabezado,
  filete,
  foto,
  grafica,
  lista,
  palabra,
  pie,
  recuadro,
  rejilla,
  tabla,
  texto,
  titular,
} from "./componentes.js";
export { ErrorRotativa } from "./datos.js";
export { fichas, renderizar } from "./edicion.js";
export { montar } from "./montar.js";
export { importar, validar } from "./validar.js";
