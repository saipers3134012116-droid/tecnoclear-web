/**
 * Todos los datos del negocio están aquí.
 * Para cambiar un teléfono, un servicio o un texto, edita solo este archivo.
 *
 * Los números de teléfono se escriben con 10 dígitos, sin espacios ni +57.
 */

export interface Person {
  name: string;
  /** Celulares para llamar. El primero es el del botón de llamada. */
  phones: string[];
  /** Celular que recibe los mensajes de WhatsApp. */
  whatsapp: string;
  email: string;
}

export interface Service {
  name: string;
  description: string;
}

export interface ServiceGroup {
  id: string;
  name: string;
  services: Service[];
}

export interface StoreCategory {
  name: string;
  items: string[];
}

export const site = {
  domain: 'https://tecnoclear.com',
  name: 'TecnoClear',
  title: 'TecnoClear | Reparación y venta de computadores en Bogotá',
  description:
    'Reparamos y vendemos computadores en el barrio San Vicente Ferrer, Bogotá. También instalamos redes, cámaras y programas. Cotiza por WhatsApp.',
  headline: 'Reparamos y vendemos computadores en Bogotá',
  intro:
    'También arreglamos impresoras e instalamos programas, redes y cámaras de seguridad, para tu casa o tu negocio.',
  email: 'edward.gonzalez@tecnoclear.com',
  facebook: 'https://www.facebook.com/Tecnoclear-262568410861027/',
  address: {
    street: 'Carrera 29 # 52G-30 Sur',
    neighborhood: 'San Vicente Ferrer',
    city: 'Bogotá',
    country: 'Colombia',
    countryCode: 'CO',
  },
  hours: {
    days: 'Lunes a sábado',
    time: '10:00 a. m. a 7:00 p. m.',
    closed: 'Domingos cerrado',
    /** Formato para los buscadores (24 horas). */
    schemaDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    opens: '10:00',
    closes: '19:00',
  },
};

/** El primero es el contacto principal: recibe el formulario y los botones generales. */
export const people: [Person, ...Person[]] = [
  {
    name: 'Edward Gonzalez',
    phones: ['3112882288'],
    whatsapp: '3112882288',
    email: 'edward.gonzalez@tecnoclear.com',
  },
  {
    name: 'Nicolas Figueroa Vasquez',
    phones: ['3106071600'],
    whatsapp: '3106071600',
    email: 'nicolas.vasquez@tecnoclear.com',
  },
];

export const navigation = [
  { label: 'Servicios', id: 'servicios' },
  { label: 'Tienda', id: 'tienda' },
  { label: 'Para negocios', id: 'negocios' },
  { label: 'Quiénes somos', id: 'quienes-somos' },
  { label: 'Contacto', id: 'contacto' },
];

export const serviceGroups: ServiceGroup[] = [
  {
    id: 'computadores',
    name: 'Computadores e impresoras',
    services: [
      {
        name: 'Reparación y mantenimiento de computadores',
        description:
          'Si tu equipo está lento, no enciende, se calienta o se reinicia solo, lo revisamos, buscamos la causa y cambiamos las piezas que fallen: disco, memoria RAM, pantalla, teclado o batería.',
      },
      {
        name: 'Limpieza de equipos',
        description:
          'Limpiamos tu computador por dentro y por fuera: quitamos el polvo de ventiladores y disipadores, y cambiamos la pasta térmica para que no se caliente.',
      },
      {
        name: 'Ensamble de equipos',
        description:
          'Armamos tu computador pieza por pieza según el uso que le vas a dar: oficina, estudio, diseño o juegos. Te ayudamos a elegir las piezas y lo entregamos listo para usar.',
      },
      {
        name: 'Reparación de impresoras',
        description:
          'Revisamos impresoras que no imprimen, atascan el papel o manchan las hojas. También hacemos limpieza de cabezales y la configuramos en tu computador o en la red.',
      },
      {
        name: 'Respaldo de información',
        description:
          'Copiamos tus fotos, documentos y archivos para que no los pierdas, también antes de formatear o cambiar de equipo. Si no tienes dónde guardarlos, puedes comprarnos el medio de almacenamiento.',
      },
    ],
  },
  {
    id: 'software',
    name: 'Software',
    services: [
      {
        name: 'Instalación de programas',
        description:
          'Instalamos y actualizamos Windows, Microsoft Office, Adobe, antivirus y otros programas con tu licencia. Si no la tienes, te asesoramos para adquirirla.',
      },
      {
        name: 'Soporte presencial y remoto',
        description:
          'Te atendemos en persona y, si ya eres cliente, también te ayudamos a distancia: configuramos programas, correo o impresoras y resolvemos fallas sin que tengas que moverte.',
      },
    ],
  },
  {
    id: 'redes',
    name: 'Redes y seguridad',
    services: [
      {
        name: 'Cableado estructurado',
        description:
          'Instalamos puntos de red con cable UTP, ponchamos conectores RJ45, montamos jacks, canaletas y patch panel, marcamos cada punto y probamos que todo conecte. También organizamos el cableado que ya tienes.',
      },
      {
        name: 'Diseño e instalación de redes',
        description:
          'Planeamos e instalamos la red de tu casa o tu negocio: configuramos routers, switches y repetidores para que el WiFi llegue a todos los espacios.',
      },
      {
        name: 'Cámaras de seguridad en interiores',
        description:
          'Instalamos cámaras dentro de tu casa, local u oficina, las conectamos al grabador y las dejamos listas para que las veas desde tu celular.',
      },
    ],
  },
  {
    id: 'servidores',
    name: 'Servidores',
    services: [
      {
        name: 'Mantenimiento y revisión de servidores',
        description:
          'Hacemos mantenimiento preventivo, limpieza física y revisión de discos, temperatura y copias de seguridad de tus servidores.',
      },
    ],
  },
  {
    id: 'venta',
    name: 'Venta',
    services: [
      {
        name: 'Compra y venta de computadores',
        description:
          'Compra tu próximo computador de escritorio o portátil y entrega el usado como parte de pago. Te asesoramos según el uso que le vas a dar.',
      },
      {
        name: 'Accesorios para computador y celular',
        description:
          'Encuentra cargadores, audífonos alámbricos e inalámbricos, adaptadores HDMI a VGA, cables, cable UTP, teclados, mouse, memorias USB y más.',
      },
    ],
  },
];

