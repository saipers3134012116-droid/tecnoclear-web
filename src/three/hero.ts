import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DirectionalLight, Group, MathUtils, Mesh, PlaneGeometry, ShadowMaterial, Vector3 } from 'three';
import { createComputer, createCubes, createRing, createShadow, DISPLAY, partNames, type PartName } from './computer';
import { smooth, Spring } from './motion';
import { createStage, nextTask } from './stage';

const { clamp, degToRad, lerp } = MathUtils;

/** Altura del piso, justo bajo la base del monitor. */
const FLOOR = -2.49;

/** Espacio que ocupa el equipo armado, con el anillo y los cubos. Es la proporción de `portada-armado.png`. */
const CLOSED = { w: 8.4, h: 7, x: 0.1, y: 0.42 };

interface HeroElements {
  /** Zona alta que marca el recorrido del scroll. */
  track: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Lugar del equipo al abrir la página, junto al texto. */
  slot: HTMLElement;
  labels: HTMLElement[];
  onReady: () => void;
  onFail: () => void;
}

/**
 * Encuadre del equipo desarmado según la forma de la pantalla:
 * en horizontal las piezas se forman de lado a lado; en vertical, de arriba a abajo.
 */
function layoutFor(width: number, height: number) {
  const portrait = width / height < 0.9;
  return portrait
    ? { portrait, w: 8.3, h: 12.8, x: -1.14, y: -0.3, turn: 0.14, aimX: 0, aimY: -0.1 }
    : { portrait, w: 14, h: 7, x: 0.36, y: -0.98, turn: 0.2, aimX: -0.45, aimY: -0.2 };
}

