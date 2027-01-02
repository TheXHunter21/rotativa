# rotativa

**Tus datos entran, una publicación sale.** `rotativa` es una librería de JavaScript y CSS que convierte un objeto con textos, imágenes y datos en un periódico, una revista, un informe, un debate o unos apuntes.

![Cinco publicaciones de ejemplo creadas con rotativa: un periódico, una revista, un informe, un debate y unos apuntes](demo/img/publicaciones.png)

- **Sin dependencias ni compilación.** Funciona directamente en el navegador.
- **Diecinueve tipos de bloque:** desde artículos, fotos y citas hasta tablas, gráficas, fórmulas, código con colores, preguntas que se abren y bibliografía. Muchos tienen varias formas.
- **Dos plantillas:** `secciones`, con columnas, colores y fuentes a tu elección, y `clasica`, una portada de prensa.
- **Para pantalla, móvil y papel.** Se imprime o se guarda en PDF, en A4.
- **Preparada para la IA.** Un modelo de lenguaje escribe los datos y la librería los comprueba y los dibuja.

## Ejemplo

```js
import { montar, renderizar } from "rotativa";

const edicion = {
  version: 1,
  plantilla: "secciones",
  colores: { principal: "#1746c7", secundario: "#ffe9a8" },
  cabecera: { nombre: "Cuaderno de Ciencias", fecha: "2026-12-26" },
  secciones: [
    {
      id: "s1",
      columnas: [8, 4], // los anchos suman 12
      fondo: "secundario",
      contenido: [
        [
          { id: "e1", tipo: "titular", datos: { titulo: "Al péndulo le da igual cuánto pesa" } },
          { id: "e2", tipo: "texto", datos: { texto: "Solo cuentan **el largo del hilo** y la gravedad." } },
        ],
        [{ id: "e3", tipo: "cifra", datos: { valor: "2,01 s", texto: "tarda un péndulo de un metro" } }],
      ],
    },
  ],
};

montar("#publicacion", renderizar(edicion));
```

Con `plantilla: "clasica"` sale una portada de periódico: en [`demo/pagina.html`](demo/pagina.html) hay una completa, y en [`demo/ejemplos`](demo/ejemplos), las publicaciones de la imagen y un catálogo con todos los diseños.

![Portada de La Gaceta Lunar, un periódico de ejemplo con la plantilla clasica](demo/img/portada.png)

## Instalación

**En una página web,** desde un CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/TheXHunter21/rotativa@v0.5.0/src/temas/clasico.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/TheXHunter21/rotativa@v0.5.0/src/rotativa.css">
<script type="module">
  import { montar, renderizar } from "https://cdn.jsdelivr.net/gh/TheXHunter21/rotativa@v0.5.0/src/rotativa.js";
</script>
```

**En un proyecto con Node:**

```bash
npm install github:TheXHunter21/rotativa#v0.5.0
```

```js
import { montar, renderizar } from "rotativa";
import "rotativa/temas/clasico.css";
import "rotativa/rotativa.css";
```

Las fuentes son de Google Fonts. `fuentesDe(edicion)` devuelve las direcciones que necesita una edición, para ponerlas en un `<link rel="stylesheet">`; sin ellas se usan las del sistema.

**Para imprimir desde Firefox,** añade `papel.css`, que está junto a `rotativa.css` (con Node, `import "rotativa/papel.css"`). Sin él, Firefox pone sus propios márgenes en algunas hojas. Es opcional y cambia los márgenes de toda la página, así que cárgalo solo si la página contiene nada más que una publicación `secciones`, y nunca con la portada `clasica`.

## Crear una publicación con IA

Dos guías explican el formato a cualquier modelo de lenguaje: [`GUIA-IA-SECCIONES.md`](GUIA-IA-SECCIONES.md) para la plantilla `secciones` y [`GUIA-IA.md`](GUIA-IA.md) para la portada `clasica`. Con una de ellas y unos apuntes, la IA devuelve la edición en JSON, e `importar` la lee y la comprueba:

```js
const { edicion, errores } = importar(respuesta);
if (edicion) montar("#publicacion", renderizar(edicion));
```

Los errores están escritos para que la propia IA pueda corregirlos:

```text
bloques[2].tipo: "noticias" no existe. Usa uno de estos: articulo, titular, foto, cita, breve, recuadro, destacado, plegable, definicion, palabra, filete, texto, lista, tabla, grafica, formula, codigo, referencias, cifra.
```

## Pasar de la 0.3 a la 0.4

Las ediciones ya escritas siguen valiendo, sin tocar nada. Cambia el aspecto de las citas y del código: [aquí está por qué y cómo dejarlos como antes](CHANGELOG.md#qué-cambia-de-aspecto).

## Documentación

- [Referencia](docs/REFERENCIA.md): la edición, los componentes, las opciones, los colores y la seguridad.
- Guías para IA: [`secciones`](GUIA-IA-SECCIONES.md) y [`clasica`](GUIA-IA.md).
- [Esquema JSON](esquema/edicion.schema.json) de la edición.
- [Cambios](CHANGELOG.md) de cada versión.

## Desarrollo

```bash
npm test
npm run demo
```

La demo se abre en `http://localhost:8080`. Requiere Node 20 o posterior. Cómo colaborar está en [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE) © Diego Valer
