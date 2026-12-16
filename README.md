# Sitio web de TecnoClear

Sitio de una página, estático: no tiene servidor, base de datos ni claves. Está hecho con Astro, Tailwind CSS, Three.js y GSAP.

## Verlo en tu computador

Necesitas [Node.js](https://nodejs.org) 22.23.4 o superior. La primera vez, abre una terminal en esta carpeta y ejecuta:

```
npm install
```

Después, cada vez que quieras trabajar en el sitio:

```
npm run dev
```

Abre http://localhost:4321. Los cambios se ven al guardar. Para detenerlo, presiona `Ctrl + C`.

## Cambiar los datos del negocio

Todo está en **`src/data/site.ts`**. No hace falta tocar otro archivo.

| Quiero cambiar | Busca |
|---|---|
| Dominio, correo, dirección, horario o Facebook | `site` |
| Teléfonos, WhatsApp y correos de las personas | `people` |
| Servicios y sus descripciones | `serviceGroups` |
| Categorías de la tienda | `storeFeature` y `storeCategories` |
| Sección "Para negocios" | `business` |
| Misión y visión | `about` |

Ten en cuenta:

- Los teléfonos van con 10 dígitos, sin espacios ni +57: `'3112882288'`.
- La primera persona de `people` es el contacto principal: recibe el formulario y todos los botones generales de WhatsApp.
- El horario aparece dos veces: el texto que se lee en la página (`days`, `time`) y el formato para Google (`schemaDays`, `opens`, `closes`). Cambia ambos.
- La sección "Para negocios" tiene cuatro servicios en un orden fijo (cableado, redes, cámaras, servidores), porque cada uno mueve una parte de la animación. Puedes cambiar los textos, pero conserva la cantidad y el orden.

El texto del aviso de privacidad está en `src/pages/privacidad.astro`.

## Publicar

1. Pon el dominio definitivo en `src/data/site.ts`, campo `domain`, con `https://` y sin barra al final. De ahí salen el mapa del sitio, la vista previa al compartir y los datos para Google.
2. Revisa `PENDIENTES.md`.
3. Genera el sitio:

   ```
   npm run build
   ```

   Si hay un error en los datos, el proceso se detiene y dice en qué archivo está.

4. Revisa el resultado final con `npm run preview`.
5. Sube el **contenido** de la carpeta `dist` a la raíz de tu hosting. Sirve cualquiera que acepte sitios estáticos. Si el servicio compila desde Git, usa el comando `npm run build` y la carpeta `dist`.

El sitio debe quedar en la raíz del dominio (`midominio.com`), no en una subcarpeta.

Después de publicar, abre el sitio en un celular, prueba un botón de WhatsApp y envía un mensaje con el formulario.

## Cómo está organizado

| Carpeta | Contenido |
|---|---|
| `src/data/site.ts` | Datos del negocio |
| `src/components/sections/` | Las secciones de la página |
| `src/components/` | Encabezado, pie de página y formulario |
| `src/three/` | Las dos escenas 3D |
| `src/styles/global.css` | Colores, fuentes y botones |
| `src/assets/` | Logo recortado e imágenes fijas de las escenas |
| `assets/logo.png` | Logo original, sin modificar |
| `public/` | Íconos de pestaña e imagen para compartir |

## Sobre el 3D

- Las dos escenas ocupan toda la pantalla y avanzan con el scroll. En la portada el equipo se desarma, se vuelve a armar y la cámara entra en el monitor. En "Para negocios" la cámara sigue los cables desde el rack.
- El recorrido de la portada está al final de `src/three/hero.ts`, y las tomas de cámara de "Para negocios" están en `SHOTS`, al inicio de `src/three/business.ts`.
- Si el equipo del visitante no alcanza a dibujar con fluidez, la escena baja sola su resolución.
- Las personas que piden menos movimiento en su equipo, usan ahorro de datos o no tienen WebGL ven imágenes fijas en lugar de las animaciones.
- Esas imágenes (`portada-*.png`, `negocios-red.png` y `public/compartir.jpg`) son capturas de las escenas. Si cambias los modelos o la frase de la portada, hay que volver a hacerlas.

## Avisos de `npm audit`

Al instalar, npm reporta 4 alertas moderadas de `css-what`, un componente que Astro usa al compilar y que no llega al sitio publicado. No uses `npm audit fix --force`: bajaría Astro a una versión vieja. Se resolverán al actualizar Astro.
