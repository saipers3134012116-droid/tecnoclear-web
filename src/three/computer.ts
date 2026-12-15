import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { box, disc, extrude, frame, merged, ventFrame } from './geometry';
import { nextTask } from './stage';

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
  /** 0 = armado, 1 = desarmado. Lo mueve el scroll. */
  state: { t: number };
}

export interface Computer {
  root: Group;
  parts: Record<PartName, Part>;
  /** Aspas del ventilador, para girarlas. */
  blades: Group;
}

const WIDTH = 4.8;
const HEIGHT = 3.1;

function createMaterials() {
  const standard = (color: string, roughness: number, metalness: number) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  return {
    red: standard('#dd0f1f', 0.42, 0.05),
    graphite: standard('#3a4149', 0.5, 0.1),
    dark: standard('#1d2125', 0.6, 0),
    board: standard('#262d34', 0.6, 0),
    trace: standard('#76818c', 0.5, 0),
    steel: standard('#c6ccd2', 0.3, 0.2),
    light: standard('#e9ebed', 0.55, 0.05),
    gold: standard('#c8a45c', 0.35, 0.2),
  };
}
type Materials = ReturnType<typeof createMaterials>;

/** Pantalla con una revisión del equipo en curso: solo líneas, sin marcas ni texto. */
function screenTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 540;
  const c = canvas.getContext('2d')!;
  const bar = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, Math.min(6, h / 2));
    c.fill();
  };

  bar(0, 0, 900, 540, '#14171a');
  c.fillStyle = '#14171a';
  c.fillRect(0, 0, 900, 540);
  bar(70, 66, 760, 408, '#f4f5f6');
  bar(70, 66, 760, 46, '#d5d8dc');
  bar(92, 82, 130, 14, '#565d66');

  const rows = [0.94, 0.72, 0.86, 0.48];
  rows.forEach((value, i) => {
    const y = 160 + i * 72;
    bar(112, y, 34, 34, i === 3 ? '#e01020' : '#22262b');
    bar(172, y + 2, 150, 12, '#22262b');
    bar(172, y + 22, 560, 10, '#d5d8dc');
    bar(172, y + 22, 560 * value, 10, i === 3 ? '#e01020' : '#565d66');
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildFrame(m: Materials) {
  return [merged(m.red, [frame(WIDTH, HEIGHT, 0.2, 0.26, 0.2), box(0.5, 0.05, 0.05, 0, -HEIGHT / 2 + 0.1, 0.13)])];
}

function buildScreen(m: Materials) {
  const display = new Mesh(
    new PlaneGeometry(WIDTH - 0.4, HEIGHT - 0.4),
    new MeshBasicMaterial({ map: screenTexture(), toneMapped: false }),
  );
  display.position.z = 0.061;
  return [merged(m.dark, [box(WIDTH - 0.3, HEIGHT - 0.3, 0.12)]), display];
}

function buildBoard(m: Materials, simple: boolean) {
  const traces: BufferGeometry[] = [];
  const steel: BufferGeometry[] = [];
  const dark: BufferGeometry[] = [];
  const light: BufferGeometry[] = [];

  // Pistas: salen del procesador en tramos rectos y paralelos.
  const lines = simple ? 5 : 9;
  for (let i = 0; i < lines; i++) {
    const offset = (i - (lines - 1) / 2) * (simple ? 0.13 : 0.075);
    traces.push(box(0.95, 0.018, 0.012, -0.55, 0.45 + offset, 0.052, 0.004));
    traces.push(box(0.018, 1.0, 0.012, 0.1 + offset, -0.45, 0.052, 0.004));
    traces.push(box(0.6, 0.018, 0.012, 0.75, 0.45 + offset, 0.052, 0.004));
  }

  // Zócalo del procesador.
  light.push(box(1.06, 1.06, 0.07, 0.1, 0.45, 0.07));
  dark.push(box(0.86, 0.86, 0.08, 0.1, 0.45, 0.08));
  // Ranuras de memoria.
  for (const x of [1.12, 1.4, 1.68]) dark.push(box(0.13, 2.0, 0.12, x, 0.12, 0.09));
  // Ranuras de expansión.
  for (const y of [-0.72, -1.0]) light.push(box(1.5, 0.1, 0.12, -0.85, y, 0.09));
  // Puertos en el borde.
  for (const [y, h] of [[0.98, 0.34], [0.55, 0.3], [0.15, 0.36]] as const) {
    steel.push(box(0.36, h, 0.3, -1.72, y, 0.18));
  }
  // Disipadores con aletas.
  const fins = simple ? 4 : 7;
  for (let i = 0; i < fins; i++) {
    const step = i / (fins - 1) - 0.5;
    steel.push(box(0.045, 0.3, 0.26, 0.1 + step * 1.0, 1.15, 0.17, 0.01));
    steel.push(box(0.42, 0.035, 0.2, 0.5, -0.78 + step * 0.45, 0.14, 0.01));
  }
  // Chips y condensadores.
  for (const [x, y, s] of [[-1.15, 0.0, 0.24], [-0.7, -0.35, 0.18], [-1.5, -0.35, 0.2], [0.0, -1.05, 0.2]] as const) {
    dark.push(box(s, s, 0.07, x, y, 0.07, 0.01));
  }
  const capacitors = simple ? 4 : 8;
  for (let i = 0; i < capacitors; i++) steel.push(disc(0.055, 0.17, -0.75, 0.15 + i * (simple ? 0.22 : 0.12), 0.12, 14));

  const holes = [[-1.8, 1.2], [1.85, 1.2], [-1.8, -1.2], [1.85, -1.2]].map(([x, y]) => disc(0.06, 0.02, x, y, 0.045, 18));

  return [
    merged(m.board, [box(3.95, 2.65, 0.08)]),
    merged(m.trace, traces),
    merged(m.steel, steel),
    merged(m.dark, dark),
    merged(m.light, light),
    merged(m.gold, holes),
  ];
}

function buildCpu(m: Materials) {
  const pins: BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const p = -0.35 + i * 0.1;
    pins.push(box(0.05, 0.03, 0.03, p, 0.41, 0.02, 0.005), box(0.05, 0.03, 0.03, p, -0.41, 0.02, 0.005));
    pins.push(box(0.03, 0.05, 0.03, 0.41, p, 0.02, 0.005), box(0.03, 0.05, 0.03, -0.41, p, 0.02, 0.005));
  }
  return [
    merged(m.graphite, [box(0.88, 0.88, 0.06)]),
    merged(m.steel, [box(0.66, 0.66, 0.1, 0, 0, 0.07, 0.035)]),
    merged(m.gold, pins),
    merged(m.red, [box(0.1, 0.1, 0.02, -0.22, -0.22, 0.125, 0.005)]),
  ];
}

function buildRam(m: Materials, simple: boolean) {
  const sticks = [-0.14, 0.14];
  const chips: BufferGeometry[] = [];
  const count = simple ? 4 : 6;
  for (const x of sticks) {
    for (let i = 0; i < count; i++) {
      const y = (i / (count - 1) - 0.5) * 1.5;
      chips.push(box(0.02, 0.2, 0.2, x - 0.058, y, 0.06, 0.005));
    }
  }
  return [
    merged(m.red, sticks.flatMap((x) => [box(0.09, 1.9, 0.4, x, 0, 0.04), box(0.11, 1.9, 0.1, x, 0, 0.26)])),
    merged(m.dark, chips),
    merged(m.gold, sticks.map((x) => box(0.05, 1.75, 0.08, x, 0, -0.19, 0.01))),
  ];
}

function buildDisk(m: Materials) {
  const arm = new Shape();
  arm.moveTo(-0.1, 0);
  arm.lineTo(0.1, 0);
  arm.lineTo(0.035, 0.72);
  arm.lineTo(-0.035, 0.72);
  const armGeometry = extrude(arm, 0.06, 0.01).rotateZ(0.62).translate(0.42, -0.62, 0.19);
  return [
    merged(m.graphite, [box(1.45, 1.9, 0.24)]),
    merged(m.dark, [disc(0.66, 0.04, 0, 0.18, 0.12)]),
    merged(m.steel, [disc(0.61, 0.04, 0, 0.18, 0.15, 56), disc(0.13, 0.04, 0.42, -0.62, 0.2, 24)]),
    merged(m.light, [armGeometry]),
    merged(m.red, [disc(0.15, 0.06, 0, 0.18, 0.18, 28)]),
  ];
}

function buildPower(m: Materials) {
  const rings = [0.14, 0.26, 0.38].map((r) => new TorusGeometry(r, 0.016, 8, 36).translate(-0.2, 0, 0.27));
  const bars = [0, 1, 2].map((i) => box(0.8, 0.022, 0.022, 0, 0, 0, 0.005).rotateZ((i * Math.PI) / 3).translate(-0.2, 0, 0.27));
  const cable = (y: number, bend: number) =>
    new TubeGeometry(
      new CatmullRomCurve3([
        new Vector3(0.7, y, 0.05),
        new Vector3(0.95, y, 0.1),
        new Vector3(1.05, y + bend * 0.5, 0.14),
        new Vector3(1.02, y + bend, 0.14),
      ]),
      14,
      0.035,
      8,
    );
  return [
    merged(m.steel, [box(1.6, 1.2, 0.5)]),
    merged(m.dark, [disc(0.46, 0.03, -0.2, 0, 0.25), cable(0.16, 0.5), cable(0.02, 0.62), box(0.16, 0.16, 0.14, 1.02, 0.7, 0.14)]),
    merged(m.light, [...rings, ...bars]),
    merged(m.red, [cable(-0.12, 0.72), box(0.2, 0.1, 0.03, 0.52, -0.42, 0.25, 0.01)]),
  ];
}

function buildFan(m: Materials, blades: Group) {
  const blade = new Shape();
  blade.moveTo(0.16, -0.05);
  blade.quadraticCurveTo(0.45, -0.3, 0.68, -0.16);
  blade.quadraticCurveTo(0.74, 0.08, 0.62, 0.26);
  blade.quadraticCurveTo(0.4, 0.06, 0.16, 0.12);
  const all = Array.from({ length: 7 }, (_, i) =>
    extrude(blade, 0.04, 0.008).rotateX(0.32).rotateZ((i * Math.PI * 2) / 7),
  );
  blades.add(merged(m.light, all), merged(m.red, [disc(0.23, 0.2, 0, 0, 0.02, 32)]));
  const arms = [0, 1, 2].map((i) => box(1.5, 0.06, 0.04, 0, 0, -0.14, 0.01).rotateZ((i * Math.PI) / 3 + 0.3));
  return [merged(m.graphite, [ventFrame(1.75, 0.78, 0.34), ...arms]), blades];
}

function buildBack(m: Materials, simple: boolean) {
  const vents: BufferGeometry[] = [];
  const count = simple ? 7 : 13;
  for (let i = 0; i < count; i++) vents.push(box(0.07, 0.75, 0.03, (i / (count - 1) - 0.5) * 2.2, 0.45, -0.365, 0.01));
  return [
    merged(m.graphite, [
      frame(WIDTH - 0.08, HEIGHT - 0.08, 0.07, 0.68, 0.18),
      box(WIDTH - 0.16, HEIGHT - 0.16, 0.06, 0, 0, -0.31),
    ]),
    merged(m.dark, vents),
  ];
}

function buildStand(m: Materials) {
  const base = disc(1, 0.12, 0, 0, 0, 56).rotateX(Math.PI / 2).scale(1.25, 1, 0.82).translate(0, -1.05, 0.25);
  const rim = disc(1, 0.05, 0, 0, 0, 56).rotateX(Math.PI / 2).scale(1.3, 1, 0.86).translate(0, -1.11, 0.25);
  return [
    merged(m.graphite, [box(0.75, 1.35, 0.16, 0, -0.4, -0.08), rim]),
    merged(m.red, [base]),
  ];
}

/** Arma el computador pieza por pieza, cediendo el turno al navegador entre una y otra. */
export async function createComputer(simple: boolean): Promise<Computer> {
  const m = createMaterials();
  const blades = new Group();
  const root = new Group();

  const part = async (
    build: () => (Mesh | Group)[],
    home: [number, number, number],
    away: [number, number, number],
  ): Promise<Part> => {
    await nextTask();
    const meshes = build();
    const group = new Group().add(...meshes);
    group.position.set(...home);
    root.add(group);
    return { group, home: new Vector3(...home), away: new Vector3(...away), state: { t: 0 } };
  };

  return {
    root,
    blades,
    parts: {
      frame: await part(() => buildFrame(m), [0, 0, 0.42], [0, 0, 4.5]),
      screen: await part(() => buildScreen(m), [0, 0, 0.32], [0, 0, 3.35]),
      ram: await part(() => buildRam(m, simple), [1.4, 0.12, 0.05], [1.55, 0.12, 1.75]),
      cpu: await part(() => buildCpu(m), [0.1, 0.45, 0.02], [0.1, 0.45, 1.65]),
      board: await part(() => buildBoard(m, simple), [0, 0, -0.12], [0, 0, 0.35]),
      disk: await part(() => buildDisk(m), [-1.2, 0.1, -0.1], [-1.95, -0.35, -1.5]),
      power: await part(() => buildPower(m), [0.9, -0.6, -0.1], [1.25, -0.35, -1.25]),
      fan: await part(() => buildFan(m, blades), [0.2, 0.3, -0.12], [-0.35, -0.2, -2.95]),
      back: await part(() => buildBack(m, simple), [0, 0, 0], [0, 0, -4.5]),
      stand: await part(() => buildStand(m), [0, -1.35, -0.2], [0, -2.1, -4.7]),
    },
  };
}

/** Anillo en órbita del logo, con su esfera. */
export function createRing() {
  const group = new Group();
  const band = new Mesh(
    new TorusGeometry(3.45, 0.1, 14, 120).scale(1, 1, 0.6),
    new MeshStandardMaterial({ color: '#4b545d', roughness: 0.28, metalness: 0.2 }),
  );
  const ball = new Mesh(
    new SphereGeometry(0.25, 28, 20),
    new MeshStandardMaterial({ color: '#f0616c', roughness: 0.35, metalness: 0.05 }),
  );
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
  const red = new MeshStandardMaterial({ color: '#dd0f1f', roughness: 0.42, metalness: 0.05 });
  const dark = new MeshStandardMaterial({ color: '#7d0a13', roughness: 0.4, metalness: 0.15 });
  const group = new Group();
  const cubes = (simple ? layout.slice(0, 7) : layout).map(([x, y, z, size], i): Cube => {
    const mesh = new Mesh(box(size, size, size, 0, 0, 0, size * 0.14), i % 3 === 1 ? dark : red);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return { mesh, home: mesh.position.clone(), phase: i * 1.7 };
  });
  return { group, cubes };
}

/** Sombra suave en el piso: una imagen, mucho más liviana que una sombra calculada. */
export function createShadow(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const gradient = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(27,30,34,0.5)');
  gradient.addColorStop(0.5, 'rgba(27,30,34,0.16)');
  gradient.addColorStop(1, 'rgba(27,30,34,0)');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 128);
  const shadow = new Mesh(
    new PlaneGeometry(5.6, 3.4).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.position.set(0, -2.54, 0.1);
  return shadow;
}
