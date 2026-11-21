/**
 * The scene itself. Static named imports only — Rollup can tree-shake the
 * `three` barrel down to the ~35 symbols used here (WebGLRenderer, the
 * geometries/materials below), instead of shipping the whole library.
 */
import {
  AmbientLight,
  DirectionalLight,
  EdgesGeometry,
  GridHelper,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PointLight,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";

export interface MountOptions {
  canvas: HTMLCanvasElement;
  host: HTMLElement;
  reduceMotion: boolean;
}

export function mountCrystal({ canvas, host, reduceMotion }: MountOptions): void {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0.15, 6);

  scene.add(new AmbientLight(0xffffff, 0.7));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new PointLight(0x8b7cff, 40, 30);
  rim.position.set(-4, -1, -3);
  scene.add(rim);

  const group = new Group();
  scene.add(group);

  // Faceted octahedron: the system, rendered as glass.
  const geo = new OctahedronGeometry(1.5, 0);
  const core = new Mesh(
    geo,
    new MeshPhysicalMaterial({
      color: 0x9fd0ff,
      metalness: 0.1,
      roughness: 0.12,
      transmission: 0.55,
      thickness: 1.6,
      ior: 1.45,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
  );
  group.add(core);

  group.add(
    new LineSegments(
      new EdgesGeometry(geo),
      new LineBasicMaterial({ color: 0x0071e3, transparent: true, opacity: 0.55 }),
    ),
  );

  // Three satellites on inclined orbits.
  const satellites: Array<{ pivot: Group; phase: number }> = [];
  const specs: ReadonlyArray<readonly [number, number, number]> = [
    [0x0071e3, 2.7, 0],
    [0x8b7cff, 3.3, 2.1],
    [0x30d158, 2.4, 4.2],
  ];
  for (const [color, radius, phase] of specs) {
    const mesh = new Mesh(
      new SphereGeometry(0.09, 20, 20),
      new MeshBasicMaterial({ color }),
    );
    const pivot = new Group();
    pivot.rotation.x = 0.5;
    mesh.position.x = radius;
    pivot.add(mesh);
    group.add(pivot);
    satellites.push({ pivot, phase });
  }

  const grid = new GridHelper(20, 26, 0x1d3a5f, 0x122338);
  grid.position.y = -1.9;
  const gridMaterial = grid.material as LineBasicMaterial;
  gridMaterial.transparent = true;
  gridMaterial.opacity = 0.55;
  scene.add(grid);

  const fit = () => {
    const { width, height } = host.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  fit();
  new ResizeObserver(fit).observe(host);

  // Pointer parallax, normalised to -0.5 … 0.5.
  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener(
    "pointermove",
    (event) => {
      pointerX = event.clientX / window.innerWidth - 0.5;
      pointerY = event.clientY / window.innerHeight - 0.5;
    },
    { passive: true },
  );

  const render = (time: number) => {
    if (!reduceMotion) {
      group.rotation.y = time * 0.3;
      group.rotation.x = Math.sin(time * 0.4) * 0.12;
      core.rotation.y = -time * 0.2;
      for (const { pivot, phase } of satellites) pivot.rotation.z = time * 0.5 + phase;
    }
    group.position.x = pointerX * 0.5;
    group.position.y = -pointerY * 0.3;
    renderer.render(scene, camera);
  };

  if (reduceMotion) {
    render(0);
    return; // one frame is all a reduced-motion visitor needs
  }

  let raf = 0;
  let visible = false;
  const start = performance.now();

  const loop = () => {
    raf = requestAnimationFrame(loop);
    render((performance.now() - start) / 1000);
  };
  const play = () => {
    if (raf || document.hidden) return;
    raf = requestAnimationFrame(loop);
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  // Only animate while the hero is actually on screen.
  new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        visible = entry.isIntersecting;
        if (visible) play();
        else pause();
      }
    },
    { threshold: 0.05 },
  ).observe(host);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (visible) play();
  });
}
