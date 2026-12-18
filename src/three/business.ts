import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Color, Fog, MathUtils, SpotLight, Vector3 } from 'three';
import { smooth, Spring } from './motion';
import { createRackScene } from './rack';
import { createStage, nextTask } from './stage';

const { clamp, degToRad, lerp } = MathUtils;

interface Shot {
  /** Punto al que mira la cámara. */
  target: Vector3;
  /** Giro alrededor del punto y altura, en radianes. */
  turn: number;
  rise: number;
  /** Lo que debe caber en la zona libre de texto. */
  w: number;
  h: number;
}

const shot = (x: number, y: number, z: number, turn: number, rise: number, w: number, h: number): Shot => ({
  target: new Vector3(x, y, z),
  turn,
  rise,
  w,
  h,
});

/** Una toma para la entrada y una por servicio: cableado, redes, cámaras y servidores. */
const SHOTS = [
  shot(0.55, 0.15, -0.5, 0.1, 0.06, 7.6, 6.4),
  shot(-1.3, 1.95, 0.35, 0.5, 0.03, 3.5, 2.4),
  shot(2.05, -1.4, -1.3, -0.5, 0.2, 2.3, 1.9),
  shot(2.8, 1.45, -0.9, -0.75, -0.16, 3.0, 2.2),
  shot(-1.65, 0.15, 0.6, 0.78, 0.14, 3.9, 4.3),
];

interface BusinessElements {
  canvas: HTMLCanvasElement;
  /** Los cuatro servicios, en orden: cableado, redes, cámaras y servidores. */
  steps: HTMLElement[];
  onReady: () => void;
  onFail: () => void;
}

