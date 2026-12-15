# Sitio web de TecnoClear

Vas a construir desde cero el nuevo sitio de **TecnoClear**, un local de Bogotá (Colombia) que repara y vende equipos de cómputo. Reemplaza una página vieja hecha en Wix: https://tecnoclear1.wixsite.com/tecnoclear1

**Objetivo del sitio:** que una persona o un negocio entienda en segundos qué hace TecnoClear y escriba por WhatsApp para cotizar o agendar una visita.

**Público:** vecinos del sector, estudiantes, y pequeños negocios y empresas. La mayoría entrará desde el celular.

## Cómo quiero que trabajes

1. Empieza en modo plan. Revisa la carpeta, presenta el plan y espera mi aprobación antes de escribir código.
2. Trabaja por las fases del final. Al cerrar cada una, ejecuta `npm run build`, corrige todo error o advertencia, muéstrame qué quedó y espera mi visto bueno.
3. Haz un commit de Git al terminar cada fase. No publiques el sitio ni hagas `push` sin que yo lo pida.
4. No inventes datos: nada de precios, testimonios, años de experiencia, cantidad de clientes, marcas aliadas, certificaciones ni garantías. Si falta un dato, omite ese elemento en la página y anótalo en `PENDIENTES.md`.
5. Antes de instalar, verifica mi versión de Node y que las versiones de los paquetes sean compatibles entre sí. No uses `--force` ni `--legacy-peer-deps`.

## Tecnología

- Astro (salida estática) con TypeScript estricto
- Tailwind CSS
- Three.js para el 3D y GSAP con ScrollTrigger para las animaciones de scroll
- Sin backend, sin base de datos y sin claves de API

Todos los datos del negocio (contactos, servicios, productos, dirección) van en un solo archivo, `src/data/site.ts`, para poder editarlos sin tocar los componentes.

## Datos del negocio

**Nombre:** TecnoClear
**Correo general:** tecnoclear1@gmail.com
**Dirección:** Carrera 29 # 52G-30 Sur, barrio San Vicente Ferrer, Bogotá, Colombia
**Facebook:** https://www.facebook.com/Tecnoclear-262568410861027/
**Horario:** lunes a sábado, de 10:00 a. m. a 7:00 p. m. (domingos cerrado)

**Contactos: solo estas dos personas**

| Nombre | Celular | WhatsApp | Correo |
|---|---|---|---|
| Edward Gonzalez | 311 288 2288 y 321 293 4693 | +57 311 288 2288 | tecnoclear1@gmail.com |
| Nicolas Figueroa Vasquez | 310 607 1600 | +57 310 607 1600 | saipers3134012116@gmail.com |

- No incluyas a ninguna otra persona que aparezca en la página vieja.
- Edward es el contacto principal: el formulario y todos los botones generales de WhatsApp van a su número. Nicolas es el segundo contacto y aparece después de él en la sección de contacto.
- Cada persona lleva su propio botón de llamada, de WhatsApp y de correo.
- No publiques el teléfono fijo de la página vieja (2048871), ya no existe.
- No enlaces Google+, ese servicio ya no existe.

## Servicios

Agrúpalos así. Redacta cada uno en una o dos frases claras, hablándole de "tú" al cliente.

**Computadores e impresoras**
- Reparación y mantenimiento de computadores: equipos lentos, con fallas o que necesitan revisión
- Limpieza interna y externa de equipos
- Ensamble de equipos
- Reparación de impresoras
- Respaldo de información, con opción de comprar el medio de almacenamiento

**Software**
- Instalación de programas: Adobe, Microsoft Office y otros, con la licencia del cliente o asesoría para adquirirla
- Soporte presencial, y soporte remoto para clientes

**Redes y seguridad**
- Cableado estructurado: puntos de red, canaletas y organización del cableado
- Diseño e instalación de redes para casas y negocios
- Instalación de cámaras de seguridad en interiores

**Servidores**
- Mantenimiento preventivo y revisión de servidores

**Venta**
- Compra y venta de computadores; se recibe el equipo usado como parte de pago
- Accesorios para computador y celular: cargadores, audífonos, adaptadores, cable UTP, teclados, mouse y más

TecnoClear ya no repara celulares, aunque la página vieja lo mencione: no lo incluyas en ninguna parte. Los accesorios para celular sí se venden. Tampoco anuncies soporte 24 horas.

No uses logos de Adobe, Microsoft ni otras marcas; menciónalas solo en texto.

## Estructura: una página con estas secciones

1. **Encabezado fijo:** logo, navegación y botón "Cotizar por WhatsApp". Menú desplegable en celular.
2. **Portada:** qué hace TecnoClear en una frase, dos botones (cotizar por WhatsApp, ver servicios) y la escena 3D principal.
3. **Servicios:** los grupos de arriba. Cada servicio abre WhatsApp con un mensaje que ya lo menciona.
4. **Tienda:** categorías de accesorios y equipos, con botón para consultar disponibilidad. Sin precios ni carrito.
5. **Para negocios:** cableado, redes, cámaras y servidores.
6. **Quiénes somos:** textos de misión y visión de abajo.
7. **Contacto:** las dos personas, dirección, horario, mapa y formulario.
8. **Pie de página:** datos de contacto, horario, Facebook y aviso de privacidad. Además, un botón flotante de WhatsApp en celular.

