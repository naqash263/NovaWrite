// 3D versions of diagrams in articles. Loaded on demand by guide3d.ts; nothing else may import this
// file, because it brings in Three.js.
import {
  AmbientLight, BoxGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer, type Material, type Object3D, type Texture,
} from 'three';
import { dimensions, keeps, levelOn, orders, stock, truckOn } from './guide-data';
import { body, screen } from './scene-parts';

export type GuideName = 'star' | 'stock';
export interface GuideScene {
  /** The chosen filter (star) or the day (stock). */
  set(value: number): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}
interface Model {
  root: Group;
  /** Width and height that must fit into the picture, and the middle of it. */
  size: [number, number];
  middle: [number, number];
  set(value: number): void;
  /** Moves things on. Returns true while something still moves. */
  step(seconds: number): boolean;
}

const INK = '#10272c';
const TEAL = '#3fa3aa';
const AMBER = '#ffbe3d';
const PAPER = '#f7fbfb';
const paint = (color: string, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });

/** A table drawn on a slab; rows that a filter leaves out turn pale. */
function table(name: string, columns: string[], rows: (string | number)[][], w: number, head: string) {
  const canvas = document.createElement('canvas');
  const h = 0.32 * (rows.length + 2);
  canvas.width = Math.round(w * 260);
  canvas.height = Math.round((canvas.width * h) / w);
  const c = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const step = canvas.height / (rows.length + 2);
  const draw = (lit: (row: number) => boolean, strong: boolean) => {
    c.fillStyle = PAPER;
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = head;
    c.fillRect(0, 0, canvas.width, step);
    c.textBaseline = 'middle';
    const write = (text: string, x: number, row: number, color: string, weight: number) => {
      c.font = `${weight} ${step * 0.52}px "Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif`;
      c.fillStyle = color;
      c.fillText(text, x, step * (row + 0.54));
    };
    const at = (i: number) => canvas.width * (0.05 + (i * 0.94) / columns.length);
    write(name, at(0), 0, head === AMBER ? INK : '#fff', 700);
    columns.forEach((text, i) => write(text, at(i), 1, '#5b7378', 600));
    rows.forEach((cells, row) => {
      const on = lit(row);
      if (on && strong) {
        c.fillStyle = '#ffe3a3';
        c.fillRect(0, step * (row + 2), canvas.width, step);
      }
      cells.forEach((cell, i) => write(String(cell), at(i), row + 2, on ? INK : '#b9c7c9', on && strong ? 700 : 500));
    });
    texture.needsUpdate = true;
  };
  draw(() => true, false);
  const group = new Group();
  const face = screen(w, h, 0.05, texture);
  face.position.z = 0.081;
  group.add(body(w + 0.1, h + 0.1, 0.16, 0.08, paint('#dbe9ea')), face);
  return { group, h, draw };
}

