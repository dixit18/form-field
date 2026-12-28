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
      antialias: false,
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
  const compact =
    software ||
    matchMedia("(pointer: coarse)").matches ||
    navigator.hardwareConcurrency <= 4;
  let narrow = false,
    scale = software ? 0.83 : 1;
  function resize() {
    lastDraw = -1000;
    narrow = innerWidth <= innerHeight;
    cam.aspect = innerWidth / innerHeight;
    cam.fov = narrow ? 61 : 48;
    cam.updateProjectionMatrix();
    render.setPixelRatio(
      min(
        devicePixelRatio,
        compact ? 1.42 : 2,
        Math.sqrt((compact ? 630000 : 1400000) / innerWidth / innerHeight),
      ) * scale,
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
  const sunPos = { value: new T.Vector3() },
    lens = { value: 1 },
    pixel = { value: new T.Vector2() };
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: {
          raw: { value: film.texture },
          depth: { value: targetDepth },
          sunPos,
          lens,
          pixel,
        },
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 v;uniform sampler2D raw,depth;uniform vec3 sunPos;uniform float lens;uniform vec2 pixel;
 void main(){
 float z=.065/(1.-texture2D(depth,v).r*(1.-.065/520.));
 float nearShot=1.-smoothstep(1.9,6.5,lens);
 float coc=smoothstep(.16,.9,abs(z-lens)/max(z,.01))*nearShot;
 vec3 c=texture2D(raw,v).rgb;
 if(coc>.025){
 vec2 dir=vec2(1.,0.);
 for(int i=0;i<${compact ? 5 : 15};i++){
 dir=mat2(-.737,.675,-.675,-.737)*dir;
 vec2 offset=dir*sqrt(float(i)+1.)*pixel*(${compact ? 2.1 : 1.32}*coc);
 c+=texture2D(raw,v+offset).rgb;
  }c*=${compact ? 1 / 6 : 0.0625};
 }
 vec2 ray=sunPos.xy-v;
 vec2 metric=ray*vec2(pixel.y/pixel.x,1.);
 float rad=length(metric);
 if(sunPos.z>0.&&rad<1.3){
 float beam=0.;
 for(int k=1;k<=${compact ? 4 : 8};k++){
 vec2 q=v+ray*(float(k)*${compact ? 0.222 : 0.111});
 beam+=smoothstep(.56,1.,texture2D(raw,q).r);
 }
 c+=vec3(1.,.69,.31)*sunPos.z*(${compact ? 0.074 : 0.037}*beam*exp(-rad*3.2)+.27*exp(-rad*5.6));
 }
 float lum=dot(c,vec3(.25,.67,.08));
 c=mix(vec3(lum),c,.70);
 c=pow(max(c,vec3(0.)),vec3(1.13,1.13,1.11))*1.11;
 c+=vec3(.001,.006,.009)*(1.-smoothstep(.015,.16,lum));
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
  const panoramaURL = "horizon.webp";
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    assets = [];
  const mainModels = Promise.all(
    ["abhimanyu", "ratha"].map((name) => loader.loadAsync(name + ".glb?v=9")),
  );
  const pano = await new T.TextureLoader().loadAsync(panoramaURL);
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
 float u=fract(atan(d.x,-d.z)/6.283185+.302);
 float h=.412+1.25*asin(clamp(d.y,-1.,1.))+.055*sunset;
 vec3 col=texture2D(pano,vec2(u,clamp(h,0.,.998))).rgb;
 col=mix(col,texture2D(pano,vec2(u+.96,h)).rgb,1.-smoothstep(.0,.04,u));
 col=mix(col,vec3(.09,.072,.068),smoothstep(.86,1.24,h));
 col*=mix(vec3(1.),vec3(.61,.43,.46),sunset);
  gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2))+(hash(gl_FragCoord.xy)-.5)*.003,1.);}`,
    }),
  );
  scene.add(sky);
  scene.fog = new T.FogExp2(0xe4ad70, 0.014);
  const light = new T.DirectionalLight(0xffdea6, 4.7),
    fill = new T.HemisphereLight(0xb6dafe, 0x804336, 1.36),
    rim = new T.DirectionalLight(0xffbf72, 1.05);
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

  const etched = mapFile("filigree.webp").value;
  etched.wrapS = etched.wrapT = T.MirroredRepeatWrapping;
  const reflect = pano.clone();
  reflect.needsUpdate = true;
  reflect.colorSpace = T.SRGBColorSpace;
  reflect.mapping = T.EquirectangularReflectionMapping;
  worked.onBeforeCompile = (shader) => {
    shader.uniforms.patina = { value: wear };
    shader.uniforms.etched = { value: etched };
    shader.vertexShader =
      "varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalP=position;",
      );
    shader.fragmentShader =
      "uniform sampler2D patina,etched;varying vec3 localP;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 float pat=texture2D(patina,(localP.xy+localP.z*vec2(.59,.73))*7.).g;
 vec3 engrave=texture2D(etched,(localP.xy+localP.z*vec2(.49,.27))*1.57).rgb;
 float hot=diffuseColor.r;
 diffuseColor.rgb*=mix(vec3(.24)+engrave*3.62,vec3(.55)+engrave*1.44,smoothstep(.34,.91,hot))*(.35+pat);`,
      );
  };
  worked.forceSinglePass = true;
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
      0.15 *
        ease(
          (r - 50 - 19 * ease((z - 47) / 7) * (1 - ease((abs(x) - 11) / 5))) /
            29,
        ) *
        (2.4 +
          1.15 * sin(x * 0.14 + z * 0.18) +
          1.24 * sin(z * 0.21 - x * 0.25) +
          1.63 * cos(x * 0.07 + z * 0.3) +
          0.39 * sin(x * 0.63 - z * 0.37)) +
      0.12 *
        ease((r - 78) / 48) *
        (3.6 +
          2.5 * sin(z * 0.063 + x * 0.11) +
          3.3 * cos(x * 0.085 - z * 0.17))
    );
  }
  const hills = new T.PlaneGeometry(
    2,
    2,
    compact ? 98 : 160,
    compact ? 110 : 172,
  );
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
 vec3 c=grain*vec3(1.08,.934,.79)*(.67+.69*light)*(.75+.54*q);
 c*=.71+.5*dot(normalize(terrainNormal),normalize(vec3(-.31,.46,-1.)));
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
    if (compact) mesh.count = Math.floor(count * 0.49);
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
        s = 0.058 + rand() ** 3 * 0.31;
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
      s = 0.23 + rand() * 0.34;
    rod(
      camp,
      j % 4 ? 0x654a35 : 0x5f2511,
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

  const [soldier, infantry] = await Promise.all(
    ["guard", "line"].map(async (name) => {
      let asset = await loader.loadAsync(name + ".glb");
      let mesh = asset.scene.children[0].geometry.clone(),
        p = mesh.attributes.position,
        c = mesh.attributes.color;
      let colors = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++)
        new T.Color(c.getX(i), c.getY(i), c.getZ(i))
          .convertSRGBToLinear()
          .toArray(colors, i * 3);
      mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
      mesh.setAttribute(
        "uv",
        new T.BufferAttribute(new Float32Array(p.count * 2), 2),
      );
      return mesh;
    }),
  );
  function rank(flag, medium = false) {
    let g = new T.Group();
    g.add(new T.Mesh(medium ? infantry : soldier, paint));
    let bronze = 0x644228,
      rim = 0xbf9356,
      dark = 0x292622;
    // Bell-shaped helmet with nose guard, layered tunic and convex shield.
    orb(g, bronze, 0, 1.695, 0.009, 0.128, 0.113, 0.144, medium ? 6 : 12);
    rod(g, bronze, 0, 1.808, 0, 0.009, 0.058, 0.116, 7);
    let h = flag ? 4.42 : 2.79;
    link(g, 0x362012, [-0.375, 0, 0.32], [-0.474, h, 0.26], 0.017, 0.012, 5);
    rod(g, 0x8d8276, -0.474, h, 0.26, 0, 0.047, 0.35, 5);
    let skirt = rod(
      g,
      flag ? 0x55140a : 0x392926,
      0,
      0.788,
      0,
      0.16,
      0.3,
      0.432,
      medium ? 7 : 21,
    );
    skirt.scale.z = 0.79;
    let shield = orb(
      g,
      dark,
      0.257,
      1.07,
      0.351,
      0.329,
      0.329,
      0.085,
      medium ? 7 : 14,
    );
    if (!medium) {
      for (let j = 0; j < 6; j++)
        rod(
          g,
          j === 0 ? rim : bronze,
          0,
          1 + j * 0.074,
          0,
          0.215 + j * 0.009,
          0.193 + j * 0.009,
          0.086,
          14,
        ).scale.z = 0.75;
      for (let s of [-1, 1]) {
        orb(g, bronze, s * 0.246, 1.342, 0.051, 0.114, 0.119, 0.16, 9);
        link(
          g,
          0x784527,
          [s * 0.347, 1.025, 0.156],
          [s * 0.37, 1.234, 0.298],
          0.062,
          0.045,
          7,
        );
      }
      rod(g, rim, 0, 1.686, 0, 0.13, 0.137, 0.023, 16).scale.z = 1.16;
      link(g, bronze, [0, 1.701, 0.15], [0, 1.567, 0.18], 0.018, 0.01, 5);
      for (let j = 0; j < 13; j++) {
        let a = (j * tau) / 13;
        link(
          g,
          0x684828,
          [0.295 * sin(a), 0.578, 0.232 * cos(a)],
          [0.169 * sin(a), 0.988, 0.137 * cos(a)],
          0.011,
          0.009,
          4,
        );
        orb(
          g,
          rim,
          0.257 + 0.252 * sin(a),
          1.07 + 0.252 * cos(a),
          0.408,
          0.014,
          0.014,
          0.011,
          5,
        );
      }
      for (let r of [0.302, 0.284, 0.121])
        ring(g, rim, 0.257, 1.07, r > 0.2 ? 0.39 : 0.432, r, 0.008, 0, 0, 22);
      orb(g, bronze, 0.257, 1.07, 0.436, 0.08, 0.08, 0.053, 9);
    }
    if (flag) {
      let geo = new T.PlaneGeometry(1, 1, compact ? 9 : 18, compact ? 3 : 6),
        v = geo.attributes.position;
      for (let i = 0; i < v.count; i++) {
        let u = v.getX(i) + 0.5,
          l = v.getY(i);
        v.setXYZ(
          i,
          -u * (1.32 + 0.76 * abs(l) + 0.083 * sin(l * 71)),
          l * (0.89 - 0.23 * u) - u * 0.26 + 0.061 * sin(6 * u),
          sin(7 * u + l) * 0.16,
        );
      }
      geo.computeVertexNormals();
      put(g, geo, 0x882214, -0.46, 3.844, 0.26);
    }
    return bake(g);
  }
  function distant() {
    return rank(false, true);
  }
  const ranks = [[], []];
  for (let j = 0; j < 7; j++)
    for (let k = 0; k < 4; k++) {
      let r = 9 + j * 6 + k * 0.986,
        N = Math.floor((r * tau) / 0.95);
      for (let i = 0; i < N; i++)
        ranks[+(k === 1 && i % 10 === 0)].push([
          r,
          (i + 0.5) / N - 0.5,
          j,
          rand(),
        ]);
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
        s < 0 ? 0x43291c : 0x552e1c,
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
      tri(0x865b32, -0.2, 1.64, 0, 0.2, 1.64, 0, 0, 1.98, 0.12 * s);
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
 transformed.y*=.898+.181*row.w;
 transformed.y+=max(position.y-2.,0.)*.21*sin(row.w*91.);
 transformed.x+=max(position.y-1.22,0.)*.105*sin(row.w*87.+time*.66);
 transformed.xz+=vec2(.175*sin(row.w*141.),.092*sin(row.w*715.));
 vec2 bearing=dir;
 transformed.xz=mat2(bearing.y,-bearing.x,bearing.x,bearing.y)*transformed.xz+dir*radius;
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
 if(lateral<1.42)transformed.y-=8.;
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
    const dir = cam.getWorldDirection(V()),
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
      if (
        cam.position.y < 15 &&
        abs(dir.y) < 0.7 &&
        (viewX * dx + viewZ * dz < -6 ||
          abs(rightX * dx + rightZ * dz) >
            max(0, viewX * dx + viewZ * dz) * slope + cam.position.y * 1.3 + 7)
      )
        continue;
      let dst =
        batches[
          dx * dx + dz * dz + cam.position.y ** 2 < (compact ? 6 : 11) ** 2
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
        abs(dir.y) < 0.7 &&
        (along < -5 ||
          abs(side) > max(0, along) * slope + cam.position.y * 1.3 + 5)
      )
        continue;
      let close =
        dx * dx + dz * dz + cam.position.y ** 2 < (compact ? 3.2 : 7) ** 2;
      let dst = close
        ? a
        : dx * dx + dz * dz + cam.position.y ** 2 > (compact ? 11 : 22) ** 2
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
  const [warrior, vehicle] = await mainModels;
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
      if (["Complexion", "Iris"].includes(o.material.name)) {
        o.material.color.setHex(0xffefe2);
        o.material.needsUpdate = true;
      }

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
  // Abhimanyu. Dimensions are in the archer's local frame, facing -Z.
  const locksTime = { value: 0 };
  // Keep the base of the skull fixed when the archer aims or looks up.
  const hinge = V(0, 1.625, 0.012),
    joint = V(0, 1.617, -0.008),
    pivotOffset = V(),
    portraitAim = V();
  let portrait = false;
  {
    let state = 61;
    const rng = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    hair.clear();
    jewels.clear();
    head.scale.set(0.87, 0.88, 0.875);
    head.position.set(0, 0.187, -0.017);
    const neck = warrior.scene
      .getObjectByName("Abhimanyu")
      .children.find((o) => o.isMesh);
    if (neck) neck.visible = false;
    const skinMat = new T.MeshStandardMaterial({
      color: 0xb8724d,
      roughness: 0.71,
    });
    const throat = new T.Mesh(
      new T.LatheGeometry(
        [
          [0.111, 1.427],
          [0.102, 1.494],
          [0.087, 1.547],
          [0.081, 1.59],
          [0.085, 1.633],
          [0.087, 1.67],
        ].map((a) => new T.Vector2(...a)),
        32,
      ),
      skinMat,
    );
    throat.rotation.x = -0.142;
    throat.position.z = 0.213;
    throat.scale.z = 1.1;
    head.parent.add(throat);
    head.traverse((o) => {
      if (!o.isMesh) return;
      o.material.color.setHex(0xfff1de);
      o.material.emissiveMap = o.material.map;
      o.material.emissive.setHex(0xffb18c);
      o.material.emissiveIntensity = 0.17;
      o.material.roughness = o.material.name === "Iris" ? 0.32 : 0.68;
      o.material.envMap = reflect;
      o.material.envMapIntensity = 0.36;
    });
    // Tapered curved locks with strand highlights and wind increasing towards the ends.
    function sweep(root, col, points, r, tip = 0.02, n = 17, detail = 6) {
      if (compact) {
        n = n === 17 ? 10 : n;
        detail = 4;
      }
      let curve = new T.CatmullRomCurve3(points.map((q) => V(...q)));
      let geo = new T.TubeGeometry(curve, n, r, detail, false),
        a = geo.attributes.position;
      for (let i = 0; i <= n; i++) {
        let v = i / n,
          c = curve.getPointAt(v),
          w = mix(1, tip, v ** 1.6);
        for (let j = 0; j <= detail; j++) {
          let k = i * (detail + 1) + j;
          a.setXYZ(
            k,
            mix(c.x, a.getX(k), w),
            mix(c.y, a.getY(k), w),
            mix(c.z, a.getZ(k), w),
          );
        }
      }
      put(root, geo, col);
    }
    const ink = 0x170f11;
    orb(hair, ink, 0, 1.835, 0.032, 0.137, 0.133, 0.161, 36);
    orb(hair, ink, 0, 1.73, 0.077, 0.132, 0.165, 0.126, 32);
    for (let i = 0; i < (compact ? 60 : 118); i++) {
      const a = (rng() - 0.5) * 3.72,
        s = sin(a),
        c = cos(a),
        bend = 0.023 * rng(),
        length = 0.24 + 0.33 * rng(),
        swing = 0.16 + 0.21 * rng(),
        w = 0.95 + 0.12 * rng();
      let points = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        points.push([
          s * (0.138 * w + 0.035 * u) + bend * sin(10 * u + i) - u * u * 0.11,
          1.845 - u * length,
          0.036 + 0.173 * c * w + swing * u * u + 0.026 * sin(9 * u + i) * u,
        ]);
      }
      sweep(
        hair,
        [0x1a1110, 0x100e12, 0x291a16, 0x201617][i % 4],
        points,
        i < (compact ? 39 : 68) ? 0.01 + rng() * 0.011 : 0.001 + rng() * 0.004,
      );
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < (compact ? 21 : 44); j++) {
        const u = j / (compact ? 21 : 44),
          h = 0.011 * rng();
        sweep(
          hair,
          j % 4 ? ink : 0x37241b,
          [
            [s * (0.006 + 0.127 * u), 1.834, -0.142 + 0.096 * u * u],
            [
              s * (0.018 + 0.112 * u),
              1.902 - 0.058 * u * u,
              -0.125 + 0.064 * u * u,
            ],
            [
              s * (0.025 + 0.112 * u),
              1.96 - 0.095 * u * u + h,
              -0.065 + 0.05 * u,
            ],
            [s * (0.012 + 0.13 * u), 1.969 - 0.082 * u * u + h, 0.038],
            [s * 0.12 * u, 1.928 - 0.068 * u, 0.14],
            [s * 0.108 * u, 1.796, 0.198],
          ],
          0.004 + rng() * 0.011,
          0.48,
        );
      }
      for (let i = 0; i < 15; i++) {
        let d = 0.018 * rng();
        sweep(
          hair,
          i % 3 ? ink : 0x39271a,
          [
            [0.12 * s, 1.846, -0.069],
            [0.129 * s, 1.795, -0.062 - d],
            [0.126 * s, 1.733, -0.074 - d],
            [0.132 * s, 1.677, -0.056 - d],
            [s * (0.11 + 0.027 * rng()), 1.582 + 0.089 * rng(), -0.049 + d],
          ],
          i === 0 ? 0.011 : 0.001 + 0.003 * rng(),
        );
      }
    }
    bake(hair);
    const mane = hair.children[0];
    mane.material = new T.MeshStandardMaterial({
      vertexColors: true,
      envMap: reflect,
      envMapIntensity: 0.44,
      roughness: 0.54,
      side: T.DoubleSide,
    });
    mane.material.side = T.FrontSide;
    mane.material.onBeforeCompile = (sh) => {
      sh.uniforms.clockHair = locksTime;
      sh.vertexShader =
        "uniform float clockHair; varying vec2 threadUV;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
 threadUV=uv;
 float drape=smoothstep(0.0,.44,1.76-position.y)*smoothstep(-.05,.23,position.z);
 transformed.x+=drape*(.073*sin(clockHair*3.2+position.y*13.+position.z*9.)-.06);
 transformed.y+=drape*.032*cos(clockHair*3.7+position.x*12.+position.z*5.);`,
        );
      sh.fragmentShader =
        "varying vec2 threadUV;\n" +
        sh.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float phase=threadUV.y*89.+sin(threadUV.x*6.);
 diffuseColor.rgb*=1.+.52*sin(phase)*(1.-smoothstep(.2,3.,fwidth(phase)));`,
        );
    };
    // Kiritam band, granulated borders and kundala earrings
    const honey = 0xf7bb50,
      shadowGold = 0x92521c,
      stone = 0x990c1a;
    for (const s of [-1, 1]) {
      orb(
        jewels,
        shadowGold,
        s * 0.127,
        1.705,
        -0.029,
        0.017,
        0.023,
        0.012,
        12,
      );
      orb(jewels, honey, s * 0.137, 1.695, -0.039, 0.013, 0.014, 0.008, 12);
      ring(
        jewels,
        honey,
        s * 0.146,
        1.665,
        -0.038,
        0.026,
        0.0048,
        0,
        -s * 0.82,
      );
      ring(
        jewels,
        shadowGold,
        s * 0.146,
        1.665,
        -0.038,
        0.019,
        0.0023,
        0,
        -s * 0.82,
      );
      orb(jewels, honey, s * 0.146, 1.637, -0.038, 0.009, 0.011, 0.01, 11);
      orb(jewels, 0xffefd1, s * 0.146, 1.623, -0.038, 0.006, 0.008, 0.006, 10);
    }
    const band = (a, y = 0, r = 0) => [
      (0.158 + r) * sin(a),
      1.855 + 0.012 * sin(a) ** 2 + y,
      -(0.177 + r) * cos(a) + 0.015,
    ];
    for (let j = -4; j <= 4; j++) {
      let points = Array.from({ length: 33 }, (_, i) =>
        band((i * tau) / 32, j * 0.005, j === 0 ? 0.003 : 0),
      );
      sweep(
        jewels,
        abs(j) === 4 || j === 0 ? honey : shadowGold,
        points,
        0.004,
        1,
        84,
      );
    }
    for (let i = -24; i <= 24; i++) {
      let a = i * 0.121;
      for (let s of [-1, 1])
        orb(
          jewels,
          honey,
          ...band(a, s * 0.012, 0.004),
          0.004,
          0.004,
          0.004,
          6,
        );
      if (abs(i) < 14 && i % 2 === 0)
        orb(jewels, stone, ...band(a, 0, 0.007), 0.007, 0.008, 0.007, 8);
    }
    for (let s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        let a = 0.08 + i * 0.238,
          y = 0.058 - 0.007 * i;
        sweep(
          jewels,
          honey,
          [
            band(a * s, 0.012, 0.009),
            band((a + 0.17) * s, 0.026, 0.01),
            band((a + 0.37) * s, y, 0.004),
            band((a + 0.32) * s, 0.024, 0.004),
            band((a + 0.19) * s, 0.014, 0.008),
          ],
          0.005,
          0.42,
        );
      }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      let petal = orb(
        jewels,
        i % 2 ? honey : 0xd58c2a,
        0.035 * sin(a),
        1.86 + 0.044 * cos(a),
        -0.17,
        0.009,
        0.019,
        0.008,
        10,
      );
      petal.rotation.z = -a;
    }
    ring(jewels, honey, 0, 1.86, -0.18, 0.029, 0.004).scale.y = 1.29;
    orb(jewels, shadowGold, 0, 1.86, -0.176, 0.029, 0.038, 0.012, 22);
    orb(jewels, stone, 0, 1.86, -0.184, 0.022, 0.03, 0.01, 16);
    orb(jewels, honey, 0, 1.8, -0.17, 0.008, 0.01, 0.007, 11);
    bake(jewels);
    jewels.children[0].material = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.7,
      roughness: 0.34,
      envMap: reflect,
      envMapIntensity: 1.9,
      side: T.DoubleSide,
    });
  }
  // Cross-wrapped silk and chased edges at the waist, softening the rigid hip plates.
  {
    const folds = group(torso);
    function panel(cols, rows, fn, shade) {
      const g = new T.PlaneGeometry(1, 1, cols, rows),
        a = g.attributes.position;
      for (let i = 0; i < a.count; i++)
        a.setXYZ(
          i,
          ...fn((i % (cols + 1)) / cols, Math.floor(i / (cols + 1)) / rows),
        );
      g.computeVertexNormals();
      put(folds, g, shade);
    }
    const sash = (u, v) => {
      const a = tau * u,
        r =
          0.251 +
          0.032 * v +
          0.011 * sin(v * 23 + 2 * a) +
          0.008 * sin(a * 6 + v * 3);
      return [
        r * sin(a),
        1.028 - v * 0.139 + 0.042 * sin(a + 0.32) - 0.035 * cos(a),
        -0.942 * r * cos(a),
      ];
    };
    const drape = (u, v) => {
      const a = (u - 0.5) * 0.72 + 0.59 - 0.48 * v + 0.06 * sin(7 * v),
        r =
          0.281 +
          v * 0.141 +
          0.018 * sin(30 * u + v * 4) +
          0.01 * sin(v * 21 + u);
      return [
        r * sin(a),
        0.924 - 0.463 * v + 0.06 * u + 0.02 * cos(u * 7) * v,
        -0.95 * r * cos(a),
      ];
    };
    for (const fn of [sash, drape]) {
      panel(
        compact ? 48 : 88,
        compact ? 22 : 40,
        fn,
        fn === sash ? 0x9b1712 : 0xbb2b14,
      );
      for (let v of [0.836, 0.902, 0.965])
        panel(
          88,
          2,
          (a, b) => {
            const [x, y, z] = fn(
              a,
              v + (b - 0.5) * (v === 0.902 ? 0.045 : 0.012),
            );
            return [x * 1.012, y, z * 1.012];
          },
          0xfab454,
        );
    }
    bake(folds);
    folds.children[0].material = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.69,
      normalMap: grain,
      normalScale: new T.Vector2(0.25, 0.25),
    });
    const metal = worked.clone();
    metal.envMap = reflect;
    metal.envMapIntensity = 1.58;
    metal.roughness = 0.67;
    metal.metalness = 0.52;
    metal.onBeforeCompile = worked.onBeforeCompile;
    for (let item of [torso, cuirass])
      item.traverse((o) => {
        if (o.material !== worked) return;
        o.material = metal;
        const geo = o.geometry,
          at = geo.attributes.position;
        for (let i = 0; i < at.count; i++) {
          const y = at.getY(i) * o.scale.y + o.position.y;
          const s = 0.93 + 0.07 * ease((y - 1.02) / 0.4);
          at.setX(i, at.getX(i) * s);
        }
        at.needsUpdate = true;
      });
  }
  function anchorShot(weight) {
    const r = ease((weight - 0.28) / 0.59);
    if (r === 0) return;
    for (const side of ["R", "L"]) {
      const right = side === "R",
        upper = part("Upper" + side),
        lower = part("Fore" + side),
        hand = part("Hand" + side);
      hand.position.lerp(
        right ? V(0.08, 1.586, -0.201) : V(-0.442, 1.56, -0.654),
        r,
      );
      lower.position.lerp(
        right ? V(0.462, 1.553, 0.032) : V(-0.424, 1.508, -0.313),
        r,
      );
      for (const [bone, end, len] of [
        [upper, lower, 0.35],
        [lower, hand, 0.34],
      ]) {
        const d = end.position.clone().sub(bone.position);
        bone.scale.y = d.length() / len;
        bone.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      }
    }
  }

  render.shadowMap.enabled = !compact;
  render.shadowMap.type = T.PCFSoftShadowMap;
  light.castShadow = true;
  const shadowRes = compact
    ? 512
    : Math.min(innerWidth, innerHeight) < 550
      ? 768
      : 1024;
  light.shadow.mapSize.set(shadowRes, shadowRes);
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
              n.material.color.setHex(side === 1 ? 0xcac1b2 : 0x674232);
            // Rest-space coordinates keep the embroidered cloth and harness attached to the skinned horse.
            if (n.material.name === "Main") {
              n.material.roughness = 0.84;
              n.material.onBeforeCompile = (s) => {
                s.uniforms.tooling = { value: etched };
                s.vertexShader =
                  "varying vec3 coat;\n" +
                  s.vertexShader.replace(
                    "#include <begin_vertex>",
                    "#include <begin_vertex>\ncoat=position.xzy*51.6;",
                  );
                s.fragmentShader =
                  "uniform sampler2D tooling;varying vec3 coat;\n" +
                  s.fragmentShader.replace(
                    "#include <color_fragment>",
                    `#include <color_fragment>
 vec2 uvCoat=coat.zy+vec2(.2,.45)*abs(coat.x);
 vec3 stamp=texture2D(tooling,uvCoat*.58).rgb;
 vec3 threads=texture2D(tooling,uvCoat*2.1).rgb;
 diffuseColor.rgb*=.76+threads*.62;
 diffuseColor.rgb*=.37+.63*smoothstep(.17,.96,coat.y);
 float edge=min(coat.y-1.22-.075*cos(10.*coat.z),.449-abs(coat.z-.072));
 if(edge>0.){
 diffuseColor.rgb=vec3(.155,.009,.005)*(.45+stamp*1.7);
 if(edge<.065)diffuseColor.rgb=vec3(.63,.29,.077)*(.35+threads);
 if(abs(edge-.014)<.005||abs(edge-.049)<.005)diffuseColor.rgb*=.13;
 }
 float strap=min(abs(coat.z+.25),abs(coat.z-.55-(coat.y-1.3)*.46));
 strap=min(strap,abs(coat.y-1.45-.34*(coat.z+.69))+max(0.,coat.z+.22));
 if(strap<.041&&coat.y>1.08){
 diffuseColor.rgb=vec3(.055,.021,.009)*(.7+threads);
 if(abs(strap-.033)<.004)diffuseColor.rgb=vec3(.39,.17,.06);
 }
 `,
                  );
              };
            }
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
      ease((p - 1.46) / 0.52) *
        (1 - ease((p - 2.12) / 0.17)) *
        (0.907 + 0.032 * sin(t * 1.62)) +
      ease((p - 2.23) / 0.65) * (1 - ease((p - 3.2) / 0.28)) +
      ease((p - 3.63) / 0.62) * (1 - ease((p - 4.37) / 0.21));
    const liftTime = p > 8.5 ? 0 : ease((p - 6.57) / 0.48);
    ready.time = t % 3.2;
    ready.setEffectiveWeight((1 - draw) * (1 - liftTime));
    aiming.time = draw;
    aiming.setEffectiveWeight(draw);
    heave.time = liftTime;
    heave.setEffectiveWeight(liftTime);
    channel.update(0);
    anchorShot(draw);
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
  // Noise in a shared opacity atlas gives each moving dust plume a soft, broken contour.
  const smokeMap = new T.DataTexture(new Uint8Array(128 * 128 * 4), 128, 128);
  function cloudNoise(x, y) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      u = ease(x - ix),
      v = ease(y - iy);
    function hash(a, b) {
      return 0.5 + 0.5 * sin(a * 1387.9 + sin(b * 9.53) * 541);
    }
    return mix(
      mix(hash(ix, iy), hash(ix + 1, iy), u),
      mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u),
      v,
    );
  }
  for (let i = 0; i < 128 * 128; i++) {
    let x = ((i % 128) - 64) / 64,
      y = ((i >> 7) - 64) / 64;
    let n =
      0.49 * cloudNoise(4 * x, 4 * y) +
      0.24 * cloudNoise(9 * x, 9 * y) +
      0.15 * cloudNoise(17 * x, 17 * y) +
      0.08 * cloudNoise(37 * x, 37 * y) +
      0.04 * cloudNoise(73 * x, 73 * y);
    smokeMap.image.data.set(
      [
        255,
        255,
        255,
        255 * ease((1 - x * x - y * y) * 1.18) * ease(n * 1.55 - 0.34),
      ],
      4 * i,
    );
  }
  smokeMap.needsUpdate = true;
  smokeMap.magFilter = smokeMap.minFilter = T.LinearFilter;
  // Pennants are instanced, with their free edges displaced by two travelling waves.
  const pennons = new T.PlaneGeometry(1, 1, compact ? 12 : 24, compact ? 5 : 9);
  const standard = new T.InstancedMesh(
    pennons,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.87,
      metalness: 0.05,
    }),
    84,
  );
  const poles = new T.InstancedMesh(
    new T.CylinderGeometry(0.024, 0.043, 1, 7),
    new T.MeshStandardMaterial({ color: 0x764020, metalness: 0.48 }),
    84,
  );
  const finials = new T.InstancedMesh(
    new T.OctahedronGeometry(0.119),
    worked.clone(),
    84,
  );
  finials.material = new T.MeshStandardMaterial({
    color: 0xd8a454,
    metalness: 0.47,
  });
  const dye = document.createElement("canvas");
  dye.width = 512;
  dye.height = 256;
  const dyeInk = dye.getContext("2d");
  dyeInk.fillStyle = "#bd381c";
  dyeInk.fillRect(0, 0, 512, 256);
  dyeInk.strokeStyle = "#ffcf7e";
  for (let w of [6, 14]) {
    dyeInk.lineWidth = 3;
    dyeInk.strokeRect(w, w, 512 - 2 * w, 256 - 2 * w);
  }
  dyeInk.translate(366, 128);
  for (let j = 0; j < 24; j++) {
    dyeInk.rotate(pi / 12);
    dyeInk.beginPath();
    dyeInk.moveTo(-4, 37);
    dyeInk.lineTo(0, j % 2 ? 65 : 83);
    dyeInk.lineTo(4, 37);
    dyeInk.stroke();
  }
  for (let r of [21, 29, 35, 89]) {
    dyeInk.beginPath();
    dyeInk.arc(0, 0, r, 0, tau);
    dyeInk.stroke();
  }
  standard.material.map = new T.CanvasTexture(dye);
  standard.material.map.colorSpace = T.SRGBColorSpace;
  standard.material.onBeforeCompile = (s) => {
    s.uniforms.clock = time;
    s.uniforms.track = travel;
    s.vertexShader =
      "uniform float track,clock;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 float x=.5-position.x;
 float phase=clock*3.65-7.5*x+float(gl_InstanceID)*.52;
 vec3 transformed=vec3(-x*(1.-.29*x*x*(1.-abs(position.y)*2.)),position.y-.21*x+.16*sin(phase)*x,.23*sin(phase+position.y)*x+.055*cos(phase*2.4)*x);
 vec3 anchor=instanceMatrix[3].xyz;
 vec3 look=vec3(0.,2.54,57.-track)-cameraPosition;
 float nearLine=clamp(dot(anchor-cameraPosition,look)/max(.01,dot(look,look)),0.,1.);
 if(length(look)<16. && length(anchor-cameraPosition-nearLine*look)<4.25)transformed.y-=12.;
 `,
      );
  };
  const polePose = new T.Object3D();
  for (let i = 0; i < 84; i++) {
    let j = i % 12,
      k = (i / 12) | 0,
      a = ((j + 0.53 + 0.12 * sin(i * 81)) * tau) / 12,
      r = 9 + 6 * k,
      x = sin(a) * r,
      z = cos(a) * r,
      y = elevation(x, z),
      h = 4.6 + 1.5 * (0.5 + 0.5 * sin(i * 213));
    polePose.position.set(x, y + h / 2, z);
    polePose.scale.set(1, h, 1);
    polePose.updateMatrix();
    poles.setMatrixAt(i, polePose.matrix);
    polePose.position.y = y + h + 0.06;
    polePose.scale.set(1, 2.5, 1);
    polePose.updateMatrix();
    finials.setMatrixAt(i, polePose.matrix);
    polePose.position.y = y + h - 0.731;
    polePose.scale.set(2.47, 1.4, 1);
    polePose.rotation.y = 0.33 + 0.27 * sin(i);
    polePose.updateMatrix();
    standard.setMatrixAt(i, polePose.matrix);
    standard.setColorAt(i, new T.Color(i % 4 ? 0xfab99b : 0xffdaac));
  }
  scene.add(standard, poles, finials);
  // A wheel diagram traced across the sand. Two independently revolving layers.
  function tracer(layer) {
    let base = document.createElement("canvas");
    base.width = base.height = 1536;
    let c = base.getContext("2d");
    c.translate(768, 768);
    c.strokeStyle = "#ffe5a1";
    c.shadowColor = "#ff950f";
    function glint() {
      for (let [blur, w, alpha] of [
        [25, 12, 0.25],
        [9, 5, 0.52],
        [1, 1.8, 1],
      ]) {
        c.lineWidth = w;
        c.shadowBlur = blur;
        c.globalAlpha = alpha;
        c.stroke();
      }
    }
    c.beginPath();
    if (layer === 0) {
      for (let r of [140, 161, 318, 526, 540, 646, 671, 688]) {
        c.moveTo(r, 0);
        c.arc(0, 0, r, 0, tau);
      }
      for (let i = 0; i < 180; i++) {
        c.rotate(tau / 180);
        c.moveTo(0, 648);
        c.lineTo(0, i % 5 ? 659 : 670);
      }
      for (let i = 0; i < 30; i++) {
        c.rotate(tau / 30);
        c.moveTo(0, 541);
        c.lineTo(36, 591);
        c.lineTo(0, 642);
        c.lineTo(-36, 591);
        c.closePath();
        c.moveTo(6, 591);
        c.arc(0, 591, 6, 0, tau);
      }
    } else {
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12);
        c.moveTo(0, 142);
        c.bezierCurveTo(8, 270, 188, 378, 0, 522);
        c.bezierCurveTo(-188, 378, -8, 270, 0, 142);
        c.moveTo(0, 525);
        c.lineTo(454, -262);
        c.moveTo(0, 168);
        c.lineTo(0, 516);
      }
    }
    glint();
    let map = new T.CanvasTexture(base);
    let o = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
        side: T.DoubleSide,
      }),
    );
    o.rotation.x = -pi / 2;
    scene.add(o);
    return o;
  }
  const traces = [tracer(0), tracer(1)];
  function circleOfLight() {
    const wide = p < 1.7,
      show = wide
        ? ease((p - 0.44) / 0.22) * (1 - ease((p - 1.22) / 0.19))
        : ease((p - 6.26) / 0.22) * (1 - ease((p - 7.11) / 0.28));
    traces.forEach((m, i) => {
      m.visible = show > 0.01;
      m.material.opacity = show * (i ? 0.77 : 1) * (1 - orbit);
      m.position.set(0, 0.216 + i * 0.003, wide ? 0 : rig.position.z);
      m.scale.setScalar(
        wide ? 110 : 10.3 * mix(0.5, 1, ease((p - 6.27) / 0.44)),
      );
      m.rotation.z = (i ? 1 : -1) * p * (wide ? 0.43 : 1.15);
    });
  }
  // Rising fields of suspended grit catch the grazing light.
  const drift = [];
  for (let i = 0; i < (compact ? 38 : 72); i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: smokeMap,
        transparent: true,
        depthWrite: false,
        color: i % 3 ? 0xf7c28a : 0xa97649,
      }),
    );
    drift.push(m);
    scene.add(m);
  }
  function sand() {
    for (let [i, m] of drift.entries()) {
      let u = (i * 0.61803 + t * 0.061) % 1,
        x = (i % 2 ? 1 : -1) * (3.92 + 21 * (0.5 + 0.5 * sin(21.31 * i))),
        z = 58 - 1.22 * (i % 49);
      m.position.set(x - 2 * u, 0.65 + u * 2.3, z);
      m.visible =
        cam.position.y < 48 &&
        m.position.distanceToSquared(cam.position) > 8 &&
        m.position.distanceToSquared(cam.position) < 4600;
      m.scale.set(6 + 6 * u, 2.3 + 3.1 * u, 1);
      m.material.rotation = 0.24 * cos(i + t * 0.24);
      m.material.opacity =
        (0.1 + 0.48 * sin(u * pi)) *
        (0.48 + 0.52 * (1 - ease(p - 1))) *
        (1 - 0.56 * orbit);
    }
  }

  let plumes = [];
  for (let i = 0; i < 44; i++) {
    let puff = new T.Sprite(
      new T.SpriteMaterial({
        map: smokeMap,
        color: i % 4 === 0 ? 0x795947 : 0xcda16e,
        transparent: true,
        depthWrite: false,
        opacity: 0.24,
      }),
    );
    scene.add(puff);
    plumes.push(puff);
  }
  // A volley unfolds in story time. Each arrow sticks to the same impact point on rewind.
  const volley = [],
    prototype = group();
  link(prototype, 0x27180e, [0, 0, 0.4], [0, 0, -0.42], 0.009, 0.008, 5);
  rod(prototype, iron, 0, 0, -0.461, 0, 0.025, 0.105, 5, -pi / 2);
  link(prototype, ivory, [0, 0, 0.33], [0, 0, 0.427], 0.018, 0.023, 5);
  bake(prototype);
  scene.remove(prototype);
  for (let j = 0; j < 46; j++) {
    let shaft = prototype.clone(),
      impact = new T.Sprite(
        new T.SpriteMaterial({
          map: smokeMap,
          color: 0xeabc8f,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      );
    let x = (j % 2 ? -1 : 1) * (1.58 + 2.8 * (0.5 + 0.5 * sin(j * 48.72))),
      z = 44 - j * 0.94 + 2.35 * sin(j * 61.159),
      y = elevation(x, z);
    let point = V(x, y + 0.02, z);
    scene.add(shaft, impact);
    volley.push({
      shaft,
      impact,
      point,
      hit: 3.13 + j * 0.069 + 0.251 * sin(23.5 * j),
    });
  }
  function barrage() {
    for (let [i, { shaft, impact, hit, point }] of volley.entries()) {
      let t = (p - hit) * 5.3;
      shaft.visible = t > -1 && p < 7.85;
      impact.visible = t > 0 && t < 1;
      if (!shaft.visible) continue;
      let u = min(t, 0),
        vx = 4.8 * sin(i * 4.2),
        vz = 5 + 3 * sin(i * 12.8);
      let axis = V(vx, -8 - 5 * u, vz).normalize();
      shaft.position
        .copy(point)
        .add(V(u * vx, -8 * u - 2.5 * u * u, u * vz))
        .addScaledVector(axis, -0.32);
      shaft.quaternion.setFromUnitVectors(V(0, 0, -1), axis);
      if (impact.visible) {
        impact.position.copy(point).add(V(-t * 0.63, t * 0.48, 0));
        impact.material.opacity = 0.84 * (1 - t);
        impact.scale.setScalar(0.37 + t * 1.8);
      }
    }
  }

  let clouds = [];
  for (let i = 0; i < (software ? 13 : 30); i++) {
    let puff = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: 0xffc58d,
        transparent: true,
        depthWrite: false,
        opacity: 0.19,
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
        map: smokeMap,
        color: 0xd6a775,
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
    loop = true,
    fastLook = false,
    prevRun = 0,
    focusYaw = 0,
    focusTilt = 0;
  let advanceAfter = 0,
    away = false;
  function waitForReader(ms) {
    advanceAfter = performance.now() + ms;
  }
  function play(on) {
    if (on) advanceAfter = 0;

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
    const continueAfter = playing;
    cockpit(false);
    play(continueAfter);
    focusYaw = focusTilt = 0;
    seek(v);
    waitForReader(2300);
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
    if (n === 0 && playing) action = null;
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
        ? "<aside>Hold to pause &nbsp; · &nbsp; Drag to look around</aside>"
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
          { opacity: 0, translate: "0 9px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 440 },
      );
  }
  $("#loop").setAttribute("aria-pressed", "true");
  $("#menu").onclick = () => {
    if (free) releaseView();
    $("#focusHero").hidden = !hero.visible;
    $("#focusCart").textContent = p > 6.735 && p < 8.5 ? "Wheel" : "Chariot";
    dialog.showModal();
  };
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
    if (["+", "=", "-"].includes(e.key)) cockpit(true);
    if (
      free &&
      [
        "+",
        "=",
        "-",
        "ArrowUp",
        "ArrowDown",
        "ArrowRight",
        "ArrowLeft",
      ].includes(e.key)
    )
      returnAt = performance.now() + 1600;
    if (free) {
      if (e.key === "Escape") {
        releaseView();
        return;
      }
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
    returnAt = 0,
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
    portrait = false;
    if (on) {
      target = p;
      free = true;
      returnAt = 0;
      aim.copy(lastFocus);
      desire.copy(aim);
      let rel = cam.position.clone().sub(aim);
      desiredDistance = distance = max(0.55, rel.length());
      az = angleX = Math.atan2(rel.x, rel.z);
      el = angleY = Math.asin(bound(rel.y / distance, -1, 1));
    } else {
      free = false;
      returnAt = 0;
    }
    document.body.classList.toggle("free", free);
  }
  function releaseView() {
    cockpit(false);
    waitForReader(reduced ? 0 : 680);
  }
  function setReturn(ms = 1100) {
    returnAt = performance.now() + ms;
  }
  function setLens(value) {
    if (
      !portrait &&
      value < 2.1 &&
      hero.visible &&
      desire.distanceToSquared(head.localToWorld(portraitAim.set(0, 1.76, 0))) <
        0.32
    )
      portrait = true;
    desiredDistance = bound(
      value,
      portrait ? max(narrow ? 0.91 : 0.98, 0.382 / cam.aspect) : 0.56,
      290,
    );
  }
  function frameSubject(mode) {
    portrait = mode === 0;
    let high = p > 8.5 ? 0.9 : 0.9 * (1 - ease((p - 6.64) / 0.23)),
      close = mode === 0,
      wide = mode === 2;
    if (wide) {
      desire.set(0, 0, 0);
      setLens(max(narrow ? 127 : 163, (narrow ? 103 : 137) / cam.aspect));
      angleY = 1.33;
    } else if (close) {
      desire.copy(head.localToWorld(portraitAim.set(0, 1.753, 0)));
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
  function inspectSubject(which) {
    dialog.close();
    cockpit(true);
    frameSubject(which);
    setReturn(3200);
  }
  for (const [i, id] of ["focusHero", "focusCart", "focusField"].entries())
    $("#" + id).onclick = () => inspectSubject(i);
  let cv = render.domElement,
    fingers = new Map(),
    multi = false;
  let lastTap = null;
  function leaveScene() {
    away = true;
    if (free) releaseView();
    drag = null;
    lastTap = null;
    fingers.clear();
    last = performance.now();
  }
  function returnToScene() {
    away = false;
    last = performance.now();
  }
  addEventListener("blur", leaveScene);
  addEventListener("pagehide", leaveScene);
  addEventListener("focus", returnToScene);
  addEventListener("pageshow", returnToScene);
  document.addEventListener("visibilitychange", () =>
    document.hidden ? leaveScene() : returnToScene(),
  );

  addEventListener(
    "wheel",
    (e) => {
      if (dialog.open) return;
      e.preventDefault();
      if (free || e.ctrlKey) {
        cockpit(true);
        setReturn();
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
      waitForReader(1650);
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
    if (multi) lastTap = null;
    cv.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    begin();
  };
  cv.onpointermove = (e) => {
    if (!fingers.has(e.pointerId) || !drag) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size >= 2) {
      let [a, b] = fingers.values();
      setLens(
        (drag.zoom * drag.dist) / max(8, Math.hypot(a.x - b.x, a.y - b.y)),
      );
      if (portrait) return;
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
    if (!drag.mode) {
      if (Math.hypot(dx, dy) <= 6) return;
      drag.mode =
        !free && !e.shiftKey && abs(dy) > abs(dx) ? "travel" : "orbit";
      if (drag.mode === "orbit") {
        cockpit(true);
        drag.yaw = angleX;
        drag.tilt = angleY;
      }
    }
    if (free && e.shiftKey) {
      portrait = false;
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
      seek(drag.start - dy / max(210, innerHeight * 0.46));
    }
  };
  cv.onlostpointercapture =
    cv.onpointercancel =
    cv.onpointerup =
      (e) => {
        if (!fingers.has(e.pointerId)) return;
        if (drag && fingers.size === 1) {
          const now = performance.now();
          const tap = e.type === "pointerup" && !multi && !drag.mode;
          if (
            tap &&
            lastTap &&
            now - lastTap.time < 350 &&
            Math.hypot(lastTap.x - e.clientX, lastTap.y - e.clientY) < 35 &&
            hero.visible
          ) {
            inspectSubject(0);
            lastTap = null;
          } else {
            lastTap = tap ? { x: e.clientX, y: e.clientY, time: now } : null;
            if (free) setReturn();
            else waitForReader(drag.mode ? 1450 : 520);
          }
        }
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
    [57, 3.08, 2.23, 0.015, 57, 2.34, 4],
    [57, 82, 0, 1.12, 0, 0, 1],
    [57, 7.9, 1.39, 0.053, 55.61, 1.46, 0.05],
    [50, 5.7, 0.54, 0.29, 48.5, 1.32, 1.3],
    [33, 5.08, -0.82, 0.072, 32.81, 1.82, 1.1],
    [18.5, 6.12, -1.61, 0.063, 17.26, 1.62, 1],
    [13.5, 9.9, -pi, 0.43, 16.7, 1.35, 2],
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
  const g1 = new T.Color(0xe4ad70),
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
  let stillFrame = false;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || away) {
      last = now;
      return;
    }
    let dt = min(0.22, max(0.0001, (now - last) / 1000));
    last = now;
    if (!dialog.open) {
      if (free && !fingers.size && returnAt && now >= returnAt) releaseView();
      if (!reduced && !fingers.size && !free) t += dt;
      if (
        playing &&
        !free &&
        !fingers.size &&
        now >= advanceAfter &&
        abs(target - p) < 0.004
      ) {
        let rate =
          p < 0.52
            ? 0.145
            : p < 1.45
              ? 0.246
              : p < 2.35
                ? 0.222
                : p < 3.19
                  ? 0.24
                  : p < 4.55
                    ? 0.243
                    : p < 6.35
                      ? 0.21
                      : p < 6.91
                        ? 0.171
                        : 0.166;
        if (p >= 6) fastLook = false;
        else if (fastLook) rate = 0.85;
        if (p > 8) rate = 0.17;
        p += rate * dt;
        target = p;
        if (p >= 8 && !loop) {
          p = target = 8;
          play(false);
        }
        if (p >= 8.5) {
          waitForReader(320);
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
    const still =
      lastDraw > 0 &&
      !free &&
      orbit === 0 &&
      (!playing || fingers.size > 0 || dialog.open) &&
      !drag?.mode &&
      target === p &&
      rideMix === Number(riding) &&
      abs(yaw - focusYaw) + abs(tilt - focusTilt) < 0.0001;
    if (still && stillFrame) return;
    stillFrame = still;
    if (
      lastDraw > 0 &&
      free &&
      orbit === 1 &&
      !drag &&
      Math.abs(distance - desiredDistance) < 0.0002 &&
      aim.distanceToSquared(desire) < 1e-8 &&
      abs(az - angleX) + abs(el - angleY) < 0.0001
    )
      return;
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
    if (slow > 6 && scale > 0.67 && (!software || playing || drag)) {
      scale = max(0.66, scale * 0.82);
      slow = 0;
      resize();
    }
    let z = p < 2 ? 57 : read(0),
      r = read(1),
      a = read(2) + yaw,
      b = min(1.48, max(0.035, read(3) + tilt)),
      focus = V(0, read(5), read(4));
    if (p < 1) {
      focus.z = 57 * (1 - ease((p - 0.17) / 0.83));
      r = 3.08 + 78.92 * ease(p ** 1.24);
    }
    if (p > 8.5) z = 57;
    let lift = ease((p - 6.64) / 0.23),
      end = p > 8.5 ? 0 : ease((p - 7.35) / 0.65);
    if (narrow) r *= mix(1.33, 1.16, ease(p - 1));

    if (narrow && p > 1 && p < 6) r *= 1 + 0.5 * sin((pi * (p - 1)) / 5) ** 2;
    // Distinct lenses and hard cuts. All motion is evaluated in story time, including reverse travel.
    const cut =
      p < 0.52
        ? 0
        : p < 1.45
          ? 1
          : p < 2.35
            ? 2
            : p < 3.19
              ? 3
              : p < 4.55
                ? 4
                : p < 5.52
                  ? 5
                  : p < 6.35
                    ? 6
                    : p < 6.91
                      ? 7
                      : p < 7.57
                        ? 8
                        : 9;
    const marks = [
      0, 0.52, 1.45, 2.35, 3.19, 4.55, 5.52, 6.35, 6.91, 7.57, 8.5,
    ];
    const f = clamp((p - marks[cut]) / (marks[cut + 1] - marks[cut]));
    let cx = 0,
      cy = 0,
      cz = 0,
      alt = 0,
      azimuth = 0,
      dist = 0,
      fov = 45;
    function take(x, y, z0, rr, aa, bb, lens) {
      cx = x;
      cy = y;
      cz = z0;
      dist = rr;
      azimuth = aa;
      alt = bb;
      fov = lens;
    }
    switch (cut) {
      case 0:
        take(
          0,
          1.8,
          23 - 8 * f,
          64 - 24 * f,
          0.17 - 0.19 * f,
          0.154 - 0.076 * f,
          47,
        );
        break;
      case 1:
        take(0, 0.1, 0, 127 - 56 * f, 0.2 + f * 0.83, 1.41 + 0.123 * f, 46);
        break;
      case 2:
        take(0, 2.32, z, 3.18 - 0.49 * f, 2.09 + 0.55 * f, 0.018, 44);
        break;
      case 3:
        take(
          1.08,
          0.83,
          z,
          2.58 - 1.08 * f,
          1.07 + 0.54 * f,
          0.095 - 0.07 * f,
          43,
        );
        break;
      case 4:
        take(
          0,
          1.63,
          z - 1.09,
          7.45 - 2.2 * f,
          0.82 - 1.1 * f,
          0.29 - 0.21 * f,
          49,
        );
        break;
      case 5:
        take(
          0,
          1.47,
          z - 1.51,
          8.23 - 0.96 * f,
          -1.09 - 0.64 * f,
          0.14 - 0.1 * f,
          42,
        );
        break;
      case 6:
        take(
          0,
          1.33,
          z + 0.8,
          9.41 + 2.25 * f,
          -2.73 - 0.48 * f,
          0.15 + 0.51 * f,
          42,
        );
        break;
      case 7:
        take(
          0,
          0.43,
          z,
          13.8 - 5.91 * f,
          -2.51 - 1.23 * f,
          1.442 - 0.31 * f,
          53,
        );
        break;
      case 8:
        take(
          0,
          1.449,
          z,
          4.08 + 0.97 * f,
          -3.21 - 0.78 * f,
          -0.207 + 0.083 * f,
          48,
        );
        break;
      case 9:
        take(
          0,
          0.71,
          0,
          6.65 - 3.17 * f,
          -0.56 + 0.47 * f,
          0.127 - 0.058 * f,
          45,
        );
        break;
    }
    if (narrow)
      dist *= [1.02, 1.35, 1.32, 1.32, 1.42, 1.53, 1.15, 1.39, 1.22, 1.59][cut];
    focus.set(cx, cy, cz);
    let azc = azimuth + yaw,
      elc = Math.min(1.56, Math.max(-0.37, alt + tilt));
    cam.position
      .set(
        sin(azc) * dist * cos(elc),
        dist * sin(elc),
        cos(azc) * dist * cos(elc),
      )
      .add(focus);
    cam.fov = fov + (narrow ? 11 : 0);

    rideMix = mix(rideMix, riding ? 1 : 0, reduced ? 1 : 1 - Math.exp(-dt * 8));
    if (rideMix < 0.001) rideMix = 0;
    if (rideMix > 0.999) rideMix = 1;
    if (rideMix > 0) {
      let eye = V(0.01, 2.49 + 0.035 * sin((57 - z) * 3.7), z - 0.67);
      let look = V(-sin(yaw) * 7, 1.65 - tilt * 5, z - 0.67 - cos(yaw) * 7);
      cam.position.lerp(eye, rideMix);
      focus.lerp(look, rideMix);
    }
    let exit = 0,
      entry = 0;
    lastZ = z;
    lastFocus.copy(focus);
    let smooth = 1 - Math.exp(-min(0.12, elapsed * 0.001) * 12);
    orbit = reduced
      ? Number(free)
      : mix(
          orbit,
          free ? 1 : 0,
          free ? smooth : 1 - Math.exp(-min(0.09, elapsed * 0.001) * 8),
        );
    if (orbit < 0.001 && !free) orbit = 0;
    if (orbit > 0.999 && free) orbit = 1;
    if (orbit) {
      if (portrait) {
        desiredDistance = max(
          desiredDistance,
          narrow ? 0.91 : 0.98,
          0.382 / cam.aspect,
        );
        portraitAim.set(0, 1.753, 0);
        head.localToWorld(portraitAim);
        desire.copy(portraitAim);
        desire.y -= 0.075 * ease((desiredDistance - 0.78) / 0.66);
      }
      aim.lerp(desire, smooth);
      az = mix(az, angleX, smooth);
      el = mix(el, angleY, smooth);
      distance = mix(distance, desiredDistance, smooth);
      // Move along the shortest arc so the camera cannot pass through its target.
      const base = cam.position.clone().sub(focus),
        radius = max(0.01, base.length());
      const startAz = Math.atan2(base.x, base.z);
      const theta =
        startAz + Math.atan2(sin(az - startAz), cos(az - startAz)) * orbit;
      const phi = mix(Math.asin(bound(base.y / radius, -1, 1)), el, orbit);
      focus.lerp(aim, orbit);
      cam.position
        .set(sin(theta) * cos(phi), sin(phi), cos(theta) * cos(phi))
        .multiplyScalar(mix(radius, distance, orbit))
        .add(focus);
      cam.fov = mix(cam.fov, narrow ? 55 : 44, orbit);
    }
    cam.position.y = max(
      cam.position.y,
      elevation(cam.position.x, cam.position.z) + 0.33,
    );

    cam.lookAt(focus);
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      innerHeight *
        (narrow ? 0.087 : 0.034) *
        (1 - orbit) *
        (cut === 0 || cut === 1 ? 0 : 1),
      innerWidth,
      innerHeight,
    );
    sand();
    sky.position.copy(cam.position);
    scene.fog.density = mix(
      mix(0.014, 0.041, ease(p - 1)),
      0.00155,
      orbit * ease((distance - 15) / 53),
    );
    scene.fog.color.copy(g1).lerp(g2, end);
    light.intensity = 3.14 - end * 1.65;
    fill.intensity = 1.16 - end * 0.61;
    rim.intensity = 2.24 - end * 1.2;
    let leftY = elevation(-1.025, z),
      rightY = elevation(1.025, z);
    rig.position.set(0, (leftY + rightY) / 2, z);
    light.target.position.set(0, rig.position.y + 2 - lift, z);
    light.position.copy(light.target.position).add(V(4, 5, -11));
    light.shadow.autoUpdate = !compact && cam.position.distanceTo(focus) < 13;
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
    circleOfLight();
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
    locksTime.value = t;
    head.rotation.y = mix(head.rotation.y, 0.53, aiming.getEffectiveWeight());
    head.rotation.x = 0.025 * sin(1.5 * t) - 0.045 + 0.23 * lift;
    head.rotation.z =
      0.028 * sin(t * 0.7) - 0.055 * aiming.getEffectiveWeight();
    head.position
      .copy(joint)
      .sub(
        pivotOffset
          .copy(hinge)
          .multiply(head.scale)
          .applyQuaternion(head.quaternion),
      );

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
    stamp.visible = false;

    barrage();
    for (let [i, m] of plumes.entries()) {
      let f = (i * 0.341 + t * 0.047) % 1,
        z = 52 - i * 1.14;
      m.position.set(
        (i % 2 ? 1 : -1) * (5.27 + 1.5 * sin(34 * i)) - 1.56 * f,
        0.24 + f * 1.24,
        z,
      );
      m.scale.set(6 + 3.5 * f, 1.5 + 3 * f, 1);
      m.material.opacity = sin(pi * f) * 0.36;
      m.material.rotation = 0.23 * sin(i + t * 0.24);
      m.visible =
        cam.position.y < 14 && cam.position.distanceToSquared(m.position) < 800;
    }
    for (let [i, m] of wake.entries()) {
      let f = (i / wake.length + run * 0.16) % 1;
      m.position.set(
        (i % 2 ? 1 : -1) * (0.91 + f * 1.25),
        f * 0.81,
        f * 6 - 1.9,
      );
      m.scale.setScalar(0.5 + f * 3.2);
      m.material.opacity = (1 - f) * 0.59 * ease(speed / 1.2) * (gone ? 0 : 1);
    }
    let flash = max(0, 1 - abs(p - 6.735) * 7, 1 - abs(p - 7.57) * 7);
    cv.style.opacity =
      1 - 0.42 * flash * flash - 0.95 * ease(1 - abs(p - 8.5) * 10);
    main.style.opacity = 1 - ease((p - 8) / 0.23);

    const cameraRange = cam.position.distanceTo(V(0, 2, z));
    cuirass.visible = cartTrim.visible = cameraRange < 17;
    hair.visible = jewels.visible = cameraRange < 17;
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
      if (
        compact &&
        (parent === torso ||
          parent === raised ||
          cameraRange < 3.9 ||
          cameraRange > 21)
      )
        cast.visible = false;
      if (cast.visible) {
        floorPlane.constant =
          parent === wreck ? -0.027 : -rig.position.y - 0.025;
        cast.update(floorPlane, sunVector);
      }
    }
    updateRanks();
    cam.updateMatrixWorld();
    const sp = V(-0.135, 0.166, -1)
      .multiplyScalar(100)
      .add(cam.position)
      .project(cam);
    sunPos.value.set(
      sp.x * 0.5 + 0.5,
      sp.y * 0.5 + 0.5,
      sp.z < 1 && sp.z > 0 ? (1 - end) * 1.33 : 0,
    );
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
    if (!reduced) {
      play(true);
      waitForReader(400);
    }
    last = performance.now();
    requestAnimationFrame(frame);
  });
}
start().catch((err) => {
  console.error(err);
  $("#load").textContent = "Unable to load the battlefield. Refresh to retry.";
});
