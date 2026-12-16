import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

type Context = CanvasRenderingContext2D;

function draw(width: number, height: number, paint: (c: Context) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  return canvas;
}

/** Números repetibles: la escena sale igual en cada visita y en las imágenes fijas. */
export function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function tiled(canvas: HTMLCanvasElement, repeat: number): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 4;
  return texture;
}

/** Grano fino del plástico inyectado y de la pintura en polvo. */
export function grainTexture(repeat = 1.6): CanvasTexture {
  const random = createRandom(7);
  return tiled(
    draw(256, 256, (c) => {
      const image = c.createImageData(256, 256);
      for (let i = 0; i < image.data.length; i += 4) {
        const value = 150 + random() * 90;
        image.data.set([value, value, value, 255], i);
      }
      c.putImageData(image, 0, 0);
    }),
    repeat,
  );
}

/** Rayado fino y paralelo del metal cepillado. */
export function brushedTexture(repeat = 0.6): CanvasTexture {
  const random = createRandom(23);
  return tiled(
    draw(512, 512, (c) => {
      c.fillStyle = '#b4b4b4';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        const value = Math.round(110 + random() * 145);
        c.fillStyle = `rgba(${value},${value},${value},0.32)`;
        const x = random() * 512;
        const y = Math.floor(random() * 512);
        const length = 80 + random() * 380;
        c.fillRect(x, y, length, 1);
        // Lo que se sale por un lado entra por el otro, para que no se vea la unión.
        c.fillRect(x - 512, y, length, 1);
      }
    }),
    repeat,
  );
}

/** Lámina perforada: agujeros en panal. Va como mapa de color sobre piezas oscuras. */
export function perforatedTexture(repeat: number, metal = '#59616a', hole = '#07080a'): CanvasTexture {
  const texture = tiled(
    draw(128, 222, (c) => {
      c.fillStyle = metal;
      c.fillRect(0, 0, 128, 222);
      c.fillStyle = hole;
      for (const [x, y] of [[0, 0], [128, 0], [64, 111], [0, 222], [128, 222]] as const) {
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3 + Math.PI / 6;
          c.lineTo(x + Math.cos(angle) * 54, y + Math.sin(angle) * 54);
        }
        c.fill();
      }
    }),
    repeat,
  );
  texture.repeat.set(repeat, repeat / 1.734);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Concreto: manchas suaves y poro fino, para paredes y piso. */
export function concreteTexture(repeat: number, base: number, contrast: number): CanvasTexture {
  const random = createRandom(91);
  return tiled(
    draw(512, 512, (c) => {
      c.fillStyle = `rgb(${base},${base},${base})`;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        const radius = 20 + random() * 90;
        const x = random() * 512;
        const y = random() * 512;
        const tone = random() > 0.5 ? 255 : 0;
        for (const dx of [-512, 0, 512]) {
          for (const dy of [-512, 0, 512]) {
            if (x + dx < -radius || x + dx > 512 + radius || y + dy < -radius || y + dy > 512 + radius) continue;
            const gradient = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
            gradient.addColorStop(0, `rgba(${tone},${tone},${tone},${contrast})`);
            gradient.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
            c.fillStyle = gradient;
            c.fillRect(0, 0, 512, 512);
          }
        }
      }
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = random() > 0.5 ? `rgba(255,255,255,${contrast})` : `rgba(0,0,0,${contrast * 1.6})`;
        c.fillRect(random() * 512, random() * 512, 1.5, 1.5);
      }
    }),
    repeat,
  );
}

/**
 * Tarjeta madre: pistas, vías, contactos y serigrafía.
 * Devuelve el color y un mapa que separa el metal (azul) y lo pulido (verde).
 */
