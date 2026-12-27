import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { NodeIO } from "@gltf-transform/core";
import {
  KHRMeshQuantization,
  EXTMeshoptCompression,
} from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
import { dedup, weld, prune, quantize } from "@gltf-transform/functions";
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
const gold = 0xf2be72,
  brass = 0x68452f,
  iron = 0x1c2531,
  black = 0x120f16,
  red = 0x660910,
  ivory = 0xd4af81,
  skin = 0x924f32;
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
function surface(g, c, fn, n, m) {
  let geo = new T.PlaneGeometry(1, 1, n, m),
    p = geo.attributes.position;
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) p.setXYZ(j * (n + 1) + i, ...fn(i / n, j / m));
  geo.computeVertexNormals();
  put(g, geo, c, 0, 0, 0);
}
function wire(g, c, fn, w, n = 30) {
  let pts = Array.from({ length: n + 1 }, (_, i) => V(...fn(i / n)));
  put(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, w, 5), c, 0, 0, 0);
}
function wheel(g, r) {
  for (let rr of [0.29, 0.32, 0.88, 0.94])
    ring(g, gold, 0, 0, 0.07, rr * r, 0.009, 0, 0, 64);
  for (let i = 0; i < 14; i++) {
    let a = (tau * i) / 14;
    for (let s of [-1, 1])
      wire(
        g,
        0xbb8042,
        (t) => {
          let u = a + s * (0.022 + 0.182 * t ** 3),
            v = r * (0.19 + 0.68 * t);
          return [v * sin(u), v * cos(u), 0.028 + 0.039 * t];
        },
        0.011,
        10,
      );
    for (let j = 0; j < 5; j++) {
      let b = a + (j * tau) / 70;
      orb(
        g,
        gold,
        0.91 * r * sin(b),
        0.91 * r * cos(b),
        0.069,
        0.013,
        0.013,
        0.012,
        6,
      );
    }
  }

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
for (let s of [-1, 1]) {
  for (let j = 0; j < 5; j++) {
    let z = 0.4 - j * 0.3;
    for (let k = 0; k < 12; k++) {
      let a = (tau * k) / 12;
      let petal = orb(
        cart,
        0xb3793d,
        s * 0.942,
        1.129 + 0.077 * sin(a),
        z + 0.077 * cos(a),
        0.008,
        0.014,
        0.038,
        7,
      );
      petal.rotation.x = -a;
    }
  }
  for (let h of [0.915, 1.331])
    for (let j = 0; j < 46; j++)
      orb(cart, gold, s * 0.924, h, 0.482 - j * 0.033, 0.012, 0.012, 0.012, 6);
}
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
rod(torso, 0x350f0f, 0, 0.8, 0, 0.21, 0.36, 0.44, 20);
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
function skinUV(x, y, z) {
  const stops = [
    [1.54, 1248],
    [1.581, 1174],
    [1.636, 918],
    [1.68, 767],
    [1.744, 489],
    [1.834, 144],
    [1.95, 4],
  ];
  let i = 0;
  while (i < stops.length - 2 && y > stops[i + 1][0]) i++;
  let [a, b] = stops[i],
    [c, d] = stops[i + 1];
  const px = 627 - x * (4170 - 570 * ease((abs(x) - 0.054) / 0.062));
  return [clamp(px / 1254), clamp(mix(b, d, clamp((y - a) / (c - a))) / 1254)];
}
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
          o.geometry.deleteAttribute("color");
          o.material = new T.MeshStandardMaterial({ roughness: 0.59 });
          o.material.name = "Complexion";
          let a = o.geometry.attributes.position,
            uv = [];
          for (let i = 0; i < a.count; i++)
            uv.push(...skinUV(a.getX(i), a.getY(i), a.getZ(i)));
          o.geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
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
  strand(hair, j % 5 ? 0x100d0d : 0x291e17, path, 0.014 + rand() * 0.012);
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
  const iris = orb(
    head,
    0xffffff,
    s * 0.047,
    1.744,
    -0.118,
    0.026,
    0.016,
    0.018,
    24,
  );
  let a = iris.geometry.attributes.position,
    u = iris.geometry.attributes.uv;
  for (let i = 0; i < a.count; i++)
    u.setXY(
      i,
      ...skinUV(
        a.getX(i) + iris.position.x,
        a.getY(i) + iris.position.y,
        -0.132,
      ),
    );
  iris.material = new T.MeshStandardMaterial({ roughness: 0.27 });
  iris.material.name = "Iris";
  ring(jewels, gold, s * 0.13, 1.678, -0.054, 0.028, 0.004, 0, 0.53 * s);
  orb(jewels, gold, s * 0.128, 1.707, -0.055, 0.011, 0.011, 0.009);
  orb(jewels, brass, s * 0.127, 1.65, -0.055, 0.009, 0.013, 0.009);
}
// Chased leaf diadem with a central garnet.
for (let i = -6; i <= 6; i++) {
  let a = i * 0.214,
    h = 0.028 + 0.061 * Math.exp(-abs(i) * 0.71);
  let leaf = (u, t) => {
    let b = a + (u - 0.5) * (0.234 - 0.219 * t + 0.07 * sin(pi * t)),
      r =
        0.156 +
        0.025 * t * t +
        0.008 * sin(pi * t) +
        0.005 * (1 - abs(u * 2 - 1));
    return [
      sin(b) * r,
      1.845 + h * t - 0.013 * abs(u * 2 - 1),
      -cos(b) * r * 1.12,
    ];
  };
  surface(jewels, i % 2 ? brass : 0xb77c39, leaf, 6, 7);
  for (let u of [0, 0.5, 1])
    wire(jewels, gold, (t) => leaf(u, t), u === 0.5 ? 0.0017 : 0.0028, 7);
  orb(jewels, gold, ...leaf(0.5, 0.92), 0.004, 0.006, 0.004, 6);
}
orb(jewels, gold, 0, 1.875, -0.195, 0.023, 0.041, 0.009, 16);
orb(jewels, 0x83040a, 0, 1.875, -0.203, 0.016, 0.028, 0.007, 12);
for (let s of [-1, 1]) {
  for (let i = 0; i < 3; i++)
    ring(
      jewels,
      gold,
      0.133 * s,
      1.678,
      -0.055 - i * 0.005,
      0.029 + i * 0.004,
      0.002,
      0,
      s * 0.7,
      24,
    );
  strand(
    jewels,
    0x1a0d09,
    [
      [s * 0.105, 1.84, -0.11],
      [s * 0.115, 1.77, -0.093],
      [s * 0.111, 1.68, -0.083],
      [s * 0.139, 1.608, -0.084],
    ],
    0.005,
  );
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
      (row + i) % 4 ? 0x17212c : 0x322729,
      r * sin(a),
      0.979 + row * 0.058,
      r * 0.72 * cos(a),
      0.033,
      0.044,
      0.009,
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
// Scalloped breastplate, with a layered sun emblem.
for (let j = 0; j < 3; j++) {
  let bib = (u, v) => {
    let a = (u - 0.5) * 3.3,
      r = 0.387 - 0.023 * j - 0.029 * v + 0.014 * sin(pi * v);
    return [
      r * sin(a),
      1.467 - 0.083 * j - 0.111 * v - 0.127 * cos(a),
      -r * 0.79 * cos(a),
    ];
  };
  surface(cuirass, [0x775032, 0x14282e, 0x303837][j], bib, 60, 8);
  for (let t of [0, 0.89, 0.99])
    wire(cuirass, gold, (u) => bib(u, t), t === 0.89 ? 0.002 : 0.005, 45);
  for (let i = 1; i < 32; i++) {
    let k = i / 32;
    wire(
      cuirass,
      0xc99656,
      (v) => bib(k + 0.011 * sin(pi * v), v * 0.8),
      0.0028,
      8,
    );
    orb(cuirass, gold, ...bib(k, 0.73), 0.006, 0.006, 0.006, 6);
  }
}
for (let i = 0; i < 24; i++) {
  let a = (tau * i) / 24;
  let ray = orb(
    cuirass,
    i % 2 ? gold : 0xa87235,
    0.092 * sin(a),
    1.215 + 0.092 * cos(a),
    -0.32,
    0.011,
    i % 2 ? 0.041 : 0.058,
    0.009,
    8,
  );
  ray.rotation.z = -a;
}
orb(cuirass, brass, 0, 1.215, -0.33, 0.079, 0.079, 0.024, 22);
ring(cuirass, gold, 0, 1.215, -0.349, 0.067, 0.006);
ring(cuirass, gold, 0, 1.215, -0.355, 0.039, 0.004);
orb(cuirass, 0x9c0913, 0, 1.215, -0.355, 0.033, 0.033, 0.019, 12);
bake(cuirass).scale(0.902, 1, 0.94);
cuirass.children[0].material = worked;
for (let s of [-1, 1]) {
  // Three overlapping plates, each with rolled edges and radial fluting.
  for (let j = 0; j < 3; j++) {
    let plate = (u, t) => {
      let a = (u - 0.5) * 3.88,
        r =
          0.139 +
          0.037 * t +
          0.011 * sin(t * pi) -
          0.009 * j +
          0.004 * cos(32 * a) * sin(t * pi);
      return [
        s * (0.34 + r * cos(a)),
        1.548 - 0.072 * j - 0.105 * t + 0.028 * cos(a) - 0.037 * cos(2 * a) * t,
        1.22 * r * sin(a),
      ];
    };
    surface(torso, j === 0 ? 0x93602d : 0x283237, plate, 56, 8);
    for (let t of [0.04, 0.87, 1])
      wire(
        torso,
        t === 0.87 ? brass : gold,
        (u) => plate(u, t),
        t === 1 ? 0.006 : 0.003,
        38,
      );
    for (let k = 1; k < 15; k++)
      orb(torso, gold, ...plate(k / 15, 0.75), 0.006, 0.006, 0.006, 6);
  }
  orb(torso, iron, s * 0.34, 1.44, 0, 0.145, 0.123, 0.17, 20);
  let upper = group(hero, s * 0.319, 1.4, 0),
    lower = group(hero),
    hand = group(hero);
  orb(upper, 0x341818, 0, 0.194, 0, 0.087, 0.191, 0.091, 16);
  orb(upper, 0x3e211b, 0, 0.339, 0, 0.074, 0.071, 0.074, 12);
  // Pleated cloth following the biceps to the inner elbow.
  let sleeve = (u, v) => {
    let a = u * tau,
      r =
        0.096 -
        0.026 * v +
        0.005 * sin(36 * v + cos(a * 2) * 1.86) +
        0.002 * cos(a * 8 + 6 * v);
    return [r * sin(a), 0.169 + 0.19 * v + 0.013 * cos(a + v * 11), r * cos(a)];
  };
  surface(upper, 0x521712, sleeve, 28, 25);
  for (let t of [0.2, 0.25, 0.72, 0.78, 0.82])
    wire(upper, t === 0.25 ? gold : 0x2f1814, (u) => sleeve(u, t), 0.003, 24);

  for (let j = 0; j < 3; j++)
    rod(
      upper,
      j === 1 ? iron : gold,
      0,
      0.143 + 0.024 * j,
      0,
      0.108,
      0.107,
      0.024,
      28,
    );
  for (let k = 0; k < 20; k++) {
    let a = (k * tau) / 20;
    orb(
      upper,
      gold,
      0.109 * sin(a),
      0.167,
      0.109 * cos(a),
      0.008,
      0.013,
      0.008,
      6,
    );
  }
  rod(lower, 0x3e211b, 0, 0.17, 0, 0.059, 0.086, 0.34, 24);
  for (let j = 0; j < 6; j++)
    rod(
      lower,
      j === 4 ? 0xb28154 : 0x422322,
      0,
      0.006 + j * 0.014,
      0,
      0.082 + 0.004 * j,
      0.087 + 0.004 * j,
      0.016,
      19,
    ).rotation.x = 0.058 * sin(j * 2);
  rod(lower, iron, 0, 0.201, 0, 0.068, 0.104, 0.247, 32);
  for (let j = 0; j < 7; j++) {
    let t = [0, 0.07, 0.11, 0.44, 0.83, 0.9, 1][j],
      r = 0.105 - 0.036 * t;
    rod(
      lower,
      j === 3 ? brass : gold,
      0,
      0.078 + t * 0.245,
      0,
      r,
      r + 0.002,
      0.009,
      32,
    );
  }
  for (let i = 0; i < 16; i++) {
    let a = (i * pi) / 8;
    wire(
      lower,
      0xa4753d,
      (t) => {
        let b = a + 0.19 * cos(t * tau),
          r = 0.105 - 0.036 * t;
        return [r * sin(b), 0.078 + t * 0.245, r * cos(b)];
      },
      0.003,
      10,
    );
  }
  // The bow hand closes around the grip. The other hooks two fingers over the string.
  const skinTone = 0xac6846;
  orb(hand, skinTone, s * 0.026, 0, 0.021, 0.039, 0.061, 0.049, 15);
  for (let j = 0; j < 4; j++) {
    let y = 0.042 - j * 0.028,
      h = 0.0127 - j * 0.00056,
      f = s > 0 ? 0.015 * j : 0;
    let path = [
      [s * 0.049, y, 0.016],
      [s * 0.051, y, -0.023 + f],
      [s * 0.033, y - 0.002, -0.051 + f],
      [-s * 0.009, y - 0.003, -0.051 + f],
      [-s * 0.025, y - 0.006, -0.034 + f],
    ];
    for (let k = 0; k < 4; k++) {
      let r = h * (1.14 - 0.072 * k);
      link(hand, skinTone, path[k], path[k + 1], r, r - 0.001, 9);
      orb(hand, skinTone, ...path[k + 1], r, r, r, 8);
    }
  }
  strand(
    hand,
    skinTone,
    [
      [s * 0.029, 0.022, 0.047],
      [s * 0.004, 0.048, 0.023],
      [-s * 0.023, 0.05, -0.002],
      [-s * 0.036, 0.027, -0.03],
    ],
    0.017,
  );
  orb(hand, 0xd1906b, -s * 0.041, 0.028, -0.031, 0.009, 0.012, 0.01, 9);
  bake(hand);
  hand.children[0].material = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0,
    roughness: 0.73,
  });
  hand.children[0].material.name = "Hands";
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
  bake(upper).scale(0.81, 1, 0.81);
  bake(lower).scale(0.72, 1, 0.72);
  arms.push([upper, lower, hand, s]);
}
// Pleated wrap and embroidered selvage.
let fold = (u, v) => {
  let a = u * tau,
    r =
      0.118 +
      0.138 * v +
      0.009 * sin(v * 27 + a * 2) +
      0.008 * cos(a * 7 + v * 3);
  return [
    r * 1.18 * sin(a),
    1.555 - 0.139 * v - 0.108 * v * cos(a) + 0.021 * sin(2 * a + v),
    -r * cos(a) * 1.1,
  ];
};
surface(torso, red, fold, 70, 30);
for (let v of [0.87, 0.96]) wire(torso, gold, (u) => fold(u, v), 0.003, 64);
for (let i = 0; i < 35; i++) {
  let a = (tau * i) / 35;
  let fn = (u, t) => {
    let b = a + (u - 0.5) * 0.163 * (1 - 0.72 * t * t),
      r = 0.24 + 0.127 * t + 0.016 * sin(pi * u);
    return [
      r * sin(b),
      0.957 - t * (0.34 + 0.058 * cos(2 * b)) - 0.015 * sin(pi * u),
      0.94 * r * cos(b),
    ];
  };
  surface(torso, i % 2 ? 0x412523 : 0x2c1919, fn, 5, 5);
  wire(torso, 0xb98342, (u) => fn(u, 0.945), 0.004, 5);
}
bake(torso).scale(0.902, 1, 0.94);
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
        ue.lerp(V(0.511, 1.42, 0.132), draw);
        hand.x = 0.18;
        hand.lerp(V(0.123, 1.537, -0.225), draw);
      } else {
        ue.lerp(V(-0.387, 1.449, -0.33), draw);
        hand.lerp(V(-0.312, 1.49, -0.681), draw);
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
  .registerExtensions([KHRMeshQuantization, EXTMeshoptCompression])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
let recurved = group();
for (let side of [-1, 1]) {
  const curve = (t) => [0, side * t * 0.943, 0.34 * t * t - 0.167 * t ** 8];
  for (let i = 0; i < 44; i++) {
    let r = (t) =>
      0.014 + 0.019 * (1 - t) + 0.011 * Math.exp(-((t - 0.87) ** 2) / 0.002);
    let c =
      i < 6 || i > 38 || i % 9 === 0 ? gold : i % 9 === 1 ? brass : 0x261a1b;
    link(
      recurved,
      c,
      curve(i / 44),
      curve((i + 1) / 44),
      r(i / 44),
      r((i + 1) / 44),
      12,
    );
  }
  for (let d of [-1, 1])
    wire(
      recurved,
      gold,
      (t) => {
        let [x, y, z] = curve(t);
        return [d * 0.014, y, z - 0.026 + 0.016 * t];
      },
      0.004,
      42,
    );
  orb(recurved, gold, ...curve(1), 0.022, 0.023, 0.022, 10);
}
bake(recurved);
recurved.children[0].material = worked;
name(recurved, "Recurve");
for (let [model, animations, file] of [
  [recurved, [], "recurve"],
  [hero, clips, "abhimanyu"],
  [wheelset, [], "ratha"],
]) {
  let bin = await new GLTFExporter().parseAsync(model, {
    binary: true,
    animations,
    trs: true,
  });
  const doc = await io.readBinary(new Uint8Array(bin));
  if (file === "abhimanyu") {
    const scan = doc
      .createTexture("Face")
      .setImage(new Uint8Array(readFileSync("skin.jpg")))
      .setMimeType("image/jpeg");
    for (let mat of doc.getRoot().listMaterials())
      if (["Iris", "Complexion"].includes(mat.getName()))
        mat.setBaseColorTexture(scan);
  }
  await doc.transform(
    weld(),
    dedup(),
    prune(),
    quantize({ quantizePosition: 16, quantizeNormal: 10 }),
  );
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });
  await io.write("" + file + ".glb", doc);
}
