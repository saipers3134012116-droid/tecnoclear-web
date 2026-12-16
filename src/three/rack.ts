import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { box, disc, frame, merged } from './geometry';
import { brushedTexture, concreteTexture, grainTexture, perforatedTexture } from './textures';

type Point = [x: number, y: number, z: number];

function createMaterials() {
  const grain = grainTexture();
  const brushed = brushedTexture();
  return {
    red: new MeshPhysicalMaterial({ color: '#d20a1a', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    /** Pintura en polvo negra, con su grano. */
    frame: new MeshStandardMaterial({ color: '#35363a', roughness: 0.6, roughnessMap: grain, bumpMap: grain, bumpScale: 0.6, metalness: 0.5 }),
    metal: new MeshStandardMaterial({ color: '#c4c6c8', roughness: 0.5, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.15, metalness: 1 }),
    chrome: new MeshStandardMaterial({ color: '#e8eaec', roughness: 0.12, metalness: 1 }),
    dark: new MeshStandardMaterial({ color: '#0f1012', roughness: 0.55, metalness: 0.1 }),
    panel: new MeshStandardMaterial({ color: '#2b2c2f', roughness: 0.5, roughnessMap: grain, metalness: 0.6 }),
    light: new MeshStandardMaterial({ color: '#dcdddd', roughness: 0.5, bumpMap: grain, bumpScale: 0.15, metalness: 0 }),
    gold: new MeshStandardMaterial({ color: '#e0b45a', roughness: 0.3, metalness: 1 }),
    glass: new MeshPhysicalMaterial({ color: '#050608', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
    /** Plástico transparente del conector RJ45. */
    clear: new MeshPhysicalMaterial({ color: '#dfe6ea', roughness: 0.1, transparent: true, opacity: 0.5, clearcoat: 1 }),
    greyCord: new MeshStandardMaterial({ color: '#b9bdc1', roughness: 0.48 }),
    redCord: new MeshStandardMaterial({ color: '#c70d1b', roughness: 0.45 }),
    blackCord: new MeshStandardMaterial({ color: '#17181a', roughness: 0.5 }),
  };
}
type Materials = ReturnType<typeof createMaterials>;

let glowMap: CanvasTexture | undefined;
function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d')!;
  const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.25)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

/** Luz indicadora: apagada es gris y encendida toma su color, con un halo pequeño. */
export class Led extends Group {
  private readonly bulb = new MeshBasicMaterial({ toneMapped: false });
  private readonly halo: SpriteMaterial;
  private readonly on: Color;
  private static readonly off = new Color('#2b2f34');

  constructor(color: string, radius: number, [x, y, z]: Point) {
    super();
    this.on = new Color(color);
    this.halo = new SpriteMaterial({
      map: (glowMap ??= glowTexture()),
      color,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const halo = new Sprite(this.halo);
    halo.scale.setScalar(radius * 5);
    halo.position.z = 0.03;
    this.add(new Mesh(disc(radius, 0.02, 0, 0, 0, 16), this.bulb), halo);
    this.position.set(x, y, z);
    this.set(0);
  }

  set(amount: number) {
    this.bulb.color.lerpColors(Led.off, this.on, amount);
    this.halo.opacity = amount * 0.7;
  }
}

export interface Cable {
  /** Dibuja el cable desde el rack hasta la fracción indicada (0 a 1). */
  grow: (amount: number) => void;
}

const RACK = { w: 2.3, h: 4.7, d: 1.7 };
const FLOOR = -RACK.h / 2 - 0.2;
const WALL = -1.7;
const TRAY = { y: 2.95, z: -1.1 };
/** Cara frontal de los equipos, en las medidas del rack. */
const FACE = 0.8;

function curveOf(points: Point[]): CatmullRomCurve3 {
  return new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal');
}

function cord(points: Point[], radius: number, simple: boolean): BufferGeometry {
  return new TubeGeometry(curveOf(points), simple ? 20 : 40, radius, simple ? 6 : 9);
}

function perforated(w: number, h: number, across: number, metal?: string): Mesh {
  const map = perforatedTexture(1, metal);
  map.repeat.set(across, (across * h) / w / 1.734);
  return new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.7 }));
}

/** Pared, piso y bandeja portacables: el cuarto técnico. */
function buildRoom(m: Materials, simple: boolean): Group {
  const room = new Group();
  const wallNoise = concreteTexture(1, 190, 0.05);
  wallNoise.repeat.set(9, 5);
  const wall = new Mesh(
    new PlaneGeometry(60, 30),
    new MeshStandardMaterial({ color: '#606366', map: wallNoise, bumpMap: wallNoise, bumpScale: 0.8, roughness: 0.92 }),
  );
  wall.position.set(0, 8, WALL);
  const floorNoise = concreteTexture(1, 200, 0.07);
  floorNoise.repeat.set(12, 8);
  const floor = new Mesh(
    new PlaneGeometry(60, 40).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: '#505255', map: floorNoise, roughnessMap: floorNoise, roughness: 0.42, metalness: 0.1 }),
  );
  floor.position.set(0, FLOOR, 12);
  wall.receiveShadow = floor.receiveShadow = true;

  // Zócalo y canaleta que baja hasta el punto de red.
  const trunking = [box(0.2, 0.1, 0.1, 1.55, 2.45, WALL + 0.05)];
  for (const y of [1.9, 1.15, 0.4, -0.35, -1.1]) trunking.push(box(0.2, 0.09, 0.15, 1.55, y, WALL + 0.07, 0.02));
  for (const y of [2.5, 2.05]) trunking.push(box(0.2, 0.09, 0.15, 3.0, y, WALL + 0.07, 0.02));

  const rungs: BufferGeometry[] = [-1, 1].map((side) => box(16, 0.16, 0.03, 0, TRAY.y, TRAY.z + side * 0.34));
  for (let i = 0; i < 46; i++) rungs.push(box(0.05, 0.03, 0.68, -8 + i * 0.35, TRAY.y - 0.05, TRAY.z));
  const rods = [-4.4, -1.1, 2.2, 5.5].flatMap((x) => [
    ...[-1, 1].map((side) => disc(0.018, 5, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(x, TRAY.y + 2.4, TRAY.z + side * 0.4)),
    box(0.06, 0.05, 0.95, x, TRAY.y - 0.1, TRAY.z),
  ]);

  // Cables que ya estaban en la bandeja.
  const lying = (z: number, wave: number): Point[] =>
    Array.from({ length: 9 }, (_, i) => [-8 + i * 2, TRAY.y + 0.03 + (i % 2) * 0.015, TRAY.z + z + Math.sin(i * 1.7 + wave) * 0.035]);
  const count = simple ? 3 : 6;
  const old = Array.from({ length: count }, (_, i) => cord(lying(-0.26 + i * 0.075, i), 0.036, simple));

  room.add(wall, floor, merged(m.light, trunking), merged(m.metal, [...rungs, ...rods]), merged(m.blackCord, old));
  room.add(merged(m.panel, [box(60, 0.28, 0.06, 0, FLOOR + 0.14, WALL + 0.03)]));
  return room;
}

function buildCabinet(m: Materials): Mesh[] {
  const { w, h, d } = RACK;
  const sides = [-1, 1];
  const posts = sides.flatMap((x) => sides.map((z) => box(0.13, h, 0.13, (x * w) / 2, 0, (z * d) / 2, 0.015)));
  const rails = sides.flatMap((y) => [
    box(w + 0.16, 0.13, d + 0.16, 0, (y * h) / 2, 0, 0.02),
    ...sides.map((x) => box(0.05, 0.1, d, (x * w) / 2, (y * h) / 5, 0)),
  ]);
  // Agujeros cuadrados para atornillar los equipos.
  const holes: BufferGeometry[] = [];
  for (let i = 0; i < 42; i++) {
    for (const x of sides) holes.push(box(0.045, 0.045, 0.01, (x * w) / 2, -h / 2 + 0.2 + i * 0.105, d / 2 + 0.065));
  }
  const feet = sides.flatMap((x) =>
    sides.flatMap((z) => [
      disc(0.11, 0.05, 0, 0, 0, 24).rotateX(Math.PI / 2).translate(x * 0.95, FLOOR + 0.025, z * 0.65),
      disc(0.035, 0.14, 0, 0, 0, 14).rotateX(Math.PI / 2).translate(x * 0.95, FLOOR + 0.1, z * 0.65),
    ]),
  );
  const back = perforated(w - 0.1, h - 0.1, 26, '#26292d');
  back.position.z = -d / 2;
  const side = perforated(d - 0.14, h - 0.14, 20, '#2f3338');
  side.rotation.y = -Math.PI / 2;
  side.position.x = -w / 2;
  (side.material as MeshStandardMaterial).side = (back.material as MeshStandardMaterial).side = DoubleSide;
  side.castShadow = true;
  return [merged(m.frame, [...posts, ...rails]), merged(m.dark, holes), merged(m.metal, feet), back, side];
}

/** Orejas metálicas con sus tornillos, comunes a todos los equipos. */
function ears(h: number): { metal: BufferGeometry[]; dark: BufferGeometry[] } {
  const metal: BufferGeometry[] = [];
  const dark: BufferGeometry[] = [];
  for (const x of [-1.1, 1.1]) {
    metal.push(box(0.14, h, 0.03, x, 0, FACE + 0.125));
    for (const y of [-h * 0.28, h * 0.28]) {
      metal.push(disc(0.034, 0.03, x, y, FACE + 0.15, 18));
      dark.push(box(0.042, 0.01, 0.008, x, y, FACE + 0.167), box(0.01, 0.042, 0.008, x, y, FACE + 0.167));
    }
  }
  return { metal, dark };
}

/** Servidor con ocho bandejas de disco, rejilla, tapa metálica y luces. */
function buildServer(m: Materials, simple: boolean) {
  const group = new Group();
  const h = 0.43;
  const { metal, dark } = ears(h);
  const trays: BufferGeometry[] = [];
  const latches: BufferGeometry[] = [];
  const red: BufferGeometry[] = [];
  const count = simple ? 4 : 6;
  const width = 1.46 / count;
  for (let i = 0; i < count; i++) {
    const x = -1.0 + (i + 0.5) * width;
    for (const y of [-0.1, 0.1]) {
      trays.push(box(width - 0.018, 0.18, 0.05, x, y, FACE + 0.12));
      latches.push(box(width - 0.07, 0.035, 0.02, x - 0.012, y - 0.055, FACE + 0.152));
      red.push(box(0.022, 0.06, 0.02, x + width / 2 - 0.03, y + 0.035, FACE + 0.15));
    }
  }
  const status = new Led('#f4f8ff', 0.018, [0.62, 0.1, FACE + 0.14]);
  const activity = new Led('#ff2b3a', 0.018, [0.62, -0.1, FACE + 0.14]);
  // Una lucecita por disco: es lo que hace que un servidor parezca vivo.
  const drives = Array.from({ length: count }, (_, i) => {
    const led = new Led('#f4f8ff', 0.011, [-1.0 + i * width + 0.04, 0.135, FACE + 0.15]);
    return led;
  });
  const vent = perforated(0.34, 0.36, 9, '#4a4f55');
  vent.position.set(0.83, 0, FACE + 0.131);
  const slots = Array.from({ length: 12 }, (_, i) => box(0.05, 0.005, 0.3, -0.7 + i * 0.127, h / 2 - 0.008, 0.35));
  group.add(
    merged(m.metal, [...metal, ...latches, box(1.98, h - 0.03, 1.6, 0, 0, 0.0, 0.01)]),
    merged(m.panel, [box(2.06, h - 0.01, 0.1, 0, 0, FACE + 0.07, 0.01), ...trays]),
    merged(m.dark, [...dark, ...slots]),
    merged(m.red, red),
    vent,
    status,
    activity,
    ...drives,
  );
  return { group, status, activity, drives };
}

/** Fila de puertos RJ45: marco metálico, boca oscura y contactos dorados. */
function ports(columns: number, rows: number[], x0: number, step: number) {
  const metal: BufferGeometry[] = [];
  const dark: BufferGeometry[] = [];
  const gold: BufferGeometry[] = [];
  for (let i = 0; i < columns; i++) {
    for (const y of rows) {
      const x = x0 + i * step;
      for (const side of [-1, 1]) {
        metal.push(box(0.008, 0.115, 0.05, x + side * 0.062, y, FACE + 0.14), box(0.13, 0.008, 0.05, x, y + side * 0.055, FACE + 0.14));
      }
      dark.push(box(0.116, 0.1, 0.01, x, y, FACE + 0.123));
      gold.push(box(0.07, 0.012, 0.012, x, y + 0.035, FACE + 0.134));
    }
  }
  return { metal, dark, gold };
}

const PORT = { x0: -0.92, step: 0.142, rows: [-0.075, 0.075] };
/** Centro de la boca de un puerto del switch. */
const portAt = (column: number, row: 0 | 1): Point => [PORT.x0 + column * PORT.step, PORT.rows[row]!, FACE + 0.15];

function buildSwitch(m: Materials) {
  const { metal, dark } = ears(0.4);
  const jacks = ports(12, PORT.rows, PORT.x0, PORT.step);
  const leds = Array.from({ length: 12 }, (_, i) => new Led('#f4f8ff', 0.009, [PORT.x0 + i * PORT.step, 0.165, FACE + 0.13]));
  return {
    leds,
    objects: [
      merged(m.panel, [box(2.06, 0.4, 0.1, 0, 0, FACE + 0.07, 0.01), box(1.95, 0.38, 1.2, 0, 0, 0.15)]),
      merged(m.metal, [...metal, ...jacks.metal]),
      merged(m.dark, [...dark, ...jacks.dark, box(0.1, 0.07, 0.02, 0.86, 0.06, FACE + 0.125), box(0.1, 0.07, 0.02, 0.86, -0.06, FACE + 0.125)]),
      merged(m.gold, jacks.gold),
      merged(m.red, [box(0.07, 0.2, 0.015, 0.97, 0, FACE + 0.125)]),
      ...leds,
    ],
  };
}

function buildPatchPanel(m: Materials, drop: number, simple: boolean): (Mesh | Group)[] {
  const { metal, dark } = ears(0.28);
  const jacks = ports(12, [0], PORT.x0, PORT.step);
  // Latiguillos cortos entre el switch y el panel, cada uno con su propia caída.
  const cords = { grey: [] as BufferGeometry[], red: [] as BufferGeometry[], plugs: [] as BufferGeometry[] };
  for (const i of [0, 1, 2, 3, 4, 5, 6, 10, 11]) {
    const [x, y, z] = portAt(i, 0);
    const reach = 0.2 + ((i * 37) % 11) * 0.011;
    const sway = (((i * 53) % 7) - 3) * 0.012;
    (i % 4 === 1 ? cords.red : cords.grey).push(
      cord([[x, y + drop, z], [x, y + drop, z + 0.12], [x + sway, (y + drop) / 2 - 0.03, z + reach], [x, 0, z + 0.12], [x, 0, z]], 0.022, simple),
    );
    cords.plugs.push(box(0.085, 0.07, 0.1, x, y + drop, z + 0.03), box(0.085, 0.07, 0.1, x, 0, z + 0.03));
  }
  return [
    merged(m.panel, [box(2.06, 0.28, 0.1, 0, 0, FACE + 0.07, 0.01)]),
    merged(m.metal, [...metal, ...jacks.metal]),
    merged(m.dark, [...dark, ...jacks.dark]),
    merged(m.light, Array.from({ length: 12 }, (_, i) => box(0.11, 0.035, 0.006, PORT.x0 + i * PORT.step, 0.1, FACE + 0.122))),
    merged(m.greyCord, cords.grey),
    merged(m.redCord, cords.red),
    merged(m.clear, cords.plugs),
  ];
}

/** Respaldo de energía, al fondo del rack. */
function buildUps(m: Materials): (Mesh | Group)[] {
  const { metal, dark } = ears(0.82);
  const vent = perforated(0.9, 0.6, 16, '#3a3e43');
  vent.position.set(-0.5, 0, FACE + 0.122);
  const led = new Led('#f4f8ff', 0.016, [0.75, -0.2, FACE + 0.13]);
  led.set(1);
  return [
    merged(m.panel, [box(2.06, 0.82, 0.1, 0, 0, FACE + 0.07, 0.01), box(1.95, 0.78, 1.4, 0, 0, 0.05)]),
    merged(m.metal, [...metal, frame(0.56, 0.34, 0.02, 0.06, 0.03).translate(0.5, 0.1, FACE + 0.125)]),
    merged(m.glass, [box(0.52, 0.3, 0.02, 0.5, 0.1, FACE + 0.125)]),
    merged(m.dark, dark),
    merged(m.red, [disc(0.04, 0.02, 0.3, -0.2, FACE + 0.13, 24)]),
    vent,
    led,
  ];
}

function createCable(root: Group, m: Materials, material: MeshStandardMaterial, points: Point[], simple: boolean): Cable {
  const curve = curveOf(points);
  const segments = simple ? 160 : 320;
  const radial = simple ? 7 : 12;
  const geometry = new TubeGeometry(curve, segments, 0.034, radial);
  const tube = new Mesh(geometry, material);
  tube.castShadow = tube.receiveShadow = true;
  // Solo se dibuja una parte del tubo: su tamaño real no sirve para descartarlo.
  tube.frustumCulled = false;

  // Conector RJ45: cuerpo transparente, contactos, lengüeta y capuchón.
  const plug = new Group().add(
    merged(m.clear, [box(0.1, 0.085, 0.17, 0, 0, 0.12), box(0.035, 0.012, 0.15, 0, 0.058, 0.1)]),
    merged(m.gold, Array.from({ length: 6 }, (_, i) => box(0.007, 0.02, 0.05, -0.03 + i * 0.012, -0.034, 0.18))),
    merged(material, [box(0.09, 0.08, 0.14, 0, 0, -0.02, 0.02)]),
  );
  // Primer conector: se queda en el switch.
  const socket = plug.clone();
  root.add(tube, plug, socket);

  const position = new Vector3();
  const tangent = new Vector3();
  const target = new Vector3();
  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);
  const smoothTangent = new Vector3();
  const place = (object: Group, at: number, reverse: boolean) => {
    curve.getPointAt(at, position);
    curve.getTangentAt(at, tangent);
    if (reverse) tangent.negate();
    else tangent.copy(smoothTangent.lerp(tangent, 1));
    object.position.copy(position);
    // El conector mira hacia donde avanza el cable.
    up.set(0, Math.abs(tangent.y) > 0.95 ? 0 : 1, Math.abs(tangent.y) > 0.95 ? 1 : 0);
    matrix.lookAt(target.copy(position).add(tangent), position, up);
    object.quaternion.setFromRotationMatrix(matrix);
  };
  place(socket, 0.006, true);
  return {
    grow(amount) {
      const step = Math.max(1, Math.round(amount * segments));
      geometry.setDrawRange(0, step * radial * 6);
      place(plug, step / segments, false);
    },
  };
}