export function boardTextures(simple: boolean) {
  const W = simple ? 1024 : 2048;
  const H = Math.round((W * 2.65) / 3.95);
  const s = W / 2048;
  const random = createRandom(41);

  const tracks: [number, number][][] = [];
  // Haces de pistas paralelas con quiebres a 45°, como las de verdad.
  const bundle = (x: number, y: number, dx: number, dy: number, count: number, a: number, bend: number, b: number) => {
    for (let i = 0; i < count; i++) {
      const offset = (i - count / 2) * 11;
      const sx = x + (dy !== 0 ? offset : 0);
      const sy = y + (dx !== 0 ? offset : 0);
      const p1: [number, number] = [sx + dx * (a + i * 4), sy + dy * (a + i * 4)];
      const p2: [number, number] = dx !== 0 ? [p1[0] + dx * Math.abs(bend), p1[1] + bend] : [p1[0] + bend, p1[1] + dy * Math.abs(bend)];
      tracks.push([[sx, sy], p1, p2, [p2[0] + dx * b, p2[1] + dy * b]]);
    }
  };
  bundle(1300, 430, 1, 0, 26, 60, 40, 520);
  bundle(1300, 600, 1, 0, 20, 90, 70, 460);
  bundle(870, 440, -1, 0, 18, 70, -60, 420);
  bundle(870, 610, -1, 0, 14, 60, 90, 320);
  bundle(1010, 690, 0, 1, 22, 60, -90, 260);
  bundle(1190, 690, 0, 1, 16, 50, 130, 300);
  bundle(1050, 230, 0, -1, 14, 30, -40, 60);
  bundle(560, 1010, 1, 0, 14, 120, -50, 620);
  bundle(1380, 980, 1, 0, 16, 80, 60, 360);
  bundle(300, 760, 0, 1, 10, 60, 50, 260);

  const vias = Array.from({ length: 420 }, () => [random() * 2048, random() * 1374] as const);
  const pads: [number, number, number, number][] = [];
  for (let i = 0; i < 90; i++) {
    const x = 90 + random() * 1860;
    const y = 70 + random() * 1230;
    const vertical = random() > 0.5;
    const size = 8 + random() * 9;
    pads.push([x, y, size, size], [x + (vertical ? 0 : size * 1.9), y + (vertical ? size * 1.9 : 0), size, size]);
  }

  const paint = (c: Context, colors: { base: string; track: string; pad: string; ink: string; ring: string }) => {
    c.scale(s, s);
    c.fillStyle = colors.base;
    c.fillRect(0, 0, 2048, 1374);
    c.lineWidth = 4.5;
    c.lineJoin = 'round';
    c.strokeStyle = colors.track;
    for (const track of tracks) {
      c.beginPath();
      for (const [x, y] of track) c.lineTo(x, y);
      c.stroke();
    }
    for (const [x, y] of vias) {
      c.fillStyle = colors.ring;
      c.beginPath();
      c.arc(x, y, 5.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = colors.base;
      c.beginPath();
      c.arc(x, y, 2.4, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = colors.pad;
    for (const [x, y, w, h] of pads) c.fillRect(x, y, w, h);
    // Serigrafía: contornos y referencias cortas.
    c.strokeStyle = colors.ink;
    c.fillStyle = colors.ink;
    c.lineWidth = 3;
    c.strokeRect(770, 180, 620, 590);
    c.strokeRect(1555, 60, 400, 1120);
    c.font = '600 20px sans-serif';
    const marks = ['C', 'R', 'U', 'L', 'Q'];
    for (let i = 0; i < 70; i++) {
      c.fillText(`${marks[i % 5]}${100 + i * 3}`, 60 + random() * 1880, 60 + random() * 1270);
    }
  };

  const color = new CanvasTexture(
    draw(W, H, (c) => paint(c, { base: '#12181c', track: '#26343b', pad: '#d8b56a', ink: '#aeb6bd', ring: '#a98a4c' })),
  );
  color.colorSpace = SRGBColorSpace;
  // Verde = rugosidad, azul = metal.
  const surface = new CanvasTexture(
    draw(W, H, (c) => paint(c, { base: '#007800', track: '#005a00', pad: '#0040ff', ink: '#00c000', ring: '#0048ff' })),
  );
  color.anisotropy = surface.anisotropy = 8;
  return { color, surface };
}

/** Pantalla con una revisión del equipo en curso: solo líneas, sin marcas ni texto. */
export function screenTexture(): CanvasTexture {
  const canvas = draw(1408, 864, (c) => {
    const bar = (x: number, y: number, w: number, h: number, color: string, radius = 6) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, Math.min(radius, h / 2));
      c.fill();
    };
    c.fillStyle = '#eef0f2';
    c.fillRect(0, 0, 1408, 864);
    c.fillStyle = '#22262b';
    c.fillRect(0, 0, 1408, 64);
    bar(36, 23, 170, 18, '#8a929b');
    bar(1310, 20, 62, 24, '#e01020', 4);
    c.fillStyle = '#dde0e4';
    c.fillRect(0, 64, 270, 800);
    for (let i = 0; i < 6; i++) {
      if (i === 1) bar(18, 168, 234, 60, '#ffffff', 4);
      bar(40, 118 + i * 72, 24, 24, i === 1 ? '#e01020' : '#7d868f', 4);
      bar(84, 124 + i * 72, 96 + ((i * 37) % 62), 12, i === 1 ? '#22262b' : '#7d868f');
    }

    bar(320, 110, 340, 26, '#22262b');
    bar(320, 152, 520, 12, '#a6adb5');

    // Avance general.
    bar(320, 204, 400, 400, '#ffffff', 6);
    c.lineWidth = 34;
    c.lineCap = 'round';
    c.strokeStyle = '#dde0e4';
    c.beginPath();
    c.arc(520, 404, 128, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#e01020';
    c.beginPath();
    c.arc(520, 404, 128, -Math.PI / 2, Math.PI * 1.02);
    c.stroke();
    bar(470, 388, 100, 18, '#22262b');
    bar(488, 420, 64, 10, '#a6adb5');

    // Estado de cada pieza.
    bar(752, 204, 606, 400, '#ffffff', 6);
    [0.94, 0.72, 0.86, 0.48].forEach((value, i) => {
      const y = 244 + i * 88;
      const accent = i === 3 ? '#e01020' : '#22262b';
      bar(786, y, 40, 40, accent, 4);
      bar(850, y + 2, 180, 14, '#22262b');
      bar(850, y + 26, 470, 12, '#dde0e4');
      bar(850, y + 26, 470 * value, 12, accent);
    });

    // Historial de temperatura.
    bar(320, 636, 1038, 188, '#ffffff', 6);
    c.lineWidth = 2;
    c.strokeStyle = '#e4e7ea';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(350, 668 + i * 40);
      c.lineTo(1328, 668 + i * 40);
      c.stroke();
    }
    c.lineWidth = 6;
    c.lineJoin = 'round';
    c.strokeStyle = '#565d66';
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      c.lineTo(350 + i * 16.3, 742 + Math.sin(i * 0.33) * 26 + Math.sin(i * 0.9) * 12 - i * 0.5);
    }
    c.stroke();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
