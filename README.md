# rotativa

**Tus datos entran, un periódico sale.** `rotativa` es una librería de JavaScript y CSS que convierte un objeto con noticias en una portada de prensa clásica.

![Portada de La Gaceta Lunar, un periódico de ejemplo creado con rotativa](demo/img/portada.png)

- **Sin dependencias ni compilación.** Funciona directamente en el navegador.
- **Diez componentes:** cabecera, titulares, artículos, citas, fotos, breves, recuadros, palabra del día, filetes y rejilla.
- **Tres distribuciones,** adaptadas al móvil y a la impresión.
- **Preparada para la IA.** Un modelo de lenguaje escribe los datos y la librería los comprueba y los dibuja.

## Ejemplo

```js
import { montar, renderizar } from "rotativa";

const edicion = {
  version: 1,
  cabecera: { nombre: "La Gaceta", lugar: "Madrid", fecha: "2026-12-26" },
  bloques: [
    {
      id: "faro",
      tipo: "articulo",
      zona: "principal",
      datos: {
        titulo: "El faro vuelve a encenderse después de veinte años",
        parrafos: ["La luz del faro volvió a verse anoche desde el puerto."],
      },
    },
  ],
};

montar("#periodico", renderizar(edicion));
```

En [`demo/pagina.html`](demo/pagina.html) hay una página completa y lista para usar.

## Instalación

**En una página web,** desde un CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/TheXHunter21/rotativa@v0.1.0/src/temas/clasico.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/TheXHunter21/rotativa@v0.1.0/src/rotativa.css">
<script type="module">
  import { montar, renderizar } from "https://cdn.jsdelivr.net/gh/TheXHunter21/rotativa@v0.1.0/src/rotativa.js";
</script>
```

**En un proyecto con Node:**

```bash
npm install github:TheXHunter21/rotativa#v0.1.0
```

```js
import { montar, renderizar } from "rotativa";
import "rotativa/temas/clasico.css";
import "rotativa/rotativa.css";
```

Las fuentes del tema clásico son de Google Fonts. El enlace para cargarlas está en [`demo/pagina.html`](demo/pagina.html); sin ellas se usan las del sistema.

## Crear un periódico con IA

[`GUIA-IA.md`](GUIA-IA.md) explica el formato a cualquier modelo de lenguaje. Con esa guía y unos apuntes, la IA devuelve la edición en JSON, e `importar` la lee y la comprueba:

```js
const { edicion, errores } = importar(respuesta);
if (edicion) montar("#periodico", renderizar(edicion));
```

Los errores están escritos para que la propia IA pueda corregirlos:

```text
bloques[2].tipo: "noticias" no existe. Usa uno de estos: articulo, titular, foto, cita, breve, recuadro, palabra, filete.
```

## Documentación

- [Referencia](docs/REFERENCIA.md): la edición, los componentes, las opciones, los colores y la seguridad.
- [Guía para IA](GUIA-IA.md): el formato, explicado a un modelo de lenguaje.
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
