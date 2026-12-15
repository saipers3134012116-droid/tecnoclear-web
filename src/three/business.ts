import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DirectionalLight, MathUtils } from 'three';
import { createRackScene } from './rack';
import { createStage, nextTask } from './stage';

const { clamp, lerp } = MathUtils;

/** Espacio que ocupa la escena, para encuadrarla en cualquier lienzo. */
const BOUNDS = { w: 7.7, h: 6.4 };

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
  await nextTask();
  const { root, servers, outlet, camera, networkCable, cameraCable } = createRackScene(simple);

  /** Avance de cada servicio: 0 = aún no llega, 1 = ya pasó. */
  const progress = { cabling: 0, network: 0, cameras: 0, servers: 0 };
  let ready = false;

  await nextTask();
  const stage = createStage({
    canvas,
    onContextLost: onFail,
    onFrame: (time) => {
      const { cabling, network, cameras, servers: serverProgress } = progress;

      networkCable.grow(lerp(0.03, 0.42, cabling) + network * 0.58);
      cameraCable.grow(lerp(0.03, 0.36, cabling) + cameras * 0.64);

      // Las luces prenden solo cuando el cable ya llegó.
      outlet.led.set(clamp((network - 0.9) * 10, 0, 1));
      const cameraOn = clamp((cameras - 0.9) * 10, 0, 1);
      camera.led.set(cameraOn * (0.7 + 0.3 * Math.sin(time * 3)));
      camera.field.material.opacity = cameraOn * 0.07;
      camera.head.rotation.set(0.3, -0.75 + Math.sin(time * 0.5) * 0.22 * cameraOn, 0);

      servers.forEach(({ group, status, activity }, i) => {
        const on = clamp(serverProgress * (servers.length + 1) - i, 0, 1);
        status.set(on);
        activity.set(on * (Math.sin(time * (3 + i * 0.7) + i * 2) > 0 ? 1 : 0.25));
        // Un equipo sale sobre sus rieles, como en una revisión.
        if (i === 2) group.position.z = serverProgress * 0.75;
      });

      root.rotation.y = Math.sin(time * 0.25) * 0.05;

      const view = stage.camera;
      const tangent = Math.tan(MathUtils.degToRad(view.fov / 2));
      const distance = Math.max(BOUNDS.h, BOUNDS.w / view.aspect) / 2 / tangent;
      view.position.set(0.15, 0.9, distance);
      view.lookAt(0.15, -0.05, 0);

      if (!ready) {
        ready = true;
        onReady();
      }
    },
  });

  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(3, 6, 8);
  const rim = new DirectionalLight('#ffffff', 1.4);
  rim.position.set(-6, 3, -3);
  stage.scene.add(root, key, rim);
  stage.start();
  await nextTask();

  const stacked = !window.matchMedia('(min-width: 64rem)').matches;
  const keys = ['cabling', 'network', 'cameras', 'servers'] as const;
  const tweens = keys.map((name, i) =>
    gsap.to(progress, {
      [name]: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: steps[i],
        // En celular el texto aparece debajo del lienzo, así que el avance empieza más abajo.
        start: stacked ? 'top 98%' : 'top 82%',
        end: stacked ? 'top 66%' : 'top 48%',
        scrub: 0.5,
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
