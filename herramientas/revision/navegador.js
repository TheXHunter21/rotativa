// Abre un navegador de verdad con el protocolo WebDriver, que entienden todos: no hay que instalar nada de npm, solo el
// controlador de cada uno. Se buscan en el PATH o en CHROMEDRIVER, GECKODRIVER y WEBKITDRIVER; el navegador, en CHROME,
// FIREFOX y WEBKIT si no está en su sitio de siempre.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { FUENTES } from "../../src/fuentes.js";

const RAIZ = new URL("../../", import.meta.url);
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml" };

const primero = (...rutas) => rutas.find((ruta) => ruta && existsSync(ruta));

const NAVEGADORES = {
  chromium: {
    controlador: () => process.env.CHROMEDRIVER ?? "chromedriver",
    argumentos: (puerto) => [`--port=${puerto}`],
    opciones: () => ({ "goog:chromeOptions": { args: ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--force-color-profile=srgb"], ...conBinario(primero(process.env.CHROME, "/opt/pw-browsers/chromium")) } }),
  },
  firefox: {
    controlador: () => process.env.GECKODRIVER ?? "geckodriver",
    argumentos: (puerto) => ["--port", String(puerto), "--websocket-port", String(puerto + 1000)],
    opciones: () => ({ "moz:firefoxOptions": { args: ["-headless"], ...conBinario(process.env.FIREFOX) } }),
  },
  webkit: {
    // En Mac, el de Safari. En Linux, el de WebKitGTK, que necesita una pantalla: sirve la de xvfb-run.
    controlador: () => process.env.WEBKITDRIVER ?? (process.platform === "darwin" ? "safaridriver" : "WebKitWebDriver"),
    argumentos: (puerto) => (process.platform === "darwin" ? ["-p", String(puerto)] : [`--port=${puerto}`]),
    opciones: () => {
      const binario = primero(process.env.WEBKIT, "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser");
      return binario ? { "webkitgtk:browserOptions": { binary: binario, args: ["--automation"] } } : {};
    },
  },
};

const conBinario = (ruta) => (ruta ? { binary: ruta } : {});

export const NOMBRES = Object.keys(NAVEGADORES);

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

/** Fuentes de Google servidas desde aquí: así los tres navegadores usan las mismas y se sabe si faltan. */
async function leerFuentesDeGoogle() {
  const agente = { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36" };
  const hojas = await Promise.all(Object.values(FUENTES).map(async ({ direccion }) => (await fetch(direccion, { headers: agente })).text()));
  return hojas.join("\n").replaceAll("https://fonts.gstatic.com/", "/gstatic/");
}

/** Sirve la carpeta del proyecto en un puerto libre y devuelve { direccion, conFuentes, cerrar }. */
async function servir() {
  const fuentes = await leerFuentesDeGoogle().catch(() => "");
  const guardadas = new Map();
  const traer = (ruta) => {
    if (!guardadas.has(ruta)) guardadas.set(ruta, fetch(`https://fonts.gstatic.com/${ruta}`).then(async (una) => Buffer.from(await una.arrayBuffer())));
    return guardadas.get(ruta);
  };
  const servidor = createServer(async (peticion, respuesta) => {
    const { pathname } = new URL(peticion.url, "http://localhost");
    try {
      const esFuente = pathname.startsWith("/gstatic/");
      const cuerpo = pathname === "/fuentes.css" ? fuentes : esFuente ? await traer(pathname.slice("/gstatic/".length)) : await readFile(new URL(`.${pathname}`, RAIZ));
      respuesta.writeHead(200, { "content-type": esFuente ? "font/woff2" : TIPOS[extname(pathname)] ?? "application/octet-stream" }).end(cuerpo);
    } catch {
      respuesta.writeHead(404).end();
    }
  });
  await new Promise((listo) => servidor.listen(0, "127.0.0.1", listo));
  return {
    direccion: `http://127.0.0.1:${servidor.address().port}`,
    conFuentes: fuentes !== "",
    cerrar: () => { servidor.closeAllConnections(); servidor.close(); },
  };
}

let puertoLibre = 9500 + (process.pid % 400);

/**
 * Abre un navegador en la página de revisión.
 *
 * @param {"chromium"|"firefox"|"webkit"} nombre
 * @returns {Promise<{version: string, conFuentes: boolean, medidas: Function, ventana: Function, llamar: Function, captura: Function, cerrar: Function}>}
 */
export async function abrir(nombre) {
  const { controlador, argumentos, opciones } = NAVEGADORES[nombre];
  const puerto = puertoLibre++;
  const proceso = spawn(controlador(), argumentos(puerto), { stdio: "ignore" });
  let fallo = null;
  proceso.on("error", (error) => (fallo = error));
  const pedir = async (metodo, ruta, cuerpo) => {
    const respuesta = await fetch(`http://127.0.0.1:${puerto}${ruta}`, { method: metodo, headers: { "content-type": "application/json" }, ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}) });
    const { value } = await respuesta.json();
    if (!respuesta.ok) throw new Error(`${nombre}: ${value.error}: ${String(value.message).slice(0, 400)}`);
    return value;
  };
  for (let i = 0; i < 60; i++) {
    await esperar(100);
    if (fallo) throw new Error(`No encuentro ${controlador()}, el controlador de ${nombre}. Instálalo o indica su ruta.`);
    if (await pedir("GET", "/status").then(() => true, () => false)) break;
  }
  const servidor = await servir();
  try {
    const sesion = await pedir("POST", "/session", { capabilities: { alwaysMatch: opciones() } });
    const base = `/session/${sesion.sessionId}`;
    await pedir("POST", `${base}/timeouts`, { script: 120000, pageLoad: 60000 });
    await pedir("POST", `${base}/url`, { url: `${servidor.direccion}/herramientas/revision/marco.html` });
    const ejecutar = (script, ...args) => pedir("POST", `${base}/execute/sync`, { script, args });
    const entrar = () => pedir("POST", `${base}/frame`, { id: 0 });
    await entrar();
    const llamar = async (funcion, ...datos) => {
      const guion = `const fin = arguments[arguments.length - 1]; window.lista.then((m) => m[arguments[0]](...arguments[1])).then((valor) => fin({ valor }), (error) => fin({ error: String(error.stack || error) }));`;
      const { valor, error } = await pedir("POST", `${base}/execute/async`, { script: guion, args: [funcion, datos] });
      if (error) throw new Error(`${nombre}: ${error}`);
      return valor;
    };
    return {
      version: `${sesion.capabilities.browserName} ${sesion.capabilities.browserVersion}`,
      conFuentes: servidor.conFuentes,
      llamar,
      /** Cambia el tamaño de la página que se revisa. */
      medidas: async (ancho, alto) => {
        await pedir("POST", `${base}/frame`, { id: null });
        await ejecutar("const { style } = document.querySelector('#marco'); style.width = arguments[0] + 'px'; style.height = arguments[1] + 'px';", ancho, alto);
        await entrar();
      },
      /** La ventana entera, para las capturas. */
      ventana: (ancho, alto) => pedir("POST", `${base}/window/rect`, { width: ancho, height: alto }),
      captura: async () => Buffer.from(await pedir("GET", `${base}/screenshot`), "base64"),
      cerrar: async () => {
        await pedir("DELETE", base).catch(() => {});
        proceso.kill();
        servidor.cerrar();
      },
    };
  } catch (error) {
    proceso.kill();
    servidor.cerrar();
    throw error;
  }
}
