// 3D pictures for case studies that have no public screenshots. Drawn by render.mjs, not loaded by the site.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const C = { petrol: '#11565f', deep: '#0c3f47', ink: '#0b2a31', teal: '#3fa3aa', pale: '#cfe9ea', white: '#f7fbfb', amber: '#ffb52e', coral: '#f2704e', green: '#2f9e6e', sand: '#f3dfb6', wood: '#c98d52', sky: '#8fd0e8' };
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.02, ...o });
const mesh = (g, color, x = 0, y = 0, z = 0, o) => {
  const m = new T.Mesh(g, color.isMaterial ? color : mat(color, o));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const box = (w, h, d, color, x, y, z, r = 0.06, o) => mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, x, y, z, o);
const ball = (r, color, x, y, z, o) => mesh(new T.SphereGeometry(r, 40, 28), color, x, y, z, o);
const tube = (r1, r2, h, color, x, y, z, seg = 48, o) => mesh(new T.CylinderGeometry(r1, r2, h, seg), color, x, y, z, o);
const group = (...children) => new T.Group().add(...children);
const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
const wire = (points, color, r = 0.035, o = {}) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 80, r, 12), color, 0, 0, 0, o);
const glow = (color, i = 0.9) => ({ emissive: color, emissiveIntensity: i });
const flat = (points, depth, color) => {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 });
  g.translate(0, 0, -depth / 2);
  return mesh(g, color);
};
const tick = (color, s = 1) => { const g = group(box(0.11, 0.3, 0.09, color, -0.1, -0.04, 0, 0.03), box(0.11, 0.55, 0.09, color, 0.12, 0.05, 0, 0.03)); g.children[0].rotation.z = 0.75; g.children[1].rotation.z = -0.75; g.scale.setScalar(s); return g; };

// Pieces shared by several pictures
const bubble = (w, color, lines, lineColor) => {
  const h = 0.34 + lines.length * 0.22;
  const g = group(box(w, h, 0.2, color, 0, 0, 0, 0.16));
  lines.forEach((l, i) => g.add(box(l * (w - 0.4), 0.09, 0.05, lineColor, -((1 - l) * (w - 0.4)) / 2, h / 2 - 0.28 - i * 0.22, 0.11, 0.04)));
  return g;
};
const paper = (accent, s = 1) => {
  const g = group(box(1.1, 1.5, 0.05, C.white, 0, 0, 0, 0.02), box(0.5, 0.13, 0.02, accent, -0.2, 0.52, 0.035, 0.03));
  [0.25, 0.08, -0.09, -0.26].forEach((y, i) => g.add(box(i === 3 ? 0.5 : 0.82, 0.05, 0.02, '#b9d3d5', i === 3 ? -0.16 : 0, y, 0.03, 0.02)));
  g.add(box(0.36, 0.13, 0.02, C.teal, 0.23, -0.54, 0.035, 0.03));
  g.scale.setScalar(s);
  return g;
};
const person = (shirt, skin, hair) => group(ball(0.34, skin, 0, 0.92, 0), Object.assign(ball(0.365, hair, 0, 0.99, -0.05), {}), mesh(new T.CapsuleGeometry(0.4, 0.35, 12, 32), shirt, 0, 0.18, 0));
const palm = (h = 1.7) => {
  const g = group();
  for (let i = 0; i < 6; i++) g.add(tube(0.085 - i * 0.006, 0.1 - i * 0.006, h / 6 + 0.02, C.wood, Math.sin(i / 3) * 0.06 * i, (h / 6) * (i + 0.5), 0));
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new T.SphereGeometry(0.5, 24, 12), i % 2 ? C.green : '#3db57f', 0.42, 0, 0);
    leaf.scale.set(1, 0.1, 0.3);
    leaf.rotation.z = -0.42;
    const arm = group(leaf);
    arm.position.set(0.3, h, 0);
    arm.rotation.y = (i / 7) * Math.PI * 2;
    g.add(arm);
  }
  return g;
};
const envelope = (color, flap) => {
  const g = group(box(1.3, 0.86, 0.12, color, 0, 0, 0, 0.05));
  g.add(at(flat([[-0.58, 0.36], [0.58, 0.36], [0, -0.1]], 0.03, flap), 0, 0, 0.09));
  return g;
};
const browser = (w, h, bar) => {
  const g = group(box(w, h, 0.16, C.white, 0, 0, 0, 0.1), box(w, 0.32, 0.18, bar, 0, h / 2 - 0.16, 0.005, 0.09));
  [C.coral, C.amber, C.green].forEach((c, i) => g.add(ball(0.06, c, -w / 2 + 0.22 + i * 0.18, h / 2 - 0.16, 0.1)));
  return g;
};
const magnifier = (rim) => {
  const g = group(mesh(new T.TorusGeometry(0.62, 0.1, 20, 60), rim), mesh(new T.CircleGeometry(0.6, 48), new T.MeshPhysicalMaterial({ color: '#d9f3f5', transparent: true, opacity: 0.16, roughness: 0.05 })), tube(0.1, 0.12, 1, C.ink, 0, -1.2, 0));
  g.children[1].castShadow = false;
  return g;
};
const pin = (color) => { const g = group(ball(0.42, color, 0, 0.95, 0), mesh(new T.ConeGeometry(0.36, 0.95, 40), color, 0, 0.42, 0), ball(0.17, C.white, 0, 0.98, 0.32)); g.children[1].rotation.x = Math.PI; return g; };
const calendar = () => {
  const g = group(box(1.7, 1.6, 0.18, C.white, 0, 0, 0, 0.1), box(1.7, 0.42, 0.2, C.coral, 0, 0.6, 0.005, 0.09));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.add(box(0.27, 0.22, 0.05, r === 1 && c === 2 ? C.amber : C.pale, -0.55 + c * 0.37, 0.16 - r * 0.32, 0.1, 0.05));
  [-0.45, 0.45].forEach((x) => g.add(tube(0.06, 0.06, 0.32, C.ink, x, 0.84, 0)));
  return g;
};

