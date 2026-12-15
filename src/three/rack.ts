import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { box, disc, merged } from './geometry';

function createMaterials() {
  const standard = (color: string, roughness: number, metalness: number) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  return {
    red: standard('#cf0c1b', 0.42, 0.05),
    frame: standard('#6c7680', 0.45, 0.5),
    metal: standard('#b9c0c7', 0.35, 0.6),
    dark: standard('#2a3037', 0.6, 0.25),
    light: standard('#e6e9ec', 0.5, 0.05),
  };
}
type Materials = ReturnType<typeof createMaterials>;

/** Luz indicadora: apagada es gris y encendida toma su color. */
export class Led {
  readonly material = new MeshBasicMaterial({ toneMapped: false });
  private readonly on: Color;
  private static readonly off = new Color('#48505a');

  constructor(color: string) {
    this.on = new Color(color);
    this.set(0);
  }

  set(amount: number) {
    this.material.color.lerpColors(Led.off, this.on, amount);
  }
}

export interface Cable {
  /** Dibuja el cable desde el rack hasta la fracción indicada (0 a 1). */
  grow: (amount: number) => void;
}

const RACK = { w: 2.3, h: 4.7, d: 1.7 };
const UNIT = 0.46;

function buildCabinet(m: Materials): Mesh[] {
  const { w, h, d } = RACK;
  const posts = [-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.12, h, 0.12, (x * w) / 2, 0, (z * d) / 2)));
  const rails = [-1, 1].flatMap((y) => [
    box(w + 0.2, 0.14, d + 0.2, 0, (y * h) / 2, 0),
    ...[-1, 1].map((x) => box(0.05, 0.08, d, (x * w) / 2, (y * h) / 5, 0)),
  ]);
  const feet = [-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.22, 0.14, 0.22, x * 0.95, -h / 2 - 0.13, z * 0.65)));
  return [merged(m.frame, [...posts, ...rails]), merged(m.dark, [...feet, box(w - 0.1, h - 0.1, 0.04, 0, 0, -d / 2)])];
}

/** Equipo de rack con rejilla, bahías y dos luces. */
function buildServer(m: Materials, simple: boolean) {
  const group = new Group();
  const bays: BufferGeometry[] = [];
  const count = simple ? 4 : 6;
  for (let i = 0; i < count; i++) {
    bays.push(box(1.15 / count - 0.03, UNIT - 0.2, 0.03, -0.85 + ((i + 0.5) * 1.15) / count, 0, 0.8, 0.01));
  }
  const status = new Led('#ffffff');
  const activity = new Led('#ff2b3a');
  const light = (led: Led, x: number) => new Mesh(disc(0.045, 0.03, x, 0, 0.8, 16), led.material);
  group.add(
    merged(m.metal, [box(2.05, UNIT - 0.07, 0.08, 0, 0, 0.75, 0.02)]),
    merged(m.dark, [...bays, box(1.95, UNIT - 0.09, 1.4, 0, 0, 0)]),
    light(status, 0.62),
    light(activity, 0.82),
  );
  return { group, status, activity };
}

/** Switch con dos filas de puertos: de aquí salen los cables. */
function buildSwitch(m: Materials) {
  const ports: BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    for (const y of [-0.085, 0.085]) ports.push(box(0.14, 0.11, 0.03, -0.85 + i * 0.19, y, 0.8, 0.01));
  }
  return [
    merged(m.light, [box(2.05, UNIT - 0.05, 0.08, 0, 0, 0.75, 0.02)]),
    merged(m.dark, [...ports, box(1.95, UNIT - 0.09, 1.2, 0, 0, 0.1)]),
    merged(m.red, [box(0.2, 0.06, 0.03, 0.83, 0, 0.8, 0.01)]),
  ];
}

function createCable(
  root: Group,
  m: Materials,
  material: MeshStandardMaterial,
  points: [number, number, number][],
  simple: boolean,
): Cable {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal');
  const segments = simple ? 90 : 150;
  const radial = simple ? 6 : 10;
  const geometry = new TubeGeometry(curve, segments, 0.055, radial);
  const tube = new Mesh(geometry, material);
  // Solo se dibuja una parte del tubo: su tamaño real no sirve para descartarlo.
  tube.frustumCulled = false;

  const plug = new Group().add(
    merged(m.light, [box(0.17, 0.14, 0.24, 0, 0, 0.1, 0.02)]),
    merged(material, [box(0.13, 0.12, 0.16, 0, 0, -0.07, 0.03)]),
  );
  root.add(tube, plug);

  const position = new Vector3();
  const tangent = new Vector3();
  const target = new Vector3();
  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);
  return {
    grow(amount) {
      const step = Math.round(amount * segments);
      geometry.setDrawRange(0, step * radial * 6);
      curve.getPointAt(step / segments, position);
      curve.getTangentAt(step / segments, tangent);
      plug.position.copy(position);
      // El conector mira hacia donde avanza el cable.
      matrix.lookAt(target.copy(position).add(tangent), position, up);
      plug.quaternion.setFromRotationMatrix(matrix);
    },
  };
}

