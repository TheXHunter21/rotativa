# Contribuir a rotativa

Gracias por querer mejorar `rotativa`. Para un cambio grande, abre antes una incidencia y lo comentamos.

El código, los comentarios y los documentos están en español.

## Empezar

Requiere Node 20 o posterior. No hay nada que instalar.

```bash
npm test
npm run demo
```

Otros dos comandos, más lentos, necesitan un navegador:

| Comando | Qué hace |
|---|---|
| `npm run revisar` | Mide cada variante en Chromium, Firefox y WebKit: que nada se corte ni se solape, que `avisos()` diga qué formas no salen y que no haya dos iguales. Con `npm run revisar -- firefox`, solo en ese |
| `npm run laminas` | Dibuja todas las variantes juntas en la carpeta `laminas/`, que no se sube |

No instalan nada: usan los controladores `chromedriver`, `geckodriver` y `WebKitWebDriver` (`safaridriver` en Mac). Si no están en el `PATH`, pon su ruta en `CHROMEDRIVER`, `GECKODRIVER` o `WEBKITDRIVER`, y la del navegador en `CHROME`, `FIREFOX` o `WEBKIT`. En Mac hay que permitirlo antes con `safaridriver --enable`; en Linux sin pantalla, WebKit se abre con `xvfb-run`.

## Mapa del código

Cada archivo solo importa de los que tiene encima, para evitar dependencias circulares.

| Archivo | Responsabilidad |
|---|---|
| `src/datos.js` | Lee, comprueba y escapa valores. `ErrorRotativa` |
| `src/colores.js` | Comprueba los colores, los calcula y mide su contraste |
| `src/marcas.js` | `**negrita**`, `*cursiva*`, enlaces, código, texto secreto y párrafos |
| `src/fuentes.js` | Las fuentes que se pueden elegir y sus direcciones |
| `src/iconos.js` | Los dibujos de los iconos, sin color propio |
| `src/lexico.js` | Parte un código en comentarios, textos, números y palabras, para colorearlo |
| `src/formulas.js` | Convierte las piezas de una fórmula en MathML |
| `src/medidas.js` | Calcula cuánto ocupa un texto, sin mirar la pantalla |
| `src/componentes.js` | Los componentes: funciones puras de objeto a HTML |
| `src/formato.js` | **Única fuente** de los campos, tipos de bloque y opciones de la edición |
| `src/estilo.js` | Convierte colores, fuentes y estilos en variables `--rt-…` |
| `src/plantillas/*.js` | Deciden dónde va cada bloque. Cada una exporta su función y su `ficha` |
| `src/edicion.js` | `renderizar` y el registro `PLANTILLAS` |
| `src/validar.js` | `validar` e `importar` |
| `src/consultas.js` | `avisos` y `fuentesDe` |
| `src/montar.js` | La única función que toca la página |
| `src/rotativa.js` | API pública: solo reexporta |
| `src/rotativa.css` | Estructura. Sin colores ni fuentes escritos a mano |
| `src/papel.css` | Opcional: márgenes de la hoja para toda la página |
| `src/temas/*.css` | Solo variables `--rt-…` y las opciones de `estilo` |
| `herramientas/esquema.js` | Genera `esquema/edicion.schema.json` |
| `herramientas/revisar.js`, `herramientas/laminas.js` | Los comandos `npm run revisar` y `npm run laminas` |
| `herramientas/revision/variantes.js` | Cada bloque con cada forma y opción, y las paletas con las que se prueban |
| `herramientas/revision/piezas.js` | Qué piezas de un bloque tienen que distinguirse y cuánto |
| `herramientas/revision/hoja.js`, `colores.js` | Calculan los colores del CSS sin navegador, para `npm test` |
| `herramientas/revision/navegador.js`, `pagina.*`, `marco.html`, `png.js` | Abren los navegadores, miden en ellos y comparan capturas |
| `demo/ejemplos/*.json` | Publicaciones completas de la plantilla `secciones`. `catalogo.json` enseña cada forma y cada fuente |

## Reglas del código

