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
  /** PROVISIONAL: cámbialo por el dominio definitivo antes de publicar. */
  domain: 'https://tecnoclear.example',
  name: 'TecnoClear',
  title: 'TecnoClear | Reparación y venta de computadores en Bogotá',
  description:
    'Reparamos y vendemos computadores en el barrio San Vicente Ferrer, Bogotá. También instalamos redes, cámaras y programas. Cotiza por WhatsApp.',
  headline: 'Reparamos y vendemos computadores en Bogotá',
  intro:
    'También arreglamos impresoras e instalamos programas, redes y cámaras de seguridad, para tu casa o tu negocio.',
  email: 'tecnoclear1@gmail.com',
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
    phones: ['3112882288', '3212934693'],
    whatsapp: '3112882288',
    email: 'tecnoclear1@gmail.com',
  },
  {
    name: 'Nicolas Figueroa Vasquez',
    phones: ['3106071600'],
    whatsapp: '3106071600',
    email: 'saipers3134012116@gmail.com',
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
          'Si tu equipo está lento, falla o necesita una revisión, tráelo y buscamos la causa.',
      },
      {
        name: 'Limpieza de equipos',
        description: 'Limpiamos tu computador por dentro y por fuera.',
      },
      {
        name: 'Ensamble de equipos',
        description: 'Armamos tu computador pieza por pieza, según el uso que le vas a dar.',
      },
      {
        name: 'Reparación de impresoras',
        description: 'Cuéntanos qué le pasa a tu impresora y la revisamos.',
      },
      {
        name: 'Respaldo de información',
        description:
          'Copiamos tus archivos para que no los pierdas. Si no tienes dónde guardarlos, puedes comprarnos el medio de almacenamiento.',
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
          'Instalamos Adobe, Microsoft Office y otros programas con tu licencia. Si no la tienes, te asesoramos para adquirirla.',
      },
      {
        name: 'Soporte presencial y remoto',
        description:
          'Te atendemos en persona y, si ya eres cliente, también podemos ayudarte a distancia.',
      },
    ],
  },
  {
    id: 'redes',
    name: 'Redes y seguridad',
    services: [
      {
        name: 'Cableado estructurado',
        description: 'Instalamos puntos de red y canaletas, y organizamos el cableado que ya tienes.',
      },
      {
        name: 'Diseño e instalación de redes',
        description: 'Planeamos e instalamos la red de tu casa o tu negocio.',
      },
      {
        name: 'Cámaras de seguridad en interiores',
        description: 'Instalamos cámaras dentro de tu casa, local u oficina.',
      },
    ],
  },
  {
    id: 'servidores',
    name: 'Servidores',
    services: [
      {
        name: 'Mantenimiento y revisión de servidores',
        description: 'Hacemos mantenimiento preventivo y revisamos el estado de tus servidores.',
      },
    ],
  },
  {
    id: 'venta',
    name: 'Venta',
    services: [
      {
        name: 'Compra y venta de computadores',
        description: 'Compra tu próximo equipo y entrega el usado como parte de pago.',
      },
      {
        name: 'Accesorios para computador y celular',
        description: 'Encuentra cargadores, audífonos, adaptadores, cable UTP, teclados, mouse y más.',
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
  { name: 'Accesorios para computador', items: ['Teclados', 'Mouse', 'Cargadores', 'Adaptadores'] },
  { name: 'Accesorios para celular', items: ['Cargadores', 'Audífonos', 'Adaptadores'] },
  { name: 'Redes', items: ['Cable UTP'] },
  { name: 'Almacenamiento', items: ['Medios para respaldar tu información'] },
];

export const business = {
  title: 'Redes, cámaras y servidores para tu negocio',
  intro: 'Instalamos y mantenemos la parte técnica de tu local u oficina.',
  action: 'Agendar una visita',
  message: `Hola, ${site.name}. Quiero agendar una visita para mi negocio.`,
  services: [
    {
      name: 'Cableado estructurado',
      description: 'Puntos de red, canaletas y cables organizados, también si el cableado ya existe.',
    },
    {
      name: 'Redes',
      description: 'Diseñamos la red según tu espacio y la instalamos.',
    },
    {
      name: 'Cámaras de seguridad',
      description: 'Las instalamos en interiores, para que veas lo que pasa dentro de tu negocio.',
    },
    {
      name: 'Servidores',
      description: 'Hacemos mantenimiento preventivo y revisamos su estado.',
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