export const scenes = {
  'villas-olimpia': { ground: C.teal, add(s) {
    s.add(box(6.6, 0.3, 4.6, C.sand, 0, 0.15, 0, 0.15), box(2.5, 0.14, 1.35, C.white, -1.55, 0.31, 1.25, 0.12), box(2.25, 0.1, 1.1, '#38b6d8', -1.55, 0.37, 1.25, 0.1, { roughness: 0.12 }));
    s.add(box(3.1, 1.35, 1.9, C.white, 0.35, 0.95, -0.85, 0.05), box(3.5, 0.16, 2.3, C.amber, 0.35, 1.68, -0.85, 0.05), box(1.7, 1, 1.6, C.white, -0.25, 2.22, -0.95, 0.05), box(2.05, 0.15, 1.95, C.coral, -0.25, 2.78, -0.95, 0.05));
    [[-0.65, 0.95], [0.25, 0.95]].forEach(([x, y]) => s.add(box(0.7, 0.72, 0.08, C.sky, x, y, 0.1, 0.03, glow('#ffd88a', 0.35))));
    s.add(box(0.52, 1, 0.08, C.wood, 1.25, 0.8, 0.1, 0.03), box(0.9, 0.5, 0.08, C.sky, -0.25, 2.24, -0.14, 0.03, glow('#ffd88a', 0.35)));
    s.add(at(palm(1.9), -2.55, 0.3, -0.7, 0.4), at(palm(1.45), 2.5, 0.3, -1.1, 1.3), at(palm(1.2), 2.75, 0.3, 0.9, 2));
    [0, 1].forEach((i) => { const l = box(0.45, 0.1, 1, i ? C.coral : C.white, 0.45 + i * 0.65, 0.42, 1.35, 0.05); s.add(l); });
    s.add(at(bubble(1.75, C.green, [0.9, 0.55], '#d8f5e6'), 2.45, 3.1, 0.6, -0.3), at(bubble(1.55, C.white, [0.95, 0.7], C.teal), 1.5, 4, 0.1, -0.3));
  } },
  'recruitment-one': { ground: C.petrol, add(s) {
    const looks = [[C.coral, '#e9b48c', '#3a2a22'], [C.amber, '#8f5a3c', '#1d1512'], [C.sky, '#f0c7a2', '#8a4b22'], [C.white, '#b77a52', '#241a16']];
    looks.forEach((l, i) => s.add(tube(0.62, 0.68, 0.24, i === 1 ? C.amber : C.pale, -2.75, 0.12, -2.3 + i * 1.5), at(person(...l), -2.75, 0.62, -2.3 + i * 1.5, 0.7, 0.72)));
    [-1.9, 0.05, 2].forEach((z, i) => {
      const hot = i === 0;
      s.add(box(1.5, 0.95, 0.5, hot ? C.amber : C.white, 2.6, 0.55, z, 0.12), box(0.62, 0.12, 0.14, hot ? C.ink : C.teal, 2.6, 1.13, z, 0.05), box(1.52, 0.1, 0.52, hot ? C.ink : C.teal, 2.6, 0.62, z, 0.03), box(0.2, 0.2, 0.56, C.white, 2.6, 0.62, z, 0.04));
    });
    const core = mesh(new T.IcosahedronGeometry(0.72, 1), C.teal, 0, 1.45, 0, { flatShading: true, metalness: 0.3, roughness: 0.25 });
    s.add(core, tube(0.95, 1.1, 0.22, C.deep, 0, 0.11, 0));
    [[-2.3], [-0.8], [0.7], [2.2]].forEach(([z], i) => s.add(wire([[-2.2, 0.62, z], [-1.4, 0.75, z * 0.75], [-0.6, 1.3, z * 0.12]], i === 1 ? C.amber : '#5fb3b9', i === 1 ? 0.06 : 0.028, i === 1 ? glow(C.amber, 0.6) : {})));
    s.add(wire([[0.6, 1.45, -0.1], [1.4, 1.75, -1.1], [2, 0.95, -1.85]], C.amber, 0.06, glow(C.amber, 0.6)), wire([[0.6, 1.4, 0], [1.4, 1.4, 0.1], [1.9, 0.8, 0.05]], '#5fb3b9', 0.028), wire([[0.6, 1.4, 0.1], [1.4, 1.4, 1], [1.9, 0.8, 1.95]], '#5fb3b9', 0.028));
    s.add(tube(0.36, 0.36, 0.12, C.green, 2.6, 1.95, -1.9).rotateX(1.2), at(tick(C.white, 0.75), 2.6, 2.01, -1.81, 0));
    s.children.at(-1).rotation.x = -0.36;
  } },
  'ai-proposal-factory': { ground: C.amber, add(s) {
    s.add(box(7.4, 0.36, 1.7, C.ink, 0, 0.62, 0.3, 0.17), box(7.1, 0.06, 1.35, '#1f4a53', 0, 0.82, 0.3, 0.03));
    for (let i = 0; i < 6; i++) s.add(tube(0.07, 0.07, 0.55, C.deep, -3 + i * 1.2, 0.27, 1));
    s.add(box(2.3, 2.5, 2.4, C.petrol, 0, 1.75, 0.1, 0.2), box(1.5, 1.05, 0.1, C.ink, 0, 2.05, 1.3, 0.1), box(1.3, 0.12, 2.05, C.white, 0, 3.02, 0.1, 0.05));
    [0.5, 0.85, 0.65].forEach((w, i) => s.add(box(w, 0.1, 0.05, [C.amber, C.teal, C.white][i], -0.55 + w / 2, 2.32 - i * 0.26, 1.37, 0.04, glow([C.amber, C.teal, C.white][i], 0.7))));
    [C.coral, C.amber, C.green].forEach((c, i) => s.add(ball(0.11, c, -0.45 + i * 0.45, 1.22, 1.3, glow(c, 0.5))));
    s.add(tube(0.16, 0.16, 0.7, C.white, 0.7, 3.3, -0.5), ball(0.24, C.coral, 0.7, 3.75, -0.5, glow(C.coral, 0.4)));
    [-3, -1.9].forEach((x, i) => { const b = group(box(0.72, 0.72, 0.72, i ? C.teal : C.coral, 0, 0, 0, 0.1), box(0.4, 0.1, 0.02, C.white, 0, 0.1, 0.37, 0.03), box(0.28, 0.07, 0.02, C.white, -0.06, -0.06, 0.37, 0.02)); s.add(at(b, x, 1.22, 0.35, 0.15)); });
    [2.1, 3.15].forEach((x, i) => { const p = paper(i ? C.coral : C.petrol, 0.92); p.rotation.set(-0.35, -0.1, 0); p.position.set(x, 1.55, 0.3); s.add(p); });
  } },
  'ai-event-management': { ground: C.deep, add(s) {
    s.add(box(5.2, 0.45, 2.1, C.petrol, 0, 0.22, -1.5, 0.12), box(5.2, 0.08, 0.1, C.amber, 0, 0.4, -0.42, 0.03, glow(C.amber, 0.7)));
    [-2.35, 2.35].forEach((x) => s.add(tube(0.09, 0.09, 3.3, C.pale, x, 2.05, -2.1)));
    s.add(tube(0.09, 0.09, 4.8, C.pale, 0, 3.65, -2.1).rotateZ(Math.PI / 2));
    [-1.7, -0.6, 0.6, 1.7].forEach((x, i) => { const c = [C.amber, C.coral, C.sky, C.amber][i]; const lamp = tube(0.13, 0.22, 0.36, C.ink, x, 3.36, -2.02); lamp.rotation.x = 0.35; s.add(lamp); const beam = mesh(new T.ConeGeometry(0.75, 2.8, 40, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false }), x, 1.95, -1.6); beam.rotation.x = -0.15; beam.castShadow = beam.receiveShadow = false; s.add(beam); });
    s.add(at(calendar(), 0, 1.5, -1.65, 0, 1.15));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const col = r === 1 && c === 3 ? C.amber : c % 2 ? C.teal : C.white; s.add(at(group(box(0.5, 0.1, 0.45, col, 0, 0.4, 0, 0.04), box(0.5, 0.6, 0.09, col, 0, 0.7, 0.2, 0.04), box(0.36, 0.36, 0.3, C.ink, 0, 0.18, 0, 0.03)), -1.95 + c * 0.78, 0, 0.45 + r * 0.95)); }
    s.add(at(bubble(1.6, C.green, [0.9, 0.6], '#d8f5e6'), -3.15, 2.5, 0, 0.35), at(paper(C.coral, 0.85), 3.2, 1.9, 0.1, -0.4));
  } },
  'website-issue-leads': { ground: C.pale, add(s) {
    const b = browser(4.7, 3.1, C.petrol);
    b.add(box(1.9, 0.95, 0.06, C.pale, -1.15, 0.5, 0.1, 0.06), box(1.9, 0.14, 0.05, C.teal, 1.05, 0.82, 0.1, 0.05), box(1.5, 0.09, 0.05, '#b9d3d5', 0.85, 0.55, 0.1, 0.04), box(1.7, 0.09, 0.05, '#b9d3d5', 0.95, 0.36, 0.1, 0.04), box(0.8, 0.26, 0.07, C.amber, 0.5, 0.05, 0.1, 0.08));
    [-1.55, 0, 1.55].forEach((x, i) => b.add(box(1.3, 0.8, 0.06, i === 1 ? '#ffd9cc' : C.pale, x, -0.85, 0.1, 0.06)));
    b.rotation.x = -0.12;
    s.add(at(group(b), -0.3, 1.75, -0.6, 0.18));
    const warn = group(flat([[-0.62, -0.5], [0.62, -0.5], [0, 0.58]], 0.14, C.coral), box(0.12, 0.42, 0.1, C.white, 0, 0.02, 0.12, 0.05), ball(0.075, C.white, 0, -0.33, 0.13));
    s.add(at(warn, 0.05, 1.05, 0.1, 0.18, 0.78));
    const m = magnifier(C.amber); m.rotation.z = 0.7; s.add(at(group(m), 0.12, 1.05, 0.95, 0.18, 1.2));
    s.add(at(envelope(C.white, C.amber), 2.95, 0.75, 0.9, -0.35, 1.05), at(bubble(1.4, C.green, [0.85, 0.5], '#d8f5e6'), 2.9, 2.6, 0.2, -0.3));
  } },
  'lead-generation': { ground: C.coral, add(s) {
    s.add(mesh(new T.CylinderGeometry(1.9, 0.42, 1.9, 64, 1, true), new T.MeshPhysicalMaterial({ color: '#e9f8f8', transparent: true, opacity: 0.42, roughness: 0.08, side: T.DoubleSide }), 0, 2.75, 0), mesh(new T.TorusGeometry(1.9, 0.09, 20, 80), C.white, 0, 3.7, 0).rotateX(Math.PI / 2), mesh(new T.CylinderGeometry(0.42, 0.42, 0.6, 48, 1, true), mat(C.white, { side: T.DoubleSide }), 0, 1.55, 0));
    const rnd = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
    for (let i = 0; i < 44; i++) { const y = rnd(i, 1); const r = Math.sqrt(rnd(i, 2)) * (0.45 + y * 1.15); const a = rnd(i, 3) * 6.283; s.add(ball(0.17, i % 5 === 0 ? C.amber : [C.petrol, C.teal, C.white][i % 3], Math.cos(a) * r, 2.1 + y * 1.75, Math.sin(a) * r)); }
    for (let i = 0; i < 9; i++) s.add(ball(0.16, i % 4 ? C.teal : C.amber, -1.7 + rnd(i, 5) * 3.4, 4.05 + rnd(i, 6) * 0.5, -0.8 + rnd(i, 7) * 1.6));
    s.add(ball(0.2, C.amber, 0, 1.1, 0));
    s.add(tube(1.15, 1.25, 0.3, C.ink, 0, 0.15, 0));
    [[-0.32, 0.3], [0.32, 0.25], [0, -0.3]].forEach(([x, z]) => s.add(ball(0.23, C.amber, x, 0.52, z)));
    const card = (accent, n) => { const g = group(box(1.75, 1.05, 0.12, C.white, 0, 0, 0, 0.09), ball(0.2, accent, -0.55, 0.12, 0.06), box(0.75, 0.1, 0.04, C.petrol, 0.27, 0.24, 0.07, 0.04), box(0.55, 0.07, 0.04, '#b9d3d5', 0.17, 0.05, 0.07, 0.03)); for (let i = 0; i < 5; i++) g.add(ball(0.065, i < n ? C.amber : '#d5e4e5', -0.6 + i * 0.2, -0.28, 0.07)); return g; };
    s.add(at(card(C.coral, 5), 2.85, 1, 0.5, -0.35), at(card(C.teal, 4), 2.95, 2.3, -0.4, -0.35), at(card(C.petrol, 3), -2.9, 1.05, 0.3, 0.35));
  } },
  'corporate-gifts': { ground: C.amber, add(s) {
    const gift = (w, h, color, ribbon) => { const g = group(box(w, h, w, color, 0, h / 2, 0, 0.05), box(w + 0.12, 0.26, w + 0.12, color, 0, h + 0.05, 0, 0.05), box(0.24, h + 0.22, w + 0.15, ribbon, 0, h / 2 + 0.09, 0, 0.03), box(w + 0.15, h + 0.22, 0.24, ribbon, 0, h / 2 + 0.09, 0, 0.03)); [-1, 1].forEach((d) => { const loop = mesh(new T.TorusGeometry(0.24, 0.075, 16, 40), ribbon, d * 0.25, h + 0.36, 0); loop.scale.y = 0.72; loop.rotation.z = d * 0.45; g.add(loop); }); g.add(ball(0.12, ribbon, 0, h + 0.26, 0)); return g; };
    s.add(at(gift(1.9, 1.7, C.petrol, C.coral), -0.35, 0, -0.7, 0.35), at(gift(1.25, 1, C.white, C.teal), 1.75, 0, 0.35, -0.25), at(gift(1, 0.8, C.coral, C.white), -2.35, 0, 0.55, 0.6));
    const mug = group(tube(0.46, 0.42, 0.95, C.white, 0, 0.48, 0), tube(0.4, 0.4, 0.05, '#5b3420', 0, 0.94, 0), box(0.44, 0.3, 0.06, C.petrol, 0, 0.5, 0.43, 0.06), mesh(new T.TorusGeometry(0.27, 0.075, 16, 40), C.white, 0.5, 0.5, 0)); s.add(at(mug, -0.65, 0, 1.45, -0.2));
    const book = group(box(1.15, 0.2, 1.55, C.ink, 0, 0.1, 0, 0.05), box(1.1, 0.13, 1.5, C.white, 0.05, 0.1, 0, 0.02), box(0.12, 0.23, 1.57, C.coral, 0.32, 0.1, 0, 0.02)); s.add(at(book, 0.75, 0, 1.75, 0.35));
    const pen = tube(0.07, 0.07, 1.25, C.teal, 0.75, 0.3, 1.75); pen.rotation.set(Math.PI / 2, 0, 0.5); s.add(pen);
    const bottle = group(tube(0.3, 0.3, 1.5, C.teal, 0, 0.75, 0, 48, { metalness: 0.4, roughness: 0.3 }), tube(0.17, 0.3, 0.25, C.teal, 0, 1.62, 0), tube(0.18, 0.18, 0.3, C.ink, 0, 1.86, 0)); s.add(at(bottle, 3, 0, -0.7));
  } },
  'smart-tuition': { ground: C.teal, add(s) {
    const book = (w, h, d, c) => group(box(w, h, d, c, 0, h / 2, 0, 0.06), box(w - 0.02, h - 0.14, d - 0.08, C.white, 0.06, h / 2, 0.06, 0.02));
    s.add(at(book(2.7, 0.46, 1.95, C.coral), -0.5, 0, -0.35, 0.18), at(book(2.45, 0.42, 1.8, C.amber), -0.42, 0.46, -0.35, -0.08), at(book(2.2, 0.44, 1.65, C.petrol), -0.5, 0.88, -0.35, 0.22));
    const cap = group(tube(0.62, 0.68, 0.5, C.ink, 0, 0.25, 0), box(1.95, 0.1, 1.95, C.ink, 0, 0.55, 0, 0.03), tube(0.08, 0.08, 0.08, C.amber, 0, 0.63, 0), wire([[0, 0.65, 0], [0.55, 0.64, 0.55], [0.85, 0.55, 0.85], [0.9, 0.05, 0.9]], C.amber, 0.035), tube(0.05, 0.1, 0.28, C.amber, 0.9, -0.05, 0.9)); s.add(at(cap, -0.5, 1.33, -0.35, 0.5));
    const board = group(box(2.6, 1.8, 0.14, C.wood, 0, 0, 0, 0.08), box(2.35, 1.55, 0.06, '#1f5a4c', 0, 0, 0.07, 0.03)); [[-0.7, 0.32, 0.5], [0.05, 0.32, 0.6], [-0.55, 0, 0.8], [-0.35, -0.32, 1.2]].forEach(([x, y, w]) => board.add(box(w, 0.09, 0.03, C.white, x, y, 0.12, 0.03))); board.add(mesh(new T.TorusGeometry(0.24, 0.035, 12, 40), C.amber, 0.7, -0.05, 0.12)); s.add(at(board, 2.35, 1.75, -1.2, -0.3), tube(0.06, 0.06, 1.9, C.wood, 1.45, 0.6, -1.65), tube(0.06, 0.06, 1.9, C.wood, 3.05, 0.6, -1.15));
    [[C.coral, 1.35, 1.25], [C.amber, 1.95, 1.45], [C.white, 2.55, 1.2]].forEach(([c, x, z], i) => s.add(at(box(0.55, 0.55, 0.55, c, 0, 0, 0, 0.09), x, 0.275, z, i * 0.35)));
    s.add(at(box(0.55, 0.55, 0.55, C.petrol, 0, 0, 0, 0.09), 1.68, 0.82, 1.33, 0.5));
    const pencil = group(tube(0.13, 0.13, 1.7, C.amber, 0, 0, 0, 6), mesh(new T.ConeGeometry(0.13, 0.3, 6), C.sand, 0, 1, 0), tube(0.135, 0.135, 0.18, C.coral, 0, -0.92, 0)); pencil.rotation.set(Math.PI / 2, 0, 1.1); pencil.position.set(-1.4, 0.13, 1.6); s.add(pencil);
    s.add(at(group(tube(0.32, 0.27, 0.75, C.white, 0, 0.37, 0)), -2.9, 0, 0.3)); [[C.coral, -0.1, 0.18], [C.amber, 0.1, -0.12], [C.petrol, 0.02, 0]].forEach(([c, x, r]) => { const p = tube(0.055, 0.055, 1.1, c, -2.9 + x, 0.95, 0.3); p.rotation.z = r; s.add(p); });
  } },
  'contact-finder': { ground: C.petrol, add(s) {
    s.add(box(7.2, 0.2, 4.6, C.deep, 0, 0.1, 0, 0.12));
    const tower = (w, h, d, c, lit) => { const g = group(box(w, h, d, c, 0, h / 2, 0, 0.05)); for (let y = 0.35; y < h - 0.2; y += 0.38) for (let x = -w / 2 + 0.24; x < w / 2 - 0.1; x += 0.32) g.add(box(0.17, 0.2, 0.04, lit ? C.amber : '#8fc4c8', x, y, d / 2 + 0.005, 0.02, lit ? glow(C.amber, 0.6) : {})); return g; };
    [[-2.7, -1.2, 1.1, 1.7, C.teal], [-1.35, -1.3, 1.2, 2.6, C.white], [0.1, -1.25, 1.25, 2.05, C.pale], [1.55, -1.3, 1.15, 3, C.white], [2.85, -1.1, 1, 1.5, C.teal], [-2.55, 0.6, 1.05, 1, C.pale]].forEach(([x, z, w, h, c], i) => s.add(at(tower(w, h, 1.05, c, i === 1 || i === 3), x, 0.2, z)));
    s.add(at(pin(C.coral), -1.35, 2.85, -1.2, 0, 0.8), at(pin(C.amber), 1.55, 3.25, -1.2, 0, 0.8));
    const card = group(box(2.5, 1.45, 0.14, C.white, 0, 0, 0, 0.12), box(0.62, 0.62, 0.06, C.petrol, -0.75, 0.2, 0.08, 0.1), box(0.3, 0.34, 0.05, C.amber, -0.75, 0.2, 0.12, 0.04), box(1.15, 0.13, 0.04, C.petrol, 0.4, 0.4, 0.08, 0.05), box(0.9, 0.09, 0.04, '#b9d3d5', 0.28, 0.16, 0.08, 0.04), box(1.05, 0.09, 0.04, '#b9d3d5', 0.35, -0.04, 0.08, 0.04), box(1.9, 0.24, 0.05, C.pale, 0, -0.45, 0.08, 0.08)); card.rotation.x = -0.18; s.add(at(group(card), 1.5, 1.15, 1.35, -0.18));
    const seal = tube(0.32, 0.32, 0.12, C.green, 0, 0, 0); seal.rotation.x = Math.PI / 2; s.add(at(group(seal, at(tick(C.white, 0.62), 0, 0.02, 0.1)), 2.62, 1.9, 1.55, -0.18));
    const m = magnifier(C.amber); m.rotation.z = -0.65; s.add(at(group(m), -1.15, 1.35, 1.2, 0.2, 0.95));
  } },
};

