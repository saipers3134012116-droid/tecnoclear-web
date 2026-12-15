import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DirectionalLight, Group, MathUtils, Vector3 } from 'three';
import { createComputer, createCubes, createRing, createShadow, partNames, type PartName } from './computer';
import { createStage, nextTask } from './stage';

const { lerp } = MathUtils;

/** Altura del cubo más alto sobre el centro, para no cortarlo al subir el equipo. */
const MODEL_TOP = 3.9;

interface HeroElements {
  /** Zona alta que marca el recorrido del scroll. */
  track: HTMLElement;
  canvas: HTMLCanvasElement;
  labels: HTMLElement[];
  onReady: () => void;
  onFail: () => void;
}

/** Encuadre según la forma del lienzo: el equipo se abre en diagonal, o casi en vertical en celular. */
function layoutFor(width: number, height: number) {
  const portrait = width / height < 0.8;
  return portrait
    ? { closed: { w: 7.6, h: 7.4 }, open: { w: 9.4, h: 12.4 }, openX: -1.02, openY: -0.42, center: -0.1 }
    : { closed: { w: 8.4, h: 7.6 }, open: { w: 11.4, h: 11 }, openX: -0.86, openY: -0.66, center: -0.1 };
}

export async function startHero({ track, canvas, labels, onReady, onFail }: HeroElements): Promise<() => void> {
  gsap.registerPlugin(ScrollTrigger);

  const simple = window.matchMedia('(max-width: 767px)').matches;
  const computer = await createComputer(simple);
  await nextTask();
  const ring = createRing();
  const { group: cubeGroup, cubes } = createCubes(simple);
  const shadow = createShadow();

  // Primero se acuesta y luego se ladea, como en el logo.
  ring.group.rotation.order = 'ZXY';

  // `pose` gira con el scroll y `tilt` con el mouse, para que no se estorben.
  const pose = new Group().add(computer.root, ring.group, cubeGroup);
  const tilt = new Group().add(pose, shadow);

  const view = { open: 0, labels: 0, enter: 1 };
  const pointer = { x: 0, y: 0 };
  const point = new Vector3();
  let layout = layoutFor(canvas.clientWidth, canvas.clientHeight);
  let ready = false;

  await nextTask();
  const stage = createStage({
    canvas,
    onContextLost: onFail,
    onResize: (width, height) => {
      layout = layoutFor(width, height);
    },
    onFrame: (time, delta) => {
      const open = view.open;
      const { camera, size } = stage;

      pose.rotation.set(lerp(0.06, layout.openX, open), lerp(-0.42, layout.openY, open), 0);
      pose.position.y = Math.sin(time * 0.8) * 0.05;

      const ease = 1 - Math.exp(-delta * 4);
      tilt.rotation.y += (pointer.x * 0.2 - tilt.rotation.y) * ease;
      tilt.rotation.x += (pointer.y * 0.12 - tilt.rotation.x) * ease;

      partNames.forEach((name, i) => {
        const { group, home, away, state } = computer.parts[name];
        group.position.lerpVectors(home, away, state.t);
        group.position.z += Math.sin(time * 0.9 + i * 1.3) * 0.05 * state.t;
      });
      // La base se inclina hacia la cámara para mostrar su cara roja.
      computer.parts.stand.group.rotation.x = computer.parts.stand.state.t * 1.2;
      computer.blades.rotation.z -= delta * (1.2 + open * 2.5);

      // El anillo abraza el monitor y se abre para dejar pasar las piezas.
      ring.group.rotation.set(-1.16 + Math.sin(time * 0.35) * 0.05, 0, -0.44 + Math.cos(time * 0.3) * 0.04);
      ring.group.scale.setScalar(lerp(1, 1.12, open));
      const angle = time * 0.45 + 2.4 + open * 2;
      ring.ball.position.set(Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, 0);

      for (const { mesh, home, phase } of cubes) {
        const spread = 1 + open * 0.3;
        mesh.position.set(home.x * spread, home.y * spread + Math.sin(time * 0.9 + phase) * 0.07, home.z + open * Math.sin(phase) * 1.6);
        mesh.rotation.set(open * (phase % 2) + 0.1, open * 1.6 + Math.sin(time * 0.4 + phase) * 0.18, 0);
      }

      shadow.material.opacity = Math.max(0, 1 - open * 2.2);

      // Aleja la cámara lo justo para que todo quepa en el lienzo.
      const tangent = Math.tan(MathUtils.degToRad(camera.fov / 2));
      const height = lerp(layout.closed.h, layout.open.h, open);
      const width = lerp(layout.closed.w, layout.open.w, open);
      const distance = Math.max(height, width / camera.aspect) / 2 / tangent;
      // En celular la escena entra desde abajo: sube el equipo para que se vea desde el inicio.
      const visibleHeight = distance * 2 * tangent;
      const room = Math.max(0, visibleHeight / 2 - MODEL_TOP);
      const lift = Math.min((1 - view.enter) * visibleHeight * 0.4, room);
      camera.position.set(0, 0.9 * (1 - open) - lift, distance);
      camera.lookAt(0, layout.center - lift, 0);
      camera.updateMatrixWorld();

      tilt.updateMatrixWorld();
      for (const label of labels) {
        label.style.opacity = String(view.labels);
        if (view.labels === 0) continue;
        const { group } = computer.parts[label.dataset.part as PartName];
        point.set(Number(label.dataset.x), Number(label.dataset.y), 0);
        group.localToWorld(point).project(camera);
        const x = ((point.x + 1) / 2) * size.width;
        const y = ((1 - point.y) / 2) * size.height;
        label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }

      if (!ready) {
        ready = true;
        onReady();
      }
    },
  });

  const key = new DirectionalLight('#ffffff', 2.2);
  key.position.set(-4, 7, 8);
  const rim = new DirectionalLight('#ffffff', 0.8);
  rim.position.set(6, 2, -4);
  stage.scene.add(tilt, key, rim);
  stage.start();
  await nextTask();

  // Recorrido: se desarma, se queda abierto un momento y se vuelve a armar.
  const timeline = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: track,
      start: () => `top top+=${headerHeight()}`,
      end: 'bottom bottom',
      scrub: 0.5,
      invalidateOnRefresh: true,
    },
  });
  const order: PartName[] = ['stand', 'back', 'frame', 'screen', 'fan', 'power', 'disk', 'ram', 'cpu', 'board'];
  timeline.to(view, { open: 1, duration: 0.4 }, 0.04);
  timeline.to(view, { open: 0, duration: 0.36 }, 0.62);
  order.forEach((name, i) => {
    const { state } = computer.parts[name];
    timeline.to(state, { t: 1, duration: 0.3 }, 0.04 + i * 0.012);
    timeline.to(state, { t: 0, duration: 0.28 }, 0.7 - i * 0.012);
  });
  timeline.to(view, { labels: 1, duration: 0.06, ease: 'none' }, 0.4);
  timeline.to(view, { labels: 0, duration: 0.05, ease: 'none' }, 0.61);
  timeline.to({}, { duration: 0.02 }, 0.98);

  const entrance = ScrollTrigger.create({
    trigger: track,
    start: 'top bottom',
    end: () => `top top+=${headerHeight()}`,
    onUpdate: (self) => (view.enter = self.progress),
    onRefresh: (self) => (view.enter = self.progress),
  });

  const handlePointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hasMouse) window.addEventListener('pointermove', handlePointer, { passive: true });

  return () => {
    window.removeEventListener('pointermove', handlePointer);
    entrance.kill();
    timeline.scrollTrigger?.kill();
    timeline.kill();
    stage.destroy();
  };
}

function headerHeight(): number {
  return document.querySelector('header')?.offsetHeight ?? 0;
}