function buildOutlet(m: Materials) {
  const group = new Group();
  const led = new Led('#f4f8ff', 0.02, [0, 0.36, 0.075]);
  const jacks = [-0.22, 0.22];
  group.add(
    merged(m.light, [
      box(1.0, 1.15, 0.1, 0, 0, 0, 0.04),
      ...jacks.flatMap((x) => [
        box(0.3, 0.025, 0.04, x, 0.13, 0.065),
        box(0.3, 0.025, 0.04, x, -0.15, 0.065),
        box(0.025, 0.3, 0.04, x - 0.14, -0.01, 0.065),
        box(0.025, 0.3, 0.04, x + 0.14, -0.01, 0.065),
      ]),
    ]),
    merged(m.dark, jacks.map((x) => box(0.15, 0.12, 0.01, x, -0.01, 0.056))),
    merged(m.gold, jacks.map((x) => box(0.09, 0.015, 0.012, x, 0.035, 0.064))),
    merged(m.metal, [0.48, -0.48].map((y) => disc(0.035, 0.02, 0, y, 0.055, 20))),
    merged(m.red, [box(0.12, 0.05, 0.01, jacks[0], 0.23, 0.055)]),
    merged(m.metal, [box(0.12, 0.05, 0.01, jacks[1], 0.23, 0.055)]),
    led,
  );
  return { group, led };
}

