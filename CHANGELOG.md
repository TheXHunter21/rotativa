# Cambios

## Sin publicar

- Quince fuentes nuevas: `jetbrains-mono`, `space-mono`, `lexend`, `patrick-hand`, `bungee-shade`, `bungee-inline`, `rampart`, `press-start`, `cutive-mono`, `cabin-sketch`, `bebas`, `dm-serif`, `bangers`, `stardos` y `righteous`. Con las de un solo grosor, `**negrita**` sale con un rotulador.
- `titular` admite `antetitulo` y `forma`: `marcador`, `banda`, `linea` y `numerado`, que numera solo los apartados.
- `filete` admite `forma`, con diez dibujos nuevos, `texto`, `icono` y `linea`. `tipo` sigue valiendo.
- 26 iconos propios.
- **Cambia el aspecto de las citas ya publicadas:** llevan comillas « » y, en la plantilla `secciones`, van en cursiva. Si el texto ya trae sus comillas, no se repiten. Para dejarlas como antes, `comillas: false` y, en `estilo`, `cursiva: false`.
- `cita` admite `forma`, con comillas grandes, dos globos con la imagen de quien habla, líneas y fondo de color.
- `lista` admite seis formas más, `cierre` y puntos con su propia `marca`. Con `marca`, las casillas se pueden marcar.
- `cifra` admite `forma`, `segundo`, `entre`, `variacion` y `margen`.
- `recuadro` admite `forma`, con once dibujos nuevos, y en su `estilo`, `colorBorde` y `grosor`. Un círculo en el que no cabe el texto sale como un recuadro redondeado.
- Tres bloques nuevos: `destacado`, con cuatro iconos que traen su color; `plegable`, que se abre sin JavaScript y en papel sale siempre abierto; y `definicion`.
- `tabla` admite `cabeceras` y, en su `estilo`, `resaltarFila`, `lineasFilas`, `lineasColumnas`, `borde`, `colorCabecera`, `colorColumna`, `filasAlternas` y `fondo`.
- **Cambia el aspecto del código ya publicado:** sale con colores en Java, C, C++, Python, JavaScript, SQL, HTML y CSS, en una caja blanca y con la letra JetBrains Mono, si la página la carga. Su `texto` admite marcas. Al imprimir, una línea larga sigue debajo con un gancho.
- `codigo` admite `archivo` y `notas`, que señalan una línea, y en su `estilo`, `tema`, `numeros` y `cabecera`.
- Las obras de `referencias` admiten `icono` y `colorIcono`.
- Dos marcas nuevas en `texto`, `lista` y `tabla`: `` `código` `` y `||secreto||`, que tapa un texto hasta que se pulsa y en papel deja un hueco para escribir. **Un texto ya publicado que tuviera algo escrito así cambia.**
- El `estilo` admite `secreto` y, en `cifra`, `colorVariacion`; el de `cita`, `fondo`.
- El `estilo` de `titular` admite `fondo`, y el de `filete`, `colorIcono`.
- `avisos` señala las fuentes que son solo para títulos en un texto largo, con el tipo `fuente`; los círculos que no caben, con el tipo `forma`; y los colores nuevos que se ven mal.
- `papel.css`, opcional, arregla los márgenes al imprimir desde Firefox.
- En la cabecera en línea, los datos ocupan como mucho la mitad del ancho. Antes, con muchos autores, estrechaban el nombre.
- Las ediciones anteriores siguen siendo válidas y se ven igual, salvo esas cabeceras, las citas, el código y las marcas nuevas.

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
