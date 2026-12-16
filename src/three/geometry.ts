import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Mesh, Path, Shape, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Caja de bordes suaves, centrada en (x, y, z).
 * Las piezas diminutas llevan bordes rectos: no se nota y se arman mucho más rápido.
 */
export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, radius = 0.03): BufferGeometry {
  if (Math.min(w, h, d) < 0.1 && Math.max(w, h, d) < 2) return new BoxGeometry(w, h, d).translate(x, y, z);
  const r = Math.min(radius, w / 2.1, h / 2.1, d / 2.1);
  return new RoundedBoxGeometry(w, h, d, 3, r).translate(x, y, z);
}

/** Cilindro acostado: su eje apunta al frente (z). */
export function disc(radius: number, depth: number, x = 0, y = 0, z = 0, segments = 32): BufferGeometry {
  return new CylinderGeometry(radius, radius, depth, segments).rotateX(Math.PI / 2).translate(x, y, z);
}

function roundedRect<T extends Path>(path: T, w: number, h: number, r: number): T {
  const x = w / 2;
  const y = h / 2;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.lineTo(-x + r, y);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-x, -y + r);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/** Marco rectangular hueco, centrado también en z. */
export function frame(w: number, h: number, border: number, depth: number, radius: number): BufferGeometry {
  const shape = roundedRect(new Shape(), w, h, radius);
  shape.holes.push(roundedRect(new Path(), w - border * 2, h - border * 2, Math.max(0.04, radius - border)));
  return extrude(shape, depth);
}

/** Placa cuadrada con un hueco circular, como el marco de un ventilador. */
export function ventFrame(side: number, hole: number, depth: number): BufferGeometry {
  const shape = roundedRect(new Shape(), side, side, 0.14);
  shape.holes.push(new Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
  return extrude(shape, depth);
}

export function extrude(shape: Shape, depth: number, bevel = 0.025): BufferGeometry {
  return new ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 18,
  }).translate(0, 0, -depth / 2 + bevel);
}

/** Proyecta las texturas a escala real desde la cara a la que mira cada vértice. */
function projectUvs(geometry: BufferGeometry): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    uv[i * 2] = nx > ny && nx > nz ? position.getZ(i) : position.getX(i);
    uv[i * 2 + 1] = ny >= nx && ny > nz ? position.getZ(i) : position.getY(i);
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

/** Une varias geometrías en una sola malla, para dibujarlas en una sola pasada. */
export function merged(material: Material, parts: BufferGeometry[]): Mesh {
  const ready = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    flat.deleteAttribute('uv');
    flat.clearGroups();
    return flat;
  });
  const geometry = mergeGeometries(ready);
  for (const part of new Set([...parts, ...ready])) part.dispose();
  projectUvs(geometry);
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
