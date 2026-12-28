import * as T from "three";
import {
  positionLocal,
  uniform,
  vec3,
  sin as wave,
  instanceIndex,
  float,
  uv,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const $ = (id) => document.getElementById(id),
  { sin, cos, PI, min, max, abs } = Math,
  tau = 2 * PI,
  V = (...a) => new T.Vector3(...a),
  cl = (x) => min(1, max(0, x)),
  smooth = (x) => ((x = cl(x)), x * x * (3 - 2 * x)),
  S = (a, b, t) => smooth((t - a) / (b - a)),
  mix = (a, b, k) => a + (b - a) * k;
let seed = 3487;
const rnd = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const chapters = [
  [0, "The seventh ring", ""],
  [
    6,
    "The formation",
    "From the ridge, I could see the whole army turn. Seven rings. One opening.",
  ],
  [
    12,
    "The promise",
    "“I can break the circle,” I told my uncles. “Who will get me out?”",
  ],
  [
    18,
    "The threshold",
    "“I will be right behind you,” Bhima said. So I let the reins go.",
  ],
  [
    25,
    "The silence",
    "At first I could hear his wheels behind mine. Then I could hear only mine.",
  ],
  [
    32,
    "The turn",
    "I looked back. Where the road had been, there stood an army.",
  ],
  [
    39,
    "The last weapon",
    "They broke my bow. They took my horses. They left me a wheel.",
  ],
  [
    48,
    "Dusk",
    "At dusk, Arjuna came back to camp. His son did not run out to meet him.",
  ],
];
let pending = false,
  queueBusy = false,
  renderer,
  ready = false,
  active = false,
  time = 0,
  paused = matchMedia("(prefers-reduced-motion:reduce)").matches,
  delay = 0,
  angle = 0,
  yaw = 0,
  zoom = 1,
  lens = 1,
  last = 0,
  idx = -1,
  scrub = false;
const fingers = new Map(),
  dialog = document.querySelector("dialog"),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.055, 240),
  clock = uniform(0);
let portrait = false,
  quality = 1,
  slow = 0;