export function draw(name, width, height) {
  const { ground, add } = scenes[name];
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene();
  scene.background = new T.Color(ground);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const floor = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ color: '#04181c', opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const sun = new T.DirectionalLight('#fff4e0', 2.9);
  sun.position.set(-5, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, new T.HemisphereLight('#ffffff', ground, 0.7));
  const stage = new T.Group();
  add(stage);
  scene.add(stage);
  // Fill the frame with the objects (not their shadows) and centre them
  const camera = new T.PerspectiveCamera(24, width / height, 0.1, 100);
  const center = new T.Box3().setFromObject(stage).getCenter(new T.Vector3());
  const points = [];
  stage.traverse((o) => {
    const p = o.geometry?.attributes.position;
    for (let i = 0; p && i < p.count; i += 7) points.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  const direction = new T.Vector3(0.28, 0.46, 1).normalize();
  for (let distance = 8; distance < 40; distance += 0.1) {
    camera.clearViewOffset();
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const seen = new T.Box2();
    points.forEach((v) => { const p = v.clone().project(camera); seen.expandByPoint(new T.Vector2(p.x, p.y)); });
    const size = seen.getSize(new T.Vector2());
    if (size.x < 1.62 && size.y < 1.68) {
      const middle = seen.getCenter(new T.Vector2());
      camera.setViewOffset(width, height, (middle.x * width) / 2, (-middle.y * height) / 2, width, height);
      break;
    }
  }
  renderer.render(scene, camera);
  document.body.replaceChildren(renderer.domElement);
}