/** Cámara tipo bala: cuerpo torneado, visera, lente de vidrio y luces infrarrojas. */
function buildCamera(m: Materials) {
  const group = new Group();
  const head = new Group();
  const led = new Led('#ff2b3a', 0.016, [0, -0.265, 0.66]);
  const profile = [[0, -0.62], [0.2, -0.62], [0.27, -0.56], [0.31, -0.4], [0.33, 0], [0.33, 0.62], [0.31, 0.65], [0.28, 0.65], [0.28, 0.59]] as const;
  const shell = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 64).rotateX(Math.PI / 2);
  const infrared = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5;
    return disc(0.024, 0.02, Math.cos(angle) * 0.215, Math.sin(angle) * 0.215, 0.605, 14);
  });
  const lens = new Mesh(new SphereGeometry(0.13, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.45), m.glass);
  lens.position.z = 0.61;
  head.add(
    merged(m.light, [shell, box(0.66, 0.035, 1.5, 0, 0.35, 0.12, 0.015), box(0.03, 0.12, 1.4, -0.33, 0.29, 0.1), box(0.03, 0.12, 1.4, 0.33, 0.29, 0.1)]),
    merged(m.dark, [disc(0.28, 0.02, 0, 0, 0.59, 48)]),
    merged(m.chrome, [new TorusGeometry(0.145, 0.018, 12, 48).translate(0, 0, 0.61), ...infrared]),
    merged(m.metal, [disc(0.335, 0.02, 0, 0, -0.1, 48)]),
    lens,
    led,
  );
  head.position.set(0, -0.12, 0.95);
  group.add(
    merged(m.light, [
      disc(0.3, 0.09, 0, 0, 0.045, 48),
      disc(0.07, 0.75, 0, 0, 0, 24).translate(0, 0, 0.42),
      new SphereGeometry(0.115, 24, 16).translate(0, 0, 0.8),
      box(0.12, 0.3, 0.18, 0, 0.02, 0.85, 0.03),
    ]),
    merged(m.metal, [0, 1, 2].map((i) => disc(0.024, 0.02, Math.cos(i * 2.1) * 0.22, Math.sin(i * 2.1) * 0.22, 0.095, 16))),
    head,
  );
  return { group, head, led };
}

