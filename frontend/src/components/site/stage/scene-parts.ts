// Models shared by the 3D scenes. Only scene files may import this: it brings in Three.js.
import { CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, ShapeGeometry, type Texture } from 'three';

/** Gives the browser a turn, so building the stage never blocks a click or scroll for long. */
export const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

export function roundedRect(w: number, h: number, r: number) {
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

export function body(w: number, h: number, depth: number, r: number, material: MeshStandardMaterial) {
  const bevel = Math.min(0.035, depth / 3);
  const geometry = new ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r), { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return new Mesh(geometry, material);
}

export function screen(w: number, h: number, r: number, texture: Texture) {
  const geometry = new ShapeGeometry(roundedRect(w, h, r), 8);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return new Mesh(geometry, new MeshBasicMaterial({ map: texture }));
}

export function phone(texture: Texture, shell: MeshStandardMaterial) {
  const g = new Group();
  const h = 2.75;
  const w = (h - 0.12) * (540 / 1169) + 0.12;
  const glass = screen(w - 0.12, h - 0.12, 0.14, texture);
  glass.position.z = 0.076;
  g.add(body(w, h, 0.15, 0.17, shell), glass);
  return g;
}

export function laptop(texture: Texture, aspect: number, shell: MeshStandardMaterial, dark: MeshStandardMaterial) {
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

export function glowTexture() {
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