function star(): Model {
  const root = new Group();
  const sales = table('Sales', ['Product', 'Customer', 'Date', 'Amount'], orders.map((o) => [...o]), 4.7, AMBER);
  sales.group.position.set(0, -1.05, 0.5);
  sales.group.rotation.x = -0.12;
  root.add(sales.group);
  const top = -1.05 + sales.h / 2;
  const arms = dimensions.map((d, i) => {
    const t = table(d.name, [d.name === 'Date' ? 'Day' : 'Name'], d.rows.map((r) => [r]), 1.75, '#146b75');
    const side = i - 1;
    t.group.position.set(side * 2.15, top + 1.6, side ? 0.35 : -0.35);
    t.group.rotation.y = -side * 0.32;
    const from = t.group.position.clone().add(new Vector3(0, -t.h / 2, 0));
    const to = new Vector3(side * 1.7, top - 0.02, 0.5);
    const path = new CatmullRomCurve3([from, from.clone().lerp(to, 0.45).add(new Vector3(0, -0.02, 0.25)), to]);
    const pipe = new Mesh(new TubeGeometry(path, 24, 0.045, 10), paint(TEAL, { emissive: new Color(TEAL), emissiveIntensity: 0.15 }));
    // Three drops that run from the outer table down into Sales
    const drops = [0, 1, 2].map(() => new Mesh(new SphereGeometry(0.1, 16, 12), new MeshBasicMaterial({ color: AMBER })));
    root.add(t.group, pipe, ...drops);
    return { t, path, pipe, drops, rest: t.group.position.z };
  });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let choice = -1;
  let clock = 0;
  return {
    root,
    size: [6.5, sales.h + 2.5],
    middle: [0, top - 0.1],
    set(value) {
      choice = value;
      sales.draw((row) => keeps(choice, row), choice >= 0);
      arms.forEach((arm, i) => arm.t.draw((row) => choice !== i || dimensions[i].rows[row] === dimensions[i].pick, choice === i));
    },
    step(seconds) {
      clock += calm ? 0 : seconds;
      let moving = choice >= 0 && !calm;
      arms.forEach((arm, i) => {
        const on = choice === i;
        const material = arm.pipe.material as MeshStandardMaterial;
        material.emissiveIntensity += ((on ? 0.7 : 0.1) - material.emissiveIntensity) * Math.min(1, seconds * 6);
        const gap = arm.rest + (on ? 0.35 : 0) - arm.t.group.position.z;
        arm.t.group.position.z += gap * Math.min(1, seconds * 6);
        moving ||= Math.abs(gap) > 0.002;
        arm.drops.forEach((drop, n) => {
          drop.visible = on;
          if (on) drop.position.copy(arm.path.getPoint((clock * 0.55 + n / 3) % 1));
        });
      });
      return moving;
    },
  };
}

function truck() {
  const g = new Group();
  const box = (w: number, h: number, d: number, color: string, x: number, y: number) => {
    const mesh = body(w, h, d, 0.07, paint(color));
    mesh.position.set(x, y, 0);
    g.add(mesh);
  };
  box(2, 1.25, 1.15, PAPER, 0.55, 0.95);
  box(0.8, 0.85, 1.1, AMBER, -0.95, 0.75);
  box(0.3, 0.32, 1.12, INK, -1.18, 0.95);
  const rubber = paint('#0b1a1e');
  [-0.9, 0.1, 1.1].forEach((x) => {
    const wheel = new Mesh(new CylinderGeometry(0.26, 0.26, 1.24, 24), rubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.26, 0);
    g.add(wheel);
  });
  return g;
}

/** One crate is one day of sales. Amber is the reserve, teal is used up while the delivery is on its way. */
function shelf(): Model {
  const root = new Group();
  const count = stock.full / stock.perDay;
  const high = 4;
  const size = 0.62;
  const crates = new InstancedMesh(new BoxGeometry(size * 0.94, size * 0.94, size * 1.5), paint('#ffffff'), count);
  const spots = Array.from({ length: count }, (_, i) => new Vector3(-4.1 + Math.floor(i / high) * size * 1.06, size / 2 + (i % high) * (size + 0.09), 0));
  const color = new Color();
  spots.forEach((_, i) => crates.setColorAt(i, color.set(i < stock.reserve / stock.perDay ? AMBER : i < stock.orderAt / stock.perDay ? TEAL : '#d6eaec')));
  const boards = paint('#5f8f94');
  const width = Math.ceil(count / high) * size * 1.06;
  for (let level = 0; level <= high; level++) {
    const board = new Mesh(new BoxGeometry(width + 0.1, 0.05, size * 1.7), boards);
    board.position.set(-4.1 - size / 2 + width / 2, level * (size + 0.09) - 0.045, 0);
    root.add(board);
  }
  const road = new Mesh(new PlaneGeometry(13, 2.4), paint('#3b6a73'));
  road.rotation.x = -Math.PI / 2;
  road.position.set(1.9, -0.08, 0.2);
  const lorry = truck();
  root.add(crates, road, lorry);

  const shown = new Float32Array(count).fill(1);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const scale = new Vector3();
  let day = 0;
  let x = 9;
  const write = () => {
    spots.forEach((spot, i) => crates.setMatrixAt(i, matrix.compose(spot, turn, scale.setScalar(Math.max(0.0001, shown[i])))));
    crates.instanceMatrix.needsUpdate = true;
  };
  write();
  return {
    root,
    size: [9.8, 4],
    middle: [0.15, 1.3],
    set: (value) => (day = value),
    step(seconds) {
      const pace = Math.min(1, seconds * 7);
      const left = levelOn(day) / stock.perDay;
      let moving = false;
      for (let i = 0; i < count; i++) {
        const gap = (i < left ? 1 : 0) - shown[i];
        shown[i] = Math.abs(gap) < 0.004 ? shown[i] + gap : shown[i] + gap * pace;
        moving ||= gap !== 0;
      }
      if (moving) write();
      // Waiting out of sight, on its way, and at the shelf on the day of the delivery
      const way = day > 0 && day % stock.cycle === 0 ? 1 : truckOn(day);
      const goal = way === 0 ? 9 : 7.2 - way * 4;
      const drive = goal - x;
      x = Math.abs(drive) < 0.005 ? goal : x + drive * Math.min(1, seconds * 4);
      lorry.position.x = x;
      lorry.visible = x < 8.6;
      return moving || drive !== 0;
    },
  };
}

