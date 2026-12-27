import { ShadowMesh } from "three/examples/jsm/objects/ShadowMesh.js";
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
let render;
try {
  render = new T.WebGLRenderer({
    stencil: true,
    antialias: innerWidth >= 900,
    powerPreference: "high-performance",
  });
} catch (e) {
  $("#load").textContent =
    "This world needs WebGL 2. Open in Chrome or Safari with hardware acceleration enabled.";
  throw e;
}
$("#world").append(render.domElement);
const gl = render.getContext(),
  dbg = gl.getExtension("WEBGL_debug_renderer_info"),
  software =
    dbg &&
    /swiftshader|llvmpipe/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
let lastDraw = -1000,
  sync = null,
  skipped = 0,
  slow = 0;
let narrow = false,
  scale = software ? 0.59 : 1;
function resize() {
  narrow = innerWidth <= innerHeight;
  cam.aspect = innerWidth / innerHeight;
  cam.fov = narrow ? 61 : 48;
  cam.updateProjectionMatrix();
  render.setPixelRatio(
    min(devicePixelRatio, 1.45, Math.sqrt(1550000 / innerWidth / innerHeight)) *
      scale,
  );
  render.setSize(innerWidth, innerHeight);
}
resize();
addEventListener("resize", resize);
const time = { value: 0 },
  travel = { value: 0 },
  sunset = { value: 0 };
const noise = `
float hash(vec2 p){return fract(sin(dot(mod(p,233.),vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
float fb(vec2 p){return noise(p)*.52+noise(p*2.12)*.25+noise(p*4.4)*.135+noise(p*9.1)*.07;}`;
const sky = new T.Mesh(
  new T.SphereGeometry(390, 40, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { time, sunset },
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;uniform float time,sunset;
 ${noise}
 void main(){
 vec3 d=normalize(v);float y=max(0.,d.y);
 vec3 s=normalize(vec3(-.37,.153-.058*sunset,-1.));
 float r=distance(d,s);
 vec3 horizon=mix(vec3(1.,.695,.35),vec3(.92,.32,.13),sunset);
 vec3 col=mix(horizon,mix(vec3(.083,.115,.155),vec3(.055,.065,.14),sunset),smoothstep(.0,.59,y));
 vec2 p=d.xz/(y+.09)*vec2(.8,1.5);p.x+=time*.003;
 float clouds=fb(p*2.+fb(p*3.));
 col=mix(col,col*vec3(.52,.42,.42),smoothstep(.41,.76,clouds)*smoothstep(.02,.17,y));
 col+=vec3(.46,.25,.10)*exp(-r*3.4)+vec3(.51,.53,.29)*exp(-r*9.);
 col=mix(col,vec3(1.,1.,.85),1.-smoothstep(.106,.109,r));
 for(int i=0;i<4;i++){
 float f=float(i);float m=fb(d.xz*vec2(12.,14.)+f*37.)*(.154-.026*f)-.025;
 col=mix(col,mix(horizon,vec3(.17,.10,.095),.16+.155*f),1.-smoothstep(m,m+.004,d.y));}
 col=mix(col,horizon, .68*(1.-smoothstep(-.02,.07,d.y)));
 gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)*.016,1.);}`,
  }),
);
scene.add(sky);
scene.fog = new T.FogExp2(0xe79347, 0.014);
const light = new T.DirectionalLight(0xffda92, 4.7),
  fill = new T.HemisphereLight(0xffe0b6, 0xb06850, 1.36),
  rim = new T.DirectionalLight(0xb9d2ff, 1.05);
light.position.set(-5, 6, -16);
rim.position.set(-5, 5, 4);
scene.add(light, fill, rim);
const gold = 0xffbb46,
  brass = 0xaf6023,
  iron = 0x31262a,
  black = 0x120f16,
  red = 0xba1a09,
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
  roughness: 0.46,
  metalness: 0.44,
  flatShading: true,
  side: T.DoubleSide,
});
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
const loader = new GLTFLoader(),
  assets = [];
function mapFile(url) {
  const tex = new T.TextureLoader().load(url);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return { value: tex };
}
let ground = new T.Mesh(
  new T.PlaneGeometry(520, 520),
  new T.ShaderMaterial({
    uniforms: {
      sunset,
      travel,
      soil: mapFile("sand.webp"),
      relief: mapFile("relief.webp"),
    },
    vertexShader: `varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `
 varying vec3 wp;uniform float sunset,travel;uniform sampler2D soil,relief;${noise}
 void main(){
 vec2 p=wp.xz;float r=length(p);float d=length(cameraPosition-wp);
 vec2 uv=p*.21;
 vec3 grain=texture2D(soil,uv).rgb;
 vec3 normal=normalize(texture2D(relief,uv).rgb*2.-1.);
 float q=fb(p*.29)*.38+.62*grain.r;
 vec3 c=mix(vec3(.19,.102,.083),vec3(.84,.51,.25),q);
 c*=.7+grain.r*.42+.56*dot(normal,normalize(vec3(-.38,.82,.42)));
 float j=abs(mod(r,6.)-3.);
 if(r>6.&&r<48.){c*=.74+.26*smoothstep(.1,2.3,j);c+=vec3(.33,.21,.08)*(1.-smoothstep(.018,.055,abs(j-2.17)));}
 c+=vec3(.27,.16,.04)*(1.-smoothstep(.02,.09,abs(r-4.)));
 float z=57.-travel;
 vec2 q1=p+vec2(.63,-1.16);
 float R=length(q1);
 float lane=7.1*smoothstep(42.-R,50.-R,travel)*(1.-smoothstep(61.5-R,63.8-R,travel));
 float row=abs(mod(R-.51,6.)-3.);
 float mask=(1.-smoothstep(.9,2.5,row))*smoothstep(7.,9.,R)*(1.-smoothstep(47.,48.,R))*smoothstep(lane*.4,lane*.56+.6,abs(q1.x)+step(q1.y,0.)*9.);
 c*=1.-mask*.52;
 float gleam=pow(max(0.,dot(normalize(wp-cameraPosition),normalize(vec3(-.24,-.25,-1.)))),15.);
 c+=gleam*vec3(1.,.61,.24)*q;
 vec3 fog=mix(vec3(.94,.645,.345),vec3(.62,.26,.15),sunset);
 c=mix(c*(1.-sunset*.52),fog,1.-exp(-.00019*d*d));gl_FragColor=vec4(c,1.);}`,
  }),
);
ground.rotation.x = -pi / 2;
scene.add(ground);
// A low polygon relief for each warrior. The instance attributes keep the gates independent.
function rank(flag) {
  let g = new T.Group();
  for (let i of [-1, 1])
    link(g, black, [i * 0.14, 0, 0], [i * 0.09, 0.68, 0], 0.066, 0.099, 4);
  rod(g, flag ? red : iron, 0, 0.65, 0, 0.145, 0.29, 0.61, 6);
  for (let x of [-1, 1])
    orb(g, brass, x * 0.247, 1.35, 0, 0.138, 0.115, 0.177, 6);
  rod(g, gold, 0, 0.472, 0, 0.267, 0.27, 0.04, 7);
  rod(g, brass, 0, 1.14, 0, 0.295, 0.145, 0.55, 6);
  rod(g, gold, 0, 0.91, 0, 0.198, 0.18, 0.094, 6);
  rod(g, black, 0, 1.52, 0, 0.148, 0.126, 0.24, 6);
  rod(g, brass, 0, 1.71, 0, 0.048, 0.198, 0.2, 7);
  rod(g, gold, 0, 1.63, 0, 0.2, 0.2, 0.056, 7);
  rod(g, gold, 0, 1.88, 0, 0.005, 0.061, 0.17, 5);
  link(g, iron, [-0.21, 1.33, 0], [-0.36, 1, 0.17], 0.11, 0.07, 4);
  rod(g, black, 0.1, 1.04, 0.23, 0.392, 0.392, 0.103, 10, pi / 2);
  rod(g, brass, 0.1, 1.04, 0.287, 0.35, 0.374, 0.022, 10, pi / 2);
  rod(g, iron, 0.1, 1.04, 0.305, 0.31, 0.31, 0.018, 10, pi / 2);
  for (let j = 0; j < 6; j++)
    rod(
      g,
      gold,
      0.1 + 0.24 * sin((j * pi) / 3),
      1.04 + 0.24 * cos((j * pi) / 3),
      0.325,
      0.027,
      0.036,
      0.024,
      4,
      pi / 2,
    );
  rod(g, gold, 0.1, 1.04, 0.35, 0.04, 0.112, 0.105, 7, pi / 2);
  let h = flag ? 4.85 : 2.96;
  rod(g, iron, -0.34, h / 2, 0.15, 0.018, 0.026, h, 4);
  rod(g, gold, -0.34, h, 0.15, 0, 0.076, 0.35, 4);
  if (flag) {
    let geo = new T.PlaneGeometry(1.55, 1.03, 10, 3),
      v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) {
      let u = v.getX(i) + 0.775;
      v.setXYZ(
        i,
        -u,
        v.getY(i) - u * 0.22 + sin(u * 5) * 0.08,
        sin(u * 4) * 0.17,
      );
    }
    geo.computeVertexNormals();
    put(g, geo, red, -0.34, 4.19, 0.15);
  }
  return bake(g);
}
const ranks = [[], []];
for (let j = 0; j < 7; j++)
  for (let k = 0; k < 2; k++) {
    let r = 9 + j * 6 + k * 1.02,
      N = Math.floor((r * tau) / 0.95);
    for (let i = 0; i < N; i++)
      ranks[+(k === 1 && i % 14 === 0)].push([
        r,
        (i + 0.5) / N - 0.5,
        j,
        rand(),
      ]);
  }
