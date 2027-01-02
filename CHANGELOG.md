# Cambios

## 0.5.0

Las ediciones guardadas siguen siendo válidas y no hay que tocar nada.

### Qué cambia de aspecto

Solo cambian los recuadros y las definiciones. Lo que ya contrastaba por dentro y por fuera queda igual en todas las paletas de la demo.

| Qué cambia | Por qué | Cómo dejarlo como antes |
|---|---|---|
| La **sombra** automática de un `recuadro` se ve siempre sobre lo que hay fuera. Si se parece al color del recuadro, los separa un hueco de 2 píxeles | Con un fondo oscuro sobre papel claro, o al revés, salía del color del papel | El color de antes, en `colorSombra` |
| El **borde** automático de un `recuadro` o de una `definicion` con fondo toma un tono intermedio si ningún color de la edición contrasta con el fondo y con la página | Salía blanco sobre papel claro: no se veía y el recuadro parecía más pequeño | El color de antes, en `colorBorde` |
| Un texto que no cabía en un **círculo** y salía en un recuadro redondeado puede salir ahora en un círculo, si su columna es ancha | Hay dos tamaños más | `"forma": "redondeado"` |
| Un **círculo** con saltos de línea, con una letra ancha, en negrita o con la línea gruesa puede salir mayor o, si ya no cabe, como un recuadro redondeado | No se contaban: el círculo se alargaba como un huevo y, a veces, el texto tocaba la línea | No se puede |
| En la plantilla `clasica`, un `circular` o un `parche` dibujan los saltos de línea del texto | Ya lo hacían en la plantilla `secciones` | Quita los saltos |

### Lo nuevo

- `recuadro`: en su `estilo`, `colorSombra`, solo para la forma `sombra`. `avisos` dice si casi no se ve, o si el recuadro tiene otra forma.
- `circular` y `parche`: dos tamaños más, de 18,5 y 21 veces su letra. Caben unas 30 palabras en un círculo y unas 25 en un parche, en una columna de 5 o más.
- `avisos` propone un `tamano` menor cuando con él el círculo cabría en su columna.
- Las guías y la referencia dicen cuántas palabras caben de verdad.

## 0.4.1

Las ediciones guardadas siguen siendo válidas y su HTML es el mismo. En pantalla solo cambia la sombra de las tablas.

- Al imprimir la plantilla `secciones` en Chrome y Edge, las hojas ya no quedan medio vacías: una sección se parte si en la hoja caben el título y el primer elemento de cada columna. Con color, el aire se repite en cada hoja y no quedan franjas vacías. En Firefox solo se parten las secciones de una columna, sin color, que empiezan con un título y un texto o una lista. En Safari se imprime como antes.
- Un código no se separa de sus notas si caben juntos en una hoja. En una publicación con muchos códigos con notas puede salir una hoja más que antes.
- Un título de dos renglones ya no se parte entre dos hojas.
- Una sombra avisa de que una tabla sigue a la derecha o a la izquierda, y desaparece al llegar al final de ese lado.

## 0.4.0

Diseños nuevos para los bloques que ya había, y tres bloques más. Todos están en el «Catálogo de diseños» de la demo.

### Qué cambia de aspecto

Las ediciones de la 0.1, la 0.2 y la 0.3 siguen siendo válidas y no hay que tocar nada. Al actualizar, se ven igual salvo esto:

