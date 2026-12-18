import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { box, disc, extrude, frame, merged, ventFrame } from './geometry';
import { nextTask } from './stage';
import { boardTextures, brushedTexture, grainTexture, perforatedTexture, screenTexture } from './textures';

export const partNames = [
  'frame',
  'screen',
  'ram',
  'cpu',
  'board',
  'disk',
  'power',
  'fan',
  'back',
  'stand',
] as const;
export type PartName = (typeof partNames)[number];

export interface Part {
  group: Group;
  /** Posición con el equipo armado. */
  home: Vector3;
  /** Posición con el equipo desarmado. El frente del computador mira hacia +z. */
  away: Vector3;
  /** Lo mismo en pantallas horizontales, donde las piezas se reparten de lado a lado. */
  awayWide: Vector3;
  /** 0 = armado, 1 = desarmado. Lo mueve el scroll. */
  state: { t: number };
  /** Cuánto se ladea la pieza mientras viaja. */
  spin: Vector3;
  /** Las piezas livianas responden antes que las pesadas. */
  weight: number;
}

export interface Computer {
  root: Group;
  parts: Record<PartName, Part>;
  /** Aspas del ventilador, para girarlas. */
  blades: Group;
  /** Capa del color de la página: la pantalla se apaga cuando la cámara entra en el monitor. */
  flash: Mesh<PlaneGeometry, MeshBasicMaterial>;
}

/** Zona visible de la pantalla, en las medidas del modelo. */
export const DISPLAY = { w: 4.4, h: 2.7, z: 0.39 };

const WIDTH = 4.8;
const HEIGHT = 3.1;

function createMaterials() {
  const grain = grainTexture();
  const brushed = brushedTexture();
  const standard = (color: string, roughness: number, metalness: number) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  return {
    // Lacado automotriz: color con una capa transparente encima.
    red: new MeshPhysicalMaterial({
      color: '#d20a1a',
      roughness: 0.42,
      bumpMap: grain,
      bumpScale: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
    }),
    /** El mismo rojo, menos brillante: la base recibe la luz de lleno. */
    redSatin: new MeshPhysicalMaterial({ color: '#9c0611', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.6 }),
    redMetal: new MeshStandardMaterial({ color: '#d3101f', roughness: 0.5, roughnessMap: brushed, metalness: 0.85 }),
    graphite: new MeshStandardMaterial({
      color: '#37393c',
      roughness: 0.62,
      roughnessMap: grain,
      bumpMap: grain,
      bumpScale: 0.5,
      metalness: 0.35,
    }),
    dark: new MeshStandardMaterial({ color: '#161718', roughness: 0.6, bumpMap: grain, bumpScale: 0.3, metalness: 0 }),
    chip: standard('#1b1d20', 0.42, 0),
    steel: new MeshStandardMaterial({
      color: '#cfcfd0',
      roughness: 0.52,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.15,
      metalness: 1,
    }),
    polished: standard('#eef0f2', 0.06, 1),
    light: standard('#d9dcdf', 0.5, 0),
    gold: standard('#e0b45a', 0.28, 1),
    copper: standard('#c97b4a', 0.3, 1),
  };
}
type Materials = ReturnType<typeof createMaterials>;
type Point = [x: number, y: number, z: number];

/** Tornillos de estrella: cabeza metálica y ranura oscura. */
function screws(m: Materials, points: Point[], radius = 0.055): Mesh[] {
  return [
    merged(m.steel, points.map(([x, y, z]) => disc(radius, 0.035, x, y, z, 20))),
    merged(
      m.dark,
      points.flatMap(([x, y, z]) => [
        box(radius * 1.2, radius * 0.28, 0.01, x, y, z + 0.016),
        box(radius * 0.28, radius * 1.2, 0.01, x, y, z + 0.016),
      ]),
    ),
  ];
}

const corners = (x: number, y: number, z: number): Point[] => [[-x, y, z], [x, y, z], [-x, -y, z], [x, -y, z]];

function cable(points: Point[], radius: number, simple: boolean): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return new TubeGeometry(curve, simple ? 18 : 32, radius, simple ? 6 : 10);
}

