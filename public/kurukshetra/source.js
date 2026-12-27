import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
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
async function start() {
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
      /swiftshader|llvmpipe/i.test(
        gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),
      );
  let lastDraw = -1000,
    sync = null,
    skipped = 0,
    slow = 0;
  let narrow = false,
    scale = software ? 0.84 : 1;
  function resize() {
    narrow = innerWidth <= innerHeight;
    cam.aspect = innerWidth / innerHeight;
    cam.fov = narrow ? 61 : 48;
    cam.updateProjectionMatrix();
    render.setPixelRatio(
      min(devicePixelRatio, 2, Math.sqrt(1550000 / innerWidth / innerHeight)) *
        scale,
    );
    render.setSize(innerWidth, innerHeight);
  }
  // Use scene depth to keep the subject sharp during the close passes.
  const screen = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const targetDepth = new T.DepthTexture(1, 1, T.UnsignedInt248Type);
  targetDepth.format = T.DepthStencilFormat;
  const film = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: targetDepth,
    stencilBuffer: true,
  });
  const lens = { value: 1 },
    pixel = { value: new T.Vector2() };
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: {
          raw: { value: film.texture },
          depth: { value: targetDepth },
          lens,
          pixel,
        },
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 v;uniform sampler2D raw,depth;uniform float lens;uniform vec2 pixel;
 void main(){
 float z=.065/(1.-texture2D(depth,v).r*(1.-.065/520.));
 float nearShot=1.-smoothstep(1.9,6.5,lens);
 float coc=smoothstep(.12,.81,abs(z-lens)/max(z,.01))*nearShot;
 vec3 c=texture2D(raw,v).rgb;
 if(coc>.025){
 vec2 dir=vec2(1.,0.);
 for(int i=0;i<15;i++){
 dir=mat2(-.737,.675,-.675,-.737)*dir;
 vec2 offset=dir*sqrt(float(i)+1.)*pixel*(1.8*coc);
 c+=texture2D(raw,v+offset).rgb;
 }c*=.0625;
 }
 float lum=dot(c,vec3(.25,.67,.08));
 c=mix(vec3(lum),c,.90);
 c=pow(max(c,vec3(0.)),vec3(1.13,1.13,1.11))*1.11;
 c+=vec3(.003,.013,.021)*(1.-smoothstep(.015,.16,lum));
 c*=1.-.45*dot(v-.5,v-.5);
 vec3 outCol=linearToOutputTexel(vec4(c,1.)).rgb;
 gl_FragColor=vec4(outCol+(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.014,1.);
 }`,
      }),
    ),
  );
  function shoot() {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    if (film.width !== w || film.height !== h) {
      film.setSize(w, h);
      pixel.value.set(1 / w, 1 / h);
    }
    render.setRenderTarget(film);
    render.render(scene, cam);
    render.setRenderTarget(null);
    render.render(screen, flat);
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
  const pano = new T.TextureLoader().load("sky.webp");
  pano.wrapS = T.RepeatWrapping;
  const sky = new T.Mesh(
    new T.SphereGeometry(390, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time, sunset, pano: { value: pano } },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;uniform float time,sunset;uniform sampler2D pano;
 ${noise}
 void main(){
 vec3 d=normalize(v);float y=max(0.,d.y);
 vec3 s=normalize(vec3(-1.05,.447-.058*sunset,1.));float r=distance(d,s);
 vec2 uv=vec2(atan(d.x,-d.z)/6.283185+.666,.5107+(asin(d.y)-.15+.055*sunset)*.31831);
 vec3 sampleCol=texture2D(pano,uv).rgb;
 float l=smoothstep(.23,.96,dot(sampleCol,vec3(.28,.58,.14)));
 vec3 horizon=mix(vec3(.96,.54,.27),vec3(.84,.255,.14),sunset);
 vec3 col=mix(vec3(.043,.10,.145),vec3(.25,.29,.33),smoothstep(.03,.52,l));
 col=mix(col,horizon,smoothstep(.47,.85,l));col=mix(col,vec3(1.,.90,.69),smoothstep(.84,1.,l));
 col*=mix(1.,.67,sunset);col+=exp(-r*3.5)*vec3(.72,.38,.095);
 col+=vec3(.47,.48,.32)*exp(-r*11.);
 col=mix(col,vec3(1.,1.,.87),1.-smoothstep(.112,.118,r));
 for(int i=0;i<3;i++){
 float f=float(i);float m=fb(d.xz*vec2(12.,14.)+f*37.)*(.108-.022*f)-.025;
 col=mix(col,mix(horizon,vec3(.17,.10,.095),.16+.155*f),1.-smoothstep(m,m+.004,d.y));}
 col=mix(col,horizon,.8*(1.-smoothstep(-.02,.066,d.y)));
 gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2))+(hash(gl_FragCoord.xy)-.5)*.003,1.);}`,
    }),
  );
  scene.add(sky);
  scene.fog = new T.FogExp2(0xd69a66, 0.014);
  const light = new T.DirectionalLight(0xffd999, 4.7),
    fill = new T.HemisphereLight(0xb6dafe, 0x804336, 1.36),
    rim = new T.DirectionalLight(0xff922f, 1.05);
  light.position.set(7, 7, -9);
  rim.position.set(-5, 3, 8);
  scene.add(light, fill, rim);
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
  const wear = mapFile("wear.webp").value,
    hammer = mapFile("hammer.webp").value,
    grain = mapFile("grain.webp").value;
  const worked = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.62,
    roughness: 0.88,
    roughnessMap: wear,
    normalMap: hammer,
    normalScale: new T.Vector2(0.3, 0.3),
    side: T.DoubleSide,
  });

  const reflect = new T.TextureLoader().load("sky.webp");
  reflect.colorSpace = T.SRGBColorSpace;
  reflect.mapping = T.EquirectangularReflectionMapping;
  worked.onBeforeCompile = (shader) => {
    shader.uniforms.patina = { value: wear };
    shader.vertexShader =
      "varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalP=position;",
      );
    shader.fragmentShader =
      "uniform sampler2D patina;varying vec3 localP;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 float pat=texture2D(patina,(localP.xy+localP.z*vec2(.59,.73))*7.).g;
 diffuseColor.rgb*=.43+.96*pat;`,
      );
  };
  worked.envMap = reflect;
  worked.envMapIntensity = 1.65;
  const hide = new T.MeshStandardMaterial({
    color: 0x26181a,
    roughness: 0.62,
    normalMap: grain,
    normalScale: new T.Vector2(0.46, 0.46),
  });

  function put(
    parent,
    geo,
    color,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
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
    return put(
      g,
      new T.CylinderGeometry(top, bot, h, n),
      c,
      x,
      y,
      z,
      rx,
      0,
      rz,
    );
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
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    assets = [];
  function mapFile(url) {
    const tex = new T.TextureLoader().load(url);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    return { value: tex };
  }
  // A nonuniform grid puts the highest vertex density in the rutted path.
  function elevation(x, z) {
    let r = Math.hypot(x, z),
      bank = ease((abs(x) - 1.4) / 2.8);
    let road =
      0.039 * sin(z * 1.27 + x * 0.56) +
      0.029 * sin(z * 0.49 + x * 0.73) +
      0.009 * sin(z * 3.2 + x);
    let mud =
      0.046 * sin(x * 1.68 + z * 0.42) * cos(z * 1.73) +
      0.095 * sin(0.4 * x + 0.5 * z) * sin(0.6 * x - z * 0.21);
    return (
      road +
      bank * mud +
      ease(
        (r - 50 - 19 * ease((z - 47) / 7) * (1 - ease((abs(x) - 11) / 5))) / 29,
      ) *
        (2.4 +
          1.15 * sin(x * 0.14 + z * 0.18) +
          1.24 * sin(z * 0.21 - x * 0.25) +
          1.63 * cos(x * 0.07 + z * 0.3) +
          0.39 * sin(x * 0.63 - z * 0.37)) +
      ease((r - 78) / 48) *
        (3.6 +
          2.5 * sin(z * 0.063 + x * 0.11) +
          3.3 * cos(x * 0.085 - z * 0.17))
    );
  }
  const hills = new T.PlaneGeometry(2, 2, 160, 172);
  let field = hills.attributes.position;
  for (let j = 0; j < field.count; j++) {
    const spread = (u, b) =>
      Math.sign(u) * (b * abs(u) + 60 * u * u + 200 * abs(u) ** 11);
    let x = spread(field.getX(j), 17),
      z = spread(-field.getY(j), 56);
    field.setXYZ(j, x, -z, elevation(x, z));
  }
  field.needsUpdate = true;
  hills.computeVertexNormals();
  let ground = new T.Mesh(
    hills,
    new T.ShaderMaterial({
      uniforms: {
        sunset,
        travel,
        clay: mapFile("clay.webp"),
        cracks: mapFile("cracks.webp"),
        soil: mapFile("sand.webp"),
        relief: mapFile("relief.webp"),
      },
      vertexShader: `varying vec3 wp;varying vec3 terrainNormal;void main(){terrainNormal=mat3(modelMatrix)*normal;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `
 varying vec3 wp,terrainNormal;uniform float sunset,travel;uniform sampler2D soil,relief,clay,cracks;${noise}
 void main(){
 vec2 p=wp.xz;float r=length(p);float d=length(cameraPosition-wp);
 vec2 uv=p*.278,uv2=mat2(.81,.586,-.586,.81)*p*.128;
 float q=fb(p*.235);float patches=smoothstep(.29,.665,q+.08*noise(p*.7));
 vec3 grain=mix(texture2D(soil,uv).rgb,texture2D(clay,uv2).rgb,patches);
 vec3 normal=normalize(mix(texture2D(relief,uv).rgb,texture2D(cracks,uv2).rgb,patches)*2.-1.);
 float light=clamp(dot(normal,normalize(vec3(-.45,.77,.45))),-.6,1.);
 vec3 c=grain*vec3(1.07,.82,.62)*(.67+.69*light)*(.75+.54*q);
 c*=.78+.66*dot(normalize(terrainNormal),normalize(vec3(-.31,.46,-1.)));
 float z=57.-travel;
 float track=abs(abs(p.x+.021*sin(p.y*2.7))-1.025);
 float passage=smoothstep(z-.14,z+.13,p.y)*(1.-smoothstep(57.,57.5,p.y));
 float rut=1.-smoothstep(.044,.104,track);
 c*=1.-passage*rut*(.55+.23*noise(uv*44.));
 c+=vec3(.135,.083,.052)*passage*(1.-smoothstep(.014,.048,abs(track-.105)));
 vec2 hoof=vec2(abs(abs(p.x)-.8)-.206,mod(p.y+step(.8,abs(p.x))*.56+step(0.,p.x)*.27,1.12)-.56);
 c*=1.-.45*(1.-smoothstep(.057,.103,length(hoof*vec2(1.14,.7))))*smoothstep(z-3.1,z-2.6,p.y)*(1.-smoothstep(54.,55.,p.y));
 vec2 q1=p+vec2(.63,-1.16);
 float R=length(q1);
 float lane=7.1*smoothstep(42.-R,50.-R,travel)*(1.-smoothstep(61.5-R,63.8-R,travel));
 float row=abs(mod(R-.51,6.)-3.);
 float mask=(1.-smoothstep(.9,2.5,row))*smoothstep(7.,9.,R)*(1.-smoothstep(47.,48.,R))*smoothstep(lane*.4,lane*.56+.6,abs(q1.x)+step(q1.y,0.)*9.);
 c*=1.-mask*.52;
 vec2 under=vec2(abs(p.x),p.y-z);
 float tire=length((under-vec2(1.025,0.))*vec2(3.9,1.6));
 float shade=.75*exp(-tire*tire)+.54*exp(-dot(under,under)*.68);
 vec2 team=(under-vec2(.8,-3.1))*vec2(1.9,.74);
 shade+=.78*exp(-dot(team,team));
 c*=1.-min(.86,shade)*(1.-smoothstep(55.8,57.,travel));
 float gleam=pow(max(0.,dot(normalize(wp-cameraPosition),normalize(vec3(-.24,-.25,-1.)))),15.);
 c+=gleam*vec3(.68,.396,.173)*q*(.37+.76*grain.r);
 vec3 fog=mix(vec3(.94,.645,.345),vec3(.62,.26,.15),sunset);
 c=mix(c*(1.-sunset*.52),fog,1.-exp(-.000105*d*d*(1.-.984*smoothstep(20.,110.,cameraPosition.y))));gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);}`,
    }),
  );
  ground.rotation.x = -pi / 2;
  scene.add(ground);
  // Loose gravel, trampled grass and abandoned weapons are true world geometry.
  function scatter(geo, count, site, palette, roughness = 0.94) {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        roughness,
        flatShading: true,
        side: T.DoubleSide,
      }),
      count,
    );
    let o = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, z, w, h, d, dy = 0, tilt = 0] = site(i);
      o.position.set(x, elevation(x, z) + dy, z);
      o.scale.set(w, h, d);
      o.rotation.set(tilt, rand() * tau, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(
        i,
        new T.Color(palette[Math.floor(rand() * palette.length)]),
      );
    }
    scene.add(mesh);
    return mesh;
  }
  const stoneColors = [
    0x8c654d, 0x86644c, 0xb3835f, 0x58443a, 0x573327, 0x967459,
  ];
  const rockGeo = new T.IcosahedronGeometry(1, 0);
  scatter(
    rockGeo,
    2400,
    (i) => {
      let x = (rand() - 0.5) * (i < 1400 ? 10 : 80),
        z = rand() * 70 - 7,
        s = 0.014 + rand() ** 3 * (abs(x) < 1.6 ? 0.028 : 0.105);
      return [x, z, s * 1.4, s * 0.58, s, -s * 0.055];
    },
    stoneColors,
  );
  scatter(
    rockGeo,
    570,
    (i) => {
      let a = rand() * tau,
        r = 51 + rand() * 27,
        x = r * sin(a),
        z = r * cos(a),
        s = 0.15 + rand() ** 3 * 1.82;
      if (z > 45 && abs(x) < 14) x += x < 0 ? -14 : 14;
      return [x, z, s * 1.6, s * (0.5 + rand() * 0.33), s, -s * 0.16];
    },
    stoneColors,
  );
  let tuft = new T.BufferGeometry(),
    leaves = [];
  for (let i = 0; i < 12; i++) {
    let x = rand() - 0.5,
      z = rand() - 0.5;
    leaves.push(
      x - 0.055,
      0,
      z,
      x + 0.055,
      0,
      z + 0.058,
      x * 1.64 + 0.42,
      0.42 + rand() * 0.93,
      z * 1.7,
    );
  }
  tuft.setAttribute("position", new T.Float32BufferAttribute(leaves, 3));
  tuft.computeVertexNormals();
  scatter(
    tuft,
    900,
    (i) => {
      let x =
          (rand() < 0.5 ? -1 : 1) *
          (2.6 + rand() ** 1.5 * (i < 380 ? 3.8 : 45)),
        z = rand() * 76 - 10,
        w = 0.12 + rand() * 0.29;
      return [x, z, w, w * (0.64 + rand() * 0.6), w, -0.067];
    },
    [0x8a5b27, 0x9e763e, 0xc69353, 0x6d4e33],
  );
  let debris = group();
  for (let j = 0; j < 100; j++) {
    let x = (rand() < 0.5 ? -1 : 1) * (1.8 + rand() * 11),
      z = rand() * 71 - 7,
      y = elevation(x, z);
    let u = rand() * 0.68 - 0.38,
      v = 0.38 + rand() * 0.53;
    link(
      debris,
      0x412418,
      [x, y - 0.12, z],
      [x + u, y + v, z + 0.21],
      0.011,
      0.009,
      5,
    );
    link(
      debris,
      j % 2 ? red : ivory,
      [x + u * 0.9, y + v * 0.9, z + 0.18],
      [x + u, y + v, z + 0.21],
      0.018,
      0.032,
      4,
    );
    if (j % 7 === 0) {
      rod(debris, iron, x, y + 0.05, z, 0.41, 0.39, 0.092, 14, 0, 0.16);
      ring(debris, brass, x, y + 0.11, z, 0.382, 0.018, pi / 2, 0, 16);
      orb(debris, brass, x, y + 0.1, z, 0.116, 0.085, 0.116, 8);
    }
  }
  bake(debris);
  const camp = group();
  for (let j = 0; j < 86; j++) {
    let a = (tau * j) / 86,
      r = 58 + rand() * 11,
      x = r * sin(a),
      z = r * cos(a);
    if (abs(x) < 17 && z > 0) continue;
    let y = elevation(x, z),
      s = 0.6 + rand() * 0.76;
    rod(
      camp,
      j % 4 ? 0xc68d5b : 0x9f3420,
      x,
      y + 1.29 * s,
      z,
      0,
      2.19 * s,
      3.84 * s,
      9,
    );
    rod(camp, black, x, y + 2.18 * s, z, 0.035, 0.05, 4.76 * s, 5);
    if (j % 3 === 0)
      put(
        camp,
        new T.ConeGeometry(0.48, 2, 3),
        red,
        x - 0.96,
        y + 4.1 * s,
        z,
        0,
        0,
        pi / 2,
      );
  }
  bake(camp);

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
 float X=dir.x*radius,Z=dir.y*radius;
 transformed.y+=.039*sin(Z*1.27+X*.56)+.029*sin(Z*.49+X*.73)+.009*sin(Z*3.2+X)
 +smoothstep(1.4,4.2,abs(X))*(.046*sin(X*1.68+Z*.42)*cos(Z*1.73)+.095*sin(.4*X+.5*Z)*sin(.6*X-Z*.21));
 transformed.x+=.018*position.y*sin(time*1.7+row.w*40.);
 transformed.z+=.012*position.y*cos(time*.76+row.w*46.);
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
  function wheel(parent, radius) {
    const model = wheels[0].clone();
    model.position.set(0, 0, 0);
    model.rotation.set(0, 0, 0);
    model.scale.multiplyScalar(radius / 0.76);
    parent.add(model);
  }
  const horses = [],
    rig = group(),
    horseTeam = group(rig),
    hero = group(rig);
  const [warrior, vehicle] = await Promise.all(
    ["abhimanyu", "ratha"].map((name) => loader.loadAsync(name + ".glb")),
  );
  hero.add(warrior.scene);
  rig.add(vehicle.scene);
  const part = (name) =>
    warrior.scene.getObjectByName(name) || vehicle.scene.getObjectByName(name);
  let torso = part("Body"),
    head = part("Head"),
    cuirass = part("Scales"),
    hair = part("Hair"),
    jewels = part("Crown"),
    cart = part("Carriage"),
    cartTrim = part("Inlay"),
    wheels = [part("Wheel0"), part("Wheel1")];
  for (let root of [warrior.scene, vehicle.scene])
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;

      if (o.material.name === "Bronze") o.material = worked;
      if (o.material.name === "Lacquer") o.material = worked;
      if (
        o.material.vertexColors &&
        o.material !== worked &&
        o.geometry.attributes.uv
      ) {
        o.material.roughness = 0.8;
      }
      if (o.material.name === "Leather") o.material = hide;
    });
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFSoftShadowMap;
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.006;
  light.shadow.bias = -0.00036;
  Object.assign(light.shadow.camera, {
    left: -1.8,
    right: 1.8,
    top: 1.8,
    bottom: -1.8,
    near: 8,
    far: 19,
  });
  light.shadow.camera.updateProjectionMatrix();
  scene.add(light.target);
  const farHead = orb(hero, black, 0, 1.76, 0, 0.15, 0.205, 0.167),
    bow = group(part("HandL")),
    raised = group(hero);
  wheel(raised, 1.05);
  const channel = new T.AnimationMixer(warrior.scene);
  const [ready, aiming, heave] = ["Ready", "TakeAim", "Heave"].map((name) => {
    let action = channel.clipAction(
      T.AnimationClip.findByName(warrior.animations, name),
    );
    action.play();
    action.paused = true;
    return action;
  });
  const arrow = group(part("HandR"));
  link(arrow, 0x37190c, [0, 0, 0.03], [0, 0, -0.9], 0.009);
  rod(arrow, gold, 0, 0, -0.95, 0, 0.026, 0.106, 5, -pi / 2);
  bake(arrow);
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
  assets.push(
    loader.loadAsync("recurve.glb").then(({ scene: m }) => {
      m.traverse((n) => {
        if (n.isMesh) n.material = worked;
      });
      bow.add(m);
    }),
  );
  const string = [-1, 1].map((side) =>
    link(bow, 0xe3c997, [0, 0, 0], [0, 1, 0], 0.0024),
  );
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
            n.material = n.material.clone();
            n.material.roughness = 0.66;
            n.material.metalness = 0.08;
            if (n.material.name === "Main")
              n.material.color.setHex(side === 1 ? 0xe8d6bb : 0x674232);
            if (side < 0 && n.material.name === "Hair")
              n.material.color.setHex(0x271a1a);
            if (side === -1) {
              const { position, normal } = n.geometry.attributes,
                smoothed = new Map(),
                ids = [];
              for (let i = 0; i < position.count; i++) {
                let key = V()
                  .fromBufferAttribute(position, i)
                  .toArray()
                  .map((x) => Math.round(x * 1e6))
                  .join("/");
                if (!smoothed.has(key)) smoothed.set(key, V());
                ids.push(
                  smoothed.get(key).add(V().fromBufferAttribute(normal, i)),
                );
              }
              ids.forEach((v, i) => {
                v.normalize();
                normal.setXYZ(i, v.x, v.y, v.z);
              });
              normal.needsUpdate = true;
            }
          }
        });
        const harness = group(h.getObjectByName("Head"));
        harness.scale.setScalar(1 / 51.6);
        for (let y of [0.046, 0.383]) {
          let r = y > 0.3 ? 0.119 : 0.182;
          ring(harness, 0x381916, 0, y, 0, r, 0.019, pi / 2).scale.x = 0.86;
          for (let s of [-1, 1])
            ring(harness, gold, 0, y + s * 0.017, 0, r, 0.005, pi / 2).scale.x =
              0.86;
        }
        for (let s of [-1, 1]) {
          link(
            harness,
            0x3f2216,
            [s * 0.157, -0.106, 0],
            [s * 0.098, 0.427, 0],
            0.019,
          );
          orb(harness, gold, s * 0.157, 0.043, 0, 0.022, 0.057, 0.057, 15);
          ring(harness, gold, s * 0.118, 0.39, 0, 0.052, 0.009, 0, pi / 2);
        }
        bake(harness);
        harness.children[0].material = worked;
        let mixer = new T.AnimationMixer(h),
          acts = ["Idle", "Walk", "Gallop"].map((name) =>
            mixer.clipAction(animations.find((a) => a.name === name)).play(),
          );
        horses.push({ mixer, acts, side, mount, h });
        for (let i of [-1, 1])
          link(
            mount,
            iron,
            [i * 0.29, 1.89, 1.39],
            [i * 0.17 + side * 0.45, 1.39, -2.06],
            0.014,
          );
      }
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
    for (let { acts, mixer, side, mount, h } of horses) {
      let terrain = elevation(0.8 * side, rig.position.z - 3.01);
      mount.position.y = terrain - rig.position.y - 0.039;
      h.rotation.x =
        (elevation(0.8 * side, rig.position.z - 2.1) -
          elevation(0.8 * side, rig.position.z - 4)) *
        0.48;
      mount.position.z = -3.01 + 0.048 * sin(run * 1.73 + side) * go;
      const [idle, walk, fast] = acts;
      idle.setEffectiveWeight(1 - go);
      walk.setEffectiveWeight(go * (1 - gallop));
      fast.setEffectiveWeight(go * gallop);
      for (let [act, cycle] of [
        [idle, t / 3.33],
        [walk, run / 2.08],
        [fast, run / 4.45],
      ])
        act.time =
          ((cycle + (side > 0 ? 0.18 : 0)) % 1) * act.getClip().duration;
      mixer.update(0);
    }
  }
  const shafts = [];
  for (let j = 0; j < 2; j++) {
    let missile = group();
    link(missile, brass, [0, 0, 0.1], [0, 0, -0.83], 0.014);
    rod(missile, iron, 0, 0, -0.87, 0, 0.047, 0.16, 5, -pi / 2);
    link(missile, red, [0, 0, 0.08], [0, 0, -0.1], 0.03, 0.015);
    bake(missile);
    shafts.push(missile);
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
  scarf.material.normalMap = grain;
  scarf.material.normalScale.set(0.3, 0.3);
  function pose(t, lift) {
    const draw =
      (1 - ease(p * 3) + ease((p - 8.5) * 2)) *
        (0.907 + 0.032 * sin(t * 1.62)) +
      ease((p - 2.13) / 0.65) * (1 - ease((p - 3.2) / 0.28)) +
      ease((p - 3.63) / 0.62) * (1 - ease((p - 4.37) / 0.21));
    const liftTime = p > 8.5 ? 0 : ease((p - 6.57) / 0.48);
    ready.time = t % 3.2;
    ready.setEffectiveWeight((1 - draw) * (1 - liftTime));
    aiming.time = draw;
    aiming.setEffectiveWeight(draw);
    heave.time = liftTime;
    heave.setEffectiveWeight(liftTime);
    channel.update(0);
    bow.visible = quiver.visible = liftTime < 0.18;
    raised.visible = liftTime >= 0.18;
    bow.rotation.z = 0.27 * (1 - draw);
    bow.rotation.x = 0.07 * sin(3 * t) * (1 - draw);
    let pull = part("HandR")
      .position.clone()
      .sub(part("HandL").position)
      .applyQuaternion(bow.quaternion.clone().invert());
    let center = V(0, 0, 0.173).lerp(pull, ease((draw - 0.13) / 0.38));
    for (let i = 0; i < 2; i++) {
      let end = V(0, (i * 2 - 1) * 0.943, 0.173),
        line = string[i],
        d = end.clone().sub(center);
      line.position.copy(end).lerp(center, 0.5);
      line.scale.y = d.length();
      line.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    }
    arrow.visible = draw > 0.43;
    arrow.quaternion.setFromUnitVectors(
      V(0, 0, -1),
      part("HandL").position.clone().sub(part("HandR").position).normalize(),
    );
    for (let j = 0; j < 2; j++) {
      let f = (p - (j ? 4.37 : 3.2)) / 0.117,
        m = shafts[j];
      m.visible = f >= 0 && f < 1;
      if (m.visible) {
        m.position.set(
          0.08 - 5.82 * f,
          rig.position.y + 2.5 + 1.13 * sin(pi * f) - f,
          rig.position.z - 0.2 - 12 * f,
        );
        m.rotation.set(0.19 * cos(pi * f) - 0.08, 0.45, 0);
      }
    }
    let grip = part("HandL").position;
    raised.position.set(0, grip.y + 0.082, grip.z - 0.64 * sin(liftTime * pi));
    raised.rotation.x = mix(0.04, 1.29, ease((liftTime - 0.53) / 0.47));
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
  const sparks = new T.BufferGeometry(),
    embers = new Float32Array(190 * 3);
  sparks.setAttribute("position", new T.BufferAttribute(embers, 3));
  let fire = new T.Points(
    sparks,
    new T.PointsMaterial({
      map: soft,
      color: 0xff8117,
      size: 0.033,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  fire.frustumCulled = false;
  rig.add(fire);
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
  stamp.position.y = 0.24;
  scene.add(stamp);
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
    if (free) cockpit(false);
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
    cockpit(false);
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
      '<path transform="rotate(' +
      22.5 * i +
      ')" d="M0 4V14M-2 17L0 23L2 17"/>',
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
        ? "<aside>Pinch to zoom &nbsp; · &nbsp; Swipe up to travel</aside>"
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
    if (free) {
      if (e.key === "Escape") $("#explore").click();
      if (e.key === "+" || e.key === "=") setLens(desiredDistance * 0.78);
      if (e.key === "-") setLens(desiredDistance * 1.28);
      if (e.key === "ArrowLeft") angleX -= 0.15;
      if (e.key === "ArrowRight") angleX += 0.15;
      if (e.key === "ArrowDown" || e.key === "ArrowUp")
        angleY = bound(
          angleY + (e.key === "ArrowUp" ? 0.1 : -0.1),
          -1.33,
          1.51,
        );
      return;
    }
    if (e.key === "Home") jump(0);
    if (e.key === "End") jump(8);
    if (e.key === "Escape") document.body.classList.remove("hidden");
    if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) step(1);
    if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) step(-1);
  });
  let free = false,
    autoBefore = false,
    orbit = 0,
    baseAim = V(),
    aim = V(),
    desire = V(),
    distance = 6,
    desiredDistance = 6,
    angleX = 0,
    angleY = 0.2,
    az = 0,
    el = 0.2,
    lastZ = 57,
    lastFocus = V(0, 1.7, 56.8);
  const bound = (n, a, b) => max(a, min(b, n));
  function cockpit(on) {
    if (on === free) return;
    if (on) {
      autoBefore = playing;
      takeOver();
      target = p;
      free = true;
      aim.copy(lastFocus);
      desire.copy(aim);
      let rel = cam.position.clone().sub(aim);
      desiredDistance = distance = max(0.55, rel.length());
      az = angleX = Math.atan2(rel.x, rel.z);
      el = angleY = Math.asin(bound(rel.y / distance, -1, 1));
      $("#focusHero").hidden = p >= 7.57 && p < 8.5;
      $("#focusCart").innerText = p > 6.735 && p < 8.5 ? "Wheel" : "Chariot";
      $("#lens").value = Math.log(distance);
    } else free = false;
    document.body.classList.toggle("free", free);
    $("#explore").setAttribute("aria-pressed", on);
    $("#explore").innerText = on ? "← Back to story" : "Free camera";
  }
  function setLens(value) {
    desiredDistance = bound(value, 0.56, 290);
    $("#lens").value = Math.log(desiredDistance);
  }
  function frameSubject(mode) {
    let high = p > 8.5 ? 0.9 : 0.9 * (1 - ease((p - 6.64) / 0.23)),
      close = mode === 0,
      wide = mode === 2;
    if (wide) {
      desire.set(0, 0, 0);
      setLens(max(narrow ? 127 : 163, (narrow ? 103 : 137) / cam.aspect));
      angleY = 1.33;
    } else if (close) {
      desire.set(0, high + 1.65, lastZ);
      setLens(narrow ? 1.29 : 1.32);
      angleY = 0.031;
    } else if (p > 6.735 && p < 8.5) {
      desire.set(0, p >= 7.57 ? 0.67 : 2.2, 0);
      setLens(max(3.6, 2.6 / cam.aspect));
      angleY = 0.26;
    } else {
      desire.set(0, 1.32, lastZ - 1.72);
      setLens(max(6.8, (narrow ? 7.15 : 8.9) / cam.aspect));
      angleY = 0.23;
    }
    const goal = wide ? 0 : close ? pi - 0.46 : 1.18;
    angleX = az + Math.atan2(sin(goal - az), cos(goal - az));
  }
  $("#explore").onclick = () => {
    if (free) {
      cockpit(false);
      if (autoBefore) play(true);
    } else cockpit(true);
  };
  $("#focusHero").onclick = () => frameSubject(0);
  $("#focusCart").onclick = () => frameSubject(1);
  $("#focusField").onclick = () => frameSubject(2);
  $("#near").onclick = () => setLens(desiredDistance * 0.69);
  $("#far").onclick = () => setLens(desiredDistance * 1.45);
  $("#lens").oninput = (e) => setLens(Math.exp(+e.target.value));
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
      if (free || e.ctrlKey) {
        cockpit(true);
        setLens(
          desiredDistance *
            Math.exp(
              bound(
                e.deltaY *
                  (e.ctrlKey ? 0.011 : 0.0019) *
                  (e.deltaMode ? 14 : 1),
                -0.42,
                0.42,
              ),
            ),
        );
        return;
      }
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
    if (b) cockpit(true);
    drag = !a
      ? null
      : b
        ? {
            zoom: desiredDistance,
            center: (a.y + b.y) / 2,
            midX: (a.x + b.x) / 2,
            origin: desire.clone(),
            height: desire.y,
            dist: max(8, Math.hypot(a.x - b.x, a.y - b.y)),
          }
        : {
            ...a,
            start: target,
            yaw: free ? angleX : focusYaw,
            tilt: free ? angleY : focusTilt,
          };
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
      setLens(
        (drag.zoom * drag.dist) / max(8, Math.hypot(a.x - b.x, a.y - b.y)),
      );
      let lateral = ((drag.midX - (a.x + b.x) / 2) * drag.zoom) / innerHeight;
      desire.x = drag.origin.x + lateral * cos(az);
      desire.z = drag.origin.z - lateral * sin(az);
      desire.y = bound(
        drag.height +
          (((a.y + b.y) / 2 - drag.center) * drag.zoom) / innerHeight,
        0,
        6,
      );
      return;
    }
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.mode && Math.hypot(dx, dy) > 5)
      drag.mode = abs(dy) > abs(dx) ? "travel" : "orbit";
    if (free && e.shiftKey) {
      let dx0 = (e.movementX * distance) / innerHeight;
      desire.x -= dx0 * cos(az);
      desire.z += dx0 * sin(az);
      desire.y = bound(desire.y + (e.movementY * distance) / innerHeight, 0, 6);
      return;
    }
    if (free) {
      angleX = drag.yaw - (dx * 5.3) / innerWidth;
      angleY = bound(drag.tilt + (dy * 3.0) / innerHeight, -1.32, 1.53);
      return;
    }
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
      !free &&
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
    [57, 1.91, 2.47, 0.015, 57, 2.51, 4],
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
      if (!mesh.isMesh || (parent === cart && mesh.material === hide)) return;
      let cast = new ShadowMesh(mesh);
      cast.material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <project_vertex>",
          `
 vec4 w=modelMatrix*vec4(transformed,1.);
 w/=w.w;
 float X=w.x,Z=w.z;
 w.y=.03+.039*sin(Z*1.27+X*.56)+.029*sin(Z*.49+X*.73)+.009*sin(Z*3.2+X)
 +smoothstep(1.4,4.2,abs(X))*(.046*sin(X*1.68+Z*.42)*cos(Z*1.73)+.095*sin(.4*X+.5*Z)*sin(.6*X-Z*.21));
 vec4 mvPosition=viewMatrix*w;
 gl_Position=projectionMatrix*mvPosition;
 `,
        );
      };
      cast.material.opacity = 0.41;
      cast.material.color.setHex(0x210e12);
      cast.material.side = T.DoubleSide;
      scene.add(cast);
      projections.push([cast, parent]);
    });
  }
  const g1 = new T.Color(0xd69a66),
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
      !free &&
      orbit === 0 &&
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
    if (slow > 10 && scale > 0.61 && (!software || playing || drag)) {
      scale = max(0.6, scale * 0.88);
      slow = 0;
      resize();
    }
    let z = read(0),
      r = read(1),
      a = read(2) + yaw,
      b = min(1.48, max(0.035, read(3) + tilt)),
      focus = V(0, read(5), read(4));
    if (p < 1) {
      focus.z = 57 * (1 - ease((p - 0.17) / 0.83));
      r = 1.91 + 80.09 * ease(p ** 1.24);
    }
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
        let open = V(0, 2.51, 57),
          ar = 1.91 * (narrow ? 1.33 : 1);
        focus.set(1.025, 0.81, 57).lerp(open, entry);
        cam.position
          .set(1.29, 0.81, 57)
          .lerp(
            open.clone().add(V(sin(2.47) * ar, 0.035 * ar, cos(2.47) * ar)),
            entry,
          );
        cam.fov -= entry * 5;
      }
    }
    lastZ = z;
    lastFocus.copy(focus);
    let smooth = 1 - Math.exp(-min(0.12, elapsed * 0.001) * 12);
    orbit = mix(orbit, free ? 1 : 0, smooth);
    if (orbit < 0.001 && !free) orbit = 0;
    if (orbit > 0.999 && free) orbit = 1;
    if (orbit) {
      aim.lerp(desire, smooth);
      az = mix(az, angleX, smooth);
      el = mix(el, angleY, smooth);
      distance = mix(distance, desiredDistance, smooth);
      let inspectPos = V(sin(az) * cos(el), sin(el), cos(az) * cos(el))
        .multiplyScalar(distance)
        .add(aim);
      inspectPos.y = max(
        elevation(inspectPos.x, inspectPos.z) + 0.24,
        inspectPos.y,
      );
      cam.position.lerp(inspectPos, orbit);
      focus.lerp(aim, orbit);
      cam.fov = mix(cam.fov, narrow ? 55 : 44, orbit);
    }
    cam.position.y = max(
      cam.position.y,
      elevation(cam.position.x, cam.position.z) + 0.33,
    );
    cam.position.y -= 0.32 * (1 - ease(p * 3) + entry) * (1 - orbit);
    cam.lookAt(focus);
    let offset = (1 - ease(p) + entry) * (1 - orbit);
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      -innerWidth * (narrow ? 0 : 0.192 * offset),
      innerHeight * (narrow ? 0.156 : 0.066) * (1 - exit + entry) * (1 - orbit),
      innerWidth,
      innerHeight,
    );
    sky.position.copy(cam.position);
    scene.fog.density = mix(
      mix(0.0049, 0.031, ease(p - 1)),
      0.00155,
      orbit * ease((distance - 15) / 53),
    );
    scene.fog.color.copy(g1).lerp(g2, end);
    light.intensity = 3.8 - end * 2.35;
    fill.intensity = 1.23 - end * 0.61;
    rim.intensity = 3.4 - end * 1.2;
    let leftY = elevation(-1.025, z),
      rightY = elevation(1.025, z);
    rig.position.set(0, (leftY + rightY) / 2, z);
    light.target.position.set(0, rig.position.y + 2 - lift, z);
    light.position.copy(light.target.position).add(V(7, 7, -9));
    light.shadow.autoUpdate = cam.position.distanceTo(focus) < 13;
    light.shadow.needsUpdate = light.shadow.autoUpdate;
    let slope = (elevation(0, z + 1) - elevation(0, z - 1)) * 0.5,
      roll = Math.atan2(rightY - leftY, 2.05);
    cart.rotation.set(-slope, 0, roll);
    hero.rotation.set(
      -slope -
        0.068 * ease(speed / 2) +
        0.012 * sin(2.5 * t) -
        0.245 * sin(pi * lift),
      0.04 * sin(t * 1.9),
      roll + 0.016 * sin(3.5 * (57 - z)),
    );
    hero.position.x = -roll * 0.9 + 0.008 * sin(t * 1.83);
    hero.position.z = -slope * 0.9;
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
      arc.position.y = elevation(arc.position.x, arc.position.z) + 0.047;
      arc.scale.setScalar(0.25 + 2 * age);
      arc.material.opacity = 0.38 * (1 - age);
    }
    let gone = p > 6.735 && p <= 8.5;
    for (let o of [cart, horseTeam, ...wheels]) o.visible = !gone;
    hero.position.y = 0.921 * (p > 8.5 ? 1 : 1 - lift);
    hero.visible = (p < 7.57 || p > 8.5) && (rideMix < 0.58 || orbit > 0.6);
    wreck.visible = p >= 7.57 && p <= 8.5;
    for (let w of wheels) {
      let side = Math.sign(w.position.x);
      w.position.y = 0.832 + side * (rightY - leftY) * 0.5;
      w.rotation.z = (-side * run) / 0.834;
    }
    animateTeam(run, run - prevRun, min(0.24, elapsed * 0.001));
    prevRun = run;
    pose(t, p > 8.5 ? 0 : lift);
    head.rotation.y =
      -0.19 * (1 - ease(p) + entry) +
      0.068 * sin(t * 0.66) +
      0.26 * sin(min(p, 8) * 2.1) * (1 - entry);
    for (let i = 0; i < 190; i++) {
      let q = (t * (0.08 + 0.025 * sin(i)) + i * 0.618) % 1;
      embers[i * 3] = 3 * sin(i * 771) + 0.44 * cos(6 * q + i) - q;
      embers[i * 3 + 1] = 4 * q;
      embers[i * 3 + 2] = 2 * cos(i * 275) + 0.95 + sin(q * 4 + i) * 0.2;
    }
    sparks.attributes.position.needsUpdate = true;
    fire.visible = !gone && cam.position.distanceTo(focus) < 12;
    dust.position.set(sin(t * 0.32) * 2, 0.3 * sin(t * 0.6), 0);
    for (let [m, x, h] of clouds) {
      m.position.set(x + 5 * sin(t * 0.19 + h), 1, h);
    }
    stamp.material.opacity = 0.84 * ease((mix(r, distance, orbit) - 18) / 45);
    stamp.visible = stamp.material.opacity > 0.01;

    for (let [i, m] of wake.entries()) {
      let f = (i / wake.length + run * 0.16) % 1;
      m.position.set(
        (i % 2 ? 1 : -1) * (0.91 + f * 1.25),
        f * 0.8,
        f * 5 - 0.45,
      );
      m.scale.setScalar(0.5 + f * 2.6);
      m.material.opacity = (1 - f) * 0.32 * ease(speed / 1.2) * (gone ? 0 : 1);
    }
    let flash = max(0, 1 - abs(p - 6.735) * 5.2, 1 - abs(p - 7.57) * 5.2);
    cv.style.opacity =
      1 - 0.42 * flash * flash - 0.95 * ease(1 - abs(p - 8.5) * 10);
    main.style.opacity = 1 - ease((p - 8) / 0.23);

    const cameraRange = cam.position.distanceTo(V(0, 2, z));
    cuirass.visible =
      hair.visible =
      jewels.visible =
      cartTrim.visible =
        cameraRange < 17;
    // The tiny distant head is a single silhouette. Its transition is hidden by the camera distance.
    farHead.visible = cameraRange >= 17;
    head.visible = !farHead.visible;
    rig.updateMatrixWorld(true);
    wreck.updateMatrixWorld(true);
    sunVector.y = 0.62 - 0.28 * end;
    for (let [cast, parent] of projections) {
      cast.visible =
        parent.visible &&
        ((parent !== torso && parent !== raised) || hero.visible) &&
        r < 35;
      if (cast.visible) {
        floorPlane.constant =
          parent === wreck ? -0.027 : -rig.position.y - 0.025;
        cast.update(floorPlane, sunVector);
      }
    }
    updateRanks();
    lens.value = cam.position.distanceTo(focus);
    shoot();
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
}
start().catch((err) => {
  console.error(err);
  $("#load").textContent = "Unable to load the battlefield. Refresh to retry.";
});
