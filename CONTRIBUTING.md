# Contribuir a rotativa

Gracias por querer mejorar `rotativa`. Para un cambio grande, abre antes una incidencia y lo comentamos.

El código, los comentarios y los documentos están en español.

## Empezar

Requiere Node 20 o posterior. No hay nada que instalar.

```bash
npm test
npm run demo
```

## Mapa del código

Cada archivo solo importa de los que tiene encima, para evitar dependencias circulares.

| Archivo | Responsabilidad |
|---|---|
| `src/datos.js` | Lee, comprueba y escapa valores. `ErrorRotativa` |
| `src/componentes.js` | Los componentes: funciones puras de objeto a HTML |
| `src/formato.js` | **Única fuente** de los campos, tipos de bloque y opciones de la edición |
| `src/plantillas/clasica.js` | Decide dónde va cada bloque. Exporta la función y su `ficha` |
| `src/edicion.js` | `renderizar` y el registro `PLANTILLAS` |
| `src/validar.js` | `validar` e `importar` |
| `src/montar.js` | La única función que toca la página |
| `src/rotativa.js` | API pública: solo reexporta |
| `src/rotativa.css` | Estructura. Sin colores ni fuentes escritos a mano |
| `src/temas/*.css` | Solo variables `--rt-…` y las opciones de `estilo` |
| `herramientas/esquema.js` | Genera `esquema/edicion.schema.json` |

## Reglas del código

1. **Sin dependencias ni compilación.** Módulos ES que el navegador carga tal cual.
2. **Todo texto de los datos se escapa.** Usa siempre `leerTexto`, `exigirTexto`, `leerLista` o `leerImagen`; nunca pongas `datos.algo` directamente en el HTML ni conviertas en texto un valor sin comprobar antes su tipo. La única excepción es `rejilla.contenido`, que es HTML de otros componentes.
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
4. **`src/plantillas/clasica.js`**: un tipo nuevo se admite solo en todas las zonas. Revisa si hay que excluirlo de `EN_FILA` y si debe estar en `SE_SEPARAN` (línea de separación encima) o en `ABREN` (sin línea debajo).
5. **`src/rotativa.css`**: estilos con la clase `.rt-encuesta`, para móvil primero y con `@media (min-width: 901px)` para escritorio. Las medidas nuevas van como variables en **todos** los temas; los tamaños de letra, con `calc(16 * var(--rt-unidad))`. Una palabra larguísima no debe salirse, y al imprimir la pieza no debe partirse (`@media print`).
6. **`npm run esquema`**: actualiza el esquema. No lo edites a mano.
7. **`test/encuesta.test.js`**: al menos un caso normal, uno con opcionales vacíos, uno por obligatorio que falte y uno con HTML malicioso en todos los textos. En `test/validar.test.js`, añade el ejemplo mínimo a `DATOS` y los casos dudosos a `VALIDAS` e `INVALIDAS`.
8. **Demo**: un ejemplo en `demo/componentes.html` con `mostrar("encuesta", […])` y un bloque en `demo/edicion.json`.
9. **Documentos**: `GUIA-IA.md` (sección `### encuesta: …`, con longitudes recomendadas, y el número de tipos), `docs/REFERENCIA.md` (ejemplo y tabla de opciones) y `CHANGELOG.md`.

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

## Añadir una plantilla

1. Crea `src/plantillas/nombre.js` con su función y su `ficha` (`nombre`, `descripcion`, `distribuciones`, `zonas` y `etiquetas`). Toma `clasica.js` como modelo: solo coloca bloques, no los dibuja.
2. Regístrala en `PLANTILLAS`, en `src/edicion.js`, y pon sus estilos en `src/rotativa.css` con la clase `.rt-nombre`.
3. El HTML sigue el orden de lectura del móvil; el CSS recoloca en escritorio. Ningún bloque se pierde al cambiar de distribución ni de plantilla.
4. **La segunda plantilla exige adaptar** lo que hoy supone que solo hay una: `herramientas/esquema.js` (lanza un error que lo recuerda), `TITULOS_ZONA` en `formato.js` y las pruebas que usan `fichas[0]`.
5. `etiquetas` describe el uso de la plantilla. La librería todavía no la utiliza.
6. Pruebas, demo, `GUIA-IA.md`, `docs/REFERENCIA.md` y `CHANGELOG.md`.

## Antes de enviar un cambio

- `npm run esquema` actualiza el esquema y `npm test` pasa entero. Las pruebas avisan si falta algún paso.
- Las dos páginas de la demo se ven bien a 1280, 900 y 390 px, en las tres distribuciones.
- En móvil, el orden de lectura es noticia principal, derecha, izquierda e inferior.
- El cambio está anotado en `CHANGELOG.md`.

## Publicar una versión

Se usa versionado semántico: un arreglo sube el parche; un añadido compatible, la menor; una ruptura, la mayor (o la menor mientras empiece por 0).

1. Actualizar la versión en `package.json` y en las instrucciones de instalación de `README.md` y `demo/pagina.html`.
2. Crear la etiqueta `vX.Y.Z` en GitHub.

`package.json` lleva `"private": true` para evitar una publicación accidental en npm. Al publicar allí por primera vez hay que quitarlo, y cambiar en el README la instalación desde GitHub por `npm install rotativa`.