export function createRackScene(simple: boolean) {
  glowMap = undefined;
  const m = createMaterials();
  const root = new Group().add(buildRoom(m, simple));

  const rack = new Group().add(...buildCabinet(m));
  rack.position.set(-1.85, 0, 0.1);
  rack.rotation.y = 0.3;

  const top = RACK.h / 2 - 0.42;
  const { leds: portLeds, objects } = buildSwitch(m);
  const network = new Group().add(...objects);
  network.position.y = top;
  const patch = new Group().add(...buildPatchPanel(m, 0.42, simple));
  patch.position.y = top - 0.42;
  const ups = new Group().add(...buildUps(m));
  ups.position.y = -RACK.h / 2 + 0.56;
  rack.add(network, patch, ups);

  const servers = Array.from({ length: 5 }, (_, i) => {
    const server = buildServer(m, simple);
    server.group.position.y = top - 0.88 - i * 0.5;
    rack.add(server.group);
    return server;
  });

  const outlet = buildOutlet(m);
  outlet.group.position.set(2.3, -1.3, WALL + 0.05);

  const camera = buildCamera(m);
  camera.group.position.set(3.0, 1.45, WALL);

  root.add(rack, outlet.group, camera.group);
  root.updateMatrixWorld(true);

  // Extremos de los cables, calculados sobre los objetos ya ubicados.
  const at = (object: Group, [x, y, z]: Point): Point => object.localToWorld(new Vector3(x, y, z)).toArray();
  const leaving = (column: number, row: 0 | 1, sag: number): Point[] => {
    const [x, y, z] = portAt(column, row);
    return [
      at(network, [x, y, z]),
      at(network, [x, y, z + 0.16]),
      at(network, [x + 0.22, y - sag, z + 0.36]),
      at(network, [1.15, y - sag * 0.6, z + 0.3]),
      at(network, [1.36, y + 0.25, z - 0.1]),
    ];
  };

  const networkCable = createCable(
    root,
    m,
    m.greyCord,
    [
      ...leaving(8, 0, 0.2),
      [-0.2, 2.78, -0.55],
      [0.1, TRAY.y + 0.02, TRAY.z + 0.2],
      [0.8, TRAY.y + 0.02, TRAY.z + 0.22],
      [1.3, TRAY.y + 0.02, TRAY.z + 0.05],
      [1.54, 2.7, WALL + 0.2],
      [1.55, 2.2, WALL + 0.08],
      [1.55, 0.5, WALL + 0.08],
      [1.55, -1.2, WALL + 0.08],
      [1.6, -1.85, WALL + 0.14],
      [1.82, -2.12, WALL + 0.4],
      [2.04, -1.8, WALL + 0.72],
      at(outlet.group, [-0.22, -0.06, 0.52]),
      at(outlet.group, [-0.22, -0.01, 0.2]),
    ],
    simple,
  );
  const cameraCable = createCable(
    root,
    m,
    m.redCord,
    [
      ...leaving(9, 1, 0.12),
      [-0.1, 2.8, -0.5],
      [0.2, TRAY.y + 0.03, TRAY.z + 0.1],
      [1.4, TRAY.y + 0.03, TRAY.z + 0.14],
      [2.6, TRAY.y + 0.03, TRAY.z + 0.04],
      [2.97, 2.75, WALL + 0.25],
      [3.0, 2.4, WALL + 0.08],
      [3.0, 2.1, WALL + 0.08],
      [3.0, 1.95, WALL + 0.08],
    ],
    simple,
  );

  return { root, servers, portLeds, outlet, camera, networkCable, cameraCable };
}