/** Lámina perforada para rejillas: `across` es la cantidad de agujeros a lo ancho. */
function grille(w: number, h: number, across: number, metal?: string): Mesh {
  const map = perforatedTexture(1, metal);
  map.repeat.set(across, (across * h) / w / 1.734);
  return new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.5 }));
}

function buildFrame(m: Materials) {
  return [
    merged(m.red, [frame(WIDTH, HEIGHT, 0.2, 0.26, 0.2)]),
    // Junta negra entre el marco y el vidrio.
    merged(m.dark, [
      ...[-1, 1].map((side) => box(WIDTH - 0.38, 0.03, 0.14, 0, side * (HEIGHT / 2 - 0.205))),
      ...[-1, 1].map((side) => box(0.03, HEIGHT - 0.38, 0.14, side * (WIDTH / 2 - 0.205))),
      disc(0.022, 0.012, 0, HEIGHT / 2 - 0.1, 0.13, 20),
    ]),
    merged(m.polished, [box(0.46, 0.035, 0.02, 0, -HEIGHT / 2 + 0.1, 0.13)]),
  ];
}

function buildScreen(m: Materials, flash: Mesh, simple: boolean) {
  // El panel emite luz y a la vez refleja el estudio, como un vidrio de verdad.
  const display = new Mesh(
    new PlaneGeometry(DISPLAY.w, DISPLAY.h),
    new MeshPhysicalMaterial({
      color: '#050607',
      emissive: '#ffffff',
      emissiveMap: screenTexture(),
      emissiveIntensity: 0.86,
      roughness: 0.16,
      envMapIntensity: 0.55,
    }),
  );
  display.position.z = 0.061;
  const ribbons = [-0.5, 0.5].map((x) =>
    cable([[x, -0.9, -0.06], [x, -1.1, -0.16], [x * 0.9, -0.8, -0.24], [x * 0.9, -0.5, -0.1]], 0.03, simple),
  );
  return [
    merged(m.dark, [box(WIDTH - 0.3, HEIGHT - 0.3, 0.1), ...ribbons]),
    merged(m.steel, [box(WIDTH - 0.42, HEIGHT - 0.42, 0.03, 0, 0, -0.055), box(1.7, 0.4, 0.03, 0, -0.9, -0.08)]),
    display,
    flash,
  ];
}

