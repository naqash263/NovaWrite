// The contact page's 3D scene. It answers the form: the model follows the chosen need, the ring
// fills as fields are completed, and the envelope leaves when the message is sent. Loaded on demand
// by ContactStage; nothing else may import this file, because it brings in Three.js.
import {
  AdditiveBlending, AmbientLight, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, PointLight, Scene, Shape, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, WebGLRenderer, type BufferGeometry, type Texture,
} from 'three';
import { body, breathe, glowTexture, laptop, phone } from './scene-parts';

export type Need = 'website' | 'app' | 'ai' | 'marketing' | 'other';

export interface ContactScene {
  setNeed(need: Need | ''): void;
  /** How many of the four required fields are done. */
  setProgress(done: number): void;
  send(): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

const colours = { idle: '#ffbe3d', website: '#4fb8ff', app: '#2fd08a', ai: '#9a8cff', marketing: '#ff8a5c', other: '#35d0d8', sent: '#3ddc91' };
type Pose = keyof typeof colours;
const STEPS = 4;

const paint = (color: string, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, ...extra });
function place(geometry: BufferGeometry, material: MeshStandardMaterial, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}
const slab = (w: number, h: number, d: number, r: number, material: MeshStandardMaterial, x = 0, y = 0, z = 0) => {
  const mesh = body(w, h, d, r, material);
  mesh.position.set(x, y, z);
  return mesh;
};

function envelope() {
  const g = new Group();
  const white = paint('#f7fbfb');
  g.add(slab(3, 1.95, 0.22, 0.12, white));
  const triangle = new Shape([new Vector2(-1.38, 0.86), new Vector2(1.38, 0.86), new Vector2(0, -0.2)]);
  const flap = new Mesh(new ExtrudeGeometry(triangle, { depth: 0.05, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 3 }), paint('#ffbe3d'));
  flap.position.z = 0.12;
  g.add(flap, place(new CylinderGeometry(0.24, 0.24, 0.1, 40), paint('#f2704e'), 0, -0.02, 0.23).rotateX(Math.PI / 2));
  return g;
}

function chat() {
  const g = new Group();
  const bubble = (w: number, color: string, line: string, x: number, y: number, z: number) => {
    const b = new Group();
    b.add(slab(w, 0.86, 0.26, 0.28, paint(color)));
    [0.72, 0.46].forEach((part, i) => b.add(slab((w - 0.5) * part, 0.11, 0.09, 0.04, paint(line), (-(w - 0.5) * (1 - part)) / 2, 0.15 - i * 0.28, 0.14)));
    b.position.set(x, y, z);
    return b;
  };
  const core = place(new IcosahedronGeometry(0.72, 1), new MeshStandardMaterial({ color: '#9a8cff', flatShading: true, roughness: 0.2, metalness: 0.35 }), -0.95, -0.15, 0.3);
  core.name = 'spin';
  g.add(core, bubble(2, '#1f9d6b', '#d8f5e6', 0.75, 0.95, -0.1), bubble(1.7, '#f7fbfb', '#3fa3aa', 0.95, -0.25, 0.25));
  return g;
}

function growth() {
  const g = new Group();
  ['#3fa3aa', '#4fb8ff', '#ffbe3d', '#ff8a5c'].forEach((color, i) => {
    const h = 0.7 + i * 0.52;
    g.add(slab(0.52, h, 0.52, 0.08, paint(color), -1.35 + i * 0.7, -1.2 + h / 2, -0.2));
  });
  const lens = new Group();
  lens.add(new Mesh(new TorusGeometry(0.62, 0.1, 16, 56), paint('#f7fbfb')));
  lens.add(new Mesh(new CircleGeometry(0.6, 40), new MeshStandardMaterial({ color: '#cdeff2', transparent: true, opacity: 0.25, roughness: 0.05 })));
  lens.add(place(new CylinderGeometry(0.1, 0.12, 0.95, 24), paint('#f7fbfb'), 0, -1.15, 0));
  lens.rotation.z = -0.7;
  lens.position.set(0.05, 0.35, 0.75);
  g.add(lens);
  return g;
}

function pieces() {
  const g = new Group();
  const cube = (color: string, x: number, y: number, z: number, turn: number) => {
    const c = slab(0.95, 0.95, 0.95, 0.12, paint(color), x, y, z);
    c.rotation.y = turn;
    return c;
  };
  g.add(cube('#f2704e', -0.62, -0.72, 0, 0.2), cube('#3fa3aa', 0.55, -0.72, 0.1, -0.25), cube('#ffbe3d', -0.05, 0.25, 0, 0.45));
  const ring = place(new TorusGeometry(0.34, 0.13, 16, 40), paint('#f7fbfb'), 0, 1.1, 0);
  ring.name = 'spin';
  g.add(ring);
  return g;
}