1. **Sin dependencias ni compilación.** Módulos ES que el navegador carga tal cual.
2. **Todo texto de los datos se escapa.** Usa siempre `leerTexto`, `exigirTexto`, `leerLista` o `leerImagen`; nunca pongas `datos.algo` directamente en el HTML ni conviertas en texto un valor sin comprobar antes su tipo. La única excepción es `rejilla.contenido`, que es HTML de otros componentes. Lo que acabe en un atributo `style` pasa antes por una comprobación cerrada, como `esCodigoColor`, y solo se escriben variables `--rt-…`.
3. **Los componentes son puros.** Sin `document`, fecha actual, azar ni `Intl`: la misma edición produce siempre el mismo HTML.
4. **La edición es JSON.** Sin funciones ni HTML dentro.
5. **Un opcional vacío** (`undefined`, `null` o `""`) equivale a no ponerlo: no deja huecos ni escribe `undefined`. Si falta uno obligatorio, `ErrorRotativa` dice cuál y en qué función.
6. **Nombres públicos en español, sin tildes ni eñes.** Clases CSS con `rt-`; colores, fuentes y medidas con variables `--rt-…`.
7. **Los componentes no llevan márgenes exteriores.** El espacio lo pone quien los coloca. La excepción es `rt-marco`, que reserva sitio para su línea exterior.
8. **Los títulos y párrafos con clase propia llevan `color: inherit` y `margin`**, para que los estilos `h2` o `p` de la página anfitriona no los cambien. Añade también la clase del componente y la de su título a las dos listas del principio de `rotativa.css`, que anulan las demás reglas de la página.
9. **HTML semántico**, `alt` en las imágenes y contraste mínimo de 4,5:1.
10. **No se rompe lo publicado.** Añadir campos opcionales o tipos es compatible. Quitar, renombrar u obligar a algo nuevo rompe las ediciones guardadas: hay que acordarlo antes y subir `VERSION` en `formato.js`, con una conversión desde el formato anterior.

## Añadir un componente

Ejemplo: `encuesta`. Conviene acordar antes, en una incidencia, la llamada, los campos y cuáles son obligatorios.

1. **`src/componentes.js`**: escribe `export function encuesta(datos)` con su comentario JSDoc. Empieza por `exigirObjeto`, lee cada campo con las funciones de `datos.js` y reutiliza otros componentes si encajan.
2. **`src/rotativa.js`**: añádela a la lista exportada.
3. **`src/formato.js`**: añade `encuesta: { … }` a `BLOQUES`, con los mismos campos y obligatorios que la función. Usa `con("…", campo)` para explicar lo que no sea evidente.
   - Si necesitas una clase de campo nueva, defínela en `CLASES` de `validar.js` y de `herramientas/esquema.js`.
   - Si no debe ser un bloque del JSON, como `rejilla`, no la pongas aquí: añádela a `NO_SON_BLOQUES` en `test/coherencia.test.js`.
   - Decide a qué parte afecta su `tamano` y, si admite `fondo`, añádelo a `CON_FONDO`. Si tiene un texto grande, añádelo a `GRANDES` en `src/estilo.js`.
4. **`src/plantillas/clasica.js`**: un tipo nuevo se admite solo en todas las zonas. Revisa si hay que excluirlo de `EN_FILA` y si debe estar en `SE_SEPARAN` (línea de separación encima) o en `ABREN` (sin línea debajo).
5. **`src/rotativa.css`**: estilos con la clase `.rt-encuesta`, para móvil primero y con `@media (min-width: 901px)` para escritorio. Las medidas nuevas van como variables en **todos** los temas; los tamaños de letra, con `calc(16 * var(--rt-unidad))`. Una palabra larguísima no debe salirse, y al imprimir la pieza no debe partirse (`@media print`).
6. **`npm run esquema`**: actualiza el esquema. No lo edites a mano.
7. **`herramientas/revision/variantes.js`**: añade sus datos a `DATOS` y, a `OPCIONES`, las opciones que cambien su dibujo. `npm test` lo exige.
8. **`test/encuesta.test.js`**: al menos un caso normal, uno con opcionales vacíos, uno por obligatorio que falte y uno con HTML malicioso en todos los textos. En `test/validar.test.js`, añade el ejemplo mínimo a `DATOS` y los casos dudosos a `VALIDAS` e `INVALIDAS`.
9. **Demo**: un ejemplo suelto en `demo/componentes.html` con `mostrar("encuesta", […])`, y el bloque dentro de alguna publicación de `demo/ejemplos`. **Cada tipo debe salir en alguna publicación de la demo**, para verlo colocado junto a otros y no solo aislado, y cada `forma`, al menos en `catalogo.json`; `test/coherencia.test.js` lo exige. `demo/edicion.json` no se amplía: es la portada de la 0.1.
10. **Documentos**: `GUIA-IA.md` y `GUIA-IA-SECCIONES.md` (sección `### encuesta: …`, con longitudes recomendadas), `docs/REFERENCIA.md` (ejemplo y tabla de opciones) y `CHANGELOG.md`.

## Añadir una opción de estilo

1. Añade el valor a su lista en `ESTILOS` (`src/formato.js`). El primero es el de por defecto: no cambies ese orden.
2. En cada tema, añade `[data-rt-color="morado"] { --rt-acento: #…; }`.
3. `npm run esquema`, `GUIA-IA.md`, `docs/REFERENCIA.md`, el `<select>` de `demo/index.html` y `CHANGELOG.md`.
4. `test/tema.test.js` comprueba el contraste y cuenta los colores del tema clásico: actualiza ese número.

## Añadir un tema