function buildBoard(m: Materials, simple: boolean) {
  const steel: BufferGeometry[] = [];
  const dark: BufferGeometry[] = [];
  const chip: BufferGeometry[] = [];
  const light: BufferGeometry[] = [];
  const gold: BufferGeometry[] = [];
  const heat: BufferGeometry[] = [];

  const { color, surface } = boardTextures(simple);
  const print = new Mesh(
    new PlaneGeometry(3.93, 2.63),
    new MeshPhysicalMaterial({
      map: color,
      roughnessMap: surface,
      metalnessMap: surface,
      roughness: 1,
      metalness: 1,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
    }),
  );
  print.position.z = 0.0415;
  print.receiveShadow = true;

  // Zócalo del procesador: marco metálico, cama de contactos y palanca.
  steel.push(
    frame(1.1, 1.1, 0.1, 0.07, 0.06).translate(0.1, 0.45, 0.08),
    disc(0.018, 1.05, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(0.72, 0.45, 0.09),
  );
  dark.push(box(0.92, 0.92, 0.04, 0.1, 0.45, 0.06));
  const pins = simple ? 10 : 18;
  for (let i = 0; i < pins; i++) {
    for (let j = 0; j < pins; j++) {
      const x = i / (pins - 1) - 0.5;
      const y = j / (pins - 1) - 0.5;
      if (Math.max(Math.abs(x), Math.abs(y)) < 0.17) continue;
      gold.push(box(0.018, 0.018, 0.012, 0.1 + x * 0.78, 0.45 + y * 0.78, 0.085));
    }
  }
  // Ranuras de memoria, con sus seguros.
  for (const x of [1.12, 1.4, 1.68]) {
    dark.push(box(0.05, 2.0, 0.14, x - 0.045, 0.12, 0.1), box(0.05, 2.0, 0.14, x + 0.045, 0.12, 0.1));
    dark.push(box(0.14, 2.0, 0.05, x, 0.12, 0.06));
    light.push(box(0.12, 0.12, 0.2, x, 1.16, 0.13, 0.02), box(0.12, 0.12, 0.2, x, -0.92, 0.13, 0.02));
  }
  // Ranuras de expansión.
  for (const [y, w] of [[-0.72, 1.7], [-1.02, 1.0]] as const) {
    for (const side of [-1, 1]) {
      dark.push(box(w, 0.05, 0.14, -1.65 + w / 2, y + side * 0.04, 0.1));
      steel.push(box(w, 0.02, 0.15, -1.65 + w / 2, y + side * 0.072, 0.1));
    }
  }
  // Puertos en el borde: carcasa metálica y boca oscura.
  for (const [y, h] of [[0.98, 0.34], [0.55, 0.3], [0.15, 0.36]] as const) {
    steel.push(box(0.4, h, 0.3, -1.76, y, 0.19, 0.015));
    dark.push(box(0.02, h - 0.1, 0.09, -1.965, y, 0.12), box(0.02, h - 0.1, 0.09, -1.965, y, 0.25));
  }
  // Disipadores de aluminio con aletas.
  const fins = simple ? 7 : 13;
  heat.push(box(1.1, 0.3, 0.08, 0.1, 1.16, 0.09), box(0.3, 0.95, 0.08, -0.82, 0.45, 0.09), box(0.5, 0.5, 0.08, 0.55, -0.8, 0.09));
  for (let i = 0; i < fins; i++) {
    const step = i / (fins - 1) - 0.5;
    heat.push(
      box(0.03, 0.28, 0.24, 0.1 + step * 1.04, 1.16, 0.22),
      box(0.28, 0.026, 0.24, -0.82, 0.45 + step * 0.9, 0.22),
      box(0.48, 0.018, 0.12, 0.55, -0.8 + step * 0.46, 0.18),
    );
  }
  // Bobinas y condensadores del circuito de energía.
  const coils = simple ? 5 : 8;
  for (let i = 0; i < coils; i++) {
    const y = 0.02 + (i / (coils - 1)) * 0.88;
    chip.push(box(0.1, 0.095, 0.1, -0.58, y, 0.09));
    steel.push(disc(0.042, 0.13, -1.12, y, 0.11, 18));
    dark.push(disc(0.044, 0.1, -1.12, y, 0.09, 18));
  }
  // Integrados con sus patas.
  const legs = simple ? 4 : 8;
  for (const [x, y, s] of [[-1.35, -0.3, 0.26], [-0.75, -0.4, 0.19], [0.05, -1.05, 0.2], [0.98, -1.1, 0.17], [-0.3, -0.5, 0.14]] as const) {
    chip.push(box(s, s, 0.05, x, y, 0.068));
    for (let i = 0; i < legs; i++) {
      const p = (i / (legs - 1) - 0.5) * s * 0.84;
      for (const side of [-1, 1]) {
        const edge = side * (s / 2 + 0.014);
        steel.push(box(0.012, 0.035, 0.014, x + p, y + edge, 0.05), box(0.035, 0.012, 0.014, x + edge, y + p, 0.05));
      }
    }
  }
  // Componentes diminutos de montaje superficial.
  const tiny = simple ? 40 : 130;
  for (let i = 0; i < tiny; i++) {
    const x = -1.85 + ((i * 0.6180339) % 1) * 2.8;
    const y = -1.22 + ((i * 0.7548777) % 1) * 2.45;
    const turned = i % 2 === 0;
    (i % 3 ? chip : light).push(box(turned ? 0.04 : 0.022, turned ? 0.022 : 0.04, 0.018, x, y, 0.05));
  }
  // Pila y conector de corriente.
  steel.push(disc(0.17, 0.05, -0.1, -0.83, 0.09, 40));
  dark.push(disc(0.19, 0.04, -0.1, -0.83, 0.06, 40), box(0.17, 0.75, 0.2, 1.88, -0.1, 0.14, 0.015));
  for (let i = 0; i < 10; i++) {
    for (const x of [-0.038, 0.038]) gold.push(box(0.03, 0.03, 0.02, 1.88 + x, -0.42 + i * 0.07, 0.24));
  }

  return [
    merged(m.chip, [box(3.95, 2.65, 0.08, 0, 0, 0, 0.012), ...chip]),
    print,
    merged(m.steel, steel),
    merged(m.dark, dark),
    merged(m.light, light),
    merged(m.gold, gold),
    merged(m.graphite, heat),
    ...screws(m, corners(1.86, 1.22, 0.05), 0.065),
  ];
}

function buildCpu(m: Materials, simple: boolean) {
  const contacts: BufferGeometry[] = [];
  const count = simple ? 10 : 18;
  for (let i = 0; i < count; i++) {
    const p = (i / (count - 1) - 0.5) * 0.8;
    for (const edge of [-0.41, 0.41]) {
      contacts.push(box(0.025, 0.045, 0.006, p, edge, 0.032), box(0.045, 0.025, 0.006, edge, p, 0.032));
    }
  }
  return [
    merged(m.chip, [box(0.9, 0.9, 0.06, 0, 0, 0, 0.01)]),
    // Tapa metálica en dos niveles.
    merged(m.steel, [box(0.74, 0.7, 0.05, 0, 0, 0.05), box(0.62, 0.62, 0.1, 0, 0, 0.08, 0.03)]),
    merged(m.gold, contacts),
    merged(m.red, [box(0.07, 0.07, 0.012, -0.22, -0.22, 0.133)]),
  ];
}

function buildRam(m: Materials, simple: boolean) {
  const sticks = [-0.14, 0.14];
  const contacts: BufferGeometry[] = [];
  const count = simple ? 16 : 34;
  for (const x of sticks) {
    for (let i = 0; i < count; i++) {
      const y = (i / (count - 1) - 0.5) * 1.78;
      // Muesca que obliga a ponerla del lado correcto.
      if (Math.abs(y - 0.14) < 0.05) continue;
      contacts.push(box(0.044, 0.032, 0.09, x, y, -0.2));
    }
  }
  const spreader = sticks.flatMap((x) => [
    box(0.11, 1.92, 0.3, x, 0, 0.06, 0.02),
    // Costillas del disipador.
    ...[-0.72, -0.43, -0.14, 0.15, 0.44, 0.73].map((y) => box(0.125, 0.2, 0.12, x, y, 0.2, 0.015)),
  ]);
  return [
    merged(m.redMetal, spreader),
    merged(m.chip, sticks.map((x) => box(0.035, 1.9, 0.42, x, 0, -0.02))),
    merged(m.gold, contacts),
    merged(m.polished, sticks.map((x) => box(0.128, 0.6, 0.025, x))),
  ];
}

function buildDisk(m: Materials, simple: boolean) {
  const arm = new Shape();
  arm.moveTo(-0.11, -0.05);
  arm.lineTo(0.11, -0.05);
  arm.lineTo(0.03, 0.74);
  arm.lineTo(-0.03, 0.74);
  const armGeometry = extrude(arm, 0.035, 0.008).rotateZ(0.62).translate(0.42, -0.62, 0.2);
  const segments = simple ? 48 : 96;
  const clamps = Array.from({ length: 6 }, (_, i): Point => {
    const angle = (i * Math.PI) / 3;
    return [Math.cos(angle) * 0.125, 0.18 + Math.sin(angle) * 0.125, 0.172];
  });
  return [
    // Carcasa fundida con borde, y los platos como un espejo.
    merged(m.graphite, [box(1.45, 1.9, 0.18, 0, 0, -0.03, 0.04), frame(1.45, 1.9, 0.07, 0.28, 0.07)]),
    merged(m.dark, [disc(0.66, 0.02, 0, 0.18, 0.065, segments), box(0.44, 0.36, 0.03, 0.4, -0.7, 0.075)]),
    merged(m.polished, [disc(0.62, 0.025, 0, 0.18, 0.1, segments), disc(0.62, 0.012, 0, 0.18, 0.135, segments)]),
    merged(m.steel, [
      disc(0.17, 0.05, 0, 0.18, 0.15, 40),
      disc(0.12, 0.12, 0.42, -0.62, 0.15, 32),
      armGeometry,
      box(0.4, 0.3, 0.06, 0.48, -0.76, 0.1),
    ]),
    merged(m.red, [disc(0.075, 0.03, 0, 0.18, 0.18, 28)]),
    ...screws(m, [...corners(0.655, 0.88, 0.14), [-0.655, 0, 0.14], [0.655, 0, 0.14]], 0.035),
    ...screws(m, clamps, 0.018),
  ];
}

/** Aspas curvas y torcidas: más inclinadas en el centro que en la punta. */
function fanBlades(count: number, inner: number, outer: number): BufferGeometry[] {
  const sweep = (Math.PI * 2) / count;
  const at = (radius: number, turn: number): [number, number] => [
    Math.cos(turn * sweep) * radius,
    Math.sin(turn * sweep) * radius,
  ];
  const middle = (inner + outer) / 2;
  const blade = new Shape();
  blade.moveTo(...at(inner, 0));
  blade.quadraticCurveTo(...at(middle, -0.22), ...at(outer, 0.02));
  blade.quadraticCurveTo(...at(outer * 1.03, 0.36), ...at(outer, 0.7));
  blade.quadraticCurveTo(...at(middle, 0.62), ...at(inner, 0.72));
  return Array.from({ length: count }, (_, i) => {
    const geometry = extrude(blade, 0.03, 0.008);
    const position = geometry.getAttribute('position');
    for (let v = 0; v < position.count; v++) {
      const x = position.getX(v);
      const y = position.getY(v);
      const along = Math.atan2(y, x) / sweep - 0.35;
      position.setZ(v, position.getZ(v) - along * outer * (0.34 - 0.14 * (Math.hypot(x, y) / outer)));
    }
    geometry.computeVertexNormals();
    return geometry.rotateZ(i * sweep);
  });
}

function buildPower(m: Materials, simple: boolean) {
  const rings = [0.1, 0.18, 0.26, 0.34, 0.42].map((radius) =>
    new TorusGeometry(radius, 0.011, 8, simple ? 32 : 56).translate(-0.2, 0, 0.28),
  );
  const bars = [0, 1].map((i) => box(0.92, 0.022, 0.022).rotateZ((i * Math.PI) / 2 + 0.78).translate(-0.2, 0, 0.275));
  const wire = (i: number) => {
    const y = 0.2 - i * 0.045;
    const z = 0.05 + (i % 3) * 0.04;
    return cable(
      [[0.78, y, z], [0.96, y + 0.01, z + 0.03], [1.08, y + 0.2, 0.1 + (i % 3) * 0.03], [1.04 + (i % 4) * 0.03, 0.66, 0.12 + (i % 2) * 0.05]],
      0.019,
      simple,
    );
  };
  const blades = fanBlades(5, 0.1, 0.4).map((blade) => blade.translate(-0.2, 0, 0.23));
  const vent = grille(0.3, 1.0, 5);
  vent.position.set(0.58, 0, 0.252);
  return [
    merged(m.steel, [
      ventFrame(1.2, 0.46, 0.04).translate(-0.2, 0, 0.23),
      box(0.4, 1.2, 0.04, 0.6, 0, 0.23),
      box(1.6, 1.2, 0.42, 0, 0, -0.01, 0.015),
    ]),
    merged(m.dark, [
      disc(0.47, 0.01, -0.2, 0, 0.206, 48),
      disc(0.11, 0.05, -0.2, 0, 0.23, 32),
      ...blades,
      ...[0, 2, 3, 5, 6].map(wire),
      box(0.2, 0.2, 0.16, 1.085, 0.74, 0.15, 0.015),
    ]),
    merged(m.polished, [...rings, ...bars]),
    merged(m.red, [1, 4].map(wire)),
    merged(m.gold, [7].map(wire)),
    vent,
    ...screws(m, [[-0.72, 0.52, 0.255], [0.32, 0.52, 0.255], [-0.72, -0.52, 0.255], [0.32, -0.52, 0.255]], 0.04),
  ];
}

function buildFan(m: Materials, blades: Group, simple: boolean) {
  blades.add(
    merged(m.light, fanBlades(9, 0.2, 0.73)),
    merged(m.dark, [disc(0.24, 0.2, 0, 0, 0, 40)]),
    merged(m.red, [disc(0.17, 0.012, 0, 0, 0.102, 40)]),
  );
  const arms = [0, 1, 2, 3].map((i) => box(0.6, 0.05, 0.04, 0.5, 0, -0.14).rotateZ((i * Math.PI) / 2 + 0.5));
  return [
    merged(m.dark, [ventFrame(1.75, 0.78, 0.34), ...arms, disc(0.25, 0.05, 0, 0, -0.14, 32)]),
    // Gomas rojas en las esquinas, que absorben la vibración.
    merged(m.red, corners(0.74, 0.74, 0).map(([x, y]) => disc(0.085, 0.345, x, y, 0, 24))),
    merged(m.chip, corners(0.74, 0.74, 0).map(([x, y]) => disc(0.045, 0.01, x, y, 0.172, 20))),
    merged(m.copper, [cable([[0.6, -0.85, -0.05], [0.7, -1.0, 0], [0.95, -1.02, 0.05], [1.1, -0.85, 0.1]], 0.018, simple)]),
    blades,
  ];
}

function buildBack(m: Materials) {
  const inside = grille(2.7, 0.95, 32, '#3b4148');
  inside.position.set(0, 0.5, -0.279);
  return [
    merged(m.graphite, [
      frame(WIDTH - 0.08, HEIGHT - 0.08, 0.07, 0.68, 0.18),
      box(WIDTH - 0.16, HEIGHT - 0.16, 0.06, 0, 0, -0.31),
      // Nervaduras que le dan rigidez a la tapa.
      ...[-1.75, 1.75].map((x) => box(0.05, HEIGHT - 0.4, 0.1, x, 0, -0.25, 0.01)),
      ...[-0.2, -0.95].map((y) => box(WIDTH - 0.4, 0.05, 0.1, 0, y, -0.25, 0.01)),
    ]),
    merged(m.gold, corners(2.1, 1.25, 0).map(([x, y]) => disc(0.07, 0.3, x, y, -0.15, 20))),
    inside,
  ];
}

function buildStand(m: Materials) {
  // Perfil torneado de la base, con borde redondeado.
  const profile = [[0, -0.06], [0.98, -0.055], [1, -0.02], [0.985, 0.015], [0.92, 0.045], [0.7, 0.065], [0, 0.07]] as const;
  const base = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 72).scale(1.3, 1, 0.86).translate(0, -1.07, 0.25);
  return [
    merged(m.steel, [
      box(0.72, 1.4, 0.13, 0, -0.38, -0.08, 0.05),
      disc(0.3, 0.03, 0, 0, 0, 40).rotateX(Math.PI / 2).translate(0, -0.99, 0.0),
    ]),
    merged(m.graphite, [box(1.1, 0.75, 0.07, 0, 0.1, 0, 0.03)]),
    merged(m.redSatin, [base]),
    ...screws(m, corners(0.43, 0.26, 0.04).map(([x, y, z]): Point => [x, y + 0.1, z])),
  ];
}