// Detailed armour is restricted to nearby ranks. Distant soldiers use the same gait and position.
function distant() {
  let v = [],
    colors = [];
  function band(h0, h1, r0, r1, c, n = 4, x = 0, z = 0) {
    let color = new T.Color(c);
    function push(a, y, r) {
      v.push(x + r * sin(a), y, z + r * cos(a));
      colors.push(color.r, color.g, color.b);
    }
    for (let i = 0; i < n; i++) {
      let a = (i * tau) / n,
        b = ((i + 1) * tau) / n;
      push(a, h0, r0);
      push(b, h0, r0);
      push(a, h1, r1);
      if (r1) {
        push(b, h0, r0);
        push(b, h1, r1);
        push(a, h1, r1);
      }
    }
  }
  band(0, 0.6, 0.18, 0.15, black);
  band(0.36, 1.43, 0.27, 0.298, iron);
  band(1.42, 1.66, 0.14, 0.173, black);
  band(1.65, 1.96, 0.217, 0, gold, 5);
  band(0.7, 1.35, 0.32, 0.27, brass, 5, 0.13, 0.201);
  band(1.35, 1.37, 0.27, 0, brass, 5, 0.13, 0.201);
  band(0, 2.88, 0.03, 0.02, black, 3, -0.345, 0.16);
  band(2.86, 3.11, 0.077, 0, gold, 3, -0.345, 0.16);
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array((v.length / 3) * 2), 2),
  );
  return g;
}
// Distant ranks share a compact, faceted silhouette. Keep full round shields close to the camera.
function farRank(flag = false) {
  const pos = [],
    col = [];
  function tri(c, ...p) {
    pos.push(...p);
    const color = new T.Color(c);
    for (let i = 0; i < 3; i++) col.push(color.r, color.g, color.b);
  }
  for (let s of [-1, 1]) {
    tri(iron, 0, 0.12, s * 0.19, -0.29, 1.43, 0, 0.29, 1.43, 0);
    tri(black, -0.24, 0, 0, 0.24, 0, 0, 0, 1.41, 0.19 * s);
    tri(
      s < 0 ? brass : 0x77411d,
      -0.29,
      1.43,
      0,
      0.29,
      1.43,
      0,
      0,
      1.02,
      0.31 * s,
    );
    tri(black, -0.15, 1.7, 0, 0.15, 1.7, 0, 0, 1.26, 0.12 * s);
    tri(gold, -0.2, 1.64, 0, 0.2, 1.64, 0, 0, 1.98, 0.12 * s);
    tri(iron, 0, 0, -0.18, 0, 0, 0.18, 0, 1.6, 0);
  }
  tri(black, -0.37, 0.35, 0, -0.315, 0.35, 0, -0.34, 3.03, 0);
  tri(gold, -0.41, 2.85, 0, -0.27, 2.85, 0, -0.34, 3.14, 0);
  if (flag) {
    tri(iron, -0.36, 1, 0.15, -0.318, 1, 0.15, -0.34, 4.96, 0.15);
    for (let i = 0; i < 6; i++) {
      let point = (j, h) => [
        -0.34 - j * 0.26,
        4.7 - j * 0.05 - h,
        0.15 + 0.13 * sin(j),
      ];
      tri(red, ...point(i, 0), ...point(i, 1), ...point(i + 1, 1));
      tri(red, ...point(i, 0), ...point(i + 1, 1), ...point(i + 1, 0));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const batches = [];
[ranks[0], ranks[1], ranks[0], ranks[0], ranks[1]].forEach((rows, f) => {
  let geo = f >= 3 ? farRank(f === 4) : f === 2 ? distant() : rank(f),
    mat =
      f >= 3
        ? new T.MeshBasicMaterial({ vertexColors: true })
        : f === 2
          ? new T.MeshLambertMaterial({ vertexColors: true })
          : paint.clone(),
    obj = new T.InstancedMesh(geo, mat, rows.length);
  mat.side = f === 1 || f >= 3 ? T.DoubleSide : T.FrontSide;
  geo.setAttribute(
    "row",
    new T.InstancedBufferAttribute(new Float32Array(rows.flat()), 4),
  );
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { travel, time });
    s.vertexShader =
      "attribute vec4 row; uniform float travel,time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 float radius=row.x;
 float gap=7.1*smoothstep(42.-radius,50.-radius,travel)*(1.-smoothstep(61.5-radius,63.8-radius,travel));
 float floorGap=sin(time*.37+row.z)*.19;
 if(gap<.001)floorGap+=0.;
 float a=row.y*(6.2831853-gap/radius)+3.14159265+floorGap/radius;
 vec2 dir=vec2(sin(a),cos(a));
 vec3 transformed=position;
 if(position.y>3.32 && position.x<-.35)transformed.z+=sin(position.x*5.+time*3.+row.w*8.)*(-position.x-.34)*.15;
 transformed.y*=.93+.14*row.w;
 transformed.xz=mat2(dir.y,-dir.x,dir.x,dir.y)*transformed.xz+dir*radius;
 transformed.y+=.025*sin(time*3.+row.w*60.);
 vec3 foot=vec3(dir.x*radius,1.,dir.y*radius);
 vec3 ray=normalize(vec3(0.,1.8,57.-travel)-cameraPosition);
 float along=dot(foot-cameraPosition,ray);
 if(along>0.&&along<length(cameraPosition-vec3(0.,1.8,57.-travel))&&travel>2.&&travel<55.){
 float lateral=length((foot-cameraPosition-ray*along).xz);
 transformed.y*=smoothstep(.6,2.25,lateral);
 }
 
 `,
      );
  };
  obj.frustumCulled = false;
  scene.add(obj);
  batches.push(obj);
});
const rowCenters = ranks[0].map(([r, b]) => [
  sin(b * tau + pi) * r,
  cos(b * tau + pi) * r,
]);
function updateRanks() {
  const angle = cam.rotation,
    dir = cam.getWorldDirection(V()),
    len = Math.hypot(dir.x, dir.z) || 1,
    viewX = dir.x / len,
    viewZ = dir.z / len,
    rightX = -viewZ,
    rightZ = viewX,
    slope = Math.tan((cam.fov * pi) / 360) * cam.aspect * 1.55;
  let a = batches[0],
    b = batches[2],
    far = batches[3];
  for (let g of batches) g.count = 0;
  for (let row of ranks[1]) {
    let phi = row[1] * tau + pi,
      dx = sin(phi) * row[0] - cam.position.x,
      dz = cos(phi) * row[0] - cam.position.z;
    let dst =
      batches[
        dx * dx + dz * dz + cam.position.y ** 2 < (software ? 13 : 24) ** 2
          ? 1
          : 4
      ];
    dst.geometry.attributes.row.setXYZW(
      dst.count++,
      row[0],
      row[1],
      row[2],
      row[3],
    );
  }
  batches[1].geometry.attributes.row.needsUpdate =
    batches[4].geometry.attributes.row.needsUpdate = true;
  for (let i = 0; i < rowCenters.length; i++) {
    let [x, z] = rowCenters[i],
      r = ranks[0][i];
    let dx = x - cam.position.x,
      dz = z - cam.position.z;
    let side = rightX * dx + rightZ * dz,
      along = viewX * dx + viewZ * dz;
    if (
      cam.position.y < 15 &&
      (along < -6 ||
        abs(side) > max(0, along) * slope + cam.position.y * 1.3 + 6)
    )
      continue;
    let close =
      dx * dx + dz * dz + cam.position.y ** 2 <
      (software ? 9 : narrow ? 14 : 17) ** 2;
    let dst = close
      ? a
      : dx * dx + dz * dz + cam.position.y ** 2 > (software ? 20 : 39) ** 2
        ? far
        : b;
    dst.geometry.attributes.row.setXYZW(dst.count++, r[0], r[1], r[2], r[3]);
  }
  a.geometry.attributes.row.needsUpdate =
    b.geometry.attributes.row.needsUpdate =
    far.geometry.attributes.row.needsUpdate =
      true;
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
  let horse = group(horseTeam, s * 0.78, 0, -3.26),
    body = group(horse);
  oldTeam.push(horse);
  orb(body, ivory, 0, 1.21, 0, 0.38, 0.45, 0.94, 16);
  orb(body, ivory, 0, 1.22, 0.6, 0.395, 0.47, 0.5);
  orb(body, ivory, 0, 1.26, -0.6, 0.39, 0.5, 0.47);
  orb(body, red, 0, 1.32, 0.1, 0.414, 0.43, 0.6);
  for (let z of [-0.33, 0.47])
    ring(body, gold, 0, 1.25, z, 0.426, 0.03).scale.y = 1.14;
  for (let i = 0; i < 9; i++)
    link(
      body,
      iron,
      [0, 1.49, 0.9],
      [0.085 * sin(i), 0.15 + i * 0.035, 1.36 + rand() * 0.25],
      0.1,
      0.014,
    );
  bake(body);
  let neck = group(horse, 0, 1.37, -0.64);
  necks.push(neck);
  link(neck, ivory, [0, 0, 0], [0, 0.88, -0.39], 0.36, 0.19, 14);
  for (let j = 0; j < 11; j++)
    link(
      neck,
      iron,
      [0, 0.94 - j * 0.074, -0.32 + j * 0.04],
      [0, 0.86 - j * 0.085, 0.03 + j * 0.055],
      0.09,
      0.013,
    );
  orb(neck, ivory, 0, 0.84, -0.48, 0.215, 0.27, 0.31);
  link(neck, ivory, [0, 0.89, -0.51], [0, 0.51, -0.97], 0.2, 0.141, 12);
  orb(neck, iron, 0, 0.51, -0.958, 0.152, 0.127, 0.145);
  link(neck, gold, [0, 0.63, -0.84], [0, 0.58, -0.9], 0.174, 0.17);
  for (let i of [-1, 1]) {
    link(
      neck,
      ivory,
      [i * 0.12, 1, -0.415],
      [i * 0.175, 1.32, -0.4],
      0.078,
      0.005,
    );
    orb(neck, black, i * 0.192, 0.858, -0.6, 0.045, 0.05, 0.046);
    link(neck, brass, [i * 0.19, 0.6, -0.86], [i * 0.19, 1.04, -0.45], 0.025);
    link(
      body,
      iron,
      [i * 0.17, 1.97, -0.83],
      [i * 0.14 - s * 0.58, 1.34, 2.28],
      0.018,
    );
    for (let j of [-1, 1]) {
      let leg = group(horse, i * 0.21, 1.21, j * 0.655),
        shin = group(leg, 0, -0.59, j * 0.084);
      let thigh = group(leg);
      link(thigh, ivory, [0, 0, 0], [0, -0.59, j * 0.084], 0.16, 0.074);
      bake(thigh);
      link(shin, ivory, [0, 0, 0], [0, -0.53, -j * 0.085], 0.076, 0.055);
      rod(shin, black, 0, -0.543, -j * 0.085, 0.074, 0.104, 0.128);
      rod(shin, brass, 0, -0.42, -j * 0.065, 0.078, 0.076, 0.075);
      bake(shin);
      hooves.push([leg, shin, i, j, s]);
    }
  }
  bake(neck);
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
    ivory,
    [s * 0.24, 0.11, s * 0.25],
    [s * 0.12, 0.88, 0],
    0.105,
    0.163,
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
link(torso, brass, [-0.23, 0.13, -0.25], [-0.19, 0.39, -0.17], 0.095, 0.113);
link(torso, brass, [0.23, 0.13, 0.25], [0.19, 0.39, 0.17], 0.095, 0.113);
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
rod(torso, skin, 0, 1.52, 0, 0.127, 0.14, 0.24);
orb(torso, skin, 0, 1.724, -0.029, 0.177, 0.236, 0.19, 16);
orb(torso, black, 0, 1.814, 0.018, 0.207, 0.219, 0.219);
for (let i = 0; i < 22; i++) {
  let a = -1.76 + i * 0.167;
  orb(
    torso,
    black,
    0.18 * sin(a),
    1.68 + rand() * 0.055,
    0.166 * cos(a) + 0.04,
    0.056,
    0.19 + rand() * 0.098,
    0.071,
    7,
  );
}
link(torso, skin, [0, 1.77, -0.19], [0, 1.684, -0.252], 0.031, 0.035);
link(torso, red, [-0.035, 1.61, -0.2], [0.035, 1.61, -0.2], 0.012);
rod(torso, gold, 0, 1.866, 0, 0.217, 0.222, 0.063, 20);
orb(torso, gold, 0, 1.874, -0.212, 0.056, 0.104, 0.027);
orb(torso, red, 0, 1.874, -0.24, 0.032, 0.055, 0.02);
for (let s of [-1, 1]) {
  orb(torso, black, 0.069 * s, 1.757, -0.207, 0.04, 0.014, 0.012);
  link(
    torso,
    black,
    [s * 0.025, 1.783, -0.218],
    [s * 0.133, 1.809, -0.179],
    0.014,
  );
  ring(torso, gold, s * 0.188, 1.615, -0.068, 0.064, 0.013);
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
  orb(hand, skin, 0, 0, 0, 0.075, 0.095, 0.08);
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
ring(torso, red, 0, 1.508, 0, 0.207, 0.075, pi / 2).scale.x = 1.34;
bake(torso);
let quiver = group(hero);
link(quiver, iron, [-0.13, 0.946, 0.22], [0.35, 1.56, 0.23], 0.131, 0.14);
for (let i = 0; i < 9; i++) {
  let d = rand() * 0.25;
  link(
    quiver,
    gold,
    [0.27, 1.45, 0.22],
    [0.46 + d, 1.75 + rand() * 0.18, 0.2 + rand() * 0.11],
    0.012,
  );
}
for (let j of [0.12, 0.55, 0.89, 1]) {
  let x = -0.13 + 0.48 * j,
    y = 0.946 + 0.614 * j;
  link(quiver, gold, [x, y, 0.23], [x + 0.024, y + 0.031, 0.23], 0.146);
}
bake(quiver);
function prop(name, holder, rx, ry, rz, x, y, z, size) {
  assets.push(
    loader.loadAsync(name + ".glb").then(({ scene: model }) => {
      const box = new T.Box3().setFromObject(model),
        c = box.getCenter(V()),
        s = size / box.getSize(V()).z;
      model.position.copy(c).multiplyScalar(-s);
      model.scale.setScalar(s);
      holder.clear();
      let mount = group(holder, x, y, z);
      mount.rotation.set(rx, ry, rz, "ZYX");
      mount.add(model);
    }),
  );
}
prop("bow", bow, -pi / 2, 0, 0, 0, 0, 0.12, 1.88);
prop("quiver", quiver, pi / 2, 0, -0.64, 0.17, 1.43, 0.27, 1.19);
assets.push(
  loader.loadAsync("horse.glb").then(({ scene: model, animations }) => {
    for (let side of [-1, 1]) {
      let mount = group(horseTeam, side * 0.8, -0.039, -3.01),
        h = clone(model);
      mount.rotation.y = pi;
      h.scale.setScalar(0.516);
      mount.add(h);
      h.traverse((n) => {
        if (n.isMesh) {
          n.frustumCulled = false;
          n.material.roughness = 0.66;
          n.material.metalness = 0.08;
          if (n.material.name === "Main") n.material.color.setHex(0xfff0da);
        }
      });
      let mixer = new T.AnimationMixer(h),
        acts = ["Idle", "Walk", "Gallop"].map((name) =>
          mixer.clipAction(animations.find((a) => a.name === name)).play(),
        );
      horses.push({ mixer, acts, side });
      for (let i of [-1, 1])
        link(
          mount,
          iron,
          [i * 0.29, 1.89, 1.39],
          [i * 0.17 + side * 0.45, 1.39, -2.06],
          0.014,
        );
    }
    oldTeam.forEach((o) => (o.visible = false));
  }),
);
let speed = 0;
function animateTeam(run, delta, dt) {
  speed = mix(
    speed,
    abs(delta) > 15 ? 0 : min(6, abs(delta) / max(dt, 0.001)),
    1 - Math.exp(-dt * 6),
  );
  let go = ease(speed / 0.62),
    gallop = ease((speed - 1.35) / 1.8);
  for (let { acts, mixer, side } of horses) {
    const [idle, walk, fast] = acts;
    idle.setEffectiveWeight(1 - go);
    walk.setEffectiveWeight(go * (1 - gallop));
    fast.setEffectiveWeight(go * gallop);
    for (let [act, cycle] of [
      [idle, t / 3.33],
      [walk, run / 2.08],
      [fast, run / 4.45],
    ])
      act.time = ((cycle + (side > 0 ? 0.18 : 0)) % 1) * act.getClip().duration;
    mixer.update(0);
  }
}
const scarf = new T.Mesh(
  new T.PlaneGeometry(1, 1, 38, 6),
  new T.MeshStandardMaterial({
    color: 0xe51903,
    side: T.DoubleSide,
    emissive: 0x410500,
  }),
);
hero.add(scarf);
scarf.frustumCulled = false;
let trim = document.createElement("canvas");
trim.width = trim.height = 256;
let brush = trim.getContext("2d");
brush.fillStyle = "#bc1103";
brush.fillRect(0, 0, 256, 256);
brush.fillStyle = "#ffd165";
for (let k of [5, 10, 245, 250]) brush.fillRect(0, k, 256, 2);
for (let i = 0; i < 256; i += 12)
  for (let j of [17, 239]) {
    brush.beginPath();
    brush.arc(i, j, 2.8, 0, tau);
    brush.fill();
  }
let fabric = new T.CanvasTexture(trim);
fabric.colorSpace = T.SRGBColorSpace;
scarf.material.color.set(0xffffff);
scarf.material.map = fabric;
function pose(t, lift) {
  bow.visible = quiver.visible = lift < 0.45;
  raised.visible = lift >= 0.45;
  const up = V(0, 1, 0);
  for (let [a, b, c, s] of arms) {
    let elbow = V(s * mix(0.5, 0.54, lift), 1.1 + lift * 0.73, -0.14),
      hand = V(s * 0.43, 1.28, -0.42).lerp(V(s * 0.55, 2.28, -0.12), lift);
    if (s > 0) hand.x -= 0.24 * (1 - lift);
    b.position.copy(elbow);
    c.position.copy(hand);
    for (let [bone, tip] of [
      [a, elbow],
      [b, hand],
    ]) {
      let d = tip.clone().sub(bone.position);
      bone.scale.y = d.length() / 0.345;
      bone.quaternion.setFromUnitVectors(up, d.normalize());
    }
  }
  raised.position.set(0, 2.31, -0.12);
  raised.rotation.x = 1.29;
  const a = scarf.geometry.attributes.position;
  for (let j = 0; j < a.count; j++) {
    let u = (j % 39) / 38,
      v = ((j / 39) | 0) / 6 - 0.5;
    a.setXYZ(
      j,
      -0.12 - u * 1.36 + u * 0.38 * sin(6 * u - 3 * t),
      1.54 -
        u * 0.53 +
        sin(10 * u - t * 4 + v) * u * 0.24 +
        v * (0.24 + u * 0.19),
      0.16 + u * 2.18 + 0.09 * sin(v * 6 + u * 10 - t * 5),
    );
  }
  a.needsUpdate = true;
  scarf.geometry.computeVertexNormals();
}
// Contact shadows, drifting dust and a pair of tracks in the sand.
const texCanvas = document.createElement("canvas");
texCanvas.width = texCanvas.height = 128;
let ctx = texCanvas.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
grad.addColorStop(0, "#fff");
grad.addColorStop(0.38, "#ffffffa0");
grad.addColorStop(1, "#ffffff00");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const soft = new T.CanvasTexture(texCanvas);
function shadow(g, x, z, w, d, opacity) {
  let a = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x100815,
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  a.rotation.x = -pi / 2;
  a.position.set(x, 0.016, z);
  g.add(a);
}
shadow(rig, 0, 0, 4.4, 3.7, 0.86);
for (let s of [-1, 1]) {
  shadow(horseTeam, s * 1.02, 0.02, 0.47, 1.07, 0.94);
  shadow(horseTeam, s * 1.02, 0.31, 0.62, 1.64, 0.68);
  shadow(horseTeam, 0.36 + s * 1.02, 0.61, 1.2, 2.02, 0.39);
}
for (let s of [-1, 1]) shadow(horseTeam, s * 0.78, -3.24, 2.3, 4.1, 0.92);
let motes = new T.BufferGeometry(),
  data = [];
for (let i = 0; i < (software ? 1200 : 3000); i++)
  data.push((rand() - 0.5) * 95, rand() ** 2 * 14, rand() * 86 - 22);
motes.setAttribute("position", new T.Float32BufferAttribute(data, 3));
let dust = new T.Points(
  motes,
  new T.PointsMaterial({
    color: 0xffc15c,
    size: 0.106,
    map: soft,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
scene.add(dust);
let clouds = [];
for (let i = 0; i < (software ? 13 : 30); i++) {
  let puff = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: 0xffb360,
      transparent: true,
      depthWrite: false,
      opacity: 0.1,
    }),
  );
  puff.scale.set(13 + rand() * 12, 2 + rand() * 4, 1);
  scene.add(puff);
  clouds.push([puff, rand() * 76 - 38, rand() * 67 - 16]);
}
// At altitude, the ground becomes an engraved page. It stays fixed in the world as the eye moves.
const pageCanvas = document.createElement("canvas");
pageCanvas.width = pageCanvas.height = 1536;
let ink = pageCanvas.getContext("2d");
ink.translate(768, 768);
ink.strokeStyle = "#ffda88";
ink.fillStyle = "#ffdc91";
for (let rad of [101, 108, 139, 688, 698, 733]) {
  ink.lineWidth = rad === 698 ? 3 : 1.4;
  ink.beginPath();
  ink.arc(0, 0, rad, 0, tau);
  ink.stroke();
}
for (let i = 0; i < 180; i++) {
  ink.rotate(tau / 180);
  ink.fillRect(0, 702, i % 5 ? 1 : 3, i % 5 ? 9 : 23);
  if (i % 10 === 0) {
    ink.beginPath();
    ink.moveTo(0, 136);
    ink.lineTo(8, 120);
    ink.lineTo(0, 111);
    ink.lineTo(-8, 120);
    ink.closePath();
    ink.stroke();
  }
}
ink.font = "bold 22px Georgia";
ink.textAlign = "center";
ink.fillText("DAY", 0, -17);
ink.font = "45px Georgia";
ink.fillText("XIII", 0, 37);
let stamp = new T.Mesh(
  new T.PlaneGeometry(110, 110),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(pageCanvas),
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
);
stamp.rotation.x = -pi / 2;
stamp.position.y = 0.02;
scene.add(stamp);
const trail = [];
for (let s of [-1, 1]) {
  let m = new T.Mesh(
    new T.PlaneGeometry(0.108, 1),
    new T.MeshBasicMaterial({
      color: 0x481e10,
      transparent: true,
      opacity: 0.55,
    }),
  );
  m.rotation.x = -pi / 2;
  m.position.x = s * 1.025;
  scene.add(m);
  trail.push(m);
}
let wake = [];
for (let i = 0; i < (software ? 14 : 36); i++) {
  let a = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: 0xffc47a,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );
  rig.add(a);
  wake.push(a);
}
let pages = [
  ["Kurukshetra  ·  Day XIII", "Abhimanyu", "Play the journey"],
  [
    "I    /    The wheel",
    "From the ridge, Drona’s army looked like a wheel. Then one of its spokes raised a spear.",
  ],
  [
    "II    /    The promise",
    "“My father taught me the way in,” Abhimanyu said. “If I’m cut off, I can’t find my way out.” His uncle Bhima answered, “I’ll follow. Listen for my wheels.”",
  ],
  [
    "III    /    The breach",
    "A shield lifted. A second turned. Abhimanyu had the width of a chariot and the length of a breath. “Now!”",
  ],
  [
    "IV    /    The sound behind him",
    "The first ring gave way. Then the second. He could still hear Bhima’s chariot, its left wheel knocking once with every turn.",
  ],
  [
    "V    /    The silence",
    "One turn of his own wheels. Two. Three. He waited for the answering knock.",
    "Look back",
  ],
  [
    "VI    /    The other side",
    "Shield met shield. On the far side, Jayadratha barred the way. Bhima was still trying to keep his word.",
  ],
  [
    "VII    /    The last stand",
    "His bow cut, his sword shattered, Abhimanyu reached into the dust. For the first time that day, the wheel was in his hands.",
  ],
  [
    "VIII    /    Dusk",
    "The wheel broke. Abhimanyu fought on with a mace until he fell. At dusk Arjuna returned to camp. For the first time, his son did not run out to meet him.",
    "Begin again",
  ],
];
let riding = false,
  rideMix = 0;
let p = 0,
  target = 0,
  yaw = 0,
  tilt = 0,
  drag,
  chapter = -1,
  last = performance.now(),
  t = 0,
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const dialog = $("dialog"),
  main = $("main");
let playing = false,
  loop = false,
  fastLook = false,
  prevRun = 0,
  focusYaw = 0,
  focusTilt = 0;
function play(on) {
  playing = on;
  if (!on) fastLook = false;
  document.body.classList.toggle("playing", on);
  $("#play").innerText = on ? "Ⅱ  Pause" : "▶  Play";
  $("#play").setAttribute("aria-pressed", on);
}
function toggle() {
  if (!playing && p >= 7.99 && !loop) {
    p = target = 0;
    display(0);
  }
  play(!playing);
}
$("#play").onclick = toggle;
$("#loop").onclick = () => {
  loop = !loop;
  $("#loop").setAttribute("aria-pressed", loop);
  if (loop && !playing) play(true);
  if (!loop && p > 8) {
    p = target = 8;
    play(false);
  }
};
function seek(v) {
  target = Math.max(0, Math.min(8, v));
}
function jump(v) {
  play(false);
  focusYaw = focusTilt = 0;
  seek(v);
}
function setRide(on) {
  riding = on;
  focusYaw = focusTilt = 0;
  $("#ride").setAttribute("aria-pressed", on);
  $("#ride").textContent = on ? "Wide view" : "Ride along";
}
$("#ride").onclick = () => setRide(!riding);
function step(d) {
  jump(d > 0 ? Math.floor(target + 0.01) + 1 : Math.ceil(target - 0.01) - 1);
}
$("#spokes").innerHTML = Array.from(
  { length: 16 },
  (_, i) =>
    '<path transform="rotate(' + 22.5 * i + ')" d="M0 4V14M-2 17L0 23L2 17"/>',
).join("");
pages.forEach(([title, copy], i) => {
  for (let container of [$("nav"), $("section")]) {
    let b = document.createElement("button");
    b.ariaLabel = i ? title : copy;
    if (container.tagName === "SECTION") b.innerText = i ? title : copy;
    b.onclick = () => {
      dialog.close();
      jump(i);
    };
    container.append(b);
  }
});
function display(n) {
  if (chapter === n) return;
  chapter = n;
  $("#ride").hidden = n < 2 || n > 5;
  if ((n < 2 || n > 5) && riding) setRide(false);
  let [title, copy, action] = pages[n];
  document.body.classList.toggle("cover", !n);
  main.innerHTML =
    "<small>" +
    title +
    "</small>" +
    (n
      ? "<p>" + copy + "</p>"
      : "<h1>Abhimanyu</h1><em>Inside the Chakravyuha</em>") +
    (action ? "<button id=act>" + action + "<b>→</b></button>" : "") +
    (!n
      ? "<aside>Pinch or scroll to zoom &nbsp; · &nbsp; Drag to orbit</aside>"
      : n === 6
        ? "<aside>Drag to explore the ranks</aside>"
        : "");
  if (action)
    $("#act").onclick = () => {
      if (n === 0) toggle();
      else if (n === 8) {
        p = target = 0;
        focusYaw = focusTilt = 0;
        play(true);
      } else if (playing) fastLook = true;
      else jump(6);
    };
  for (let el of [$("nav"), $("section")])
    Array.from(el.children).forEach((a, i) =>
      a.setAttribute("aria-current", i === n),
    );

  if (!reduced)
    main.animate(
      [
        { opacity: 0, transform: "translateY(9px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 440 },
    );
}
$("#menu").onclick = () => dialog.showModal();
$("#close").onclick = () => dialog.close();
$("#home").onclick = () => jump(0);
$("#clean").onclick = () => {
  $("#clean").ariaLabel = document.body.classList.toggle("hidden")
    ? "Show text"
    : "Hide text";
};
addEventListener("keydown", (e) => {
  if (dialog.open || e.ctrlKey || e.altKey) return;
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    toggle();
  }
  if (e.key === "Home") jump(0);
  if (e.key === "End") jump(8);
  if (e.key === "Escape") document.body.classList.remove("hidden");
  if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) step(1);
  if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) step(-1);
});
let cv = render.domElement,
  fingers = new Map(),
  multi = false;
function takeOver() {
  if (playing) {
    target = min(p, 8);
    play(false);
  }
}
addEventListener(
  "wheel",
  (e) => {
    if (dialog.open) return;
    e.preventDefault();
    takeOver();
    const amt = e.ctrlKey
      ? -e.deltaY * 0.013
      : (e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 360 : 1)) /
        600;
    seek(target + Math.max(-0.36, min(0.36, amt)));
  },
  { passive: false },
);
function begin() {
  let [a, b] = fingers.values();
  drag = !a
    ? null
    : b
      ? { start: target, dist: max(8, Math.hypot(a.x - b.x, a.y - b.y)) }
      : { ...a, start: target, yaw: focusYaw, tilt: focusTilt };
}
cv.onpointerdown = (e) => {
  multi = fingers.size > 0;
  cv.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  begin();
};
cv.onpointermove = (e) => {
  if (!fingers.has(e.pointerId) || !drag) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size >= 2) {
    let [a, b] = fingers.values();
    takeOver();
    seek(
      drag.start +
        Math.log(max(8, Math.hypot(a.x - b.x, a.y - b.y)) / drag.dist) * 1.42,
    );
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.mode && Math.hypot(dx, dy) > 5)
    drag.mode = abs(dy) > abs(dx) ? "travel" : "orbit";
  if (drag.mode === "travel") {
    takeOver();
    seek(drag.start - dy / max(210, innerHeight * 0.46));
  }
  if (drag.mode === "orbit") {
    focusYaw = drag.yaw - (dx * 5) / innerWidth;
    focusTilt = max(-0.26, min(0.65, drag.tilt + dy / innerHeight));
  }
};
cv.onpointercancel = cv.onpointerup = (e) => {
  if (
    e.type === "pointerup" &&
    drag &&
    !drag.mode &&
    !multi &&
    fingers.size === 1
  )
    toggle();
  fingers.delete(e.pointerId);
  begin();
};
let audio,
  active = false,
  wind,
  beat = -1;
function hit(level, hz) {
  let o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.frequency.setValueAtTime(hz, now);
  o.frequency.exponentialRampToValueAtTime(hz * 0.32, now + 0.12);
  g.gain.setValueAtTime(level, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(now + 0.26);
}
$("#sound").onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    let b = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
    let s = audio.createBufferSource(),
      g = audio.createGain();
    wind = audio.createBiquadFilter();
    wind.frequency.value = 220;
    g.gain.value = 0.31;
    s.buffer = b;
    s.loop = true;
    s.connect(wind).connect(g).connect(audio.destination);
    s.start();
  }
  active = !active;
  if (active) {
    audio.resume();
    hit(0.22, 120);
  } else audio.suspend();
  $("#sound").setAttribute("aria-pressed", active);
  $("#sound span").textContent = active ? "Sound on" : "Sound off";
};
document.onvisibilitychange = () => {
  if (active) document.hidden ? audio.suspend() : audio.resume();
};
// Camera keys are relative to the axle. Unwrapped azimuth keeps the reverse journey exact.
let shots = [
  [57, 6.1, 0.49, 0.015, 56.8, 1.7, 4],
  [57, 82, 0, 1.12, 0, 0, 1],
  [57, 7.35, 0.99, 0.1, 55.9, 1.56, 0.05],
  [50, 7.8, 0.28, 0.27, 49, 1.5, 1.3],
  [33, 6.25, 0, 0.085, 32.4, 1.68, 1.1],
  [18.5, 6.6, -0.09, 0.16, 16.8, 1.64, 1],
  [13.5, 10.4, -pi, 0.56, 16.7, 1.35, 2],
  [0, 5.8, -pi - 0.53, 0.045, 0, 1.26, 0.65],
  [0, 7.8, -pi * 2 + 0.12, 0.06, 0, 0.56, 0.95],
];
// The sound of the following wheel leaves a brief, fading impression in the sand.
let echoes = [];
for (let i = 0; i < 5; i++) {
  let arc = new T.Mesh(
    new T.RingGeometry(0.96, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xffdf72,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  arc.rotation.x = -pi / 2;
  arc.position.set(1.025, 0.045, 57 - i * 4.78);
  scene.add(arc);
  echoes.push(arc);
}
const wreck = group();
wheel(wreck, 1.05);
wreck.rotation.set(0.15, -0.55, -0.14);
wreck.position.set(0, 0.64, 0);
const projections = [],
  floorPlane = new T.Plane(V(0, 1, 0), -0.027),
  sunVector = new T.Vector4(-0.37, 0.62, -1, 0);
for (let parent of [cart, ...wheels, torso, raised, wreck]) {
  parent.traverse((mesh) => {
    if (!mesh.isMesh) return;
    let cast = new ShadowMesh(mesh);
    cast.material.opacity = 0.46;
    cast.material.color.setHex(0x210e12);
    cast.material.side = T.DoubleSide;
    scene.add(cast);
    projections.push([cast, parent]);
  });
}
const g1 = new T.Color(0xe79347),
  g2 = new T.Color(0x9b4630);
// Shape-preserving cubic interpolation keeps the chariot moving through passage boundaries.
function sample(i, u, j) {
  let a = shots[i][j],
    b = shots[i + 1][j],
    s = b - a;
  function tangent(d, e) {
    return d * e <= 0 ? 0 : (2 * d * e) / (d + e);
  }
  let left = i ? tangent(a - shots[i - 1][j], s) : 0;
  let right = i < 7 ? tangent(s, shots[i + 2][j] - b) : 0;
  return mix(a, b, ease(u)) + u * (1 - u) * ((1 - u) * left - u * right);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) {
    last = now;
    return;
  }
  let dt = min(0.22, max(0.0001, (now - last) / 1000));
  last = now;
  if (!dialog.open) {
    if (!reduced) t += dt;
    if (playing) {
      let rate =
        mix(0.145, 0.103, ease((p - 1.25) / 0.8)) - 0.013 * ease(p - 7);
      if (p >= 6) fastLook = false;
      else if (fastLook) rate = 0.85;
      if (p > 8) rate = 0.24;
      p += rate * dt;
      target = p;
      if (p >= 8 && !loop) {
        p = target = 8;
        play(false);
      }
      if (p >= 9) {
        p = target = 0;
        focusYaw = focusTilt = yaw = tilt = 0;
      }
    } else {
      p +=
        Math.sign(target - p) *
        min(
          abs(target - p) * (1 - Math.exp(-dt * (drag ? 15 : 8.5))),
          dt * (reduced ? 5 : 1.9 + abs(target - p)),
        );
      if (abs(target - p) < 0.0001) p = target;
    }
    yaw = mix(yaw, focusYaw, 1 - Math.exp(-dt * 16));
    tilt = mix(tilt, focusTilt, 1 - Math.exp(-dt * 16));
  }
  const pos = min(8, p),
    ix = min(7, Math.floor(pos)),
    u = pos - ix,
    k = ease(u),
    read = (i) => sample(ix, u, i);
  display(Math.round(pos));
  $("#line").style.transform = "scaleX(" + pos / 8 + ")";
  if (sync) {
    const state = gl.clientWaitSync(sync, 0, 0);
    if (state === gl.TIMEOUT_EXPIRED) {
      skipped++;
      return;
    }
    gl.deleteSync(sync);
    sync = null;
  }
  if (
    !drag &&
    !playing &&
    target === p &&
    rideMix === Number(riding) &&
    now - lastDraw < (reduced ? 180 : 32) &&
    chapter !== -1
  )
    return;
  const elapsed = now - lastDraw;
  lastDraw = now;
  if (elapsed > 43) slow++;
  else slow = max(0, slow - 1);
  if (slow > 10 && scale > 0.61) {
    scale *= 0.84;
    slow = 0;
    resize();
  }
  let z = read(0),
    r = read(1),
    a = read(2) + yaw,
    b = min(1.48, max(0.035, read(3) + tilt)),
    focus = V(0, read(5), read(4));
  if (p > 8.5) z = 57;
  let lift = ease((p - 6.64) / 0.23),
    end = p > 8.5 ? 0 : ease((p - 7.35) / 0.65);
  if (narrow) r *= mix(1.33, 1.16, ease(p - 1));

  cam.fov = (narrow ? 61 : 48) - 5 * (1 - ease(p));
  cam.position
    .set(sin(a) * r * cos(b), r * sin(b), cos(a) * r * cos(b))
    .add(focus);
  rideMix = mix(rideMix, riding ? 1 : 0, reduced ? 1 : 1 - Math.exp(-dt * 8));
  if (rideMix < 0.001) rideMix = 0;
  if (rideMix > 0.999) rideMix = 1;
  if (rideMix > 0) {
    let eye = V(0.01, 2.49 + 0.035 * sin((57 - z) * 3.7), z - 0.67);
    let look = V(-sin(yaw) * 7, 1.65 - tilt * 5, z - 0.67 - cos(yaw) * 7);
    cam.position.lerp(eye, rideMix);
    focus.lerp(look, rideMix);
  }
  // Dive into the last wheel and pull back from the axle of the opening chariot.
  let exit = p > 8 ? ease((p - 8) * 2) : 0,
    entry = p > 8.5 ? ease((p - 8.5) * 2) : 0;
  if (p > 8) {
    if (p <= 8.5) {
      focus.lerp(V(0, 0.64, 0), exit);
      cam.position.lerp(V(-0.12, 0.66, 0.19), exit);
    } else {
      let open = V(0, 1.7, 56.8),
        ar = 6.1 * (narrow ? 1.33 : 1);
      focus.set(1.025, 0.81, 57).lerp(open, entry);
      cam.position
        .set(1.29, 0.81, 57)
        .lerp(
          open.clone().add(V(sin(0.49) * ar, 0.035 * ar, cos(0.49) * ar)),
          entry,
        );
      cam.fov -= entry * 5;
    }
  }
  cam.lookAt(focus);
  let offset = 1 - ease(p) + entry;
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    -innerWidth * (narrow ? 0 : 0.192 * offset),
    innerHeight * (narrow ? 0.156 : 0.066) * (1 - exit + entry),
    innerWidth,
    innerHeight,
  );
  sky.position.copy(cam.position);
  scene.fog.density = mix(0.0049, 0.031, ease(p - 1));
  scene.fog.color.copy(g1).lerp(g2, end);
  light.intensity = 4.7 - end * 3;
  fill.intensity = 1.36 - end * 0.8;
  rig.position.z = z;
  travel.value = 57 - z;
  time.value = t;
  sunset.value = end;
  let run = 57 - z;
  if (active) {
    wind.frequency.setTargetAtTime(
      140 + sin(t) * 45 + max(0, 1 - abs(p - 3.7)) * 550,
      audio.currentTime,
      0.08,
    );
    let n = Math.floor(run * 1.66);
    if (n !== beat && p > 2 && p < 6.75) {
      hit(0.09, 115);
      if (Math.floor(n / 8) !== Math.floor(beat / 8) && p < 4.18)
        hit(0.21, 225);
    }
    beat = n;
  }
  for (let [i, arc] of echoes.entries()) {
    let age = (run - i * 4.78) / 5;
    arc.visible = age > 0 && age < 1;
    arc.scale.setScalar(0.25 + 2 * age);
    arc.material.opacity = 0.86 * (1 - age);
  }
  let gone = p > 6.735 && p <= 8.5;
  for (let o of [cart, horseTeam, ...wheels]) o.visible = !gone;
  hero.position.y = 0.9 * (p > 8.5 ? 1 : 1 - lift);
  hero.visible = (p < 7.57 || p > 8.5) && rideMix < 0.58;
  wreck.visible = p >= 7.57 && p <= 8.5;
  for (let w of wheels) w.rotation.z = (-Math.sign(w.position.x) * run) / 0.76;
  animateTeam(run, run - prevRun, min(0.24, elapsed * 0.001));
  prevRun = run;
  if (!horses.length)
    for (let [leg, shin, i, j, s] of hooves) {
      let phase = run * 1.86 + i * 1.56 + j * 0.71 + s;
      leg.rotation.x = 0.52 * sin(phase) * ease(run);
      shin.rotation.x = -0.75 * max(0, cos(phase)) * ease(run);
    }
  for (let [i, n] of necks.entries())
    n.rotation.x = 0.062 * sin(t * 1.7 + i) + 0.06 * sin(run * 2 + i);
  pose(t, p > 8.5 ? 0 : lift);
  dust.position.set(sin(t * 0.32) * 2, 0.3 * sin(t * 0.6), 0);
  for (let [m, x, h] of clouds) {
    m.position.set(x + 5 * sin(t * 0.19 + h), 1, h);
  }
  stamp.material.opacity = 0.84 * ease((r - 18) / 45);
  stamp.visible = stamp.material.opacity > 0.01;
  for (let m of trail) {
    m.position.z = (z + 57) / 2;
    m.scale.y = max(0.01, run);
  }
  for (let [i, m] of wake.entries()) {
    let f = (i / wake.length + run * 0.16) % 1;
    m.position.set((i % 2 ? 1 : -1) * (0.91 + f * 1.25), f * 0.8, f * 5 - 0.45);
    m.scale.setScalar(0.5 + f * 2.6);
    m.material.opacity = (1 - f) * 0.27 * ease(run) * (gone ? 0 : 1);
  }
  let flash = max(0, 1 - abs(p - 6.735) * 5.2, 1 - abs(p - 7.57) * 5.2);
  cv.style.opacity =
    1 - 0.42 * flash * flash - 0.95 * ease(1 - abs(p - 8.5) * 10);
  main.style.opacity = 1 - ease((p - 8) / 0.23);

  rig.updateMatrixWorld(true);
  wreck.updateMatrixWorld(true);
  sunVector.y = 0.62 - 0.28 * end;
  for (let [cast, parent] of projections) {
    cast.visible =
      parent.visible &&
      ((parent !== torso && parent !== raised) || hero.visible) &&
      r < 35;
    if (cast.visible) cast.update(floorPlane, sunVector);
  }
  updateRanks();
  render.render(scene, cam);
  sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  if ($("#load")) $("#load").remove();
}
Promise.allSettled(assets).then((results) => {
  for (let r of results)
    if (r.status === "rejected")
      console.warn("Using fallback geometry", r.reason);
  last = performance.now();
  requestAnimationFrame(frame);
});
