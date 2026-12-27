import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
import { dedup, weld, prune } from "@gltf-transform/functions";
import { readFileSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(b) {
    this.result = await b.arrayBuffer();
    this.onloadend();
  }
};
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const $ = (s) => document.querySelector(s),
  V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  tau = pi * 2,
  { sin, cos, abs, min, max } = Math,
  clamp = (x) => max(0, min(1, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  mix = (a, b, u) => a + (b - a) * u;
let seed = 138,
  rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(48, 1, 0.065, 520);
const gold = 0xffcb6d,
  brass = 0x9b5726,
  iron = 0x1c2531,
  black = 0x120f16,
  red = 0x971507,
  ivory = 0xd4af81,
  skin = 0x914526;
function group(parent = scene, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.44,
  metalness: 0.51,
  side: T.DoubleSide,
});

const loader = new GLTFLoader(),
  assets = [],
  worked = paint.clone(),
  hide = new T.MeshStandardMaterial({ color: 0x341811, roughness: 0.72 });
worked.name = "Bronze";
paint.name = "Lacquer";
hide.name = "Leather";
function put(parent, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  let m = new T.Mesh(geo, paint);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  let c = new T.Color(color),
    a = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  geo.setAttribute("color", new T.BufferAttribute(a, 3));
  return m;
}
function rod(g, c, x, y, z, top, bot, h, n = 10, rx = 0, rz = 0) {
  return put(g, new T.CylinderGeometry(top, bot, h, n), c, x, y, z, rx, 0, rz);
}
function orb(g, c, x, y, z, w, h, l, n = 10) {
  return put(
    g,
    new T.SphereGeometry(1, n, max(4, (n * 0.7) | 0)).scale(w, h, l),
    c,
    x,
    y,
    z,
  );
}
function box(g, c, x, y, z, w, h, l) {
  return put(g, new T.BoxGeometry(w, h, l), c, x, y, z);
}
function link(g, c, a, b, r, s = r, n = 8) {
  let u = V(...a),
    v = V(...b),
    d = v.clone().sub(u),
    m = rod(g, c, ...u.lerp(v, 0.5).toArray(), s, r, d.length(), n);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
function ring(g, c, x, y, z, r, s, rx = 0, ry = 0, n = 36) {
  return put(g, new T.TorusGeometry(r, s, 6, n), c, x, y, z, rx, ry);
}
function bake(g) {
  g.updateMatrixWorld(true);
  let all = [],
    inv = g.matrixWorld.clone().invert();
  g.traverse((o) => {
    if (o.isMesh) {
      let geo = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      all.push(geo);
    }
  });
  g.clear();
  let geo = mergeGeometries(all);
  g.add(new T.Mesh(geo, paint));
  return geo;
}
const oldTeam = [],
  horses = [];
const rig = group(),
  cart = group(rig),
  horseTeam = group(rig),
  hero = group(rig),
  wheels = [],
  hooves = [],
  necks = [];
function wheel(g, r) {
  ring(g, black, 0, 0, 0, r, 0.074);
  ring(g, gold, 0, 0, 0.052, r, 0.028);
  ring(g, brass, 0, 0, 0, r - 0.087, 0.044);
  for (let i = 0; i < 14; i++) {
    let a = (i * tau) / 14,
      x = sin(a),
      y = cos(a);
    link(g, brass, [0, 0, 0], [r * x, r * y, 0], 0.062, 0.029);
    orb(g, gold, x * r, y * r, 0.055, 0.042, 0.042, 0.042, 6);
  }
  rod(g, brass, 0, 0, 0, 0.18, 0.18, 0.3, 16, pi / 2);
  rod(g, gold, 0, 0, 0.19, 0.04, 0.14, 0.14, 12, pi / 2);
  bake(g);
}
for (let s of [-1, 1]) {
  let w = group(rig, s * 1.025, 0.81, 0);
  wheel(w, 0.76);
  w.rotation.y = (s * pi) / 2;
  wheels.push(w);
  box(cart, brass, s * 0.85, 1.11, -0.27, 0.11, 0.54, 1.6);
  for (let k = 0; k < 7; k++)
    orb(cart, gold, s * 0.91, 1.13, -0.91 + k * 0.217, 0.05, 0.097, 0.097);
  for (let edge of [0.91, 1.344])
    link(cart, gold, [s * 0.783, edge, -1.05], [s * 0.783, edge, 0.53], 0.022);
  for (let j = 0; j < 5; j++) {
    let x = s * 0.775,
      z = 0.38 - j * 0.295;
    ring(cart, gold, x, 1.142, z, 0.129, 0.012, 0, pi / 2, 14);
    orb(cart, red, x, 1.142, z, 0.019, 0.065, 0.065);
  }
  link(cart, gold, [s * 0.85, 1.46, -1.1], [s * 0.85, 1.46, 0.56], 0.056);
}
box(cart, iron, 0, 0.82, 0, 1.84, 0.136, 1.86);
box(cart, brass, 0, 1.16, -0.98, 1.82, 0.65, 0.14);
link(cart, brass, [0, 0.84, -0.7], [0, 1.21, -3.6], 0.07);
link(cart, gold, [-1.25, 1.23, -3.61], [1.25, 1.23, -3.61], 0.064);
box(cart, brass, 0, 0.865, 0.906, 1.89, 0.152, 0.095);
for (let k = -8; k <= 8; k++)
  orb(cart, gold, k * 0.106, 0.87, 0.963, 0.026, 0.026, 0.026, 6);
for (let k = -3; k <= 3; k++)
  box(cart, brass, k * 0.235, 0.893, 0, 0.018, 0.014, 1.71);
// Curved bow rail with a gilded sun boss and protective fluting.
for (let i = -12; i <= 12; i++) {
  let a = i * 0.096,
    x = 0.97 * sin(a),
    z = -0.73 - 0.51 * cos(a),
    top = 1.56 + 0.23 * cos(a * 2);
  link(
    cart,
    i % 3 === 0 ? gold : brass,
    [x, 0.872, z],
    [x, top, z],
    0.058,
    0.046,
  );
  orb(cart, gold, x, top, z, 0.057, 0.057, 0.057, 7);
}
for (let i = 0; i < 18; i++) {
  let a = (tau * i) / 18;
  link(
    cart,
    gold,
    [0.16 * sin(a), 1.31 + 0.16 * cos(a), -1.34],
    [0.345 * sin(a), 1.31 + 0.345 * cos(a), -1.34],
    0.036,
    0.004,
  );
}
ring(cart, gold, 0, 1.31, -1.36, 0.179, 0.025);
orb(cart, brass, 0, 1.31, -1.36, 0.16, 0.16, 0.08);
for (let s of [-1, 1]) {
  link(cart, iron, [s * 0.82, 0.81, 0.78], [s * 0.82, 0.81, -1.2], 0.086);
  link(cart, gold, [s * 0.85, 1.1, 0.5], [s * 0.85, 1.63, 0.5], 0.047);
  orb(cart, gold, s * 0.85, 1.66, 0.5, 0.088, 0.109, 0.088);
  for (let i = 0; i < 9; i++)
    box(cart, 0x603418, s * (0.047 + 0.095 * i), 0.902, 0, 0.09, 0.024, 1.73);
}
link(cart, iron, [-1.19, 0.826, 0], [1.19, 0.826, 0], 0.092);
bake(cart);
// Hand-built figure, with the shoulders, elbows and wrist props articulated separately.
let torso = group(hero),
  arms = [],
  bow,
  raised = group(hero, 0, 2.35, 0);
wheel(raised, 1.05);
raised.rotation.x = pi / 2;
for (let s of [-1, 1]) {
  link(
    torso,
    0x472529,
    [s * 0.24, 0.11, s * 0.25],
    [s * 0.24, 0.47, s * 0.21 - 0.078],
    0.078,
    0.108,
  );
  link(
    torso,
    ivory,
    [s * 0.24, 0.47, s * 0.21 - 0.078],
    [s * 0.12, 0.88, 0],
    0.117,
    0.159,
  );
  orb(torso, brass, s * 0.24, 0.46, s * 0.21 - 0.15, 0.111, 0.121, 0.066);
  for (let k = 0; k < 3; k++)
    rod(
      torso,
      gold,
      s * 0.24,
      0.205 + 0.06 * k,
      s * 0.23 - 0.03 * k,
      0.096,
      0.098,
      0.016,
    );
  orb(torso, brass, s * 0.24, 0.066, s * 0.25 - 0.055, 0.12, 0.079, 0.2);
  link(
    torso,
    gold,
    [s * 0.24, 0.12, s * 0.25],
    [s * 0.214, 0.24, s * 0.2],
    0.116,
    0.108,
  );
}
rod(torso, red, 0, 0.8, 0, 0.21, 0.36, 0.44, 20);
rod(torso, gold, 0, 0.585, 0, 0.36, 0.364, 0.022, 20);
for (let i = -5; i <= 5; i++) {
  let a = i * 0.266;
  link(
    torso,
    brass,
    [0.36 * sin(a), 0.591, 0.36 * cos(a)],
    [0.224 * sin(a), 0.974, 0.224 * cos(a)],
    0.009,
  );
}

rod(torso, brass, 0, 1.16, 0, 0.367, 0.198, 0.55, 14).scale.z = 0.69;
for (let j = 0; j < 7; j++)
  rod(
    torso,
    j === 0 ? gold : brass,
    0,
    0.945 + j * 0.07,
    0,
    0.24 + j * 0.022,
    0.245 + j * 0.022,
    0.032,
    14,
  ).scale.z = 0.72;
const throat = rod(hero, skin, 0, 1.519, 0.002, 0.072, 0.091, 0.209, 24);
throat.material = new T.MeshStandardMaterial({
  color: 0xa45e40,
  roughness: 0.69,
});
// Sculpt, diadem and wind-swept locks in the archer's local coordinates.
const farHead = orb(hero, black, 0, 1.76, 0, 0.15, 0.205, 0.167),
  head = group(hero),
  jewels = group(head),
  hair = group(head);
assets.push(
  loader
    .parseAsync(readFileSync("portrait.glb").buffer, "")
    .then(({ scene: face }) => {
      face.traverse((o) => {
        if (o.isMesh) {
          o.geometry.computeVertexNormals();
          o.material = new T.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.64,
          });
        }
      });
      head.add(face);
    }),
);
function strand(g, c, points, size) {
  let path = new T.CatmullRomCurve3(points.map((v) => V(...v)));
  return put(g, new T.TubeGeometry(path, 10, size, 5, false), c);
}
orb(hair, 0x140e13, 0, 1.844, 0.004, 0.128, 0.122, 0.153, 26);
for (let j = 0; j < 54; j++) {
  const a = -1.89 + (3.78 * j) / 53,
    s = sin(a),
    c = cos(a),
    l = 0.08 + rand() * 0.25,
    sign = s < 0 ? -1 : 1;
  let path = [
    [0.044 * s, 1.94, 0.048 * c],
    [0.103 * s, 1.917, 0.106 * c],
    [0.142 * s, 1.821, 0.159 * c],
    [0.123 * s, 1.733, 0.162 * c + 0.035],
    [
      0.145 * s + sign * 0.012 + rand() * 0.028,
      1.65,
      0.161 * c + 0.073 + rand() * 0.04,
    ],
    [
      0.161 * s + sign * 0.041,
      1.64 - l * 0.47,
      0.19 * c + 0.15 + rand() * 0.06,
    ],
    [s * 0.12 + 0.053 * sign, 1.65 - l, 0.165 * c + 0.2 + rand() * 0.08],
  ];
  strand(hair, j % 5 ? 0x140d0e : 0x271619, path, 0.014 + rand() * 0.012);
}
for (let side of [-1, 1])
  for (let j = 0; j < 14; j++) {
    let w = j * 0.004;
    strand(
      hair,
      0x160d0a,
      [
        [side * w, 1.919 + w, -0.071],
        [side * (0.077 + w * 0.62), 1.954 - w * 0.21, -0.08],
        [side * (0.122 + w * 0.31), 1.913 - w * 0.6, -0.058],
        [side * 0.13, 1.85, -0.021],
      ],
      0.013,
    );
  }