/** Arma el computador pieza por pieza, cediendo el turno al navegador entre una y otra. */
export async function createComputer(simple: boolean): Promise<Computer> {
  const m = createMaterials();
  const blades = new Group();
  const root = new Group();
  const flash = new Mesh(
    new PlaneGeometry(DISPLAY.w + 0.1, DISPLAY.h + 0.1),
    new MeshBasicMaterial({ color: '#0f1012', transparent: true, opacity: 0, toneMapped: false }),
  );
  flash.position.z = 0.07;

  const part = async (build: () => (Mesh | Group)[], home: Point, away: Point, spin: Point, weight: number, awayWide = away): Promise<Part> => {
    await nextTask();
    const group = new Group().add(...build());
    group.position.set(...home);
    root.add(group);
    return {
      group,
      home: new Vector3(...home),
      away: new Vector3(...away),
      awayWide: new Vector3(...awayWide),
      state: { t: 0 },
      spin: new Vector3(...spin),
      weight,
    };
  };

  return {
    root,
    blades,
    flash,
    parts: {
      frame: await part(() => buildFrame(m), [0, 0, 0.42], [0, 0, 4.5], [0.12, 0.1, 0.05], 1.2, [0, 0, 5.1]),
      screen: await part(() => buildScreen(m, flash, simple), [0, 0, 0.32], [0, 0, 3.35], [0.08, -0.08, -0.03], 1.5, [0, 0, 3.6]),
      ram: await part(() => buildRam(m, simple), [1.4, 0.12, 0.05], [1.55, 0.12, 1.75], [0.5, 0.5, 0.2], 0.5, [1.0, -0.55, 2.0]),
      cpu: await part(() => buildCpu(m, simple), [0.1, 0.45, 0.02], [0.1, 0.45, 1.65], [-0.5, 0.7, 0.3], 0.4, [0.3, 1.25, 1.75]),
      board: await part(() => buildBoard(m, simple), [0, 0, -0.12], [0, 0, 0.35], [0.06, 0.1, 0.02], 1.3, [0, 0, 0.5]),
      disk: await part(() => buildDisk(m, simple), [-1.2, 0.1, -0.1], [-1.95, -0.35, -1.5], [0.3, -0.45, 0.2], 0.9, [0.5, 1.15, -1.5]),
      power: await part(() => buildPower(m, simple), [0.9, -0.6, -0.1], [1.25, -0.35, -1.25], [-0.25, 0.4, -0.15], 1.1, [0.9, -1.05, -1.75]),
      fan: await part(() => buildFan(m, blades, simple), [0.2, 0.3, -0.12], [-0.35, -0.2, -2.95], [0.35, -0.4, 0.3], 0.6, [0.2, 0.55, -3.5]),
      back: await part(() => buildBack(m), [0, 0, 0], [0, 0, -4.5], [-0.1, 0.12, 0.04], 1.6, [0, 0, -5.3]),
      stand: await part(() => buildStand(m), [0, -1.35, -0.2], [0, -2.1, -4.7], [-0.2, 0.2, 0], 1.4, [0, -1.7, -5.5]),
    },
  };
}