export async function createGuideScene(canvas: HTMLCanvasElement, name: GuideName, onTooSlow: () => void): Promise<GuideScene> {
  // The tables are drawn as pictures, so their font has to be there first
  await document.fonts?.load('600 20px "Instrument Sans Variable"').catch(() => {});
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  const sun = new DirectionalLight('#ffffff', 2.4);
  sun.position.set(-3, 6, 8);
  const model = name === 'star' ? star() : shelf();
  const tilt = new Group();
  model.root.position.set(-model.middle[0], -model.middle[1], 0);
  tilt.add(model.root);
  scene.add(new AmbientLight('#dff2f3', 1.7), sun, tilt);

  const base = name === 'star' ? { x: 0.06, y: -0.16 } : { x: 0.3, y: 0.34 };
  let turnX = base.x;
  let turnY = base.y;
  let goalX = base.x;
  let goalY = base.y;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0, 1.12 * Math.max(model.size[1] / 2 / half, model.size[0] / 2 / half / camera.aspect) + 0.8);
    camera.updateProjectionMatrix();
    wake();
  };

  let frame = 0;
  let last = 0;
  let visible = true;
  let gone = false;
  let slow = 0;
  let frames = 0;
  const draw = (time: number) => {
    frame = 0;
    const seconds = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
    if (last && ++frames < 90 && seconds > 0.07 && ++slow > 25) return onTooSlow();
    last = time;
    const ease = Math.min(1, seconds * 7);
    turnX += (goalX - turnX) * ease;
    turnY += (goalY - turnY) * ease;
    tilt.rotation.set(turnX, turnY, 0);
    const busy = model.step(seconds) || Math.abs(goalX - turnX) + Math.abs(goalY - turnY) > 0.001;
    renderer.render(scene, camera);
    if (busy) wake();
    else last = 0;
  };
  function wake() {
    if (!frame && visible && !gone) frame = requestAnimationFrame(draw);
  }

  // Drag sideways to look around; up and down still scrolls the page on phones
  let grabbed: { x: number; y: number; from: number; up: number } | undefined;
  const down = (e: PointerEvent) => {
    grabbed = { x: e.clientX, y: e.clientY, from: goalY, up: goalX };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!grabbed) return;
    goalY = Math.max(base.y - 0.8, Math.min(base.y + 0.8, grabbed.from + (e.clientX - grabbed.x) * 0.006));
    if (e.pointerType === 'mouse') goalX = Math.max(base.x - 0.3, Math.min(base.x + 0.45, grabbed.up + (e.clientY - grabbed.y) * 0.004));
    wake();
  };
  const up = () => (grabbed = undefined);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  resize();

  return {
    set(value) {
      model.set(value);
      wake();
    },
    setVisible(value) {
      visible = value;
      last = 0;
      wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      scene.traverse((part: Object3D) => {
        const mesh = part as Mesh;
        mesh.geometry?.dispose();
        for (const material of [mesh.material ?? []].flat() as (Material & { map?: Texture })[]) {
          material.map?.dispose();
          material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
