// Lee una captura PNG de un navegador (8 bits por canal, sin entrelazar) y compara trozos de ella.

import { inflateSync } from "node:zlib";

/** @returns {{ancho: number, alto: number, canales: number, puntos: Buffer}} */
export function leerPng(archivo) {
  const [ancho, alto, tipo] = [archivo.readUInt32BE(16), archivo.readUInt32BE(20), archivo[25]];
  const canales = { 2: 3, 6: 4 }[tipo];
  if (archivo[24] !== 8 || !canales || archivo[28] !== 0) throw new Error("Esta captura no es un PNG de 8 bits sin entrelazar.");
  const datos = [];
  for (let i = 8; i < archivo.length; ) {
    const largo = archivo.readUInt32BE(i);
    if (archivo.toString("latin1", i + 4, i + 8) === "IDAT") datos.push(archivo.subarray(i + 8, i + 8 + largo));
    i += largo + 12;
  }
  const crudo = inflateSync(Buffer.concat(datos));
  const fila = ancho * canales;
  const puntos = Buffer.alloc(fila * alto);
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (fila + 1)];
    for (let x = 0; x < fila; x++) {
      const a = x >= canales ? puntos[y * fila + x - canales] : 0;
      const b = y > 0 ? puntos[(y - 1) * fila + x] : 0;
      const c = x >= canales && y > 0 ? puntos[(y - 1) * fila + x - canales] : 0;
      const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
      const previsto = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filtro];
      puntos[y * fila + x] = crudo[y * (fila + 1) + 1 + x] + previsto;
    }
  }
  return { ancho, alto, canales, puntos };
}

const LADO = 64;

/** Un trozo de la captura, reducido a una cuadrícula fija: así se comparan dos formas de distinto tamaño. */
export function reducir({ ancho, alto, canales, puntos }, caja) {
  const celdas = new Float64Array(LADO * LADO * 3);
  const [x0, y0] = [Math.max(0, Math.round(caja.x)), Math.max(0, Math.round(caja.y))];
  const [w, h] = [Math.min(Math.round(caja.width), ancho - x0), Math.min(Math.round(caja.height), alto - y0)];
  for (let j = 0; j < LADO; j++) {
    for (let i = 0; i < LADO; i++) {
      const [desdeX, hastaX] = [Math.floor((i * w) / LADO), Math.max(Math.floor((i * w) / LADO) + 1, Math.floor(((i + 1) * w) / LADO))];
      const [desdeY, hastaY] = [Math.floor((j * h) / LADO), Math.max(Math.floor((j * h) / LADO) + 1, Math.floor(((j + 1) * h) / LADO))];
      let cuantos = 0;
      for (let y = desdeY; y < hastaY; y++) {
        for (let x = desdeX; x < hastaX; x++) {
          const punto = ((y0 + y) * ancho + x0 + x) * canales;
          for (let k = 0; k < 3; k++) celdas[(j * LADO + i) * 3 + k] += puntos[punto + k];
          cuantos++;
        }
      }
      for (let k = 0; k < 3; k++) celdas[(j * LADO + i) * 3 + k] /= cuantos;
    }
  }
  return { celdas, proporcion: w / h };
}

/** Parte de las celdas que cambian a la vista entre dos trozos reducidos, de 0 a 1. */
export function diferencia(uno, otro) {
  let distintas = 0;
  for (let i = 0; i < uno.celdas.length; i += 3) {
    if (Math.max(...[0, 1, 2].map((k) => Math.abs(uno.celdas[i + k] - otro.celdas[i + k]))) > 14) distintas++;
  }
  return distintas / (uno.celdas.length / 3);
}