export async function startHero({ track, canvas, slot, labels, onReady, onFail }: HeroElements): Promise<() => void> {
  gsap.registerPlugin(ScrollTrigger);

  const simple = window.matchMedia('(max-width: 767px)').matches;
  const computer = await createComputer(simple);
  await nextTask();
  const ring = createRing();
  const { group: cubeGroup, cubes } = createCubes(simple);
  const contact = createShadow();
  contact.position.y = FLOOR + 0.005;
  const floor = new Mesh(new PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#000000' }));
  floor.position.y = FLOOR;
  floor.receiveShadow = true;

  // Primero se acuesta y luego se ladea, como en el logo.
  ring.group.rotation.order = 'ZXY';

  // `pose` gira con el scroll y `tilt` con el mouse, para que no se estorben.
  const pose = new Group().add(computer.root, ring.group, cubeGroup);
  const tilt = new Group().add(pose);

  /**
   * Lo que pide el scroll, de 0 a 1.
   * center: del lado del texto al centro. open: desarmado. hold: paseo por las piezas. dive: entrada a la pantalla.
   */
  const view = { center: 0, open: 0, hold: 0, labels: 0, dive: 0 };
  /** Entrada al cargar: el equipo sube y gira hasta su lugar. */
  const intro = new Spring(9, 0.85, 0, false);
  // Los resortes siguen al scroll con inercia: cada cosa arranca y frena según su peso.
  const springs = {
    center: new Spring(60),
    open: new Spring(45),
    hold: new Spring(30),
    dive: new Spring(90),
    x: new Spring(22, 0.8),
    y: new Spring(22, 0.8),
  };
  const partSprings = Object.fromEntries(
    partNames.map((name) => [name, new Spring(70 / computer.parts[name].weight, 0.72)]),
  ) as Record<PartName, Spring>;
  const pointer = { x: 0, y: 0 };
  const point = new Vector3();
  let layout = layoutFor(canvas.clientWidth, canvas.clientHeight);
  /** Centro y escala (píxeles por unidad) del equipo junto al texto. */
  const beside = { x: 0, y: 0, scale: 1 };
  let tumble = 0;
  let lastOpen: number | undefined;
  let ready = false;

  await nextTask();
  const stage = createStage({
    canvas,
    mood: 'night',
    shadows: !simple,
    onContextLost: onFail,
    onResize: (width, height) => {
      layout = layoutFor(width, height);
      const canvasBox = canvas.getBoundingClientRect();
      const slotBox = slot.getBoundingClientRect();
      beside.scale = Math.max(1, Math.min(slotBox.width / CLOSED.w, slotBox.height / CLOSED.h));
      beside.x = slotBox.left + slotBox.width / 2 - canvasBox.left - width / 2;
      beside.y = slotBox.top + slotBox.height / 2 - canvasBox.top - height / 2;
      for (const label of labels) label.dataset.side = layout.portrait ? label.dataset.vertical : label.dataset.horizontal;
    },
    onFrame: (time, delta) => {
      const { camera, size } = stage;
      const center = springs.center.step(view.center, delta);
      const open = springs.open.step(view.open, delta);
      const hold = springs.hold.step(view.hold, delta);
      const dive = Math.max(0, springs.dive.step(view.dive, delta));
      const entering = smooth(dive);
      /** Al entrar en la pantalla todo lo demás se aquieta. */
      const calm = 1 - Math.min(1, dive * 1.6);
      const arrive = intro.step(1, delta);

      // Al armarse queda de frente, listo para que la cámara entre en la pantalla.
      const closedTurn = lerp(-0.42, 0, Math.min(1, smooth(hold) * 0.6 + dive * 1.5));
      pose.rotation.set(
        lerp(0.05 * calm, layout.x, open),
        lerp(closedTurn, layout.y + (hold - 0.5) * 2 * layout.turn, open),
        Math.sin(Math.PI * clamp(open, 0, 1)) * 0.06,
      );
      pose.position.y = Math.sin(time * 0.8) * 0.04 * open * calm - (1 - arrive) * 0.9;
      pose.rotation.y -= (1 - arrive) * 0.7;
      pose.scale.setScalar(0.92 + 0.08 * arrive);
      tilt.rotation.y = springs.x.step(pointer.x * 0.16, delta) * calm;
      tilt.rotation.x = springs.y.step(pointer.y * 0.08, delta) * calm * open;

      partNames.forEach((name, i) => {
        const { group, home, away, awayWide, state, spin } = computer.parts[name];
        const t = partSprings[name].step(state.t, delta);
        // Vuelan en arco y se ladean a mitad de camino; ya abiertas, flotan apenas.
        const flight = Math.sin(Math.PI * clamp(t, 0, 1));
        const drift = Math.sin(time * 0.7 + i * 1.3) * t;
        group.position.lerpVectors(home, layout.portrait ? away : awayWide, t);
        group.position.y += flight * spin.x * 0.5 + drift * 0.035;
        group.rotation.set(
          spin.x * flight + drift * 0.02,
          spin.y * flight + Math.cos(time * 0.5 + i) * 0.025 * t,
          spin.z * flight,
        );
        // En vertical la base se inclina hacia la cámara para mostrar su cara roja.
        if (name === 'stand') group.rotation.x += t * (layout.portrait ? 1.2 : 0.15);
      });
      computer.blades.rotation.z -= delta * (2 + open * 7);

      // El anillo abraza el monitor, se abre para dejar pasar las piezas y al final deja entrar a la cámara.
      ring.group.rotation.set(-1.16 + Math.sin(time * 0.35) * 0.04, 0, -0.44 + Math.cos(time * 0.3) * 0.03);
      ring.group.scale.setScalar(lerp(1, 1.12, open) + dive * 1.6);
      const angle = time * 0.4 + 2.4 + open * 2;
      ring.ball.position.set(Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, 0);

      // Los cubos acumulan el impulso del desarme y siguen girando un momento.
      tumble += (open - (lastOpen ?? open)) * 2.2;
      lastOpen = open;
      for (const { mesh, home, phase } of cubes) {
        const spread = 1 + open * 0.35 + dive * 1.4;
        mesh.position.set(
          home.x * spread,
          home.y * spread + open * 0.9 + Math.sin(time * 0.7 + phase) * 0.06,
          home.z + open * Math.sin(phase) * 1.2 + dive * 2,
        );
        mesh.rotation.set(
          0.1 + tumble * (0.5 + (phase % 1)) + Math.sin(time * 0.3 + phase) * 0.08,
          tumble * (1 + (phase % 0.7)) + Math.sin(time * 0.35 + phase) * 0.16,
          tumble * 0.3,
        );
      }

      // Desarmado flota en el aire: la sombra del piso desaparece.
      const ground = Math.max(0, 1 - open * 2.4) * calm;
      contact.material.opacity = ground;
      floor.material.opacity = ground * 0.45;

      // Cámara: del lugar junto al texto al centro, y al final hasta llenar todo con la pantalla.
      const tangent = Math.tan(degToRad(camera.fov / 2));
      const full = Math.min(
        size.width / lerp(CLOSED.w * 1.04, layout.w, open),
        size.height / lerp(CLOSED.h * 1.04, layout.h, open),
      );
      const scale = beside.scale * (full / beside.scale) ** center;
      const far = size.height / scale / 2 / tangent;
      const near = DISPLAY.z + (Math.min(DISPLAY.h, DISPLAY.w / camera.aspect) / 2 / tangent) * 0.88;
      // La distancia se interpola por proporción: así la entrada se siente de velocidad pareja.
      const distance = far * (near / far) ** entering;
      const aimX = lerp(lerp(CLOSED.x, layout.aimX, open), 0, entering);
      const aimY = lerp(lerp(CLOSED.y, layout.aimY, open), 0, entering);
      camera.position.set(aimX, aimY + 0.9 * (1 - open) * (1 - entering), distance);
      camera.lookAt(aimX, aimY, 0);
      const shift = 1 - center;
      camera.setViewOffset(size.width, size.height, -beside.x * shift, -beside.y * shift, size.width, size.height);
      camera.updateMatrixWorld();

      computer.flash.material.opacity = smooth((dive - 0.62) / 0.36);
      computer.flash.visible = computer.flash.material.opacity > 0;

      tilt.updateMatrixWorld();
      for (const label of labels) {
        label.style.opacity = String(view.labels);
        if (view.labels === 0) continue;
        const { group } = computer.parts[label.dataset.part as PartName];
        const { x: tallX, y: tallY, wideX, wideY } = label.dataset;
        point.set(Number(layout.portrait ? tallX : wideX), Number(layout.portrait ? tallY : wideY), 0);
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

  const key = new DirectionalLight('#fffaf4', 2.4);
  key.position.set(-5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(simple ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 5;
  const rim = new DirectionalLight('#ffffff', 1.4);
  rim.position.set(7, 3, -6);
  // Contraluz rojo: dibuja el borde del equipo sobre el fondo oscuro.
  const glow = new DirectionalLight('#ff2a3a', 2.2);
  glow.position.set(-6, 2, -7);
  stage.scene.add(tilt, contact, floor, key, rim, glow);
  stage.start();
  await nextTask();

  // Recorrido: se centra, se desarma, se deja mirar, se arma y la cámara entra en la pantalla.
  const timeline = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    scrollTrigger: {
      trigger: track,
      start: () => `top top+=${headerHeight()}`,
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
    },
  });
  const order: PartName[] = ['stand', 'back', 'frame', 'screen', 'fan', 'power', 'disk', 'ram', 'cpu', 'board'];
  timeline.to(view, { center: 1, duration: 0.24 }, 0.02);
  timeline.to(view, { open: 1, duration: 0.28 }, 0.08);
  timeline.to(view, { hold: 1, duration: 0.46, ease: 'none' }, 0.26);
  timeline.to(view, { open: 0, duration: 0.21 }, 0.52);
  order.forEach((name, i) => {
    const { state } = computer.parts[name];
    timeline.to(state, { t: 1, duration: 0.2 }, 0.09 + i * 0.009);
    timeline.to(state, { t: 0, duration: 0.15 }, 0.6 - i * 0.009);
  });
  timeline.to(view, { labels: 1, duration: 0.04, ease: 'none' }, 0.34);
  timeline.to(view, { labels: 0, duration: 0.03, ease: 'none' }, 0.5);
  timeline.to(view, { dive: 1, duration: 0.13, ease: 'none' }, 0.75);
  // Servicios empieza a subir sobre la pantalla ya blanca.
  timeline.to({}, { duration: 0.12 }, 0.88);

  const handlePointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hasMouse) window.addEventListener('pointermove', handlePointer, { passive: true });

  return () => {
    window.removeEventListener('pointermove', handlePointer);
    timeline.scrollTrigger?.kill();
    timeline.kill();
    stage.destroy();
  };
}

function headerHeight(): number {
  return document.querySelector('header')?.offsetHeight ?? 0;
}
