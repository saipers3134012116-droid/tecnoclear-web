import { HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

const MAX_PIXEL_RATIO = 2;

/** Cede el turno al navegador, para que la página responda mientras se arma la escena. */
export const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  /** Tamaño del lienzo en píxeles CSS. */
  size: { width: number; height: number };
  /** Se llama cuando la escena ya está completa: prepara la tarjeta gráfica y empieza a dibujar. */
  start: () => void;
  destroy: () => void;
}

interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Se llama en cada cuadro, solo mientras la escena está a la vista. */
  onFrame: (elapsed: number, delta: number) => void;
  onResize?: (width: number, height: number) => void;
  onContextLost?: () => void;
}

/**
 * Base común de las escenas: renderizador, luz ambiental, tamaño y pausa.
 * No dibuja si el lienzo está fuera de pantalla o la pestaña está oculta.
 */
export function createStage({ canvas, onFrame, onResize, onContextLost }: StageOptions): Stage {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  // Revisar errores obliga a esperar la compilación y bloquea la página: solo en desarrollo.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const scene = new Scene();
  // Luz de relleno simple: un mapa de reflejos bloquearía la página mientras se calcula.
  scene.add(new HemisphereLight('#ffffff', '#9aa2ab', 2.3));


  const camera = new PerspectiveCamera(26, 1, 1, 80);
  const size = { width: 1, height: 1 };
  let pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);

  const resize = () => {
    size.width = Math.max(1, canvas.clientWidth);
    size.height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    onResize?.(size.width, size.height);
  };

  let prepared = false;
  let destroyed = false;
  let inView = false;
  let running = false;
  let last = 0;
  let elapsed = 0;
  let slowFrames = 0;

  const frame = (now: number) => {
    const raw = now - last;
    last = now;
    const delta = Math.min(raw, 50) / 1000;
    elapsed += delta;

    // Si el equipo no alcanza a dibujar con fluidez, baja la resolución por pasos.
    slowFrames = raw > 28 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 30 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.5);
      slowFrames = 0;
      resize();
    }

    onFrame(elapsed, delta);
    renderer.render(scene, camera);
  };

  const update = () => {
    const shouldRun = prepared && !destroyed && inView && !document.hidden;
    if (shouldRun === running) return;
    running = shouldRun;
    last = performance.now();
    renderer.setAnimationLoop(shouldRun ? frame : null);
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
    // Cambiar el tamaño borra el lienzo: se vuelve a dibujar de una vez para que no parpadee.
    if (running) renderer.render(scene, camera);
  });
  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? false;
    update();
  });

  const handleLost = (event: Event) => {
    event.preventDefault();
    onContextLost?.();
  };

  resize();
  resizeObserver.observe(canvas);
  viewObserver.observe(canvas);
  document.addEventListener('visibilitychange', update);
  canvas.addEventListener('webglcontextlost', handleLost);

  return {
    scene,
    camera,
    size,
    start() {
      // Compila en segundo plano; mientras tanto la página muestra la imagen de espera.
      const prepare = async () => {
        await nextTask();
        if (destroyed) return;
        await renderer.compileAsync(scene, camera);
        prepared = true;
        update();
      };
      void prepare();
    },
    destroy() {
      destroyed = true;
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', update);
      canvas.removeEventListener('webglcontextlost', handleLost);
      scene.traverse((object) => {
        const { geometry, material } = object as { geometry?: { dispose(): void }; material?: unknown };
        geometry?.dispose();
        for (const item of [material].flat()) {
          (item as { map?: { dispose(): void } } | undefined)?.map?.dispose();
          (item as { dispose?: () => void } | undefined)?.dispose?.();
        }
      });
      renderer.dispose();
    },
  };
}