function size() {
  const w = innerWidth,
    h = innerHeight;
  portrait = w < h;
  cam.aspect = w / h;
  renderer.setPixelRatio(
    min(devicePixelRatio, 1.5, Math.sqrt(950000 / (w * h))) * quality,
  );
  renderer.setSize(w, h, false);
  cam.updateProjectionMatrix();
}
const textureLoader = new T.TextureLoader(),
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const mesh = (geo, mat, parent = scene) => {
  let o = new T.Mesh(geo, mat);
  parent.add(o);
  return o;
};
function texture(n, repeat = 1) {
  let t = textureLoader.load("../" + n + ".webp");
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function paint(n, fn) {
  const a = document.createElement("canvas");
  a.width = a.height = n;
  fn(a.getContext("2d"), n);
  let tex = new T.CanvasTexture(a);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const brass = 0xe59443,
  iron = 0x281716;
const stamp = new T.Object3D(),
  army = [],
  horse = [],
  missiles = [];
function inst(geo, mat, n, parent = scene) {
  // Allocate a stable matrix buffer. Only the submitted instance count changes.
  const batch = new T.InstancedBufferGeometry();
  batch.index = geo.index;
  batch.attributes = geo.attributes;
  batch.instanceCount = n;
  let a = new T.InstancedMesh(batch, mat, n);
  a.frustumCulled = false;
  parent.add(a);
  return a;
}
function place(a, i, x, y, z, yaw, w, h = w, d = w, pitch = 0, roll = 0) {
  stamp.position.set(x, y, z);
  stamp.rotation.set(pitch, yaw, roll, "YXZ");
  stamp.scale.set(w, h, d);
  stamp.updateMatrix();
  a.setMatrixAt(i, stamp.matrix);
}
let glyph, cart, wheel, cartWheels, ground, dust, embers, shadow;
const light = new T.DirectionalLight(0xffcd87, 4.3);
function clad(g, detailed) {
  const P = [],
    N = [],
    C = [];
  function add(geo, col) {
    const a = geo.attributes.position,
      n = geo.attributes.normal,
      clr = geo.attributes.color,
      idx = geo.index;
    const c = new T.Color(col);
    for (let j = 0; j < (idx ? idx.count : a.count); j++) {
      let i = idx ? idx.getX(j) : j;
      P.push(a.getX(i), a.getY(i), a.getZ(i));
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      if (clr) C.push(clr.getX(i), clr.getY(i), clr.getZ(i));
      else C.push(c.r, c.g, c.b);
    }
  }
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    if (abs(x) > 0.28 && y > 0.77 && y < 1.38) {
      let a = cl((1.34 - y) * 3);
      pos.setXYZ(i, x * (1 - 0.19 * a), y + a * 0.087, z + 0.22 * a);
    }
  }
  add(g, 0x4a1704);
  function cyl(c, y, top, bot, h, k = 9) {
    add(
      new T.CylinderGeometry(top, bot, h, k, 1, true)
        .scale(1, 1, 0.81)
        .translate(0, y, 0),
      c,
    );
  }
  cyl(0x801605, 0.812, 0.185, 0.335, 0.46);
  cyl(0x8b5125, 1.22, 0.304, 0.19, 0.45);
  cyl(0xa36e3d, 1.72, 0.1, 0.163, 0.166);
  cyl(0xf9ab4e, 1.84, 0.007, 0.084, 0.16, 6);
  if (detailed) {
    cyl(0x3b1008, 1.03, 0.215, 0.211, 0.086);
    for (let i = 0; i < 4; i++)
      cyl(
        brass,
        1.105 + i * 0.08,
        0.215 + i * 0.019,
        0.215 + i * 0.019,
        0.013,
        12,
      );
    for (let side of [-1, 1]) {
      add(
        new T.SphereGeometry(0.154, 9, 6)
          .scale(1, 0.81, 1)
          .translate(0.266 * side, 1.34, 0),
        0x9a5125,
      );
      add(
        new T.SphereGeometry(0.123, 8, 5)
          .scale(1, 0.81, 1)
          .translate(0.266 * side, 1.395, 0),
        brass,
      );
    }
    cyl(0xffc85e, 1.68, 0.166, 0.168, 0.027);
    add(
      new T.SphereGeometry(0.122, 10, 6)
        .scale(1, 1, 1.19)
        .translate(0, 1.704, 0),
      0x985725,
    );
  }
  const out = new T.BufferGeometry();
  for (const [k, v] of [
    ["position", P],
    ["color", C],
    ["normal", N],
  ])
    out.setAttribute(k, new T.Float32BufferAttribute(v, 3));
  return out;
}
function smoothHorse(geo) {
  const { position: p, normal: n } = geo.attributes,
    ids = [],
    table = new Map();
  for (let i = 0; i < p.count; i++) {
    let key = V()
      .fromBufferAttribute(p, i)
      .toArray()
      .map((x) => Math.round(x * 1e6))
      .join("/");
    if (!table.has(key)) table.set(key, V());
    ids.push(table.get(key).add(V().fromBufferAttribute(n, i)));
  }
  ids.forEach((v, i) => {
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  });
  n.needsUpdate = true;
}

async function setup() {
  const assets = Promise.all(
    ["line", "guard", "ratha", "horse"].map((name) =>
      loader.loadAsync("../" + name + ".glb"),
    ),
  );
  renderer = new T.WebGPURenderer({
    canvas: $("world"),
    alpha: true,
    antialias: false,
    forceWebGL: location.search.includes("gl=1") || !navigator.gpu,
  });
  await renderer.init();
  $("backend").textContent = renderer.backend.isWebGPUBackend
    ? "WebGPU"
    : "WebGL 2";
  size();
  addEventListener("resize", size);
  scene.fog = new T.FogExp2(0xbd5226, 0.025);
  scene.add(light, new T.HemisphereLight(0xffe0c2, 0x92401f, 1.18));
  light.position.set(-5, 6, -13);
  const edge = new T.DirectionalLight(0xff8050, 2);
  edge.position.set(7, 3, 4);
  scene.add(edge);
  const [line, guard, vehicle, team] = await assets;
  const earth = texture("clay", 29),
    grain = texture("grain", 44);
  grain.colorSpace = T.NoColorSpace;
  ground = mesh(
    new T.PlaneGeometry(255, 255),
    new T.MeshStandardMaterial({
      map: earth,
      color: 0x99462a,
      roughness: 0.92,
      normalMap: grain,
      normalScale: new T.Vector2(0.8, 0.8),
    }),
  );
  ground.rotation.x = -PI / 2;
  // Gilded battle plan, registered to the seven moving rows in world space.
  const seal = paint(2048, (c, n) => {
    c.translate(n / 2, n / 2);
    c.scale(18, 18);
    const ring = (r, w = 0.08) => {
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    };
    c.strokeStyle = "#ffbf56";
    c.shadowColor = "#ff4600";
    c.shadowBlur = 12;
    for (let i = 0; i < 7; i++) {
      const r = 8 + 6.6 * i;
      for (let d of [-1.45, -1.24, 1.44, 1.66]) ring(r + d);
      c.shadowBlur = 0;
      const count = 24 + 12 * i;
      for (let j = 0; j < count; j++) {
        c.rotate(tau / count);
        c.lineWidth = 0.065;
        c.beginPath();
        c.moveTo(-1, r + 1.66);
        c.quadraticCurveTo(-0.96, r + 2.85, 0, r + 3.21);
        c.quadraticCurveTo(0.96, r + 2.85, 1, r + 1.66);
        c.stroke();
        c.beginPath();
        c.arc(0, r + 2.15, 0.15, 0, tau);
        c.fillStyle = "#ffe990";
        c.fill();
      }
      c.shadowBlur = 12;
    }
    for (let j = 0; j < 24; j++) {
      c.rotate(tau / 24);
      c.beginPath();
      c.moveTo(0, 1);
      c.lineTo(0.46, 3);
      c.lineTo(0, 6);
      c.lineTo(-0.46, 3);
      c.closePath();
      c.stroke();
    }
    ring(1);
    ring(4);
    ring(5.8);
  });
  glyph = mesh(
    new T.PlaneGeometry(2048 / 18, 2048 / 18),
    new T.MeshBasicMaterial({
      map: seal,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  glyph.rotation.x = -PI / 2;
  glyph.position.y = 0.045;
  const red = paint(256, (c, n) => {
    c.fillStyle = "#b20c03";
    c.fillRect(0, 0, n, n);
    c.strokeStyle = "#ffc060";
    c.lineWidth = 4;
    c.strokeRect(6, 6, 244, 244);
    c.translate(137, 128);
    for (let i = 0; i < 18; i++) {
      c.rotate(tau / 18);
      c.beginPath();
      c.moveTo(-6, 36);
      c.lineTo(0, 70);
      c.lineTo(6, 36);
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, 32, 0, tau);
    c.stroke();
  });
  const silk = new T.MeshBasicNodeMaterial({ map: red, side: T.DoubleSide });
  // Vertex-stage cloth displacement in WGSL on WebGPU, GLSL on WebGL.
  const u = uv().x,
    phase = clock.mul(4).add(float(instanceIndex).mul(4)).sub(u.mul(8));
  silk.positionNode = positionLocal.add(
    vec3(
      0,
      wave(phase).mul(u).mul(0.18).sub(u.mul(0.21)),
      wave(phase.add(uv().y)).mul(u).mul(0.29),
    ),
  );
  const flagGeo = new T.PlaneGeometry(2.2, 1.2, 14, 5).translate(1.1, 0, 0);
  const poleGeo = new T.CylinderGeometry(0.023, 0.041, 5.3, 6).translate(
    0,
    2.65,
    0,
  );
  const metal = new T.MeshStandardMaterial({
    color: brass,
    metalness: 0.42,
    roughness: 0.54,
  });
  const poleMat = new T.MeshStandardMaterial({ color: 0x5c2912 });
  const soldiers = [line, guard].map((m) => {
    const g = m.scene.children[0].geometry.clone(),
      c = g.attributes.color,
      a = [];
    for (let i = 0; i < c.count; i++)
      a.push(
        ...new T.Color(c.getX(i), c.getY(i), c.getZ(i))
          .convertSRGBToLinear()
          .toArray(),
      );
    g.setAttribute("color", new T.Float32BufferAttribute(a, 3));
    return clad(g, m === guard);
  });
  const boss = paint(256, (c) => {
    c.fillStyle = "#401810";
    c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.strokeStyle = "#f2b865";
    for (let r of [22, 45, 54, 100, 116, 124]) {
      c.lineWidth = r === 116 ? 9 : 3;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let j = 0; j < 20; j++) {
      c.rotate(tau / 20);
      c.beginPath();
      c.moveTo(-8, 53);
      c.lineTo(0, 96);
      c.lineTo(8, 53);
      c.stroke();
    }
  });
  const shieldMat = new T.MeshStandardMaterial({
    map: boss,
    metalness: 0.17,
    roughness: 0.49,
  });

  const soldierMat = new T.MeshLambertMaterial({ vertexColors: true });
  const shield = new T.CylinderGeometry(0.37, 0.34, 0.075, 14).rotateX(PI / 2);
  const spear = new T.CylinderGeometry(0.011, 0.027, 3.32, 5).translate(
    0,
    1.66,
    0,
  );
  const cap = new T.ConeGeometry(0.074, 0.38, 5);
  for (let k = 0; k < 7; k++) {
    let radius = 8 + k * 6.6,
      N = Math.floor((tau * radius) / 0.97),
      nf = Math.floor(N / 7);
    let low = inst(soldiers[0], soldierMat, 2 * N),
      high = inst(soldiers[1], soldierMat, 2 * N),
      shields = inst(shield, shieldMat, N),
      shafts = inst(spear, poleMat, N),
      tips = inst(cap, metal, N),
      banners = inst(flagGeo, silk, nf),
      rods = inst(poleGeo, poleMat, nf);
    const data = Array.from({ length: N }, () => [
      0.89 + 0.2 * rnd(),
      rnd(),
      rnd(),
    ]);
    army.push((t, z, top) => {
      const gap =
        3.25 *
        S(radius + 17, radius + 6, z) *
        (1 - S(radius - 0.8, radius - 6, z));
      let b = 0,
        h = 0,
        l = 0;
      const front = cam.getWorldDirection(V());
      front.y = 0;
      front.normalize();
      const cone = Math.tan((cam.fov * PI) / 360) * cam.aspect * 1.23;
      for (let i = 0; i < N; i++) {
        let [sz, j, q] = data[i],
          a = ((i + 0.5 + 0.27 * sin(t * 0.8 + k)) / N) * tau;
        const side = a < PI ? 1 : -1;
        a +=
          ((side * (gap + 0.24)) / radius) *
          (1 - abs(a < PI ? a : tau - a) / PI);
        const x = sin(a),
          y = cos(a),
          r = radius + 0.55 * j,
          X = x * r,
          Z = y * r;
        if (!top && Z > z + 12 && t < 31) continue;
        if (t >= 12) {
          const dx = X - cam.position.x,
            dz = Z - cam.position.z,
            along = dx * front.x + dz * front.z;
          if (
            along < -4 ||
            abs(dx * front.z - dz * front.x) > max(0, along) * cone + 4
          )
            continue;
        }
        const near = t >= 12 && X * X + (Z - z) ** 2 < 150;
        const m = near ? high : low,
          dir = a + 0.16 * sin(q * 33 + t) + PI * S(radius + 1, radius - 3, z);
        place(m, near ? h++ : l++, X, 0, Z, dir, sz);
        if (t < 12 || near)
          place(
            low,
            l++,
            X + x - 0.45 * y,
            0,
            Z + y + 0.45 * x,
            dir,
            sz * 0.96,
          );
        place(
          shafts,
          b,
          X + 0.43 * y,
          0,
          Z - 0.43 * x,
          a,
          1,
          sz,
          1,
          0.05,
          j * 0.25 - 0.12,
        );
        place(
          tips,
          b,
          X + 0.43 * y - (j * 0.25 - 0.12) * 3.3 * sz * y + x * 0.16,
          3.32 * sz,
          Z - 0.43 * x + (j * 0.25 - 0.12) * 3.3 * sz * x + y * 0.16,
          a,
          1,
          1,
          1,
          0.05,
          j * 0.25 - 0.12,
        );
        place(
          shields,
          b++,
          X + sin(dir) * 0.36 - 0.24 * cos(dir),
          sz * 1.04,
          Z + cos(dir) * 0.36 + 0.24 * sin(dir),
          dir,
          sz,
        );
      }
      for (const [m, n] of [
        [low, l],
        [high, h],
        [shields, b],
        [shafts, b],
        [tips, b],
      ]) {
        m.geometry.instanceCount = n;
        m.visible = n > 0;
        m.instanceMatrix.needsUpdate = true;
      }
      for (let j = 0; j < nf; j++) {
        let a = ((j + 0.5) * tau) / nf;
        a += (((a < PI ? 1 : -1) * gap) / radius) * 0.86;
        const x = sin(a) * (radius + 0.8),
          y = cos(a) * (radius + 0.8),
          h = 0.66 + 0.34 * abs(sin(j * 169));
        place(rods, j, x, 0, y, 0, 1, h);
        place(
          banners,
          j,
          x,
          h * 5.3 - 0.65,
          y,
          0.37 + 0.6 * sin(j * 912),
          1,
          1,
          1,
        );
      }
      banners.instanceMatrix.needsUpdate =
        rods.instanceMatrix.needsUpdate = true;
    });
  }
  cart = vehicle.scene;
  scene.add(cart);
  const patina = texture("wear");
  patina.colorSpace = T.NoColorSpace;
  cart.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry,
      a = geo.attributes.position,
      coords = [];
    for (let j = 0; j < a.count; j++)
      coords.push(a.getX(j) * 3 + a.getZ(j), a.getY(j) * 3 + a.getZ(j));
    geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
    o.material = new T.MeshStandardMaterial({
      roughnessMap: patina,
      vertexColors: !!o.geometry.attributes.color,
      metalness: 0.37,
      roughness: 0.43,
      color: 0xffd197,
      side: T.DoubleSide,
    });
  });
  cartWheels = [0, 1].map((i) => cart.getObjectByName("Wheel" + i));
  wheel = cartWheels[0].clone();
  scene.add(wheel);
  wheel.scale.multiplyScalar(1.55);
  for (const side of [-1, 1]) {
    const h = clone(team.scene);
    h.scale.setScalar(0.516);
    h.rotation.y = PI;
    scene.add(h);
    h.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.material = o.material.clone();
        if (o.material.name === "Main") {
          if (side === -1) smoothHorse(o.geometry);
          o.material.color.setHex(side === 1 ? 0xa66b46 : 0x391709);
          o.material.metalness = 0;
          o.material.roughness = 0.87;
        }
      }
    });
    const head = h.getObjectByName("Head");
    if (head) {
      for (const [r, y] of [
        [0.182, 0.046],
        [0.119, 0.383],
      ]) {
        for (let i = -1; i <= 1; i++) {
          const hoop = mesh(
            new T.TorusGeometry(r, i ? 0.004 : 0.019, 5, 28),
            i ? metal : poleMat,
            head,
          );
          hoop.scale.set(0.86, 1, 1).multiplyScalar(1 / 51.6);
          hoop.position.y = (y + i * 0.017) / 51.6;
          hoop.rotation.x = PI / 2;
        }
      }
    }

    const m = new T.AnimationMixer(h),
      clip = team.animations.find((a) => a.name === "Gallop"),
      action = m.clipAction(clip);
    action.play();
    action.paused = true;
    horse.push((z, t) => {
      h.visible = t >= 11.8 && t < 32;
      h.position.set(0.77 * side, -0.03, z - 3);
      action.time =
        (((64 - z) / 4.24 + (side > 0 ? 0.16 : 0)) % 1) * clip.duration;
      m.update(0);
    });
  }
  const puff = paint(128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "#fff0");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  shadow = mesh(
    new T.PlaneGeometry(4.5, 10),
    new T.MeshBasicMaterial({
      transparent: true,
      map: puff,
      color: 0x140601,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -PI / 2;
  dust = inst(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: puff,
      color: 0xff9444,
      opacity: 0.19,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    78,
  );
  const ash = new T.MeshBasicNodeMaterial({
    color: 0xffba53,
    fog: false,
    side: T.DoubleSide,
  });
  const id = float(instanceIndex),
    life = clock.mul(0.24).add(id.mul(0.61803)).fract();
  ash.positionNode = positionLocal.add(
    vec3(
      wave(id.mul(4.53)).mul(10).add(life.mul(2)),
      life.mul(life).mul(8),
      wave(id.mul(6.17)).mul(12),
    ),
  );
  embers = inst(new T.PlaneGeometry(0.021, 0.061), ash, 530);
  for (let i = 0; i < 530; i++) place(embers, i, 0, 0, 0, i, 1);
  const grit = inst(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ color: 0x572819 }),
    2200,
  );
  for (let i = 0; i < 2200; i++)
    place(
      grit,
      i,
      (rnd() - 0.5) * 20,
      0.006,
      rnd() * 74 - 8,
      rnd() * tau,
      0.015 + 0.086 * rnd(),
      0.008 + 0.042 * rnd(),
      0.064,
    );
  missiles.push(
    inst(new T.CylinderGeometry(0.01, 0.014, 1.26, 5), poleMat, 84),
    inst(new T.ConeGeometry(0.044, 0.19, 5), metal, 84),
  );
  draw(19);
  if (renderer.backend.isWebGPUBackend)
    await renderer.backend.device.queue.onSubmittedWorkDone();
  ready = true;
  document.body.dataset.backend = $("backend").textContent;
}
function draw(t) {
  const overhead = t < 12,
    back = t >= 32,
    fall = t >= 39;
  const z =
    t < 12
      ? 60
      : t < 18
        ? 60 - (t - 12) * 1.06
        : max(0.2, 53.64 - (t - 18) * 3.94);
  clock.value = t;
  let eye,
    aim,
    fov = portrait ? 66 : 52;
  const jolt = sin((60 - z) * 3.5);
  if (overhead) {
    const f = S(6, 12, t),
      a = 0.7 - f * 0.69,
      r = (portrait ? 164 : 103) - f * (portrait ? 94 : 36),
      e = 1.55 - f * 0.91;
    eye = V(sin(a) * r * cos(e), r * sin(e), cos(a) * r * cos(e));
    aim = V(0, 0.1, 9 * f);
  } else if (t < 18) {
    const f = S(12, 18, t);
    aim = V(1.02, 0.85, z);
    eye = V(3.24 + f * 0.36, 0.56 + f * 0.48, z + 1.16 - f * 2.4);
    fov = portrait ? 76 : 48;
  } else if (!back) {
    eye = V(0.08 * sin(t * 3), 2.73 + 0.059 * jolt, z - 0.36);
    aim = V(0.38 * sin(t * 1.4), 1.48 + 0.045 * jolt, z - 8);
    fov = portrait ? 74 : 60;
  } else if (!fall) {
    let a = PI * S(32, 34.8, t);
    eye = V(0, 2.39, 0.14);
    aim = V(10 * sin(a), 2.75 + sin(t), -10 * cos(a));
    fov = portrait ? 69 : 53;
  } else {
    const f = S(39, 44, t);
    eye = V(1.65 - f * 1.8, 0.46 + f * 0.67, 4.19 - f * 1.33);
    aim = V(0, 0.99, 0);
  }
  const rel = eye.clone().sub(aim);
  if (!overhead && t >= 18 && !fall) {
    const view = aim
      .clone()
      .sub(eye)
      .applyAxisAngle(V(0, 1, 0), yaw);
    aim.copy(eye).add(view);
  } else eye.copy(aim).add(rel.applyAxisAngle(V(0, 1, 0), yaw));
  cam.position.copy(eye);
  cam.lookAt(aim);
  cam.fov = fov / lens;
  cam.updateProjectionMatrix();
  const pitch = Math.atan2(
    aim.y - eye.y,
    Math.hypot(aim.x - eye.x, aim.z - eye.z),
  );
  const sky = $("sky");
  sky.style.backgroundPosition =
    50 + 28 * sin(yaw + (back ? PI * S(32, 34.8, t) : 0)) + "% center";
  sky.style.transform =
    "translateY(" + (-0.228 + pitch * 0.52) * 100 + "%) scale(1.14)";
  scene.fog.density = overhead ? 0.0025 : fall ? 0.058 : 0.043;
  glyph.material.opacity = overhead ? 1 : fall ? 0.12 : 0.055;
  glyph.visible = overhead || fall;
  glyph.rotation.z = t * 0.017;
  light.intensity = overhead ? 3 : 4.1;
  cart.visible = t >= 12 && t < 32;
  cart.position.z = z;
  cartWheels.forEach(
    (w, i) => (w.rotation.z = ((i ? 1 : -1) * (60 - z)) / 0.77),
  );
  horse.forEach((fn) => fn(z, t));
  shadow.visible = cart.visible || fall;
  shadow.position.set(0, 0.012, fall ? 0 : z - 1.7);
  wheel.visible = fall;
  wheel.position.set(0, 1.17, 0);
  wheel.rotation.set(0.11, -0.25, 0.05 - 0.33 * S(39, 44, t));
  army.forEach((a) => a(t, z, overhead || back || abs(yaw) > 0.3));
  dust.visible = !overhead;
  for (let i = 0; i < dust.count; i++) {
    let u = (i * 0.618 + t * 0.17) % 1;
    place(
      dust,
      i,
      (i % 2 ? 1 : -1) * (3.6 + abs(sin(i * 521)) * 10) + u * 2,
      0.23 + u * 1.5,
      54 - ((i * 17.4) % 67),
      0.1,
      7 + u * 6,
      2.23 + u * 3,
      1,
    );
  }
  dust.instanceMatrix.needsUpdate = true;
  embers.visible = !overhead;
  embers.position.z = z - 2;
  for (const [k, o] of missiles.entries()) {
    o.visible = t > 23 && t < 39;
    if (!o.visible) continue;
    for (let i = 0; i < 84; i++) {
      const v = (t * 0.68 + i * 0.618) % 1;
      place(
        o,
        i,
        15 * sin(i * 935),
        18 - 18 * v - k * 0.43,
        z - 20 + 24 * v + k * 0.55,
        0,
        1,
        1,
        1,
        2.21,
      );
    }
    o.instanceMatrix.needsUpdate = true;
  }
  renderer.render(scene, cam);
}
function settleFrame() {
  queueBusy = false;
  if (pending) {
    pending = false;
    dirty = true;
  }
}
// Avoid unbounded command queues even when the fallback runs in software.
function submitFrame(t) {
  draw(t);
  queueBusy = true;
  if (renderer.backend.isWebGPUBackend) {
    renderer.backend.device.queue.onSubmittedWorkDone().then(settleFrame, fail);
  } else {
    const gl = renderer.backend.gl;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    function poll() {
      if (fence && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        requestAnimationFrame(poll);
        return;
      }
      if (fence) gl.deleteSync(fence);
      settleFrame();
    }
    requestAnimationFrame(poll);
  }
}
function page(t) {
  let i = 0;
  while (i + 1 < chapters.length && chapters[i + 1][0] <= t) i++;
  const cut = chapters[i][0];
  if (i !== idx) {
    idx = i;
    $("num").textContent = "0" + (i + 1);
    $("chapter").textContent = chapters[i][1];
    $("line").textContent = chapters[i][2];
    $("hint").textContent = [
      "Hold to pause  ·  Slide to read",
      "Drag to turn the formation",
      "Pinch to zoom",
      "Hold to pause",
      "Drag to look back",
      "Hold to pause",
      "The last stand",
      "A story by Dixit Parmar",
    ][i];
  }
  $("progress").value = t;
  $("progress").style.setProperty("--p", (100 * t) / 57 + "%");
  $("opening").style.opacity = 1 - S(4.85, 5.83, t);
  $("cover").style.opacity = 1 - S(5.48, 6.49, t);
  $("stand").style.opacity = S(43.3, 44.45, t) * (1 - S(49, 52, t));
  $("black").style.opacity =
    max(
      0.78 * S(49, 52, t),
      0.32 * (1 - S(0, 0.38, abs(t - 12))),
      0.22 * (1 - S(0, 0.35, abs(t - 18))),
    ) *
    (1 - S(55.7, 57, t));
  if (t > 55.7) $("cover").style.opacity = S(55.7, 57, t);
  $("copy").style.opacity = i
    ? min(
        S(cut, cut + 0.53, t),
        1 -
          S((chapters[i + 1]?.[0] || 56) - 0.62, chapters[i + 1]?.[0] || 56, t),
      )
    : 0;
  if (t > 5.44 && t < 44.55) {
    if (!queueBusy) submitFrame(t);
    else pending = true;
  }
  $("world").style.opacity = 1 - S(48, 51, t);
  if (t > 48) $("sky").style.transform = "translateY(-12%) scale(1.12)";
}