function buildOutlet(m: Materials) {
  const group = new Group();
  const led = new Led('#ffffff');
  const jacks = [-0.26, 0.26];
  group.add(
    merged(m.light, [box(1.15, 1.35, 0.12, 0, 0, 0, 0.05)]),
    merged(m.metal, jacks.map((x) => box(0.38, 0.4, 0.06, x, 0, 0.07, 0.03))),
    merged(m.dark, jacks.map((x) => box(0.23, 0.2, 0.04, x, -0.02, 0.095, 0.01))),
    merged(m.red, [box(0.3, 0.06, 0.03, 0, -0.5, 0.06, 0.01)]),
    new Mesh(merged(m.light, jacks.map((x) => disc(0.04, 0.03, x, 0.38, 0.07, 16))).geometry, led.material),
  );
  return { group, led };
}

function buildCamera(m: Materials) {
  const group = new Group();
  const head = new Group();
  const led = new Led('#ff2b3a');
  const field = new Mesh(
    new ConeGeometry(1.25, 3, 40, 1, true).translate(0, -1.5, 0).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      side: DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  field.position.z = 0.75;
  head.add(
    merged(m.light, [disc(0.36, 1.25, 0, 0, 0), box(0.82, 0.07, 1.5, 0, 0.37, 0.12)]),
    merged(m.dark, [disc(0.31, 0.06, 0, 0, 0.63), disc(0.2, 0.1, 0, 0, -0.65)]),
    merged(m.metal, [new TorusGeometry(0.17, 0.035, 10, 32).translate(0, 0, 0.67)]),
    new Mesh(disc(0.055, 0.03, 0, -0.23, 0.665, 16), led.material),
    field,
  );
  head.position.y = -0.62;
  group.add(
    merged(m.metal, [box(0.95, 0.12, 0.95, 0, 0.1, -0.15, 0.04), box(0.14, 0.42, 0.14, 0, -0.1, -0.15, 0.03)]),
    head,
  );
  return { group, head, led, field };
}

export function createRackScene(simple: boolean) {
  const m = createMaterials();
  const root = new Group();

  const rack = new Group().add(...buildCabinet(m));
  rack.position.x = -1.85;
  rack.rotation.y = 0.42;

  const top = RACK.h / 2 - 0.42;
  const network = new Group().add(...buildSwitch(m));
  network.position.y = top;
  rack.add(network);

  const servers = Array.from({ length: simple ? 5 : 6 }, (_, i) => {
    const server = buildServer(m, simple);
    server.group.position.y = top - 0.62 - i * (simple ? 0.72 : 0.6);
    rack.add(server.group);
    return server;
  });

  const outlet = buildOutlet(m);
  outlet.group.position.set(2.45, -1.35, 0.2);
  outlet.group.rotation.y = -0.38;

  const camera = buildCamera(m);
  camera.group.position.set(2.35, 2.4, 0);

  root.add(rack, outlet.group, camera.group);
  root.updateMatrixWorld(true);

  // Extremos de los cables, calculados sobre los objetos ya ubicados.
  const at = (object: Group, x: number, y: number, z: number): [number, number, number] =>
    object.localToWorld(new Vector3(x, y, z)).toArray();

  const networkCable = createCable(
    root,
    m,
    m.light,
    [
      at(network, 0.29, -0.085, 0.8),
      at(network, 0.29, -0.2, 1.35),
      [-0.1, 0.2, 1.75],
      [0.6, -1.9, 1.6],
      [1.45, -2.35, 1.5],
      at(outlet.group, -0.26, -0.35, 1.0),
      at(outlet.group, -0.26, -0.02, 0.28),
    ],
    simple,
  );
  const cameraCable = createCable(
    root,
    m,
    m.red,
    [
      at(network, 0.48, 0.085, 0.8),
      at(network, 0.55, 0.1, 1.3),
      [0.1, 1.15, 1.3],
      [0.9, 0.75, 0.4],
      [1.6, 0.95, -0.9],
      [2.2, 1.45, -1.35],
      [2.35, 1.78, -0.85],
    ],
    simple,
  );

  return { root, servers, outlet, camera, networkCable, cameraCable };
}