**Quiénes somos:** TecnoClear da soporte presencial y remoto a los equipos de personas y empresas.
**Misión:** Que cada cliente tenga la tranquilidad de que su equipo está en buenas manos, con una solución pronta a cada problema.
**Visión:** Ser una empresa reconocida a nivel nacional como proveedora de soporte e insumos tecnológicos.

**Formulario:** nombre, teléfono, servicio (lista) y mensaje. Valida los campos y, al enviar, abre WhatsApp al +57 311 288 2288 con el mensaje ya escrito. No guarda ni envía datos a ningún otro lugar; dilo en una línea junto al botón y en el aviso de privacidad. No muestres "enviado con éxito", porque el envío lo termina la persona en WhatsApp.

**Mapa:** muestra un botón "Ver en Google Maps" que abra la búsqueda de la dirección. Si incrustas el mapa, cárgalo solo cuando la persona lo pida.

## Dirección visual

**Logo:** si existe `assets/logo.png`, usa ese. Si no, descárgalo de:
https://static.wixstatic.com/media/2248c4_c352f2da38ac4be090da679768c5af9e~mv2.png

Es un monitor rojo con las letras "TC", rodeado por un anillo en órbita, del que se desprenden cubos rojos. No lo redibujes ni lo deformes. Tiene partes negras que se pierden sobre fondo oscuro, así que ubícalo siempre sobre fondo claro.

- **Base clara:** fondos gris muy claro, texto grafito y el rojo del logo como único color de acento. El sitio debe sentirse limpio y ordenado, como un taller bien organizado. Usa una sola sección oscura: "Para negocios".
- **Rojo con medida:** botones principales, enlaces activos y piezas clave del 3D.
- **Tipografía:** una fuente con carácter técnico para títulos y otra muy legible para texto, ambas alojadas localmente y con tildes y ñ.
- **Evita** la estética genérica: degradados morados, brillos neón, tarjetas de vidrio, emojis como íconos y tarjetas idénticas repetidas en toda la página.

## Animaciones 3D

Construye los modelos con geometría de Three.js; no dependas de modelos descargados.

1. **Escena principal, en la portada:** un computador de escritorio estilizado, con el anillo en órbita y los cubos del logo. Al hacer scroll, el equipo se desarma en el aire y deja ver sus piezas (tarjeta madre, procesador, memoria, disco, ventilador, fuente), y luego se vuelve a armar. Es la imagen que la gente debe recordar, así que pon aquí el mayor cuidado. Responde suavemente al movimiento del mouse.
2. **Escena secundaria, en "Para negocios":** un rack de servidores del que salen cables que se conectan a un punto de red y a una cámara, siguiendo el scroll.
3. **En el resto de la página:** solo transiciones discretas. El contenido debe verse aunque la animación no se ejecute.

**Requisitos del 3D:**
- Carga Three.js de forma diferida, sin bloquear el texto ni los botones.
- Pausa el render cuando la escena no está en pantalla o la pestaña está oculta.
- Limita la densidad de píxeles a 2 y simplifica la escena en celulares.
- Con `prefers-reduced-motion`, o si WebGL no está disponible, muestra una versión estática bien resuelta.
- No secuestres el scroll y no dejes que el lienzo bloquee los toques en celular.

## Calidad

- Se ve bien a 360, 768, 1024 y 1440 px de ancho, sin scroll horizontal.
- Accesible: HTML semántico, navegación con teclado, foco visible, contraste AA y textos alternativos.
- SEO local: título y descripción, Open Graph, `sitemap.xml`, `robots.txt` y datos estructurados `LocalBusiness` solo con los datos confirmados. Deja el dominio como una variable de configuración.
- `lang="es-CO"`, con ortografía y tildes correctas en todo el sitio.
- Meta en Lighthouse para celular: 90 o más en Accesibilidad, Buenas prácticas y SEO, y 80 o más en Rendimiento. Si no puedes medirlo, dímelo; no reportes un puntaje que no hayas obtenido.

## Fases

1. **Base:** proyecto, estilos, `site.ts`, logo, encabezado y pie de página.
2. **Contenido:** todas las secciones completas y adaptadas a celular, todavía sin 3D.
3. **Escena principal 3D**, con su versión estática.
4. **Escena secundaria** y transiciones.
5. **Revisión final:** enlaces de WhatsApp, teléfonos y correos; formulario; tamaños de pantalla; consola sin errores; SEO y accesibilidad. Entrega un `README.md` con los pasos para ejecutar, editar los datos y publicar, y el `PENDIENTES.md` actualizado.

Empieza ahora por el plan de la fase 1 y un resumen corto de cómo abordarás las demás.