const slider = $("progress");
let gesture = null,
  lastRendered = -10,
  dirty = true;
function pauseFor(ms) {
  delay = performance.now() + ms;
}
function seek(v) {
  time = min(56.98, max(0, v));
  dirty = true;
  angle = 0;
  zoom = 1;
  pauseFor(1600);
}

function jump(i) {
  dialog.close();
  seek(chapters[i][0] + 0.62);
  pauseFor(750);
}
chapters.forEach((c, i) => {
  const b = document.createElement("button");
  b.innerHTML = "<b>0" + (i + 1) + "</b>" + c[1];
  b.onclick = () => jump(i);
  document.querySelector("nav").append(b);
});
$("rays").innerHTML = Array.from(
  { length: 24 },
  (_, i) => '<path d="M0 -6L0 -21" transform="rotate(' + 15 * i + ')"/>',
).join("");
$("menu").onclick = () => dialog.showModal();
$("close").onclick = () => dialog.close();
$("home").onclick = () => {
  seek(0);
  paused = false;
  delay = 0;
};
slider.oninput = () => seek(+slider.value);
slider.onpointerdown = (e) => {
  slider.setPointerCapture(e.pointerId);
  scrub = true;
};
slider.onlostpointercapture = () => {
  scrub = false;
  pauseFor(950);
};
const stage = $("stage");
function startDrag() {
  const [a, b] = fingers.values();
  gesture = !a
    ? null
    : {
        x: a.x,
        y: a.y,
        t: time,
        angle,
        zoom,
        gap: b ? max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 0,
      };
}
stage.onpointerdown = (e) => {
  stage.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  startDrag();
};
stage.onpointermove = (e) => {
  if (!ready || !fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const [a, b] = fingers.values(),
    g = gesture,
    dx = a.x - g.x,
    dy = a.y - g.y;
  if (b && g.gap) {
    zoom = min(
      1.85,
      max(0.88, (g.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / g.gap),
    );
    g.mode = "inspect";
  } else {
    if (!g.mode && Math.hypot(dx, dy) > 6)
      g.mode =
        abs(dx) > abs(dy) && g.t > 6 && g.t < 43.6 ? "inspect" : "travel";
    if (g.mode === "inspect") angle = g.angle - (dx * 4.5) / innerWidth;
    if (g.mode === "travel") seek(g.t - (13 * dy) / innerHeight);
  }
  if (g.mode === "inspect" && time >= 6 && time <= 43.6)
    document.body.classList.add("inspecting");
  dirty = true;
};
stage.onlostpointercapture =
  stage.onpointerup =
  stage.onpointercancel =
    (e) => {
      if (!fingers.delete(e.pointerId)) return;
      pauseFor(gesture?.mode ? 1200 : 450);
      startDrag();
    };
window.addEventListener(
  "wheel",
  (e) => {
    if (dialog.open) return;
    e.preventDefault();
    if (e.ctrlKey && time > 6 && time < 44) {
      zoom = min(1.85, max(0.88, zoom * Math.exp(-e.deltaY * 0.01)));
      pauseFor(960);
      dirty = true;
    } else seek(time + min(2, max(-2, e.deltaY * 0.008)));
  },
  { passive: false },
);
addEventListener("keydown", (e) => {
  if (dialog.open || e.target === slider || e.ctrlKey || e.metaKey) return;
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    paused = !paused;
    delay = 0;
    dirty = true;
  }
  if (e.key === "ArrowRight" || e.key === "ArrowDown") jump(min(7, idx + 1));
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") jump(max(0, idx - 1));
});
addEventListener("blur", () => {
  fingers.clear();
  scrub = false;
  gesture = null;
  last = 0;
});
document.addEventListener("visibilitychange", () => {
  last = 0;
});
addEventListener("resize", () => (dirty = true));
let audio, wind;
$("audio").onclick = async () => {
  if (!audio) {
    audio = new AudioContext();
    const buffer = audio.createBuffer(
        1,
        4 * audio.sampleRate,
        audio.sampleRate,
      ),
      a = buffer.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    wind = audio.createBiquadFilter();
    wind.type = "lowpass";
    wind.frequency.value = 200;
    wind.Q.value = 0.4;
    source.connect(wind).connect(audio.destination);
    source.start();
  }
  active = !active;
  if (active) await audio.resume();
  else await audio.suspend();
  $("audio").setAttribute("aria-pressed", active);
};
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || dialog.open) {
    last = now;
    return;
  }
  const dt = last ? min(0.125, (now - last) / 1000) : 0;
  last = now;
  const held = fingers.size || scrub;
  if (!held && now >= delay) {
    document.body.classList.remove("inspecting");
    angle = 0;
    zoom = 1;
    if (!paused) time = (time + dt) % 57;
  }
  const blend = 1 - Math.exp(-dt * (held ? 17 : 6));
  yaw = mix(yaw, angle, blend);
  lens = mix(lens, zoom, blend);
  if (
    time === lastRendered &&
    !dirty &&
    abs(yaw - angle) + abs(lens - zoom) < 0.0005
  )
    return;
  if ((dt > 0.046 || pending) && time > 6 && time < 44 && !held) slow++;
  else slow = max(0, slow - 1);
  if (slow > 12 && quality > 0.68) {
    quality *= 0.81;
    size();
    slow = 0;
  }
  dirty = false;
  page(time);
  lastRendered = time;
  if (active)
    wind.frequency.setTargetAtTime(
      200 +
        70 * sin(time * 2) +
        (time > 18 && time < 32 ? 240 + 155 * sin(time * 13) : 0),
      audio.currentTime,
      0.065,
    );
}
function fail(e) {
  document.body.classList.remove("loading");
  console.error(e.stack || e);
  $("rescue").hidden = false;
  $("hint").textContent = "3D unavailable";
}
{
  $("hint").textContent = "Entering Kurukshetra…";
  document.body.classList.add("loading");

  const timeout = setTimeout(() => {
    $("rescue").hidden = false;
  }, 22000);
  setup()
    .then(() => {
      clearTimeout(timeout);
      document.body.classList.remove("loading");
      $("rescue").hidden = true;
      requestAnimationFrame(frame);
    })
    .catch(fail);
}