function done() {
  const g = new Group();
  const coin = place(new CylinderGeometry(1.15, 1.15, 0.3, 64), paint('#1f9d6b'));
  coin.rotation.x = Math.PI / 2;
  const white = paint('#ffffff');
  const short = slab(0.24, 0.66, 0.16, 0.06, white, -0.36, -0.12, 0.2);
  short.rotation.z = 0.78;
  const long = slab(0.24, 1.15, 0.16, 0.06, white, 0.2, 0.05, 0.2);
  long.rotation.z = -0.78;
  g.add(coin, short, long);
  return g;
}

export async function createContactScene(canvas: HTMLCanvasElement, onTooSlow: () => void): Promise<ContactScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  let ratio = Math.min(window.devicePixelRatio, 1.75);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);

  const loader = new TextureLoader();
  const load = async (name: string): Promise<Texture> => {
    const texture = await loader.loadAsync(`/images/case-studies/${name}.webp`);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  };
  let web: Texture;
  let app: Texture;
  try {
    [web, app] = await Promise.all([load('timetotime-home'), load('zakifi-home')]);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  await breathe();

  const black = new MeshStandardMaterial({ color: '#10181b', roughness: 0.38, metalness: 0.65 });
  const silver = new MeshStandardMaterial({ color: '#aebcc0', roughness: 0.42, metalness: 0.55 });
  const models: Record<Pose, Group> = {
    idle: envelope(),
    website: laptop(web, 1200 / 675, silver, black),
    app: phone(app, black),
    ai: chat(),
    marketing: growth(),
    other: pieces(),
    sent: done(),
  };
  models.app.scale.setScalar(1.08);
  const holders = Object.fromEntries(
    Object.entries(models).map(([pose, model]) => {
      const holder = new Group().add(model);
      holder.scale.setScalar(0.0001);
      holder.visible = false;
      scene.add(holder);
      return [pose, holder];
    }),
  ) as Record<Pose, Group>;
  await breathe();

  const glow = new Color(colours.idle);
  const goal = new Color(colours.idle);
  const pool = new Mesh(new CircleGeometry(3.4, 48), new MeshBasicMaterial({ map: glowTexture(), color: glow, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -1.72;
  scene.add(pool);
  // One arc for each required field
  const gap = 0.16;
  const arcs = Array.from({ length: STEPS }, (_, i) => {
    const material = new MeshBasicMaterial({ color: '#2b5a62' });
    const arc = new Mesh(new TorusGeometry(2.35, 0.055, 10, 40, (Math.PI * 2) / STEPS - gap), material);
    arc.rotation.set(-Math.PI / 2, 0, Math.PI * 0.75 - (i + 1) * ((Math.PI * 2) / STEPS) + gap / 2);
    arc.position.y = -1.68;
    scene.add(arc);
    return material;
  });
  const sparks = Array.from({ length: 26 }, (_, i) => {
    const spark = new Mesh(i % 2 ? new BoxGeometry(0.1, 0.1, 0.1) : new SphereGeometry(0.06, 10, 8), new MeshBasicMaterial({ color: ['#ffbe3d', '#3ddc91', '#4fb8ff', '#ff8a5c'][i % 4] }));
    spark.visible = false;
    scene.add(spark);
    return spark;
  });

  scene.add(new AmbientLight('#cfe6ea', 1.3));
  const key = new DirectionalLight('#ffffff', 2.8);
  key.position.set(3, 5, 6);
  const rim = new PointLight(glow, 45, 14);
  rim.position.set(0, 0.4, -2.4);
  scene.add(key, rim);

  let pose: Pose = 'idle';
  let done4 = 0;
  let sentAt = 0;
  let visible = true;
  let energy = 1;
  let touched = performance.now();
  const tilt = new Vector2();
  const tiltGoal = new Vector2();
  const lit = new Color();
  const dim = new Color('#2b5a62');

  const wake = () => {
    touched = performance.now();
  };
  const show = (next: Pose) => {
    pose = next;
    goal.set(colours[next]);
    wake();
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const distance = Math.max(9, 10.2 / camera.aspect);
    camera.position.set(0, 1.5, distance);
    camera.lookAt(0, -0.38, 0);
    camera.updateProjectionMatrix();
    wake();
  };
  const sizes = new ResizeObserver(resize);

  let last = 0;
  let counted = 0;
  let slow = 0;
  let clock = 0;
  const frame = (time: number) => {
    const dt = last ? Math.min(time - last, 100) : 16;
    if (last && counted < 40) {
      counted += 1;
      slow += time - last;
      if (counted === 40) {
        if (slow / 40 > 90) return onTooSlow();
        if (slow / 40 > 28 && ratio > 1) {
          ratio = 1;
          resize();
        }
      }
    }
    last = time;
    // Rests a few seconds after the visitor stops, and stops drawing until they move again
    const awake = performance.now() - touched < 5000 || sentAt > 0;
    energy += ((awake ? 1 : 0) - energy) * (1 - Math.exp(-dt / 600));
    if (!awake && energy < 0.004) return;
    clock += dt * energy;

    const ease = 1 - Math.exp(-dt / 170);
    glow.lerp(goal, ease * 0.5);
    pool.material.color.copy(glow);
    rim.color.copy(glow);
    lit.copy(glow);
    arcs.forEach((material, i) => material.color.lerp(i < done4 ? lit : dim, ease));
    tilt.lerp(tiltGoal, ease * 0.6);

    (Object.keys(holders) as Pose[]).forEach((name) => {
      const holder = holders[name];
      const active = name === pose;
      const size = holder.scale.x + ((active ? 1 : 0) - holder.scale.x) * ease * (active ? 0.75 : 1.5);
      holder.visible = size > 0.01;
      holder.scale.setScalar(Math.max(size, 0.0001));
      holder.position.set(0, Math.sin(clock / 900) * 0.08, 0);
      holder.rotation.set(tilt.y * 0.16, -0.32 + tilt.x * 0.45 + Math.sin(clock / 1700) * 0.12 + (1 - size) * (active ? -2.6 : 2.6), 0);
      holder.traverse((part) => {
        if (part.name === 'spin') part.rotation.y = clock / 1400;
      });
    });

    if (sentAt) {
      const t = (time - sentAt) / 1000;
      if (t < 1.25) {
        // The envelope dips, turns and shrinks away into the distance, always inside the canvas
        const k = Math.max(0, t - 0.25);
        holders.idle.visible = true;
        holders.idle.scale.setScalar(Math.max(0.0001, Math.min(1, t * 5) * (1 - k * k)));
        holders.idle.position.set(k * 1.5, -Math.sin(Math.min(t, 0.25) * 12) * 0.25 + k * 1.3, -k * 4);
        holders.idle.rotation.set(-k * 0.7, -0.32 + k * 1.4, -k * 0.9);
      } else if (pose !== 'sent') {
        show('sent');
        sparks.forEach((spark, i) => {
          spark.visible = true;
          spark.position.set(0, 0, 0.2);
          const a = (i / sparks.length) * Math.PI * 2;
          spark.userData.v = [Math.cos(a) * (2.2 + (i % 3)), 2.4 + (i % 5) * 0.6 + Math.sin(a), Math.sin(a) * 1.4];
        });
      } else {
        sparks.forEach((spark) => {
          if (!spark.visible) return;
          const v = spark.userData.v as number[];
          const s = dt / 1000;
          spark.position.x += v[0] * s;
          spark.position.y += v[1] * s;
          spark.position.z += v[2] * s;
          v[1] -= 7 * s;
          spark.rotation.x += s * 6;
          if (spark.position.y < -1.8) spark.visible = false;
        });
        if (t > 5) sentAt = 0;
      }
    }
    renderer.render(scene, camera);
  };
  const run = () => {
    last = 0;
    renderer.setAnimationLoop(visible && !document.hidden ? frame : null);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    tiltGoal.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    wake();
  };
  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('visibilitychange', run);

  resize();
  sizes.observe(canvas);
  Object.values(holders).forEach((holder) => (holder.visible = true));
  await renderer.compileAsync(scene, camera);
  Object.values(holders).forEach((holder) => (holder.visible = false));
  holders.idle.scale.setScalar(1);
  await breathe();
  run();

  return {
    setNeed(need) {
      if (!sentAt && pose !== 'sent') show(need || 'idle');
    },
    setProgress(value) {
      done4 = value;
      wake();
    },
    send() {
      if (sentAt || pose === 'sent') return;
      done4 = STEPS;
      show('idle');
      sentAt = performance.now();
    },
    setVisible(value) {
      if (value === visible) return;
      visible = value;
      run();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      sizes.disconnect();
      window.removeEventListener('pointermove', move);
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
