# Referencia de rotativa

## La edición

Una edición es un objeto que se puede guardar como JSON. `renderizar(edicion)` devuelve su HTML; la misma edición produce siempre el mismo.

| Campo | Valores |
|---|---|
| `version` | `1`. Es la versión del formato, no de la librería |
| `plantilla` | `clasica` |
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
- **`tipo`:** `articulo`, `titular`, `foto`, `cita`, `breve`, `recuadro`, `palabra` o `filete`. En `datos` van las opciones del componente con ese nombre.
- **`zona`:** `principal`, `izquierda`, `derecha` o `inferior`. En la distribución `dos`, la izquierda y la derecha se juntan en una columna; en `una`, pasan debajo de la principal. El dato no cambia, así que al volver a `tres` cada bloque recupera su sitio.
- **`id`:** aparece en el HTML como `data-rt-bloque`, para saber qué bloque se ha pulsado.
- **Aspecto automático:** si un `articulo` no indica `nivel`, `columnas` o `capital`, la plantilla los elige según su zona.
- **Errores:** `renderizar` es tolerante. Un bloque con datos mal escritos muestra un aviso en su sitio y el resto se dibuja. Para conocer todos los errores, usa `validar`.

## Los componentes

Cada componente recibe un objeto y devuelve un texto con HTML. Puedes usarlos sin `renderizar`.

```js
import { articulo, breve, cabecera, cita, filete, foto, montar, palabra, recuadro, rejilla, titular } from "rotativa";

filete({ tipo: "adorno" });

cabecera({ nombre: "La Gaceta", lugar: "Madrid", fecha: "2026-12-26" });

titular({ titulo: "El telescopio Swift caerá a la Tierra", subtitulos: ["Casi 22 años en órbita"], nivel: 1 });

foto({ imagen: "fotos/puente.jpg", alternativo: "Un río crecido bajo un puente", pie: "El río, ayer", credito: "Foto: Ana Ruiz" });

cita({ texto: "Magnífica desolación", autor: "Buzz Aldrin" });

breve({ titulo: "Abre la biblioteca", texto: "Tendrá horario ampliado en época de exámenes.", fuente: "Ayuntamiento" });

recuadro({ titulo: "Tal día como hoy", contenido: [{ titulo: "1844", texto: "Se estrena el «Don Juan Tenorio»." }] });

palabra({ palabra: "bonjour", idioma: "fr", pronunciacion: "bon-YUR", significado: "buenos días; hola" });

articulo({ titulo: "Título", parrafos: ["Primer párrafo.", "Segundo párrafo."], columnas: 2, capital: true });

montar("#noticias", rejilla({ columnas: [2, 1], contenido: [breve({ titulo: "Uno", texto: "…" }), breve({ titulo: "Dos", texto: "…" })] }));
```

### Opciones

Las marcadas con * son obligatorias. Si falta una, o un valor no existe, la función lanza un `ErrorRotativa` que explica cuál.

| Función | Opción | Valor | Por defecto |
|---|---|---|---|
| `filete` | `tipo` | `fino`, `grueso`, `doble`, `corto`, `adorno` | `fino` |
| `cabecera` | `nombre` * | texto | |
| | `lema` | texto del recuadro izquierdo; solo se ve en pantallas anchas | |
| | `aviso` | texto del recuadro derecho; solo se ve en pantallas anchas | |
| | `edicion`, `lugar`, `resumen` | textos de la línea de datos | |
| | `fecha` | `AAAA-MM-DD`; se escribe en español | |
| `titular` | `titulo` * | texto | |
| | `subtitulos` | lista de textos | |
| | `nivel` | `1` (grande y centrado), `2` o `3`. Generan `h2`, `h3` y `h4` | `1` |
| `foto` | `alternativo` * | descripción de la imagen | |
| | `imagen` | dirección `https:` o `http:`, ruta relativa o imagen `data:` que no sea SVG. Sin ella se dibuja un hueco | |
| | `pie`, `credito` | textos | |
| `cita` | `texto` * | texto | |
| | `autor` | texto | |
| `breve` | `titulo` *, `texto` * | textos | |
| | `fuente` | un nombre | |
| `recuadro` | `titulo` * | texto | |
| | `contenido` * | lista de `{ titulo, texto }`; ese `titulo` es opcional | |
| | `marco` | `true` o `false` | `true` |
| `palabra` | `palabra` *, `significado` * | textos | |
| | `idioma` * | código: `ar`, `ca`, `de`, `el`, `en`, `es`, `eu`, `fr`, `gl`, `it`, `ja`, `ko`, `la`, `nl`, `pl`, `pt`, `qu`, `ro`, `ru`, `zh` | |
| | `pronunciacion`, `ejemplo` | textos | |
| `articulo` | `parrafos` * | lista de textos | |
| | `titulo`, `subtitulos`, `nivel` | como en `titular` | |
| | `foto` | las opciones de `foto` | |
| | `cita` | las opciones de `cita` y `despuesDe`: número del párrafo tras el que va | a mitad del texto |
| | `columnas` | `1`, `2` o `3`, si caben | `1` |
| | `capital` | `true` o `false` | `false` |
| | `firma` | texto | |
| | `fuentes` | lista de nombres | |
| `rejilla` | `contenido` * | lista de HTML de otros componentes. **No se escapa** | |
| | `columnas` | número de columnas o proporciones, como `[2, 5, 2]` | una por pieza |
| | `hilos` | `true` o `false` | `true` |

### Las demás funciones

| Función | Qué hace |
|---|---|
| `renderizar(edicion)` | Devuelve el HTML de una edición completa |
| `montar(selector, html)` | Coloca el HTML en un elemento de la página y devuelve ese elemento |
| `validar(edicion)` | Devuelve la lista de errores, vacía si todo está bien |
| `importar(texto)` | Lee el texto de una IA y devuelve `{ edicion, errores }` |
| `fichas` | Lista con el nombre, las distribuciones y las zonas de cada plantilla |
| `ErrorRotativa` | Clase de los errores por datos mal escritos |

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