export async function startBusiness({ canvas, steps, onReady, onFail }: BusinessElements): Promise<() => void> {
  gsap.registerPlugin(ScrollTrigger);

  const simple = window.matchMedia('(max-width: 767px)').matches;
  const wide = window.matchMedia('(min-width: 64rem)');
  await nextTask();
  const { root, servers, portLeds, outlet, camera, networkCable, cameraCable } = createRackScene(simple);

  /** Avance de cada servicio: 0 = aún no llega, 1 = ya pasó. */
  const progress = { cabling: 0, network: 0, cameras: 0, servers: 0 };
  const keys = ['cabling', 'network', 'cameras', 'servers'] as const;
  const springs = keys.map(() => new Spring(26));
  const slide = new Spring(40, 0.75);
  const target = new Vector3();
  let ready = false;

  await nextTask();
  const stage = createStage({
    canvas,
    mood: 'dark',
    shadows: !simple,
    onContextLost: onFail,
    onFrame: (time, delta) => {
      const [cabling, network, cameras, rackProgress] = springs.map((spring, i) =>
        clamp(spring.step(progress[keys[i]!], delta), 0, 1),
      ) as [number, number, number, number];

      networkCable.grow(lerp(0.12, 0.46, cabling) + network * 0.54);
      cameraCable.grow(lerp(0.1, 0.55, cabling) + cameras * 0.45);

      // Las luces prenden solo cuando el cable ya llegó.
      outlet.led.set(clamp((network - 0.94) * 20, 0, 1));
      const cameraOn = clamp((cameras - 0.94) * 20, 0, 1);
      camera.led.set(cameraOn * (0.7 + 0.3 * Math.sin(time * 3)));
      camera.head.rotation.set(0.3, -0.35 + Math.sin(time * 0.45) * 0.28 * cameraOn, 0);

      portLeds.forEach((led, i) => {
        const busy = Math.sin(time * (5 + (i % 5)) + i * 2.3) + Math.sin(time * 11.3 + i);
        led.set(busy > -0.4 ? 0.9 : 0.15);
      });
      servers.forEach(({ group, status, activity, drives }, i) => {
        const on = clamp(0.35 + rackProgress * (servers.length + 1) - i, 0, 1);
        status.set(on);
        activity.set(on * (Math.sin(time * (3 + i * 0.7) + i * 2) > 0 ? 1 : 0.2));
        drives.forEach((led, j) => led.set(on * (Math.sin(time * (7 + j * 1.9) + i * 3 + j) > -0.2 ? 0.85 : 0.1)));
        // Un equipo sale sobre sus rieles, como en una revisión.
        if (i === 2) group.position.z = slide.step(smooth((rackProgress - 0.45) / 0.55), delta) * 0.8;
      });

      // La cámara va de una toma a la siguiente, alejándose un poco a mitad de camino.
      const along = cabling + network + cameras + rackProgress;
      const index = Math.min(SHOTS.length - 2, Math.floor(along));
      const step = smooth(along - index);
      const from = SHOTS[index]!;
      const to = SHOTS[index + 1]!;
      const pullBack = 1 + Math.sin(Math.PI * step) * 0.35;
      target.lerpVectors(from.target, to.target, step);
      const turn = lerp(from.turn, to.turn, step) + Math.sin(time * 0.22) * 0.035;
      const rise = lerp(from.rise, to.rise, step) + Math.sin(time * 0.17) * 0.012;

      // El texto va a la izquierda en pantallas anchas y abajo en las demás: la toma se encuadra en lo que queda.
      const view = stage.camera;
      const { width, height } = stage.size;
      const free = wide.matches ? { w: 0.56, h: 0.94, x: 0.21, y: 0 } : { w: 0.96, h: 0.56, x: 0, y: -0.2 };
      const tangent = Math.tan(degToRad(view.fov / 2));
      const tall = Math.max(lerp(from.h, to.h, step) / free.h, lerp(from.w, to.w, step) / free.w / view.aspect) * pullBack;
      const distance = tall / 2 / tangent;
      view.position.set(
        target.x + Math.sin(turn) * Math.cos(rise) * distance,
        target.y + Math.sin(rise) * distance,
        target.z + Math.cos(turn) * Math.cos(rise) * distance,
      );
      view.lookAt(target);
      view.setViewOffset(width, height, -free.x * width, -free.y * height, width, height);
      // La niebla se mide desde el sujeto, para que no lo tape cuando la pantalla es angosta.
      fog.near = distance + 1;
      fog.far = distance + 16;

      if (!ready) {
        ready = true;
        onReady();
      }
    },
  });

  const background = new Color('#1b1e22');
  const fog = new Fog(background, 10, 30);
  stage.scene.background = background;
  stage.scene.fog = fog;
  stage.scene.environmentIntensity = 0.85;

  const lamp = (x: number, y: number, z: number, intensity: number, color: string, aim: [number, number, number]) => {
    const light = new SpotLight(color, intensity, 0, 0.62, 1, 2);
    light.position.set(x, y, z);
    light.target.position.set(...aim);
    stage.scene.add(light, light.target);
    return light;
  };
  const key = lamp(3.2, 7.5, 7.5, 620, '#fff4e8', [0, 0, -0.5]);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(simple ? 1024 : 2048);
  key.shadow.camera.near = 3;
  key.shadow.camera.far = 20;
  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 0.045;
  key.shadow.radius = 4;
  lamp(-7, 4.5, 3.5, 260, '#f3f5f8', [-1.8, 0, 0]);
  stage.scene.add(root);
  stage.start();
  await nextTask();

  const tweens = keys.map((name, i) =>
    gsap.to(progress, {
      [name]: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: steps[i],
        // En celular el texto va abajo, así que la toma termina de llegar antes.
        start: wide.matches ? 'top 100%' : 'top 135%',
        end: wide.matches ? 'top 45%' : 'top 80%',
        scrub: true,
      },
    }),
  );

  return () => {
    for (const tween of tweens) {
      tween.scrollTrigger?.kill();
      tween.kill();
    }
    stage.destroy();
  };
}