1. Copia `src/temas/clasico.css` con el nombre nuevo y cambia los valores, sin quitar variables ni opciones.
2. Añade el nombre a `TEMAS` en `src/formato.js`. La página que use el tema debe cargar su archivo CSS; `renderizar` solo lo indica en `data-rt-tema`.
3. `test/tema.test.js` solo mira el tema clásico: amplíalo para que compruebe el contraste del nuevo.
4. `npm run esquema`, `GUIA-IA.md`, `docs/REFERENCIA.md` y `CHANGELOG.md`.

## Añadir una fuente

1. Añádela a `FUENTES` en `src/fuentes.js`. Debe estar en Google Fonts y tener tildes, eñes y signos de apertura.
2. Indica si es solo para títulos (`soloTitulos`), si no tiene negrita (`unGrosor`) y, si sus letras son muy anchas, cuánto ocupan (`ancho` en un título y `letra`, de media, en un texto corrido). Mide también su `interlineado`: el alto de una Ñ más lo que baja una g.
3. `npm run esquema`, `GUIA-IA-SECCIONES.md` (con su uso recomendado), `demo/ejemplos/catalogo.json`, `docs/REFERENCIA.md` y `CHANGELOG.md`.

## Añadir una publicación de ejemplo

1. Guárdala en `demo/ejemplos/nombre.json`, con textos inventados y sin personas reales de actualidad. Sus imágenes van en `demo/img` y se escriben como `img/archivo.svg`, porque la ruta parte de `demo/index.html`.
2. Añádela al selector de `demo/index.html`. Las pruebas comprueban que está en él, que no tiene errores y que sus imágenes existen.

## Añadir una plantilla

1. Crea `src/plantillas/nombre.js` con su función y su `ficha` (`nombre`, `descripcion`, `distribuciones`, `zonas` y `etiquetas`). Toma `clasica.js` como modelo si tiene zonas, o `secciones.js` si no: solo coloca bloques, no los dibuja.
2. Regístrala en `PLANTILLAS`, en `src/edicion.js`, y pon sus estilos en `src/rotativa.css` con la clase `.rt-nombre`.
3. El HTML sigue el orden de lectura del móvil; el CSS recoloca en escritorio. Ningún bloque se pierde al cambiar de distribución ni de plantilla.
4. En `src/formato.js`, añade su nombre a `PLANTILLAS` y sus campos a `EDICIONES`. Añade también su regla a `generarEsquema()`, en `herramientas/esquema.js`, que lanza un error si falta.
5. `etiquetas` describe el uso de la plantilla. La librería todavía no la utiliza.
6. Pruebas, demo, una guía para IA completa por sí sola (añadida a `files` en `package.json`), `docs/REFERENCIA.md` y `CHANGELOG.md`.

## Corregir un fallo

**Cada fallo corregido deja una prueba de toda su familia**, no solo del caso que se vio. Si una sombra no se ve con un fondo, se prueba con todas las formas, fondos y paletas. Casi siempre basta con ampliar `herramientas/revision/variantes.js` o `piezas.js`; si solo se nota en un navegador, `herramientas/revision/pagina.js`.

`PENDIENTES`, en `test/variantes.test.js`, son los fallos de color conocidos y sin arreglar. Al arreglar uno, la prueba pide quitarlo. No se añaden nuevos para que pase.

## Antes de enviar un cambio

- `npm run esquema` actualiza el esquema y `npm test` pasa entero. Las pruebas avisan si falta algún paso.
- La demo se ve bien a 1280, 900 y 390 px: todas las publicaciones, la portada clásica en sus tres distribuciones y los componentes sueltos. Las publicaciones, también en PDF.
- El HTML de las ediciones de la 0.1, la 0.2 y la 0.3 no cambia: `test/compatibilidad.test.js` lo comprueba con los archivos de `test/fijos`, que no se actualizan. Las excepciones son las citas y el código, que cambiaron en la 0.4 y se comparan enteros con `citas-0.4.json` y `codigos-0.4.json`.
- En la portada clásica, el orden de lectura en móvil es noticia principal, derecha, izquierda e inferior.
- El cambio está anotado en `CHANGELOG.md`.

## Publicar una versión

Se usa versionado semántico: un arreglo sube el parche; un añadido compatible, la menor; una ruptura, la mayor (o la menor mientras empiece por 0).

1. Ejecutar `npm run revisar` y `npm run laminas`, y **abrir las láminas y mirarlas todas**. Las pruebas solo encuentran lo que alguien ya pensó en buscar.
2. Actualizar la versión en `package.json` y en las instrucciones de instalación de `README.md` y `demo/pagina.html`.
3. Crear la etiqueta `vX.Y.Z` en GitHub.

`package.json` lleva `"private": true` para evitar una publicación accidental en npm. Al publicar allí por primera vez hay que quitarlo, y cambiar en el README la instalación desde GitHub por `npm install rotativa`.