| Qué cambia | Por qué | Cómo dejarlo como antes |
|---|---|---|
| Las **citas** llevan comillas « » y, en la plantilla `secciones`, van en cursiva. Si el texto ya traía comillas, no se repiten | Sin ellas, una cita podía confundirse con un título | `"comillas": false` y, en `estilo`, `"cursiva": false`. En un `articulo`, `comillas` va en su `cita` y `cursiva`, en el estilo del artículo |
| El **código** sale en una caja con su nombre arriba y, en Java, C, C++, Python, JavaScript, SQL, HTML y CSS, con colores. Una sombra avisa de que una línea sigue a la derecha | Se lee mucho mejor, y en móvil no se veía que había más | La caja se queda. En `estilo`, `"cabecera": false` quita el nombre, y sin `lenguaje` ni `archivo` sale sin colores |
| Un texto entre dos `` ` `` o entre `\|\|` en `texto`, `lista` y `tabla` se convierte en **código** o en **texto secreto** | Son las dos marcas nuevas | Quita esos signos del texto. También se leen ya las marcas en el `texto` de `codigo` |
| En la **cabecera en línea**, los datos ocupan como mucho la mitad del ancho | Con muchos autores estrechaban el nombre | No se puede |

Para que el código salga con su letra, JetBrains Mono, la página debe cargar las direcciones de `fuentesDe(edicion)`. Si no, usa la del sistema.

### Bloques nuevos

- `destacado`: un truco, un aviso o una nota, con su icono y su color.
- `plegable`: preguntas que se abren al pulsarlas, sin JavaScript. En papel salen siempre abiertas.
- `definicion`: un término y su significado.

### Diseños nuevos

- `titular`: `antetitulo` y `forma`, con `marcador`, `banda`, `linea` y `numerado`, que numera solo los apartados. Su `estilo` admite `fondo`. Con una fuente que es solo para títulos, el antetítulo usa la de los textos.
- `cita`: `forma`, con comillas grandes, dos globos con la imagen de quien habla, líneas y fondo de color.
- `lista`: seis formas más, `cierre` y puntos con su propia `marca`. Con `marca`, las casillas se pueden marcar.
- `cifra`: `forma`, `segundo`, `entre`, `variacion` y `margen`; en su `estilo`, `colorVariacion`.
- `recuadro`: `forma`, con once dibujos nuevos; en su `estilo`, `colorBorde` y `grosor`. Un círculo en el que no cabe el texto sale como un recuadro redondeado.
- `filete`: `forma`, con diez dibujos nuevos, `texto`, `icono` y `linea`; en su `estilo`, `colorIcono`. `tipo` sigue valiendo.
- `tabla`: `cabeceras`; en su `estilo`, `resaltarFila`, `lineasFilas`, `lineasColumnas`, `borde`, `colorCabecera`, `colorColumna`, `filasAlternas` y `fondo`.
- `codigo`: `archivo` y `notas`, que señalan una línea; en su `estilo`, `tema`, `numeros` y `cabecera`. Su `texto` admite marcas. Al imprimir, una línea larga sigue debajo con un gancho.
- `referencias`: `icono` y `colorIcono` en cada obra.
- 26 iconos propios.
- Quince fuentes: `jetbrains-mono`, `space-mono`, `lexend`, `patrick-hand`, `bungee-shade`, `bungee-inline`, `rampart`, `press-start`, `cutive-mono`, `cabin-sketch`, `bebas`, `dm-serif`, `bangers`, `stardos` y `righteous`. Con las de un solo grosor, `**negrita**` sale con un rotulador.

### Lo demás

- Dos marcas en `texto`, `lista` y `tabla`: `` `código` `` y `||secreto||`, que tapa un texto hasta que se pulsa y en papel deja un hueco para escribir. El campo `secreto` del `estilo` cambia cómo se tapa.
- `avisos` señala las fuentes que son solo para títulos en un texto largo, con el tipo `fuente`; los círculos en los que no cabe el texto y los campos que no se ven sin otra `forma`, con el tipo `forma`; y los colores nuevos que se ven mal.
- `papel.css`, opcional, arregla los márgenes al imprimir desde Firefox.
- Las guías para IA son más compactas y resuelven las dudas que tenían los modelos al usarlas.

## 0.3.1

- En móvil, una foto `rodeada` ocupa toda la columna aunque tenga `ancho`. Antes lo conservaba y quedaba diminuta, con el pie partido en varias líneas. En escritorio y al imprimir no cambia.

## 0.3.0

- `foto` admite `posicion`: a la izquierda, en el centro o a la derecha de la columna, si tiene `ancho` y no va `rodeada`.
- El `estilo` de `grafica` admite `colorDatos`, un color solo para las barras o la línea. `avisos` señala si contrasta menos de 3:1 con su fondo.
- `alternativo` es opcional en `foto`. Sin él, la imagen se dibuja con `alt=""`, en lugar de un error, y `avisos` lo sigue señalando.
- `avisos` ya no dice que se lee mal el texto de un `filete`: solo avisa si la línea casi no se ve, con menos de 1,5:1.
- Las ediciones de la 0.1 y la 0.2 siguen siendo válidas y se ven igual, salvo las fotos sin `alternativo`.

## 0.2.0

- Plantilla `secciones`: secciones con columnas libres, colores, fuentes y estilo por bloque.
- Componentes `encabezado` y `pie`.
- Bloques `texto`, `lista` y `cifra`. Los dos primeros admiten negrita, cursiva y enlaces.
- Bloques `tabla`, con marcas en las celdas, y `grafica`, de barras o de línea.
- Bloques `formula`, en MathML y sin nada externo, `codigo` y `referencias`, que ordena y da formato a la bibliografía.
- La plantilla `secciones` se imprime en A4 con sus columnas, sus colores y el número de página.
- `avisos`, con lo que conviene revisar de una edición, y `fuentesDe`, con las fuentes que necesita.
- `foto` admite `ancho`, `recorte`, `encuadre` y `rodeada`; `filete`, `grosor`.
- Guía para IA de la plantilla `secciones`: `GUIA-IA-SECCIONES.md`.
- Seis publicaciones de ejemplo en la demo.
- Las ediciones de la 0.1 siguen siendo válidas y producen el mismo HTML.

## 0.1.0

Primera versión.

- Diez componentes: `cabecera`, `titular`, `articulo`, `foto`, `cita`, `breve`, `recuadro`, `palabra`, `filete` y `rejilla`.
- Plantilla `clasica`, con tres distribuciones y adaptada al móvil y a la impresión.
- Tema `clasico`, con opciones de color, papel, separador y rótulo.
- `renderizar` y `montar` para dibujar una edición completa.
- `validar` e `importar` para comprobar ediciones, también las escritas por una IA.
- Esquema JSON de la edición y guía para IA.