/** Anillo en órbita del logo, con su esfera. */
export function createRing() {
  const group = new Group();
  const band = new Mesh(
    new TorusGeometry(3.45, 0.1, 20, 180).scale(1, 1, 0.6),
    new MeshStandardMaterial({ color: '#4b4c4e', roughness: 0.2, metalness: 1 }),
  );
  const ball = new Mesh(
    new SphereGeometry(0.25, 48, 32),
    new MeshPhysicalMaterial({ color: '#e8303f', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 }),
  );
  band.castShadow = band.receiveShadow = ball.castShadow = true;
  group.add(band, ball);
  return { group, ball, radius: 3.45 };
}

export interface Cube {
  mesh: Mesh;
  home: Vector3;
  /** Desfase para que no floten todos al tiempo. */
  phase: number;
}

/** Cubos que se desprenden del monitor, ubicados como en el logo. */
export function createCubes(simple: boolean): { group: Group; cubes: Cube[] } {
  const layout: [x: number, y: number, z: number, size: number][] = [
    [2.05, 1.95, 0.1, 0.5],
    [2.75, 1.5, 0.35, 0.36],
    [2.95, 2.3, -0.2, 0.52],
    [1.5, 2.1, -0.1, 0.32],
    [3.3, 1.75, 0.15, 0.3],
    [2.6, 2.85, 0.2, 0.32],
    [3.15, 2.95, 0, 0.3],
    [3.5, 3.3, -0.2, 0.2],
    [3.65, 2.5, 0.3, 0.24],
    [2.1, 2.65, -0.4, 0.22],
  ];
  const red = new MeshPhysicalMaterial({ color: '#d20a1a', roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06 });
  const dark = new MeshPhysicalMaterial({ color: '#5c0710', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 });
  const group = new Group();
  const cubes = (simple ? layout.slice(0, 7) : layout).map(([x, y, z, size], i): Cube => {
    const mesh = new Mesh(box(size, size, size, 0, 0, 0, size * 0.14), i % 3 === 1 ? dark : red);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return { mesh, home: mesh.position.clone(), phase: i * 1.7 };
  });
  return { group, cubes };
}

/** Sombra de contacto: oscurece el piso justo bajo la base, donde la sombra de la luz no alcanza. */
export function createShadow(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const gradient = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,0.75)');
  gradient.addColorStop(0.5, 'rgba(0,0,0,0.3)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 128);
  const shadow = new Mesh(
    new PlaneGeometry(5.6, 3.4).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false }),
  );
  return shadow;
}
