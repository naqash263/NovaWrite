// The 3D product ring in the home page hero. Loaded on demand by ProductStage; nothing else may
// import this file, because it brings in Three.js.
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, ExtrudeGeometry, Fog, Group, LineBasicMaterial, LineLoop,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PointLight, Points, PointsMaterial, Raycaster, Scene, Shape, ShapeGeometry, SRGBColorSpace,
  TextureLoader, Vector2, WebGLRenderer, AdditiveBlending, type Object3D, type Texture,
} from 'three';
import type { StageProduct } from './products';

export interface StageScene {
  focus(index: number): void;
  setPlaying(playing: boolean): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

interface Options {
  products: StageProduct[];
  background: string;
  onFocus(index: number): void;
  onOpen(index: number): void;
  /** The device draws too slowly to be worth it. */
  onTooSlow(): void;
}

/** Gives the browser a turn, so building the stage never blocks a click or scroll for long. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

const HOLD = 4200; // ms a product stays in front
const RADIUS = 3.1;

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return s;
}

function body(w: number, h: number, depth: number, r: number, material: MeshStandardMaterial) {
  const bevel = Math.min(0.035, depth / 3);
  const geometry = new ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r), { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return new Mesh(geometry, material);
}

function screen(w: number, h: number, r: number, texture: Texture) {
  const geometry = new ShapeGeometry(roundedRect(w, h, r), 8);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return new Mesh(geometry, new MeshBasicMaterial({ map: texture }));
}

function phone(texture: Texture, shell: MeshStandardMaterial) {
  const g = new Group();
  const h = 2.75;
  const w = (h - 0.12) * (540 / 1169) + 0.12;
  const glass = screen(w - 0.12, h - 0.12, 0.14, texture);
  glass.position.z = 0.076;
  g.add(body(w, h, 0.15, 0.17, shell), glass);
  return g;
}

function laptop(texture: Texture, aspect: number, shell: MeshStandardMaterial, dark: MeshStandardMaterial) {
  const g = new Group();
  const w = 3.3;
  const h = (w - 0.14) / aspect + 0.14;
  const lid = new Group();
  const glass = screen(w - 0.14, h - 0.14, 0.04, texture);
  glass.position.set(0, h / 2, 0.042);
  const back = body(w, h, 0.08, 0.09, shell);
  back.position.y = h / 2;
  lid.add(back, glass);
  lid.rotation.x = -0.16;
  lid.position.set(0, -h / 2 + 0.05, -0.6);
  const base = body(w, 1.9, 0.09, 0.09, shell);
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, -h / 2, 0.36);
  const keys = new Mesh(new ShapeGeometry(roundedRect(w - 0.4, 0.85, 0.05)), dark);
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, -h / 2 + 0.047, 0.1);
  g.add(lid, base, keys);
  return g;
}

function monitor(texture: Texture, aspect: number, shell: MeshStandardMaterial) {
  const g = new Group();
  const w = 3.7;
  const h = (w - 0.14) / aspect + 0.14;
  const glass = screen(w - 0.14, h - 0.14, 0.05, texture);
  glass.position.z = 0.072;
  const head = new Group();
  head.add(body(w, h, 0.14, 0.09, shell), glass);
  head.rotation.x = -0.1;
  head.position.y = 0.25;
  const neck = body(0.42, 0.85, 0.12, 0.05, shell);
  neck.position.set(0, -h / 2 - 0.02, -0.16);
  const foot = body(1.5, 0.95, 0.08, 0.2, shell);
  foot.rotation.x = -Math.PI / 2;
  foot.position.set(0, -h / 2 - 0.42, -0.05);
  g.add(head, neck, foot);
  return g;
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.75)');
  g.addColorStop(0.45, 'rgba(255,255,255,.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

export async function createStageScene(canvas: HTMLCanvasElement, { products, background, onFocus, onOpen, onTooSlow }: Options): Promise<StageScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  let ratio = Math.min(window.devicePixelRatio, 1.75);
  const scene = new Scene();
  scene.fog = new Fog(background, 8.6, 15.8);
  const camera = new PerspectiveCamera(32, 1, 0.1, 40);

  const loader = new TextureLoader();
  const load = async (name: string) => {
    const texture = await loader.loadAsync(`/images/case-studies/${name}.webp`);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  };
  let textures: Texture[][];
  try {
    textures = await Promise.all(products.map((p) => Promise.all(p.screens.map(load))));
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const black = new MeshStandardMaterial({ color: '#10181b', roughness: 0.38, metalness: 0.65 });
  const silver = new MeshStandardMaterial({ color: '#aebcc0', roughness: 0.42, metalness: 0.55 });

  for (const texture of textures.flat()) {
    await breathe();
    renderer.initTexture(texture);
  }

  const step = (Math.PI * 2) / products.length;
  const holders: Group[] = [];
  for (const [i, p] of products.entries()) {
    await breathe();
    const holder = new Group();
    const [first, second] = textures[i];
    const aspect = (t: Texture) => (t.image as HTMLImageElement).width / (t.image as HTMLImageElement).height;
    if (p.device === 'phones') {
      const front = phone(first, black);
      front.position.set(-0.62, 0, 0.35);
      front.rotation.y = 0.14;
      const behind = phone(second, black);
      behind.position.set(0.78, 0.12, -0.3);
      behind.rotation.y = -0.3;
      holder.add(front, behind);
    } else {
      holder.add(p.device === 'monitor' ? monitor(first, aspect(first), black) : laptop(first, aspect(first), silver, black));
    }
    holder.userData.index = i;
    scene.add(holder);
    holders.push(holder);
  }

  // The stage: a pool of light, two rings and slow dust, all in the front product's colour
  const glow = new Color(products[0].glow);
  const pool = new Mesh(new CircleGeometry(4.6, 48), new MeshBasicMaterial({ map: glowTexture(), color: glow, transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending, fog: false }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -1.52;
  scene.add(pool);
  const ringMaterial = new LineBasicMaterial({ color: glow, transparent: true, opacity: 0.55 });
  const rings = [RADIUS + 0.25, RADIUS + 1.1].map((r) => {
    const points = new Float32Array(128 * 3);
    for (let i = 0; i < 128; i++) points.set([Math.cos((i / 128) * Math.PI * 2) * r, -1.5, Math.sin((i / 128) * Math.PI * 2) * r], i * 3);
    const ring = new LineLoop(new BufferGeometry().setAttribute('position', new BufferAttribute(points, 3)), ringMaterial);
    scene.add(ring);
    return ring;
  });
  const dustPoints = new Float32Array(140 * 3);
  for (let i = 0; i < 140; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 2.2 + Math.random() * 3.6;
    dustPoints.set([Math.cos(a) * r, -1.4 + Math.random() * 3.8, Math.sin(a) * r], i * 3);
  }
  const dust = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(dustPoints, 3)), new PointsMaterial({ color: glow, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dust);

  scene.add(new AmbientLight('#cfe6ea', 1.1));
  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(3, 5, 6);
  const rim = new PointLight(glow, 40, 14);
  rim.position.set(0, 1.4, -1.2);
  scene.add(key, rim);

  // Angles only grow or shrink; the front product is the nearest multiple of `step`
  let target = 0;
  let angle = -1.5;
  let current = 0;
  let playing = true;
  let visible = true;
  let held = 0;
  const tilt = new Vector2();
  const tiltTarget = new Vector2();
  const goal = new Color(glow);

  const settle = (index: number, tell = true) => {
    held = 0;
    if (index === current) return;
    current = index;
    goal.set(products[index].glow);
    if (tell) onFocus(index);
  };
  const focus = (index: number) => {
    const turn = Math.round(target / step);
    let delta = (((index - turn) % products.length) + products.length) % products.length;
    if (delta > products.length / 2) delta -= products.length;
    target = (turn + delta) * step;
    settle(index, false);
  };

  const place = (time: number) => {
    holders.forEach((holder, i) => {
      const a = i * step - angle;
      const front = (Math.cos(a) + 1) / 2;
      holder.position.set(Math.sin(a) * RADIUS * 1.18, Math.sin(time / 1500 + i * 1.7) * 0.05 + (1 - front) * 0.42, Math.cos(a) * RADIUS);
      holder.rotation.set(tilt.y * 0.09 * front, Math.sin(a) * 0.62 + tilt.x * 0.24 * front, 0);
      holder.scale.setScalar(0.66 + front * 0.34);
    });
    rings[0].rotation.y = -angle;
    dust.rotation.y = -angle * 0.4 + time / 26000;
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the front product and part of its neighbours in view at every shape
    const distance = Math.max(10.6, 11.4 / Math.min(1.25, camera.aspect));
    camera.position.set(0, 1.2, distance);
    camera.lookAt(0, -0.42, 0); // leaves room under the devices for the caption
    camera.updateProjectionMatrix();
  };
  const sizes = new ResizeObserver(resize);

  let last = 0;
  let slow = 0;
  let counted = 0;
  const frame = (time: number) => {
    const dt = last ? Math.min(time - last, 100) : 16;
    if (last && counted < 40) {
      counted += 1;
      slow += time - last;
      if (counted === 40) {
        const average = slow / 40;
        if (average > 90) return onTooSlow();
        if (average > 28 && ratio > 1) {
          ratio = 1;
          resize();
        }
      }
    }
    last = time;
    const ease = 1 - Math.exp(-dt / 260);
    if (playing && !dragging) {
      held += dt;
      if (held > HOLD) {
        target += step;
        settle((((Math.round(target / step) % products.length) + products.length) % products.length));
      }
    }
    angle += (target - angle) * ease;
    tilt.lerp(tiltTarget, ease);
    glow.lerp(goal, ease * 0.6);
    pool.material.color.copy(glow);
    ringMaterial.color.copy(glow);
    dust.material.color.copy(glow);
    rim.color.copy(glow);
    place(time);
    renderer.render(scene, camera);
  };
  const run = () => {
    last = 0;
    renderer.setAnimationLoop(visible && !document.hidden ? frame : null);
  };

  // Drag sideways to turn the ring; a click opens the front product or brings another forward
  let dragging = false;
  let dragX = 0;
  let moved = 0;
  const down = (e: PointerEvent) => {
    dragging = true;
    dragX = e.clientX;
    moved = 0;
  };
  const move = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    if (e.pointerType === 'mouse') tiltTarget.set(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1).clampScalar(-1, 1);
    if (!dragging) return;
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    moved += Math.abs(dx);
    target -= (dx / box.width) * 3.4;
    angle -= (dx / box.width) * 2.2;
  };
  const up = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    target = Math.round(target / step) * step;
    settle((((Math.round(target / step) % products.length) + products.length) % products.length));
    if (moved > 6 || e.type === 'pointercancel') return;
    const box = canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera);
    let hit: Object3D | null = ray.intersectObjects(holders, true)[0]?.object ?? null;
    while (hit && hit.userData.index === undefined) hit = hit.parent;
    if (!hit) return;
    if (hit.userData.index === current) onOpen(current);
    else {
      focus(hit.userData.index);
      onFocus(hit.userData.index);
    }
  };
  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  document.addEventListener('visibilitychange', run);

  resize();
  sizes.observe(canvas);
  place(0);
  await breathe();
  await renderer.compileAsync(scene, camera);
  await breathe();
  renderer.render(scene, camera);
  run();

  return {
    focus,
    setPlaying(value) {
      playing = value;
      held = 0;
    },
    setVisible(value) {
      if (value === visible) return;
      visible = value;
      run();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      sizes.disconnect();
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.removeEventListener('visibilitychange', run);
      scene.traverse((o) => {
        const mesh = o as Mesh;
        mesh.geometry?.dispose();
        for (const m of [mesh.material ?? []].flat()) {
          (m as MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
