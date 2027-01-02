# Referencia de rotativa

## La edición

Una edición es un objeto que se puede guardar como JSON. `renderizar(edicion)` devuelve su HTML; la misma edición produce siempre el mismo.

| Campo | Valores |
|---|---|
| `version` | `1`. Es la versión del formato, no de la librería |
| `plantilla` | `clasica` o [`secciones`](#la-plantilla-secciones). Esta tabla es la de `clasica` |
| `tema` | `clasico` |
| `distribucion` | `tres`, `dos` o `una` |
| `estilo.color` | `azul`, `rojo`, `verde`, `negro` |
| `estilo.papel` | `prensa`, `blanco`, `crema` |
| `estilo.separador` | `grueso`, `fino`, `doble` |
| `estilo.rotulo` | `gotica`, `clasica`, `moderna` |
| `cabecera` | las opciones de `cabecera` |
| `titulosZona.inferior` | título de la franja inferior |
| `bloques` | lista de `{ id, tipo, zona, datos }` |

- **Obligatorios:** `version`, `cabecera` y `bloques`. En los demás, el primer valor es el de por defecto.
- **`tipo`:** `articulo`, `titular`, `foto`, `cita`, `breve`, `recuadro`, `destacado`, `plegable`, `definicion`, `palabra`, `filete`, `texto`, `lista`, `tabla`, `grafica`, `formula`, `codigo`, `referencias` o `cifra`. En `datos` van las opciones del componente con ese nombre.
- **`zona`:** `principal`, `izquierda`, `derecha` o `inferior`. En la distribución `dos`, la izquierda y la derecha se juntan en una columna; en `una`, pasan debajo de la principal. El dato no cambia, así que al volver a `tres` cada bloque recupera su sitio.
- **`id`:** aparece en el HTML como `data-rt-bloque`, para saber qué bloque se ha pulsado.
- **Aspecto automático:** si un `articulo` no indica `nivel`, `columnas` o `capital`, la plantilla los elige según su zona.
- **Errores:** `renderizar` es tolerante. Un bloque con datos mal escritos muestra un aviso en su sitio y el resto se dibuja. Para conocer todos los errores, usa `validar`.

## La plantilla `secciones`

Secciones una debajo de otra, cada una con sus columnas y, en cada columna, los bloques que quieras. Sirve para periódicos, revistas, informes, debates o apuntes. En [`demo/ejemplos`](../demo/ejemplos) hay seis publicaciones completas y `catalogo.json`, con todos los diseños.

```json
{
  "version": 1,
  "plantilla": "secciones",
  "colores": { "principal": "#1746c7", "secundario": "#ffe9a8", "papel": "#ffffff", "tinta": "#10182b" },
  "fuentes": { "titulos": "schibsted", "textos": "stix" },
  "cabecera": { "nombre": "Cuaderno de Ciencias", "edicion": "Curso 2026-27" },
  "secciones": [
    {
      "id": "s1",
      "columnas": [8, 4],
      "fondo": "secundario",
      "contenido": [
        [{ "id": "e1", "tipo": "titular", "datos": { "titulo": "El péndulo" }, "estilo": { "tamano": 58 } }],
        [{ "id": "e2", "tipo": "cita", "datos": { "texto": "La masa no influye" } }]
      ]
    }
  ],
  "pie": { "texto": "Física I" }
}
```

| Campo | Valores |
|---|---|
| `colores` | `principal`, `secundario`, `papel` y `tinta`, cada uno con un código `#rrggbb` |
| `fuentes` | `titulos` y `textos`, con una de estas: `old-standard`, `bodoni`, `caslon`, `garamond`, `source-serif`, `literata`, `stix`, `schibsted`, `bricolage`, `atkinson`, `gotica`, `lexend`, `patrick-hand`, `jetbrains-mono` o `space-mono`. Solo para títulos: `bebas`, `dm-serif`, `bungee-shade`, `bungee-inline`, `rampart`, `cutive-mono`, `press-start`, `cabin-sketch`, `bangers`, `stardos` y `righteous` |
| `cabecera` | las opciones de `encabezado`. Es opcional |
| `cabecera.aspecto` | `disposicion` (`linea`, `izquierda` o `centro`), `tamano` del nombre (12 a 120), `fuente`, `color`, `fondo`, `linea` (grosor de la inferior, de 0 a 12) y `altoLogos` (20 a 160) |
| `secciones` * | lista de secciones; puede estar vacía |
| `pie` | las opciones de `pie`, más `color` y `fondo` |

`distribucion`, `estilo`, `titulosZona` y `bloques` son de la plantilla `clasica` y aquí no existen.

**Una sección:**

| Campo | Valores |
|---|---|
| `id` * | texto distinto en cada sección y en cada bloque. Sale en el HTML como `data-rt-seccion` |
| `columnas` * | de 1 a 4 anchos que suman 12, como `[8, 4]`. Admite decimales |
| `contenido` * | una lista de bloques por columna |
| `fondo` | un color |
| `fondosColumnas` | un color por columna, o `null` |
| `espacio` | `justo`, `normal` (por defecto) o `amplio` |
| `linea` | `true` para separar las columnas con una línea |
| `centrado` | `true` para centrar las columnas en vertical |

En móvil las columnas se apilan en orden. Si hay tres y la central es la más ancha, esa va primero.

**El `estilo` de un bloque.** Todo es opcional:

| Campo | Valores |
|---|---|
| `fuente` | una de la lista de `fuentes` |
| `tamano` | de 12 a 120. En móvil, lo que pasa de 24 se reduce |
| `color` | un color |
| `fondo` | un color. Solo en `recuadro`, `destacado`, `definicion`, `tabla`, `codigo`, `titular` y `cita`. En una `tabla` abarca su título y su nota. En un `codigo` es el de su caja. En un `titular` es el de la banda o el del rotulador, y en una `cita`, el del globo o el de la forma `color`. Sin una de esas formas no se ve |
| `colorIcono` | un color para el icono de un `filete` o de un `destacado`. Sin él, el de la línea o el que le toca a ese icono |
| `colorBorde`, `grosor` | color y grosor, de 1 a 12 píxeles, de la línea de un `recuadro` o de una `definicion`. En las formas `cuaderno` y `doblada`, `colorBorde` es el de los renglones y el del pliegue |
| `colorSombra` | un color para la sombra de un `recuadro` con la forma `sombra`. Sin él, uno de la edición que se vea sobre lo que hay fuera. Si se parece al del recuadro, los separa un hueco fino, también si lo eliges tú |
| `resaltarFila`, `lineasFilas`, `lineasColumnas`, `borde`, `colorCabecera`, `colorColumna`, `filasAlternas` | [los ajustes de una `tabla`](#los-ajustes-de-una-tabla) |
| `colorDatos` | un color para las barras o la línea. Solo en `grafica`. Sin él, usan `color` o, si tampoco está, el `principal` si se lee bien |
| `colorVariacion` | un color para la variación de una `cifra` y su flecha. Sin él, el del texto |
| `secreto` | cómo se ve un [texto secreto](#texto-con-marcas): `tapado` (por defecto), `difuminado` o `hueco`. Solo en los bloques con marcas |
| `tema`, `numeros`, `cabecera` | [los ajustes de un `codigo`](#el-código-con-colores) |
| `alineacion` | `izquierda`, `centro`, `derecha` o `justificado` |
| `negrita`, `cursiva` | `true` o `false` |

`tamano`, `negrita` y `cursiva` afectan a la parte principal del bloque: el título en `titular`, la frase en `cita`, la palabra en `palabra`, el pie en `foto`, el valor en `cifra`, el título en `grafica`, el término en `definicion`, las celdas en `tabla`, la fórmula en `formula`, el código en `codigo` y el texto en `articulo`, `breve`, `recuadro`, `destacado`, `plegable`, `texto`, `lista` y `referencias`. `formula` no cambia de fuente, negrita ni cursiva, porque ahí significan otra cosa.

Con `caslon`, la negrita, la cursiva y los textos usan Libre Caslon Text: la versión de los títulos no tiene negrita propia.

Algunas fuentes nuevas tienen un solo grosor. Con ellas no se inventa la negrita: en los bloques con marcas, lo que va entre `**` sale con un rotulador. La cursiva sí se inclina.

Una `cita` sale en cursiva, salvo con `cursiva: false`. La que va dentro de un `articulo` no tiene estilo propio: se quita con el `cursiva: false` del artículo.

En un `filete` con texto o icono, y en un `titular` con la forma `linea`, la `alineacion` decide a qué lado va la línea.

**Un color** es `principal`, `secundario`, `papel`, `tinta` o un código `#rrggbb`. Si no indicas el del texto, se elige uno que se lea bien sobre su fondo. Si lo indicas, se respeta.

La cabecera y el pie llevan `data-rt-parte="cabecera"` y `data-rt-parte="pie"`.

## Los componentes

Cada componente recibe un objeto y devuelve un texto con HTML. Puedes usarlos sin `renderizar`.

```js
import { articulo, breve, cabecera, cifra, cita, codigo, definicion, destacado, encabezado, filete, formula, foto, grafica, lista, montar, palabra, pie, plegable, recuadro, referencias, rejilla, tabla, texto, titular } from "rotativa";

filete({ forma: "adorno" });

filete({ forma: "icono", icono: "atomo", linea: "doble" });

cabecera({ nombre: "La Gaceta", lugar: "Madrid", fecha: "2026-12-26" });

encabezado({ nombre: "Cuaderno de Ciencias", autor: "Lucía Campos", aspecto: { disposicion: "centro" } });

pie({ texto: "Física I. Curso 2026-27." });

titular({ titulo: "El telescopio Swift caerá a la Tierra", subtitulos: ["Casi 22 años en órbita"], nivel: 1 });

foto({ imagen: "fotos/puente.jpg", alternativo: "Un río crecido bajo un puente", pie: "El río, ayer", credito: "Foto: Ana Ruiz" });

cita({ texto: "Magnífica desolación", autor: "Buzz Aldrin" });

cita({ texto: "Llegué a las nueve y ya no quedaba mesa", autor: "Una estudiante", forma: "globo", imagen: "fotos/retrato.jpg", alternativo: "Retrato" });

breve({ titulo: "Abre la biblioteca", texto: "Tendrá horario ampliado en época de exámenes.", fuente: "Ayuntamiento" });

recuadro({ titulo: "Tal día como hoy", contenido: [{ titulo: "1844", texto: "Se estrena el «Don Juan Tenorio»." }] });

recuadro({ titulo: "Idea clave", contenido: [{ texto: "Una pila devuelve lo último que entró." }], forma: "circular" });

destacado({ icono: "aviso", texto: "**Cuidado.** La pila vacía lanza una excepción." });

plegable({ contenido: [{ titulo: "¿Qué es una cola?", texto: "Una lista en la que sale primero lo que entró primero." }] });

definicion({ termino: "Entropía", detalle: "nombre, Física", texto: "Medida del desorden de un sistema." });

palabra({ palabra: "bonjour", idioma: "fr", pronunciacion: "bon-YUR", significado: "buenos días; hola" });

articulo({ titulo: "Título", parrafos: ["Primer párrafo.", "Segundo párrafo."], columnas: 2, capital: true });

texto({ texto: "Un párrafo con **negrita** y [un enlace](https://ejemplo.es).\n\nOtro párrafo.", columnas: 2 });

lista({ puntos: ["Cuelga la tuerca", "Suéltala **sin empujar**"], forma: "numeros" });

lista({ forma: "casillas", marca: "check", puntos: [{ texto: "Leer el tema", marcada: true }, "Hacer el esquema"] });

tabla({ titulo: "Gases del aire", filas: [["Gas", "Porcentaje"], ["Nitrógeno", "**78 %**"], ["Oxígeno", "21 %"]] });

grafica({ titulo: "Llueve el doble en mayo", datos: [{ nombre: "Abril", valor: "12,5" }, { nombre: "Mayo", valor: "25" }] });

formula({ piezas: [{ pieza: "texto", texto: "E = m c^2" }], texto: "La energía de un cuerpo en reposo." });

codigo({ lenguaje: "Java", codigo: "int suma = a + b;" });

referencias({ titulo: "Bibliografía", lista: [{ autor: "Galilei, G.", anio: 1638, titulo: "Discorsi" }] });

cifra({ valor: "2,01 s", texto: "tarda un péndulo de un metro" });

cifra({ valor: 9, segundo: 10, forma: "proporcion", texto: "estudiantes repasan la noche anterior" });

montar("#noticias", rejilla({ columnas: [2, 1], contenido: [breve({ titulo: "Uno", texto: "…" }), breve({ titulo: "Dos", texto: "…" })] }));
```

### Opciones

Las marcadas con * son obligatorias. Si falta una, o un valor no existe, la función lanza un `ErrorRotativa` que explica cuál.

| Función | Opción | Valor | Por defecto |
|---|---|---|---|
| `filete` | `forma` | `fino`, `grueso`, `doble`, `triple`, `corto`, `adorno`, `puntos`, `guiones`, `onda`, `zigzag`, `suave`, `asteriscos`, `recortable`, `texto` o `icono` | `fino` |
| | `tipo` | nombre antiguo de `forma`, con las cinco que había. Si están los dos, vale `forma` | |
| | `grosor` | de 1 a 12 | el de su forma |
| | `texto` | el que va dentro, solo con la forma `texto`. Sin él sale una línea fina | |
| | `icono` | uno de [los iconos](#los-iconos), solo con la forma `icono` | `estrella` |
| | `linea` | `sencilla`, `doble`, `puntos` o `suave`, solo con la forma `icono` | `sencilla` |
| `cabecera` | `nombre` * | texto | |
| | `lema` | texto del recuadro izquierdo; solo se ve en pantallas anchas | |
| | `aviso` | texto del recuadro derecho; solo se ve en pantallas anchas | |
| | `edicion`, `lugar`, `resumen` | textos de la línea de datos | |
| | `fecha` | `AAAA-MM-DD`; se escribe en español | |
| `encabezado` | `nombre` * | texto | |
| | `lema`, `edicion`, `lugar` | textos | |
| | `autor` | un nombre; la palabra «Por» la pone la librería | |
| | `fecha` | `AAAA-MM-DD`; se escribe en español | |
| | `logos` | lista de `{ imagen, alternativo }`; sin `imagen` no se dibuja | |
| | `aspecto` | `{ disposicion, tamano, linea, altoLogos }`, explicado en [la plantilla `secciones`](#la-plantilla-secciones) | |
| `pie` | `texto` * | texto | |
| | `alineacion` | `izquierda`, `centro`, `derecha` o `justificado` | `centro` |
| `titular` | `titulo` * | texto | |
| | `antetitulo` | texto corto encima del título. Con una fuente que es solo para títulos, sale con la de los textos | |
| | `subtitulos` | lista de textos | |
| | `forma` | `normal`, `marcador`, `banda`, `linea` o `numerado`, explicado en [Titulares numerados](#titulares-numerados) | `normal` |
| | `lado` | `izquierda`, `centro` o `derecha`: dónde va el texto en la forma `linea`. Solo al usar la función suelta: en una edición lo decide la `alineacion` | `centro` en el nivel 1; si no, `izquierda` |
| | `numero` | el que se escribe en la forma `numerado`. Solo al usar la función suelta: en una edición lo pone `renderizar` | |
| | `nivel` | `1` (grande y centrado), `2` o `3`. Generan `h2`, `h3` y `h4` | `1` |
| `foto` | `alternativo` | descripción de la imagen, para quien no puede verla. Sin ella, la imagen lleva `alt=""` y `avisos` lo señala | |
| | `imagen` | dirección `https:` o `http:`, ruta relativa o imagen `data:` que no sea SVG. Sin ella se dibuja un hueco | |
| | `pie`, `credito` | textos | |
| | `ancho` | de 20 a 100, en tanto por ciento | `100` |
| | `recorte` | `16:9`, `4:3`, `1:1`, `3:4` o `21:9` | sin recortar |
| | `encuadre` | `[x, y]`, de 0 a 100: el punto que no debe perderse al recortar | `[50, 50]` |
| | `rodeada` | `izquierda` o `derecha`: lado en el que se coloca para que la rodee el texto que sigue. Sin `ancho`, ocupa la mitad. En móvil no hay sitio para el texto: va sola y ocupa toda la columna, aunque tenga `ancho` | |
| | `posicion` | `izquierda`, `centro` o `derecha`: sitio en la columna de una foto con `ancho`. No actúa si va `rodeada` | `centro` |
| `cita` | `texto` * | texto | |
| | `autor` | texto | |
| | `forma` | `normal`, `comillas-grandes`, `globo`, `globo-borde`, `lineas` o `color` | `normal` |
| | `comillas` | `false` no las añade. Con `true`, se ponen « » si el texto no trae ya sus comillas | `true` |
| | `imagen`, `alternativo` | la de quien habla, como en `foto`. Solo en los dos globos. Es opcional: sin ella, el nombre va debajo | |
| `breve` | `titulo` *, `texto` * | textos | |
| | `fuente` | un nombre | |
| `recuadro` | `titulo` * | texto | |
| | `contenido` * | lista de `{ titulo, texto }`; ese `titulo` es opcional | |
| | `forma` | `doble`, `fino`, `redondeado`, `discontinuo`, `sombra`, `titulo`, `esquinas`, `cuaderno`, `doblada`, `circular`, `parche` o `recortable`, explicado en [Formas de un recuadro](#formas-de-un-recuadro) | `doble` |
| | `marco` | `false` quita la línea. La silueta de la forma y su color no cambian | `true` |
| `destacado` | `texto` * | texto con [marcas](#texto-con-marcas) | |
| | `icono` | uno de [los iconos](#los-iconos). `bombilla`, `aviso`, `informacion` y `chincheta` traen su fondo y su color; los demás usan el secundario | `informacion` |
| `plegable` | `contenido` * | lista de `{ titulo, texto, abierto }`. `titulo` y `texto` son obligatorios, y `texto` admite [marcas](#texto-con-marcas) | |
| | `contenido[].abierto` | `true` si sale ya abierto. Al imprimir se ven todos | `false` |
| `definicion` | `termino` *, `texto` * | textos; el segundo, con [marcas](#texto-con-marcas) | |
| | `detalle` | texto corto bajo el término | |
| `palabra` | `palabra` *, `significado` * | textos | |
| | `idioma` * | código: `ar`, `ca`, `de`, `el`, `en`, `es`, `eu`, `fr`, `gl`, `it`, `ja`, `ko`, `la`, `nl`, `pl`, `pt`, `qu`, `ro`, `ru`, `zh` | |
| | `pronunciacion`, `ejemplo` | textos | |
| `articulo` | `parrafos` * | lista de textos | |
| | `titulo`, `subtitulos`, `nivel` | como en `titular` | |
| | `foto` | `alternativo`, `imagen`, `pie` y `credito`, como en `foto` | |
| | `cita` | las opciones de `cita` y `despuesDe`: número del párrafo tras el que va | a mitad del texto |
| | `columnas` | `1`, `2` o `3`, si caben | `1` |
| | `capital` | `true` o `false` | `false` |
| | `firma` | texto | |
| | `fuentes` | lista de nombres | |
| `texto` | `texto` * | texto con [marcas](#texto-con-marcas) | |
| | `columnas` | `1`, `2` o `3`. En móvil siempre es una | `1` |
| | `capital` | `true` o `false` | `false` |
| `lista` | `puntos` * | lista de textos con [marcas](#texto-con-marcas), o de objetos `{ texto, marca, marcada }` | |
| | `forma` | `puntos`, `numeros`, `romanos`, `letras`, `circulos`, `check`, `equis`, `estrellas` o `casillas` | `puntos` |
| | `cierre` | `punto` o `parentesis`: lo que va tras el número o la letra. No se usa en `circulos` | `parentesis` en `letras`; si no, `punto` |
| | `marca` | `check` o `equis`: con qué se marcan las `casillas` al pulsarlas. Sin `marca`, ni puntos con `marca` o `marcada`, son un dibujo para rellenar en papel | |
| | `puntos[].marca` | `check` o `equis`: la de ese punto, en las formas `check`, `equis` y `casillas` | la de la lista |
| | `puntos[].marcada` | `true` si esa casilla sale ya marcada | `false` |
| `tabla` | `filas` * | lista de filas, y cada fila una lista de textos con [marcas](#texto-con-marcas). Un `\n` empieza línea nueva dentro de la celda. Hasta 20 columnas; las filas cortas se completan con celdas vacías | |
| | `cabeceras` | qué celdas son cabecera: `ambas`, `fila` (la primera fila), `columna` (la primera columna) o `ninguna`. Cambia también lo que dice un lector de pantalla | `ambas` |
| | `titulo`, `nota` | textos | |
| | `resaltable` | `true` permite llegar a cada fila con el teclado o el dedo. Solo al usar la función suelta: en una edición lo decide `resaltarFila` | `false` |
| `grafica` | `datos` * | lista de `{ nombre, valor }`, los dos obligatorios. `valor` es una [cantidad](#cantidades) | |
| | `forma` | `barras` o `linea` | `barras` |
| | `titulo`, `nota` | textos | |
| `formula` | `piezas` * | lista de [piezas](#piezas-de-una-fórmula) | |
| | `texto` | texto | |
| `codigo` | `codigo` * | texto; se respetan sus espacios y saltos de línea | |
| | `lenguaje` | rótulo encima del código, por ejemplo `Java`. También decide [sus colores](#el-código-con-colores) | |
| | `texto` | explicación, con [marcas](#texto-con-marcas) | |
| | `archivo` | nombre del archivo. Va en lugar del lenguaje, con el número de líneas, y la explicación pasa dentro de la caja | |
| | `notas` | lista de `{ linea, texto }`, con [marcas](#texto-con-marcas) en `texto` | |
| | `tema`, `numeros`, `cabecera` | `claro` u `oscuro`; `true` numera las líneas; `false` quita la franja. Solo al usar la función suelta: en una edición van en el `estilo` | `claro`, `false`, `true` |
| `referencias` | `lista` * | lista de `{ autor, anio, titulo, editorial, enlace, icono, colorIcono }`; solo `titulo` es obligatorio. `enlace` empieza por `https://`, `http://` o `mailto:`. Se ordena por autor o, si no hay, por título. `icono` es uno de [los iconos](#los-iconos) y sale gris, salvo que `colorIcono` diga otro color. Si alguna obra lo lleva, las demás le dejan el hueco | |
| | `titulo` | texto | |
| `cifra` | `valor` * | texto, tal como debe verse | |
| | `texto` | texto | |
| | `forma` | `normal`, `decimales` (los decimales y la unidad, pequeños), `proporcion`, `rango` o `cambio` | `normal` |
| | `segundo` | el otro número, en las tres últimas formas. Sin él, sale solo `valor` | |
| | `entre` | lo que va entre los dos números | `de cada` en `proporcion`, `a` en `rango` y una flecha en `cambio` |
| | `variacion` | cuánto cambia, por ejemplo `+12 %`. Va delante de `texto`, con una flecha según su signo | |
| | `margen` | margen de error, por ejemplo `0,02 s`. El signo ± lo pone la librería | |
| `rejilla` | `contenido` * | lista de HTML de otros componentes. **No se escapa** | |
| | `columnas` | número de columnas o proporciones, como `[2, 5, 2]` | una por pieza |
| | `hilos` | `true` o `false` | `true` |

### Texto con marcas

Solo en el `texto` de los bloques `texto`, `destacado`, `plegable`, `definicion` y `codigo`, en el de las `notas` de `codigo`, en los `puntos` de `lista` y en las celdas de `tabla`. En los demás componentes, un asterisco es un asterisco.

| Se escribe | Se ve |
|---|---|
| `**negrita**` | **negrita** |
| `*cursiva*` | *cursiva* |
| `[texto](https://ejemplo.es)` | un enlace. Solo `http://`, `https://` y `mailto:` |
| `` `código` `` | `código`. Dentro no hay más marcas |
| `||secreto||` | un texto tapado, que se abre y se cierra al pulsarlo |

En un `texto`, una línea en blanco separa párrafos y un salto suelto empieza línea nueva. Una marca sin cerrar, o un enlace con otra dirección, se queda como texto. Un asterisco con espacios a los lados, como en `2 * 3`, no cambia.

Las barras dobles tapan solo si van pegadas al texto por dentro y no lo están a una letra por fuera: `a || b || c` y `a||b||c` no cambian. Para escribir algo como `if (x ||y|| z)`, ponlo entre acentos graves. Un secreto funciona con el ratón, el dedo y el teclado, y un lector de pantalla dice «Texto oculto» sin leer la respuesta hasta que se abre. En papel sale siempre un hueco vacío para escribir a mano: algo más ancho que la respuesta y de 25 mm como mínimo, salvo en una columna más estrecha. No sirve para guardar nada privado: la respuesta está en el HTML.

En una casilla que se marca, si el punto lleva un secreto o un enlace, solo responde el cuadro. Así, pulsar el secreto no marca la casilla.

### Formas de un recuadro

- `titulo` pone el título en el borde; `esquinas` dibuja solo dos; `cuaderno` lleva renglones; `doblada`, una esquina doblada; `recortable`, unas tijeras.
- `circular` y `parche` son un círculo que crece con el texto, entre seis tamaños: de 9,5 a 21 veces el de su letra. Si el texto no cabe en el mayor, o el círculo no cabe en su columna, sale un recuadro redondeado: el texto nunca se corta ni toca la línea. `avisos` lo dice.

  | Columna de la plantilla `secciones` | `circular` | `parche` |
  |---|---|---|
  | de 4, hasta el cuarto tamaño | unas 15 palabras | unas 10 |
  | de 5 o más, los seis tamaños | unas 30 palabras | unas 25 |

  Son para un título de dos o tres palabras. Caben menos con saltos de línea, que se dibujan (unos siete renglones cortos en `circular` y seis en `parche`), con una letra ancha, como `jetbrains-mono`, en negrita o con una línea gruesa.
- Bajar el `tamano` ayuda si lo que falta es columna, porque el círculo se mide en letras: con una más pequeña, encoge. En papel, la letra no baja de 12 píxeles. Si el texto no cabe ni en el círculo mayor, no sirve: hay que acortarlo.
- `doblada` y `parche` se ven por su color: sin `fondo`, usan el secundario.

### Los ajustes de una tabla

Van en el `estilo` de su bloque, en la plantilla `secciones`. Cada uno funciona por su cuenta y se pueden juntar.

| Campo | Qué hace |
|---|---|
| `resaltarFila` | `true` resalta la fila al pasar el ratón, al tocarla o al llegar a ella con el tabulador. En papel no se ve |
| `lineasFilas` | `false` quita las líneas entre las filas. La de la cabecera se queda, salvo con `colorCabecera` |
| `lineasColumnas` | `true` pone líneas entre las columnas |
| `borde` | `true` pone una línea alrededor |
| `colorCabecera` | un color para la primera fila, si es cabecera |
| `colorColumna` | un color para la primera columna, si es cabecera |
| `filasAlternas` | `true` pone un fondo suave en una de cada dos filas |
| `fondo` | un color para toda la caja |

El color del texto sobre cada fondo se elige solo.

### Cantidades

En `grafica`, `valor` lleva solo el número, como texto o como número, y se ve tal como se escribe. La unidad va en `titulo` o en `nota`.

| Se escribe | Vale |
|---|---|
| `"2,01"` o `"2.01"` | 2,01 |
| `"1.234,5"` o `"1 234,5"` | mil doscientos treinta y cuatro y medio |
| `"1.000"` | mil: un punto seguido de tres cifras separa miles |
| `"0.125"` | un octavo: ningún millar empieza por cero |

No se admiten negativos. La escala empieza siempre en cero.

### Piezas de una fórmula

`formula` genera MathML, sin nada externo. Cada pieza dice cuál es en `pieza`:

| `pieza` | Campos |
|---|---|
| `texto` | `texto` * |
| `fraccion` | `arriba` *, `abajo` * |
| `raiz` | `dentro` *, `indice` |
| `sumatorio`, `integral` | `desde`, `hasta`, `dentro` * |
| `limite` | `cuando` *, `dentro` |
| `matriz` | `filas` *: lista de filas de huecos, con 20 columnas como máximo |

Cada campo es un **hueco**: otra lista de piezas, con 5 niveles como máximo. Solo cambian `texto`, que es un texto, y `filas`.

En `texto`, `^` eleva y `_` pone subíndice. Afectan a un carácter, a un número (`x^-1`) o a un grupo entre paréntesis, que no se ven: `x^(n − 1)`. Las letras van en cursiva; los números y las funciones (`sen`, `cos`, `ln`, `lím`…), no. También se puede escribir `<=`, `>=`, `!=`, `->`, `*` y `'`.

Un paréntesis cuya pareja está en otra pieza crece hasta abrazar lo que hay en medio: `texto` con `(`, una `fraccion` y `texto` con `)`.

> [!IMPORTANT]
> Las raíces y los paréntesis que crecen necesitan una fuente matemática. Windows y macOS traen una; para que se vea igual en todas partes, carga STIX Two Math:
>
> ```html
> <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=STIX+Two+Math&display=swap">
> ```

### Titulares numerados

En una edición, `renderizar` cuenta los titulares con la forma `numerado` en el orden en que se leen y escribe el número de cada uno según su `nivel`. El número es texto: se copia, se busca y lo leen los lectores de pantalla.

- Los demás titulares no cuentan. La cuenta sigue de una sección a otra.
- El primero siempre es el 1, aunque su nivel sea 2 o 3. Con los niveles 2, 2, 3 y 1 salen 1, 2, 2.1 y 3.
- Saltarse un nivel no deja ceros. Con los niveles 1, 3 y 2 salen 1, 1.1 y 1.2.
- Escribe siempre el `nivel`. Sin él, la plantilla `clasica` elige uno según el sitio, y el número sigue ese.

### El código con colores

Se colorean Java, C, C++, Python, JavaScript, SQL, HTML y CSS, también por sus otros nombres, como `js` o `cpp`. Sin `lenguaje`, se mira la extensión de `archivo`. En cualquier otro lenguaje, el código sale sin colores. Los números de línea y los de las notas no se copian al seleccionar el código.

En su `estilo`, cada ajuste es independiente:

| Campo | Qué hace |
|---|---|
| `tema` | `claro` (por defecto) u `oscuro` |
| `numeros` | con `true`, numera las líneas |
| `cabecera` | con `false`, quita la franja con el lenguaje o el archivo |
| `fondo`, `color` | el de la caja y el de la letra. Se respetan. Con `fondo`, `tema` no cuenta y los demás colores se adaptan para que se lean; solo con `color`, el tema es el que lo deja leer |

Las notas se numeran en el orden en que se escriben, y varias pueden señalar la misma línea. `linea` cuenta desde 1; las líneas en blanco del principio no se ven y no cuentan. Si esa línea no existe, `validar` da un error que dice cuántas hay, y la nota sale debajo sin señalar ninguna.

### Los iconos

Son dibujos propios de la librería y toman el color del texto: `estrella`, `atomo`, `circulo`, `rombo`, `libro`, `documento`, `prensa`, `mundo`, `video`, `birrete`, `balanza`, `datos`, `bombilla`, `aviso`, `informacion`, `chincheta`, `matraz`, `engranaje`, `corazon`, `hoja`, `musica`, `luna`, `codigo`, `check`, `equis` o `tijeras`.

### Lo que no cabe a lo ancho

- En un `titular` con `forma`, la letra encoge hasta que cabe la palabra más larga, con 12 píxeles como mínimo (9 puntos al imprimir). Solo se parte la palabra que ni así cabe. Sin `forma`, solo encoge al imprimir.
- En la forma `linea`, la línea sigue a la última palabra. Si no queda sitio, va debajo. Con el texto en el centro o a la derecha y varios renglones, va siempre debajo.
- Una `tabla` ancha se desplaza dentro de su caja, sin ensanchar la página, con una sombra en cada lado por el que quede contenido. Al imprimir, su letra baja hasta que quepa, con 9 puntos como mínimo; si ni así cabe, se parten las palabras.
- Una `formula` que no cabe reduce su letra hasta un 25 %; si no basta, se desplaza. Un `codigo` ancho se desplaza, con una sombra en el borde mientras quede algo a la derecha, sin cambiar de letra; solo la reduce si los números y las notas no dejaran sitio al código. Al imprimir, los dos siguen en la línea de abajo, menos una matriz, que no se puede partir. En el código, cada renglón que continúa una línea va con sangría y un gancho, y sin número.
- Con nombres largos o muchos datos, las barras de una `grafica` se tumban, con cada nombre encima de su barra, y los textos de una línea se giran. Una línea de muchos datos se desplaza dentro de su caja; si no cabe al imprimir, o tiene unos 30 datos o más, se dibuja con barras tumbadas.

### Las demás funciones

| Función | Qué hace |
|---|---|
| `renderizar(edicion)` | Devuelve el HTML de una edición completa |
| `montar(selector, html)` | Coloca el HTML en un elemento de la página y devuelve ese elemento |
| `validar(edicion)` | Devuelve la lista de errores, vacía si todo está bien |
| `importar(texto)` | Lee el texto de una IA y devuelve `{ edicion, errores }` |
| `avisos(edicion)` | Devuelve una lista de `{ id, tipo, mensaje }` con lo que no es un error, pero conviene revisar |
| `fuentesDe(edicion)` | Devuelve las direcciones de Google Fonts que necesita la edición |
| `fichas` | Lista con el nombre, las distribuciones y las zonas de cada plantilla |
| `ErrorRotativa` | Clase de los errores por datos mal escritos |

**`avisos`** mira seis cosas, que van en `tipo`. `id` es el del bloque o la sección, o `"cabecera"`, `"fuentes"` o `"pie"`:

| `tipo` | Qué avisa |
|---|---|
| `contraste` | un `color` elegido que se lee mal sobre su fondo: menos de 4,5:1, o de 3:1 si `tamano` es 24 o más. También un `colorVariacion` con menos de 4,5:1, un `colorIcono`, también el de una obra, o un `colorDatos` con menos de 3:1 y un `filete`, un `colorBorde` o un `colorSombra` que casi no se ven, con menos de 1,5:1. La sombra se mide solo sobre lo que hay fuera del recuadro. Con una banda, un rotulador o un globo se mira la letra de dentro y la de fuera |
| `forma` | un círculo que no cabe y sale como un recuadro redondeado, en pantalla o solo en papel; o un campo que no se ve porque necesita otra `forma`, como `segundo` en `cifra` o `colorSombra` en `recuadro` |
| `fuente` | una fuente que es solo para títulos en un texto largo |
| `imagen` | una imagen o un logotipo sin poner o sin descripción. La de una `cita` es opcional: solo se pide su descripción si está puesta |
| `hueco` | texto entre corchetes sin completar, como `[tu nombre]`. No cuenta los enlaces, el código ni las fórmulas |
| `vacia` | una sección sin bloques |

**`fuentesDe`** no carga nada. Si hay código, incluye JetBrains Mono; sin ella, se usa la letra de código del sistema. Para enlazar las fuentes de una edición:

```js
for (const direccion of fuentesDe(edicion)) {
  const enlace = document.createElement("link");
  enlace.rel = "stylesheet";
  enlace.href = direccion;
  document.head.append(enlace);
}
```

## Imprimir y guardar en PDF

La plantilla `secciones` se imprime en A4 vertical, con las columnas en su sitio, los fondos de color hasta el borde y el número de página. No hay que cambiar nada en el diálogo de impresión.

- La letra baja al 80 % para que quepa lo mismo que en pantalla, pero nunca de 9 puntos. Los exponentes y subíndices de una fórmula sí son menores.
- Una sección se parte entre dos hojas si en la primera caben el título y el primer elemento de cada columna; si no, pasa entera a la siguiente. Un código va con sus notas si caben juntos en una hoja. Nunca se parten las imágenes, las gráficas, las fórmulas, los recuadros, los destacados, las definiciones ni las filas de una tabla, y la cabecera de la tabla se repite en cada hoja.
- Un `plegable` sale siempre abierto.
- En Firefox solo se parten así las secciones de una columna y sin color que empiezan con un título y un texto o una lista. En Safari, solo las largas.
- El número de página y el color del papel en los márgenes de la hoja solo salen, por ahora, en Chrome y Edge.

**En Firefox,** algunas hojas, a partir de la segunda, pierden los márgenes de la publicación: el contenido se estrecha y los fondos no llegan al borde. Se arregla cargando también `src/papel.css`, que da los mismos márgenes a toda la página:

```html
<link rel="stylesheet" href="src/papel.css">
```

Cárgalo solo si la página contiene nada más que una publicación `secciones`. Cambia los márgenes de todo lo que se imprima en ella, y a la plantilla `clasica` le quitaría los laterales.

`montar` guarda el color del papel en la variable `--rt-hoja` de la raíz, que es de donde lo lee la hoja. Si colocas el HTML por tu cuenta, defínela tú:

```js
document.documentElement.style.setProperty("--rt-hoja", edicion.colores.papel);
```

## Cambiar colores y fuentes

Con `estilo` eliges entre las opciones preparadas. Para usar las tuyas, cambia las variables CSS después de cargar el tema:

```html
<style>
  :root {
    --rt-papel: #fffdf7;
    --rt-acento: #6b1d4e;
    --rt-fuente-titular: "Playfair Display", Georgia, serif;
  }
</style>
```

Los tamaños de letra crecen si el lector aumenta el de su navegador. Si tu página cambia el tamaño de la raíz, como con `html { font-size: 62.5% }`, ajusta la unidad para compensarlo: `--rt-unidad: 0.1rem`.

La librería anula las reglas habituales de tu página para etiquetas como `header`, `main` o `h2`. Las más específicas, como `#contenido h2`, sí le afectan.

Una opción de `estilo` distinta de la de por defecto tiene prioridad sobre tu variable. Estas son las principales; la lista completa está en [`src/temas/clasico.css`](../src/temas/clasico.css).

| Variable | Uso |
|---|---|
| `--rt-papel`, `--rt-papel-fondo` | fondo de la página y de los huecos |
| `--rt-tinta`, `--rt-tinta-suave` | textos; pies y fuentes |
| `--rt-hilo` | líneas finas entre columnas |
| `--rt-acento` | citas y detalles |
| `--rt-fuente-cabecera` | nombre del periódico |
| `--rt-fuente-titular` | titulares |
| `--rt-fuente-texto` | texto de las noticias |
| `--rt-fuente-datos` | fechas, pies y fuentes |

## Seguridad

Todos los textos se escapan antes de entrar en el HTML y las direcciones de las imágenes se validan, así que puedes dibujar datos escritos por otras personas. Un bloque con datos mal escritos se sustituye por un aviso y el resto de la página se dibuja igual.

Hay cosas que dependen de tu página:

- **`rejilla` y `montar` reciben HTML y no lo escapan.** Pásales solo lo que devuelve la librería, nunca un texto de un usuario.
- **Los mensajes de error repiten lo que escribió el usuario.** Muéstralos con `textContent`, no con `innerHTML`.
- **Limita el tamaño** de los textos y archivos que aceptas, por ejemplo a 5 MB. La librería no pone límite.
- **Comprueba los datos también en el servidor** si los guardas: lo que se valida en el navegador se puede saltar.
- **Una imagen de otra web** permite a su dueño saber que alguien ha abierto la página. Si te preocupa, guarda tú las imágenes o limita su origen con una cabecera `Content-Security-Policy`.

## Módulos y archivos locales

Los navegadores no cargan módulos de JavaScript desde un archivo local abierto con doble clic. Con el CDN no hay problema; con una copia local, hace falta un servidor.
