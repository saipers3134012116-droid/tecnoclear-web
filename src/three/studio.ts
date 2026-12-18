import { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, type Texture, type WebGLRenderer } from 'three';

type Panel = [x: number, y: number, z: number, w: number, h: number, intensity: number, color?: string];

/** Estudio negro: las mismas cajas de luz, pero el resto refleja casi nada, como una foto de producto en fondo oscuro. */
const night = {
  room: '#18191c',
  panels: [
    [0, 9, 1, 9, 5, 4.2],
    [-10, 2, 5, 5, 9, 4],
    [10, 3, 1, 3, 10, 3.2],
    [3, 1, 11, 5, 3, 1.4],
    [0, 4, -11, 12, 3, 2],
  ] as Panel[],
};

/** Cuarto técnico: casi a oscuras, con dos lámparas lineales en el techo. */
const dark = {
  room: '#1a1a1b',
  panels: [
    [-3, 9, 3, 2, 12, 5, '#f6f8ff'],
    [5, 9, 3, 2, 12, 4, '#f6f8ff'],
    [-11, 2, 4, 3, 9, 1.4, '#f2f4f7'],
    [11, 2, 5, 2, 8, 1.6, '#ffe9dd'],
  ] as Panel[],
};

/** Calcula los reflejos que reciben todos los materiales de la escena. */
export function createReflections(renderer: WebGLRenderer, kind: 'night' | 'dark'): { texture: Texture; dispose: () => void } {
  const { room, panels } = kind === 'night' ? night : dark;
  const scene = new Scene();
  const geometry = new BoxGeometry();
  const add = (color: Color, side?: typeof BackSide) => {
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ color, ...(side !== undefined && { side }) }));
    scene.add(mesh);
    return mesh;
  };
  add(new Color(room), BackSide).scale.set(26, 22, 26);
  for (const [x, y, z, w, h, intensity, color = '#ffffff'] of panels) {
    const panel = add(new Color(color).multiplyScalar(intensity));
    panel.position.set(x, y, z);
    panel.scale.set(w, h, 0.1);
    panel.lookAt(0, 0, 0);
  }
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.02);
  generator.dispose();
  geometry.dispose();
  scene.traverse((object) => {
    if (object instanceof Mesh) (object.material as MeshBasicMaterial).dispose();
  });
  return { texture: target.texture, dispose: () => target.dispose() };
}