for (let j = 0; j < 12; j++) {
  let a = (j - 6) * 0.009;
  strand(
    hair,
    0x1e1011,
    [
      [a, 1.948, -0.027],
      [a * 0.89, 1.945, -0.096],
      [a - 0.035, 1.893, -0.128],
      [a - 0.079, 1.857, -0.08],
    ],
    0.013,
  );
}
for (let y of [1.831, 1.865])
  ring(jewels, gold, 0, y, 0, 0.149, 0.006, pi / 2, 0, 48).scale.y = 1.12;
rod(jewels, brass, 0, 1.848, 0, 0.147, 0.153, 0.033, 48).scale.z = 1.115;
for (let i = 0; i < 36; i++) {
  let a = (i * tau) / 36;
  orb(
    jewels,
    gold,
    0.151 * sin(a),
    1.847,
    0.17 * cos(a),
    0.006,
    0.009,
    0.006,
    6,
  );
}
orb(jewels, gold, 0, 1.848, -0.17, 0.027, 0.043, 0.013, 14);
orb(jewels, 0xb7090b, 0, 1.848, -0.182, 0.015, 0.026, 0.008, 14);
for (let s of [-1, 1]) {
  orb(head, 0xb99b80, s * 0.048, 1.744, -0.121, 0.023, 0.01, 0.016, 20);
  strand(
    jewels,
    0x34160e,
    [
      [s * 0.023, 1.743, -0.137],
      [s * 0.041, 1.751, -0.14],
      [s * 0.058, 1.754, -0.137],
      [s * 0.072, 1.75, -0.13],
    ],
    0.0025,
  );
  strand(
    jewels,
    0x743920,
    [
      [s * 0.024, 1.742, -0.135],
      [s * 0.044, 1.736, -0.138],
      [s * 0.06, 1.737, -0.135],
      [s * 0.071, 1.748, -0.13],
    ],
    0.0019,
  );
  orb(head, 0x180b08, s * 0.048, 1.745, -0.136, 0.0088, 0.0088, 0.003, 16);
  orb(head, 0xffe4bf, s * 0.05, 1.748, -0.139, 0.0016, 0.0016, 0.001, 8);
  strand(
    jewels,
    0x1c1011,
    [
      [s * 0.015, 1.761, -0.149],
      [s * 0.039, 1.768, -0.143],
      [s * 0.062, 1.774, -0.136],
      [s * 0.08, 1.77, -0.122],
    ],
    0.0046,
  );
  ring(jewels, gold, s * 0.13, 1.678, -0.054, 0.028, 0.004, 0, 0.53 * s);
  orb(jewels, gold, s * 0.128, 1.707, -0.055, 0.011, 0.011, 0.009);
  orb(jewels, brass, s * 0.127, 1.65, -0.055, 0.009, 0.013, 0.009);
}
bake(jewels);
jewels.children[0].material = worked;
bake(hair);
hair.children[0].material = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.52,
});
let cuirass = group(hero);
for (let row = 0; row < 8; row++) {
  let n = 22 + row * 2,
    r = 0.246 + row * 0.018;
  for (let i = 0; i < n; i++) {
    let a = ((i + (row % 2) * 0.5) * tau) / n;
    let scale = orb(
      cuirass,
      (row + i) % 4 ? 0x613a20 : 0x87562a,
      r * sin(a),
      0.979 + row * 0.058,
      r * 0.72 * cos(a),
      0.039,
      0.058,
      0.013,
      8,
    );
    scale.rotation.set(-0.22, a, 0, "YXZ");
  }
}
for (let s of [-1, 1]) {
  for (let i = 0; i < 10; i++) {
    let a = i * 0.16 + 0.08;
    orb(
      cuirass,
      gold,
      s * 0.357 * sin(a),
      1.438 - 0.159 * cos(a),
      -0.244 * cos(a),
      0.024,
      0.023,
      0.019,
      8,
    );
  }
}
ring(cuirass, gold, 0, 1.245, -0.276, 0.082, 0.009);
orb(cuirass, 0x9f210e, 0, 1.245, -0.28, 0.047, 0.047, 0.014);
for (let j = 0; j < 16; j++) {
  let a = (tau * j) / 16;
  link(
    cuirass,
    gold,
    [0.046 * sin(a), 1.245 + 0.046 * cos(a), -0.287],
    [0.082 * sin(a), 1.245 + 0.082 * cos(a), -0.279],
    0.006,
    0.002,
    5,
  );
}
bake(cuirass);
cuirass.children[0].material = worked;
for (let s of [-1, 1]) {
  orb(torso, brass, s * 0.344, 1.414, 0, 0.174, 0.142, 0.21);
  for (let j = 0; j < 3; j++)
    rod(
      torso,
      gold,
      s * 0.35,
      1.36 + j * 0.047,
      0,
      0.154,
      0.177,
      0.024,
      14,
    ).scale.z = 1.24;
  let upper = group(hero, s * 0.355, 1.4, 0),
    lower = group(hero),
    hand = group(hero);
  rod(upper, skin, 0, 0.174, 0, 0.079, 0.115, 0.35);
  rod(upper, gold, 0, 0.176, 0, 0.114, 0.117, 0.059);
  rod(lower, skin, 0, 0.17, 0, 0.059, 0.086, 0.34);
  rod(lower, brass, 0, 0.22, 0, 0.074, 0.1, 0.2);
  rod(lower, gold, 0, 0.32, 0, 0.079, 0.079, 0.026);
  orb(hand, skin, 0, 0, 0, 0.063, 0.085, 0.061);
  for (let j = 0; j < 4; j++) {
    let y = 0.053 - j * 0.034;
    link(
      hand,
      skin,
      [s * 0.04, y, -0.024],
      [s * 0.022, y, -0.067],
      0.021,
      0.018,
    );
    link(
      hand,
      skin,
      [s * 0.022, y, -0.067],
      [-s * 0.035, y - 0.004, -0.06],
      0.018,
      0.015,
    );
  }
  link(
    hand,
    skin,
    [-s * 0.048, 0.065, 0.008],
    [-s * 0.064, 0.012, -0.049],
    0.025,
    0.019,
  );
  bake(hand);
  if (s === -1) {
    bow = group(hand);
    for (let j = -15; j < 15; j++) {
      let point = (i) => [
        0,
        i * 0.063,
        0.34 * (i / 15) ** 2 - 0.09 * (i / 15) ** 6,
      ];
      link(bow, j % 4 === 0 ? gold : brass, point(j), point(j + 1), 0.026);
    }
    link(bow, [0xeee4a1][0], [0, -0.94, 0.25], [0, 0.94, 0.25], 0.004);
    bake(bow);
  }
  bake(upper);
  bake(lower);
  arms.push([upper, lower, hand, s]);
}
for (let i = 0; i < 4; i++) {
  let lace = ring(
    torso,
    red,
    0,
    1.456 + i * 0.018,
    0,
    0.18 - 0.016 * i,
    0.037,
    pi / 2,
  );
  lace.scale.x = 1.39;
  lace.rotation.y = sin(i * 2) * 0.1;
}
bake(torso);
torso.children[0].material = worked;
for (let o of [cart, ...wheels, raised]) o.children[0].material = worked;
let cartTrim = group(cart);
for (let s of [-1, 1]) {
  let back = new T.Mesh(new T.BoxGeometry(0.022, 0.32, 1.52), hide);
  back.position.set(s * 0.916, 1.128, -0.27);
  cart.add(back);
  for (let j = 0; j < 5; j++) {
    let z = -0.87 + 0.298 * j;
    ring(cartTrim, gold, s * 0.932, 1.129, z, 0.119, 0.01, 0, pi / 2, 20);
    orb(cartTrim, gold, s * 0.94, 1.129, z, 0.03, 0.047, 0.047);
  }
}
bake(cartTrim);
cartTrim.children[0].material = worked;
await Promise.all(assets);
function name(node, n) {
  node.name = n;
  return node;
}
name(torso, "Body");
name(head, "Head");
name(cuirass, "Scales");
name(hair, "Hair");
name(jewels, "Crown");
name(cartTrim, "Inlay");
name(cart, "Carriage");
name(hero, "Abhimanyu");
for (const [a, b, c, s] of arms) {
  const d = s < 0 ? "L" : "R";
  name(a, "Upper" + d);
  name(b, "Fore" + d);
  name(c, "Hand" + d);
}
hero.remove(raised, farHead);
bow.parent.remove(bow);
let wheelset = group();
name(wheelset, "Chariot");
wheelset.add(cart, ...wheels);
wheels.forEach((w, i) => {
  w.name = "Wheel" + i;
  w.position.y = 0.829;
});
// Arm channels retain separate wrist attachment nodes for the bow and wheel.
function clip(title, poses) {
  const tracks = [];
  const times = poses.map((r) => r[0]);
  for (let [a, b, c, s] of arms) {
    const keys = [[], [], [], [], [], []];
    for (let [t, lean, high, draw] of poses) {
      let ue = V(s * 0.477, 1.13, -0.168),
        hand = V(s * 0.37, 1.28, -0.44);
      if (s === 1) {
        ue.lerp(V(0.59, 1.55, 0.16), draw);
        hand.x = 0.18;
        hand.lerp(V(0.135, 1.628, -0.188), draw);
      } else {
        ue.lerp(V(-0.372, 1.42, -0.32), draw);
        hand.lerp(V(-0.259, 1.49, -0.655), draw);
      }
      ue.lerp(V(s * 0.55, 1.775, -0.21), high);
      hand.lerp(V(s * 0.54, 2.215, -0.19), high);
      hand.y += lean;
      ue.y += lean * 0.54;
      const axis = V(0, 1, 0);
      const l = ue.clone().sub(a.position),
        m = hand.clone().sub(ue);
      let data = [
        new T.Quaternion().setFromUnitVectors(axis, l.clone().normalize()),
        V(1, l.length() / 0.35, 1),
        ue,
        new T.Quaternion().setFromUnitVectors(axis, m.clone().normalize()),
        V(1, m.length() / 0.34, 1),
        hand,
      ];
      data.forEach((v, i) => keys[i].push(...v.toArray()));
    }
    [
      [a, "quaternion"],
      [a, "scale"],
      [b, "position"],
      [b, "quaternion"],
      [b, "scale"],
      [c, "position"],
    ].forEach(([bone, key], i) => {
      const Track =
        key === "quaternion"
          ? T.QuaternionKeyframeTrack
          : T.VectorKeyframeTrack;
      tracks.push(new Track(bone.name + "." + key, times, keys[i]));
    });
  }
  return new T.AnimationClip(title, -1, tracks);
}
const clips = [
  clip("Ready", [
    [0, 0, 0, 0],
    [1.6, 0.035, 0, 0],
    [3.2, 0, 0, 0],
  ]),
  clip("TakeAim", [
    [0, 0, 0, 0],
    [0.65, 0.018, 0, 0.43],
    [1, 0, 0, 1],
  ]),
  clip("Heave", [
    [0, 0, 0, 0],
    [0.22, -0.235, 0, 0],
    [0.48, -0.14, 0.42, 0],
    [0.83, 0.08, 1, 0],
    [1, 0.032, 1, 0],
  ]),
];
let mixer = new T.AnimationMixer(hero);
mixer.clipAction(clips[0]).play();
mixer.update(0);
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (let [model, animations, file] of [
  [hero, clips, "abhimanyu"],
  [wheelset, [], "ratha"],
]) {
  let bin = await new GLTFExporter().parseAsync(model, {
    binary: true,
    animations,
    trs: true,
  });
  const doc = await io.readBinary(new Uint8Array(bin));
  await doc.transform(weld(), dedup(), prune());
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });
  await io.write("" + file + ".glb", doc);
}
