// Servidor mínimo para ver la demo en local: los módulos ES no cargan con doble clic (file://).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const RAIZ = new URL("../", import.meta.url);
const PUERTO = Number(process.env.PORT) || 8080;
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

createServer(async (peticion, respuesta) => {
  try {
    const { pathname } = new URL(peticion.url, "http://localhost");
    if (pathname === "/") {
      respuesta.writeHead(302, { Location: "/demo/index.html" }).end();
      return;
    }
    const archivo = await readFile(new URL(`.${pathname}`, RAIZ));
    respuesta.writeHead(200, { "Content-Type": TIPOS[extname(pathname)] ?? "application/octet-stream" });
    respuesta.end(archivo);
  } catch {
    respuesta.writeHead(404).end("No encontrado");
  }
}).listen(PUERTO, "127.0.0.1", () => {
  console.log(`Demo en http://localhost:${PUERTO}`);
});