/** Bloque destacado de la tienda. */
export const storeFeature = {
  title: 'Cambia de computador y entrega el usado',
  description:
    'Compramos y vendemos computadores. Si ya tienes uno, lo recibimos como parte de pago del siguiente.',
  action: 'Consultar equipos disponibles',
  message: `Hola, ${site.name}. Quiero saber qué computadores tienen disponibles.`,
};

export const storeCategories: StoreCategory[] = [
  {
    name: 'Accesorios para computador',
    items: [
      'Teclados',
      'Mouse',
      'Combos de teclado y mouse',
      'Cargadores para portátil',
      'Adaptadores HDMI a VGA',
      'Adaptadores USB-C',
      'Cables HDMI y VGA',
      'Hubs USB',
      'Diademas con micrófono',
      'Cámaras web',
      'Bases refrigerantes',
    ],
  },
  {
    name: 'Accesorios para celular',
    items: [
      'Cargadores',
      'Cables USB-C, micro USB y Lightning',
      'Audífonos alámbricos',
      'Audífonos inalámbricos',
      'Adaptadores de audio',
      'Adaptadores OTG',
      'Baterías portátiles',
      'Soportes para celular',
    ],
  },
  {
    name: 'Redes',
    items: [
      'Cable UTP',
      'Conectores RJ45',
      'Jacks y faceplates',
      'Patch cords',
      'Canaletas',
      'Routers',
      'Switches',
      'Repetidores WiFi',
    ],
  },
  {
    name: 'Almacenamiento',
    items: [
      'Memorias USB',
      'Memorias microSD',
      'Discos duros externos',
      'Discos SSD',
      'Medios para respaldar tu información',
    ],
  },
];

export const business = {
  title: 'Redes, cámaras y servidores para tu negocio',
  intro: 'Instalamos y mantenemos la parte técnica de tu local u oficina.',
  action: 'Agendar una visita',
  message: `Hola, ${site.name}. Quiero agendar una visita para mi negocio.`,
  services: [
    {
      name: 'Cableado estructurado',
      description:
        'Puntos de red, canaletas, patch panel y cables marcados y organizados, también si el cableado ya existe.',
    },
    {
      name: 'Redes',
      description: 'Diseñamos la red según tu espacio, la instalamos y configuramos el WiFi para todo el local.',
    },
    {
      name: 'Cámaras de seguridad',
      description:
        'Las instalamos en interiores y las dejamos listas para que veas desde tu celular lo que pasa dentro de tu negocio.',
    },
    {
      name: 'Servidores',
      description: 'Hacemos mantenimiento preventivo y revisamos discos, temperatura y copias de seguridad.',
    },
  ] satisfies Service[],
};
export const about = {
  summary: 'TecnoClear da soporte presencial y remoto a los equipos de personas y empresas.',
  mission:
    'Que cada cliente tenga la tranquilidad de que su equipo está en buenas manos, con una solución pronta a cada problema.',
  vision:
    'Ser una empresa reconocida a nivel nacional como proveedora de soporte e insumos tecnológicos.',
};
